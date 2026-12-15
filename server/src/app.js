const express = require('express');
const cors = require('cors');
require('dotenv').config();
require('./config/db');

// Import Routes
const pelangganRoutes = require('./routes/pelangganRoutes');
const pesananRoutes = require('./routes/pesananRoutes');
const laporanRoutes = require('./routes/laporanRoutes');


const app = express();
const PORT = process.env.PORT || 5000;

// Middleware (Tanpa Login / Public Internal Toko)
app.use(cors());
app.use(express.json());

// Main Endpoint Routes
app.use('/api/pelanggan', pelangganRoutes);
app.use('/api/pesanan', pesananRoutes);
app.use('/api/laporan', laporanRoutes);

// Endpoint Tes
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'API Usaha Jahit HighFiveTech Berjalan Normal (Mode Tanpa Login)!'
    });
});

// Handler jika endpoint tidak ditemukan
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`
    });
});

// Jalankan Server hanya jika file dieksekusi langsung (bukan saat unit test)
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server backend berjalan di http://localhost:${PORT}`);
    });
}

module.exports = app;
