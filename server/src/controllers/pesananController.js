const db = require('../config/db');
const { isValidImageMagicBytes } = require('../middlewares/uploadMiddleware');
const {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} = require('../config/cloudinary');

const VALID_PELUNASAN = new Set(['Belum Lunas', 'DP', 'Lunas']);
const VALID_BARANG = new Set(['Belum Diambil', 'Sudah Diambil']);
const VALID_PRIORITAS = new Set(['Biasa', 'Sedang', 'Mendesak']);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const parsePagination = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));
  return { page, limit, offset: (page - 1) * limit };
};

const isMissingValue = (value) => value === undefined || value === null || value === '';

const bentukRincianPesanan = (row) => {
  const ukuranList = [];
  if (row.ukuran_panjang_baju) ukuranList.push(`PB ${row.ukuran_panjang_baju}cm`);
  if (row.ukuran_lingkar_dada) ukuranList.push(`LD ${row.ukuran_lingkar_dada}cm`);
  if (row.ukuran_panjang_lengan) ukuranList.push(`PL ${row.ukuran_panjang_lengan}cm`);
  if (row.ukuran_lebar_pundak) ukuranList.push(`LP ${row.ukuran_lebar_pundak}cm`);

  const teksUkuran = ukuranList.length > 0 ? ukuranList.join(', ') : 'Belum ada data ukuran';
  const teksModel = row.deskripsi_model ? ` (${row.deskripsi_model})` : '';
  const teksCatatan = row.catatan_ukuran ? ` | Catatan: ${row.catatan_ukuran}` : '';

  return {
    ...row,
    tags_list: row.tags
      ? row.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [],
    preferensi_ukuran: {
      ukuran_panjang_baju: row.ukuran_panjang_baju,
      ukuran_lingkar_dada: row.ukuran_lingkar_dada,
      ukuran_panjang_lengan: row.ukuran_panjang_lengan,
      ukuran_lebar_pundak: row.ukuran_lebar_pundak,
      catatan_ukuran: row.catatan_ukuran,
      ringkasan: teksUkuran,
    },
    rincian: `${row.jenis_jahitan}${teksModel} — Ukuran: ${teksUkuran}${teksCatatan}`,
  };
};

// 1. Ambil pesanan (Search q, Filter kategori/status/prioritas/tag, Paginasi LIMIT/OFFSET)
exports.getAllPesanan = (req, res) => {
  const { q, kategori, status_pelunasan, status_barang, prioritas, tag } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  if (status_pelunasan && !VALID_PELUNASAN.has(status_pelunasan)) {
    return res.status(400).json({ success: false, message: 'Filter status_pelunasan tidak valid' });
  }
  if (status_barang && !VALID_BARANG.has(status_barang)) {
    return res.status(400).json({ success: false, message: 'Filter status_barang tidak valid' });
  }
  if (prioritas && !VALID_PRIORITAS.has(prioritas)) {
    return res.status(400).json({ success: false, message: 'Filter prioritas tidak valid' });
  }

  let whereClause = ' WHERE 1=1';
  const params = [];

  const keywordRaw = typeof q === 'string' ? q.trim() : '';
  if (keywordRaw) {
    whereClause +=
      ' AND (pelanggan.nama_pelanggan LIKE ? OR pesanan.no_hp LIKE ? OR pesanan.jenis_jahitan LIKE ? OR CAST(pesanan.id_pesanan AS CHAR) LIKE ? OR pesanan.deskripsi_model LIKE ?)';
    const keyword = `%${keywordRaw}%`;
    params.push(keyword, keyword, keyword, keyword, keyword);
  }
  if (typeof kategori === 'string' && kategori.trim()) {
    whereClause += ' AND pesanan.jenis_jahitan LIKE ?';
    params.push(`%${kategori.trim()}%`);
  }
  if (status_pelunasan) {
    whereClause += ' AND pesanan.status_pelunasan = ?';
    params.push(status_pelunasan);
  }
  if (status_barang) {
    whereClause += ' AND pesanan.status_barang = ?';
    params.push(status_barang);
  }
  if (prioritas) {
    whereClause += ' AND pesanan.prioritas = ?';
    params.push(prioritas);
  }
  if (typeof tag === 'string' && tag.trim()) {
    whereClause += ' AND pesanan.tags LIKE ?';
    params.push(`%${tag.trim()}%`);
  }

  const countQuery = `
    SELECT COUNT(*) AS total
    FROM pesanan
    JOIN pelanggan ON pesanan.no_hp = pelanggan.no_hp
    ${whereClause}
  `;

  const dataQuery = `
    SELECT
      pesanan.*,
      pelanggan.nama_pelanggan,
      pelanggan.alamat,
      pelanggan.ukuran_panjang_baju,
      pelanggan.ukuran_lingkar_dada,
      pelanggan.ukuran_panjang_lengan,
      pelanggan.ukuran_lebar_pundak,
      pelanggan.catatan_ukuran
    FROM pesanan
    JOIN pelanggan ON pesanan.no_hp = pelanggan.no_hp
    ${whereClause}
    ORDER BY pesanan.created_at DESC
    LIMIT ? OFFSET ?
  `;

  return db.query(countQuery, params, (errCount, countRows) => {
    if (errCount) {
      console.error(errCount);
      return res.status(500).json({ success: false, message: 'Gagal menghitung data pesanan' });
    }

    const total = Number(countRows[0]?.total || 0);
    const totalPages = Math.ceil(total / limit);

    return db.query(dataQuery, [...params, limit, offset], (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Gagal mengambil data pesanan' });
      }

      return res.json({
        success: true,
        message: 'Berhasil mengambil data pesanan',
        data: results.map(bentukRincianPesanan),
        pagination: {
          page,
          limit,
          total,
          total_pages: totalPages,
          has_next: page < totalPages,
          has_prev: page > 1,
        },
      });
    });
  });
};

