import React, { useCallback, useEffect, useState } from 'react';
import {
  createPelanggan,
  createPesanan,
  deleteFotoPesanan,
  deletePelanggan,
  deletePesanan,
  getPelanggan,
  getPesanan,
  getRekomendasiPelanggan,
  getRekomendasiPesanan,
  getStatistikDashboard,
  updatePelanggan,
  updatePesanan,
  uploadFotoPesanan,
} from './services/api';

const PAGE_LIMIT = 5;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_IMAGE_EXT = /\.(jpe?g|png|webp)$/i;
const MAX_FOTO_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const getTodayLocal = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const toDateInputValue = (val) => {
  if (!val) return '';
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str.slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatTanggal = (val) => {
  const iso = toDateInputValue(val);
  if (!iso) return 'Tanpa deadline';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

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

const validateFotoFile = (file) => {
  if (!file) return 'Pilih file gambar terlebih dahulu.';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type) || !ALLOWED_IMAGE_EXT.test(file.name)) {
    return 'Format berkas harus JPG, PNG, atau WebP.';
  }
  if (file.size > MAX_FOTO_SIZE_BYTES) {
    return 'Ukuran gambar maksimal 2 MB.';
  }
  return '';
};

const EMPTY_PELANGGAN_FORM = {
  no_hp: '',
  nama_pelanggan: '',
  alamat: '',
  ukuran_panjang_baju: '',
  ukuran_lingkar_dada: '',
  ukuran_panjang_lengan: '',
  ukuran_lebar_pundak: '',
  catatan_ukuran: '',
};

const createEmptyPesananForm = () => ({
  no_hp: '',
  jenis_jahitan: '',
  deskripsi_model: '',
  biaya_total: '',
  prioritas: 'Biasa',
  status_pelunasan: 'Belum Lunas',
  status_barang: 'Belum Diambil',
  tanggal_masuk: getTodayLocal(),
  tanggal_deadline: '',
  tags: '',
});

const EMPTY_FILTER_PESANAN = {
  q: '',
  kategori: '',
  tag: '',
  prioritas: '',
  status_pelunasan: '',
  status_barang: '',
};

const EMPTY_PAGINATION = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  total_pages: 0,
  has_next: false,
  has_prev: false,
};

const EMPTY_STATISTIK = {
  ringkasan: {
    total_pelanggan: 0,
    total_pesanan: 0,
    pesanan_aktif: 0,
    pesanan_selesai: 0,
    total_pendapatan: 0,
    pendapatan_lunas: 0,
    piutang_belum_lunas: 0,
  },
  distribusi: {
    status_barang: [],
    status_pelunasan: [],
    prioritas: [],
    kategori_jahitan: [],
  },
  tren_bulanan: [],
};

