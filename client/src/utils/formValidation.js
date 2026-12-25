export function validatePelangganForm(form) {
  const noHp = (form.no_hp || '').trim();
  const nama = (form.nama_pelanggan || '').trim();

  if (!noHp || !nama) {
    return { valid: false, error: 'Nomor HP dan Nama Pelanggan wajib diisi.' };
  }
  return { valid: true, error: '' };
}

export function isValidIndonesianPhone(phone) {
  if (typeof phone !== 'string') return false;
  const digits = phone.replace(/[\s.-]/g, '');
  return /^(\+62|62|0)8\d{7,11}$/.test(digits);
}

export function normalizePesananPayload(form) {
  return {
    ...form,
    harga_total: Number(form.harga_total) || 0,
    uang_muka: Number(form.uang_muka) || 0,
  };
}

export function isValidMeasurement(val) {
  if (val === '' || val === null || val === undefined) return true;
  const num = Number(val);
  return !Number.isNaN(num) && num >= 0;
}