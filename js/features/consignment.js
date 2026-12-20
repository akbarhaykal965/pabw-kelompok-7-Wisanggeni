/**
 * Fitur Konsinyasi & Pencairan Bagi Hasil Mitra (F03, F04)
 */
(function (global) {
  'use strict';

  const Store = global.ThriftHubStore;
  const UI = global.ThriftHubUI;
  const Features = global.ThriftHubFeatures;

  function renderConsignment(container) {
    const { state, esc, formatRp, getActiveUser, getActiveRoleName, showToast } = UI;
    const db = Store.getDb();
    const role = getActiveRoleName();
    const activeUser = getActiveUser();
    const isMitraRole = role === 'MITRA_KONSINYASI';

    const mitraUsers = db.pengguna.filter((u) => {
      const r = Store.findPeran(u.peran_id);
      return r && r.nama_peran === 'MITRA_KONSINYASI';
    });

    const q3Rows = Store.runQuery3(100000);
    const filteredQ3 = isMitraRole
      ? q3Rows.filter((r) => r.mitra_id === activeUser.pengguna_id)
      : q3Rows;

    let konsinyasiRows = db.konsinyasi;
    if (isMitraRole) {
      konsinyasiRows = konsinyasiRows.filter((k) => k.mitra_id === activeUser.pengguna_id);
    }

    let bhRows = db.bagi_hasil.map((b) => {
      const ks = Store.findKonsinyasi(b.konsinyasi_id);
      const mitra = ks ? Store.findPengguna(ks.mitra_id) : null;
      const prod = Store.findProduk(b.produk_id);
      const trx = db.transaksi.find((t) => t.transaksi_id === b.transaksi_id);
      return { ...b, ks, mitra, prod, trx };
    });

    if (isMitraRole) {
      bhRows = bhRows.filter((b) => b.ks && b.ks.mitra_id === activeUser.pengguna_id);
    }
    if (state.bagiHasilFilter !== 'ALL') {
      bhRows = bhRows.filter((b) => b.status_pencairan === state.bagiHasilFilter);
    }

    container.innerHTML = `
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Mitra Memenuhi Ambang Pencairan &ge; Rp100.000 (Query 3)</h2>
            <p class="card-subtitle">Agregasi <code>pengguna &rarr; konsinyasi &rarr; bagi_hasil</code> dengan <code>status_pencairan = 'BELUM_CAIR'</code></p>
          </div>
          <button class="btn btn-outline btn-sm" id="btnViewQ3">Lihat SQL</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama Mitra</th>
                <th class="text-right">Jumlah Item Terjual</th>
                <th class="text-right">Total Omzet</th>
                <th class="text-right">Total Hak Mitra (BELUM_CAIR)</th>
                ${!isMitraRole ? '<th>Aksi</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${filteredQ3.length ? filteredQ3.map((r) => `
                <tr>
                  <td><strong>${esc(r.nama_mitra)}</strong></td>
                  <td class="text-right">${r.jumlah_item_terjual}</td>
                  <td class="text-right">${formatRp(r.total_omzet)}</td>
                  <td class="text-right"><strong style="color:var(--primary)">${formatRp(r.total_hak_mitra)}</strong></td>
                  ${!isMitraRole ? `
                    <td>
                      <button class="btn btn-forest btn-sm" data-cair-mitra="${r.mitra_id}">
                        Cairkan Semua Dana
                      </button>
                    </td>
                  ` : ''}
                </tr>
              `).join('') : `<tr><td colspan="${isMitraRole ? 4 : 5}" class="empty-state">Tidak ada mitra dengan tunggakan belum cair &ge; Rp100.000.</td></tr>`}
            </tbody>
          </table>
        </div>
      </section>

      <div class="grid-2">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Kontrak Titip Jual (<code>konsinyasi</code>)</h2>
              <p class="card-subtitle">Daftar batch titipan dan persentase komisi toko</p>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Mitra</th>
                  <th>Tgl Titip</th>
                  <th class="text-right">Komisi Toko</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${konsinyasiRows.map((k) => {
                  const m = Store.findPengguna(k.mitra_id);
                  return `
                    <tr>
                      <td class="mono">#${k.konsinyasi_id}</td>
                      <td><strong>${esc(m ? m.nama : '-')}</strong></td>
                      <td class="mono">${esc(k.tanggal_titip)}</td>
                      <td class="text-right">${Number(k.persen_komisi_toko).toFixed(2)}%</td>
                      <td><span class="badge ${k.status_konsinyasi === 'AKTIF' ? 'badge-green' : 'badge-neutral'}">${esc(k.status_konsinyasi)}</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
          ${!isMitraRole ? `
            <div class="card-body" style="border-top:1px solid var(--border)">
              <form id="addKonsinyasiForm" class="form-grid">
                <div class="field">
                  <label for="ksMitra">Mitra Konsinyasi</label>
                  <select id="ksMitra" class="select-input">
                    ${mitraUsers.map((m) => `<option value="${m.pengguna_id}">${esc(m.nama)}</option>`).join('')}
                  </select>
                </div>
                <div class="field">
                  <label for="ksKomisi">Komisi Toko (%)</label>
                  <input id="ksKomisi" class="text-input" type="number" min="0" max="100" step="0.5" value="20" required />
                </div>
                <div class="full">
                  <button class="btn btn-outline btn-sm" type="submit">+ Tambah Kontrak Konsinyasi Baru</button>
                </div>
              </form>
            </div>
          ` : ''}
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Buku Besar Bagi Hasil (<code>bagi_hasil</code>)</h2>
              <p class="card-subtitle">Rincian komisi per transaksi penjualan barang konsinyasi</p>
            </div>
            <select id="bhFilterSelect" class="select-input" style="width:auto">
              <option value="ALL" ${state.bagiHasilFilter === 'ALL' ? 'selected' : ''}>Semua Status</option>
              <option value="BELUM_CAIR" ${state.bagiHasilFilter === 'BELUM_CAIR' ? 'selected' : ''}>BELUM_CAIR</option>
              <option value="SUDAH_CAIR" ${state.bagiHasilFilter === 'SUDAH_CAIR' ? 'selected' : ''}>SUDAH_CAIR</option>
            </select>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Trx &amp; Produk</th>
                  <th>Mitra</th>
                  <th class="text-right">Hak Mitra</th>
                  <th>Status</th>
                  ${!isMitraRole ? '<th>Aksi</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${bhRows.length ? bhRows.map((b) => `
                  <tr>
                    <td>
                      <code>${esc(b.trx ? b.trx.kode_transaksi : '-')}</code>
                      <div style="font-weight:600;margin-top:2px">${esc(b.prod ? b.prod.nama_produk : '-')}</div>
                      <div class="muted-text">Jual ${formatRp(b.nominal_jual)} &bull; Toko ${formatRp(b.bagian_toko)}</div>
                    </td>
                    <td>${esc(b.mitra ? b.mitra.nama : '-')}</td>
                    <td class="text-right"><strong>${formatRp(b.bagian_mitra)}</strong></td>
                    <td><span class="badge ${b.status_pencairan === 'SUDAH_CAIR' ? 'badge-green' : 'badge-amber'}">${esc(b.status_pencairan)}</span></td>
                    ${!isMitraRole ? `
                      <td>
                        ${b.status_pencairan === 'BELUM_CAIR'
                          ? `<button class="btn btn-outline btn-sm" data-cair-id="${b.bagi_hasil_id}">Cairkan</button>`
                          : '<span class="muted-text">Selesai</span>'}
                      </td>
                    ` : ''}
                  </tr>
                `).join('') : `<tr><td colspan="${isMitraRole ? 4 : 5}" class="empty-state">Tidak ada data bagi hasil.</td></tr>`}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;

    document.getElementById('btnViewQ3').addEventListener('click', () => Features.openSqlExplorerModal('q3'));
    document.getElementById('bhFilterSelect').addEventListener('change', (e) => {
      state.bagiHasilFilter = e.target.value;
      renderConsignment(container);
    });

    if (!isMitraRole) {
      container.querySelectorAll('[data-cair-mitra]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mid = Number(btn.dataset.cairMitra);
          const count = Store.cairkanSemuaMitra(mid);
          showToast(`${count} item bagi hasil mitra berhasil dicairkan!`);
          UI.renderAll();
        });
      });

      container.querySelectorAll('[data-cair-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          Store.cairkanBagiHasil(Number(btn.dataset.cairId));
          showToast('Dana bagi hasil ditandai SUDAH_CAIR.');
          UI.renderAll();
        });
      });

      const ksForm = document.getElementById('addKonsinyasiForm');
      if (ksForm) {
        ksForm.addEventListener('submit', (e) => {
          e.preventDefault();
          try {
            const row = Store.addKonsinyasi({
              mitra_id: document.getElementById('ksMitra').value,
              persen_komisi_toko: document.getElementById('ksKomisi').value
            });
            showToast(`Kontrak konsinyasi #${row.konsinyasi_id} berhasil dibuat.`);
            UI.renderAll();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      }
    }
  }

  Features.consignment = renderConsignment;
})(window);
