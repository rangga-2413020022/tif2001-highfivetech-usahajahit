const express = require('express');
const router = express.Router();
const { getRingkasanLaporan } = require('../controllers/laporanController');

router.get('/ringkasan', getRingkasanLaporan);

module.exports = router;
