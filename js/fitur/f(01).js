(function (global) {
  "use strict";

  const Store = global.ThriftHubStore;
  const { SCHEMA_TABLES } = global.ThriftHubData;
  const UI = global.ThriftHubUI;
  const Features = global.ThriftHubFeatures;

  function renderMaster(container) {
    const { esc } = UI;
    const db = Store.getDb();

    container.innerHTML = `
      <div class="grid-2">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Daftar Pengguna &amp; Peran RBAC (<code>pengguna</code> &amp; <code>peran</code>)</h2>
              <p class="card-subtitle">Termasuk penanganan kolom <code>no_hp IS NULL</code></p>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama</th>
                  <th>Email</th>
                  <th>No. HP</th>
                  <th>Peran</th>
                </tr>
              </thead>
              <tbody>
                ${db.pengguna
                  .map((u) => {
                    const p = Store.findPeran(u.peran_id);
                    return `
                    <tr>
                      <td class="mono">${u.pengguna_id}</td>
                      <td><strong>${esc(u.nama)}</strong></td>
                      <td class="mono">${esc(u.email)}</td>
                      <td>${u.no_hp ? esc(u.no_hp) : '<span class="badge badge-neutral">NULL</span>'}</td>
                      <td><span class="badge badge-slate">${esc(p ? p.nama_peran : "-")}</span></td>
                    </tr>
                  `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Cabang Toko &amp; Gudang (<code>lokasi_gudang</code>)</h2>
              <p class="card-subtitle">Constraint <code>CHECK (tipe_lokasi IN ('GUDANG', 'TOKO'))</code></p>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama Lokasi</th>
                  <th>Alamat</th>
                  <th>Tipe</th>
                </tr>
              </thead>
              <tbody>
                ${db.lokasi_gudang
                  .map(
                    (l) => `
                  <tr>
                    <td class="mono">${l.lokasi_id}</td>
                    <td><strong>${esc(l.nama_lokasi)}</strong></td>
                    <td>${esc(l.alamat)}</td>
                    <td><span class="badge ${l.tipe_lokasi === "GUDANG" ? "badge-slate" : "badge-green"}">${esc(l.tipe_lokasi)}</span></td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Struktur 11 Tabel Basis Data (<code>01_skema_thrifthub.sql</code>)</h2>
            <p class="card-subtitle">Referensi Primary Key, Foreign Key, dan constraint integritas data</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama Tabel</th>
                <th>Primary Key</th>
                <th>Kolom &amp; Relasi</th>
                <th>Catatan Bisnis</th>
              </tr>
            </thead>
            <tbody>
              ${SCHEMA_TABLES.map(
                (t) => `
                <tr>
                  <td><code>${esc(t.name)}</code></td>
                  <td class="mono">${esc(t.pk)}</td>
                  <td style="font-size:12px">${esc(t.cols)}</td>
                  <td class="muted-text">${esc(t.note)}</td>
                </tr>
              `,
              ).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  Features.master = renderMaster;
})(window);
