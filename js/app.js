/**
 * Router Utama & Chrome Navigasi ThriftHub (Kelompok Wisanggeni)
 */
(function (global) {
  'use strict';

  const Store = global.ThriftHubStore;
  const UI = global.ThriftHubUI;
  const Features = global.ThriftHubFeatures;

  function getNavItemsForRole(role) {
    const all = [
      { id: 'dashboard', label: 'Dashboard & Analitik', section: 'Ringkasan', roles: ['ADMIN', 'KASIR', 'GUDANG', 'MITRA_KONSINYASI', 'PEMBELI'] },
      { id: 'storefront', label: 'Etalase & Kurasi Premium', section: 'Omnichannel', roles: ['ADMIN', 'PEMBELI', 'KASIR'] },
      { id: 'qrStudio', label: 'Label QR & Scanner', section: 'Omnichannel', roles: ['ADMIN', 'KASIR', 'GUDANG', 'MITRA_KONSINYASI', 'PEMBELI'] },
      { id: 'pos', label: 'Kasir (POS) & Transaksi', section: 'Omnichannel', roles: ['ADMIN', 'KASIR', 'PEMBELI'] },
      { id: 'inventory', label: 'Katalog & Multi-Gudang', section: 'Operasional Gudang', roles: ['ADMIN', 'GUDANG', 'KASIR'] },
      { id: 'mutations', label: 'Mutasi Stok Gudang', section: 'Operasional Gudang', roles: ['ADMIN', 'GUDANG'] },
      { id: 'consignment', label: 'Konsinyasi & Bagi Hasil', section: 'Keuangan & Mitra', roles: ['ADMIN', 'MITRA_KONSINYASI'] },
      { id: 'master', label: 'Pengguna, Lokasi & Skema', section: 'Sistem', roles: ['ADMIN'] }
    ];
    return all.filter((item) => item.roles.includes(role));
  }

  const VIEW_META = {
    dashboard: {
      title: 'Dashboard Operasional ThriftHub',
      subtitle: 'Ringkasan inventaris multi-gudang, penjualan omnichannel, dan bagi hasil konsinyasi'
    },
    storefront: {
      title: 'Etalase Pembeli & Kurasi Premium',
      subtitle: 'Katalog online produk thrift dengan penanda kurasi premium (Query 4) & checkout keranjang'
    },
    qrStudio: {
      title: 'Label QR Produk & QR Scanner',
      subtitle: 'Generate hang-tag QR untuk setiap produk dan scan untuk langsung membuka halaman produk tersebut'
    },
    productDetail: {
      title: 'Detail Produk Hasil Scan QR',
      subtitle: 'Informasi kurasi, stok multi-gudang, label QR, dan aksi transaksi langsung'
    },
    pos: {
      title: 'Kasir (POS) & Riwayat Transaksi',
      subtitle: 'Penjualan walk-in / member di cabang toko serta rekap transaksi POS & ONLINE (Query 5)'
    },
    inventory: {
      title: 'Katalog Produk & Stok Multi-Gudang',
      subtitle: 'Distribusi stok tiap lokasi (Query 1) dan evaluasi produk dead-stock (Query 2)'
    },
    mutations: {
      title: 'Mutasi Stok Antar Gudang & Toko',
      subtitle: 'Catat penerimaan barang masuk/mitra dan perpindahan stok beserta audit log (Query 6)'
    },
    consignment: {
      title: 'Konsinyasi & Pencairan Bagi Hasil Mitra',
      subtitle: 'Kelola kontrak titip jual serta pantau hak mitra belum dicairkan (Query 3)'
    },
    master: {
      title: 'Master Data & Skema Database',
      subtitle: 'Daftar pengguna (RBAC), cabang lokasi gudang/toko, kategori, dan struktur 11 tabel SQL'
    }
  };

  function renderUserSelector() {
    const { state, esc, getActiveUser, getActiveRoleName } = UI;
    const db = Store.getDb();
    const select = document.getElementById('activeUserSelect');
    select.innerHTML = db.pengguna
      .map((u) => {
        const peran = Store.findPeran(u.peran_id);
        return `<option value="${u.pengguna_id}" ${u.pengguna_id === state.activeUserId ? 'selected' : ''}>
          ${esc(u.nama)} (${esc(peran ? peran.nama_peran : '')})
        </option>`;
      })
      .join('');

    const role = getActiveRoleName();
    const activeUser = getActiveUser();
    document.getElementById('activeRoleBadge').innerHTML = `
      <span class="badge badge-slate">${esc(role)}</span>
      <span style="opacity:.8">${esc(activeUser.email)}</span>
    `;
  }

  function renderNav() {
    const { state, esc, getActiveRoleName, closeMobileSidebar } = UI;
    const role = getActiveRoleName();
    const items = getNavItemsForRole(role);
    if (state.activeView !== 'productDetail' && !items.some((i) => i.id === state.activeView)) {
      state.activeView = items[0] ? items[0].id : 'dashboard';
    }

    const q2Count = Store.runQuery2().length;
    const q3Count = Store.runQuery3(100000).length;
    const pendingTrx = Store.getDb().transaksi.filter((t) => t.status_pembayaran === 'PENDING').length;

    const pillFor = (id) => {
      if (id === 'inventory' && q2Count > 0) return `${q2Count} dead`;
      if (id === 'consignment' && q3Count > 0) return `${q3Count} cair`;
      if (id === 'pos' && pendingTrx > 0) return `${pendingTrx} pending`;
      return '';
    };

    let lastSection = '';
    const html = items
      .map((item) => {
        let secHtml = '';
        if (item.section !== lastSection) {
          lastSection = item.section;
          secHtml = `<div class="nav-section-label">${esc(item.section)}</div>`;
        }
        const pill = pillFor(item.id);
        return `
          ${secHtml}
          <button class="nav-btn ${state.activeView === item.id ? 'active' : ''}" data-view="${item.id}">
            <span>${esc(item.label)}</span>
            ${pill ? `<span class="nav-pill">${esc(pill)}</span>` : ''}
          </button>
        `;
      })
      .join('');

    const navList = document.getElementById('navList');
    navList.innerHTML = html;
    navList.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeView = btn.dataset.view;
        closeMobileSidebar();
        renderAll();
      });
    });
  }

  function updateHeaderAndBadges() {
    const { state } = UI;
    const meta = VIEW_META[state.activeView] || VIEW_META.dashboard;
    document.getElementById('pageTitle').textContent = meta.title;
    document.getElementById('pageSubtitle').textContent = meta.subtitle;

    const totalCartQty = state.onlineCart.reduce((s, c) => s + c.jumlah, 0);
    document.getElementById('cartCountBadge').textContent = String(totalCartQty);
  }

  function renderMainContent() {
    const { state } = UI;
    if (state.activeView !== 'qrStudio' && typeof Features.stopScannerCamera === 'function') {
      Features.stopScannerCamera();
    }
    const container = document.getElementById('mainContent');
    const viewRenderer = Features[state.activeView] || Features.dashboard;
    if (typeof viewRenderer === 'function') {
      viewRenderer(container);
    }
  }

  function renderAll() {
    renderUserSelector();
    renderNav();
    updateHeaderAndBadges();
    renderMainContent();
  }

  function checkInitialQrRoute() {
    const { state } = UI;
    const params = new URLSearchParams(window.location.search);
    const qrQuery = params.get('qr');
    const hashMatch = window.location.hash.match(/qr=([^&]+)/i);
    const rawQr = qrQuery || (hashMatch ? decodeURIComponent(hashMatch[1]) : '');
    if (rawQr) {
      const prod = Store.findProdukByQr(rawQr);
      if (prod) {
        state.selectedProductId = prod.produk_id;
        state.lastScannedQr = prod.kode_qr;
        state.activeView = 'productDetail';
      }
    }
  }

  function init() {
    const { state, getActiveUser, getActiveRoleName, showToast, openCartDrawer, closeCartDrawer, closeModal, closeMobileSidebar } = UI;

    UI.renderAll = renderAll;
    UI.updateHeaderAndBadges = updateHeaderAndBadges;

    document.getElementById('activeUserSelect').addEventListener('change', (e) => {
      state.activeUserId = Number(e.target.value);
      const user = getActiveUser();
      const role = getActiveRoleName();
      showToast(`Beralih akun ke ${user.nama} (${role})`, 'info');
      renderAll();
    });

    document.getElementById('resetDataBtn').addEventListener('click', () => {
      Store.resetDb();
      state.posCart = [];
      state.onlineCart = [];
      showToast('Database dikembalikan ke data awal 02_data.sql.', 'info');
      renderAll();
    });

    document.getElementById('openQrScanBtn').addEventListener('click', () => {
      state.activeView = 'qrStudio';
      renderAll();
    });
    document.getElementById('openSqlModalBtn').addEventListener('click', () => {
      if (typeof Features.openSqlExplorerModal === 'function') {
        Features.openSqlExplorerModal();
      }
    });
    document.getElementById('openCartBtn').addEventListener('click', openCartDrawer);
    document.getElementById('closeCartBtn').addEventListener('click', closeCartDrawer);
    document.getElementById('cartBackdrop').addEventListener('click', closeCartDrawer);

    document.getElementById('closeModalBtn').addEventListener('click', closeModal);
    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') closeModal();
    });

    document.getElementById('openSidebarBtn').addEventListener('click', () => {
      const sidebar = document.getElementById('sidebar');
      if (window.innerWidth <= 860) {
        sidebar.classList.toggle('open');
      } else {
        sidebar.classList.toggle('collapsed');
      }
    });
    document.getElementById('closeSidebarBtn').addEventListener('click', () => {
      const sidebar = document.getElementById('sidebar');
      sidebar.classList.remove('open');
      if (window.innerWidth > 860) {
        sidebar.classList.add('collapsed');
      }
    });

    window.addEventListener('hashchange', () => {
      const m = window.location.hash.match(/qr=([^&]+)/i);
      if (m && m[1] && typeof Features.navigateToProductByQr === 'function') {
        Features.navigateToProductByQr(decodeURIComponent(m[1]), true);
      }
    });

    checkInitialQrRoute();
    renderAll();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
