const express = require('express');
const router = express.Router();
const { apiLimiter, uploadLimiter } = require('../middlewares/rateLimitMiddleware');

router.use(apiLimiter);
const pesananController = require('../controllers/pesananController');
const { uploadSingleFoto } = require('../middlewares/uploadMiddleware');

router.get('/', pesananController.getAllPesanan);
router.get('/rekomendasi', pesananController.getRekomendasiPesanan);
router.get('/:id', pesananController.getPesananById);
router.post('/', pesananController.createPesanan);
router.put('/:id', pesananController.updatePesanan);
router.post('/:id/foto', uploadSingleFoto, pesananController.uploadFotoPesanan);
router.delete('/:id/foto', pesananController.deleteFotoPesanan);
router.delete('/:id', pesananController.deletePesanan);
router.post('/:id/foto', uploadLimiter, uploadSingleFoto, pesananController.uploadFotoPesanan);
router.delete('/:id/foto', uploadLimiter, pesananController.deleteFotoPesanan);

module.exports = router;
