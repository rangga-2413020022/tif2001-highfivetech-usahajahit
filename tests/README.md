# Test Suite — Usahajahit HighFiveTech

Struktur dasar pengujian yang disiapkan Peran 3 (QA, DevOps & Integration
Specialist) pada Tugas 3 Sprint 1. Fondasi ini memakai `node:test` bawaan
Node.js sehingga tidak menambah dependensi baru.

## Struktur Folder

```text
tests/
├── README.md          Dokumen ini
├── helpers/           Util bersama untuk pengujian (mis. validators.js)
├── unit/              Uji unit: fungsi murni, tanpa jaringan/database
├── integration/       Uji integrasi: API + database (menyusul Sprint berikutnya)
└── e2e/               Uji end-to-end: alur pengguna di browser (menyusul)
```

Folder `integration/` dan `e2e/` disiapkan strukturnya pada Sprint 1 dan
diisi bertahap mengikuti fitur yang sudah terintegrasi.

## Cara Menjalankan

Dari root repositori:

```bash
npm test
# atau langsung:
node --test "tests/**/*.test.js"
```

Pemeriksaan format kode (lint) dari root repositori:

```bash
npm run lint          # ESLint (flat config: eslint.config.js)
npm run format:check  # Prettier (konfigurasi: .prettierrc.json)
```

## Konvensi Penamaan

- Berkas uji: `<nama-modul>.test.js`, contoh `smoke.test.js`,
  `validators.test.js`, `auth-api.test.js`.
- Kelompok uji memakai `describe('<nama fungsi/modul>')`.
- Kasus uji memakai `it('<perilaku yang diharapkan>')` dalam Bahasa
  Indonesia, misalnya `it('menolak kata sandi 7 karakter (di bawah batas)')`.
- Setiap skenario pada `docs/test_matrix.md` yang sudah terotomasi dirujuk
  dengan ID-nya (mis. `TC-AUTH-01`) pada nama kelompok atau komentar uji.

## Cakupan Sprint 1

- `tests/unit/smoke.test.js` — smoke test validasi email, kata sandi
  minimal 8 karakter, dan nomor telepon Indonesia
  (`tests/helpers/validators.js`), termasuk kasus batas dan kasus negatif.
- Skenario manual dan rencana otomasi lengkap ada di `docs/test_matrix.md`.
