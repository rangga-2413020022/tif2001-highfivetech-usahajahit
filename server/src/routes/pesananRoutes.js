const express = require('express');
const router = express.Router();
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

module.exports = router;
