# Matriks Skenario Pengujian Awal — Sprint 1

Disusun oleh Peran 3 (QA, DevOps & Integration Specialist), Kelompok 05
HighFiveTech, untuk Tugas 3 (Implementasi Kode Modular & Protokol Peer Code
Review). Fokus Sprint 1: fondasi sistem, login/registrasi, validasi form,
API autentikasi, keamanan berkas lingkungan, dan otomasi lint/CI.

Status: `Belum diuji` = menunggu eksekusi manual/otomasi; `Terotomasi` =
sudah dicakup test suite di `tests/`; `Lulus`/`Gagal` = hasil eksekusi
terakhir yang tercatat.

| ID         | Modul         | Skenario                                                    | Langkah                                                                                         | Hasil yang Diharapkan                                                                               | Prioritas | Status      |
| ---------- | ------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------- | ----------- |
| TC-AUTH-01 | Login         | Login dengan kredensial valid                               | Buka halaman login, isi email dan kata sandi terdaftar, klik Masuk                              | Pengguna masuk ke dasbor dan sesi/token tersimpan                                                   | Tinggi    | Belum diuji |
| TC-AUTH-02 | Login         | Login dengan kata sandi salah (negatif)                     | Isi email terdaftar dan kata sandi keliru, klik Masuk                                           | Muncul pesan galat kredensial, pengguna tetap di halaman login                                      | Tinggi    | Belum diuji |
| TC-AUTH-03 | Login         | Login dengan email belum terdaftar (negatif)                | Isi email yang tidak ada di database, klik Masuk                                                | Muncul pesan galat tanpa membocorkan keberadaan akun                                                | Tinggi    | Belum diuji |
| TC-AUTH-04 | Registrasi    | Registrasi pengguna baru dengan data valid                  | Isi nama, email, nomor telepon, dan kata sandi valid, klik Daftar                               | Akun dibuat dan pengguna diarahkan ke halaman login/dasbor                                          | Tinggi    | Belum diuji |
| TC-AUTH-05 | Registrasi    | Registrasi dengan email yang sudah dipakai (negatif)        | Daftar memakai email yang sudah terdaftar                                                       | Muncul pesan email sudah digunakan, akun duplikat tidak dibuat                                      | Tinggi    | Belum diuji |
| TC-VAL-01  | Validasi form | Format email tidak valid (negatif)                          | Isi email tanpa "@" atau tanpa domain, kirim form                                               | Form menolak dan menampilkan pesan format email tidak valid                                         | Tinggi    | Terotomasi  |
| TC-VAL-02  | Validasi form | Kata sandi tepat 8 karakter (batas bawah)                   | Isi kata sandi 8 karakter, kirim form                                                           | Kata sandi diterima                                                                                 | Sedang    | Terotomasi  |
| TC-VAL-03  | Validasi form | Kata sandi 7 karakter (di bawah batas)                      | Isi kata sandi 7 karakter, kirim form                                                           | Form menolak dan menampilkan syarat minimal 8 karakter                                              | Tinggi    | Terotomasi  |
| TC-VAL-04  | Validasi form | Nomor telepon Indonesia format +62/08                       | Isi nomor `+62812...` lalu `0812...`, kirim form                                                | Kedua format diterima                                                                               | Sedang    | Terotomasi  |
| TC-VAL-05  | Validasi form | Nomor telepon terlalu pendek/bukan seluler (negatif)        | Isi `08123` dan nomor telepon rumah `021...`                                                    | Form menolak kedua nomor tersebut                                                                   | Sedang    | Terotomasi  |
| TC-VAL-06  | Validasi form | Form dikirim dengan kolom wajib kosong (negatif)            | Kosongkan nama/email/kata sandi, klik kirim                                                     | Setiap kolom wajib menampilkan pesan tidak boleh kosong                                             | Tinggi    | Belum diuji |
| TC-VAL-07  | Validasi form | Kata sandi berisi spasi kosong saja (negatif)               | Isi kata sandi delapan spasi, lalu kata sandi 7 karakter bermakna dengan spasi tepi, kirim form | Keduanya ditolak; panjang dihitung setelah spasi tepi dipangkas (trim), minimal 8 karakter bermakna | Tinggi    | Terotomasi  |
| TC-API-01  | API auth      | `POST /register` data valid                                 | Kirim JSON registrasi valid ke endpoint                                                         | Respons sukses (2xx), kata sandi tersimpan ter-hash (bcrypt)                                        | Tinggi    | Belum diuji |
| TC-API-02  | API auth      | `POST /login` kredensial valid                              | Kirim JSON email dan kata sandi benar                                                           | Respons 200 berisi token JWT                                                                        | Tinggi    | Belum diuji |
| TC-API-03  | API auth      | `POST /login` kata sandi salah (negatif)                    | Kirim JSON email benar, kata sandi keliru                                                       | Respons 401, token tidak diterbitkan                                                                | Tinggi    | Belum diuji |
| TC-API-04  | API auth      | Akses endpoint terproteksi tanpa token (negatif)            | Panggil endpoint terproteksi tanpa header Authorization                                         | Respons 401/403 dari middleware RBAC                                                                | Tinggi    | Belum diuji |
| TC-API-05  | API auth      | Akses endpoint terproteksi dengan token kedaluwarsa (batas) | Panggil endpoint dengan JWT yang sudah kedaluwarsa                                              | Respons 401 dan pengguna diminta login ulang                                                        | Sedang    | Belum diuji |
| TC-SEC-01  | Keamanan .env | Berkas `.env` asli tidak ter-track Git                      | Jalankan `git ls-files` dan periksa daftar berkas                                               | Tidak ada `.env` asli; hanya `.env.example` tanpa nilai rahasia                                     | Tinggi    | Belum diuji |
| TC-SEC-02  | Keamanan .env | Variabel `.env.example` sinkron dengan kode                 | Bandingkan `server/.env.example` dan `client/.env.example` dengan pemakaian di kode             | Semua variabel yang dibaca kode tercantum, tanpa nilai asli                                         | Sedang    | Belum diuji |
| TC-CI-01   | CI/lint       | ESLint memeriksa client dan server                          | Jalankan `npm run lint` di root repo                                                            | Tidak ada error; peringatan `no-unused-vars` tercatat untuk ditindaklanjuti                         | Sedang    | Belum diuji |
| TC-CI-02   | CI/lint       | Prettier memeriksa format kode                              | Jalankan `npm run format:check` di root repo                                                    | Berkas sesuai `.prettierrc.json` atau daftar berkas tidak sesuai ditampilkan                        | Sedang    | Belum diuji |
| TC-CI-03   | CI/lint       | Test suite QA berjalan                                      | Jalankan `npm test` di root repo                                                                | Seluruh uji unit lulus (smoke test validasi)                                                        | Tinggi    | Terotomasi  |

## Catatan QA

- Skenario `Terotomasi` dicakup `tests/unit/smoke.test.js` dengan util
  `tests/helpers/validators.js` (node:test, tanpa dependensi baru).
- Skenario API auth menunggu endpoint `POST /register` dan `POST /login`
  dari Peran 2 serta halaman login/registrasi dari Peran 1 terintegrasi;
  status diperbarui setelah eksekusi manual dengan Postman/Thunder Client
  dan browser.
- Kasus batas (boundary) yang dicakup: kata sandi tepat 8 dan 7 karakter,
  kata sandi spasi kosong dan spasi tepi (TC-VAL-07, ditambahkan setelah
  audit T32 menemukan celah validasi spasi), token kedaluwarsa. Kasus
  negatif mencakup kredensial salah, email duplikat, format tidak valid,
  kolom kosong, dan akses tanpa token.
