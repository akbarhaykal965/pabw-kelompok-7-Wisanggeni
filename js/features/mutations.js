/**
 * Fitur Mutasi & Transfer Stok Antar Gudang/Toko (F05)
 */
(function (global) {
  'use strict';

  const Store = global.ThriftHubStore;
  const UI = global.ThriftHubUI;
  const Features = global.ThriftHubFeatures;

  function renderMutations(container) {
    const { esc, showToast } = UI;
    const db = Store.getDb();
    const q6Rows = Store.runQuery6();
    const petugasList = db.pengguna.filter((u) => {
      const r = Store.findPeran(u.peran_id);
      return r && (r.nama_peran === 'GUDANG' || r.nama_peran === 'ADMIN');
    });

    container.innerHTML = `
      <div class="grid-pos" style="grid-template-columns:1fr 1.65fr">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Catat Mutasi / Transfer Stok</h2>
              <p class="card-subtitle">Pilih <code>NULL</code> sebagai asal untuk penerimaan barang masuk awal</p>
            </div>
          </div>
          <div class="card-body">
            <form id="mutasiForm" class="form-grid">
              <div class="field full">
                <label for="mutProduk">Produk</label>
                <select id="mutProduk" class="select-input">
                  ${db.produk.map((p) => `<option value="${p.produk_id}">${esc(p.kode_qr)} — ${esc(p.nama_produk)} (Total stok: ${Store.getTotalStokProduk(p.produk_id)})</option>`).join('')}
                </select>
              </div>
              <div class="field full">
                <label for="mutAsal">Lokasi Asal (<code>lokasi_asal_id</code>)</label>
                <select id="mutAsal" class="select-input">
                  <option value="">NULL — Barang Masuk Awal / Mitra</option>
                  ${db.lokasi_gudang.map((l) => `<option value="${l.lokasi_id}">${esc(l.nama_lokasi)} (${esc(l.tipe_lokasi)})</option>`).join('')}
                </select>
              </div>
              <div class="field full">
                <label for="mutTujuan">Lokasi Tujuan (<code>lokasi_tujuan_id</code>)</label>
                <select id="mutTujuan" class="select-input">
                  ${db.lokasi_gudang.map((l, idx) => `<option value="${l.lokasi_id}" ${idx === 2 ? 'selected' : ''}>${esc(l.nama_lokasi)} (${esc(l.tipe_lokasi)})</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="mutJumlah">Jumlah (&gt; 0)</label>
                <input id="mutJumlah" class="text-input" type="number" min="1" value="1" required />
              </div>
              <div class="field">
                <label for="mutPetugas">Petugas Gudang</label>
                <select id="mutPetugas" class="select-input">
                  ${petugasList.map((u) => `<option value="${u.pengguna_id}" ${u.pengguna_id === 3 ? 'selected' : ''}>${esc(u.nama)}</option>`).join('')}
                </select>
              </div>
              <div class="full">
                <button class="btn btn-primary btn-full" type="submit">Simpan Mutasi Stok</button>
              </div>
            </form>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Audit Log Mutasi Stok (Query 6)</h2>
              <p class="card-subtitle">Self-reference <code>lokasi_gudang</code> asal &amp; tujuan dengan <code>COALESCE</code> untuk barang masuk</p>
            </div>
            <button class="btn btn-outline btn-sm" id="btnViewQ6">Lihat SQL</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tanggal Mutasi</th>
                  <th>QR &amp; Produk</th>
                  <th>Lokasi Asal</th>
                  <th>Lokasi Tujuan</th>
                  <th>Petugas</th>
                  <th class="text-right">Qty</th>
                </tr>
              </thead>
              <tbody>
                ${q6Rows.map((m) => `
                  <tr>
                    <td class="mono">#${m.mutasi_id}</td>
                    <td class="mono">${esc(m.tanggal_mutasi)}</td>
                    <td><span class="qr-chip">${esc(m.kode_qr)}</span><div style="margin-top:3px">${esc(m.nama_produk)}</div></td>
                    <td>${m.lokasi_asal === 'Barang Masuk Awal / Mitra' ? '<em>Barang Masuk Awal / Mitra</em>' : esc(m.lokasi_asal)}</td>
                    <td><strong>${esc(m.lokasi_tujuan)}</strong></td>
                    <td>${esc(m.petugas_gudang)}</td>
                    <td class="text-right"><strong>${m.jumlah}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;

    document.getElementById('btnViewQ6').addEventListener('click', () => Features.openSqlExplorerModal('q6'));

    document.getElementById('mutasiForm').addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        Store.createMutasiStok({
          produk_id: document.getElementById('mutProduk').value,
          lokasi_asal_id: document.getElementById('mutAsal').value || null,
          lokasi_tujuan_id: document.getElementById('mutTujuan').value,
          jumlah: document.getElementById('mutJumlah').value,
          petugas_id: document.getElementById('mutPetugas').value
        });
        showToast('Mutasi stok berhasil dicatat & stok lokasi diperbarui!');
        UI.renderAll();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  Features.mutations = renderMutations;
})(window);
