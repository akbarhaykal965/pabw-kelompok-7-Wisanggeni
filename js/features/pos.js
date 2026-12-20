/**
 * Fitur Kasir (POS), Struk & Riwayat Transaksi Omnichannel (F07)
 */
(function (global) {
  'use strict';

  const Store = global.ThriftHubStore;
  const UI = global.ThriftHubUI;
  const Features = global.ThriftHubFeatures;

  function addPosItem(produkId, maxStok) {
    const { state, showToast } = UI;
    const existing = state.posCart.find((c) => c.produk_id === produkId);
    const cur = existing ? existing.jumlah : 0;
    if (cur + 1 > maxStok) {
      showToast(`Stok di toko hanya ${maxStok}.`, 'error');
      return;
    }
    if (existing) existing.jumlah += 1;
    else state.posCart.push({ produk_id: produkId, jumlah: 1 });
  }

  function openTransactionDetailModal(transaksiId) {
    const { esc, formatRp, openModal } = UI;
    const db = Store.getDb();
    const trx = db.transaksi.find((t) => t.transaksi_id === transaksiId);
    if (!trx) return;
    const pembeli = Store.findPengguna(trx.pembeli_id);
    const kasir = Store.findPengguna(trx.kasir_id);
    const lokasi = Store.findLokasi(trx.lokasi_id);
    const details = db.detail_transaksi.filter((d) => d.transaksi_id === transaksiId);
    const bagiHasilList = db.bagi_hasil.filter((b) => b.transaksi_id === transaksiId);

    openModal(`Detail Struk ${trx.kode_transaksi}`, `
      <div class="grid-2" style="gap:12px">
        <div class="card" style="padding:14px">
          <div class="summary-line"><span class="muted-text">Kode Transaksi</span><code>${esc(trx.kode_transaksi)}</code></div>
          <div class="summary-line"><span class="muted-text">Tanggal</span><span class="mono">${esc(trx.tanggal_transaksi)}</span></div>
          <div class="summary-line"><span class="muted-text">Kanal</span><span class="badge ${trx.kanal === 'POS' ? 'badge-slate' : 'badge-rust'}">${esc(trx.kanal)}</span></div>
        </div>
        <div class="card" style="padding:14px">
          <div class="summary-line"><span class="muted-text">Pembeli</span><strong>${pembeli ? esc(pembeli.nama) : 'Walk-In Customer (NULL)'}</strong></div>
          <div class="summary-line"><span class="muted-text">Kasir</span><span>${kasir ? esc(kasir.nama) : '- (ONLINE)'}</span></div>
          <div class="summary-line"><span class="muted-text">Lokasi</span><span>${esc(lokasi ? lokasi.nama_lokasi : '-')}</span></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Item Dibeli (<code>detail_transaksi</code>)</h3></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kode QR</th>
                <th>Produk</th>
                <th class="text-right">Qty</th>
                <th class="text-right">Harga Satuan</th>
                <th class="text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${details.map((d) => {
                const p = Store.findProduk(d.produk_id);
                return `
                  <tr>
                    <td><span class="qr-chip">${esc(p ? p.kode_qr : '-')}</span></td>
                    <td>${esc(p ? p.nama_produk : '-')}</td>
                    <td class="text-right">${d.jumlah}</td>
                    <td class="text-right">${formatRp(d.harga_satuan)}</td>
                    <td class="text-right"><strong>${formatRp(d.subtotal)}</strong></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      ${bagiHasilList.length ? `
        <div class="card">
          <div class="card-header"><h3 class="card-title">Otomasi Bagi Hasil Konsinyasi (<code>bagi_hasil</code>)</h3></div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Produk</th>
                  <th class="text-right">Nominal Jual</th>
                  <th class="text-right">Bagian Toko</th>
                  <th class="text-right">Bagian Mitra</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${bagiHasilList.map((b) => {
                  const p = Store.findProduk(b.produk_id);
                  return `
                    <tr>
                      <td>${esc(p ? p.nama_produk : '-')}</td>
                      <td class="text-right">${formatRp(b.nominal_jual)}</td>
                      <td class="text-right">${formatRp(b.bagian_toko)}</td>
                      <td class="text-right"><strong>${formatRp(b.bagian_mitra)}</strong></td>
                      <td><span class="badge ${b.status_pencairan === 'SUDAH_CAIR' ? 'badge-green' : 'badge-amber'}">${esc(b.status_pencairan)}</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}
    `);
  }

  function renderPos(container) {
    const { state, esc, formatRp, getActiveUser, getActiveRoleName, showToast } = UI;
    const db = Store.getDb();
    const role = getActiveRoleName();
    const activeUser = getActiveUser();
    const stores = db.lokasi_gudang.filter((l) => l.tipe_lokasi === 'TOKO');
    const buyers = db.pengguna.filter((u) => {
      const r = Store.findPeran(u.peran_id);
      return r && r.nama_peran === 'PEMBELI';
    });
    const kasirUsers = db.pengguna.filter((u) => {
      const r = Store.findPeran(u.peran_id);
      return r && (r.nama_peran === 'KASIR' || r.nama_peran === 'ADMIN');
    });

    const selectedKasirId = (role === 'KASIR' || role === 'ADMIN') ? activeUser.pengguna_id : (kasirUsers[0]?.pengguna_id || 2);

    const availableInStore = db.produk
      .map((p) => ({
        produk: p,
        stok: Store.getStokDiLokasi(p.produk_id, state.posLokasiId)
      }))
      .filter((x) => x.stok > 0);

    const posTotal = state.posCart.reduce((s, item) => {
      const p = Store.findProduk(item.produk_id);
      return s + (p ? Number(p.harga_jual) * item.jumlah : 0);
    }, 0);

    let trxRows = Store.runQuery5();
    if (role === 'PEMBELI') {
      trxRows = trxRows.filter((t) => t.pembeli_id === activeUser.pengguna_id);
    }
    if (state.trxFilter.kanal !== 'ALL') {
      trxRows = trxRows.filter((t) => t.kanal === state.trxFilter.kanal);
    }
    if (state.trxFilter.status !== 'ALL') {
      trxRows = trxRows.filter((t) => t.status_pembayaran === state.trxFilter.status);
    }

    const posSectionHtml = role === 'PEMBELI' ? '' : `
      <div class="grid-pos">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Input Kasir (POS) — Pilih Item Toko</h2>
              <p class="card-subtitle">Hanya menampilkan produk dengan stok &gt; 0 di cabang toko aktif</p>
            </div>
            <div style="min-width:210px">
              <select id="posLokasiSelect" class="select-input">
                ${stores.map((s) => `<option value="${s.lokasi_id}" ${s.lokasi_id === state.posLokasiId ? 'selected' : ''}>${esc(s.nama_lokasi)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:14px">
            <form id="posQrForm" style="display:flex;gap:8px">
              <input id="posQrInput" class="text-input" type="text" placeholder="Scan / ketik Kode QR (misal QR-TH-002) lalu Enter..." />
              <button class="btn btn-outline" type="submit">Scan QR</button>
            </form>

            <div class="grid-products" style="grid-template-columns:repeat(auto-fill, minmax(220px, 1fr))">
              ${availableInStore.length ? availableInStore.map(({ produk: p, stok }) => `
                <div class="product-card" style="padding:12px;gap:8px">
                  <div class="product-top">
                    <span class="qr-chip">${esc(p.kode_qr)}</span>
                    <span class="badge badge-green">Stok: ${stok}</span>
                  </div>
                  <div style="font-weight:700;font-size:14px">${esc(p.nama_produk)}</div>
                  <div class="muted-text">Size ${esc(p.ukuran)} &bull; ${esc(p.kondisi)}</div>
                  <div class="product-price-row">
                    <span class="price" style="font-size:16px">${formatRp(p.harga_jual)}</span>
                    <button class="btn btn-primary btn-sm" data-pos-add="${p.produk_id}">+ Tambah</button>
                  </div>
                </div>
              `).join('') : '<div class="empty-state" style="grid-column:1/-1">Stok produk di cabang toko ini kosong. Lakukan mutasi stok dari gudang terlebih dahulu.</div>'}
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Struk Aktif (<code>POS</code>)</h2>
              <p class="card-subtitle">Kasir: ${esc(Store.findPengguna(selectedKasirId)?.nama || '-')}</p>
            </div>
            ${state.posCart.length ? '<button class="btn btn-ghost btn-sm" id="clearPosCartBtn">Kosongkan</button>' : ''}
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:14px">
            <div class="field">
              <label for="posPembeliSelect">Pembeli (<code>pembeli_id</code>)</label>
              <select id="posPembeliSelect" class="select-input">
                <option value="" ${state.posPembeliId === '' ? 'selected' : ''}>Walk-In Customer (NULL)</option>
                ${buyers.map((b) => `<option value="${b.pengguna_id}" ${String(state.posPembeliId) === String(b.pengguna_id) ? 'selected' : ''}>${esc(b.nama)} (${esc(b.email)})</option>`).join('')}
              </select>
            </div>

            ${state.posCart.length ? `
              <div style="display:flex;flex-direction:column;gap:8px">
                ${state.posCart.map((it, idx) => {
                  const p = Store.findProduk(it.produk_id);
                  return `
                    <div class="cart-item" style="padding:10px">
                      <div class="cart-item-head">
                        <div>
                          <div style="font-weight:600">${esc(p.nama_produk)}</div>
                          <div class="muted-text">${esc(p.kode_qr)} &bull; ${formatRp(p.harga_jual)}</div>
                        </div>
                        <button class="btn btn-ghost btn-sm" data-pos-rm="${idx}">&times;</button>
                      </div>
                      <div style="display:flex;justify-content:space-between;align-items:center">
                        <div class="qty-control">
                          <button class="qty-btn" data-pos-dec="${idx}">-</button>
                          <span>${it.jumlah}</span>
                          <button class="qty-btn" data-pos-inc="${idx}">+</button>
                        </div>
                        <strong>${formatRp(Number(p.harga_jual) * it.jumlah)}</strong>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
              <div class="summary-line summary-total">
                <span>Total Bayar</span>
                <span>${formatRp(posTotal)}</span>
              </div>
              <button class="btn btn-forest btn-full" id="posPayBtn">Selesaikan Transaksi POS (LUNAS)</button>
            ` : '<div class="empty-state">Belum ada item dipilih di struk POS.</div>'}
          </div>
        </section>
      </div>
    `;

    container.innerHTML = `
      ${posSectionHtml}

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Riwayat Transaksi Omnichannel (Query 5)</h2>
            <p class="card-subtitle">Menampilkan <code>Walk-In Customer</code> saat <code>pembeli_id IS NULL</code></p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <select id="trxFilterKanal" class="select-input" style="width:auto">
              <option value="ALL" ${state.trxFilter.kanal === 'ALL' ? 'selected' : ''}>Semua Kanal</option>
              <option value="POS" ${state.trxFilter.kanal === 'POS' ? 'selected' : ''}>POS</option>
              <option value="ONLINE" ${state.trxFilter.kanal === 'ONLINE' ? 'selected' : ''}>ONLINE</option>
            </select>
            <select id="trxFilterStatus" class="select-input" style="width:auto">
              <option value="ALL" ${state.trxFilter.status === 'ALL' ? 'selected' : ''}>Semua Status</option>
              <option value="LUNAS" ${state.trxFilter.status === 'LUNAS' ? 'selected' : ''}>LUNAS</option>
              <option value="PENDING" ${state.trxFilter.status === 'PENDING' ? 'selected' : ''}>PENDING</option>
            </select>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kode Transaksi</th>
                <th>Tanggal</th>
                <th>Kanal</th>
                <th>Pembeli</th>
                <th>Kasir</th>
                <th>Lokasi Toko</th>
                <th class="text-right">Total Harga</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${trxRows.length ? trxRows.map((t) => `
                <tr>
                  <td><code>${esc(t.kode_transaksi)}</code></td>
                  <td class="mono">${esc(t.tanggal_transaksi)}</td>
                  <td><span class="badge ${t.kanal === 'POS' ? 'badge-slate' : 'badge-rust'}">${esc(t.kanal)}</span></td>
                  <td>${t.pembeli_id === null ? '<em>Walk-In Customer</em>' : esc(t.nama_pembeli)}</td>
                  <td>${esc(t.nama_kasir)}</td>
                  <td>${esc(t.nama_lokasi)}</td>
                  <td class="text-right"><strong>${formatRp(t.total_harga)}</strong></td>
                  <td><span class="badge ${t.status_pembayaran === 'LUNAS' ? 'badge-green' : 'badge-amber'}">${esc(t.status_pembayaran)}</span></td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-outline btn-sm" data-trx-detail="${t.transaksi_id}">Detail</button>
                      ${t.status_pembayaran === 'PENDING' && role !== 'PEMBELI' ? `
                        <button class="btn btn-forest btn-sm" data-trx-pay="${t.transaksi_id}">Lunasi</button>
                      ` : ''}
                    </div>
                  </td>
                </tr>
              `).join('') : '<tr><td colspan="9" class="empty-state">Tidak ada transaksi ditemukan.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
    `;

    if (role !== 'PEMBELI') {
      document.getElementById('posLokasiSelect').addEventListener('change', (e) => {
        state.posLokasiId = Number(e.target.value);
        state.posCart = [];
        renderPos(container);
      });

      document.getElementById('posPembeliSelect').addEventListener('change', (e) => {
        state.posPembeliId = e.target.value;
      });

      document.getElementById('posQrForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const code = document.getElementById('posQrInput').value.trim().toUpperCase();
        if (!code) return;
        const found = availableInStore.find((x) => x.produk.kode_qr.toUpperCase() === code);
        if (!found) {
          showToast(`Kode QR "${code}" tidak tersedia di cabang toko ini.`, 'error');
          return;
        }
        addPosItem(found.produk.produk_id, found.stok);
        renderPos(container);
      });

      container.querySelectorAll('[data-pos-add]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = Number(btn.dataset.posAdd);
          const stok = Store.getStokDiLokasi(pid, state.posLokasiId);
          addPosItem(pid, stok);
          renderPos(container);
        });
      });

      const clearBtn = document.getElementById('clearPosCartBtn');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          state.posCart = [];
          renderPos(container);
        });
      }

      container.querySelectorAll('[data-pos-rm]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.posCart.splice(Number(btn.dataset.posRm), 1);
          renderPos(container);
        });
      });
      container.querySelectorAll('[data-pos-dec]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.posDec);
          if (state.posCart[i].jumlah > 1) state.posCart[i].jumlah -= 1;
          else state.posCart.splice(i, 1);
          renderPos(container);
        });
      });
      container.querySelectorAll('[data-pos-inc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.posInc);
          const item = state.posCart[i];
          const max = Store.getStokDiLokasi(item.produk_id, state.posLokasiId);
          if (item.jumlah + 1 > max) {
            showToast(`Stok tersedia hanya ${max}.`, 'error');
            return;
          }
          item.jumlah += 1;
          renderPos(container);
        });
      });

      const payBtn = document.getElementById('posPayBtn');
      if (payBtn) {
        payBtn.addEventListener('click', () => {
          try {
            const trx = Store.createTransaksi({
              kanal: 'POS',
              lokasi_id: state.posLokasiId,
              pembeli_id: state.posPembeliId ? Number(state.posPembeliId) : null,
              kasir_id: selectedKasirId,
              status_pembayaran: 'LUNAS',
              items: state.posCart
            });
            state.posCart = [];
            showToast(`Transaksi POS ${trx.kode_transaksi} berhasil dicatat!`);
            UI.renderAll();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      }
    }

    document.getElementById('trxFilterKanal').addEventListener('change', (e) => {
      state.trxFilter.kanal = e.target.value;
      renderPos(container);
    });
    document.getElementById('trxFilterStatus').addEventListener('change', (e) => {
      state.trxFilter.status = e.target.value;
      renderPos(container);
    });

    container.querySelectorAll('[data-trx-detail]').forEach((btn) => {
      btn.addEventListener('click', () => openTransactionDetailModal(Number(btn.dataset.trxDetail)));
    });
    container.querySelectorAll('[data-trx-pay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        try {
          const trx = Store.markTransaksiLunas(Number(btn.dataset.trxPay));
          showToast(`Pembayaran ${trx.kode_transaksi} ditandai LUNAS.`);
          UI.renderAll();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  Features.pos = renderPos;
  Features.addPosItem = addPosItem;
  Features.openTransactionDetailModal = openTransactionDetailModal;
})(window);
