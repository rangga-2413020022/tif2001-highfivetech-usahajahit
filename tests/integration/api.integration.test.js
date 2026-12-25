import test from "node:test";
import assert from "node:assert/strict";

// Pengujian integrasi end-to-end terhadap API nyata (bukan mock).
// Jalankan server dulu, lalu: API_BASE_URL=http://localhost:5000 npm run test:integration
const BASE = process.env.API_BASE_URL || "http://localhost:5000";
const hp = "08" + String(Date.now()).slice(-10);

async function req(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:5173",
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

test("IT-01 health check API", async () => {
  const r = await req("GET", "/");
  assert.equal(r.status, 200);
  assert.equal(r.json.success, true);
});

test("IT-02 CORS mengizinkan origin client", async () => {
  const r = await req("GET", "/api/pelanggan");
  assert.ok(r.headers.get("access-control-allow-origin"));
});

test("IT-03 create pelanggan", async () => {
  const r = await req("POST", "/api/pelanggan", {
    no_hp: hp,
    nama: "Uji Integrasi",
    alamat: "Kediri",
  });
  assert.ok([200, 201].includes(r.status), `status ${r.status}`);
});

test("IT-04 read pelanggan hasil create", async () => {
  const r = await req("GET", `/api/pelanggan/${hp}`);
  assert.equal(r.status, 200);
});

test("IT-05 update pelanggan", async () => {
  const r = await req("PUT", `/api/pelanggan/${hp}`, {
    nama: "Uji Integrasi Revisi",
    alamat: "Kediri",
  });
  assert.ok([200, 201].includes(r.status), `status ${r.status}`);
});

test("IT-06 daftar pesanan terbaca", async () => {
  const r = await req("GET", "/api/pesanan");
  assert.equal(r.status, 200);
});

test("IT-07 ringkasan laporan dashboard", async () => {
  const r = await req("GET", "/api/laporan/ringkasan");
  assert.equal(r.status, 200);
});

test("IT-08 endpoint tidak dikenal 404", async () => {
  const r = await req("GET", "/api/tidak-ada");
  assert.equal(r.status, 404);
  assert.equal(r.json.success, false);
});

test("IT-09 delete pelanggan uji (cleanup)", async () => {
  const r = await req("DELETE", `/api/pelanggan/${hp}`);
  assert.ok([200, 204].includes(r.status), `status ${r.status}`);
});
