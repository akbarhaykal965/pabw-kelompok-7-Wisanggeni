/**
 * Fitur Katalog Produk, Stok Multi-Gudang & Evaluasi Dead-Stock (F02, F05)
 */
(function (global) {
  'use strict';

  const Store = global.ThriftHubStore;
  const UI = global.ThriftHubUI;
  const Features = global.ThriftHubFeatures;

  function renderInventory(container) {
    const { state, esc, formatRp, showToast } = UI;
    const db = Store.getDb();
    const q1Rows = Store.runQuery1();
    const q2Rows = Store.runQuery2();

    const tabsHtml = `
      <div class="tab-strip">
        <button class="tab-btn ${state.inventoryTab === 'stock' ? 'active' : ''}" data-inv-tab="stock">
          Stok Multi-Gudang (Query 1 &bull; ${q1Rows.length})
        </button>
        <button class="tab-btn ${state.inventoryTab === 'products' ? 'active' : ''}" data-inv-tab="products">
          Semua Produk &amp; Tambah Produk (${db.produk.length})
        </button>
        <button class="tab-btn ${state.inventoryTab === 'deadstock' ? 'active' : ''}" data-inv-tab="deadstock">
          Evaluasi Dead-Stock (Query 2 &bull; ${q2Rows.length})
        </button>
      </div>
    `;

    let bodyHtml = '';

    if (state.inventoryTab === 'stock') {
      bodyHtml = `
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Distribusi Stok Tersedia Tiap Cabang Toko &amp; Gudang (Query 1)</h2>
              <p class="card-subtitle">Hasil JOIN <code>produk &rarr; kategori_produk &rarr; stok_produk &rarr; lokasi_gudang</code> dengan <code>jumlah_stok &gt; 0</code></p>
            </div>
            <button class="btn btn-outline btn-sm" id="btnViewQ1">Lihat SQL</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Lokasi</th>
                  <th>Tipe</th>
                  <th>Kode QR</th>
                  <th>Nama Produk</th>
                  <th>Kategori</th>
                  <th class="text-right">Stok</th>
                  <th class="text-right">Harga Jual</th>
                </tr>
              </thead>
              <tbody>
                ${q1Rows.map((r) => `
                  <tr>
                    <td><strong>${esc(r.nama_lokasi)}</strong></td>
                    <td><span class="badge ${r.tipe_lokasi === 'GUDANG' ? 'badge-slate' : 'badge-green'}">${esc(r.tipe_lokasi)}</span></td>
                    <td><span class="qr-chip">${esc(r.kode_qr)}</span></td>
                    <td>${esc(r.nama_produk)}</td>
                    <td>${esc(r.nama_kategori)}</td>
                    <td class="text-right"><strong>${r.jumlah_stok}</strong></td>
                    <td class="text-right">${formatRp(r.harga_jual)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
      `;
    } else if (state.inventoryTab === 'products') {
      const nextNum = db.produk.length + 1;
      const suggestedQr = `QR-TH-${String(nextNum).padStart(3, '0')}`;
      const activeKonsinyasi = db.konsinyasi.filter((k) => k.status_konsinyasi === 'AKTIF');

      bodyHtml = `
        <div class="grid-pos">
          <section class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Daftar Master Produk (<code>produk</code>)</h2>
                <p class="card-subtitle">Semua item kurasi beserta status dan kepemilikan</p>
              </div>
            </div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>QR</th>
                    <th>Nama Produk</th>
                    <th>Kategori</th>
                    <th>Kepemilikan</th>
                    <th class="text-right">Harga</th>
                    <th class="text-right">Total Stok</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${db.produk.map((p) => {
                    const k = Store.findKategori(p.kategori_id);
                    const ks = p.konsinyasi_id ? Store.findKonsinyasi(p.konsinyasi_id) : null;
                    const mitra = ks ? Store.findPengguna(ks.mitra_id) : null;
                    const totStok = Store.getTotalStokProduk(p.produk_id);
                    return `
                      <tr>
                        <td><button class="qr-mini-btn" data-inv-qr="${p.produk_id}" title="Lihat Label QR">${esc(p.kode_qr)}</button></td>
                        <td><strong class="product-title-link" data-inv-detail="${p.produk_id}">${esc(p.nama_produk)}</strong><div class="muted-text">${esc(p.ukuran)} &bull; ${esc(p.kondisi)}</div></td>
                        <td>${esc(k ? k.nama_kategori : '-')}</td>
                        <td>${mitra ? `<span class="badge badge-rust">Konsinyasi: ${esc(mitra.nama)}</span>` : '<span class="badge badge-neutral">Milik Toko</span>'}</td>
                        <td class="text-right">${formatRp(p.harga_jual)}</td>
                        <td class="text-right">${totStok}</td>
                        <td><span class="badge ${p.status_produk === 'TERSEDIA' ? 'badge-green' : 'badge-neutral'}">${esc(p.status_produk)}</span></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </section>

          <section class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Tambah Produk Kurasi Baru</h2>
                <p class="card-subtitle">Otomatis mengisi <code>stok_produk</code> &amp; <code>mutasi_stok</code> awal</p>
              </div>
            </div>
            <div class="card-body">
              <form id="addProductForm" class="form-grid">
                <div class="field">
                  <label for="npQr">Kode QR (UNIQUE)</label>
                  <input id="npQr" class="text-input" required value="${esc(suggestedQr)}" />
                </div>
                <div class="field">
                  <label for="npKategori">Kategori</label>
                  <select id="npKategori" class="select-input">
                    ${db.kategori_produk.map((k) => `<option value="${k.kategori_id}">${esc(k.nama_kategori)}</option>`).join('')}
                  </select>
                </div>
                <div class="field full">
                  <label for="npNama">Nama Produk</label>
                  <input id="npNama" class="text-input" required placeholder="Contoh: Jaket Bomber Alpha Industries" />
                </div>
                <div class="field">
                  <label for="npUkuran">Ukuran</label>
                  <input id="npUkuran" class="text-input" required value="L" />
                </div>
                <div class="field">
                  <label for="npKondisi">Kondisi</label>
                  <input id="npKondisi" class="text-input" required value="Grade A (95%)" />
                </div>
                <div class="field">
                  <label for="npHarga">Harga Jual (Rp)</label>
                  <input id="npHarga" class="text-input" type="number" min="0" step="1000" required value="175000" />
                </div>
                <div class="field">
                  <label for="npStok">Jumlah Stok Awal</label>
                  <input id="npStok" class="text-input" type="number" min="1" required value="1" />
                </div>
                <div class="field">
                  <label for="npLokasi">Simpan di Lokasi</label>
                  <select id="npLokasi" class="select-input">
                    ${db.lokasi_gudang.map((l) => `<option value="${l.lokasi_id}">${esc(l.nama_lokasi)} (${esc(l.tipe_lokasi)})</option>`).join('')}
                  </select>
                </div>
                <div class="field">
                  <label for="npKonsinyasi">Sumber / Konsinyasi</label>
                  <select id="npKonsinyasi" class="select-input">
                    <option value="">Milik Toko (NULL)</option>
                    ${activeKonsinyasi.map((k) => {
                      const m = Store.findPengguna(k.mitra_id);
                      return `<option value="${k.konsinyasi_id}">#${k.konsinyasi_id} - ${esc(m ? m.nama : '')} (${k.persen_komisi_toko}%)</option>`;
                    }).join('')}
                  </select>
                </div>
                <div class="full">
                  <button class="btn btn-primary btn-full" type="submit">Simpan Produk &amp; Catat Barang Masuk</button>
                </div>
              </form>
            </div>
          </section>
        </div>
      `;
    } else {
      bodyHtml = `
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Laporan Evaluasi Dead-Stock (Query 2)</h2>
              <p class="card-subtitle">Produk yang belum pernah masuk ke <code>detail_transaksi</code> (<code>LEFT JOIN ... WHERE dt.transaksi_id IS NULL</code>)</p>
            </div>
            <button class="btn btn-outline btn-sm" id="btnViewQ2">Lihat SQL</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kode QR</th>
                  <th>Nama Produk</th>
                  <th>Kategori</th>
                  <th>Ukuran</th>
                  <th class="text-right">Harga Saat Ini</th>
                  <th>Rekomendasi Admin</th>
                </tr>
              </thead>
              <tbody>
                ${q2Rows.length ? q2Rows.map((r) => `
                  <tr>
                    <td><span class="qr-chip">${esc(r.kode_qr)}</span></td>
                    <td><strong>${esc(r.nama_produk)}</strong></td>
                    <td>${esc(r.nama_kategori)}</td>
                    <td>${esc(r.ukuran)}</td>
                    <td class="text-right"><strong>${formatRp(r.harga_jual)}</strong></td>
                    <td>
                      <button class="btn btn-outline btn-sm" data-discount-id="${r.produk_id}">
                        Terapkan Diskon 15%
                      </button>
                    </td>
                  </tr>
                `).join('') : '<tr><td colspan="6" class="empty-state">Semua produk sudah pernah terjual!</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>
      `;
    }

    container.innerHTML = `${tabsHtml}${bodyHtml}`;

    container.querySelectorAll('[data-inv-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.inventoryTab = btn.dataset.invTab;
        renderInventory(container);
      });
    });

    const btnQ1 = document.getElementById('btnViewQ1');
    if (btnQ1) btnQ1.addEventListener('click', () => Features.openSqlExplorerModal('q1'));
    const btnQ2 = document.getElementById('btnViewQ2');
    if (btnQ2) btnQ2.addEventListener('click', () => Features.openSqlExplorerModal('q2'));

    const addForm = document.getElementById('addProductForm');
    if (addForm) {
      addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
          const prod = Store.addProduk({
            kode_qr: document.getElementById('npQr').value,
            nama_produk: document.getElementById('npNama').value,
            ukuran: document.getElementById('npUkuran').value,
            kondisi: document.getElementById('npKondisi').value,
            harga_jual: document.getElementById('npHarga').value,
            kategori_id: document.getElementById('npKategori').value,
            konsinyasi_id: document.getElementById('npKonsinyasi').value || null,
            lokasi_id: document.getElementById('npLokasi').value,
            jumlah_stok: document.getElementById('npStok').value,
            petugas_id: state.activeUserId
          });
          showToast(`Produk "${prod.nama_produk}" (${prod.kode_qr}) berhasil ditambahkan!`);
          UI.renderAll();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }

    container.querySelectorAll('[data-discount-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        try {
          const prod = Store.applyDeadStockDiscount(Number(btn.dataset.discountId), 15);
          showToast(`Diskon 15% diterapkan pada ${prod.nama_produk} -> ${formatRp(prod.harga_jual)}.`);
          UI.renderAll();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    container.querySelectorAll('[data-inv-qr]').forEach((btn) => {
      btn.addEventListener('click', () => Features.openProductQrModal(Number(btn.dataset.invQr)));
    });
    container.querySelectorAll('[data-inv-detail]').forEach((el) => {
      el.addEventListener('click', () => Features.openProductDetail(Number(el.dataset.invDetail), false));
    });
  }

  Features.inventory = renderInventory;
})(window);
