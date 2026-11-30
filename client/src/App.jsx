import { useEffect, useState } from 'react';

const API_URL = 'http://localhost:5000/api';

const formatRupiah = (angka) => 'Rp ' + Number(angka || 0).toLocaleString('id-ID');

export default function App() {
  const [menuAktif, setMenuAktif] = useState('pesanan'); // 'pesanan' | 'pelanggan' | 'rekomendasi'
  const [pelangganList, setPelangganList] = useState([]);
  const [pesananList, setPesananList] = useState([]);
  const [rekomendasiPesanan, setRekomendasiPesanan] = useState({
    rekomendasi_dikerjakan_duluan: [],
    rekomendasi_jenis_jahitan_populer: [],
  });
  const [rekomendasiPelanggan, setRekomendasiPelanggan] = useState(null);
  const [pesanStatus, setPesanStatus] = useState('');

  // Filter & pencarian pesanan
  const [filter, setFilter] = useState({
    q: '',
    prioritas: '',
    status_pelunasan: '',
    status_barang: '',
    tag: '',
  });

  // Form Pelanggan (PK: no_hp)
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

  // Form Pesanan
  const [formPesanan, setFormPesanan] = useState({
    no_hp: '',
    jenis_jahitan: '',
    deskripsi_model: '',
    biaya_total: '',
    status_pelunasan: 'Belum Lunas',
    status_barang: 'Belum Diambil',
    prioritas: 'Biasa',
    tags: '',
    tanggal_masuk: new Date().toISOString().slice(0, 10),
    tanggal_deadline: '',
  });

  const tampilkanPesan = (teks) => {
    setPesanStatus(teks);
  };

  // Ambil daftar pelanggan
  const muatPelanggan = async () => {
    try {
      const res = await fetch(`${API_URL}/pelanggan`);
      const json = await res.json();
      if (json.success) {
        setPelangganList(json.data || []);
      }
    } catch (err) {
      console.error(err);
      tampilkanPesan('Gagal mengambil data pelanggan dari server.');
    }
  };

  // Ambil daftar pesanan sesuai filter
  const muatPesanan = async (filterAktif = filter) => {
    try {
      const params = new URLSearchParams();
      if (filterAktif.q.trim()) params.append('q', filterAktif.q.trim());
      if (filterAktif.prioritas) params.append('prioritas', filterAktif.prioritas);
      if (filterAktif.status_pelunasan) params.append('status_pelunasan', filterAktif.status_pelunasan);
      if (filterAktif.status_barang) params.append('status_barang', filterAktif.status_barang);
      if (filterAktif.tag.trim()) params.append('tag', filterAktif.tag.trim());

      const queryStr = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${API_URL}/pesanan${queryStr}`);
      const json = await res.json();
      if (json.success) {
        setPesananList(json.data || []);
      }
    } catch (err) {
      console.error(err);
      tampilkanPesan('Gagal mengambil data pesanan dari server.');
    }
  };

  // Ambil rekomendasi antrean & jenis jahitan populer
  const muatRekomendasiPesanan = async () => {
    try {
      const res = await fetch(`${API_URL}/pesanan/rekomendasi`);
      const json = await res.json();
      if (json.success && json.data) {
        setRekomendasiPesanan({
          rekomendasi_dikerjakan_duluan: json.data.rekomendasi_dikerjakan_duluan || [],
          rekomendasi_jenis_jahitan_populer: json.data.rekomendasi_jenis_jahitan_populer || [],
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Ambil rekomendasi otomatis berdasarkan no_hp pelanggan
  const muatRekomendasiPelanggan = async (noHp) => {
    if (!noHp) {
      setRekomendasiPelanggan(null);
      return;
    }
    try {
      const res = await fetch(`${API_URL}/pelanggan/${encodeURIComponent(noHp)}/rekomendasi`);
      const json = await res.json();
      if (json.success) {
        setRekomendasiPelanggan(json.data);
      } else {
        setRekomendasiPelanggan(null);
      }
    } catch (err) {
      console.error(err);
      setRekomendasiPelanggan(null);
    }
  };

  useEffect(() => {
    muatPelanggan();
    muatPesanan();
    muatRekomendasiPesanan();
  }, []);

  // Terapkan rekomendasi pelanggan ke form pesanan
  const pakaiRekomendasiPelanggan = () => {
    if (!rekomendasiPelanggan) return;
    setFormPesanan((prev) => ({
      ...prev,
      jenis_jahitan: rekomendasiPelanggan.jenis_jahitan_favorit || prev.jenis_jahitan,
      biaya_total: rekomendasiPelanggan.estimasi_biaya_rata_rata || prev.biaya_total,
    }));
    tampilkanPesan('Rekomendasi dari riwayat pelanggan diterapkan ke form.');
  };

  // Simpan pelanggan baru
  const handleSimpanPelanggan = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formPelanggan,
        ukuran_panjang_baju: formPelanggan.ukuran_panjang_baju || null,
        ukuran_lingkar_dada: formPelanggan.ukuran_lingkar_dada || null,
        ukuran_panjang_lengan: formPelanggan.ukuran_panjang_lengan || null,
        ukuran_lebar_pundak: formPelanggan.ukuran_lebar_pundak || null,
        catatan_ukuran: formPelanggan.catatan_ukuran || null,
      };

      const res = await fetch(`${API_URL}/pelanggan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (res.ok && json.success) {
        tampilkanPesan('Pelanggan & ukuran berhasil disimpan.');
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
      } else {
        tampilkanPesan(json.message || 'Gagal menyimpan pelanggan.');
      }
    } catch (err) {
      console.error(err);
      tampilkanPesan('Gagal terhubung ke server backend.');
    }
  };

  // Simpan pesanan baru (dengan tag-in)
  const handleSimpanPesanan = async (e) => {
    e.preventDefault();
    try {
      const tagsArray = formPesanan.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        ...formPesanan,
        biaya_total: Number(formPesanan.biaya_total),
        tags: tagsArray,
      };

      const res = await fetch(`${API_URL}/pesanan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (res.ok && json.success) {
        tampilkanPesan('Pesanan berhasil ditambahkan.');
        setFormPesanan({
          no_hp: '',
          jenis_jahitan: '',
          deskripsi_model: '',
          biaya_total: '',
          status_pelunasan: 'Belum Lunas',
          status_barang: 'Belum Diambil',
          prioritas: 'Biasa',
          tags: '',
          tanggal_masuk: new Date().toISOString().slice(0, 10),
          tanggal_deadline: '',
        });
        setRekomendasiPelanggan(null);
        muatPesanan();
        muatRekomendasiPesanan();
      } else {
        tampilkanPesan(json.message || 'Gagal menambahkan pesanan.');
      }
    } catch (err) {
      console.error(err);
      tampilkanPesan('Gagal terhubung ke server backend.');
    }
  };

  // Ubah status lunas atau status barang pesanan
  const handleUbahStatus = async (item, field) => {
    const statusPelunasanBaru =
      field === 'status_pelunasan'
        ? item.status_pelunasan === 'Lunas'
          ? 'Belum Lunas'
          : 'Lunas'
        : item.status_pelunasan;

    const statusBarangBaru =
      field === 'status_barang'
        ? item.status_barang === 'Sudah Diambil'
          ? 'Belum Diambil'
          : 'Sudah Diambil'
        : item.status_barang;

    try {
      const res = await fetch(`${API_URL}/pesanan/${item.id_pesanan}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jenis_jahitan: item.jenis_jahitan,
          deskripsi_model: item.deskripsi_model,
          biaya_total: item.biaya_total,
          status_pelunasan: statusPelunasanBaru,
          status_barang: statusBarangBaru,
          prioritas: item.prioritas,
          tags: item.tags,
          tanggal_masuk: String(item.tanggal_masuk).slice(0, 10),
          tanggal_deadline: String(item.tanggal_deadline).slice(0, 10),
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        tampilkanPesan('Status pesanan diperbarui.');
        muatPesanan();
        muatRekomendasiPesanan();
      } else {
        tampilkanPesan(json.message || 'Gagal memperbarui status.');
      }
    } catch (err) {
      console.error(err);
      tampilkanPesan('Gagal terhubung ke server backend.');
    }
  };

  // Hapus pesanan
  const handleHapusPesanan = async (id) => {
    if (!window.confirm('Yakin ingin menghapus pesanan ini?')) return;
    try {
      const res = await fetch(`${API_URL}/pesanan/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (res.ok && json.success) {
        tampilkanPesan('Pesanan berhasil dihapus.');
        muatPesanan();
        muatRekomendasiPesanan();
      } else {
        tampilkanPesan(json.message || 'Gagal menghapus pesanan.');
      }
    } catch (err) {
      console.error(err);
      tampilkanPesan('Gagal terhubung ke server backend.');
    }
  };

  // Hapus pelanggan
  const handleHapusPelanggan = async (noHp) => {
    if (!window.confirm(`Yakin ingin menghapus pelanggan ${noHp}?`)) return;
    try {
      const res = await fetch(`${API_URL}/pelanggan/${encodeURIComponent(noHp)}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (res.ok && json.success) {
        tampilkanPesan('Pelanggan berhasil dihapus.');
        muatPelanggan();
      } else {
        tampilkanPesan(json.message || 'Gagal menghapus pelanggan.');
      }
    } catch (err) {
      console.error(err);
      tampilkanPesan('Gagal terhubung ke server backend.');
    }
  };

  // Ringkasan cepat dari data pesanan yang tampil
  const totalBelumLunas = pesananList.filter((p) => p.status_pelunasan === 'Belum Lunas').length;
  const totalBelumDiambil = pesananList.filter((p) => p.status_barang === 'Belum Diambil').length;
  const totalMendesak = pesananList.filter(
    (p) => p.prioritas === 'Mendesak' && p.status_barang !== 'Sudah Diambil'
  ).length;

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif' }}>
      <header style={{ marginBottom: '16px' }}>
        <h1 style={{ margin: 0 }}>Administrasi Usaha Jahit</h1>
        <p style={{ margin: '4px 0 0', color: '#555' }}>
          Alur langsung tanpa login — kelola pelanggan (PK No. HP), ukuran, tag-in, dan rekomendasi kerja.
        </p>
      </header>

      {/* Ringkasan Cepat */}
      <section style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
        <div style={{ border: '1px solid #ddd', padding: '10px 14px', borderRadius: '6px' }}>
          <strong>Total Pesanan:</strong> {pesananList.length}
        </div>
        <div style={{ border: '1px solid #ddd', padding: '10px 14px', borderRadius: '6px' }}>
          <strong>Mendesak Aktif:</strong> {totalMendesak}
        </div>
        <div style={{ border: '1px solid #ddd', padding: '10px 14px', borderRadius: '6px' }}>
          <strong>Belum Lunas:</strong> {totalBelumLunas}
        </div>
        <div style={{ border: '1px solid #ddd', padding: '10px 14px', borderRadius: '6px' }}>
          <strong>Belum Diambil:</strong> {totalBelumDiambil}
        </div>
      </section>

      {/* Navigasi Menu */}
      <nav style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button type="button" onClick={() => setMenuAktif('pesanan')}>
          Pesanan
        </button>
        <button type="button" onClick={() => setMenuAktif('pelanggan')}>
          Pelanggan & Ukuran
        </button>
        <button type="button" onClick={() => setMenuAktif('rekomendasi')}>
          Rekomendasi
        </button>
      </nav>

      {pesanStatus && (
        <div
          style={{
            padding: '10px 14px',
            marginBottom: '16px',
            background: '#f1f5f9',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
          }}
        >
          {pesanStatus}
        </div>
      )}

      {/* MENU 1: PESANAN */}
      {menuAktif === 'pesanan' && (
        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '20px', alignItems: 'start' }}>
          <form
            onSubmit={handleSimpanPesanan}
            style={{ border: '1px solid #ddd', padding: '14px', borderRadius: '8px' }}
          >
            <h2 style={{ marginTop: 0 }}>Tambah Pesanan</h2>

            <div style={{ marginBottom: '10px' }}>
              <label>No. HP Pelanggan (PK)</label>
              <select
                value={formPesanan.no_hp}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormPesanan({ ...formPesanan, no_hp: val });
                  muatRekomendasiPelanggan(val);
                }}
                required
                style={{ width: '100%', padding: '6px' }}
              >
                <option value="">-- Pilih Pelanggan --</option>
                {pelangganList.map((p) => (
                  <option key={p.no_hp} value={p.no_hp}>
                    {p.no_hp} — {p.nama_pelanggan}
                  </option>
                ))}
              </select>
            </div>

            {/* Rekomendasi Otomatis Pelanggan */}
            {rekomendasiPelanggan && (
              <div
                style={{
                  padding: '10px',
                  marginBottom: '10px',
                  background: '#f8fafc',
                  border: '1px dashed #94a3b8',
                  borderRadius: '6px',
                  fontSize: '0.9em',
                }}
              >
                <strong>Rekomendasi Pelanggan:</strong>
                <div>Ukuran: {rekomendasiPelanggan.rekomendasi_ukuran?.ringkasan || '-'}</div>
                <div>
                  Riwayat: {rekomendasiPelanggan.total_pesanan_sebelumnya} pesanan | Favorit:{' '}
                  {rekomendasiPelanggan.jenis_jahitan_favorit || '-'}
                </div>
                {rekomendasiPelanggan.estimasi_biaya_rata_rata > 0 && (
                  <div style={{ marginTop: '6px' }}>
                    <button type="button" onClick={pakaiRekomendasiPelanggan}>
                      Pakai Rekomendasi Jenis & Biaya
                    </button>
                  </div>
                )}
              </div>
            )}

            <div style={{ marginBottom: '10px' }}>
              <label>Jenis Jahitan</label>
              <input
                type="text"
                value={formPesanan.jenis_jahitan}
                onChange={(e) => setFormPesanan({ ...formPesanan, jenis_jahitan: e.target.value })}
                placeholder="Kemeja Batik"
                required
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Deskripsi Model</label>
              <input
                type="text"
                value={formPesanan.deskripsi_model}
                onChange={(e) => setFormPesanan({ ...formPesanan, deskripsi_model: e.target.value })}
                placeholder="Lengan panjang, kerah standar"
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Biaya Total (Rp)</label>
              <input
                type="number"
                value={formPesanan.biaya_total}
                onChange={(e) => setFormPesanan({ ...formPesanan, biaya_total: e.target.value })}
                required
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Prioritas</label>
              <select
                value={formPesanan.prioritas}
                onChange={(e) => setFormPesanan({ ...formPesanan, prioritas: e.target.value })}
                style={{ width: '100%', padding: '6px' }}
              >
                <option value="Biasa">Biasa</option>
                <option value="Sedang">Sedang</option>
                <option value="Mendesak">Mendesak</option>
              </select>
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Status Pelunasan</label>
              <select
                value={formPesanan.status_pelunasan}
                onChange={(e) => setFormPesanan({ ...formPesanan, status_pelunasan: e.target.value })}
                style={{ width: '100%', padding: '6px' }}
              >
                <option value="Belum Lunas">Belum Lunas</option>
                <option value="Lunas">Lunas</option>
              </select>
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Status Barang</label>
              <select
                value={formPesanan.status_barang}
                onChange={(e) => setFormPesanan({ ...formPesanan, status_barang: e.target.value })}
                style={{ width: '100%', padding: '6px' }}
              >
                <option value="Belum Diambil">Belum Diambil</option>
                <option value="Sudah Diambil">Sudah Diambil</option>
              </select>
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Tag-in (pisahkan dengan koma)</label>
              <input
                type="text"
                value={formPesanan.tags}
                onChange={(e) => setFormPesanan({ ...formPesanan, tags: e.target.value })}
                placeholder="Urgent, Seragam"
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Tanggal Masuk</label>
              <input
                type="date"
                value={formPesanan.tanggal_masuk}
                onChange={(e) => setFormPesanan({ ...formPesanan, tanggal_masuk: e.target.value })}
                required
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label>Tanggal Deadline</label>
              <input
                type="date"
                value={formPesanan.tanggal_deadline}
                onChange={(e) => setFormPesanan({ ...formPesanan, tanggal_deadline: e.target.value })}
                required
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <button type="submit" style={{ width: '100%', padding: '8px' }}>
              Simpan Pesanan
            </button>
          </form>

          {/* Daftar & Filter Pesanan */}
          <div style={{ border: '1px solid #ddd', padding: '14px', borderRadius: '8px' }}>
            <h2 style={{ marginTop: 0 }}>Daftar Pesanan</h2>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
              <input
                type="text"
                placeholder="Cari nama, no HP, jenis..."
                value={filter.q}
                onChange={(e) => setFilter({ ...filter, q: e.target.value })}
              />
              <input
                type="text"
                placeholder="Filter tag (mis. Urgent)"
                value={filter.tag}
                onChange={(e) => setFilter({ ...filter, tag: e.target.value })}
              />
              <select
                value={filter.prioritas}
                onChange={(e) => setFilter({ ...filter, prioritas: e.target.value })}
              >
                <option value="">Semua Prioritas</option>
                <option value="Mendesak">Mendesak</option>
                <option value="Sedang">Sedang</option>
                <option value="Biasa">Biasa</option>
              </select>
              <select
                value={filter.status_pelunasan}
                onChange={(e) => setFilter({ ...filter, status_pelunasan: e.target.value })}
              >
                <option value="">Semua Pelunasan</option>
                <option value="Belum Lunas">Belum Lunas</option>
                <option value="Lunas">Lunas</option>
              </select>
              <select
                value={filter.status_barang}
                onChange={(e) => setFilter({ ...filter, status_barang: e.target.value })}
              >
                <option value="">Semua Status Barang</option>
                <option value="Belum Diambil">Belum Diambil</option>
                <option value="Sudah Diambil">Sudah Diambil</option>
              </select>
              <button type="button" onClick={() => muatPesanan(filter)}>
                Terapkan Filter
              </button>
              <button
                type="button"
                onClick={() => {
                  const kosong = {
                    q: '',
                    prioritas: '',
                    status_pelunasan: '',
                    status_barang: '',
                    tag: '',
                  };
                  setFilter(kosong);
                  muatPesanan(kosong);
                }}
              >
                Reset
              </button>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table width="100%" border="1" cellPadding="8" style={{ borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Pelanggan & No. HP</th>
                    <th>Rincian (Jahitan, Model & Ukuran)</th>
                    <th>Tags</th>
                    <th>Biaya</th>
                    <th>Status & Prioritas</th>
                    <th>Deadline</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {pesananList.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center' }}>
                        Belum ada data pesanan.
                      </td>
                    </tr>
                  ) : (
                    pesananList.map((item) => (
                      <tr key={item.id_pesanan}>
                        <td>{item.id_pesanan}</td>
                        <td>
                          <strong>{item.nama_pelanggan}</strong>
                          <div>{item.no_hp}</div>
                        </td>
                        <td>{item.rincian || `${item.jenis_jahitan} (${item.deskripsi_model || '-'})`}</td>
                        <td>
                          {(item.tags_list || []).length > 0
                            ? item.tags_list.map((tag) => (
                                <span
                                  key={tag}
                                  style={{
                                    display: 'inline-block',
                                    background: '#e2e8f0',
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    marginRight: '4px',
                                    marginBottom: '2px',
                                    fontSize: '0.85em',
                                  }}
                                >
                                  #{tag}
                                </span>
                              ))
                            : '-'}
                        </td>
                        <td>{formatRupiah(item.biaya_total)}</td>
                        <td>
                          <div>Prioritas: {item.prioritas}</div>
                          <div>Pelunasan: {item.status_pelunasan}</div>
                          <div>Barang: {item.status_barang}</div>
                        </td>
                        <td>
                          {item.tanggal_deadline
                            ? new Date(item.tanggal_deadline).toLocaleDateString('id-ID')
                            : '-'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <button type="button" onClick={() => handleUbahStatus(item, 'status_pelunasan')}>
                              Ubah Lunas
                            </button>
                            <button type="button" onClick={() => handleUbahStatus(item, 'status_barang')}>
                              Ubah Barang
                            </button>
                            <button type="button" onClick={() => handleHapusPesanan(item.id_pesanan)}>
                              Hapus
                            </button>
                          </div>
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

      {/* MENU 2: PELANGGAN & UKURAN */}
      {menuAktif === 'pelanggan' && (
        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '20px', alignItems: 'start' }}>
          <form
            onSubmit={handleSimpanPelanggan}
            style={{ border: '1px solid #ddd', padding: '14px', borderRadius: '8px' }}
          >
            <h2 style={{ marginTop: 0 }}>Tambah Pelanggan</h2>

            <div style={{ marginBottom: '10px' }}>
              <label>No. HP (Primary Key)</label>
              <input
                type="text"
                value={formPelanggan.no_hp}
                onChange={(e) => setFormPelanggan({ ...formPelanggan, no_hp: e.target.value })}
                placeholder="081234567890"
                required
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Nama Pelanggan</label>
              <input
                type="text"
                value={formPelanggan.nama_pelanggan}
                onChange={(e) => setFormPelanggan({ ...formPelanggan, nama_pelanggan: e.target.value })}
                required
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Alamat</label>
              <input
                type="text"
                value={formPelanggan.alamat}
                onChange={(e) => setFormPelanggan({ ...formPelanggan, alamat: e.target.value })}
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Panjang Baju (cm)</label>
              <input
                type="number"
                value={formPelanggan.ukuran_panjang_baju}
                onChange={(e) =>
                  setFormPelanggan({ ...formPelanggan, ukuran_panjang_baju: e.target.value })
                }
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Lingkar Dada (cm)</label>
              <input
                type="number"
                value={formPelanggan.ukuran_lingkar_dada}
                onChange={(e) =>
                  setFormPelanggan({ ...formPelanggan, ukuran_lingkar_dada: e.target.value })
                }
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Panjang Lengan (cm)</label>
              <input
                type="number"
                value={formPelanggan.ukuran_panjang_lengan}
                onChange={(e) =>
                  setFormPelanggan({ ...formPelanggan, ukuran_panjang_lengan: e.target.value })
                }
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Lebar Pundak (cm)</label>
              <input
                type="number"
                value={formPelanggan.ukuran_lebar_pundak}
                onChange={(e) =>
                  setFormPelanggan({ ...formPelanggan, ukuran_lebar_pundak: e.target.value })
                }
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label>Catatan Ukuran</label>
              <input
                type="text"
                value={formPelanggan.catatan_ukuran}
                onChange={(e) => setFormPelanggan({ ...formPelanggan, catatan_ukuran: e.target.value })}
                style={{ width: '100%', padding: '6px' }}
              />
            </div>

            <button type="submit" style={{ width: '100%', padding: '8px' }}>
              Simpan Pelanggan
            </button>
          </form>

          <div style={{ border: '1px solid #ddd', padding: '14px', borderRadius: '8px' }}>
            <h2 style={{ marginTop: 0 }}>Daftar Pelanggan</h2>
            <table width="100%" border="1" cellPadding="8" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th>No. HP (PK)</th>
                  <th>Nama</th>
                  <th>Alamat</th>
                  <th>Ringkasan Ukuran</th>
                  <th>Catatan</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {pelangganList.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center' }}>
                      Belum ada data pelanggan.
                    </td>
                  </tr>
                ) : (
                  pelangganList.map((p) => (
                    <tr key={p.no_hp}>
                      <td>
                        <strong>{p.no_hp}</strong>
                      </td>
                      <td>{p.nama_pelanggan}</td>
                      <td>{p.alamat || '-'}</td>
                      <td>{p.ringkasan_ukuran || '-'}</td>
                      <td>{p.catatan_ukuran || '-'}</td>
                      <td>
                        <button type="button" onClick={() => handleHapusPelanggan(p.no_hp)}>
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
      )}

      {/* MENU 3: REKOMENDASI */}
      {menuAktif === 'rekomendasi' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div style={{ border: '1px solid #ddd', padding: '14px', borderRadius: '8px' }}>
            <h2 style={{ marginTop: 0 }}>Rekomendasi Dikerjakan Duluan</h2>
            {rekomendasiPesanan.rekomendasi_dikerjakan_duluan.length === 0 ? (
              <p>Belum ada antrean aktif.</p>
            ) : (
              rekomendasiPesanan.rekomendasi_dikerjakan_duluan.map((item, idx) => (
                <div
                  key={item.id_pesanan}
                  style={{ borderBottom: '1px solid #eee', padding: '8px 0' }}
                >
                  <strong>
                    #{idx + 1} {item.nama_pelanggan} ({item.prioritas})
                  </strong>
                  <div>{item.rincian}</div>
                  <div>
                    Deadline:{' '}
                    {item.tanggal_deadline
                      ? new Date(item.tanggal_deadline).toLocaleDateString('id-ID')
                      : '-'}
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ border: '1px solid #ddd', padding: '14px', borderRadius: '8px' }}>
            <h2 style={{ marginTop: 0 }}>Jenis Jahitan Populer</h2>
            {rekomendasiPesanan.rekomendasi_jenis_jahitan_populer.length === 0 ? (
              <p>Belum ada data jenis jahitan.</p>
            ) : (
              rekomendasiPesanan.rekomendasi_jenis_jahitan_populer.map((j) => (
                <div
                  key={j.jenis_jahitan}
                  style={{ borderBottom: '1px solid #eee', padding: '8px 0' }}
                >
                  <strong>{j.jenis_jahitan}</strong> — {j.total_order} pesanan
                  <div>Rata-rata biaya: {formatRupiah(j.rata_rata_biaya)}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}