/**
 * State store + Query Engine (implementasi 01_skema_thrifthub.sql & 03_query.sql)
 * Menggunakan localStorage agar perubahan transaksi/mutasi/pencairan tersimpan.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'thrifthub_wisanggeni_db_v1';
  const { SEED_DB } = global.ThriftHubData;

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function nowSqlDateTime() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function todaySqlDate() {
    return nowSqlDateTime().slice(0, 10);
  }

  function nextId(rows, key) {
    return rows.reduce((max, r) => Math.max(max, Number(r[key]) || 0), 0) + 1;
  }

  function loadDb() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return deepClone(SEED_DB);
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.produk) || !Array.isArray(parsed.transaksi)) {
        return deepClone(SEED_DB);
      }
      return parsed;
    } catch (_err) {
      return deepClone(SEED_DB);
    }
  }

  let db = loadDb();

  function saveDb() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (_err) {
      // Abaikan jika storage penuh / diblokir browser
    }
  }

  function resetDb() {
    db = deepClone(SEED_DB);
    saveDb();
    return db;
  }

  function getDb() {
    return db;
  }

  // Lookup Helpers
  function findPeran(peran_id) {
    return db.peran.find((p) => p.peran_id === peran_id) || null;
  }

  function findPengguna(pengguna_id) {
    if (pengguna_id == null) return null;
    return db.pengguna.find((u) => u.pengguna_id === Number(pengguna_id)) || null;
  }

  function findKategori(kategori_id) {
    return db.kategori_produk.find((k) => k.kategori_id === Number(kategori_id)) || null;
  }

  function findLokasi(lokasi_id) {
    if (lokasi_id == null) return null;
    return db.lokasi_gudang.find((l) => l.lokasi_id === Number(lokasi_id)) || null;
  }

  function findKonsinyasi(konsinyasi_id) {
    if (konsinyasi_id == null) return null;
    return db.konsinyasi.find((k) => k.konsinyasi_id === Number(konsinyasi_id)) || null;
  }

  function findProduk(produk_id) {
    return db.produk.find((p) => p.produk_id === Number(produk_id)) || null;
  }

  function getTotalStokProduk(produk_id) {
    return db.stok_produk
      .filter((s) => s.produk_id === Number(produk_id))
      .reduce((acc, s) => acc + s.jumlah_stok, 0);
  }

  function getStokDiLokasi(produk_id, lokasi_id) {
    const row = db.stok_produk.find(
      (s) => s.produk_id === Number(produk_id) && s.lokasi_id === Number(lokasi_id)
    );
    return row ? row.jumlah_stok : 0;
  }

  function getStokListProduk(produk_id) {
    return db.stok_produk
      .filter((s) => s.produk_id === Number(produk_id))
      .map((s) => ({
        ...s,
        lokasi: findLokasi(s.lokasi_id)
      }));
  }

  // =========================================================================
  // 6 Query Bisnis dari 03_query.sql
  // =========================================================================

  // Query 1: Produk thrift yang masih memiliki stok > 0 per lokasi + kategori
  function runQuery1() {
    const rows = [];
    for (const sp of db.stok_produk) {
      if (sp.jumlah_stok <= 0) continue;
      const p = findProduk(sp.produk_id);
      const k = p ? findKategori(p.kategori_id) : null;
      const l = findLokasi(sp.lokasi_id);
      if (!p || !k || !l) continue;
      rows.push({
        produk_id: p.produk_id,
        lokasi_id: l.lokasi_id,
        kode_qr: p.kode_qr,
        nama_produk: p.nama_produk,
        nama_kategori: k.nama_kategori,
        nama_lokasi: l.nama_lokasi,
        tipe_lokasi: l.tipe_lokasi,
        jumlah_stok: sp.jumlah_stok,
        harga_jual: p.harga_jual
      });
    }
    rows.sort((a, b) =>
      a.nama_lokasi.localeCompare(b.nama_lokasi, 'id') ||
      a.nama_produk.localeCompare(b.nama_produk, 'id')
    );
    return rows;
  }

  // Query 2: Produk dead-stock (belum pernah masuk detail_transaksi)
  function runQuery2() {
    const soldSet = new Set(db.detail_transaksi.map((dt) => dt.produk_id));
    return db.produk
      .filter((p) => !soldSet.has(p.produk_id))
      .map((p) => {
        const k = findKategori(p.kategori_id);
        return {
          produk_id: p.produk_id,
          kode_qr: p.kode_qr,
          nama_produk: p.nama_produk,
          ukuran: p.ukuran,
          harga_jual: p.harga_jual,
          nama_kategori: k ? k.nama_kategori : '-'
        };
      });
  }

  // Query 3: Mitra konsinyasi dengan bagi_hasil BELUM_CAIR >= 100000
  function runQuery3(minAmount = 100000) {
    const map = new Map();
    for (const bh of db.bagi_hasil) {
      if (bh.status_pencairan !== 'BELUM_CAIR') continue;
      const ks = findKonsinyasi(bh.konsinyasi_id);
      if (!ks) continue;
      const u = findPengguna(ks.mitra_id);
      if (!u) continue;
      if (!map.has(u.pengguna_id)) {
        map.set(u.pengguna_id, {
          mitra_id: u.pengguna_id,
          nama_mitra: u.nama,
          jumlah_item_terjual: 0,
          total_omzet: 0,
          total_hak_mitra: 0
        });
      }
      const entry = map.get(u.pengguna_id);
      entry.jumlah_item_terjual += 1;
      entry.total_omzet += Number(bh.nominal_jual);
      entry.total_hak_mitra += Number(bh.bagian_mitra);
    }
    return Array.from(map.values())
      .filter((r) => r.total_hak_mitra >= minAmount)
      .sort((a, b) => b.total_hak_mitra - a.total_hak_mitra);
  }

  // Query 4: Produk TERSEDIA dengan harga_jual > AVG(harga_jual) produk TERSEDIA
  function runQuery4() {
    const available = db.produk.filter((p) => p.status_produk === 'TERSEDIA');
    if (available.length === 0) return { avgHarga: 0, rows: [] };
    const avgHarga = available.reduce((s, p) => s + Number(p.harga_jual), 0) / available.length;
    const rows = available
      .filter((p) => Number(p.harga_jual) > avgHarga)
      .sort((a, b) => Number(b.harga_jual) - Number(a.harga_jual))
      .map((p) => ({
        produk_id: p.produk_id,
        kode_qr: p.kode_qr,
        nama_produk: p.nama_produk,
        ukuran: p.ukuran,
        kondisi: p.kondisi,
        harga_jual: p.harga_jual
      }));
    return { avgHarga, rows };
  }

  // Query 5: Rekap riwayat transaksi POS & ONLINE
  function runQuery5() {
    return db.transaksi
      .map((t) => {
        const pembeli = findPengguna(t.pembeli_id);
        const kasir = findPengguna(t.kasir_id);
        const lokasi = findLokasi(t.lokasi_id);
        return {
          transaksi_id: t.transaksi_id,
          kode_transaksi: t.kode_transaksi,
          tanggal_transaksi: t.tanggal_transaksi,
          kanal: t.kanal,
          pembeli_id: t.pembeli_id,
          nama_pembeli: pembeli ? pembeli.nama : 'Walk-In Customer',
          nama_kasir: kasir ? kasir.nama : '-',
          lokasi_id: t.lokasi_id,
          nama_lokasi: lokasi ? lokasi.nama_lokasi : '-',
          total_harga: t.total_harga,
          status_pembayaran: t.status_pembayaran
        };
      })
      .sort((a, b) => b.tanggal_transaksi.localeCompare(a.tanggal_transaksi));
  }

  // Query 6: Audit log mutasi stok antar gudang/toko
  function runQuery6() {
    return db.mutasi_stok
      .map((ms) => {
        const p = findProduk(ms.produk_id);
        const la = findLokasi(ms.lokasi_asal_id);
        const lt = findLokasi(ms.lokasi_tujuan_id);
        const u = findPengguna(ms.petugas_id);
        return {
          mutasi_id: ms.mutasi_id,
          tanggal_mutasi: ms.tanggal_mutasi,
          kode_qr: p ? p.kode_qr : '-',
          nama_produk: p ? p.nama_produk : '-',
          lokasi_asal: la ? la.nama_lokasi : 'Barang Masuk Awal / Mitra',
          lokasi_tujuan: lt ? lt.nama_lokasi : '-',
          petugas_gudang: u ? u.nama : '-',
          jumlah: ms.jumlah
        };
      })
      .sort((a, b) => b.tanggal_mutasi.localeCompare(a.tanggal_mutasi));
  }

  // =========================================================================
  // Mutasi & Transaksi (sesuai constraint 01_skema_thrifthub.sql)
  // =========================================================================

  function createTransaksi({ kanal, lokasi_id, pembeli_id, kasir_id, status_pembayaran, items }) {
    if (!['POS', 'ONLINE'].includes(kanal)) {
      throw new Error('Kanal transaksi harus POS atau ONLINE.');
    }
    const locId = Number(lokasi_id);
    const lokasi = findLokasi(locId);
    if (!lokasi) throw new Error('Lokasi toko/gudang tidak valid.');
    if (!items || items.length === 0) throw new Error('Keranjang belanja masih kosong.');

    // Validasi stok tiap item di lokasi transaksi
    const normalizedItems = items.map((item) => {
      const prod = findProduk(item.produk_id);
      const qty = Number(item.jumlah);
      if (!prod) throw new Error('Produk tidak ditemukan.');
      if (!Number.isInteger(qty) || qty <= 0) throw new Error(`Jumlah ${prod.nama_produk} harus > 0.`);
      const stok = getStokDiLokasi(prod.produk_id, locId);
      if (stok < qty) {
        throw new Error(`Stok "${prod.nama_produk}" di ${lokasi.nama_lokasi} hanya tersisa ${stok}.`);
      }
      const harga = Number(prod.harga_jual);
      return {
        produk: prod,
        jumlah: qty,
        harga_satuan: harga,
        subtotal: harga * qty
      };
    });

    const total_harga = normalizedItems.reduce((s, it) => s + it.subtotal, 0);
    const transaksi_id = nextId(db.transaksi, 'transaksi_id');
    const datePart = todaySqlDate().replaceAll('-', '');
    const kode_transaksi = `TRX-${datePart}-${String(transaksi_id).padStart(3, '0')}`;
    const tanggal_transaksi = nowSqlDateTime();

    const trx = {
      transaksi_id,
      kode_transaksi,
      tanggal_transaksi,
      kanal,
      pembeli_id: pembeli_id ? Number(pembeli_id) : null,
      kasir_id: kanal === 'POS' && kasir_id ? Number(kasir_id) : null,
      lokasi_id: locId,
      total_harga,
      status_pembayaran: status_pembayaran === 'PENDING' ? 'PENDING' : 'LUNAS'
    };

    db.transaksi.push(trx);

    for (const it of normalizedItems) {
      db.detail_transaksi.push({
        transaksi_id,
        produk_id: it.produk.produk_id,
        jumlah: it.jumlah,
        harga_satuan: it.harga_satuan,
        subtotal: it.subtotal
      });

      // Kurangi stok di lokasi transaksi
      const stokRow = db.stok_produk.find(
        (s) => s.produk_id === it.produk.produk_id && s.lokasi_id === locId
      );
      if (stokRow) {
        stokRow.jumlah_stok -= it.jumlah;
      }

      // Jika total stok semua lokasi habis -> status_produk = 'TERJUAL'
      if (getTotalStokProduk(it.produk.produk_id) <= 0) {
        it.produk.status_produk = 'TERJUAL';
      }

      // Hitung bagi_hasil otomatis bila produk konsinyasi
      if (it.produk.konsinyasi_id != null) {
        const ks = findKonsinyasi(it.produk.konsinyasi_id);
        const persen = ks ? Number(ks.persen_komisi_toko) : 20;
        const bagian_toko = Math.round((it.subtotal * persen) / 100);
        const bagian_mitra = it.subtotal - bagian_toko;
        db.bagi_hasil.push({
          bagi_hasil_id: nextId(db.bagi_hasil, 'bagi_hasil_id'),
          transaksi_id,
          produk_id: it.produk.produk_id,
          konsinyasi_id: it.produk.konsinyasi_id,
          nominal_jual: it.subtotal,
          bagian_toko,
          bagian_mitra,
          status_pencairan: 'BELUM_CAIR',
          tanggal_hitung: tanggal_transaksi
        });
      }
    }

    saveDb();
    return trx;
  }

  function markTransaksiLunas(transaksi_id) {
    const trx = db.transaksi.find((t) => t.transaksi_id === Number(transaksi_id));
    if (!trx) throw new Error('Transaksi tidak ditemukan.');
    trx.status_pembayaran = 'LUNAS';
    saveDb();
    return trx;
  }

  function createMutasiStok({ produk_id, lokasi_asal_id, lokasi_tujuan_id, petugas_id, jumlah }) {
    const prodId = Number(produk_id);
    const asalId = lokasi_asal_id ? Number(lokasi_asal_id) : null;
    const tujuanId = Number(lokasi_tujuan_id);
    const petId = Number(petugas_id);
    const qty = Number(jumlah);

    const prod = findProduk(prodId);
    if (!prod) throw new Error('Produk tidak ditemukan.');
    if (!findLokasi(tujuanId)) throw new Error('Lokasi tujuan tidak valid.');
    if (asalId !== null && asalId === tujuanId) {
      throw new Error('Lokasi asal dan tujuan tidak boleh sama.');
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new Error('Jumlah mutasi harus lebih dari 0.');
    }
    if (!findPengguna(petId)) throw new Error('Petugas gudang tidak valid.');

    if (asalId !== null) {
      const asalRow = db.stok_produk.find(
        (s) => s.produk_id === prodId && s.lokasi_id === asalId
      );
      if (!asalRow || asalRow.jumlah_stok < qty) {
        const asalNama = findLokasi(asalId)?.nama_lokasi || 'lokasi asal';
        throw new Error(`Stok di ${asalNama} tidak mencukupi (tersedia: ${asalRow ? asalRow.jumlah_stok : 0}).`);
      }
      asalRow.jumlah_stok -= qty;
    }

    const tujuanRow = db.stok_produk.find(
      (s) => s.produk_id === prodId && s.lokasi_id === tujuanId
    );
    if (tujuanRow) {
      tujuanRow.jumlah_stok += qty;
    } else {
      db.stok_produk.push({ produk_id: prodId, lokasi_id: tujuanId, jumlah_stok: qty });
    }

    if (getTotalStokProduk(prodId) > 0) {
      prod.status_produk = 'TERSEDIA';
    }

    const mutasi = {
      mutasi_id: nextId(db.mutasi_stok, 'mutasi_id'),
      produk_id: prodId,
      lokasi_asal_id: asalId,
      lokasi_tujuan_id: tujuanId,
      petugas_id: petId,
      jumlah: qty,
      tanggal_mutasi: nowSqlDateTime()
    };
    db.mutasi_stok.push(mutasi);
    saveDb();
    return mutasi;
  }

  function addProduk({ kode_qr, nama_produk, ukuran, kondisi, harga_jual, kategori_id, konsinyasi_id, lokasi_id, jumlah_stok, petugas_id }) {
    const qr = String(kode_qr || '').trim().toUpperCase();
    const nama = String(nama_produk || '').trim();
    const harga = Number(harga_jual);
    const stok = Number(jumlah_stok);

    if (!qr || !nama) throw new Error('Kode QR dan nama produk wajib diisi.');
    if (db.produk.some((p) => p.kode_qr.toUpperCase() === qr)) {
      throw new Error(`Kode QR "${qr}" sudah terdaftar (constraint UNIQUE).`);
    }
    if (Number.isNaN(harga) || harga < 0) {
      throw new Error('Harga jual harus >= 0.');
    }
    if (!Number.isInteger(stok) || stok <= 0) {
      throw new Error('Stok awal minimal 1.');
    }

    const produk_id = nextId(db.produk, 'produk_id');
    const newProd = {
      produk_id,
      kode_qr: qr,
      nama_produk: nama,
      ukuran: String(ukuran || 'All Size').trim(),
      kondisi: String(kondisi || 'Grade A (95%)').trim(),
      harga_jual: harga,
      status_produk: 'TERSEDIA',
      kategori_id: Number(kategori_id),
      konsinyasi_id: konsinyasi_id ? Number(konsinyasi_id) : null
    };
    db.produk.push(newProd);

    const locId = Number(lokasi_id);
    db.stok_produk.push({ produk_id, lokasi_id: locId, jumlah_stok: stok });
    db.mutasi_stok.push({
      mutasi_id: nextId(db.mutasi_stok, 'mutasi_id'),
      produk_id,
      lokasi_asal_id: null,
      lokasi_tujuan_id: locId,
      petugas_id: Number(petugas_id) || 3,
      jumlah: stok,
      tanggal_mutasi: nowSqlDateTime()
    });

    saveDb();
    return newProd;
  }

  function applyDeadStockDiscount(produk_id, percent = 15) {
    const prod = findProduk(produk_id);
    if (!prod) throw new Error('Produk tidak ditemukan.');
    const factor = 1 - percent / 100;
    prod.harga_jual = Math.max(1000, Math.round((Number(prod.harga_jual) * factor) / 1000) * 1000);
    saveDb();
    return prod;
  }

  function addKonsinyasi({ mitra_id, tanggal_titip, persen_komisi_toko }) {
    const komisi = Number(persen_komisi_toko);
    if (Number.isNaN(komisi) || komisi < 0 || komisi > 100) {
      throw new Error('Persen komisi toko harus antara 0 sampai 100.');
    }
    const row = {
      konsinyasi_id: nextId(db.konsinyasi, 'konsinyasi_id'),
      mitra_id: Number(mitra_id),
      tanggal_titip: tanggal_titip || todaySqlDate(),
      persen_komisi_toko: komisi,
      status_konsinyasi: 'AKTIF'
    };
    db.konsinyasi.push(row);
    saveDb();
    return row;
  }

  function cairkanBagiHasil(bagi_hasil_id) {
    const bh = db.bagi_hasil.find((b) => b.bagi_hasil_id === Number(bagi_hasil_id));
    if (!bh) throw new Error('Data bagi hasil tidak ditemukan.');
    bh.status_pencairan = 'SUDAH_CAIR';
    saveDb();
    return bh;
  }

  function cairkanSemuaMitra(mitra_id) {
    let count = 0;
    for (const bh of db.bagi_hasil) {
      if (bh.status_pencairan !== 'BELUM_CAIR') continue;
      const ks = findKonsinyasi(bh.konsinyasi_id);
      if (ks && ks.mitra_id === Number(mitra_id)) {
        bh.status_pencairan = 'SUDAH_CAIR';
        count += 1;
      }
    }
    saveDb();
    return count;
  }

  function extractQrCode(rawInput) {
    const raw = String(rawInput || '').trim();
    if (!raw) return '';
    // Coba parse bila input berupa URL (?qr=QR-TH-001 atau #qr=QR-TH-001)
    try {
      if (raw.includes('qr=')) {
        const match = raw.match(/[?&#]qr=([^&#]+)/i);
        if (match && match[1]) {
          return decodeURIComponent(match[1]).trim().toUpperCase();
        }
      }
    } catch (_err) {
      // Abaikan dan fallback ke string mentah
    }
    return raw.toUpperCase();
  }

  function findProdukByQr(rawInput) {
    const code = extractQrCode(rawInput);
    if (!code) return null;
    return db.produk.find((p) => String(p.kode_qr).trim().toUpperCase() === code) || null;
  }

  global.ThriftHubStore = {
    getDb,
    resetDb,
    findPeran,
    findPengguna,
    findKategori,
    findLokasi,
    findKonsinyasi,
    findProduk,
    extractQrCode,
    findProdukByQr,
    getTotalStokProduk,
    getStokDiLokasi,
    getStokListProduk,
    runQuery1,
    runQuery2,
    runQuery3,
    runQuery4,
    runQuery5,
    runQuery6,
    createTransaksi,
    markTransaksiLunas,
    createMutasiStok,
    addProduk,
    applyDeadStockDiscount,
    addKonsinyasi,
    cairkanBagiHasil,
    cairkanSemuaMitra
  };
})(window);
