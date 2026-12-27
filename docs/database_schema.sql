-- phpMyAdmin SQL Dump
-- version 5.2.0
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Dec 08, 2026 at 10:12 AM
-- Server version: 8.0.30
-- PHP Version: 8.2.35

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `db_usahajahit`
--

-- --------------------------------------------------------

--
-- Table structure for table `pelanggan`
--

CREATE TABLE `pelanggan` (
  `no_hp` varchar(20) NOT NULL,
  `nama_pelanggan` varchar(100) NOT NULL,
  `alamat` text,
  `ukuran_panjang_baju` int DEFAULT NULL,
  `ukuran_lingkar_dada` int DEFAULT NULL,
  `ukuran_panjang_lengan` int DEFAULT NULL,
  `ukuran_lebar_pundak` int DEFAULT NULL,
  `catatan_ukuran` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `pelanggan`
--

INSERT INTO `pelanggan` (`no_hp`, `nama_pelanggan`, `alamat`, `ukuran_panjang_baju`, `ukuran_lingkar_dada`, `ukuran_panjang_lengan`, `ukuran_lebar_pundak`, `catatan_ukuran`, `created_at`) VALUES
('10187282782', 'aiiiahah', 'ahihaihah', 99, 99, 99, 8, 'auhuah', '2026-12-07 08:01:12');

-- --------------------------------------------------------

--
-- Table structure for table `pesanan`
--

CREATE TABLE `pesanan` (
  `id_pesanan` int NOT NULL,
  `no_hp` varchar(20) NOT NULL,
  `jenis_jahitan` varchar(100) NOT NULL,
  `deskripsi_model` text,
  `biaya_total` decimal(10,2) NOT NULL,
  `status_pelunasan` enum('Belum Lunas','DP','Lunas') DEFAULT 'Belum Lunas',
  `status_barang` enum('Belum Diambil','Sudah Diambil') DEFAULT 'Belum Diambil',
  `prioritas` enum('Biasa','Sedang','Mendesak') DEFAULT 'Biasa',
  `tags` varchar(255) DEFAULT NULL,
  `foto_model_url` varchar(500) DEFAULT NULL,
  `foto_model_public_id` varchar(255) DEFAULT NULL,
  `tanggal_masuk` date NOT NULL,
  `tanggal_deadline` date NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `pesanan`
--

INSERT INTO `pesanan` (`id_pesanan`, `no_hp`, `jenis_jahitan`, `deskripsi_model`, `biaya_total`, `status_pelunasan`, `status_barang`, `prioritas`, `tags`, `tanggal_masuk`, `tanggal_deadline`, `created_at`) VALUES
(22, '10187282782', 'najjai', 'ahuahu', '79977655.00', 'Belum Lunas', 'Belum Diambil', 'Biasa', 'hUH', '2026-12-07', '2026-12-07', '2026-12-07 08:01:48');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `pelanggan`
--
ALTER TABLE `pelanggan`
  ADD PRIMARY KEY (`no_hp`);

--
-- Indexes for table `pesanan`
--
ALTER TABLE `pesanan`
  ADD PRIMARY KEY (`id_pesanan`),
  ADD KEY `fk_pesanan_pelanggan` (`no_hp`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `pesanan`
--
ALTER TABLE `pesanan`
  MODIFY `id_pesanan` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=23;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `pesanan`
--
ALTER TABLE `pesanan`
  ADD CONSTRAINT `fk_pesanan_pelanggan` FOREIGN KEY (`no_hp`) REFERENCES `pelanggan` (`no_hp`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
