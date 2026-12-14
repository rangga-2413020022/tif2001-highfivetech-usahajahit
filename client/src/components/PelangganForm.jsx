import React, { useState } from 'react';
import { tambahPelanggan } from '../services/pelangganService';

export default function PelangganForm({ onSuccess }) {
  const [form, setForm] = useState({
    no_hp: '',
    nama_pelanggan: '',
    alamat: '',
    ukuran_panjang_baju: '',
    ukuran_lingkar_dada: '',
    ukuran_panjang_lengan: '',
    ukuran_lebar_pundak: '',
    catatan_ukuran: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.no_hp.trim() || !form.nama_pelanggan.trim()) {
      setError('Nomor HP dan Nama Pelanggan wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      await tambahPelanggan({
        ...form,
        ukuran_panjang_baju: form.ukuran_panjang_baju || null,
        ukuran_lingkar_dada: form.ukuran_lingkar_dada || null,
        ukuran_panjang_lengan: form.ukuran_panjang_lengan || null,
        ukuran_lebar_pundak: form.ukuran_lebar_pundak || null,
        catatan_ukuran: form.catatan_ukuran || null,
      });
      setForm({
        no_hp: '',
        nama_pelanggan: '',
        alamat: '',
        ukuran_panjang_baju: '',
        ukuran_lingkar_dada: '',
        ukuran_panjang_lengan: '',
        ukuran_lebar_pundak: '',
        catatan_ukuran: '',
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
      <h3>Tambah Data & Ukuran Pelanggan</h3>
      {error && <p style={{ color: '#dc2626', fontSize: '13px' }}>{error}</p>}
      <input name="no_hp" value={form.no_hp} onChange={handleChange} placeholder="No. HP Pelanggan" />
      <input name="nama_pelanggan" value={form.nama_pelanggan} onChange={handleChange} placeholder="Nama Pelanggan" />
      <input name="alamat" value={form.alamat} onChange={handleChange} placeholder="Alamat Pelanggan" />
      <div className="grid-ukuran">
        <input name="ukuran_panjang_baju" type="number" value={form.ukuran_panjang_baju} onChange={handleChange} placeholder="Panjang Baju (cm)" />
        <input name="ukuran_lingkar_dada" type="number" value={form.ukuran_lingkar_dada} onChange={handleChange} placeholder="Lingkar Dada (cm)" />
        <input name="ukuran_panjang_lengan" type="number" value={form.ukuran_panjang_lengan} onChange={handleChange} placeholder="Panjang Lengan (cm)" />
        <input name="ukuran_lebar_pundak" type="number" value={form.ukuran_lebar_pundak} onChange={handleChange} placeholder="Lebar Pundak (cm)" />
      </div>
      <textarea name="catatan_ukuran" value={form.catatan_ukuran} onChange={handleChange} placeholder="Catatan ukuran khusus" />
      <button type="submit" disabled={loading}>
        {loading ? 'Menyimpan...' : 'Simpan Pelanggan'}
      </button>
    </form>
  );
}