const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const pelangganController = require('../controllers/pelangganController');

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

router.get('/', apiLimiter, pelangganController.getAllPelanggan);
router.get('/:no_hp/rekomendasi', apiLimiter, pelangganController.getRekomendasiPelanggan);
router.get('/:no_hp', apiLimiter, pelangganController.getPelangganByHp);
router.post('/', apiLimiter, pelangganController.createPelanggan);
router.put('/:no_hp', apiLimiter, pelangganController.updatePelanggan);
router.delete('/:no_hp', apiLimiter, pelangganController.deletePelanggan);

module.exports = router;
