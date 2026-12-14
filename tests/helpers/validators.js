// Util validasi fondasi QA — Peran 3 DevOps & QA, Tugas 3 Sprint 1.
// Aturan ini menjadi acuan skenario pengujian login/registrasi pada
// docs/test_matrix.md. Berkas ini tidak mengubah kode client/ atau server/;
// tim frontend/backend dapat mengadopsi aturan yang sama pada validasi mereka.

/**
 * Memvalidasi format alamat email sederhana.
 * @param {unknown} email
 * @returns {boolean} true bila format email valid.
 */
export function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  const value = email.trim();
  if (value.length === 0 || value.length > 254) return false;
  // Pola dasar: bagian lokal, "@", domain, dan TLD minimal 2 karakter.
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

/**
 * Memvalidasi kekuatan kata sandi minimal.
 * Syarat Sprint 1: panjang minimal 8 karakter setelah spasi di tepi
 * dipangkas (trim), sehingga string berisi spasi kosong saja — misalnya
 * delapan spasi — tidak pernah lolos sebagai kata sandi yang sah.
 * @param {unknown} password
 * @returns {boolean} true bila kata sandi memenuhi syarat minimal.
 */
export function isValidPassword(password) {
  return typeof password === 'string' && password.trim().length >= 8;
}

/**
 * Memvalidasi nomor telepon seluler Indonesia.
 * Menerima awalan +62, 62, atau 0, diikuti 8 dan 7-11 digit berikutnya.
 * Spasi, tanda hubung, dan titik diabaikan.
 * @param {unknown} phone
 * @returns {boolean} true bila nomor telepon valid.
 */
export function isValidIndonesianPhone(phone) {
  if (typeof phone !== 'string') return false;
  const digits = phone.replace(/[\s.-]/g, '');
  return /^(\+62|62|0)8\d{7,11}$/.test(digits);
}
