require('dotenv').config();
const Sentry = require('./instrument');

const express = require('express');
const cors = require('cors');
require('./config/db');

const pelangganRoutes = require('./routes/pelangganRoutes');
const pesananRoutes = require('./routes/pesananRoutes');
const laporanRoutes = require('./routes/laporanRoutes');

const app = express();
const PORT = process.env.PORT || 5000;
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error(`Origin ${origin} tidak diizinkan oleh kebijakan CORS`);
      err.statusCode = 403;
      return callback(err);
    },
  })
);
app.use(express.json());

app.use('/api/pelanggan', pelangganRoutes);
app.use('/api/pesanan', pesananRoutes);
app.use('/api/laporan', laporanRoutes);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API Usaha Jahit HighFiveTech Berjalan Normal (Mode Tanpa Login)!',
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// Endpoint uji coba sementara untuk pembuktian error logging Sentry (T7)
app.get('/api/debug-sentry', async (req, res) => {
  try {
    throw new Error('Uji coba error Sentry Backend Usahajahit (T7)');
  } catch (err) {
    Sentry.captureException(err);
    await Sentry.flush(2000); // pastikan event terkirim sebelum fungsi Vercel berhenti
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`,
  });
});

// Error handler Sentry harus dipasang sebelum centralized error handler custom
Sentry.setupExpressErrorHandler(app);

// Centralized error handler (termasuk error validasi Multer & CORS)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'Ukuran berkas melebihi batas maksimal 2 MB.',
    });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Format JSON pada request body tidak valid.',
    });
  }
  const status = err.statusCode || 500;
  return res.status(status).json({
    success: false,
    message: err.message || 'Terjadi kesalahan internal pada server.',
  });
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server backend berjalan di port ${PORT}`);
  });
}

module.exports = app;
