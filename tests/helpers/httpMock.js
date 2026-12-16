// Mock HTTP untuk pengujian kontrak API autentikasi — Peran 3 QA.
// Meniru pola req/res Express (status().json()) dan kontrak endpoint
// auth (register/login/otorisasi peran) TANPA menyentuh kode client/
// atau server/ milik Peran 1 dan Peran 2. Validasi memakai helper QA
// yang sama dengan smoke test (validators.js).
import { isValidEmail, isValidPassword } from './validators.js';

/** Membuat objek request mock ala Express. */
export function createMockReq({ body = {}, headers = {}, user = null } = {}) {
  return { body, headers, user };
}

/** Membuat objek response mock ala Express: status(code).json(payload). */
export function createMockRes() {
  return {
    statusCode: null,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };
}

/**
 * Membuat handler auth mock dengan penyimpanan pengguna in-memory.
 * Kontrak status mengikuti konvensi REST API autentikasi:
 * 201 register sukses, 200 login sukses, 400 input tidak valid,
 * 401 kredensial/token tidak sah, 403 peran tidak berhak.
 */
export function createAuthHandlers(seedUsers = []) {
  const users = new Map(seedUsers.map((u) => [u.email, { ...u }]));

  function register(req, res) {
    const { email, password, role = 'pelanggan' } = req.body ?? {};
    if (!isValidEmail(email) || !isValidPassword(password)) {
      return res.status(400).json({ message: 'Email atau kata sandi tidak valid' });
    }
    if (users.has(email)) {
      return res.status(400).json({ message: 'Email sudah terdaftar' });
    }
    users.set(email, { email, password, role });
    return res.status(201).json({ message: 'Registrasi berhasil', email, role });
  }

  function login(req, res) {
    const { email, password } = req.body ?? {};
    const user = users.get(email);
    if (!user || user.password !== password) {
      return res.status(401).json({ message: 'Email atau kata sandi salah' });
    }
    return res
      .status(200)
      .json({ message: 'Login berhasil', token: `mock-token-${user.role}`, role: user.role });
  }

  function requireAuth(req, res, next) {
    const header = req.headers?.authorization ?? '';
    if (!header.startsWith('Bearer ') || header.slice(7).trim() === '') {
      return res.status(401).json({ message: 'Token tidak ditemukan' });
    }
    req.user = { role: header.slice(7).replace('mock-token-', '') };
    return next();
  }

  function requireAdmin(req, res, next) {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Akses khusus admin' });
    }
    return next();
  }

  return { register, login, requireAuth, requireAdmin };
}
