const request = require('supertest');

// Mock koneksi database agar unit test terisolasi, cepat, dan berjalan di CI tanpa .env
jest.mock('../src/config/db', () => {
    const mockQuery = jest.fn();
    const mockPromiseQuery = jest.fn();
    return {
        query: mockQuery,
        promise: () => ({
            query: mockPromiseQuery
        })
    };
});

const db = require('../src/config/db');
const app = require('../src/app');

describe('Unit & Integration Testing REST API Usaha Jahit HighFiveTech', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // TC-01: Positive Case - Health Check Root Endpoint
    test('TC-01 [GET /] - Harus mengembalikan status 200 dan pesan API berjalan normal', async () => {
        const res = await request(app).get('/');

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.message).toContain('API Usaha Jahit HighFiveTech Berjalan Normal');
    });

    // TC-02: Positive Case - Tambah Data Pelanggan Valid
    test('TC-02 [POST /api/pelanggan] - Harus berhasil menambah pelanggan baru (HTTP 201)', async () => {
        db.query.mockImplementation((query, values, callback) => {
            callback(null, { insertId: 1 });
        });

        const payload = {
            no_hp: '081234567890',
            nama_pelanggan: 'Budi Santoso',
            alamat: 'Jl. Dhoho Kediri',
            ukuran_panjang_baju: 70,
            ukuran_lingkar_dada: 100
        };

        const res = await request(app).post('/api/pelanggan').send(payload);

        expect(res.statusCode).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.no_hp).toBe('081234567890');
        expect(db.query).toHaveBeenCalledTimes(1);
    });

    // TC-03: Negative Case - Validasi Input Wajib Kosong
    test('TC-03 [POST /api/pelanggan] - Harus menolak jika no_hp atau nama_pelanggan kosong (HTTP 400)', async () => {
        const res = await request(app).post('/api/pelanggan').send({
            no_hp: '',
            nama_pelanggan: ''
        });

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.message).toBe('Nomor HP dan Nama Pelanggan wajib diisi!');
        expect(db.query).not.toHaveBeenCalled();
    });

    // TC-04: Boundary/Negative Case - Duplikasi Primary Key no_hp
    test('TC-04 [POST /api/pelanggan] - Harus menolak jika no_hp sudah terdaftar / ER_DUP_ENTRY (HTTP 400)', async () => {
        db.query.mockImplementation((query, values, callback) => {
            callback({ code: 'ER_DUP_ENTRY' });
        });

        const res = await request(app).post('/api/pelanggan').send({
            no_hp: '081234567890',
            nama_pelanggan: 'Budi Duplikat'
        });

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.message).toBe('Nomor HP sudah terdaftar sebagai pelanggan lain!');
    });

    // TC-05: Negative Case - Detail Pelanggan Tidak Ditemukan
    test('TC-05 [GET /api/pelanggan/:no_hp] - Harus mengembalikan HTTP 404 jika pelanggan tidak ada', async () => {
        db.query.mockImplementation((query, params, callback) => {
            callback(null, []);
        });

        const res = await request(app).get('/api/pelanggan/089999999999');

        expect(res.statusCode).toBe(404);
        expect(res.body.success).toBe(false);
        expect(res.body.message).toBe('Pelanggan tidak ditemukan!');
    });

    // TC-06: Positive Case - Ringkasan Laporan Operasional
    test('TC-06 [GET /api/laporan/ringkasan] - Harus mengembalikan agregasi ringkasan pesanan & pendapatan (HTTP 200)', async () => {
        db.promise().query
            .mockResolvedValueOnce([[{ jumlah_pesanan: 5 }]])
            .mockResolvedValueOnce([[{ jumlah_aktif: 2 }]])
            .mockResolvedValueOnce([[{ total_pendapatan: '150000.00' }]]);

        const res = await request(app).get('/api/laporan/ringkasan');

        expect(res.statusCode).toBe(200);
        expect(res.body).toEqual({
            jumlah_pesanan: 5,
            jumlah_aktif: 2,
            total_pendapatan: '150000.00'
        });
    });

    // TC-07: Negative Case - Endpoint Tidak Terdaftar
    test('TC-07 [GET /api/rute-tidak-ada] - Harus mengembalikan HTTP 404 Not Found', async () => {
        const res = await request(app).get('/api/rute-tidak-ada');

        expect(res.statusCode).toBe(404);
        expect(res.body.success).toBe(false);
    });
});
