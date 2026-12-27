const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...options.headers }
    : { 'Content-Type': 'application/json', ...options.headers };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    throw new Error(json?.message || `Permintaan gagal (HTTP ${res.status})`);
  }

  return json;
}

const buildQuery = (paramsObj = {}) => {
  const params = new URLSearchParams();
  Object.entries(paramsObj).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.append(key, String(value).trim());
    }
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
};

// Pelanggan
export const getPelanggan = (params = {}) => request(`/pelanggan${buildQuery(params)}`);
export const getRekomendasiPelanggan = (noHp) =>
  request(`/pelanggan/${encodeURIComponent(noHp)}/rekomendasi`);
export const createPelanggan = (payload) =>
  request('/pelanggan', { method: 'POST', body: JSON.stringify(payload) });
export const updatePelanggan = (noHp, payload) =>
  request(`/pelanggan/${encodeURIComponent(noHp)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
export const deletePelanggan = (noHp) =>
  request(`/pelanggan/${encodeURIComponent(noHp)}`, { method: 'DELETE' });

// Pesanan
export const getPesanan = (params = {}) => request(`/pesanan${buildQuery(params)}`);
export const getRekomendasiPesanan = () => request('/pesanan/rekomendasi');
export const createPesanan = (payload) =>
  request('/pesanan', { method: 'POST', body: JSON.stringify(payload) });
export const updatePesanan = (id, payload) =>
  request(`/pesanan/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
export const deletePesanan = (id) =>
  request(`/pesanan/${encodeURIComponent(id)}`, { method: 'DELETE' });

// Upload & hapus foto model pesanan (Cloudinary via Multer memoryStorage)
export const uploadFotoPesanan = (id, file) => {
  const formData = new FormData();
  formData.append('foto', file);
  return request(`/pesanan/${encodeURIComponent(id)}/foto`, {
    method: 'POST',
    body: formData,
  });
};
export const deleteFotoPesanan = (id) =>
  request(`/pesanan/${encodeURIComponent(id)}/foto`, { method: 'DELETE' });

// Statistik Dasbor
export const getStatistikDashboard = () => request('/laporan/statistik');