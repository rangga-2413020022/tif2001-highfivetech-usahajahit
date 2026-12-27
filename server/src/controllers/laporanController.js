const db = require('../config/db');

// Dipertahankan exact shape agar unit test TC-06 & TC-07 serta IT-07/IT-14 tetap lulus
const getRingkasanLaporan = async (req, res) => {
  try {
    const [totalPesanan] = await db
      .promise()
      .query('SELECT COUNT(*) AS jumlah_pesanan FROM pesanan');

    const [pesananAktif] = await db
      .promise()
      .query("SELECT COUNT(*) AS jumlah_aktif FROM pesanan WHERE status_barang != 'Sudah Diambil'");

    const [pendapatan] = await db
      .promise()
      .query('SELECT COALESCE(SUM(biaya_total), 0) AS total_pendapatan FROM pesanan');

    res.status(200).json({
      jumlah_pesanan: totalPesanan[0].jumlah_pesanan,
      jumlah_aktif: pesananAktif[0].jumlah_aktif,
      total_pendapatan: pendapatan[0].total_pendapatan,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Gagal mengambil ringkasan laporan',
      error: error.message,
    });
  }
};

// Statistik dasbor lengkap berbasis agregasi SQL COUNT/SUM langsung dari TiDB Cloud
const getStatistikDashboard = async (req, res) => {
  try {
    const [
      [kpiRows],
      [pelangganRows],
      [byStatusBarang],
      [byStatusPelunasan],
      [byPrioritas],
      [byKategori],
      [trenBulanan],
    ] = await Promise.all([
      db.promise().query(`
        SELECT
          COUNT(*) AS total_pesanan,
          SUM(CASE WHEN status_barang != 'Sudah Diambil' THEN 1 ELSE 0 END) AS pesanan_aktif,
          SUM(CASE WHEN status_barang = 'Sudah Diambil' THEN 1 ELSE 0 END) AS pesanan_selesai,
          COALESCE(SUM(biaya_total), 0) AS total_pendapatan,
          COALESCE(SUM(CASE WHEN status_pelunasan = 'Lunas' THEN biaya_total ELSE 0 END), 0) AS pendapatan_lunas,
          COALESCE(SUM(CASE WHEN status_pelunasan != 'Lunas' THEN biaya_total ELSE 0 END), 0) AS piutang_belum_lunas
        FROM pesanan
      `),
      db.promise().query('SELECT COUNT(*) AS total_pelanggan FROM pelanggan'),
      db.promise().query(`
        SELECT status_barang AS label, COUNT(*) AS jumlah
        FROM pesanan
        GROUP BY status_barang
      `),
      db.promise().query(`
        SELECT status_pelunasan AS label, COUNT(*) AS jumlah, COALESCE(SUM(biaya_total), 0) AS nominal
        FROM pesanan
        GROUP BY status_pelunasan
      `),
      db.promise().query(`
        SELECT prioritas AS label, COUNT(*) AS jumlah
        FROM pesanan
        GROUP BY prioritas
      `),
      db.promise().query(`
        SELECT jenis_jahitan AS kategori, COUNT(*) AS jumlah, COALESCE(SUM(biaya_total), 0) AS total_biaya
        FROM pesanan
        GROUP BY jenis_jahitan
        ORDER BY jumlah DESC
        LIMIT 10
      `),
      db.promise().query(`
        SELECT
          DATE_FORMAT(tanggal_masuk, '%Y-%m') AS bulan,
          COUNT(*) AS jumlah_pesanan,
          COALESCE(SUM(biaya_total), 0) AS total_pendapatan
        FROM pesanan
        GROUP BY DATE_FORMAT(tanggal_masuk, '%Y-%m')
        ORDER BY bulan DESC
        LIMIT 6
      `),
    ]);

    const kpi = kpiRows[0] || {};
    res.status(200).json({
      success: true,
      message: 'Berhasil mengambil statistik dasbor',
      data: {
        ringkasan: {
          total_pelanggan: Number(pelangganRows[0]?.total_pelanggan || 0),
          total_pesanan: Number(kpi.total_pesanan || 0),
          pesanan_aktif: Number(kpi.pesanan_aktif || 0),
          pesanan_selesai: Number(kpi.pesanan_selesai || 0),
          total_pendapatan: Number(kpi.total_pendapatan || 0),
          pendapatan_lunas: Number(kpi.pendapatan_lunas || 0),
          piutang_belum_lunas: Number(kpi.piutang_belum_lunas || 0),
        },
        distribusi: {
          status_barang: byStatusBarang.map((r) => ({ label: r.label, jumlah: Number(r.jumlah) })),
          status_pelunasan: byStatusPelunasan.map((r) => ({
            label: r.label,
            jumlah: Number(r.jumlah),
            nominal: Number(r.nominal),
          })),
          prioritas: byPrioritas.map((r) => ({ label: r.label, jumlah: Number(r.jumlah) })),
          kategori_jahitan: byKategori.map((r) => ({
            kategori: r.kategori,
            jumlah: Number(r.jumlah),
            total_biaya: Number(r.total_biaya),
          })),
        },
        tren_bulanan: trenBulanan
          .map((r) => ({
            bulan: r.bulan,
            jumlah_pesanan: Number(r.jumlah_pesanan),
            total_pendapatan: Number(r.total_pendapatan),
          }))
          .reverse(),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil statistik dasbor',
      error: error.message,
    });
  }
};

module.exports = { getRingkasanLaporan, getStatistikDashboard };
