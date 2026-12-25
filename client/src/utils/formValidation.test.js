import { describe, it, expect } from 'vitest';
import {
  validatePelangganForm,
  isValidIndonesianPhone,
  normalizePesananPayload,
  isValidMeasurement,
} from './formValidation.js';

describe('Unit Test Logika Form AtelierFlow (Client)', () => {
  it('UT-FE-01: lolos validasi saat no_hp dan nama_pelanggan terisi (positive)', () => {
    const res = validatePelangganForm({ no_hp: '081234567890', nama_pelanggan: 'Siti Rahma' });
    expect(res.valid).toBe(true);
    expect(res.error).toBe('');
  });

  it('UT-FE-02: gagal validasi jika no_hp hanya berisi spasi kosong (negative)', () => {
    const res = validatePelangganForm({ no_hp: '   ', nama_pelanggan: 'Siti Rahma' });
    expect(res.valid).toBe(false);
    expect(res.error).toBe('Nomor HP dan Nama Pelanggan wajib diisi.');
  });

  it('UT-FE-03: menerima nomor HP Indonesia bertanda hubung (positive)', () => {
    expect(isValidIndonesianPhone('0812-3456-7890')).toBe(true);
  });

  it('UT-FE-04: menolak nomor HP terlalu pendek / format salah (negative)', () => {
    expect(isValidIndonesianPhone('12345')).toBe(false);
  });

  it('UT-FE-05: menormalisasi string harga_total dan uang_muka ke Number (positive)', () => {
    const out = normalizePesananPayload({ harga_total: '150000', uang_muka: '50000' });
    expect(out.harga_total).toBe(150000);
    expect(out.uang_muka).toBe(50000);
  });

  it('UT-FE-06: menolak nilai ukuran badan bernilai negatif (negative)', () => {
    expect(isValidMeasurement(-5)).toBe(false);
  });
});