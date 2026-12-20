(function (global) {
  "use strict";

  const Store = global.ThriftHubStore;
  const { SQL_QUERIES } = global.ThriftHubData;
  const UI = global.ThriftHubUI;
  const Features = global.ThriftHubFeatures;

  function getQueryResultForId(id) {
    const { formatRp } = UI;
    switch (id) {
      case "q1": {
        const rows = Store.runQuery1();
        return {
          cols: [
            "kode_qr",
            "nama_produk",
            "nama_kategori",
            "nama_lokasi",
            "jumlah_stok",
            "harga_jual",
          ],
          rows: rows.map((r) => [
            r.kode_qr,
            r.nama_produk,
            r.nama_kategori,
            r.nama_lokasi,
            r.jumlah_stok,
            formatRp(r.harga_jual),
          ]),
        };
      }
      case "q2": {
        const rows = Store.runQuery2();
        return {
          cols: [
            "kode_qr",
            "nama_produk",
            "ukuran",
            "harga_jual",
            "nama_kategori",
          ],
          rows: rows.map((r) => [
            r.kode_qr,
            r.nama_produk,
            r.ukuran,
            formatRp(r.harga_jual),
            r.nama_kategori,
          ]),
        };
      }
      case "q3": {
        const rows = Store.runQuery3(100000);
        return {
          cols: [
            "nama_mitra",
            "jumlah_item_terjual",
            "total_omzet",
            "total_hak_mitra",
          ],
          rows: rows.map((r) => [
            r.nama_mitra,
            r.jumlah_item_terjual,
            formatRp(r.total_omzet),
            formatRp(r.total_hak_mitra),
          ]),
        };
      }
      case "q4": {
        const res = Store.runQuery4();
        return {
          cols: ["kode_qr", "nama_produk", "ukuran", "kondisi", "harga_jual"],
          rows: res.rows.map((r) => [
            r.kode_qr,
            r.nama_produk,
            r.ukuran,
            r.kondisi,
            formatRp(r.harga_jual),
          ]),
        };
      }
      case "q5": {
        const rows = Store.runQuery5();
        return {
          cols: [
            "kode_transaksi",
            "tanggal_transaksi",
            "kanal",
            "nama_pembeli",
            "nama_lokasi",
            "total_harga",
            "status_pembayaran",
          ],
          rows: rows.map((r) => [
            r.kode_transaksi,
            r.tanggal_transaksi,
            r.kanal,
            r.nama_pembeli,
            r.nama_lokasi,
            formatRp(r.total_harga),
            r.status_pembayaran,
          ]),
        };
      }
      case "q6":
      default: {
        const rows = Store.runQuery6();
        return {
          cols: [
            "mutasi_id",
            "tanggal_mutasi",
            "kode_qr",
            "nama_produk",
            "lokasi_asal",
            "lokasi_tujuan",
            "petugas_gudang",
            "jumlah",
          ],
          rows: rows.map((r) => [
            r.mutasi_id,
            r.tanggal_mutasi,
            r.kode_qr,
            r.nama_produk,
            r.lokasi_asal,
            r.lokasi_tujuan,
            r.petugas_gudang,
            r.jumlah,
          ]),
        };
      }
    }
  }

  function openSqlExplorerModal(queryId) {
    const { state, esc, openModal } = UI;
    state.activeSqlQueryId = queryId || state.activeSqlQueryId || "q1";

    const renderModalContent = () => {
      const q =
        SQL_QUERIES.find((item) => item.id === state.activeSqlQueryId) ||
        SQL_QUERIES[0];
      const result = getQueryResultForId(q.id);

      openModal(
        "Explorer Query Bisnis (03_query.sql)",
        `
        <div class="tab-strip">
          ${SQL_QUERIES.map(
            (item, i) => `
            <button class="tab-btn ${item.id === q.id ? "active" : ""}" data-sql-tab="${item.id}">
              Query ${i + 1}
            </button>
          `,
          ).join("")}
        </div>

        <div>
          <h3 style="font-size:16px">${esc(q.title)}</h3>
          <p class="muted-text" style="margin-top:4px"><strong>Fitur:</strong> ${esc(q.feature)} &bull; <strong>Teknik:</strong> ${esc(q.technique)}</p>
          <p class="muted-text" style="margin-top:2px"><strong>Pertanyaan:</strong> ${esc(q.question)}</p>
        </div>

        <pre class="sql-pre">${esc(q.sql)}</pre>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Hasil Eksekusi Live (${result.rows.length} baris)</h3>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>${result.cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>
              </thead>
              <tbody>
                ${
                  result.rows.length
                    ? result.rows
                        .map(
                          (row) => `
                  <tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>
                `,
                        )
                        .join("")
                    : `<tr><td colspan="${result.cols.length}" class="empty-state">0 baris dikembalikan.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      `,
      );

      document
        .getElementById("modalBody")
        .querySelectorAll("[data-sql-tab]")
        .forEach((btn) => {
          btn.addEventListener("click", () => {
            state.activeSqlQueryId = btn.dataset.sqlTab;
            renderModalContent();
          });
        });
    };

    renderModalContent();
  }

  Features.getQueryResultForId = getQueryResultForId;
  Features.openSqlExplorerModal = openSqlExplorerModal;
})(window);
