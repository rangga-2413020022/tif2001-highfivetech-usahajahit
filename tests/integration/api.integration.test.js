import test from 'node:test';
import assert from 'node:assert/strict';

// Pengujian integrasi end-to-end terhadap API nyata (bukan mock).
// Jalankan server dulu, lalu: API_BASE_URL=http://localhost:5000 npm run test:integration
const BASE = process.env.API_BASE_URL || 'http://localhost:5000';
const hp = '08' + String(Date.now()).slice(-10);

async function req(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://localhost:5173',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* respons non-JSON */
  }
  return { status: res.status, json, headers: res.headers };
}

test('IT-01 health check API', async () => {
  const r = await req('GET', '/');
  assert.equal(r.status, 200);
  assert.equal(r.json.success, true);
});

test('IT-02 CORS mengizinkan origin client', async () => {
  const r = await req('GET', '/api/pelanggan');
  assert.ok(r.headers.get('access-control-allow-origin'));
});

test('IT-03 create pelanggan', async () => {
  const r = await req('POST', '/api/pelanggan', {
    no_hp: hp,
    nama_pelanggan: 'Uji Integrasi',
    alamat: 'Kediri',
  });
  assert.ok([200, 201].includes(r.status), `status ${r.status}`);
});

test('IT-04 read pelanggan hasil create', async () => {
  const r = await req('GET', `/api/pelanggan/${hp}`);
  assert.equal(r.status, 200);
});

test('IT-05 update pelanggan', async () => {
  const r = await req('PUT', `/api/pelanggan/${hp}`, {
    nama_pelanggan: 'Uji Integrasi Revisi',
    alamat: 'Kediri',
  });
  assert.ok([200, 201].includes(r.status), `status ${r.status}`);
});

test('IT-06 daftar pesanan terbaca', async () => {
  const r = await req('GET', '/api/pesanan');
  assert.equal(r.status, 200);
});

test('IT-07 ringkasan laporan dashboard', async () => {
  const r = await req('GET', '/api/laporan/ringkasan');
  assert.equal(r.status, 200);
});

test('IT-08 endpoint tidak dikenal 404', async () => {
  const r = await req('GET', '/api/tidak-ada');
  assert.equal(r.status, 404);
  assert.equal(r.json.success, false);
});

let pesananId = null;

test('IT-10 create pesanan', async () => {
  const r = await req('POST', '/api/pesanan', {
    no_hp: hp,
    jenis_jahitan: 'Kemeja',
    biaya_total: 150000,
    tanggal_masuk: '2026-12-27',
    tanggal_deadline: '2026-12-30',
  });
  assert.ok([200, 201].includes(r.status), `status ${r.status}`);
  pesananId = r.json?.data?.id_pesanan || null;
});

test('IT-11 update pesanan', async (t) => {
  if (!pesananId) return t.skip('id pesanan tidak dikembalikan API');
  const r = await req('PUT', `/api/pesanan/${pesananId}`, {
    no_hp: hp,
    jenis_jahitan: 'Kemeja',
    biaya_total: 150000,
    tanggal_masuk: '2026-12-27',
    tanggal_deadline: '2026-12-30',
    status_barang: 'Sudah Diambil',
    status_pelunasan: 'Lunas',
  });
  assert.ok([200, 201].includes(r.status), `status ${r.status}`);
});

test('IT-12 delete pesanan uji (cleanup)', async (t) => {
  if (!pesananId) return t.skip('id pesanan tidak dikembalikan API');
  const r = await req('DELETE', `/api/pesanan/${pesananId}`);
  assert.ok([200, 204].includes(r.status), `status ${r.status}`);
});

test('IT-09 delete pelanggan uji (cleanup)', async () => {
  const r = await req('DELETE', `/api/pelanggan/${hp}`);
  assert.ok([200, 204].includes(r.status), `status ${r.status}`);
});

test('IT-13 payload kosong ditolak', async () => {
  const r = await req('POST', '/api/pelanggan', {});
  assert.ok(r.status >= 400, `status ${r.status}`);
});

test('IT-14 skema ringkasan dasbor valid', async () => {
  const r = await req('GET', '/api/laporan/ringkasan');
  assert.equal(r.status, 200);
  assert.equal(typeof r.json, 'object');
  const values = JSON.stringify(r.json);
  assert.ok(values.length > 2, 'ringkasan tidak boleh kosong');
});
