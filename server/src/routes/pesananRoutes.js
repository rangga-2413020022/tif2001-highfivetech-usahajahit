const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const pesananController = require('../controllers/pesananController');
const { uploadSingleFoto } = require('../middlewares/uploadMiddleware');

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

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Batas unggah/hapus foto tercapai, coba lagi nanti.',
  },
});

router.get('/', apiLimiter, pesananController.getAllPesanan);
router.get('/rekomendasi', apiLimiter, pesananController.getRekomendasiPesanan);
router.get('/:id', apiLimiter, pesananController.getPesananById);
router.post('/', apiLimiter, pesananController.createPesanan);
router.put('/:id', apiLimiter, pesananController.updatePesanan);
router.post('/:id/foto', uploadLimiter, uploadSingleFoto, pesananController.uploadFotoPesanan);
router.delete('/:id/foto', uploadLimiter, pesananController.deleteFotoPesanan);
router.delete('/:id', apiLimiter, pesananController.deletePesanan);

module.exports = router;
