const db = require('../config/db');

// Helper untuk merangkum ukuran pelanggan menjadi teks siap baca
const formatRingkasanUkuran = (p) => {
    const bagian = [];
    if (p.ukuran_panjang_baju) bagian.push(`PB: ${p.ukuran_panjang_baju}cm`);
    if (p.ukuran_lingkar_dada) bagian.push(`LD: ${p.ukuran_lingkar_dada}cm`);
    if (p.ukuran_panjang_lengan) bagian.push(`PL: ${p.ukuran_panjang_lengan}cm`);
    if (p.ukuran_lebar_pundak) bagian.push(`LP: ${p.ukuran_lebar_pundak}cm`);
    return bagian.length > 0 ? bagian.join(', ') : 'Ukuran belum diisi';
};

// 1. Ambil semua data pelanggan (bisa cari pakai ?q=nama_atau_hp)
exports.getAllPelanggan = (req, res) => {
    const { q } = req.query;
    let query = 'SELECT * FROM pelanggan';
    const params = [];

    if (q) {
        query += ' WHERE no_hp LIKE ? OR nama_pelanggan LIKE ? OR alamat LIKE ?';
        const keyword = `%${q}%`;
        params.push(keyword, keyword, keyword);
    }

    query += ' ORDER BY created_at DESC';

    db.query(query, params, (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ success: false, message: 'Gagal mengambil data pelanggan' });
        }

        const data = results.map((item) => ({
            ...item,
            ringkasan_ukuran: formatRingkasanUkuran(item)
        }));

        res.json({ success: true, message: 'Berhasil mengambil data pelanggan', data });
    });
};

// 2. Ambil detail 1 pelanggan + riwayat pesanannya berdasarkan no_hp (PK)
exports.getPelangganByHp = (req, res) => {
    const { no_hp } = req.params;

    db.query('SELECT * FROM pelanggan WHERE no_hp = ?', [no_hp], (err, pelangganRows) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ success: false, message: 'Gagal mengambil detail pelanggan' });
        }
        if (pelangganRows.length === 0) {
            return res.status(404).json({ success: false, message: 'Pelanggan tidak ditemukan!' });
        }

        const pelanggan = pelangganRows[0];

        db.query(
            'SELECT * FROM pesanan WHERE no_hp = ? ORDER BY created_at DESC',
            [no_hp],
            (errPesanan, pesananRows) => {
                if (errPesanan) {
                    console.error(errPesanan);
                    return res.status(500).json({ success: false, message: 'Gagal mengambil riwayat pesanan' });
                }

                res.json({
                    success: true,
                    message: 'Berhasil mengambil detail pelanggan',
                    data: {
                        ...pelanggan,
                        ringkasan_ukuran: formatRingkasanUkuran(pelanggan),
                        riwayat_pesanan: pesananRows
                    }
                });
            }
        );
    });
};

// 3. Rekomendasi otomatis dari data pelanggan & riwayat pesanannya
exports.getRekomendasiPelanggan = (req, res) => {
    const { no_hp } = req.params;

    db.query('SELECT * FROM pelanggan WHERE no_hp = ?', [no_hp], (err, pelangganRows) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ success: false, message: 'Gagal memproses rekomendasi' });
        }
        if (pelangganRows.length === 0) {
            return res.status(404).json({ success: false, message: 'Pelanggan belum terdaftar' });
        }

        const pelanggan = pelangganRows[0];

        const queryRiwayat = `
            SELECT jenis_jahitan, deskripsi_model, biaya_total, prioritas, tags, created_at
            FROM pesanan
            WHERE no_hp = ?
            ORDER BY created_at DESC
        `;

        db.query(queryRiwayat, [no_hp], (errHist, history) => {
            if (errHist) {
                console.error(errHist);
                return res.status(500).json({ success: false, message: 'Gagal menganalisis riwayat pesanan' });
            }

            // Cari jenis jahitan yang paling sering dipesan pelanggan ini
            const frekuensiJenis = {};
            let totalBiaya = 0;
            history.forEach((h) => {
                frekuensiJenis[h.jenis_jahitan] = (frekuensiJenis[h.jenis_jahitan] || 0) + 1;
                totalBiaya += Number(h.biaya_total || 0);
            });

            const jenisFavorit = Object.keys(frekuensiJenis).sort(
                (a, b) => frekuensiJenis[b] - frekuensiJenis[a]
            )[0] || null;

            const pesananTerakhir = history[0] || null;

            res.json({
                success: true,
                message: 'Rekomendasi berdasarkan data pelanggan berhasil dibuat',
                data: {
                    no_hp: pelanggan.no_hp,
                    nama_pelanggan: pelanggan.nama_pelanggan,
                    rekomendasi_ukuran: {
                        ukuran_panjang_baju: pelanggan.ukuran_panjang_baju,
                        ukuran_lingkar_dada: pelanggan.ukuran_lingkar_dada,
                        ukuran_panjang_lengan: pelanggan.ukuran_panjang_lengan,
                        ukuran_lebar_pundak: pelanggan.ukuran_lebar_pundak,
                        catatan_ukuran: pelanggan.catatan_ukuran,
                        ringkasan: formatRingkasanUkuran(pelanggan)
                    },
                    rekomendasi_pesanan: {
                        total_order_sebelumnya: history.length,
                        jenis_jahitan_favorit: jenisFavorit,
                        estimasi_biaya_rata_rata: history.length > 0 ? Math.round(totalBiaya / history.length) : 0,
                        referensi_order_terakhir: pesananTerakhir
                    }
                }
            });
        });
    });
};

