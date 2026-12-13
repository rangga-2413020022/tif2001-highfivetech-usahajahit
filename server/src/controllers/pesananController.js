const db = require('../config/db');

// Helper membentuk rincian gabungan (jenis jahitan + model + ukuran pelanggan)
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
        tags_list: row.tags ? row.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        preferensi_ukuran: {
            ukuran_panjang_baju: row.ukuran_panjang_baju,
            ukuran_lingkar_dada: row.ukuran_lingkar_dada,
            ukuran_panjang_lengan: row.ukuran_panjang_lengan,
            ukuran_lebar_pundak: row.ukuran_lebar_pundak,
            catatan_ukuran: row.catatan_ukuran,
            ringkasan: teksUkuran
        },
        rincian: `${row.jenis_jahitan}${teksModel} — Ukuran: ${teksUkuran}${teksCatatan}`
    };
};

// 1. Ambil semua pesanan (JOIN pelanggan & ukuran) + Filter (q, status_pelunasan, status_barang, prioritas, tag)
exports.getAllPesanan = (req, res) => {
    const { q, status_pelunasan, status_barang, prioritas, tag } = req.query;

    let query = `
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
        WHERE 1=1
    `;
    const params = [];

    if (q) {
        query += ' AND (pelanggan.nama_pelanggan LIKE ? OR pesanan.no_hp LIKE ? OR pesanan.jenis_jahitan LIKE ?)';
        const keyword = `%${q}%`;
        params.push(keyword, keyword, keyword);
    }
    if (status_pelunasan) {
        query += ' AND pesanan.status_pelunasan = ?';
        params.push(status_pelunasan);
    }
    if (status_barang) {
        query += ' AND pesanan.status_barang = ?';
        params.push(status_barang);
    }
    if (prioritas) {
        query += ' AND pesanan.prioritas = ?';
        params.push(prioritas);
    }
    if (tag) {
        query += ' AND pesanan.tags LIKE ?';
        params.push(`%${tag}%`);
    }

    query += ' ORDER BY pesanan.created_at DESC';

    db.query(query, params, (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ success: false, message: 'Gagal mengambil data pesanan' });
        }

        const data = results.map(bentukRincianPesanan);
        res.json({ success: true, message: 'Berhasil mengambil data pesanan', data });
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
        res.json({
            success: true,
            message: 'Berhasil mengambil detail pesanan',
            data: bentukRincianPesanan(results[0])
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
            return res.status(500).json({ success: false, message: 'Gagal mengambil rekomendasi antrean' });
        }

        db.query(queryJenisPopuler, (err2, jenisPopuler) => {
            if (err2) {
                console.error(err2);
                return res.status(500).json({ success: false, message: 'Gagal mengambil rekomendasi layanan' });
            }

            res.json({
                success: true,
                message: 'Rekomendasi dari data pesanan berhasil dibuat',
                data: {
                    rekomendasi_dikerjakan_duluan: antreanUtama.map(bentukRincianPesanan),
                    rekomendasi_jenis_jahitan_populer: jenisPopuler.map((j) => ({
                        jenis_jahitan: j.jenis_jahitan,
                        total_order: j.jumlah,
                        rata_rata_biaya: Math.round(Number(j.rata_rata_biaya || 0))
                    }))
                }
            });
        });
    });
};

// 4. Tambah pesanan baru (termasuk Tag-in)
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
        tanggal_deadline
    } = req.body;

    if (!no_hp || !jenis_jahitan || !biaya_total || !tanggal_masuk || !tanggal_deadline) {
        return res.status(400).json({
            success: false,
            message: 'Data wajib (No HP, Jenis Jahitan, Biaya, Tanggal Masuk & Deadline) harus diisi!'
        });
    }

    if (Number(biaya_total) < 0) {
        return res.status(400).json({ success: false, message: 'Biaya total tidak boleh negatif!' });
    }

    const formattedTags = Array.isArray(tags) ? tags.join(', ') : (tags || null);

    const query = `
        INSERT INTO pesanan (no_hp, jenis_jahitan, deskripsi_model, biaya_total, status_pelunasan, status_barang, prioritas, tags, tanggal_masuk, tanggal_deadline) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        String(no_hp).trim(),
        jenis_jahitan.trim(),
        deskripsi_model || null,
        biaya_total,
        status_pelunasan || 'Belum Lunas',
        status_barang || 'Belum Diambil',
        prioritas || 'Biasa',
        formattedTags,
        tanggal_masuk,
        tanggal_deadline
    ];

    db.query(query, values, (err, result) => {
        if (err) {
            if (err.code === 'ER_NO_REFERENCED_ROW_2') {
                return res.status(400).json({
                    success: false,
                    message: 'Nomor HP pelanggan belum terdaftar! Daftarkan pelanggan terlebih dahulu.'
                });
            }
            console.error(err);
            return res.status(500).json({ success: false, message: 'Gagal menambahkan pesanan' });
        }
        res.status(201).json({
            success: true,
            message: 'Pesanan berhasil ditambahkan',
            data: { id_pesanan: result.insertId, no_hp, jenis_jahitan, tags: formattedTags }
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
        tanggal_deadline
    } = req.body;

    if (!jenis_jahitan || !biaya_total || !tanggal_masuk || !tanggal_deadline) {
        return res.status(400).json({
            success: false,
            message: 'Jenis Jahitan, Biaya Total, Tanggal Masuk, dan Deadline wajib diisi!'
        });
    }

    const formattedTags = Array.isArray(tags) ? tags.join(', ') : (tags || null);

    const query = `
        UPDATE pesanan 
        SET jenis_jahitan = ?, deskripsi_model = ?, biaya_total = ?, status_pelunasan = ?, status_barang = ?, prioritas = ?, tags = ?, tanggal_masuk = ?, tanggal_deadline = ? 
        WHERE id_pesanan = ?
    `;

    const values = [
        jenis_jahitan.trim(),
        deskripsi_model || null,
        biaya_total,
        status_pelunasan,
        status_barang,
        prioritas,
        formattedTags,
        tanggal_masuk,
        tanggal_deadline,
        id
    ];

    db.query(query, values, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ success: false, message: 'Gagal memperbarui data pesanan' });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan!' });
        }
        res.json({ success: true, message: 'Data pesanan berhasil diperbarui' });
    });
};

// 6. Hapus pesanan berdasarkan id_pesanan
exports.deletePesanan = (req, res) => {
    const { id } = req.params;
    const query = 'DELETE FROM pesanan WHERE id_pesanan = ?';

    db.query(query, [id], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ success: false, message: 'Gagal menghapus data pesanan' });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan!' });
        }
        res.json({ success: true, message: 'Data pesanan berhasil dihapus' });
    });
};