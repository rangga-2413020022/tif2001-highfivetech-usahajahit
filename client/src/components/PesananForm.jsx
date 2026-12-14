import React, { useState } from 'react';
import { tambahPesanan } from '../services/pesananService';

export default function PesananForm({ pelangganList = [], onSuccess }) {
  const [form, setForm] = useState({
    no_hp: '',
    jenis_jahitan: '',
    deskripsi_model: '',
    biaya_total: '',
    status_pelunasan: 'Belum Lunas',
    prioritas: 'Normal',
    tanggal_masuk: '',
    tanggal_deadline: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.no_hp || !form.jenis_jahitan.trim() || !form.biaya_total) {
      setError('Pelanggan, jenis jahitan, dan total biaya wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      await tambahPesanan(form);
      setForm({
        no_hp: '',
        jenis_jahitan: '',
        deskripsi_model: '',
        biaya_total: '',
        status_pelunasan: 'Belum Lunas',
        prioritas: 'Normal',
        tanggal_masuk: '',
        tanggal_deadline: '',
      });
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card-form">
      <h3>Buat Pesanan Jahitan Baru</h3>
      {error && <p style={{ color: '#dc2626', fontSize: '13px' }}>{error}</p>}
      <select name="no_hp" value={form.no_hp} onChange={handleChange}>
        <option value="">-- Pilih Pelanggan --</option>
        {pelangganList.map((p) => (
          <option key={p.no_hp} value={p.no_hp}>
            {p.nama_pelanggan} ({p.no_hp})
          </option>
        ))}
      </select>
      <input name="jenis_jahitan" value={form.jenis_jahitan} onChange={handleChange} placeholder="Jenis Jahitan (Contoh: Kebaya, Kemeja)" />
      <textarea name="deskripsi_model" value={form.deskripsi_model} onChange={handleChange} placeholder="Deskripsi model & bahan" />
      <input name="biaya_total" type="number" value={form.biaya_total} onChange={handleChange} placeholder="Total Biaya (Rp)" />
      <select name="status_pelunasan" value={form.status_pelunasan} onChange={handleChange}>
        <option value="Belum Lunas">Belum Lunas</option>
        <option value="DP">DP</option>
        <option value="Lunas">Lunas</option>
      </select>
      <select name="prioritas" value={form.prioritas} onChange={handleChange}>
        <option value="Normal">Normal</option>
        <option value="Ekspres">Ekspres</option>
      </select>
      <input name="tanggal_masuk" type="date" value={form.tanggal_masuk} onChange={handleChange} />
      <input name="tanggal_deadline" type="date" value={form.tanggal_deadline} onChange={handleChange} />
      <button type="submit" disabled={loading}>
        {loading ? 'Memproses...' : 'Simpan Pesanan'}
      </button>
    </form>
  );
}