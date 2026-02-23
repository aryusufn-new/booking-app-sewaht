const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('./database');
const { authenticateAdmin, generateToken } = require('./auth');

const app = express();
const port = process.env.PORT || 3001;

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

// Multer Storage Configuration
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

app.use(cors());
app.use(bodyParser.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ==========================================
// ADMIN AUTHENTICATION
// ==========================================
app.post('/api/admin/login', (req, res) => {
    console.log("Hit /api/admin/login with body:", req.body);
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username dan password wajib diisi' });

    db.get("SELECT * FROM users WHERE username = ?", [username], async (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!user) return res.status(401).json({ error: 'Kredensial tidak valid' });

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) return res.status(401).json({ error: 'Kredensial tidak valid' });

        const token = generateToken(user);
        res.json({ message: 'Login berhasil', token, role: user.role });
    });
});

// Admin Logo Upload
app.post('/api/admin/logo', authenticateAdmin, upload.single('logo'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const targetPath = path.join(__dirname, 'uploads', 'logo.png');
    try {
        // Use copyFileSync + unlinkSync as rename can fail across drives on Windows
        fs.copyFileSync(req.file.path, targetPath);
        fs.unlinkSync(req.file.path);
        res.json({ message: 'Logo berhasil diupload' });
    } catch (err) {
        console.error('Error saving logo:', err);
        res.status(500).json({ error: 'Failed to save logo' });
    }
});


// ==========================================
// PUBLIC ENDPOINTS
// ==========================================

// Health Check
app.get('/api/health', (req, res) => res.json({ status: 'ok', version: '1.1' }));

// Get all active units
app.get('/api/units', (req, res) => {
    db.all("SELECT * FROM units WHERE status = 'active'", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "success", data: rows });
    });
});

// Promise wrappers for sqlite3
const runDB = (query, params = []) => new Promise((resolve, reject) => db.run(query, params, function (err) { if (err) reject(err); else resolve(this); }));
const getDB = (query, params = []) => new Promise((resolve, reject) => db.get(query, params, (err, row) => { if (err) reject(err); else resolve(row); }));
const allDB = (query, params = []) => new Promise((resolve, reject) => db.all(query, params, (err, rows) => { if (err) reject(err); else resolve(rows); }));

