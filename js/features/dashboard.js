/**
 * Fitur Dashboard & Analitik Ringkasan
 */
(function (global) {
  'use strict';

  const Store = global.ThriftHubStore;
  const UI = global.ThriftHubUI;
  const Features = global.ThriftHubFeatures;

  function renderDashboard(container) {
    const { state, esc, formatRp, getActiveUser, getActiveRoleName } = UI;
    const db = Store.getDb();
    const role = getActiveRoleName();
    const activeUser = getActiveUser();

    const totalOmzetLunas = db.transaksi
      .filter((t) => t.status_pembayaran === 'LUNAS')
      .reduce((s, t) => s + Number(t.total_harga), 0);
    const totalPending = db.transaksi.filter((t) => t.status_pembayaran === 'PENDING').length;

    const produkTersedia = db.produk.filter((p) => p.status_produk === 'TERSEDIA').length;
    const totalUnitStok = db.stok_produk.reduce((s, sp) => s + sp.jumlah_stok, 0);

    const belumCairTotal = db.bagi_hasil
      .filter((b) => b.status_pencairan === 'BELUM_CAIR')
      .reduce((s, b) => s + Number(b.bagian_mitra), 0);

    const q2Rows = Store.runQuery2();
    const q3Rows = Store.runQuery3(100000);
    const q4 = Store.runQuery4();
    const q5Rows = Store.runQuery5();

    let roleNotice = '';
    if (role === 'MITRA_KONSINYASI') {
      const myKonsinyasiIds = new Set(
        db.konsinyasi.filter((k) => k.mitra_id === activeUser.pengguna_id).map((k) => k.konsinyasi_id)
      );
      const myHakBelum = db.bagi_hasil
        .filter((b) => myKonsinyasiIds.has(b.konsinyasi_id) && b.status_pencairan === 'BELUM_CAIR')
        .reduce((s, b) => s + Number(b.bagian_mitra), 0);
      roleNotice = `
        <div class="banner banner-forest">
          <div>
            <strong>Halo, ${esc(activeUser.nama)} (Mitra Konsinyasi)</strong>
            <div class="muted-text">Total hak bagi hasil Anda yang belum dicairkan saat ini: <strong>${formatRp(myHakBelum)}</strong></div>
          </div>
          <button class="btn btn-forest btn-sm" data-goto="consignment">Lihat Rincian Bagi Hasil</button>
        </div>
      `;
    } else if (role === 'PEMBELI') {
      roleNotice = `
        <div class="banner banner-forest">
          <div>
            <strong>Selamat datang, ${esc(activeUser.nama)}!</strong>
            <div class="muted-text">Jelajahi koleksi kurasi premium dengan harga di atas rata-rata atau checkout langsung dari etalase.</div>
          </div>
          <button class="btn btn-primary btn-sm" data-goto="storefront">Buka Etalase Belanja</button>
        </div>
      `;
    }

    const q3Alert = q3Rows.length > 0 && (role === 'ADMIN' || role === 'MITRA_KONSINYASI')
      ? `
        <div class="banner banner-amber">
          <div>
            <strong>Notifikasi Pencairan Mitra (Query 3)</strong>
            <div class="muted-text">
              Terdapat <strong>${q3Rows.length} mitra</strong> dengan akumulasi bagi hasil <code>BELUM_CAIR</code> &ge; Rp100.000
              (terbesar: <strong>${esc(q3Rows[0].nama_mitra)}</strong> — ${formatRp(q3Rows[0].total_hak_mitra)}).
            </div>
          </div>
          <button class="btn btn-outline btn-sm" data-goto="consignment">Kelola Pencairan</button>
        </div>
      `
      : '';

    const q1Count = Store.runQuery1().length;
    const q6Count = Store.runQuery6().length;

    container.innerHTML = `
      ${roleNotice}
      ${q3Alert}

      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Omzet Transaksi Lunas</span>
          <span class="kpi-value">${formatRp(totalOmzetLunas)}</span>
          <span class="kpi-meta">${db.transaksi.length} total transaksi (${totalPending} PENDING)</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Katalog &amp; Stok Aktif</span>
          <span class="kpi-value">${produkTersedia} Produk</span>
          <span class="kpi-meta">${totalUnitStok} unit tersebar di ${db.lokasi_gudang.length} lokasi</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Hak Mitra Belum Cair</span>
          <span class="kpi-value">${formatRp(belumCairTotal)}</span>
          <span class="kpi-meta">${q3Rows.length} mitra memenuhi ambang &ge; Rp100.000</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Produk Dead-Stock</span>
          <span class="kpi-value">${q2Rows.length} Item</span>
          <span class="kpi-meta">Belum pernah masuk detail_transaksi</span>
        </div>
      </div>

      <div class="grid-2">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Kurasi Premium Tersedia (Query 4)</h2>
              <p class="card-subtitle">Harga jual di atas rata-rata produk tersedia (${formatRp(Math.round(q4.avgHarga))})</p>
            </div>
            <button class="btn btn-outline btn-sm" data-goto="storefront">Etalase</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kode QR</th>
                  <th>Produk</th>
                  <th>Kondisi</th>
                  <th class="text-right">Harga</th>
                </tr>
              </thead>
              <tbody>
                ${q4.rows.length ? q4.rows.map((r) => `
                  <tr>
                    <td><span class="qr-chip">${esc(r.kode_qr)}</span></td>
                    <td><strong>${esc(r.nama_produk)}</strong><div class="muted-text">Size ${esc(r.ukuran)}</div></td>
                    <td><span class="badge badge-amber">${esc(r.kondisi)}</span></td>
                    <td class="text-right"><strong>${formatRp(r.harga_jual)}</strong></td>
                  </tr>
                `).join('') : '<tr><td colspan="4" class="empty-state">Tidak ada produk di atas rata-rata.</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Riwayat Transaksi Terbaru (Query 5)</h2>
              <p class="card-subtitle">Kanal POS &amp; ONLINE beserta pembeli walk-in</p>
            </div>
            <button class="btn btn-outline btn-sm" data-goto="pos">Lihat Semua</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Kanal</th>
                  <th>Pembeli</th>
                  <th class="text-right">Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${q5Rows.slice(0, 5).map((t) => `
                  <tr>
                    <td><code>${esc(t.kode_transaksi)}</code></td>
                    <td><span class="badge ${t.kanal === 'POS' ? 'badge-slate' : 'badge-rust'}">${esc(t.kanal)}</span></td>
                    <td>${esc(t.nama_pembeli)}</td>
                    <td class="text-right">${formatRp(t.total_harga)}</td>
                    <td><span class="badge ${t.status_pembayaran === 'LUNAS' ? 'badge-green' : 'badge-amber'}">${esc(t.status_pembayaran)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Ringkasan 6 Query Bisnis (<code>03_query.sql</code>)</h2>
            <p class="card-subtitle">Klik salah satu query untuk melihat SQL asli dan hasil live-nya</p>
          </div>
        </div>
        <div class="card-body">
          <div class="grid-products">
            ${[
              { id: 'q1', count: `${q1Count} baris`, label: 'Query 1: Stok Multi-Gudang > 0' },
              { id: 'q2', count: `${q2Rows.length} baris`, label: 'Query 2: Evaluasi Dead-Stock' },
              { id: 'q3', count: `${q3Rows.length} baris`, label: 'Query 3: Mitra Belum Cair >= 100rb' },
              { id: 'q4', count: `${q4.rows.length} baris`, label: 'Query 4: Kurasi Premium (> AVG)' },
              { id: 'q5', count: `${q5Rows.length} baris`, label: 'Query 5: Rekap Transaksi POS/Online' },
              { id: 'q6', count: `${q6Count} baris`, label: 'Query 6: Audit Log Mutasi Stok' }
            ].map((item) => `
              <div class="product-card" style="gap:8px">
                <div class="product-top">
                  <span class="badge badge-neutral">${esc(item.id.toUpperCase())}</span>
                  <span class="qr-chip">${esc(item.count)}</span>
                </div>
                <div class="product-title" style="font-size:14px">${esc(item.label)}</div>
                <button class="btn btn-outline btn-sm" data-open-sql="${item.id}">Inspeksi Query &amp; Hasil</button>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeView = btn.dataset.goto;
        UI.renderAll();
      });
    });

    container.querySelectorAll('[data-open-sql]').forEach((btn) => {
      btn.addEventListener('click', () => Features.openSqlExplorerModal(btn.dataset.openSql));
    });
  }

  Features.dashboard = renderDashboard;
})(window);
