/**
 * Fitur Etalase Pembeli, Kurasi Premium & Keranjang Checkout Online (F08)
 */
(function (global) {
  'use strict';

  const Store = global.ThriftHubStore;
  const UI = global.ThriftHubUI;
  const Features = global.ThriftHubFeatures;

  function addToOnlineCart(produkId, lokasiId) {
    const { state, showToast } = UI;
    const prod = Store.findProduk(produkId);
    const stokMax = Store.getStokDiLokasi(produkId, lokasiId);
    const existing = state.onlineCart.find((c) => c.produk_id === produkId && c.lokasi_id === lokasiId);
    const currentQty = existing ? existing.jumlah : 0;

    if (currentQty + 1 > stokMax) {
      showToast(`Stok "${prod.nama_produk}" di lokasi tersebut hanya ${stokMax}.`, 'error');
      return;
    }

    if (existing) {
      existing.jumlah += 1;
    } else {
      state.onlineCart.push({ produk_id: produkId, lokasi_id: lokasiId, jumlah: 1 });
    }
    UI.updateHeaderAndBadges();
    renderCartDrawer();
    showToast(`"${prod.nama_produk}" ditambahkan ke keranjang online.`);
  }

  function renderCartDrawer() {
    const { state, esc, formatRp, getActiveUser, getActiveRoleName, showToast, closeCartDrawer } = UI;
    const body = document.getElementById('cartDrawerBody');
    const db = Store.getDb();
    const buyers = db.pengguna.filter((u) => {
      const r = Store.findPeran(u.peran_id);
      return r && r.nama_peran === 'PEMBELI';
    });

    const activeUser = getActiveUser();
    if (getActiveRoleName() === 'PEMBELI') {
      state.onlinePembeliId = activeUser.pengguna_id;
    }

    if (state.onlineCart.length === 0) {
      body.innerHTML = `
        <div class="empty-state">
          <p><strong>Keranjang online masih kosong.</strong></p>
          <p class="muted-text" style="margin-top:6px">Tambahkan item dari halaman Etalase Pembeli untuk melakukan simulasi transaksi <code>ONLINE</code>.</p>
        </div>
      `;
      return;
    }

    // Catatan skema: transaksi memiliki 1 lokasi_id per header transaksi.
    const uniqueLocs = [...new Set(state.onlineCart.map((c) => c.lokasi_id))];
    const multiLocWarning = uniqueLocs.length > 1
      ? `<div class="banner banner-amber" style="padding:10px 12px;font-size:12px">
           Karena tabel <code>transaksi</code> memiliki 1 kolom <code>lokasi_id</code>, item di keranjang sebaiknya berasal dari lokasi yang sama, atau checkout akan dipisah per lokasi.
         </div>`
      : '';

    const total = state.onlineCart.reduce((sum, item) => {
      const p = Store.findProduk(item.produk_id);
      return sum + (p ? Number(p.harga_jual) * item.jumlah : 0);
    }, 0);

    body.innerHTML = `
      ${multiLocWarning}
      <div style="display:flex;flex-direction:column;gap:10px">
        ${state.onlineCart.map((item, idx) => {
          const p = Store.findProduk(item.produk_id);
          const l = Store.findLokasi(item.lokasi_id);
          const stokMax = Store.getStokDiLokasi(item.produk_id, item.lokasi_id);
          return `
            <div class="cart-item">
              <div class="cart-item-head">
                <div>
                  <span class="qr-chip">${esc(p.kode_qr)}</span>
                  <div style="font-weight:600;margin-top:4px">${esc(p.nama_produk)}</div>
                  <div class="muted-text">Lokasi: ${esc(l ? l.nama_lokasi : '-')} (maks ${stokMax})</div>
                </div>
                <button class="btn btn-ghost btn-sm" data-cart-remove="${idx}">Hapus</button>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div class="qty-control">
                  <button class="qty-btn" data-cart-dec="${idx}">-</button>
                  <span>${item.jumlah}</span>
                  <button class="qty-btn" data-cart-inc="${idx}">+</button>
                </div>
                <strong>${formatRp(Number(p.harga_jual) * item.jumlah)}</strong>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="card" style="padding:14px;display:flex;flex-direction:column;gap:10px">
        <div class="field">
          <label for="onlineBuyerSelect">Akun Pembeli (<code>pembeli_id</code>)</label>
          <select id="onlineBuyerSelect" class="select-input">
            ${buyers.map((b) => `<option value="${b.pengguna_id}" ${Number(state.onlinePembeliId) === b.pengguna_id ? 'selected' : ''}>${esc(b.nama)} (${esc(b.email)})</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="onlinePayStatus">Status Pembayaran Awal</label>
          <select id="onlinePayStatus" class="select-input">
            <option value="LUNAS" ${state.onlineStatusBayar === 'LUNAS' ? 'selected' : ''}>LUNAS (Langsung Terbayar)</option>
            <option value="PENDING" ${state.onlineStatusBayar === 'PENDING' ? 'selected' : ''}>PENDING (Menunggu Pembayaran)</option>
          </select>
        </div>
        <div class="summary-line summary-total">
          <span>Total Checkout</span>
          <span>${formatRp(total)}</span>
        </div>
        <button class="btn btn-primary btn-full" id="checkoutOnlineBtn">Proses Checkout ONLINE</button>
      </div>
    `;

    body.querySelectorAll('[data-cart-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.onlineCart.splice(Number(btn.dataset.cartRemove), 1);
        UI.updateHeaderAndBadges();
        renderCartDrawer();
      });
    });

    body.querySelectorAll('[data-cart-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.cartDec);
        if (state.onlineCart[idx].jumlah > 1) {
          state.onlineCart[idx].jumlah -= 1;
        } else {
          state.onlineCart.splice(idx, 1);
        }
        UI.updateHeaderAndBadges();
        renderCartDrawer();
      });
    });

    body.querySelectorAll('[data-cart-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.cartInc);
        const item = state.onlineCart[idx];
        const max = Store.getStokDiLokasi(item.produk_id, item.lokasi_id);
        if (item.jumlah + 1 > max) {
          showToast(`Maksimal stok di lokasi ini adalah ${max}.`, 'error');
          return;
        }
        item.jumlah += 1;
        UI.updateHeaderAndBadges();
        renderCartDrawer();
      });
    });

    document.getElementById('onlineBuyerSelect').addEventListener('change', (e) => {
      state.onlinePembeliId = Number(e.target.value);
    });
    document.getElementById('onlinePayStatus').addEventListener('change', (e) => {
      state.onlineStatusBayar = e.target.value;
    });

    document.getElementById('checkoutOnlineBtn').addEventListener('click', () => {
      try {
        const groups = new Map();
        for (const item of state.onlineCart) {
          if (!groups.has(item.lokasi_id)) groups.set(item.lokasi_id, []);
          groups.get(item.lokasi_id).push({ produk_id: item.produk_id, jumlah: item.jumlah });
        }
        const createdCodes = [];
        for (const [locId, items] of groups.entries()) {
          const trx = Store.createTransaksi({
            kanal: 'ONLINE',
            lokasi_id: locId,
            pembeli_id: state.onlinePembeliId,
            kasir_id: null,
            status_pembayaran: state.onlineStatusBayar,
            items
          });
          createdCodes.push(trx.kode_transaksi);
        }
        state.onlineCart = [];
        closeCartDrawer();
        showToast(`Checkout ONLINE berhasil: ${createdCodes.join(', ')}`);
        UI.renderAll();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  function renderStorefront(container) {
    const { state, esc, formatRp } = UI;
    const db = Store.getDb();
    const q4 = Store.runQuery4();
    const premiumIds = new Set(q4.rows.map((r) => r.produk_id));

    const { search, kategoriId, lokasiId, onlyAvailable } = state.storeFilter;
    const term = search.trim().toLowerCase();

    const filtered = db.produk.filter((p) => {
      if (onlyAvailable && p.status_produk !== 'TERSEDIA') return false;
      if (kategoriId !== 'ALL' && p.kategori_id !== Number(kategoriId)) return false;
      if (term && !p.nama_produk.toLowerCase().includes(term) && !p.kode_qr.toLowerCase().includes(term)) {
        return false;
      }
      if (lokasiId !== 'ALL') {
        const stokDiLok = Store.getStokDiLokasi(p.produk_id, Number(lokasiId));
        if (stokDiLok <= 0) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="banner banner-amber">
        <div>
          <strong>Kurasi Premium Beranda Pembeli (Query 4)</strong>
          <div class="muted-text">
            Rata-rata harga produk tersedia saat ini <strong>${formatRp(Math.round(q4.avgHarga))}</strong>.
            Produk dengan badge <strong>Kurasi Premium</strong> memiliki harga jual di atas rata-rata tersebut (${q4.rows.length} item).
          </div>
        </div>
        <button class="btn btn-outline btn-sm" id="viewQ4Btn">Lihat SQL Query 4</button>
      </div>

      <div class="filter-bar">
        <div class="field grow-2">
          <label for="sfSearch">Cari Produk / Kode QR</label>
          <input id="sfSearch" class="text-input" type="text" placeholder="Contoh: QR-TH-004 atau Carhartt..." value="${esc(search)}" />
        </div>
        <div class="field">
          <label for="sfKategori">Kategori</label>
          <select id="sfKategori" class="select-input">
            <option value="ALL">Semua Kategori</option>
            ${db.kategori_produk.map((k) => `<option value="${k.kategori_id}" ${Number(kategoriId) === k.kategori_id ? 'selected' : ''}>${esc(k.nama_kategori)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="sfLokasi">Lokasi Stok</label>
          <select id="sfLokasi" class="select-input">
            <option value="ALL">Semua Cabang &amp; Gudang</option>
            ${db.lokasi_gudang.map((l) => `<option value="${l.lokasi_id}" ${Number(lokasiId) === l.lokasi_id ? 'selected' : ''}>${esc(l.nama_lokasi)} (${esc(l.tipe_lokasi)})</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="sfStatus">Status Produk</label>
          <select id="sfStatus" class="select-input">
            <option value="1" ${onlyAvailable ? 'selected' : ''}>Hanya TERSEDIA</option>
            <option value="0" ${!onlyAvailable ? 'selected' : ''}>Semua Status</option>
          </select>
        </div>
      </div>

      <div class="grid-products">
        ${filtered.length ? filtered.map((p) => {
          const kat = Store.findKategori(p.kategori_id);
          const isPremium = premiumIds.has(p.produk_id);
          const stokList = Store.getStokListProduk(p.produk_id).filter((s) => s.jumlah_stok > 0);
          const ks = p.konsinyasi_id ? Store.findKonsinyasi(p.konsinyasi_id) : null;
          const mitra = ks ? Store.findPengguna(ks.mitra_id) : null;
          const canBuy = p.status_produk === 'TERSEDIA' && stokList.length > 0;

          return `
            <article class="product-card ${isPremium ? 'premium' : ''}">
              <div class="product-top">
                <button class="qr-mini-btn" data-open-qr-modal="${p.produk_id}" title="Tampilkan Label QR">
                  QR: ${esc(p.kode_qr)}
                </button>
                <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end">
                  ${isPremium ? '<span class="badge badge-amber">Kurasi Premium</span>' : ''}
                  <span class="badge ${p.status_produk === 'TERSEDIA' ? 'badge-green' : 'badge-neutral'}">${esc(p.status_produk)}</span>
                </div>
              </div>

              <div>
                <h3 class="product-title product-title-link" data-open-detail="${p.produk_id}">${esc(p.nama_produk)}</h3>
                <div class="muted-text" style="margin-top:2px">${esc(kat ? kat.nama_kategori : '-')}</div>
              </div>

              <div class="product-meta">
                <span>Ukuran: <strong>${esc(p.ukuran)}</strong></span>
                <span>${esc(p.kondisi)}</span>
                <span>${mitra ? `Titipan: ${esc(mitra.nama)}` : 'Stok Milik Toko'}</span>
              </div>

              <div class="stock-pills">
                ${stokList.length
                  ? stokList.map((s) => `<span class="stock-pill">${esc(s.lokasi ? s.lokasi.nama_lokasi : '')}: ${s.jumlah_stok}</span>`).join('')
                  : '<span class="stock-pill empty">Stok habis di semua lokasi</span>'}
              </div>

              <div class="product-price-row">
                <span class="price">${formatRp(p.harga_jual)}</span>
                ${canBuy ? `
                  <div style="display:flex;gap:6px;align-items:center">
                    ${stokList.length > 1 ? `
                      <select class="select-input" style="padding:5px 8px;font-size:12px;max-width:140px" data-loc-for="${p.produk_id}">
                        ${stokList.map((s) => `<option value="${s.lokasi_id}">${esc(s.lokasi.nama_lokasi)} (${s.jumlah_stok})</option>`).join('')}
                      </select>
                    ` : ''}
                    <button class="btn btn-primary btn-sm" data-add-online="${p.produk_id}" data-default-loc="${stokList[0].lokasi_id}">
                      + Keranjang
                    </button>
                  </div>
                ` : '<button class="btn btn-outline btn-sm" disabled>Sudah Terjual</button>'}
              </div>
            </article>
          `;
        }).join('') : '<div class="card empty-state" style="grid-column:1/-1">Tidak ada produk yang sesuai filter.</div>'}
      </div>
    `;

    document.getElementById('viewQ4Btn').addEventListener('click', () => Features.openSqlExplorerModal('q4'));
    document.getElementById('sfSearch').addEventListener('input', (e) => {
      state.storeFilter.search = e.target.value;
      renderStorefront(container);
      const inp = document.getElementById('sfSearch');
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    });
    document.getElementById('sfKategori').addEventListener('change', (e) => {
      state.storeFilter.kategoriId = e.target.value;
      renderStorefront(container);
    });
    document.getElementById('sfLokasi').addEventListener('change', (e) => {
      state.storeFilter.lokasiId = e.target.value;
      renderStorefront(container);
    });
    document.getElementById('sfStatus').addEventListener('change', (e) => {
      state.storeFilter.onlyAvailable = e.target.value === '1';
      renderStorefront(container);
    });

    container.querySelectorAll('[data-add-online]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const produkId = Number(btn.dataset.addOnline);
        const sel = container.querySelector(`[data-loc-for="${produkId}"]`);
        const lokasiId = sel ? Number(sel.value) : Number(btn.dataset.defaultLoc);
        addToOnlineCart(produkId, lokasiId);
      });
    });

    container.querySelectorAll('[data-open-qr-modal]').forEach((btn) => {
      btn.addEventListener('click', () => Features.openProductQrModal(Number(btn.dataset.openQrModal)));
    });
    container.querySelectorAll('[data-open-detail]').forEach((el) => {
      el.addEventListener('click', () => Features.openProductDetail(Number(el.dataset.openDetail), false));
    });
  }

  Features.storefront = renderStorefront;
  Features.addToOnlineCart = addToOnlineCart;
  Features.renderCartDrawer = renderCartDrawer;
})(window);