// Live Availability Endpoint
app.post('/api/availability', async (req, res) => {
    try {
        const { start_datetime, end_datetime } = req.body;
        if (!start_datetime || !end_datetime) {
            return res.status(400).json({ error: "start_datetime dan end_datetime wajib diisi" });
        }

        const start = new Date(start_datetime);
        const end = new Date(end_datetime);
        const now = new Date();
        now.setMinutes(now.getMinutes() - 15); // Allow 15 mins leeway

        if (start < now) {
            return res.status(400).json({ error: "Waktu sewa tidak boleh menggunakan waktu yang sudah lewat." });
        }
        if (start >= end) {
            return res.status(400).json({ error: "Waktu selesai harus setelah waktu mulai." });
        }

        const units = await allDB("SELECT * FROM units WHERE status = 'active'");

        const checkQuery = `
            SELECT bi.unit_id, SUM(bi.quantity) as booked_quantity
            FROM bookings b
            JOIN booking_items bi ON b.id = bi.booking_id
            WHERE b.status IN ('Booking', 'Aktif')
            AND (b.start_datetime < ? AND b.end_datetime > ?)
            GROUP BY bi.unit_id
        `;

        const bookedItems = await allDB(checkQuery, [end.toISOString(), start.toISOString()]);
        const bookedMap = {};
        bookedItems.forEach(item => { bookedMap[item.unit_id] = item.booked_quantity; });

        const availability = units.map(unit => {
            const booked = bookedMap[unit.id] || 0;
            let available = unit.total_stock - booked;
            if (available < 0) available = 0;
            return {
                id: unit.id,
                name: unit.name,
                description: unit.description,
                available_stock: available,
                price_per_day: unit.price_per_day,
                image_url: unit.image_url
            };
        });

        res.json({ message: "success", data: availability });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get Booking by code for Public Check
app.get('/api/bookings/public/:code', async (req, res) => {
    try {
        const row = await getDB(`
            SELECT b.*, GROUP_CONCAT(u.name || ' (' || bi.quantity || 'x)') as unit_names 
            FROM bookings b
            LEFT JOIN booking_items bi ON b.id = bi.booking_id
            LEFT JOIN units u ON bi.unit_id = u.id
            WHERE b.booking_code = ?
            GROUP BY b.id
        `, [req.params.code]);

        if (!row) {
            return res.status(404).json({ error: "Booking tidak ditemukan." });
        }
        res.json({ message: "success", data: row });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create a new multi-item booking
app.post('/api/bookings', upload.single('ktp_image'), async (req, res) => {
    try {
        const { customer_name, instagram, customer_phone, address, start_datetime, end_datetime } = req.body;
        const ktp_image_url = req.file ? `/uploads/${req.file.filename}` : null;
        let items = [];

        try {
            items = JSON.parse(req.body.items); // Array of { unit_id, quantity }
        } catch (e) {
            return res.status(400).json({ error: "Format items tidak valid" });
        }

        if (!customer_name || !customer_phone || !address || !start_datetime || !end_datetime || !ktp_image_url || !items || items.length === 0) {
            return res.status(400).json({ error: "Kolom wajib (termasuk foto KTP, alamat, dan item keranjang) belum lengkap" });
        }

        const start = new Date(start_datetime);
        const end = new Date(end_datetime);
        const now = new Date();
        now.setMinutes(now.getMinutes() - 15); // Allow 15 mins leeway

        if (start < now) {
            return res.status(400).json({ error: "Waktu mulai sewa tidak valid (waktu sudah lewat)." });
        }
        if (start >= end) {
            return res.status(400).json({ error: "Waktu selesai harus setelah waktu mulai." });
        }

        const diffMs = end - start;
        const diffHours = diffMs / (1000 * 60 * 60);
        const days = Math.ceil(diffHours / 24) || 1;

        await runDB("BEGIN TRANSACTION");

        let grandTotal = 0;
        const validatedItems = [];

        for (const item of items) {
            if (!item.unit_id || !item.quantity || item.quantity <= 0) {
                await runDB("ROLLBACK");
                return res.status(400).json({ error: "Data unit atau jumlah tidak valid" });
            }

            const unit = await getDB("SELECT * FROM units WHERE id = ?", [item.unit_id]);
            if (!unit) {
                await runDB("ROLLBACK");
                return res.status(404).json({ error: `Unit ID ${item.unit_id} tidak ditemukan` });
            }

            const checkQuery = `
                SELECT SUM(bi.quantity) as booked_quantity
                FROM bookings b
                JOIN booking_items bi ON b.id = bi.booking_id
                WHERE bi.unit_id = ? 
                AND b.status IN ('Booking', 'Aktif')
                AND (b.start_datetime < ? AND b.end_datetime > ?)
            `;
            const row = await getDB(checkQuery, [item.unit_id, end.toISOString(), start.toISOString()]);
            const booked = row ? (row.booked_quantity || 0) : 0;
            const available = unit.total_stock - booked;

            if (available < item.quantity) {
                await runDB("ROLLBACK");
                return res.status(400).json({
                    error: `Stok unit ${unit.name} tidak mencukupi. Diminta: ${item.quantity}, Tersedia: ${available > 0 ? available : 0}`
                });
            }

            const itemSubtotal = days * item.quantity * unit.price_per_day;
            grandTotal += itemSubtotal;
            validatedItems.push({
                unit_id: item.unit_id,
                quantity: item.quantity,
                price_per_day: unit.price_per_day,
                subtotal: itemSubtotal
            });
        }

        const dateStr = start.toISOString().split('T')[0].replace(/-/g, '');
        const codePrefix = `SHR-${dateStr}-`;

        const countRow = await getDB("SELECT COUNT(*) as count FROM bookings WHERE booking_code LIKE ?", [`${codePrefix}%`]);
        const sequence = (countRow.count + 1).toString().padStart(3, '0');
        const bookingCode = `${codePrefix}${sequence}`;

        const insertBookingStmt = `
            INSERT INTO bookings (booking_code, customer_name, instagram, customer_phone, address, ktp_image_url, start_datetime, end_datetime, total_days, total_price, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Menunggu Konfirmasi')
        `;
        const bookingResult = await runDB(insertBookingStmt, [bookingCode, customer_name, instagram || '', customer_phone, address, ktp_image_url, start.toISOString(), end.toISOString(), days, grandTotal]);
        const bookingId = bookingResult.lastID;

        for (const vItem of validatedItems) {
            await runDB(`
                INSERT INTO booking_items (booking_id, unit_id, quantity, price_per_day, subtotal)
                VALUES (?, ?, ?, ?, ?)
            `, [bookingId, vItem.unit_id, vItem.quantity, vItem.price_per_day, vItem.subtotal]);
        }

        await runDB("COMMIT");

        return res.json({
            message: "Booking berhasil dibuat",
            booking_code: bookingCode,
            total_price: grandTotal,
            status: "Menunggu Konfirmasi"
        });

    } catch (err) {
        // try to rollback if possible, ignoring errors if no transaction active
        try { await runDB("ROLLBACK"); } catch (e) { }
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// ADMIN ENDPOINTS
// ==========================================

// Get all units
app.get('/api/admin/units', authenticateAdmin, (req, res) => {
    db.all("SELECT * FROM units", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "success", data: rows });
    });
});

// Create a new unit
app.post('/api/admin/units', authenticateAdmin, upload.single('image'), (req, res) => {
    const { name, description, total_stock, price_per_day } = req.body;
    let image_url = req.body.image_url || '';

    // If a file was uploaded, use the local path instead
    if (req.file) {
        image_url = `/uploads/${req.file.filename}`;
    }

    if (!name || !total_stock || !price_per_day) {
        return res.status(400).json({ error: "Nama, stok, dan harga wajib diisi" });
    }

    const stmt = db.prepare("INSERT INTO units (name, description, total_stock, price_per_day, image_url) VALUES (?, ?, ?, ?, ?)");
    stmt.run([name, description || '', total_stock, price_per_day, image_url || ''], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Unit berhasil ditambahkan", id: this.lastID });
    });
});

// Update an existing unit
app.put('/api/admin/units/:id', authenticateAdmin, upload.single('image'), (req, res) => {
    const { id } = req.params;
    const { name, description, total_stock, price_per_day, status } = req.body;
    let image_url = req.body.image_url;

    // If a file was uploaded, use the new local path instead
    if (req.file) {
        image_url = `/uploads/${req.file.filename}`;
    }

    let query = "UPDATE units SET name = ?, description = ?, total_stock = ?, price_per_day = ?, status = ?, updated_at = CURRENT_TIMESTAMP";
    let params = [name, description, total_stock, price_per_day, status];

    if (image_url !== undefined) {
        query += ", image_url = ?";
        params.push(image_url);
    }

    query += " WHERE id = ?";
    params.push(id);

    db.run(query, params, function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Unit berhasil diperbarui" });
    });
});

// Delete a unit
app.delete('/api/admin/units/:id', authenticateAdmin, (req, res) => {
    const { id } = req.params;
    db.run("UPDATE units SET status = 'deleted' WHERE id = ?", [id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Unit berhasil dihapus (soft delete)" });
    });
});

// Get all bookings
app.get('/api/admin/bookings', authenticateAdmin, (req, res) => {
    const query = `
    SELECT b.*, GROUP_CONCAT(u.name) as unit_names 
    FROM bookings b
    LEFT JOIN booking_items bi ON b.id = bi.booking_id
    LEFT JOIN units u ON bi.unit_id = u.id
    GROUP BY b.id
    ORDER BY b.created_at DESC
  `;
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "success", data: rows });
    });
});

// Update booking status
app.put('/api/admin/bookings/:id/status', authenticateAdmin, (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = ['Menunggu Konfirmasi', 'Booking', 'Aktif', 'Selesai', 'Ditolak', 'Dibatalkan'];
    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ error: "Status tidak valid" });
    }

    db.run("UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [status, id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Status booking diperbarui" });
    });
});

// 404 Handler
app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.method} ${req.url} tidak ditemukan di server.` });
});

app.use((err, req, res, next) => {
    console.error("Unhandled Global Error:", err);
    res.status(500).json({ error: err.message || "Internal Server Error" });
});

app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});