// 4. Tambah pelanggan baru (no_hp sebagai PK)
exports.createPelanggan = (req, res) => {
    const {
        no_hp,
        nama_pelanggan,
        alamat,
        ukuran_panjang_baju,
        ukuran_lingkar_dada,
        ukuran_panjang_lengan,
        ukuran_lebar_pundak,
        catatan_ukuran
    } = req.body;

    if (!no_hp || !nama_pelanggan) {
        return res.status(400).json({ success: false, message: 'Nomor HP dan Nama Pelanggan wajib diisi!' });
    }

    const cleanHp = String(no_hp).trim();
    const query = `
        INSERT INTO pelanggan (no_hp, nama_pelanggan, alamat, ukuran_panjang_baju, ukuran_lingkar_dada, ukuran_panjang_lengan, ukuran_lebar_pundak, catatan_ukuran) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        cleanHp,
        nama_pelanggan.trim(),
        alamat || null,
        ukuran_panjang_baju || null,
        ukuran_lingkar_dada || null,
        ukuran_panjang_lengan || null,
        ukuran_lebar_pundak || null,
        catatan_ukuran || null
    ];

    db.query(query, values, (err) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ success: false, message: 'Nomor HP sudah terdaftar sebagai pelanggan lain!' });
            }
            console.error(err);
            return res.status(500).json({ success: false, message: 'Gagal menambahkan pelanggan' });
        }
        res.status(201).json({
            success: true,
            message: 'Pelanggan berhasil ditambahkan',
            data: { no_hp: cleanHp, nama_pelanggan: nama_pelanggan.trim() }
        });
    });
};

// 5. Update data pelanggan & ukurannya berdasarkan no_hp
exports.updatePelanggan = (req, res) => {
    const { no_hp } = req.params;
    const {
        nama_pelanggan,
        alamat,
        ukuran_panjang_baju,
        ukuran_lingkar_dada,
        ukuran_panjang_lengan,
        ukuran_lebar_pundak,
        catatan_ukuran
    } = req.body;

    if (!nama_pelanggan) {
        return res.status(400).json({ success: false, message: 'Nama Pelanggan wajib diisi!' });
    }

    const query = `
        UPDATE pelanggan 
        SET nama_pelanggan = ?, alamat = ?, ukuran_panjang_baju = ?, ukuran_lingkar_dada = ?, ukuran_panjang_lengan = ?, ukuran_lebar_pundak = ?, catatan_ukuran = ? 
        WHERE no_hp = ?
    `;

    const values = [
        nama_pelanggan.trim(),
        alamat || null,
        ukuran_panjang_baju || null,
        ukuran_lingkar_dada || null,
        ukuran_panjang_lengan || null,
        ukuran_lebar_pundak || null,
        catatan_ukuran || null,
        no_hp
    ];

    db.query(query, values, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ success: false, message: 'Gagal memperbarui data pelanggan' });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Pelanggan tidak ditemukan!' });
        }
        res.json({ success: true, message: 'Data pelanggan & ukuran berhasil diperbarui' });
    });
};

// 6. Hapus pelanggan berdasarkan no_hp
exports.deletePelanggan = (req, res) => {
    const { no_hp } = req.params;
    const query = 'DELETE FROM pelanggan WHERE no_hp = ?';

    db.query(query, [no_hp], (err, result) => {
        if (err) {
            if (err.code === 'ER_ROW_IS_REFERENCED_2') {
                return res.status(400).json({
                    success: false,
                    message: 'Pelanggan tidak bisa dihapus karena masih memiliki riwayat pesanan!'
                });
            }
            console.error(err);
            return res.status(500).json({ success: false, message: 'Gagal menghapus data pelanggan' });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Pelanggan tidak ditemukan!' });
        }
        res.json({ success: true, message: 'Data pelanggan berhasil dihapus' });
    });
};