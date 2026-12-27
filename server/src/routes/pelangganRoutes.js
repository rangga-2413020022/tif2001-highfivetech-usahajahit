const express = require('express');
const router = express.Router();
const { apiLimiter } = require('../middlewares/rateLimitMiddleware');

router.use(apiLimiter);
const pelangganController = require('../controllers/pelangganController');

router.get('/', pelangganController.getAllPelanggan);
router.get('/:no_hp/rekomendasi', pelangganController.getRekomendasiPelanggan);
router.get('/:no_hp', pelangganController.getPelangganByHp);
router.post('/', pelangganController.createPelanggan);
router.put('/:no_hp', pelangganController.updatePelanggan);
router.delete('/:no_hp', pelangganController.deletePelanggan);

module.exports = router;