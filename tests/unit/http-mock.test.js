// Unit test kontrak API autentikasi dengan mock HTTP — Peran 3 QA, Tugas 4.
// Skenario UT-17 s.d. UT-22 pada laporan T41. Tidak menyentuh client/server.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { createAuthHandlers, createMockReq, createMockRes } from '../helpers/httpMock.js';

const seed = [{ email: 'admin@usahajahit.id', password: 'jahit-aman-2026', role: 'admin' }];

describe('kontrak API auth (mock HTTP)', () => {
  it('UT-17 register input tidak valid ditolak 400', () => {
    const { register } = createAuthHandlers(seed);
    const res = createMockRes();
    register(createMockReq({ body: { email: 'bukan-email', password: '123' } }), res);
    assert.equal(res.statusCode, 400);
  });

  it('UT-18 login kata sandi salah ditolak 401', () => {
    const { login } = createAuthHandlers(seed);
    const res = createMockRes();
    login(createMockReq({ body: { email: 'admin@usahajahit.id', password: 'salah-total' } }), res);
    assert.equal(res.statusCode, 401);
    assert.equal(res.payload.token, undefined);
  });

  it('UT-19 akses tanpa token ditolak 401', () => {
    const { requireAuth } = createAuthHandlers(seed);
    const res = createMockRes();
    let nextCalled = false;
    requireAuth(createMockReq(), res, () => {
      nextCalled = true;
    });
    assert.equal(res.statusCode, 401);
    assert.equal(nextCalled, false);
  });

  it('UT-20 peran bukan admin ditolak 403', () => {
    const { requireAdmin } = createAuthHandlers(seed);
    const res = createMockRes();
    let nextCalled = false;
    requireAdmin(createMockReq({ user: { role: 'pelanggan' } }), res, () => {
      nextCalled = true;
    });
    assert.equal(res.statusCode, 403);
    assert.equal(nextCalled, false);
  });

  it('UT-21 login sukses 200 dan menerima token', () => {
    const { login } = createAuthHandlers(seed);
    const res = createMockRes();
    login(
      createMockReq({ body: { email: 'admin@usahajahit.id', password: 'jahit-aman-2026' } }),
      res
    );
    assert.equal(res.statusCode, 200);
    assert.equal(typeof res.payload.token, 'string');
    assert.ok(res.payload.token.length > 0);
  });

  it('UT-22 register sukses 201', () => {
    const { register } = createAuthHandlers(seed);
    const res = createMockRes();
    register(
      createMockReq({ body: { email: 'laila@example.com', password: 'jahit-aman-2026' } }),
      res
    );
    assert.equal(res.statusCode, 201);
    assert.equal(res.payload.email, 'laila@example.com');
  });
});
