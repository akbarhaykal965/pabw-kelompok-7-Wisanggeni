/**
 * Seed data & metadata yang disinkronkan 1:1 dengan:
 * - 01_skema_thrifthub.sql
 * - 02_data.sql
 * - 03_query.sql
 */
(function (global) {
  'use strict';

  const SEED_DB = {
    peran: [
      { peran_id: 1, nama_peran: 'ADMIN' },
      { peran_id: 2, nama_peran: 'KASIR' },
      { peran_id: 3, nama_peran: 'GUDANG' },
      { peran_id: 4, nama_peran: 'MITRA_KONSINYASI' },
      { peran_id: 5, nama_peran: 'PEMBELI' }
    ],

    pengguna: [
      { pengguna_id: 1, nama: 'Raka Pratama', email: 'raka.admin@thrifthub.id', password_hash: '$2y$10$hashadmin01', no_hp: '081211110001', peran_id: 1 },
      { pengguna_id: 2, nama: 'Nadia Putri', email: 'nadia.kasir@thrifthub.id', password_hash: '$2y$10$hashkasir02', no_hp: '081211110002', peran_id: 2 },
      { pengguna_id: 3, nama: 'Dimas Saputra', email: 'dimas.gudang@thrifthub.id', password_hash: '$2y$10$hashgudang03', no_hp: null, peran_id: 3 },
      { pengguna_id: 4, nama: 'Alya Maharani', email: 'alya.mitra@thrifthub.id', password_hash: '$2y$10$hashmitra04', no_hp: '081211110004', peran_id: 4 },
      { pengguna_id: 5, nama: 'Bagas Wijaya', email: 'bagas.mitra@thrifthub.id', password_hash: '$2y$10$hashmitra05', no_hp: '081211110005', peran_id: 4 },
      { pengguna_id: 6, nama: 'Citra Lestari', email: 'citra.buyer@gmail.com', password_hash: '$2y$10$hashbuyer06', no_hp: '081211110006', peran_id: 5 },
      { pengguna_id: 7, nama: 'Fajar Nugroho', email: 'fajar.buyer@gmail.com', password_hash: '$2y$10$hashbuyer07', no_hp: null, peran_id: 5 },
      { pengguna_id: 8, nama: 'Gita Permata', email: 'gita.buyer@gmail.com', password_hash: '$2y$10$hashbuyer08', no_hp: '081211110008', peran_id: 5 }
    ],

    kategori_produk: [
      { kategori_id: 1, nama_kategori: 'Jaket & Outerwear' },
      { kategori_id: 2, nama_kategori: 'Kemeja & Flanel' },
      { kategori_id: 3, nama_kategori: 'Kaos & Sweatshirt' },
      { kategori_id: 4, nama_kategori: 'Celana & Denim' },
      { kategori_id: 5, nama_kategori: 'Aksesoris & Topi' }
    ],

    lokasi_gudang: [
      { lokasi_id: 1, nama_lokasi: 'Gudang Pusat Kaliurang', alamat: 'Jl. Kaliurang Km 14, Sleman', tipe_lokasi: 'GUDANG' },
      { lokasi_id: 2, nama_lokasi: 'Gudang Sortir Seturan', alamat: 'Jl. Seturan Raya No. 22, Sleman', tipe_lokasi: 'GUDANG' },
      { lokasi_id: 3, nama_lokasi: 'Store Gejayan', alamat: 'Jl. Affandi Gejayan No. 18, Yogyakarta', tipe_lokasi: 'TOKO' },
      { lokasi_id: 4, nama_lokasi: 'Store Jakal Bawah', alamat: 'Jl. Kaliurang Km 5 No. 45, Sleman', tipe_lokasi: 'TOKO' },
      { lokasi_id: 5, nama_lokasi: 'Pop-Up Store Prawirotaman', alamat: 'Jl. Prawirotaman No. 10, Yogyakarta', tipe_lokasi: 'TOKO' }
    ],

    konsinyasi: [
      { konsinyasi_id: 1, mitra_id: 4, tanggal_titip: '2026-10-01', persen_komisi_toko: 20.00, status_konsinyasi: 'AKTIF' },
      { konsinyasi_id: 2, mitra_id: 5, tanggal_titip: '2026-10-05', persen_komisi_toko: 25.00, status_konsinyasi: 'AKTIF' },
      { konsinyasi_id: 3, mitra_id: 4, tanggal_titip: '2026-10-12', persen_komisi_toko: 20.00, status_konsinyasi: 'AKTIF' },
      { konsinyasi_id: 4, mitra_id: 5, tanggal_titip: '2026-10-20', persen_komisi_toko: 15.00, status_konsinyasi: 'AKTIF' },
      { konsinyasi_id: 5, mitra_id: 4, tanggal_titip: '2026-11-01', persen_komisi_toko: 20.00, status_konsinyasi: 'SELESAI' }
    ],

    produk: [
      { produk_id: 1, kode_qr: 'QR-TH-001', nama_produk: 'Jaket Denim Levi Vintage 90s', ukuran: 'L', kondisi: 'Grade A (95%)', harga_jual: 250000.00, status_produk: 'TERJUAL', kategori_id: 1, konsinyasi_id: 1 },
      { produk_id: 2, kode_qr: 'QR-TH-002', nama_produk: 'Kemeja Flanel Uniqlo Kotak Merah', ukuran: 'M', kondisi: 'Like New (98%)', harga_jual: 120000.00, status_produk: 'TERSEDIA', kategori_id: 2, konsinyasi_id: null },
      { produk_id: 3, kode_qr: 'QR-TH-003', nama_produk: 'Crewneck Champion Reverse Weave', ukuran: 'XL', kondisi: 'Grade A (92%)', harga_jual: 185000.00, status_produk: 'TERJUAL', kategori_id: 3, konsinyasi_id: 2 },
      { produk_id: 4, kode_qr: 'QR-TH-004', nama_produk: 'Celana Cargo Carhartt Workwear', ukuran: '32', kondisi: 'Grade B (88%)', harga_jual: 210000.00, status_produk: 'TERSEDIA', kategori_id: 4, konsinyasi_id: 3 },
      { produk_id: 5, kode_qr: 'QR-TH-005', nama_produk: 'Windbreaker Nike Colorblock 90s', ukuran: 'L', kondisi: 'Grade A (94%)', harga_jual: 275000.00, status_produk: 'TERJUAL', kategori_id: 1, konsinyasi_id: 1 },
      { produk_id: 6, kode_qr: 'QR-TH-006', nama_produk: 'Kaos Band Nirvana Reprint', ukuran: 'L', kondisi: 'Like New (97%)', harga_jual: 110000.00, status_produk: 'TERSEDIA', kategori_id: 3, konsinyasi_id: null },
      { produk_id: 7, kode_qr: 'QR-TH-007', nama_produk: 'Topi Corduroy Ralph Lauren Navy', ukuran: 'All Size', kondisi: 'Grade A (95%)', harga_jual: 95000.00, status_produk: 'TERSEDIA', kategori_id: 5, konsinyasi_id: 4 },
      { produk_id: 8, kode_qr: 'QR-TH-008', nama_produk: 'Jaket Harrington Burberry Klasik', ukuran: 'M', kondisi: 'Grade A (93%)', harga_jual: 320000.00, status_produk: 'TERSEDIA', kategori_id: 1, konsinyasi_id: null }
    ],

    stok_produk: [
      { produk_id: 1, lokasi_id: 3, jumlah_stok: 0 },
      { produk_id: 2, lokasi_id: 1, jumlah_stok: 2 },
      { produk_id: 2, lokasi_id: 3, jumlah_stok: 1 },
      { produk_id: 3, lokasi_id: 4, jumlah_stok: 0 },
      { produk_id: 4, lokasi_id: 1, jumlah_stok: 1 },
      { produk_id: 4, lokasi_id: 3, jumlah_stok: 1 },
      { produk_id: 5, lokasi_id: 3, jumlah_stok: 0 },
      { produk_id: 6, lokasi_id: 4, jumlah_stok: 2 },
      { produk_id: 7, lokasi_id: 2, jumlah_stok: 1 },
      { produk_id: 8, lokasi_id: 1, jumlah_stok: 1 }
    ],

    mutasi_stok: [
      { mutasi_id: 1, produk_id: 1, lokasi_asal_id: null, lokasi_tujuan_id: 1, petugas_id: 3, jumlah: 1, tanggal_mutasi: '2026-10-01 09:00:00' },
      { mutasi_id: 2, produk_id: 1, lokasi_asal_id: 1, lokasi_tujuan_id: 3, petugas_id: 3, jumlah: 1, tanggal_mutasi: '2026-10-02 10:30:00' },
      { mutasi_id: 3, produk_id: 2, lokasi_asal_id: null, lokasi_tujuan_id: 1, petugas_id: 3, jumlah: 3, tanggal_mutasi: '2026-10-03 11:00:00' },
      { mutasi_id: 4, produk_id: 2, lokasi_asal_id: 1, lokasi_tujuan_id: 3, petugas_id: 3, jumlah: 1, tanggal_mutasi: '2026-10-04 14:15:00' },
      { mutasi_id: 5, produk_id: 3, lokasi_asal_id: null, lokasi_tujuan_id: 4, petugas_id: 3, jumlah: 1, tanggal_mutasi: '2026-10-06 09:45:00' },
      { mutasi_id: 6, produk_id: 5, lokasi_asal_id: 1, lokasi_tujuan_id: 3, petugas_id: 3, jumlah: 1, tanggal_mutasi: '2026-10-10 16:00:00' }
    ],

    transaksi: [
      { transaksi_id: 1, kode_transaksi: 'TRX-20261005-001', tanggal_transaksi: '2026-10-05 13:20:00', kanal: 'POS', pembeli_id: null, kasir_id: 2, lokasi_id: 3, total_harga: 370000.00, status_pembayaran: 'LUNAS' },
      { transaksi_id: 2, kode_transaksi: 'TRX-20261008-002', tanggal_transaksi: '2026-10-08 19:45:00', kanal: 'ONLINE', pembeli_id: 6, kasir_id: null, lokasi_id: 4, total_harga: 185000.00, status_pembayaran: 'LUNAS' },
      { transaksi_id: 3, kode_transaksi: 'TRX-20261012-003', tanggal_transaksi: '2026-10-12 15:10:00', kanal: 'POS', pembeli_id: 7, kasir_id: 2, lokasi_id: 3, total_harga: 485000.00, status_pembayaran: 'LUNAS' },
      { transaksi_id: 4, kode_transaksi: 'TRX-20261015-004', tanggal_transaksi: '2026-10-15 20:05:00', kanal: 'ONLINE', pembeli_id: 8, kasir_id: null, lokasi_id: 3, total_harga: 110000.00, status_pembayaran: 'LUNAS' },
      { transaksi_id: 5, kode_transaksi: 'TRX-20261020-005', tanggal_transaksi: '2026-10-20 11:30:00', kanal: 'POS', pembeli_id: 6, kasir_id: 2, lokasi_id: 4, total_harga: 230000.00, status_pembayaran: 'LUNAS' },
      { transaksi_id: 6, kode_transaksi: 'TRX-20261102-006', tanggal_transaksi: '2026-11-02 17:50:00', kanal: 'ONLINE', pembeli_id: 7, kasir_id: null, lokasi_id: 3, total_harga: 210000.00, status_pembayaran: 'PENDING' }
    ],

    detail_transaksi: [
      { transaksi_id: 1, produk_id: 1, jumlah: 1, harga_satuan: 250000.00, subtotal: 250000.00 },
      { transaksi_id: 1, produk_id: 2, jumlah: 1, harga_satuan: 120000.00, subtotal: 120000.00 },
      { transaksi_id: 2, produk_id: 3, jumlah: 1, harga_satuan: 185000.00, subtotal: 185000.00 },
      { transaksi_id: 3, produk_id: 5, jumlah: 1, harga_satuan: 275000.00, subtotal: 275000.00 },
      { transaksi_id: 3, produk_id: 4, jumlah: 1, harga_satuan: 210000.00, subtotal: 210000.00 },
      { transaksi_id: 4, produk_id: 6, jumlah: 1, harga_satuan: 110000.00, subtotal: 110000.00 },
      { transaksi_id: 5, produk_id: 2, jumlah: 1, harga_satuan: 120000.00, subtotal: 120000.00 },
      { transaksi_id: 5, produk_id: 6, jumlah: 1, harga_satuan: 110000.00, subtotal: 110000.00 },
      { transaksi_id: 6, produk_id: 4, jumlah: 1, harga_satuan: 210000.00, subtotal: 210000.00 }
    ],

    bagi_hasil: [
      { bagi_hasil_id: 1, transaksi_id: 1, produk_id: 1, konsinyasi_id: 1, nominal_jual: 250000.00, bagian_toko: 50000.00, bagian_mitra: 200000.00, status_pencairan: 'SUDAH_CAIR', tanggal_hitung: '2026-10-05 13:25:00' },
      { bagi_hasil_id: 2, transaksi_id: 2, produk_id: 3, konsinyasi_id: 2, nominal_jual: 185000.00, bagian_toko: 46250.00, bagian_mitra: 138750.00, status_pencairan: 'SUDAH_CAIR', tanggal_hitung: '2026-10-08 19:50:00' },
      { bagi_hasil_id: 3, transaksi_id: 3, produk_id: 5, konsinyasi_id: 1, nominal_jual: 275000.00, bagian_toko: 55000.00, bagian_mitra: 220000.00, status_pencairan: 'BELUM_CAIR', tanggal_hitung: '2026-10-12 15:15:00' },
      { bagi_hasil_id: 4, transaksi_id: 3, produk_id: 4, konsinyasi_id: 3, nominal_jual: 210000.00, bagian_toko: 42000.00, bagian_mitra: 168000.00, status_pencairan: 'BELUM_CAIR', tanggal_hitung: '2026-10-12 15:15:00' },
      { bagi_hasil_id: 5, transaksi_id: 6, produk_id: 4, konsinyasi_id: 3, nominal_jual: 210000.00, bagian_toko: 42000.00, bagian_mitra: 168000.00, status_pencairan: 'BELUM_CAIR', tanggal_hitung: '2026-11-02 17:55:00' }
    ]
  };

  const SQL_QUERIES = [
    {
      id: 'q1',
      title: 'Query 1 — Stok Tersedia Multi-Gudang & Toko',
      feature: 'Katalog Produk & Manajemen Stok Multi-Gudang',
      technique: 'JOIN 4 tabel (produk -> kategori_produk -> stok_produk -> lokasi_gudang)',
      question: 'Produk thrift apa saja yang masih memiliki stok tersedia di tiap cabang toko atau gudang beserta kategorinya?',
      sql: `SELECT p.kode_qr, p.nama_produk, k.nama_kategori, l.nama_lokasi, sp.jumlah_stok, p.harga_jual
FROM produk p
JOIN kategori_produk k ON p.kategori_id = k.kategori_id
JOIN stok_produk sp ON p.produk_id = sp.produk_id
JOIN lokasi_gudang l ON sp.lokasi_id = l.lokasi_id
WHERE sp.jumlah_stok > 0
ORDER BY l.nama_lokasi ASC, p.nama_produk ASC;`
    },
    {
      id: 'q2',
      title: 'Query 2 — Produk Dead-Stock (Belum Pernah Terjual)',
      feature: 'Laporan Evaluasi Stok & Rekomendasi Diskon Admin',
      technique: 'LEFT JOIN dengan IS NULL (produk -> detail_transaksi)',
      question: 'Produk mana saja yang belum pernah masuk ke transaksi penjualan sama sekali (stok dead-stock)?',
      sql: `SELECT p.kode_qr, p.nama_produk, p.ukuran, p.harga_jual, k.nama_kategori
FROM produk p
JOIN kategori_produk k ON p.kategori_id = k.kategori_id
LEFT JOIN detail_transaksi dt ON p.produk_id = dt.produk_id
WHERE dt.transaksi_id IS NULL;`
    },
    {
      id: 'q3',
      title: 'Query 3 — Mitra Konsinyasi Belum Cair >= Rp100.000',
      feature: 'Dashboard Pencairan Dana Mitra Konsinyasi',
      technique: 'JOIN 3 tabel + GROUP BY + HAVING (pengguna -> konsinyasi -> bagi_hasil)',
      question: 'Mitra konsinyasi mana saja yang memiliki akumulasi dana bagi hasil belum dicairkan minimal Rp100.000?',
      sql: `SELECT u.nama AS nama_mitra,
       COUNT(bh.bagi_hasil_id) AS jumlah_item_terjual,
       SUM(bh.nominal_jual) AS total_omzet,
       SUM(bh.bagian_mitra) AS total_hak_mitra
FROM pengguna u
JOIN konsinyasi ks ON u.pengguna_id = ks.mitra_id
JOIN bagi_hasil bh ON ks.konsinyasi_id = bh.konsinyasi_id
WHERE bh.status_pencairan = 'BELUM_CAIR'
GROUP BY u.pengguna_id, u.nama
HAVING SUM(bh.bagian_mitra) >= 100000
ORDER BY total_hak_mitra DESC;`
    },
    {
      id: 'q4',
      title: 'Query 4 — Etalase Kurasi Premium (> Rata-Rata)',
      feature: 'Etalase Rekomendasi Kurasi Premium (Beranda Pembeli)',
      technique: 'Subquery skalar pada klausa WHERE',
      question: 'Produk kategori premium apa saja yang masih tersedia dengan harga jual di atas rata-rata seluruh produk tersedia?',
      sql: `SELECT kode_qr, nama_produk, ukuran, kondisi, harga_jual
FROM produk
WHERE harga_jual > (
    SELECT AVG(harga_jual)
    FROM produk
    WHERE status_produk = 'TERSEDIA'
)
AND status_produk = 'TERSEDIA'
ORDER BY harga_jual DESC;`
    },
    {
      id: 'q5',
      title: 'Query 5 — Rekap Riwayat Transaksi POS & Online',
      feature: 'Riwayat Transaksi Kasir (POS) & Monitoring Penjualan Admin',
      technique: 'LEFT JOIN (pembeli_id NULL -> Walk-In) + JOIN lokasi_gudang',
      question: 'Bagaimana rekap seluruh riwayat transaksi POS maupun Online beserta nama pembeli dan lokasi toko?',
      sql: `SELECT t.kode_transaksi, t.tanggal_transaksi, t.kanal,
       COALESCE(u.nama, 'Walk-In Customer') AS nama_pembeli,
       l.nama_lokasi, t.total_harga, t.status_pembayaran
FROM transaksi t
LEFT JOIN pengguna u ON t.pembeli_id = u.pengguna_id
JOIN lokasi_gudang l ON t.lokasi_id = l.lokasi_id
ORDER BY t.tanggal_transaksi DESC;`
    },
    {
      id: 'q6',
      title: 'Query 6 — Audit Log Mutasi Stok Antar Gudang/Toko',
      feature: 'Audit Log Mutasi Stok Gudang',
      technique: 'JOIN multi-tabel & Self-Reference ke lokasi_gudang (asal & tujuan)',
      question: 'Bagaimana jejak log perpindahan (mutasi) stok antar gudang/toko beserta petugas yang mencatatnya?',
      sql: `SELECT ms.mutasi_id, ms.tanggal_mutasi, p.kode_qr, p.nama_produk,
       COALESCE(la.nama_lokasi, 'Barang Masuk Awal / Mitra') AS lokasi_asal,
       lt.nama_lokasi AS lokasi_tujuan,
       u.nama AS petugas_gudang, ms.jumlah
FROM mutasi_stok ms
JOIN produk p ON ms.produk_id = p.produk_id
LEFT JOIN lokasi_gudang la ON ms.lokasi_asal_id = la.lokasi_id
JOIN lokasi_gudang lt ON ms.lokasi_tujuan_id = lt.lokasi_id
JOIN pengguna u ON ms.petugas_id = u.pengguna_id
ORDER BY ms.tanggal_mutasi DESC;`
    }
  ];

  const SCHEMA_TABLES = [
    { name: 'peran', pk: 'peran_id', cols: 'peran_id, nama_peran (UNIQUE)', note: 'RBAC: ADMIN, KASIR, GUDANG, MITRA_KONSINYASI, PEMBELI' },
    { name: 'pengguna', pk: 'pengguna_id', cols: 'pengguna_id, nama, email (UNIQUE), password_hash, no_hp (NULL), peran_id (FK)', note: 'Akun internal & eksternal' },
    { name: 'kategori_produk', pk: 'kategori_id', cols: 'kategori_id, nama_kategori (UNIQUE)', note: 'Klasifikasi produk thrift' },
    { name: 'lokasi_gudang', pk: 'lokasi_id', cols: 'lokasi_id, nama_lokasi, alamat, tipe_lokasi (GUDANG|TOKO)', note: 'Cabang toko & gudang sortir' },
    { name: 'konsinyasi', pk: 'konsinyasi_id', cols: 'konsinyasi_id, mitra_id (FK), tanggal_titip, persen_komisi_toko (0..100), status_konsinyasi', note: 'Kontrak titip jual mitra' },
    { name: 'produk', pk: 'produk_id', cols: 'produk_id, kode_qr (UNIQUE), nama_produk, ukuran, kondisi, harga_jual, status_produk, kategori_id (FK), konsinyasi_id (FK NULL)', note: 'Item unik / kurasi QR' },
    { name: 'stok_produk', pk: 'produk_id, lokasi_id', cols: 'produk_id (FK), lokasi_id (FK), jumlah_stok (>=0)', note: 'Jembatan M:N multi-gudang' },
    { name: 'mutasi_stok', pk: 'mutasi_id', cols: 'mutasi_id, produk_id (FK), lokasi_asal_id (FK NULL), lokasi_tujuan_id (FK), petugas_id (FK), jumlah (>0), tanggal_mutasi', note: 'Jejak barang masuk & transfer' },
    { name: 'transaksi', pk: 'transaksi_id', cols: 'transaksi_id, kode_transaksi (UNIQUE), tanggal_transaksi, kanal (POS|ONLINE), pembeli_id (FK NULL), kasir_id (FK NULL), lokasi_id (FK), total_harga, status_pembayaran', note: 'Header transaksi POS & Online' },
    { name: 'detail_transaksi', pk: 'transaksi_id, produk_id', cols: 'transaksi_id (FK), produk_id (FK), jumlah (>0), harga_satuan, subtotal', note: 'Jembatan M:N transaksi & produk' },
    { name: 'bagi_hasil', pk: 'bagi_hasil_id', cols: 'bagi_hasil_id, transaksi_id (FK), produk_id (FK), konsinyasi_id (FK), nominal_jual, bagian_toko, bagian_mitra, status_pencairan, tanggal_hitung', note: 'Perhitungan komisi konsinyasi' }
  ];

  global.ThriftHubData = {
    SEED_DB,
    SQL_QUERIES,
    SCHEMA_TABLES
  };
})(window);