export default function App() {
  const [tabAktif, setTabAktif] = useState('pesanan');

  // Data utama dari API nyata
  const [pelangganDropdown, setPelangganDropdown] = useState([]);
  const [pelangganList, setPelangganList] = useState([]);
  const [paginationPelanggan, setPaginationPelanggan] = useState(EMPTY_PAGINATION);
  const [pesananList, setPesananList] = useState([]);
  const [paginationPesanan, setPaginationPesanan] = useState(EMPTY_PAGINATION);
  const [statistik, setStatistik] = useState(EMPTY_STATISTIK);
  const [rekomendasiKerja, setRekomendasiKerja] = useState({
    antrean_prioritas: [],
    jenis_populer: [],
  });
  const [rekomendasiPelanggan, setRekomendasiPelanggan] = useState(null);

  // Loading & error
  const [pesanNotif, setPesanNotif] = useState(null);
  const [errorBanner, setErrorBanner] = useState('');
  const [sedangMemuatPesanan, setSedangMemuatPesanan] = useState(false);
  const [sedangMemuatPelanggan, setSedangMemuatPelanggan] = useState(false);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [uploadingFotoId, setUploadingFotoId] = useState(null);

  // Form & mode Edit
  const [formPelanggan, setFormPelanggan] = useState(EMPTY_PELANGGAN_FORM);
  const [editingPelangganHp, setEditingPelangganHp] = useState(null);
  const [formPesanan, setFormPesanan] = useState(createEmptyPesananForm);
  const [editingPesananId, setEditingPesananId] = useState(null);
  const [fotoPesananBaru, setFotoPesananBaru] = useState(null);
  const [fotoInputKey, setFotoInputKey] = useState(0);

  // Pencarian debounced, filter kategori/multi-filter & paginasi server-side
  const [searchPesananInput, setSearchPesananInput] = useState('');
  const [filter, setFilter] = useState(EMPTY_FILTER_PESANAN);
  const [pagePesanan, setPagePesanan] = useState(1);

  const [searchPelangganInput, setSearchPelangganInput] = useState('');
  const [pelangganQ, setPelangganQ] = useState('');
  const [pagePelanggan, setPagePelanggan] = useState(1);

  const tampilkanNotif = useCallback((teks, tipe = 'sukses') => {
    setPesanNotif({ teks, tipe });
    setTimeout(() => setPesanNotif(null), 4000);
  }, []);

  const muatStatistik = useCallback(async () => {
    try {
      const hasil = await getStatistikDashboard();
      if (hasil?.data) setStatistik(hasil.data);
    } catch (err) {
      setErrorBanner(err.message || 'Gagal memuat statistik dasbor.');
    }
  }, []);

  const muatRekomendasiPesanan = useCallback(async () => {
    try {
      const hasil = await getRekomendasiPesanan();
      const payload = hasil?.data || {};
      setRekomendasiKerja({
        antrean_prioritas: payload.rekomendasi_dikerjakan_duluan || [],
        jenis_populer: payload.rekomendasi_jenis_jahitan_populer || [],
      });
    } catch (err) {
      setErrorBanner(err.message || 'Gagal memuat rekomendasi pengerjaan.');
    }
  }, []);

  const muatPelangganDropdown = useCallback(async () => {
    try {
      const hasil = await getPelanggan();
      setPelangganDropdown(Array.isArray(hasil?.data) ? hasil.data : []);
    } catch (err) {
      setErrorBanner(err.message || 'Gagal memuat daftar pilihan pelanggan.');
    }
  }, []);

  const muatPelanggan = useCallback(async (qValue, pageValue) => {
    setSedangMemuatPelanggan(true);
    setErrorBanner('');
    try {
      const hasil = await getPelanggan({
        q: qValue,
        page: pageValue,
        limit: PAGE_LIMIT,
      });
      setPelangganList(Array.isArray(hasil?.data) ? hasil.data : []);
      setPaginationPelanggan(hasil?.pagination || EMPTY_PAGINATION);
    } catch (err) {
      setErrorBanner(err.message || 'Gagal memuat data pelanggan.');
    } finally {
      setSedangMemuatPelanggan(false);
    }
  }, []);

  const muatPesanan = useCallback(async (filterObj, pageValue) => {
    setSedangMemuatPesanan(true);
    setErrorBanner('');
    try {
      const hasil = await getPesanan({
        ...filterObj,
        page: pageValue,
        limit: PAGE_LIMIT,
      });
      setPesananList(Array.isArray(hasil?.data) ? hasil.data : []);
      setPaginationPesanan(hasil?.pagination || EMPTY_PAGINATION);
    } catch (err) {
      setErrorBanner(err.message || 'Gagal memuat data pesanan.');
    } finally {
      setSedangMemuatPesanan(false);
    }
  }, []);

  const cekRekomendasiPelanggan = async (noHp) => {
    if (!noHp) {
      setRekomendasiPelanggan(null);
      return;
    }
    try {
      const hasil = await getRekomendasiPelanggan(noHp);
      setRekomendasiPelanggan(hasil?.data || null);
    } catch {
      setRekomendasiPelanggan(null);
    }
  };

  // Initial load untuk ringkasan & dropdown
  useEffect(() => {
    muatPelangganDropdown();
    muatStatistik();
    muatRekomendasiPesanan();
  }, [muatPelangganDropdown, muatStatistik, muatRekomendasiPesanan]);

  // Debounced search pesanan (400 ms)
  useEffect(() => {
    const trimmed = searchPesananInput.trim();
    if (trimmed === filter.q) return undefined;
    const timer = setTimeout(() => {
      setPagePesanan(1);
      setFilter((prev) => ({ ...prev, q: trimmed }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchPesananInput, filter.q]);

  // Debounced search pelanggan (400 ms)
  useEffect(() => {
    const trimmed = searchPelangganInput.trim();
    if (trimmed === pelangganQ) return undefined;
    const timer = setTimeout(() => {
      setPagePelanggan(1);
      setPelangganQ(trimmed);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchPelangganInput, pelangganQ]);

  useEffect(() => {
    muatPesanan(filter, pagePesanan);
  }, [muatPesanan, filter, pagePesanan]);

  useEffect(() => {
    muatPelanggan(pelangganQ, pagePelanggan);
  }, [muatPelanggan, pelangganQ, pagePelanggan]);

  const updateFilterField = (field, value) => {
    setPagePesanan(1);
    setFilter((prev) => ({ ...prev, [field]: value }));
  };

  const handleResetFilter = () => {
    setSearchPesananInput('');
    setPagePesanan(1);
    setFilter(EMPTY_FILTER_PESANAN);
  };

  // === HANDLER PELANGGAN (CREATE / EDIT / DELETE) ===
  const resetFormPelanggan = () => {
    setFormPelanggan(EMPTY_PELANGGAN_FORM);
    setEditingPelangganHp(null);
  };

  const handleMulaiEditPelanggan = (p) => {
    setEditingPelangganHp(p.no_hp);
    setFormPelanggan({
      no_hp: p.no_hp,
      nama_pelanggan: p.nama_pelanggan || '',
      alamat: p.alamat || '',
      ukuran_panjang_baju: p.ukuran_panjang_baju ?? '',
      ukuran_lingkar_dada: p.ukuran_lingkar_dada ?? '',
      ukuran_panjang_lengan: p.ukuran_panjang_lengan ?? '',
      ukuran_lebar_pundak: p.ukuran_lebar_pundak ?? '',
      catatan_ukuran: p.catatan_ukuran || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSimpanPelanggan = async (e) => {
    e.preventDefault();
    const payload = {
      nama_pelanggan: formPelanggan.nama_pelanggan.trim(),
      alamat: formPelanggan.alamat.trim() || null,
      ukuran_panjang_baju: formPelanggan.ukuran_panjang_baju || null,
      ukuran_lingkar_dada: formPelanggan.ukuran_lingkar_dada || null,
      ukuran_panjang_lengan: formPelanggan.ukuran_panjang_lengan || null,
      ukuran_lebar_pundak: formPelanggan.ukuran_lebar_pundak || null,
      catatan_ukuran: formPelanggan.catatan_ukuran.trim() || null,
    };

    setSedangMenyimpan(true);
    try {
      if (editingPelangganHp) {
        await updatePelanggan(editingPelangganHp, payload);
        tampilkanNotif('Data pelanggan & ukuran berhasil diperbarui!');
      } else {
        await createPelanggan({
          no_hp: formPelanggan.no_hp.trim(),
          ...payload,
        });
        tampilkanNotif('Pelanggan & data ukuran berhasil disimpan!');
        setPagePelanggan(1);
      }
      resetFormPelanggan();
      muatPelanggan(pelangganQ, editingPelangganHp ? pagePelanggan : 1);
      muatPelangganDropdown();
      muatStatistik();
    } catch (err) {
      tampilkanNotif(err.message, 'error');
    } finally {
      setSedangMenyimpan(false);
    }
  };

  const handleHapusPelanggan = async (noHp) => {
    const konfirmasi = window.confirm(
      `Hapus pelanggan ${noHp}? Catatan: seluruh riwayat pesanan milik nomor ini juga ikut terhapus (ON DELETE CASCADE).`
    );
    if (!konfirmasi) return;

    try {
      await deletePelanggan(noHp);
      tampilkanNotif('Data pelanggan berhasil dihapus.');
      if (editingPelangganHp === noHp) resetFormPelanggan();
      const targetPage = pelangganList.length === 1 && pagePelanggan > 1 ? pagePelanggan - 1 : pagePelanggan;
      setPagePelanggan(targetPage);
      muatPelanggan(pelangganQ, targetPage);
      muatPelangganDropdown();
      muatPesanan(filter, pagePesanan);
      muatStatistik();
      muatRekomendasiPesanan();
    } catch (err) {
      tampilkanNotif(err.message, 'error');
    }
  };

  // === HANDLER PESANAN (CREATE / EDIT / DELETE / FOTO CLOUDINARY) ===
  const resetFormPesanan = () => {
    setFormPesanan(createEmptyPesananForm());
    setEditingPesananId(null);
    setRekomendasiPelanggan(null);
    setFotoPesananBaru(null);
    setFotoInputKey((k) => k + 1);
  };

  const handlePilihPelangganPesanan = (noHp) => {
    setFormPesanan((prev) => ({ ...prev, no_hp: noHp }));
    cekRekomendasiPelanggan(noHp);
  };

  const terapkanRekomendasiKeForm = () => {
    if (!rekomendasiPelanggan) return;
    const rekOrder = rekomendasiPelanggan.rekomendasi_pesanan || {};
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

  const handlePilihFotoBaru = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setFotoPesananBaru(null);
      return;
    }
    const errMsg = validateFotoFile(file);
    if (errMsg) {
      tampilkanNotif(errMsg, 'error');
      e.target.value = '';
      setFotoPesananBaru(null);
      return;
    }
    setFotoPesananBaru(file);
  };

  const handleMulaiEditPesanan = (item) => {
    setEditingPesananId(item.id_pesanan);
    setRekomendasiPelanggan(null);
    setFotoPesananBaru(null);
    setFormPesanan({
      no_hp: item.no_hp,
      jenis_jahitan: item.jenis_jahitan || '',
      deskripsi_model: item.deskripsi_model || '',
      biaya_total: item.biaya_total ?? '',
      prioritas: item.prioritas || 'Biasa',
      status_pelunasan: item.status_pelunasan || 'Belum Lunas',
      status_barang: item.status_barang || 'Belum Diambil',
      tanggal_masuk: toDateInputValue(item.tanggal_masuk) || getTodayLocal(),
      tanggal_deadline: toDateInputValue(item.tanggal_deadline),
      tags: Array.isArray(item.tags_list) ? item.tags_list.join(', ') : item.tags || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSimpanPesanan = async (e) => {
    e.preventDefault();
    const tanggalMasuk = formPesanan.tanggal_masuk || getTodayLocal();
    const tanggalDeadline = formPesanan.tanggal_deadline || tanggalMasuk;

    if (tanggalDeadline < tanggalMasuk) {
      tampilkanNotif('Tanggal deadline tidak boleh sebelum tanggal masuk.', 'error');
      return;
    }

    const basePayload = {
      jenis_jahitan: formPesanan.jenis_jahitan.trim(),
      deskripsi_model: formPesanan.deskripsi_model.trim() || null,
      biaya_total: Number(formPesanan.biaya_total),
      status_pelunasan: formPesanan.status_pelunasan,
      status_barang: formPesanan.status_barang,
      prioritas: formPesanan.prioritas,
      tags: formPesanan.tags.trim() || null,
      tanggal_masuk: tanggalMasuk,
      tanggal_deadline: tanggalDeadline,
    };

    setSedangMenyimpan(true);
    try {
      if (editingPesananId) {
        await updatePesanan(editingPesananId, basePayload);
        tampilkanNotif(`Pesanan #${editingPesananId} berhasil diperbarui!`);
        resetFormPesanan();
        muatPesanan(filter, pagePesanan);
      } else {
        const created = await createPesanan({
          no_hp: formPesanan.no_hp,
          ...basePayload,
        });
        const newId = created?.data?.id_pesanan;
        if (fotoPesananBaru && newId) {
          try {
            await uploadFotoPesanan(newId, fotoPesananBaru);
            tampilkanNotif(`Pesanan #${newId} & foto model berhasil disimpan!`);
          } catch (uploadErr) {
            tampilkanNotif(
              `Pesanan #${newId} tersimpan, namun foto gagal diunggah: ${uploadErr.message}`,
              'error'
            );
          }
        } else {
          tampilkanNotif('Pesanan baru berhasil ditambahkan!');
        }
        resetFormPesanan();
        setPagePesanan(1);
        muatPesanan(filter, 1);
      }
      muatStatistik();
      muatRekomendasiPesanan();
    } catch (err) {
      tampilkanNotif(err.message, 'error');
    } finally {
      setSedangMenyimpan(false);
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

    const tglMasuk = toDateInputValue(item.tanggal_masuk) || getTodayLocal();
    const tglDeadline = toDateInputValue(item.tanggal_deadline) || tglMasuk;

    try {
      await updatePesanan(item.id_pesanan, {
        jenis_jahitan: item.jenis_jahitan,
        deskripsi_model: item.deskripsi_model || null,
        biaya_total: Number(item.biaya_total),
        status_pelunasan: item.status_pelunasan,
        status_barang: item.status_barang,
        prioritas: item.prioritas || 'Biasa',
        tags: item.tags || null,
        tanggal_masuk: tglMasuk,
        tanggal_deadline: tglDeadline,
        [field]: nilaiBaru,
      });
      tampilkanNotif(`Status pesanan #${item.id_pesanan} diubah ke "${nilaiBaru}".`);
      muatPesanan(filter, pagePesanan);
      muatStatistik();
      muatRekomendasiPesanan();
    } catch (err) {
      tampilkanNotif(err.message, 'error');
    }
  };

  const handleUploadFotoBaris = async (idPesanan, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const errMsg = validateFotoFile(file);
    if (errMsg) {
      tampilkanNotif(errMsg, 'error');
      return;
    }

    setUploadingFotoId(idPesanan);
    try {
      await uploadFotoPesanan(idPesanan, file);
      tampilkanNotif(`Foto model pesanan #${idPesanan} berhasil diunggah ke Cloudinary!`);
      muatPesanan(filter, pagePesanan);
    } catch (err) {
      tampilkanNotif(err.message, 'error');
    } finally {
      setUploadingFotoId(null);
    }
  };

  const handleHapusFotoBaris = async (idPesanan) => {
    if (!window.confirm(`Hapus foto model pada pesanan #${idPesanan}?`)) return;
    setUploadingFotoId(idPesanan);
    try {
      await deleteFotoPesanan(idPesanan);
      tampilkanNotif(`Foto model pesanan #${idPesanan} berhasil dihapus.`);
      muatPesanan(filter, pagePesanan);
    } catch (err) {
      tampilkanNotif(err.message, 'error');
    } finally {
      setUploadingFotoId(null);
    }
  };

  const handleHapusPesanan = async (id) => {
    if (!window.confirm(`Yakin ingin menghapus pesanan #${id}?`)) return;
    try {
      await deletePesanan(id);
      tampilkanNotif('Pesanan berhasil dihapus.');
      if (editingPesananId === id) resetFormPesanan();
      const targetPage = pesananList.length === 1 && pagePesanan > 1 ? pagePesanan - 1 : pagePesanan;
      setPagePesanan(targetPage);
      muatPesanan(filter, targetPage);
      muatStatistik();
      muatRekomendasiPesanan();
    } catch (err) {
      tampilkanNotif(err.message, 'error');
    }
  };

  const jumlahBelumLunas = (statistik.distribusi?.status_pelunasan || [])
    .filter((s) => s.label !== 'Lunas')
    .reduce((acc, s) => acc + Number(s.jumlah || 0), 0);

  const kategoriOptions = Array.from(
    new Set(
      (statistik.distribusi?.kategori_jahitan || []).map((k) => k.kategori).filter(Boolean)
    )
  );

  const maxKategoriJumlah = Math.max(
    1,
    ...(statistik.distribusi?.kategori_jahitan || []).map((k) => Number(k.jumlah || 0))
  );

  const ukuranRek = rekomendasiPelanggan?.rekomendasi_ukuran || {};
  const ringkasan = statistik.ringkasan || EMPTY_STATISTIK.ringkasan;

  return (
    <div>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-group">
            <div className="brand-logo">
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z"
                />
              </svg>
            </div>
            <div>
              <div className="brand-title-row">
                <h1 className="brand-title">AtelierFlow</h1>
                <span className="brand-badge">Tailor POS & CRM</span>
              </div>
              <p className="brand-sub">
                Manajemen Pesanan Jahit, Rekam Ukuran Pelanggan & Statistik Real-Time
              </p>
            </div>
          </div>

          <nav className="nav-tabs">
            {[
              { id: 'pesanan', label: 'Daftar Pesanan' },
              { id: 'pelanggan', label: 'Pelanggan & Ukuran' },
              { id: 'rekomendasi', label: 'Statistik & Prioritas' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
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
        <div className={`toast ${pesanNotif.tipe}`} role="status">
          {pesanNotif.tipe === 'error' ? '⚠️ ' : '✅ '}
          {pesanNotif.teks}
        </div>
      )}

      <main className="container">
        {errorBanner && (
          <div className="api-error-banner" role="alert">
            <span>⚠️ {errorBanner}</span>
            <button type="button" onClick={() => setErrorBanner('')} className="btn-light">
              Tutup
            </button>
          </div>
        )}

        {/* KPI langsung dari agregasi SQL TiDB Cloud (GET /api/laporan/statistik) */}
        <section className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-top">
              <span>Total Pesanan</span>
              <span className="kpi-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>📋</span>
            </div>
            <p className="kpi-value" style={{ color: '#0f172a' }}>{ringkasan.total_pesanan}</p>
            <p className="kpi-desc">{ringkasan.total_pelanggan} pelanggan terdaftar</p>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span>Pesanan Aktif</span>
              <span className="kpi-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>🧵</span>
            </div>
            <p className="kpi-value" style={{ color: '#0284c7' }}>{ringkasan.pesanan_aktif}</p>
            <p className="kpi-desc">{ringkasan.pesanan_selesai} pesanan sudah diambil</p>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span>Total Pendapatan</span>
              <span className="kpi-icon" style={{ background: '#dcfce7', color: '#15803d' }}>💰</span>
            </div>
            <p className="kpi-value" style={{ color: '#15803d', fontSize: '22px' }}>
              {formatRupiah(ringkasan.total_pendapatan)}
            </p>
            <p className="kpi-desc">Lunas: {formatRupiah(ringkasan.pendapatan_lunas)}</p>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span>Piutang Belum Lunas</span>
              <span className="kpi-icon" style={{ background: '#fef3c7', color: '#d97706' }}>💳</span>
            </div>
            <p className="kpi-value" style={{ color: '#d97706', fontSize: '22px' }}>
              {formatRupiah(ringkasan.piutang_belum_lunas)}
            </p>
            <p className="kpi-desc">{jumlahBelumLunas} pesanan berstatus DP/Belum Lunas</p>
          </div>
        </section>

        {tabAktif === 'pesanan' && (
          <div className="workspace-grid">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  {editingPesananId ? `Edit Pesanan #${editingPesananId}` : 'Buat Pesanan Baru'}
                </h2>
                <p className="card-subtitle">
                  {editingPesananId
                    ? 'Perbarui detail pesanan lalu klik Simpan Perubahan.'
                    : 'Pilih pelanggan untuk memuat ukuran & rekomendasi otomatis.'}
                </p>
              </div>

              <form onSubmit={handleSimpanPesanan} className="form-stack">
                <div>
                  <label className="field-label">Pelanggan (No. HP) *</label>
                  <select
                    required
                    disabled={Boolean(editingPesananId)}
                    value={formPesanan.no_hp}
                    onChange={(e) => handlePilihPelangganPesanan(e.target.value)}
                    className="select"
                  >
                    <option value="">-- Pilih Pelanggan --</option>
                    {pelangganDropdown.map((p) => (
                      <option key={p.no_hp} value={p.no_hp}>
                        {p.nama_pelanggan} ({p.no_hp})
                      </option>
                    ))}
                  </select>
                </div>

                {!editingPesananId && rekomendasiPelanggan && (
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
                </div>

                <div className="form-row-2">
                  <div>
                    <label className="field-label">Tanggal Masuk *</label>
                    <input
                      type="date"
                      required
                      value={formPesanan.tanggal_masuk}
                      onChange={(e) =>
                        setFormPesanan({ ...formPesanan, tanggal_masuk: e.target.value })
                      }
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="field-label">Deadline Selesai *</label>
                    <input
                      type="date"
                      required
                      min={formPesanan.tanggal_masuk}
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
                    <label className="field-label">Status Pelunasan</label>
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
                  <div>
                    <label className="field-label">Status Barang</label>
                    <select
                      value={formPesanan.status_barang}
                      onChange={(e) =>
                        setFormPesanan({ ...formPesanan, status_barang: e.target.value })
                      }
                      className="select"
                    >
                      <option value="Belum Diambil">Belum Diambil</option>
                      <option value="Sudah Diambil">Sudah Diambil</option>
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

                {!editingPesananId && (
                  <div>
                    <label className="field-label">
                      Foto Referensi Model (Opsional · JPG/PNG/WebP, maks. 2 MB)
                    </label>
                    <input
                      key={fotoInputKey}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePilihFotoBaru}
                      className="input"
                    />
                    {fotoPesananBaru && (
                      <p className="field-hint">
                        File siap diunggah: {fotoPesananBaru.name} (
                        {(fotoPesananBaru.size / 1024).toFixed(0)} KB)
                      </p>
                    )}
                  </div>
                )}

                <div className="form-actions-row">
                  <button type="submit" disabled={sedangMenyimpan} className="btn-primary">
                    {sedangMenyimpan
                      ? 'Menyimpan...'
                      : editingPesananId
                        ? 'Simpan Perubahan'
                        : '+ Simpan Pesanan'}
                  </button>
                  {editingPesananId && (
                    <button type="button" onClick={resetFormPesanan} className="btn-light">
                      Batal Edit
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Daftar Antrean Pesanan</h2>
                <p className="card-subtitle">
                  Pencarian otomatis (debounce 400 ms), filter kategori, unggah foto cloud, dan paginasi server.
                </p>
              </div>

              <div className="filter-panel">
                <div className="filter-grid">
                  <input
                    type="search"
                    placeholder="Cari ID, nama, HP, jenis..."
                    value={searchPesananInput}
                    onChange={(e) => setSearchPesananInput(e.target.value)}
                    className="input"
                  />
                  <select
                    value={filter.kategori}
                    onChange={(e) => updateFilterField('kategori', e.target.value)}
                    className="select"
                  >
                    <option value="">Semua Kategori</option>
                    {kategoriOptions.map((kat) => (
                      <option key={kat} value={kat}>
                        {kat}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Filter tag (Urgent)"
                    value={filter.tag}
                    onChange={(e) => updateFilterField('tag', e.target.value)}
                    className="input"
                  />
                  <select
                    value={filter.prioritas}
                    onChange={(e) => updateFilterField('prioritas', e.target.value)}
                    className="select"
                  >
                    <option value="">Semua Prioritas</option>
                    <option value="Mendesak">Mendesak</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Biasa">Biasa</option>
                  </select>
                  <select
                    value={filter.status_pelunasan}
                    onChange={(e) => updateFilterField('status_pelunasan', e.target.value)}
                    className="select"
                  >
                    <option value="">Semua Pelunasan</option>
                    <option value="Lunas">Lunas</option>
                    <option value="DP">DP</option>
                    <option value="Belum Lunas">Belum Lunas</option>
                  </select>
                  <select
                    value={filter.status_barang}
                    onChange={(e) => updateFilterField('status_barang', e.target.value)}
                    className="select"
                  >
                    <option value="">Semua Status Barang</option>
                    <option value="Belum Diambil">Belum Diambil</option>
                    <option value="Sudah Diambil">Sudah Diambil</option>
                  </select>
                </div>
                <div className="filter-actions">
                  <button type="button" onClick={handleResetFilter} className="btn-light">
                    Reset Filter
                  </button>
                  <button
                    type="button"
                    onClick={() => muatPesanan(filter, pagePesanan)}
                    className="btn-dark"
                  >
                    Muat Ulang
                  </button>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Pelanggan</th>
                      <th>Foto Model</th>
                      <th>Rincian Jahitan & Ukuran</th>
                      <th>Biaya & Deadline</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sedangMemuatPesanan ? (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                          Memuat data pesanan dari TiDB Cloud...
                        </td>
                      </tr>
                    ) : pesananList.length === 0 ? (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                          Belum ada pesanan yang sesuai pencarian atau filter.
                        </td>
                      </tr>
                    ) : (
                      pesananList.map((item) => {
                        const id = item.id_pesanan;
                        const daftarTag = item.tags_list || parseTags(item.tags);
                        const isMendesak = item.prioritas === 'Mendesak';
                        const isLunas = item.status_pelunasan === 'Lunas';
                        const isDiambil = item.status_barang === 'Sudah Diambil';
                        const isUploading = uploadingFotoId === id;

                        return (
                          <tr key={id}>
                            <td>
                              <span className="pill pill-neutral">#{id}</span>
                              <div style={{ fontWeight: 700, marginTop: '5px' }}>
                                {item.nama_pelanggan}
                              </div>
                              <div style={{ fontSize: '12px', color: '#64748b' }}>
                                {item.no_hp}
                              </div>
                            </td>

                            <td>
                              <div className="foto-cell">
                                {item.foto_model_url ? (
                                  <a
                                    href={item.foto_model_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    title="Buka gambar asli dari Cloudinary"
                                  >
                                    <img
                                      src={item.foto_model_url}
                                      alt={`Model pesanan #${id}`}
                                      className="foto-thumb"
                                    />
                                  </a>
                                ) : (
                                  <div className="foto-empty">Belum ada</div>
                                )}
                                <label
                                  htmlFor={`upload-foto-${id}`}
                                  className={`btn-mini ${isUploading ? 'disabled' : ''}`}
                                >
                                  {isUploading
                                    ? 'Mengunggah...'
                                    : item.foto_model_url
                                      ? 'Ganti Foto'
                                      : 'Upload Foto'}
                                </label>
                                <input
                                  id={`upload-foto-${id}`}
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  disabled={isUploading}
                                  style={{ display: 'none' }}
                                  onChange={(e) => handleUploadFotoBaris(id, e)}
                                />
                                {item.foto_model_url && (
                                  <button
                                    type="button"
                                    disabled={isUploading}
                                    onClick={() => handleHapusFotoBaris(id)}
                                    className="btn-danger-ghost"
                                  >
                                    Hapus Foto
                                  </button>
                                )}
                              </div>
                            </td>

                            <td style={{ maxWidth: '280px' }}>
                              <div style={{ fontSize: '12px', lineHeight: 1.5, color: '#334155' }}>
                                {item.rincian}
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
                                🗓️ {formatTanggal(item.tanggal_deadline)}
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
                                  type="button"
                                  onClick={() => handleMulaiEditPesanan(item)}
                                  className="btn-mini"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUbahStatus(item, 'status_pelunasan')}
                                  className="btn-mini"
                                >
                                  {isLunas ? 'Set Belum Lunas' : 'Tandai Lunas'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUbahStatus(item, 'status_barang')}
                                  className="btn-mini"
                                >
                                  {isDiambil ? 'Set Belum Diambil' : 'Tandai Diambil'}
                                </button>
                                <button
                                  type="button"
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

              <div className="pagination-bar">
                <span className="pagination-info">
                  Halaman {paginationPesanan.page} dari {Math.max(1, paginationPesanan.total_pages)} · Total {paginationPesanan.total} pesanan
                </span>
                <div className="pagination-buttons">
                  <button
                    type="button"
                    disabled={!paginationPesanan.has_prev || sedangMemuatPesanan}
                    onClick={() => setPagePesanan((p) => Math.max(1, p - 1))}
                    className="btn-light"
                  >
                    ← Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={!paginationPesanan.has_next || sedangMemuatPesanan}
                    onClick={() => setPagePesanan((p) => p + 1)}
                    className="btn-light"
                  >
                    Berikutnya →
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {tabAktif === 'pelanggan' && (
          <div className="pelanggan-grid">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  {editingPelangganHp
                    ? `Edit Pelanggan (${editingPelangganHp})`
                    : 'Registrasi Pelanggan & Ukuran'}
                </h2>
                <p className="card-subtitle">
                  Nomor HP sebagai Primary Key untuk riwayat ukuran otomatis.
                </p>
              </div>

              <form onSubmit={handleSimpanPelanggan} className="form-stack">
                <div className="form-row-2">
                  <div>
                    <label className="field-label">Nomor HP (PK) *</label>
                    <input
                      type="text"
                      required
                      disabled={Boolean(editingPelangganHp)}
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
                          min="0"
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

                <div className="form-actions-row">
                  <button type="submit" disabled={sedangMenyimpan} className="btn-primary">
                    {sedangMenyimpan
                      ? 'Menyimpan...'
                      : editingPelangganHp
                        ? 'Simpan Perubahan'
                        : '+ Simpan Pelanggan & Ukuran'}
                  </button>
                  {editingPelangganHp && (
                    <button type="button" onClick={resetFormPelanggan} className="btn-light">
                      Batal Edit
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Buku Ukuran Pelanggan</h2>
                <p className="card-subtitle">
                  Total {paginationPelanggan.total} pelanggan tersimpan di TiDB Cloud.
                </p>
              </div>

              <div className="filter-panel">
                <div className="filter-grid">
                  <input
                    type="search"
                    placeholder="Cari nama, nomor HP, atau alamat..."
                    value={searchPelangganInput}
                    onChange={(e) => setSearchPelangganInput(e.target.value)}
                    className="input"
                  />
                </div>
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
                    {sedangMemuatPelanggan ? (
                      <tr>
                        <td colSpan="4" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                          Memuat data pelanggan...
                        </td>
                      </tr>
                    ) : pelangganList.length === 0 ? (
                      <tr>
                        <td colSpan="4" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                          Belum ada data pelanggan yang sesuai.
                        </td>
                      </tr>
                    ) : (
                      pelangganList.map((p) => (
                        <tr key={p.no_hp}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{p.nama_pelanggan}</div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#4f46e5' }}>
                              {p.no_hp}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748b' }}>
                              {p.alamat || '-'}
                            </div>
                          </td>
                          <td>
                            <div className="tag-list" style={{ marginTop: 0 }}>
                              <span className="pill pill-neutral">PB: {p.ukuran_panjang_baju || '-'}</span>
                              <span className="pill pill-neutral">LD: {p.ukuran_lingkar_dada || '-'}</span>
                              <span className="pill pill-neutral">PL: {p.ukuran_panjang_lengan || '-'}</span>
                              <span className="pill pill-neutral">LP: {p.ukuran_lebar_pundak || '-'}</span>
                            </div>
                          </td>
                          <td style={{ fontSize: '12px', color: '#475569' }}>
                            {p.catatan_ukuran || '-'}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', alignItems: 'flex-end' }}>
                              <button
                                type="button"
                                onClick={() => handleMulaiEditPelanggan(p)}
                                className="btn-mini"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleHapusPelanggan(p.no_hp)}
                                className="btn-danger-ghost"
                              >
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

              <div className="pagination-bar">
                <span className="pagination-info">
                  Halaman {paginationPelanggan.page} dari {Math.max(1, paginationPelanggan.total_pages)} · Total {paginationPelanggan.total} pelanggan
                </span>
                <div className="pagination-buttons">
                  <button
                    type="button"
                    disabled={!paginationPelanggan.has_prev || sedangMemuatPelanggan}
                    onClick={() => setPagePelanggan((p) => Math.max(1, p - 1))}
                    className="btn-light"
                  >
                    ← Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={!paginationPelanggan.has_next || sedangMemuatPelanggan}
                    onClick={() => setPagePelanggan((p) => p + 1)}
                    className="btn-light"
                  >
                    Berikutnya →
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {tabAktif === 'rekomendasi' && (
          <div className="rekomendasi-grid">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">📊 Distribusi Pesanan per Kategori</h2>
                <p className="card-subtitle">
                  Agregasi COUNT/SUM langsung dari tabel pesanan di TiDB Cloud.
                </p>
              </div>
              <div className="form-stack">
                {(statistik.distribusi?.kategori_jahitan || []).length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#94a3b8', padding: '24px' }}>
                    Belum ada data kategori.
                  </p>
                ) : (
                  statistik.distribusi.kategori_jahitan.map((kat) => {
                    const widthPct = Math.round((kat.jumlah / maxKategoriJumlah) * 100);
                    return (
                      <div key={kat.kategori} className="stat-bar-item">
                        <div className="stat-bar-header">
                          <strong>{kat.kategori}</strong>
                          <span>
                            {kat.jumlah} order · {formatRupiah(kat.total_biaya)}
                          </span>
                        </div>
                        <div className="stat-bar-track">
                          <div className="stat-bar-fill" style={{ width: `${widthPct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">📈 Tren Pendapatan Bulanan & Pelunasan</h2>
                <p className="card-subtitle">
                  Ringkasan 6 bulan terakhir dan sebaran status pembayaran.
                </p>
              </div>
              <div className="form-stack">
                {(statistik.distribusi?.status_pelunasan || []).map((st) => (
                  <div
                    key={st.label}
                    className="ukuran-box"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <div>
                      <strong>{st.label}</strong>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>
                        {st.jumlah} pesanan
                      </div>
                    </div>
                    <span className="pill pill-info">{formatRupiah(st.nominal)}</span>
                  </div>
                ))}

                {(statistik.tren_bulanan || []).length > 0 && (
                  <div className="table-wrap" style={{ marginTop: '8px' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Bulan</th>
                          <th>Pesanan</th>
                          <th>Pendapatan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {statistik.tren_bulanan.map((row) => (
                          <tr key={row.bulan}>
                            <td>{row.bulan}</td>
                            <td>{row.jumlah_pesanan}</td>
                            <td>{formatRupiah(row.total_pendapatan)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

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
                  rekomendasiKerja.antrean_prioritas.map((item, index) => (
                    <div key={item.id_pesanan || index} className="ukuran-box">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="pill pill-info">{index + 1}</span>
                          <strong>{item.nama_pelanggan}</strong>
                          {item.prioritas === 'Mendesak' && (
                            <span className="pill pill-danger">Mendesak</span>
                          )}
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                          {formatTanggal(item.tanggal_deadline)}
                        </span>
                      </div>
                      <p style={{ margin: '8px 0 0', fontSize: '12px', color: '#475569' }}>
                        {item.rincian}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">⭐ Jenis Jahitan Terpopuler</h2>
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
                    <div
                      key={idx}
                      className="ukuran-box"
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{pop.jenis_jahitan}</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          Rata-rata biaya: {formatRupiah(pop.rata_rata_biaya)}
                        </div>
                      </div>
                      <span className="tag-chip">{pop.total_order}x Dipesan</span>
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