const express = require('express');
const router = express.Router();
const { getRingkasanLaporan, getStatistikDashboard } = require('../controllers/laporanController');

router.get('/ringkasan', getRingkasanLaporan);
router.get('/statistik', getStatistikDashboard);

module.exports = router;
