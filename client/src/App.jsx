import React, { useEffect, useState } from 'react';

const API_BASE = 'http://localhost:5000/api';

const hariIni = new Date().toISOString().split('T')[0];

export default function App() {
  const [tabAktif, setTabAktif] = useState('pesanan');

  const [pelangganList, setPelangganList] = useState([]);
  const [pesananList, setPesananList] = useState([]);
  const [rekomendasiKerja, setRekomendasiKerja] = useState({
    antrean_prioritas: [],
    jenis_populer: [],
  });
  const [rekomendasiPelanggan, setRekomendasiPelanggan] = useState(null);

  const [pesanNotif, setPesanNotif] = useState(null);
  const [sedangMemuat, setSedangMemuat] = useState(false);

  const [formPelanggan, setFormPelanggan] = useState({
    no_hp: '',
    nama_pelanggan: '',
    alamat: '',
    ukuran_panjang_baju: '',
    ukuran_lingkar_dada: '',
    ukuran_panjang_lengan: '',
    ukuran_lebar_pundak: '',
    catatan_ukuran: '',
  });

  const [formPesanan, setFormPesanan] = useState({
    no_hp: '',
    jenis_jahitan: '',
    deskripsi_model: '',
    biaya_total: '',
    prioritas: 'Biasa',
    status_pelunasan: 'Belum Lunas',
    status_barang: 'Belum Diambil',
    tanggal_masuk: hariIni,
    tanggal_deadline: '',
    tags: '',
  });

  const [filter, setFilter] = useState({
    q: '',
    tag: '',
    prioritas: '',
    status_pelunasan: '',
    status_barang: '',
  });

  const tampilkanNotif = (teks, tipe = 'sukses') => {
    setPesanNotif({ teks, tipe });
    setTimeout(() => setPesanNotif(null), 3500);
  };

  const muatPelanggan = async () => {
    try {
      const res = await fetch(`${API_BASE}/pelanggan`);
      const data = await res.json();
      setPelangganList(Array.isArray(data) ? data : data.data || []);
    } catch (err) {
      console.error('Gagal memuat pelanggan:', err);
    }
  };

  const muatPesanan = async (paramFilter = filter) => {
    setSedangMemuat(true);
    try {
      const params = new URLSearchParams();
      if (paramFilter.q) params.append('q', paramFilter.q);
      if (paramFilter.tag) params.append('tag', paramFilter.tag);
      if (paramFilter.prioritas) params.append('prioritas', paramFilter.prioritas);
      if (paramFilter.status_pelunasan)
        params.append('status_pelunasan', paramFilter.status_pelunasan);
      if (paramFilter.status_barang)
        params.append('status_barang', paramFilter.status_barang);

      const queryStr = params.toString();
      const res = await fetch(`${API_BASE}/pesanan${queryStr ? `?${queryStr}` : ''}`);
      const data = await res.json();
      setPesananList(Array.isArray(data) ? data : data.data || []);
    } catch (err) {
      console.error('Gagal memuat pesanan:', err);
    } finally {
      setSedangMemuat(false);
    }
  };

  const muatRekomendasiPesanan = async () => {
    try {
      const res = await fetch(`${API_BASE}/pesanan/rekomendasi`);
      if (!res.ok) return;
      const hasil = await res.json();
      const payload = hasil.data || hasil;
      setRekomendasiKerja({
        antrean_prioritas:
          payload.rekomendasi_dikerjakan_duluan || payload.antrean_prioritas || [],
        jenis_populer:
          payload.rekomendasi_jenis_jahitan_populer || payload.jenis_populer || [],
      });
    } catch (err) {
      console.error('Gagal memuat rekomendasi:', err);
    }
  };

  const cekRekomendasiPelanggan = async (noHp) => {
    if (!noHp) {
      setRekomendasiPelanggan(null);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/pelanggan/${encodeURIComponent(noHp)}/rekomendasi`);
      if (!res.ok) {
        setRekomendasiPelanggan(null);
        return;
      }
      const hasil = await res.json();
      setRekomendasiPelanggan(hasil.data || hasil);
    } catch {
      setRekomendasiPelanggan(null);
    }
  };

  useEffect(() => {
    muatPelanggan();
    muatPesanan();
    muatRekomendasiPesanan();
  }, []);

  const handleTambahPelanggan = async (e) => {
    e.preventDefault();
    const payload = {
      no_hp: formPelanggan.no_hp.trim(),
      nama_pelanggan: formPelanggan.nama_pelanggan.trim(),
      alamat: formPelanggan.alamat.trim() || null,
      ukuran_panjang_baju: formPelanggan.ukuran_panjang_baju || null,
      ukuran_lingkar_dada: formPelanggan.ukuran_lingkar_dada || null,
      ukuran_panjang_lengan: formPelanggan.ukuran_panjang_lengan || null,
      ukuran_lebar_pundak: formPelanggan.ukuran_lebar_pundak || null,
      catatan_ukuran: formPelanggan.catatan_ukuran.trim() || null,
    };

    try {
      const res = await fetch(`${API_BASE}/pelanggan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const hasil = await res.json();
      if (!res.ok) {
        tampilkanNotif(hasil.message || 'Gagal menambah pelanggan', 'error');
        return;
      }
      tampilkanNotif('Pelanggan & data ukuran berhasil disimpan!');
      setFormPelanggan({
        no_hp: '',
        nama_pelanggan: '',
        alamat: '',
        ukuran_panjang_baju: '',
        ukuran_lingkar_dada: '',
        ukuran_panjang_lengan: '',
        ukuran_lebar_pundak: '',
        catatan_ukuran: '',
      });
      muatPelanggan();
    } catch {
      tampilkanNotif('Terjadi kesalahan jaringan ke server', 'error');
    }
  };

  const handleHapusPelanggan = async (noHp) => {
    if (!window.confirm(`Hapus pelanggan dengan No. HP ${noHp}?`)) return;
    try {
      const res = await fetch(`${API_BASE}/pelanggan/${encodeURIComponent(noHp)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        tampilkanNotif('Data pelanggan berhasil dihapus.');
        muatPelanggan();
      } else {
        const err = await res.json();
        tampilkanNotif(err.message || 'Gagal menghapus pelanggan', 'error');
      }
    } catch {
      tampilkanNotif('Gagal terhubung ke server', 'error');
    }
  };

  const handlePilihPelangganPesanan = (noHp) => {
    setFormPesanan({ ...formPesanan, no_hp: noHp });
    cekRekomendasiPelanggan(noHp);
  };

  const terapkanRekomendasiKeForm = () => {
    if (!rekomendasiPelanggan) return;
    const rekOrder = rekomendasiPelanggan.rekomendasi_pesanan || rekomendasiPelanggan;
    const refOrder = rekOrder.referensi_order_terakhir || {};
    setFormPesanan((prev) => ({
      ...prev,
      jenis_jahitan:
        rekOrder.jenis_jahitan_favorit || refOrder.jenis_jahitan || prev.jenis_jahitan,
      deskripsi_model: refOrder.deskripsi_model || prev.deskripsi_model,
      biaya_total:
        rekOrder.estimasi_biaya_rata_rata || refOrder.biaya_total || prev.biaya_total,
    }));
    tampilkanNotif('Rekomendasi jenis jahitan & estimasi biaya diterapkan!');
  };

  const handleTambahPesanan = async (e) => {
    e.preventDefault();
    const payload = {
      ...formPesanan,
      tanggal_masuk: formPesanan.tanggal_masuk || hariIni,
      tanggal_deadline: formPesanan.tanggal_deadline || formPesanan.tanggal_masuk || hariIni,
    };

    try {
      const res = await fetch(`${API_BASE}/pesanan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const hasil = await res.json();
      if (!res.ok) {
        tampilkanNotif(hasil.message || 'Gagal menambah pesanan', 'error');
        return;
      }
      tampilkanNotif('Pesanan baru berhasil ditambahkan!');
      setFormPesanan({
        no_hp: '',
        jenis_jahitan: '',
        deskripsi_model: '',
        biaya_total: '',
        prioritas: 'Biasa',
        status_pelunasan: 'Belum Lunas',
        status_barang: 'Belum Diambil',
        tanggal_masuk: hariIni,
        tanggal_deadline: '',
        tags: '',
      });
      setRekomendasiPelanggan(null);
      muatPesanan();
      muatRekomendasiPesanan();
    } catch {
      tampilkanNotif('Gagal terhubung ke server', 'error');
    }
  };

  const handleUbahStatus = async (item, field) => {
    const nilaiBaru =
      field === 'status_pelunasan'
        ? item.status_pelunasan === 'Lunas'
          ? 'Belum Lunas'
          : 'Lunas'
        : item.status_barang === 'Sudah Diambil'
        ? 'Belum Diambil'
        : 'Sudah Diambil';

    const tglMasuk = item.tanggal_masuk
      ? String(item.tanggal_masuk).slice(0, 10)
      : hariIni;
    const tglDeadline = item.tanggal_deadline
      ? String(item.tanggal_deadline).slice(0, 10)
      : tglMasuk;

    try {
      const res = await fetch(`${API_BASE}/pesanan/${item.id_pesanan || item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jenis_jahitan: item.jenis_jahitan,
          deskripsi_model: item.deskripsi_model || null,
          biaya_total: item.biaya_total,
          status_pelunasan: item.status_pelunasan,
          status_barang: item.status_barang,
          prioritas: item.prioritas || 'Biasa',
          tags: item.tags || null,
          tanggal_masuk: tglMasuk,
          tanggal_deadline: tglDeadline,
          [field]: nilaiBaru,
        }),
      });
      if (res.ok) {
        tampilkanNotif(`Status diperbarui menjadi "${nilaiBaru}"`);
        muatPesanan();
        muatRekomendasiPesanan();
      }
    } catch {
      tampilkanNotif('Gagal memperbarui status', 'error');
    }
  };

  const handleHapusPesanan = async (id) => {
    if (!window.confirm('Yakin ingin menghapus pesanan ini?')) return;
    try {
      const res = await fetch(`${API_BASE}/pesanan/${id}`, { method: 'DELETE' });
      if (res.ok) {
        tampilkanNotif('Pesanan berhasil dihapus.');
        muatPesanan();
        muatRekomendasiPesanan();
      }
    } catch {
      tampilkanNotif('Gagal menghapus pesanan', 'error');
    }
  };

  const handleResetFilter = () => {
    const kosong = {
      q: '',
      tag: '',
      prioritas: '',
      status_pelunasan: '',
      status_barang: '',
    };
    setFilter(kosong);
    muatPesanan(kosong);
  };

  const totalPesanan = pesananList.length;
  const mendesakAktif = pesananList.filter(
    (p) => p.prioritas === 'Mendesak' && p.status_barang !== 'Sudah Diambil'
  ).length;
  const belumLunas = pesananList.filter((p) => p.status_pelunasan !== 'Lunas').length;
  const belumDiambil = pesananList.filter((p) => p.status_barang !== 'Sudah Diambil').length;

  const formatRupiah = (angka) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(angka) || 0);

  const parseTags = (tags) => {
    if (!tags) return [];
    if (Array.isArray(tags)) return tags;
    return String(tags)
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  };

  const ukuranRek = rekomendasiPelanggan?.rekomendasi_ukuran || {};

  return (
    <div>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-group">
            <div className="brand-logo">
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z" />
              </svg>
            </div>
            <div>
              <div className="brand-title-row">
                <h1 className="brand-title">AtelierFlow</h1>
                <span className="brand-badge">Tailor POS & CRM</span>
              </div>
              <p className="brand-sub">
                Manajemen Pesanan Jahit, Rekam Ukuran Pelanggan & Prioritas Kerja
              </p>
            </div>
          </div>

          <nav className="nav-tabs">
            {[
              { id: 'pesanan', label: 'Daftar Pesanan' },
              { id: 'pelanggan', label: 'Pelanggan & Ukuran' },
              { id: 'rekomendasi', label: 'Prioritas & Rekomendasi' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTabAktif(tab.id)}
                className={`nav-tab ${tabAktif === tab.id ? 'active' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {pesanNotif && (
        <div className={`toast ${pesanNotif.tipe}`}>
          {pesanNotif.tipe === 'error' ? '⚠️ ' : '✅ '}
          {pesanNotif.teks}
        </div>
      )}

      <main className="container">
        <section className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-top">
              <span>Total Pesanan</span>
              <span className="kpi-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>📋</span>
            </div>
            <p className="kpi-value" style={{ color: '#0f172a' }}>{totalPesanan}</p>
            <p className="kpi-desc">Order tercatat di database</p>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span>Mendesak Aktif</span>
              <span className="kpi-icon" style={{ background: '#ffe4e6', color: '#e11d48' }}>🔥</span>
            </div>
            <p className="kpi-value" style={{ color: '#e11d48' }}>{mendesakAktif}</p>
            <p className="kpi-desc">Prioritas tinggi belum diambil</p>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span>Belum Lunas</span>
              <span className="kpi-icon" style={{ background: '#fef3c7', color: '#d97706' }}>💳</span>
            </div>
            <p className="kpi-value" style={{ color: '#d97706' }}>{belumLunas}</p>
            <p className="kpi-desc">Menunggu pelunasan pembayaran</p>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span>Belum Diambil</span>
              <span className="kpi-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>🛍️</span>
            </div>
            <p className="kpi-value" style={{ color: '#0284c7' }}>{belumDiambil}</p>
            <p className="kpi-desc">Masih di workshop / rak selesai</p>
          </div>
        </section>

        {tabAktif === 'pesanan' && (
          <div className="workspace-grid">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Buat Pesanan Baru</h2>
                <p className="card-subtitle">
                  Pilih pelanggan untuk memuat ukuran & rekomendasi otomatis.
                </p>
              </div>

              <form onSubmit={handleTambahPesanan} className="form-stack">
                <div>
                  <label className="field-label">Pelanggan (No. HP) *</label>
                  <select
                    required
                    value={formPesanan.no_hp}
                    onChange={(e) => handlePilihPelangganPesanan(e.target.value)}
                    className="select"
                  >
                    <option value="">-- Pilih Pelanggan --</option>
                    {pelangganList.map((p) => (
                      <option key={p.no_hp} value={p.no_hp}>
                        {p.nama_pelanggan || p.nama} ({p.no_hp})
                      </option>
                    ))}
                  </select>
                </div>

                {rekomendasiPelanggan && (
                  <div className="rekom-box">
                    <strong>✨ Rekomendasi & Ukuran Tersimpan</strong>
                    <p style={{ margin: '6px 0 8px' }}>
                      PB {ukuranRek.ukuran_panjang_baju || '-'}cm · LD{' '}
                      {ukuranRek.ukuran_lingkar_dada || '-'}cm · PL{' '}
                      {ukuranRek.ukuran_panjang_lengan || '-'}cm · LP{' '}
                      {ukuranRek.ukuran_lebar_pundak || '-'}cm
                    </p>
                    <button type="button" onClick={terapkanRekomendasiKeForm} className="btn-primary">
                      Pakai Rekomendasi Jenis & Biaya
                    </button>
                  </div>
                )}

                <div>
                  <label className="field-label">Jenis Jahitan *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Kemeja Batik, Kebaya, Jas"
                    value={formPesanan.jenis_jahitan}
                    onChange={(e) =>
                      setFormPesanan({ ...formPesanan, jenis_jahitan: e.target.value })
                    }
                    className="input"
                  />
                </div>

                <div>
                  <label className="field-label">Deskripsi Model & Catatan</label>
                  <textarea
                    placeholder="Lengan panjang, kerah standar, furing penuh..."
                    value={formPesanan.deskripsi_model}
                    onChange={(e) =>
                      setFormPesanan({ ...formPesanan, deskripsi_model: e.target.value })
                    }
                    className="textarea"
                  />
                </div>

                <div className="form-row-2">
                  <div>
                    <label className="field-label">Biaya Total (Rp) *</label>
                    <input
                      type="number"
                      required
                      min="0"
                      placeholder="150000"
                      value={formPesanan.biaya_total}
                      onChange={(e) =>
                        setFormPesanan({ ...formPesanan, biaya_total: e.target.value })
                      }
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="field-label">Deadline Selesai *</label>
                    <input
                      type="date"
                      required
                      value={formPesanan.tanggal_deadline}
                      onChange={(e) =>
                        setFormPesanan({ ...formPesanan, tanggal_deadline: e.target.value })
                      }
                      className="input"
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div>
                    <label className="field-label">Prioritas</label>
                    <select
                      value={formPesanan.prioritas}
                      onChange={(e) =>
                        setFormPesanan({ ...formPesanan, prioritas: e.target.value })
                      }
                      className="select"
                    >
                      <option value="Biasa">Biasa</option>
                      <option value="Sedang">Sedang</option>
                      <option value="Mendesak">Mendesak</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Pelunasan</label>
                    <select
                      value={formPesanan.status_pelunasan}
                      onChange={(e) =>
                        setFormPesanan({ ...formPesanan, status_pelunasan: e.target.value })
                      }
                      className="select"
                    >
                      <option value="Belum Lunas">Belum Lunas</option>
                      <option value="DP">DP</option>
                      <option value="Lunas">Lunas</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="field-label">Tags (Pisahkan dengan koma)</label>
                  <input
                    type="text"
                    placeholder="Urgent, Seragam, Wisuda"
                    value={formPesanan.tags}
                    onChange={(e) => setFormPesanan({ ...formPesanan, tags: e.target.value })}
                    className="input"
                  />
                </div>

                <button type="submit" className="btn-primary">
                  + Simpan Pesanan
                </button>
              </form>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Daftar Antrean Pesanan</h2>
                <p className="card-subtitle">
                  Kelola status pembayaran, pengambilan barang, dan filter tag.
                </p>
              </div>

              <div className="filter-panel">
                <div className="filter-grid">
                  <input
                    type="text"
                    placeholder="Cari nama, HP, jenis..."
                    value={filter.q}
                    onChange={(e) => setFilter({ ...filter, q: e.target.value })}
                    className="input"
                  />
                  <input
                    type="text"
                    placeholder="Filter tag (Urgent)"
                    value={filter.tag}
                    onChange={(e) => setFilter({ ...filter, tag: e.target.value })}
                    className="input"
                  />
                  <select
                    value={filter.prioritas}
                    onChange={(e) => setFilter({ ...filter, prioritas: e.target.value })}
                    className="select"
                  >
                    <option value="">Semua Prioritas</option>
                    <option value="Mendesak">Mendesak</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Biasa">Biasa</option>
                  </select>
                  <select
                    value={filter.status_pelunasan}
                    onChange={(e) =>
                      setFilter({ ...filter, status_pelunasan: e.target.value })
                    }
                    className="select"
                  >
                    <option value="">Semua Pelunasan</option>
                    <option value="Lunas">Lunas</option>
                    <option value="DP">DP</option>
                    <option value="Belum Lunas">Belum Lunas</option>
                  </select>
                  <select
                    value={filter.status_barang}
                    onChange={(e) => setFilter({ ...filter, status_barang: e.target.value })}
                    className="select"
                  >
                    <option value="">Semua Status Barang</option>
                    <option value="Belum Diambil">Belum Diambil</option>
                    <option value="Sudah Diambil">Sudah Diambil</option>
                  </select>
                </div>
                <div className="filter-actions">
                  <button type="button" onClick={handleResetFilter} className="btn-light">
                    Reset
                  </button>
                  <button type="button" onClick={() => muatPesanan(filter)} className="btn-dark">
                    Terapkan Filter
                  </button>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Pelanggan</th>
                      <th>Rincian Jahitan & Ukuran</th>
                      <th>Biaya & Deadline</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sedangMemuat ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                          Memuat data pesanan...
                        </td>
                      </tr>
                    ) : pesananList.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                          Belum ada pesanan yang sesuai filter.
                        </td>
                      </tr>
                    ) : (
                      pesananList.map((item) => {
                        const id = item.id_pesanan || item.id;
                        const daftarTag = item.tags_list || parseTags(item.tags);
                        const isMendesak = item.prioritas === 'Mendesak';
                        const isLunas = item.status_pelunasan === 'Lunas';
                        const isDiambil = item.status_barang === 'Sudah Diambil';
                        const tglDeadline = item.tanggal_deadline || item.deadline;

                        return (
                          <tr key={id}>
                            <td>
                              <span className="pill pill-neutral">#{id}</span>
                              <div style={{ fontWeight: 700, marginTop: '5px' }}>
                                {item.nama_pelanggan || item.nama || 'Pelanggan'}
                              </div>
                              <div style={{ fontSize: '12px', color: '#64748b' }}>
                                {item.no_hp}
                              </div>
                            </td>

                            <td style={{ maxWidth: '300px' }}>
                              <div style={{ fontSize: '12px', lineHeight: 1.5, color: '#334155' }}>
                                {item.rincian ||
                                  `${item.jenis_jahitan} (${item.deskripsi_model || '-'})`}
                              </div>
                              {daftarTag.length > 0 && (
                                <div className="tag-list">
                                  {daftarTag.map((tag, idx) => (
                                    <span key={idx} className="tag-chip">
                                      #{tag.replace(/^#/, '')}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>

                            <td style={{ whiteSpace: 'nowrap' }}>
                              <div style={{ fontWeight: 800, color: '#0f172a' }}>
                                {formatRupiah(item.biaya_total)}
                              </div>
                              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                                🗓️{' '}
                                {tglDeadline
                                  ? new Date(tglDeadline).toLocaleDateString('id-ID')
                                  : 'Tanpa deadline'}
                              </div>
                            </td>

                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', alignItems: 'flex-start' }}>
                                <span className={`pill ${isMendesak ? 'pill-danger' : 'pill-neutral'}`}>
                                  {isMendesak ? '🔥 Mendesak' : item.prioritas || 'Biasa'}
                                </span>
                                <span className={`pill ${isLunas ? 'pill-success' : 'pill-warn'}`}>
                                  {item.status_pelunasan}
                                </span>
                                <span className={`pill ${isDiambil ? 'pill-info' : 'pill-neutral'}`}>
                                  {item.status_barang}
                                </span>
                              </div>
                            </td>

                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', alignItems: 'flex-end' }}>
                                <button
                                  onClick={() => handleUbahStatus(item, 'status_pelunasan')}
                                  className="btn-mini"
                                >
                                  {isLunas ? 'Set Belum Lunas' : 'Tandai Lunas'}
                                </button>
                                <button
                                  onClick={() => handleUbahStatus(item, 'status_barang')}
                                  className="btn-mini"
                                >
                                  {isDiambil ? 'Set Belum Diambil' : 'Tandai Diambil'}
                                </button>
                                <button
                                  onClick={() => handleHapusPesanan(id)}
                                  className="btn-danger-ghost"
                                >
                                  Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tabAktif === 'pelanggan' && (
          <div className="pelanggan-grid">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Registrasi Pelanggan & Ukuran</h2>
                <p className="card-subtitle">
                  Nomor HP sebagai Primary Key untuk riwayat ukuran otomatis.
                </p>
              </div>

              <form onSubmit={handleTambahPelanggan} className="form-stack">
                <div className="form-row-2">
                  <div>
                    <label className="field-label">Nomor HP (PK) *</label>
                    <input
                      type="text"
                      required
                      placeholder="081234567890"
                      value={formPelanggan.no_hp}
                      onChange={(e) =>
                        setFormPelanggan({ ...formPelanggan, no_hp: e.target.value })
                      }
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="field-label">Nama Lengkap *</label>
                    <input
                      type="text"
                      required
                      placeholder="Rina Wijaya"
                      value={formPelanggan.nama_pelanggan}
                      onChange={(e) =>
                        setFormPelanggan({ ...formPelanggan, nama_pelanggan: e.target.value })
                      }
                      className="input"
                    />
                  </div>
                </div>

                <div>
                  <label className="field-label">Alamat</label>
                  <input
                    type="text"
                    placeholder="Jl. Merdeka No. 12, Kediri"
                    value={formPelanggan.alamat}
                    onChange={(e) =>
                      setFormPelanggan({ ...formPelanggan, alamat: e.target.value })
                    }
                    className="input"
                  />
                </div>

                <div className="ukuran-box">
                  <p className="ukuran-box-title">Standar Ukuran Badan (cm)</p>
                  <div className="form-row-4">
                    {[
                      { key: 'ukuran_panjang_baju', label: 'PB' },
                      { key: 'ukuran_lingkar_dada', label: 'LD' },
                      { key: 'ukuran_panjang_lengan', label: 'PL' },
                      { key: 'ukuran_lebar_pundak', label: 'LP' },
                    ].map((u) => (
                      <div key={u.key}>
                        <label className="field-label">{u.label}</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={formPelanggan[u.key]}
                          onChange={(e) =>
                            setFormPelanggan({ ...formPelanggan, [u.key]: e.target.value })
                          }
                          className="input"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="field-label">Catatan Khusus Ukuran</label>
                  <textarea
                    placeholder="Suka potongan agak longgar di dada..."
                    value={formPelanggan.catatan_ukuran}
                    onChange={(e) =>
                      setFormPelanggan({ ...formPelanggan, catatan_ukuran: e.target.value })
                    }
                    className="textarea"
                  />
                </div>

                <button type="submit" className="btn-primary">
                  + Simpan Pelanggan & Ukuran
                </button>
              </form>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Buku Ukuran Pelanggan</h2>
                <p className="card-subtitle">
                  Total {pelangganList.length} pelanggan terdaftar.
                </p>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Pelanggan</th>
                      <th>Ukuran (cm)</th>
                      <th>Catatan</th>
                      <th style={{ textAlign: 'right' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pelangganList.length === 0 ? (
                      <tr>
                        <td colSpan="4" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                          Belum ada data pelanggan.
                        </td>
                      </tr>
                    ) : (
                      pelangganList.map((p) => (
                        <tr key={p.no_hp}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{p.nama_pelanggan || p.nama}</div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#4f46e5' }}>
                              {p.no_hp}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748b' }}>
                              {p.alamat || '-'}
                            </div>
                          </td>
                          <td>
                            <div className="tag-list" style={{ marginTop: 0 }}>
                              <span className="pill pill-neutral">
                                PB: {p.ukuran_panjang_baju || p.p_baju || '-'}
                              </span>
                              <span className="pill pill-neutral">
                                LD: {p.ukuran_lingkar_dada || p.l_dada || '-'}
                              </span>
                              <span className="pill pill-neutral">
                                PL: {p.ukuran_panjang_lengan || p.p_lengan || '-'}
                              </span>
                              <span className="pill pill-neutral">
                                LP: {p.ukuran_lebar_pundak || p.l_pundak || '-'}
                              </span>
                            </div>
                          </td>
                          <td style={{ fontSize: '12px', color: '#475569' }}>
                            {p.catatan_ukuran || '-'}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              onClick={() => handleHapusPelanggan(p.no_hp)}
                              className="btn-danger-ghost"
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tabAktif === 'rekomendasi' && (
          <div className="rekomendasi-grid">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">🔥 Antrean Prioritas Pengerjaan</h2>
                <p className="card-subtitle">
                  Diurutkan berdasarkan status Mendesak dan deadline terdekat.
                </p>
              </div>

              <div className="form-stack">
                {rekomendasiKerja.antrean_prioritas.length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#94a3b8', padding: '24px' }}>
                    Tidak ada antrean prioritas aktif saat ini.
                  </p>
                ) : (
                  rekomendasiKerja.antrean_prioritas.map((item, index) => {
                    const tglDeadline = item.tanggal_deadline || item.deadline;
                    return (
                      <div key={item.id_pesanan || index} className="ukuran-box">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className="pill pill-info">{index + 1}</span>
                            <strong>{item.nama_pelanggan || item.nama}</strong>
                            {item.prioritas === 'Mendesak' && (
                              <span className="pill pill-danger">Mendesak</span>
                            )}
                          </div>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                            {tglDeadline
                              ? new Date(tglDeadline).toLocaleDateString('id-ID')
                              : '-'}
                          </span>
                        </div>
                        <p style={{ margin: '8px 0 0', fontSize: '12px', color: '#475569' }}>
                          {item.rincian || item.jenis_jahitan}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">📊 Jenis Jahitan Terpopuler</h2>
                <p className="card-subtitle">
                  Insight layanan yang paling sering dipesan pelanggan.
                </p>
              </div>

              <div className="form-stack">
                {rekomendasiKerja.jenis_populer.length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#94a3b8', padding: '24px' }}>
                    Belum ada statistik jenis jahitan.
                  </p>
                ) : (
                  rekomendasiKerja.jenis_populer.map((pop, idx) => (
                    <div key={idx} className="ukuran-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{pop.jenis_jahitan}</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          Rata-rata biaya: {formatRupiah(pop.rata_rata_biaya || 0)}
                        </div>
                      </div>
                      <span className="tag-chip">
                        {pop.total_order || pop.jumlah_pesanan || pop.total || 0}x Dipesan
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}