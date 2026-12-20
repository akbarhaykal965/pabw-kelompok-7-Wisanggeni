# ThriftHub — Kelompok 7 Wisanggeni (PABW SIF302)

Aplikasi web omnichannel untuk toko thrift dan konsinyasi barang titipan (POS toko, keranjang online, inventori multi-gudang, QR produk, dan bagi hasil otomatis).

## Anggota Kelompok

| NIM      | Nama                   | Peran Utama                                  |
| -------- | ---------------------- | -------------------------------------------- |
| 25523263 | Annas Pascal Handoko   | Ketua / PM; Keranjang & Checkout (`F08`)     |
| 25523130 | Sulthan Arya Kusuma    | Backend & Arsitektur; Auth & Stok (`F01`, `F05`) |
| 25523099 | Ramadani Zein Abdullah | UI/UX & QA; Produk, Bagi Hasil, QR (`F02`, `F04`, `F06`) |
| 25523161 | Haykal Ahmadi Akbar    | Pengembang & Dokumentasi; Konsinyasi, POS, Laporan (`F03`, `F07`, `F09`) |

---

## Cara Menjalankan Aplikasi (Docker + MariaDB)

Aplikasi ini menggunakan PHP 8.3 native dengan ekstensi PDO MySQL/MariaDB dan dapat dijalankan melalui Docker maupun web server lokal (XAMPP/Laragon).

1. **Pastikan jaringan Docker `wisanggeni` dan service database `dbserver` aktif** (atau sesuaikan `DB_HOST` ke `127.0.0.1` bila memakai MySQL lokal).
2. **Salin konfigurasi environment** (`.env` tidak dimasukkan ke repository):
   ```bash
   cp .env.example .env
   ```
   Sesuaikan `DB_HOST`, `DB_NAME`, `DB_USER`, dan `DB_PASSWORD` pada file `.env`.
3. **Import skema dan data contoh ke database `thrifthub`** (jika belum di-import):
   ```bash
   docker exec -i dbserver mariadb -u root -p < 01_skema_thrifthub.sql
   docker exec -i dbserver mariadb -u root -p < 02_data.sql
   ```
4. **Jalankan web server PHP 8.3 + Apache:**
   ```bash
   docker compose up -d --build
   ```
5. **Akses di browser:**
   - Aplikasi Utama (Omnichannel UI): `http://localhost:8081/index.html`
   - Login PHP Native (Sesi + CSRF): `http://localhost:8081/auth.php`
   - CRUD Produk (PHP-MySQL PDO): `http://localhost:8081/produk_crud.php`
   - REST API JSON Produk: `http://localhost:8081/api/produk.php`

---

## Dokumentasi REST API (JSON)

### 1. Daftar Semua Produk + Total Stok
- **Endpoint:** `GET /api/produk.php`
- **Sumber Data:** Tabel `produk`, `kategori_produk`, `stok_produk` (via PDO prepared/query)
- **Contoh Respons (`200 OK`):**
  ```json
  {
    "status": "ok",
    "count": 8,
    "data": [
      {
        "produk_id": 1,
        "kode_qr": "QR-TH-001",
        "nama_produk": "Jaket Denim Levi Vintage 90s",
        "ukuran": "L",
        "kondisi": "Grade A (95%)",
        "harga_jual": "250000.00",
        "status_produk": "TERJUAL",
        "nama_kategori": "Jaket & Outerwear",
        "total_stok": "0"
      }
    ]
  }
  ```

### 2. Detail Produk Berdasarkan Kode QR
- **Endpoint:** `GET /api/produk.php?kode_qr=QR-TH-001`
- **Parameter Query:** `kode_qr` (string unik produk)
- **Respons:** Mengembalikan objek produk tunggal (`200 OK`) atau pesan error `404 Not Found` bila tidak ditemukan.

---

## Keamanan Dasar yang Diterapkan
- Koneksi database menggunakan **PDO** dengan **Prepared Statements** (`PDO::ATTR_EMULATE_PREPARES => false`).
- Kredensial disimpan di `.env` dan diabaikan melalui `.gitignore`.
- Proteksi form menggunakan **CSRF token** (`includes/security.php`), timeout sesi 30 menit diam, serta escape output HTML (`htmlspecialchars`).
- Verifikasi password menggunakan `password_verify()` / `password_hash()`.
