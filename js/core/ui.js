/**
 * Shared UI state, helpers, dan registry fitur ThriftHub.
 */
(function (global) {
  'use strict';

  const Store = global.ThriftHubStore;

  const state = {
    activeView: 'dashboard',
    activeUserId: 1, // Default: Raka Pratama (ADMIN)
    inventoryTab: 'stock', // 'stock' | 'products' | 'deadstock'
    selectedProductId: 1,
    lastScannedQr: null,
    qrSearch: '',
    qrStatusFilter: 'ALL',
    qrPayloadMode: 'auto', // 'auto' | 'code' | 'url'
    storeFilter: {
      search: '',
      kategoriId: 'ALL',
      lokasiId: 'ALL',
      onlyAvailable: true
    },
    trxFilter: {
      kanal: 'ALL',
      status: 'ALL'
    },
    bagiHasilFilter: 'ALL',
    posLokasiId: 3, // Default: Store Gejayan
    posPembeliId: '',
    posCart: [], // [{ produk_id, jumlah }]
    onlineCart: [], // [{ produk_id, lokasi_id, jumlah }]
    onlinePembeliId: 6, // Citra Lestari
    onlineStatusBayar: 'LUNAS',
    activeSqlQueryId: 'q1'
  };

  function esc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function formatRp(num) {
    return 'Rp' + Number(num || 0).toLocaleString('id-ID');
  }

  function getActiveUser() {
    return Store.findPengguna(state.activeUserId) || Store.getDb().pengguna[0];
  }

  function getActiveRoleName() {
    const user = getActiveUser();
    const peran = user ? Store.findPeran(user.peran_id) : null;
    return peran ? peran.nama_peran : 'ADMIN';
  }

  function showToast(message, type = 'success') {
    const stack = document.getElementById('toastStack');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    stack.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  function openModal(title, html) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = html;
    document.getElementById('modalBackdrop').classList.add('open');
  }

  function closeModal() {
    document.getElementById('modalBackdrop').classList.remove('open');
  }

  function openCartDrawer() {
    if (typeof global.ThriftHubFeatures.renderCartDrawer === 'function') {
      global.ThriftHubFeatures.renderCartDrawer();
    }
    document.getElementById('cartBackdrop').classList.add('open');
    document.getElementById('cartDrawer').classList.add('open');
  }

  function closeCartDrawer() {
    document.getElementById('cartBackdrop').classList.remove('open');
    document.getElementById('cartDrawer').classList.remove('open');
  }

  function closeMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    sidebar.classList.remove('open');
  }

  const features = {};

  const UI = {
    state,
    esc,
    formatRp,
    getActiveUser,
    getActiveRoleName,
    showToast,
    openModal,
    closeModal,
    openCartDrawer,
    closeCartDrawer,
    closeMobileSidebar,
    renderAll: function () {},
    updateHeaderAndBadges: function () {}
  };

  global.ThriftHubUI = UI;
  global.ThriftHubFeatures = features;
})(window);
