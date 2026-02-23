const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.resolve(__dirname, 'sewaht.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to SQLite database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
  }
});

db.serialize(() => {
  // 1. Users Table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      username TEXT UNIQUE,
      password TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      role TEXT DEFAULT 'customer',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 2. Units Table
  db.run(`
    CREATE TABLE IF NOT EXISTS units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      total_stock INTEGER NOT NULL,
      price_per_day INTEGER NOT NULL,
      status TEXT DEFAULT 'active',
      image_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 3. Bookings Table
  db.run(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT UNIQUE NOT NULL,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      instagram TEXT,
      customer_phone TEXT NOT NULL,
      address TEXT,
      ktp_image_url TEXT,
      status TEXT DEFAULT 'Menunggu Konfirmasi',
      start_datetime DATETIME NOT NULL,
      end_datetime DATETIME NOT NULL,
      total_days INTEGER NOT NULL,
      total_price INTEGER NOT NULL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  // 4. Booking_Items Table
  db.run(`
    CREATE TABLE IF NOT EXISTS booking_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      unit_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price_per_day INTEGER NOT NULL,
      subtotal INTEGER NOT NULL,
      FOREIGN KEY (booking_id) REFERENCES bookings (id),
      FOREIGN KEY (unit_id) REFERENCES units (id)
    )
  `);

  // Removed Seed Admin User completely to unblock sqlite.

  // Seed Units Data
  db.get("SELECT COUNT(*) as count FROM units", (err, row) => {
    if (err) console.error(err.message);
    else if (row.count === 0) {
      const stmt = db.prepare("INSERT INTO units (name, description, total_stock, price_per_day, image_url) VALUES (?, ?, ?, ?, ?)");
      stmt.run("Pofung BF-888S", "Jangkauan 3 KM", 30, 15000, "https://images.unsplash.com/photo-1594944474375-3b99480a6b7d?auto=format&fit=crop&q=80&w=800");
      stmt.run("WLN KD-C1", "Desain Elegan, Jangkauan 2 KM", 20, 15000, "https://images.unsplash.com/photo-1504198458649-3128b932f49e?auto=format&fit=crop&q=80&w=800");
      stmt.run("Baofeng UV-82", "Dual PTT, Jangkauan 7 KM", 5, 35000, "https://images.unsplash.com/photo-1599394628108-e21626291a27?auto=format&fit=crop&q=80&w=800");
      stmt.finalize();
      console.log('Seed Units inserted');
    }
  });
});

module.exports = db;
