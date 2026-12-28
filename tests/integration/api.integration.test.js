import test from 'node:test';
import assert from 'node:assert/strict';

// Pengujian integrasi end-to-end terhadap API nyata (bukan mock).
// Jalankan server dulu, lalu: API_BASE_URL=http://localhost:5000 npm run test:integration
const BASE = process.env.API_BASE_URL || 'http://localhost:5000';
// Origin client yang diizinkan CORS server; kosongkan (API_ORIGIN=) untuk
// pengujian server-ke-server terhadap produksi tanpa header Origin.
const ORIGIN = process.env.API_ORIGIN ?? 'http://localhost:5173';
const hp = '08' + String(Date.now()).slice(-10);

async function req(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(ORIGIN ? { Origin: ORIGIN } : {}),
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
  const r = await req('GET', '/api/laporan/statistik');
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

test('IT-13 payload kosong ditolak', async () => {
  const r = await req('POST', '/api/pelanggan', {});
  assert.ok(r.status >= 400, `status ${r.status}`);
});

test('IT-14 nilai numerik statistik dasbor konsisten', async () => {
  const r = await req('GET', '/api/laporan/statistik');
  assert.equal(r.status, 200);
  assert.equal(r.json.success, true);
  const d = r.json.data;
  const ringkasan = d.ringkasan;
  const kolom = [
    'total_pelanggan',
    'total_pesanan',
    'pesanan_aktif',
    'pesanan_selesai',
    'total_pendapatan',
    'pendapatan_lunas',
    'piutang_belum_lunas',
  ];
  for (const k of kolom) {
    assert.equal(typeof ringkasan[k], 'number', k + ' harus numerik');
    assert.ok(Number.isFinite(ringkasan[k]) && ringkasan[k] >= 0, k + ' tidak boleh negatif');
  }
  assert.equal(
    ringkasan.pesanan_aktif + ringkasan.pesanan_selesai,
    ringkasan.total_pesanan,
    'aktif + selesai harus sama dengan total pesanan',
  );
  const jumlahStatus = d.distribusi.status_barang.reduce((a, x) => a + x.jumlah, 0);
  assert.equal(jumlahStatus, ringkasan.total_pesanan, 'distribusi status harus menjumlah ke total');
  const nominalPelunasan = d.distribusi.status_pelunasan.reduce((a, x) => a + x.nominal, 0);
  assert.equal(
    nominalPelunasan,
    ringkasan.total_pendapatan,
    'nominal pelunasan harus sama dengan pendapatan',
  );
  const biayaKategori = d.distribusi.kategori_jahitan.reduce((a, x) => a + x.total_biaya, 0);
  assert.equal(
    biayaKategori,
    ringkasan.total_pendapatan,
    'biaya per kategori harus sama dengan pendapatan',
  );
  for (const tren of d.tren_bulanan) {
    assert.match(tren.bulan, /^[0-9]{4}-[0-9]{2}$/);
    assert.ok(tren.jumlah_pesanan >= 0 && tren.total_pendapatan >= 0);
  }
});

test('IT-15 pencarian pelanggan dengan parameter q', async () => {
  const r = await req('GET', '/api/pelanggan?q=Uji%20Integrasi');
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.json.data), 'data hasil pencarian harus berupa array');
  for (const item of r.json.data) {
    const gabungan = `${item.no_hp} ${item.nama_pelanggan} ${item.alamat || ''}`.toLowerCase();
    assert.ok(gabungan.includes('uji integrasi'), `hasil tidak relevan: ${gabungan}`);
  }
  const kosong = await req('GET', '/api/pelanggan?q=zzz-tidak-ada-xyz');
  assert.equal(kosong.status, 200);
  assert.equal(kosong.json.data.length, 0);
  assert.equal(kosong.json.pagination.total, 0);
});

test('IT-16 paginasi pesanan page dan limit dengan metadata', async () => {
  const r = await req('GET', '/api/pesanan?page=1&limit=5');
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.json.data), 'data paginasi harus berupa array');
  assert.ok(r.json.data.length <= 5, `data melebihi limit: ${r.json.data.length}`);
  const p = r.json.pagination;
  assert.equal(p.page, 1);
  assert.equal(p.limit, 5);
  assert.ok(p.total >= r.json.data.length, 'total tidak boleh lebih kecil dari data halaman ini');
  assert.equal(p.total_pages, Math.ceil(p.total / 5));
  assert.equal(p.has_prev, false);
  assert.equal(p.has_next, p.page < p.total_pages);
});

