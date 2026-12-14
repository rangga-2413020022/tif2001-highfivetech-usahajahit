// Smoke test fondasi QA — node:test bawaan Node.js, tanpa dependensi baru.
// Jalankan dari root repo: npm test  (atau: node --test "tests/**/*.test.js")
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { isValidEmail, isValidPassword, isValidIndonesianPhone } from '../helpers/validators.js';

describe('isValidEmail', () => {
  it('menerima email dengan format benar', () => {
    assert.equal(isValidEmail('laila@example.com'), true);
    assert.equal(isValidEmail('anisa.ameylia@student.unpkediri.ac.id'), true);
  });

  it('menolak email tanpa @ atau tanpa domain', () => {
    assert.equal(isValidEmail('laila.example.com'), false);
    assert.equal(isValidEmail('laila@'), false);
    assert.equal(isValidEmail('@example.com'), false);
  });

  it('menolak email kosong dan bukan string', () => {
    assert.equal(isValidEmail(''), false);
    assert.equal(isValidEmail('   '), false);
    assert.equal(isValidEmail(null), false);
    assert.equal(isValidEmail(undefined), false);
    assert.equal(isValidEmail(12345), false);
  });

  it('menolak email yang mengandung spasi', () => {
    assert.equal(isValidEmail('laila intan@example.com'), false);
  });
});

describe('isValidPassword', () => {
  it('menerima kata sandi tepat 8 karakter (batas bawah)', () => {
    assert.equal(isValidPassword('12345678'), true);
  });

  it('menerima kata sandi lebih dari 8 karakter', () => {
    assert.equal(isValidPassword('jahit-aman-2026'), true);
  });

  it('menolak kata sandi 7 karakter (di bawah batas)', () => {
    assert.equal(isValidPassword('1234567'), false);
  });

  it('menolak kata sandi kosong dan bukan string', () => {
    assert.equal(isValidPassword(''), false);
    assert.equal(isValidPassword(null), false);
    assert.equal(isValidPassword(12345678), false);
  });

  it('menolak kata sandi berisi delapan spasi kosong (negatif)', () => {
    assert.equal(isValidPassword('        '), false);
    assert.equal(isValidPassword('            '), false);
  });

  it('menghitung panjang setelah spasi tepi dipangkas (trim)', () => {
    // 8 karakter bermakna dengan spasi tepi tetap diterima.
    assert.equal(isValidPassword('  12345678  '), true);
    // Spasi tepi tidak boleh menggenapkan kata sandi di bawah batas.
    assert.equal(isValidPassword('  1234567  '), false);
    assert.equal(isValidPassword('  abc  '), false);
  });
});

describe('isValidIndonesianPhone', () => {
  it('menerima nomor berawalan 08', () => {
    assert.equal(isValidIndonesianPhone('081234567890'), true);
  });

  it('menerima nomor berawalan +62 dan 62', () => {
    assert.equal(isValidIndonesianPhone('+6281234567890'), true);
    assert.equal(isValidIndonesianPhone('6281234567890'), true);
  });

  it('menerima nomor dengan spasi dan tanda hubung', () => {
    assert.equal(isValidIndonesianPhone('0812-3456-7890'), true);
    assert.equal(isValidIndonesianPhone('+62 812 3456 7890'), true);
  });

  it('menolak nomor terlalu pendek', () => {
    assert.equal(isValidIndonesianPhone('08123'), false);
  });

  it('menolak nomor bukan seluler Indonesia', () => {
    assert.equal(isValidIndonesianPhone('0215551234'), false);
    assert.equal(isValidIndonesianPhone('+15551234567'), false);
  });

  it('menolak masukan kosong dan bukan string', () => {
    assert.equal(isValidIndonesianPhone(''), false);
    assert.equal(isValidIndonesianPhone(null), false);
    assert.equal(isValidIndonesianPhone(81234567890), false);
  });
});
