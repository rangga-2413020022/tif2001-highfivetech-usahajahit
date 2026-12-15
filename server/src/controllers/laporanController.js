const db = require('../config/db');

const getRingkasanLaporan = async (req, res) => {
    try {
        const [totalPesanan] = await db.promise().query(
            'SELECT COUNT(*) AS jumlah_pesanan FROM pesanan'
        );

        const [pesananAktif] = await db.promise().query(
            "SELECT COUNT(*) AS jumlah_aktif FROM pesanan WHERE status_barang != 'Sudah Diambil'"
        );

        const [pendapatan] = await db.promise().query(
            'SELECT COALESCE(SUM(biaya_total), 0) AS total_pendapatan FROM pesanan'
        );

        res.status(200).json({
            jumlah_pesanan: totalPesanan[0].jumlah_pesanan,
            jumlah_aktif: pesananAktif[0].jumlah_aktif,
            total_pendapatan: pendapatan[0].total_pendapatan
        });
    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil ringkasan laporan',
            error: error.message
        });
    }
};

module.exports = { getRingkasanLaporan };