test('IT-17 unggahan berkas ilegal dan melebihi 2 MB ditolak', async () => {
  const formIlegal = new FormData();
  formIlegal.append('foto', new Blob(['bukan gambar'], { type: 'text/plain' }), 'catatan.txt');
  const ilegal = await fetch(`${BASE}/api/pesanan/999999/foto`, {
    method: 'POST',
    headers: ORIGIN ? { Origin: ORIGIN } : {},
    body: formIlegal,
  });
  assert.equal(ilegal.status, 400, `MIME ilegal harus ditolak 400, dapat ${ilegal.status}`);

  const formBesar = new FormData();
  const berkasBesar = new Blob([new Uint8Array(2 * 1024 * 1024 + 1)], { type: 'image/png' });
  formBesar.append('foto', berkasBesar, 'besar.png');
  const besar = await fetch(`${BASE}/api/pesanan/999999/foto`, {
    method: 'POST',
    headers: ORIGIN ? { Origin: ORIGIN } : {},
    body: formBesar,
  });
  assert.equal(besar.status, 400, `berkas >2 MB harus ditolak 400, dapat ${besar.status}`);
});

test('IT-18 unggahan gambar valid tersimpan di Cloudinary', async () => {
  // Pesanan khusus IT-18 (pesanan suite sudah dihapus IT-12); pelanggan uji
  // masih ada karena IT-09 berjalan paling akhir. Cleanup di finally agar
  // foto dan pesanan uji tetap terhapus walau assertion unggahan gagal.
  let idPesananFoto = null;
  let fotoTerunggah = false;
  try {
    const buat = await req('POST', '/api/pesanan', {
      no_hp: hp,
      jenis_jahitan: 'Kemeja',
      biaya_total: 150000,
      tanggal_masuk: '2026-12-27',
      tanggal_deadline: '2026-12-30',
    });
    assert.ok([200, 201].includes(buat.status), `status ${buat.status}`);
    idPesananFoto = buat.json?.data?.id_pesanan || null;
    assert.ok(idPesananFoto, 'id pesanan IT-18 tidak dikembalikan API');

    // PNG 1x1 valid (70 byte, magic bytes 89 50 4E 47 0D 0A 1A 0A).
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
      'base64'
    );
    assert.deepEqual([...png.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47]);
    const form = new FormData();
    form.append('foto', new Blob([png], { type: 'image/png' }), 'uji-1x1.png');
    const unggah = await fetch(`${BASE}/api/pesanan/${idPesananFoto}/foto`, {
      method: 'POST',
      headers: ORIGIN ? { Origin: ORIGIN } : {},
      body: form,
    });
    fotoTerunggah = unggah.ok;
    const teks = await unggah.text();
    let json = null;
    try {
      json = JSON.parse(teks);
    } catch {
      /* respons non-JSON */
    }
    assert.equal(unggah.status, 200, `unggahan valid harus 200, dapat ${unggah.status}: ${teks}`);
    assert.equal(json?.success, true);
    assert.equal(typeof json?.data?.foto_model_url, 'string', 'foto_model_url harus string');
    assert.ok(
      json.data.foto_model_url.includes('res.cloudinary.com'),
      `foto_model_url bukan URL Cloudinary: ${json.data.foto_model_url}`
    );
  } finally {
    if (idPesananFoto && fotoTerunggah) {
      const hapusFoto = await fetch(`${BASE}/api/pesanan/${idPesananFoto}/foto`, {
        method: 'DELETE',
        headers: ORIGIN ? { Origin: ORIGIN } : {},
      });
      assert.ok([200, 204].includes(hapusFoto.status), `hapus foto status ${hapusFoto.status}`);
    }
    if (idPesananFoto) {
      const hapusPesanan = await req('DELETE', `/api/pesanan/${idPesananFoto}`);
      assert.ok(
        [200, 204].includes(hapusPesanan.status),
        `hapus pesanan IT-18 status ${hapusPesanan.status}`
      );
    }
  }
});

test('IT-09 delete pelanggan uji (cleanup)', async () => {
  const r = await req('DELETE', `/api/pelanggan/${hp}`);
  assert.ok([200, 204].includes(r.status), `status ${r.status}`);
});
