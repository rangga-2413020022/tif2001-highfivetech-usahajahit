// Unit test controller backend (Peran 2 - Backend & Database Engineer, Tugas 4)
// Menggunakan built-in node:test agar selaras dengan pipeline GitHub Actions CI root.
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

// Mock modul database sebelum controller dimuat agar tidak membuka koneksi TiDB Cloud
const dbPath = require.resolve('../src/config/db');
let queryImpl = () => {};
let promiseQueryImpl = async () => [[]];
let queryCalls = 0;
let promiseCalls = [];

const mockDb = {
  query: (sql, params, cb) => {
    queryCalls += 1;
    if (typeof params === 'function') {
      return queryImpl(sql, [], params);
    }
    return queryImpl(sql, params, cb);
  },
  promise: () => ({
    query: async (sql, params) => {
      promiseCalls.push({ sql, params });
      return promiseQueryImpl(sql, params);
    },
  }),
};

require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: mockDb,
};

const {
  getAllPelanggan,
  getPelangganByHp,
  createPelanggan,
} = require('../src/controllers/pelangganController');
const { getRingkasanLaporan } = require('../src/controllers/laporanController');

const createMockRes = () => ({
  statusCode: 200,
  payload: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(data) {
    this.payload = data;
    return this;
  },
});

describe('Unit test controller backend Usaha Jahit HighFiveTech', () => {
  beforeEach(() => {
    queryImpl = () => {};
    promiseQueryImpl = async () => [[]];
    queryCalls = 0;
    promiseCalls = [];
  });

  it('TC-01 [Positive] createPelanggan sukses (HTTP 201) dan merapikan spasi input', () => {
    queryImpl = (sql, params, cb) => {
      assert.match(sql, /INSERT INTO pelanggan/);
      assert.equal(params[0], '081234567890');
      assert.equal(params[1], 'Budi Santoso');
      cb(null, { insertId: 1 });
    };

    const req = {
      body: {
        no_hp: ' 081234567890 ',
        nama_pelanggan: ' Budi Santoso ',
        alamat: 'Jl. Dhoho Kediri',
        ukuran_panjang_baju: 70,
        ukuran_lingkar_dada: 100,
      },
    };
    const res = createMockRes();

    createPelanggan(req, res);

    assert.equal(res.statusCode, 201);
    assert.equal(res.payload.success, true);
    assert.equal(res.payload.data.no_hp, '081234567890');
    assert.equal(res.payload.data.nama_pelanggan, 'Budi Santoso');
    assert.equal(queryCalls, 1);
  });

  it('TC-02 [Negative] createPelanggan menolak jika no_hp atau nama kosong (HTTP 400)', () => {
    const req = {
      body: {
        no_hp: '',
        nama_pelanggan: '',
      },
    };
    const res = createMockRes();

    createPelanggan(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.payload.success, false);
    assert.equal(res.payload.message, 'Nomor HP dan Nama Pelanggan wajib diisi!');
    assert.equal(queryCalls, 0);
  });

  it('TC-03 [Boundary] createPelanggan menolak duplikasi PK no_hp ER_DUP_ENTRY (HTTP 400)', () => {
    queryImpl = (sql, params, cb) => {
      assert.match(sql, /INSERT INTO pelanggan/);
      assert.equal(params[0], '081234567890');
      cb({ code: 'ER_DUP_ENTRY' });
    };

    const req = {
      body: {
        no_hp: '081234567890',
        nama_pelanggan: 'Budi Duplikat',
      },
    };
    const res = createMockRes();

    createPelanggan(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.payload.success, false);
    assert.equal(res.payload.message, 'Nomor HP sudah terdaftar sebagai pelanggan lain!');
  });

  it('TC-04 [Negative] getPelangganByHp mengembalikan HTTP 404 jika data tidak ditemukan', () => {
    queryImpl = (sql, params, cb) => {
      assert.match(sql, /SELECT \* FROM pelanggan WHERE no_hp = \?/);
      assert.deepEqual(params, ['089999999999']);
      cb(null, []);
    };

    const req = { params: { no_hp: '089999999999' } };
    const res = createMockRes();

    getPelangganByHp(req, res);

    assert.equal(res.statusCode, 404);
    assert.equal(res.payload.success, false);
    assert.equal(res.payload.message, 'Pelanggan tidak ditemukan!');
  });

  it('TC-05 [Positive] getAllPelanggan pencarian ?q= dan format ringkasan_ukuran (HTTP 200)', () => {
    queryImpl = (sql, params, cb) => {
      assert.match(sql, /WHERE no_hp LIKE \?/);
      assert.deepEqual(params, ['%Budi%', '%Budi%', '%Budi%']);
      cb(null, [
        {
          no_hp: '081234567890',
          nama_pelanggan: 'Budi Santoso',
          ukuran_panjang_baju: 70,
          ukuran_lingkar_dada: 100,
          ukuran_panjang_lengan: null,
          ukuran_lebar_pundak: null,
        },
      ]);
    };

    const req = { query: { q: 'Budi' } };
    const res = createMockRes();

    getAllPelanggan(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.payload.success, true);
    assert.equal(res.payload.data[0].ringkasan_ukuran, 'PB: 70cm, LD: 100cm');
  });

  it('TC-06 [Positive] getRingkasanLaporan mengembalikan agregasi kolom status_barang & biaya_total (HTTP 200)', async () => {
    const responses = [
      [[{ jumlah_pesanan: 5 }]],
      [[{ jumlah_aktif: 2 }]],
      [[{ total_pendapatan: '150000.00' }]],
    ];
    let idx = 0;
    promiseQueryImpl = async () => {
      const result = responses[idx];
      idx += 1;
      return result;
    };

    const res = createMockRes();
    await getRingkasanLaporan({}, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.payload, {
      jumlah_pesanan: 5,
      jumlah_aktif: 2,
      total_pendapatan: '150000.00',
    });
    assert.equal(promiseCalls.length, 3);
    assert.match(promiseCalls[1].sql, /status_barang != 'Sudah Diambil'/);
    assert.match(promiseCalls[2].sql, /SUM\(biaya_total\)/);
  });

  it('TC-07 [Negative] getRingkasanLaporan menangani error koneksi DB dengan HTTP 500', async () => {
    promiseQueryImpl = async () => {
      throw new Error('Koneksi TiDB terputus');
    };

    const res = createMockRes();
    await getRingkasanLaporan({}, res);

    assert.equal(res.statusCode, 500);
    assert.equal(res.payload.message, 'Gagal mengambil ringkasan laporan');
    assert.equal(res.payload.error, 'Koneksi TiDB terputus');
  });
});