// 2. Ambil detail 1 pesanan lengkap dengan JOIN pelanggan & rincian ukuran
exports.getPesananById = (req, res) => {
  const { id } = req.params;
  const query = `
    SELECT
      pesanan.*,
      pelanggan.nama_pelanggan,
      pelanggan.alamat,
      pelanggan.ukuran_panjang_baju,
      pelanggan.ukuran_lingkar_dada,
      pelanggan.ukuran_panjang_lengan,
      pelanggan.ukuran_lebar_pundak,
      pelanggan.catatan_ukuran
    FROM pesanan
    JOIN pelanggan ON pesanan.no_hp = pelanggan.no_hp
    WHERE pesanan.id_pesanan = ?
  `;

  db.query(query, [id], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ success: false, message: 'Gagal mengambil detail pesanan' });
    }
    if (results.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan!' });
    }
    return res.json({
      success: true,
      message: 'Berhasil mengambil detail pesanan',
      data: bentukRincianPesanan(results[0]),
    });
  });
};

// 3. Rekomendasi kerja & statistik dari data pesanan yang sudah ada
exports.getRekomendasiPesanan = (req, res) => {
  const queryPrioritas = `
    SELECT
      pesanan.*,
      pelanggan.nama_pelanggan,
      pelanggan.ukuran_panjang_baju,
      pelanggan.ukuran_lingkar_dada,
      pelanggan.ukuran_panjang_lengan,
      pelanggan.ukuran_lebar_pundak,
      pelanggan.catatan_ukuran
    FROM pesanan
    JOIN pelanggan ON pesanan.no_hp = pelanggan.no_hp
    WHERE pesanan.status_barang != 'Sudah Diambil'
    ORDER BY
      CASE pesanan.prioritas
        WHEN 'Mendesak' THEN 1
        WHEN 'Sedang' THEN 2
        ELSE 3
      END ASC,
      pesanan.tanggal_deadline ASC
    LIMIT 5
  `;

  const queryJenisPopuler = `
    SELECT jenis_jahitan, COUNT(*) AS jumlah, AVG(biaya_total) AS rata_rata_biaya
    FROM pesanan
    GROUP BY jenis_jahitan
    ORDER BY jumlah DESC
    LIMIT 5
  `;

  db.query(queryPrioritas, (err1, antreanUtama) => {
    if (err1) {
      console.error(err1);
      return res
        .status(500)
        .json({ success: false, message: 'Gagal mengambil rekomendasi antrean' });
    }

    db.query(queryJenisPopuler, (err2, jenisPopuler) => {
      if (err2) {
        console.error(err2);
        return res
          .status(500)
          .json({ success: false, message: 'Gagal mengambil rekomendasi layanan' });
      }

      return res.json({
        success: true,
        message: 'Rekomendasi dari data pesanan berhasil dibuat',
        data: {
          rekomendasi_dikerjakan_duluan: antreanUtama.map(bentukRincianPesanan),
          rekomendasi_jenis_jahitan_populer: jenisPopuler.map((j) => ({
            jenis_jahitan: j.jenis_jahitan,
            total_order: j.jumlah,
            rata_rata_biaya: Math.round(Number(j.rata_rata_biaya || 0)),
          })),
        },
      });
    });
  });
};

