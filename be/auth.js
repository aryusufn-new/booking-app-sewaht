const jwt = require('jsonwebtoken');

const JWT_SECRET = 'sewaht-kediri-raya-secret-key-2026';

// Middleware to verify admin token
function authenticateAdmin(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Akses ditolak. Token tidak ditemukan.' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Token tidak valid atau kedaluwarsa.' });
        }
        if (user.role !== 'admin') {
            return res.status(403).json({ error: 'Membutuhkan akses administrator.' });
        }
        req.user = user;
        next();
    });
}

// Helper to generate token
function generateToken(user) {
    return jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
}

module.exports = {
    authenticateAdmin,
    generateToken,
};
