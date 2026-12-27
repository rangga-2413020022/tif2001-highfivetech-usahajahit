const express = require('express');
const router = express.Router();
const { apiLimiter } = require('../middlewares/rateLimitMiddleware');

router.use(apiLimiter);
const { getRingkasanLaporan, getStatistikDashboard } = require('../controllers/laporanController');

router.get('/ringkasan', getRingkasanLaporan);
router.get('/statistik', getStatistikDashboard);

module.exports = router;