// 4. Tambah pesanan baru
exports.createPesanan = (req, res) => {
  const {
    no_hp,
    jenis_jahitan,
    deskripsi_model,
    biaya_total,
    status_pelunasan,
    status_barang,
    prioritas,
    tags,
    tanggal_masuk,
    tanggal_deadline,
  } = req.body;

  if (
    !no_hp ||
    !jenis_jahitan ||
    isMissingValue(biaya_total) ||
    !tanggal_masuk ||
    !tanggal_deadline
  ) {
    return res.status(400).json({
      success: false,
      message: 'Data wajib (No HP, Jenis Jahitan, Biaya, Tanggal Masuk & Deadline) harus diisi!',
    });
  }

  const biayaNum = Number(biaya_total);
  if (!Number.isFinite(biayaNum) || biayaNum < 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Biaya total harus berupa angka >= 0!' });
  }
  if (!DATE_REGEX.test(tanggal_masuk) || !DATE_REGEX.test(tanggal_deadline)) {
    return res.status(400).json({ success: false, message: 'Format tanggal harus YYYY-MM-DD!' });
  }
  if (status_pelunasan && !VALID_PELUNASAN.has(status_pelunasan)) {
    return res.status(400).json({ success: false, message: 'Nilai status_pelunasan tidak valid!' });
  }
  if (status_barang && !VALID_BARANG.has(status_barang)) {
    return res.status(400).json({ success: false, message: 'Nilai status_barang tidak valid!' });
  }
  if (prioritas && !VALID_PRIORITAS.has(prioritas)) {
    return res.status(400).json({ success: false, message: 'Nilai prioritas tidak valid!' });
  }

  const formattedTags = Array.isArray(tags) ? tags.join(', ') : tags || null;
  const cleanHp = String(no_hp).trim();
  const cleanJenis = String(jenis_jahitan).trim();

  const query = `
    INSERT INTO pesanan (no_hp, jenis_jahitan, deskripsi_model, biaya_total, status_pelunasan, status_barang, prioritas, tags, tanggal_masuk, tanggal_deadline)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const values = [
    cleanHp,
    cleanJenis,
    deskripsi_model || null,
    biayaNum,
    status_pelunasan || 'Belum Lunas',
    status_barang || 'Belum Diambil',
    prioritas || 'Biasa',
    formattedTags,
    tanggal_masuk,
    tanggal_deadline,
  ];

  db.query(query, values, (err, result) => {
    if (err) {
      if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({
          success: false,
          message: 'Nomor HP pelanggan belum terdaftar! Daftarkan pelanggan terlebih dahulu.',
        });
      }
      console.error(err);
      return res.status(500).json({ success: false, message: 'Gagal menambahkan pesanan' });
    }
    return res.status(201).json({
      success: true,
      message: 'Pesanan berhasil ditambahkan',
      data: {
        id_pesanan: result.insertId,
        no_hp: cleanHp,
        jenis_jahitan: cleanJenis,
        tags: formattedTags,
      },
    });
  });
};

// 5. Update data pesanan berdasarkan id_pesanan
exports.updatePesanan = (req, res) => {
  const { id } = req.params;
  const {
    jenis_jahitan,
    deskripsi_model,
    biaya_total,
    status_pelunasan,
    status_barang,
    prioritas,
    tags,
    tanggal_masuk,
    tanggal_deadline,
  } = req.body;

  if (!jenis_jahitan || isMissingValue(biaya_total) || !tanggal_masuk || !tanggal_deadline) {
    return res.status(400).json({
      success: false,
      message: 'Jenis Jahitan, Biaya Total, Tanggal Masuk, dan Deadline wajib diisi!',
    });
  }

  const biayaNum = Number(biaya_total);
  if (!Number.isFinite(biayaNum) || biayaNum < 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Biaya total harus berupa angka >= 0!' });
  }
  if (!DATE_REGEX.test(tanggal_masuk) || !DATE_REGEX.test(tanggal_deadline)) {
    return res.status(400).json({ success: false, message: 'Format tanggal harus YYYY-MM-DD!' });
  }
  if (status_pelunasan !== undefined && !VALID_PELUNASAN.has(status_pelunasan)) {
    return res.status(400).json({ success: false, message: 'Nilai status_pelunasan tidak valid!' });
  }
  if (status_barang !== undefined && !VALID_BARANG.has(status_barang)) {
    return res.status(400).json({ success: false, message: 'Nilai status_barang tidak valid!' });
  }
  if (prioritas !== undefined && !VALID_PRIORITAS.has(prioritas)) {
    return res.status(400).json({ success: false, message: 'Nilai prioritas tidak valid!' });
  }

  const formattedTags = Array.isArray(tags) ? tags.join(', ') : tags || null;

  const query = `
    UPDATE pesanan
    SET
      jenis_jahitan = ?,
      deskripsi_model = ?,
      biaya_total = ?,
      status_pelunasan = COALESCE(?, status_pelunasan),
      status_barang = COALESCE(?, status_barang),
      prioritas = COALESCE(?, prioritas),
      tags = ?,
      tanggal_masuk = ?,
      tanggal_deadline = ?
    WHERE id_pesanan = ?
  `;

  const values = [
    String(jenis_jahitan).trim(),
    deskripsi_model || null,
    biayaNum,
    status_pelunasan ?? null,
    status_barang ?? null,
    prioritas ?? null,
    formattedTags,
    tanggal_masuk,
    tanggal_deadline,
    id,
  ];

  db.query(query, values, (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ success: false, message: 'Gagal memperbarui data pesanan' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan!' });
    }
    return res.json({ success: true, message: 'Data pesanan berhasil diperbarui' });
  });
};

// 6. Unggah foto model pesanan ke Cloudinary via memory buffer
exports.uploadFotoPesanan = async (req, res) => {
  const { id } = req.params;

  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'Berkas foto wajib diunggah pada field multipart "foto".',
    });
  }
  if (!isValidImageMagicBytes(req.file.buffer)) {
    return res.status(400).json({
      success: false,
      message: 'Isi berkas tidak sesuai format gambar JPG, PNG, atau WebP.',
    });
  }
  if (!isCloudinaryConfigured()) {
    return res.status(503).json({
      success: false,
      message: 'Konfigurasi Cloudinary belum diisi pada server/.env.',
    });
  }

  try {
    const [rows] = await db
      .promise()
      .query('SELECT id_pesanan, foto_model_public_id FROM pesanan WHERE id_pesanan = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan!' });
    }

    const oldPublicId = rows[0].foto_model_public_id;
    const uploadResult = await uploadBufferToCloudinary(req.file.buffer, 'usahajahit/pesanan');

    try {
      await db
        .promise()
        .query(
          'UPDATE pesanan SET foto_model_url = ?, foto_model_public_id = ? WHERE id_pesanan = ?',
          [uploadResult.secure_url, uploadResult.public_id, id]
        );
    } catch (dbErr) {
      await deleteFromCloudinary(uploadResult.public_id).catch(() => {});
      throw dbErr;
    }

    if (oldPublicId && oldPublicId !== uploadResult.public_id) {
      await deleteFromCloudinary(oldPublicId).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: 'Foto model pesanan berhasil diunggah',
      data: {
        id_pesanan: Number(id),
        foto_model_url: uploadResult.secure_url,
        foto_model_public_id: uploadResult.public_id,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengunggah foto model pesanan',
      error: error.message,
    });
  }
};

// 7. Hapus foto model pesanan dari Cloudinary & database
exports.deleteFotoPesanan = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db
      .promise()
      .query('SELECT foto_model_public_id FROM pesanan WHERE id_pesanan = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan!' });
    }

    const publicId = rows[0].foto_model_public_id;
    if (!publicId) {
      return res
        .status(400)
        .json({ success: false, message: 'Pesanan ini belum memiliki foto model.' });
    }

    await db
      .promise()
      .query(
        'UPDATE pesanan SET foto_model_url = NULL, foto_model_public_id = NULL WHERE id_pesanan = ?',
        [id]
      );
    await deleteFromCloudinary(publicId).catch(() => {});

    return res.json({ success: true, message: 'Foto model pesanan berhasil dihapus' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus foto model pesanan' });
  }
};

// 8. Hapus pesanan berdasarkan id_pesanan (beserta aset Cloudinary bila ada)
exports.deletePesanan = (req, res) => {
  const { id } = req.params;

  db.query(
    'SELECT foto_model_public_id FROM pesanan WHERE id_pesanan = ?',
    [id],
    (findErr, rows) => {
      if (findErr) {
        console.error(findErr);
        return res.status(500).json({ success: false, message: 'Gagal memeriksa data pesanan' });
      }
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan!' });
      }

      const oldPublicId = rows[0].foto_model_public_id;
      return db.query('DELETE FROM pesanan WHERE id_pesanan = ?', [id], (err, result) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ success: false, message: 'Gagal menghapus data pesanan' });
        }
        if (result.affectedRows === 0) {
          return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan!' });
        }

        if (oldPublicId) {
          deleteFromCloudinary(oldPublicId).catch(() => {});
        }
        return res.json({ success: true, message: 'Data pesanan berhasil dihapus' });
      });
    }
  );
};
