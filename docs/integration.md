# Integrasi End-to-End Usahajahit (Peran 3 DevOps & QA)

## Arsitektur integrasi

Client React (Vite) memanggil REST API Express melalui `VITE_API_URL=/api`
(proxy Vite ke `http://localhost:5000` saat pengembangan). Server membaca
konfigurasi dari variabel lingkungan dan terhubung ke TiDB Cloud (MySQL,
port 4000, TLS).

## Variabel konfigurasi integrasi

| Variabel                                                  | Lokasi        | Keterangan                                    |
| --------------------------------------------------------- | ------------- | --------------------------------------------- |
| `VITE_API_URL`                                            | `client/.env` | Base URL API, `/api` saat dev                 |
| `PORT`                                                    | `server/.env` | Port server, default 5000                     |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | `server/.env` | Kredensial TiDB Cloud, tidak pernah di-commit |
| `CLOUDINARY_URL` / `SUPABASE_URL` + `SUPABASE_KEY`        | `server/.env` | Rencana bucket media cloud (belum aktif)      |

## CORS

Server memakai middleware `cors` (`app.use(cors())`) sehingga origin client
(`http://localhost:5173`) diizinkan memanggil API. Untuk produksi, origin
sebaiknya dibatasi ke domain client resmi.

## Bucket media cloud (rencana)

Unggah gambar pesanan direncanakan memakai Cloudinary/Supabase Storage
free-tier: backend menerima multipart dengan memory buffer, memvalidasi MIME
type dan ukuran, lalu menyimpan URL hasil unggah ke database. Bucket belum
dibuat karena endpoint unggah Peran 2 belum tersedia.

## Pengujian integrasi

`tests/integration/api.integration.test.js` menguji API nyata tanpa mock:
health check, CORS, CRUD pelanggan (create-read-update-delete), daftar
pesanan, ringkasan laporan, dan 404. Jalankan:

```bash
API_BASE_URL=http://localhost:5000 npm run test:integration
```

## Koordinasi penggabungan cabang

Setiap cabang fitur masuk ke `main` lewat PR dengan minimal 1 approval dan
status check `Lint and Test` wajib hijau (ruleset aktif sejak 23 Desember
2026). Konflik diselesaikan di cabang fitur dengan `git merge main` atau
rebase sebelum PR di-merge.
