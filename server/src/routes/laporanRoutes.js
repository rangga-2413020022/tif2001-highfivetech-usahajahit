const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { getStatistikDashboard } = require('../controllers/laporanController');

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Terlalu banyak permintaan, silakan coba lagi beberapa saat.',
  },
});

router.get('/statistik', apiLimiter, getStatistikDashboard);
// Tambahkan apiLimiter di setiap router.get/post/put/delete lain pada file ini.

module.exports = router;
