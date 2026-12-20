/**
 * Fitur Label QR Produk, QR Scanner & Detail Produk Hasil Scan (F06)
 */
(function (global) {
  'use strict';

  const Store = global.ThriftHubStore;
  const QR = global.ThriftHubQR;
  const UI = global.ThriftHubUI;
  const Features = global.ThriftHubFeatures;

  let scannerStream = null;
  let scannerTimer = null;

  function stopScannerCamera() {
    if (scannerTimer) {
      clearTimeout(scannerTimer);
      scannerTimer = null;
    }
    if (scannerStream) {
      scannerStream.getTracks().forEach((t) => t.stop());
      scannerStream = null;
    }
  }

  function getQrPayload(kodeQr) {
    const mode = UI.state.qrPayloadMode;
    const isHttp = window.location.protocol && window.location.protocol.startsWith('http');
    if (mode === 'url' || (mode === 'auto' && isHttp)) {
      const base = window.location.href.split('#')[0].split('?')[0];
      return `${base}?qr=${encodeURIComponent(kodeQr)}`;
    }
    return kodeQr;
  }

  function buildQrSvg(kodeQr, sizePx = 156) {
    if (!QR) return '';
    return QR.toSvg(getQrPayload(kodeQr), { sizePx, quiet: 2 });
  }

  function downloadProductQrSvg(produkId) {
    const prod = Store.findProduk(produkId);
    if (!prod || !QR) return;
    const svg = QR.toSvg(getQrPayload(prod.kode_qr), { sizePx: 320, quiet: 3 });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prod.kode_qr}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    UI.showToast(`Label QR ${prod.kode_qr}.svg diunduh.`);
  }

  function openProductDetail(produkId, fromScan = false) {
    const { state, showToast, closeModal } = UI;
    const prod = Store.findProduk(produkId);
    if (!prod) {
      showToast('Produk tidak ditemukan.', 'error');
      return false;
    }
    stopScannerCamera();
    closeModal();
    state.selectedProductId = prod.produk_id;
    state.lastScannedQr = fromScan ? prod.kode_qr : null;
    state.activeView = 'productDetail';
    try {
      window.history.replaceState(null, '', `#qr=${encodeURIComponent(prod.kode_qr)}`);
    } catch (_err) {
      // Abaikan jika browser membatasi history API
    }
    UI.renderAll();
    if (fromScan) {
      showToast(`QR terdeteksi: ${prod.kode_qr} — ${prod.nama_produk}`);
    }
    return true;
  }

  function navigateToProductByQr(rawInput, fromScan = true) {
    const prod = Store.findProdukByQr(rawInput);
    if (!prod) {
      const parsed = Store.extractQrCode(rawInput);
      UI.showToast(`Kode QR "${parsed || rawInput}" tidak terdaftar di tabel produk.`, 'error');
      return false;
    }
    return openProductDetail(prod.produk_id, fromScan);
  }

  function openProductQrModal(produkId) {
    const { esc, formatRp, openModal } = UI;
    const prod = Store.findProduk(produkId);
    if (!prod) return;
    const kat = Store.findKategori(prod.kategori_id);
    const payload = getQrPayload(prod.kode_qr);

    openModal(`Label QR — ${prod.kode_qr}`, `
      <div style="display:flex;flex-direction:column;align-items:center;gap:14px">
        <div class="qr-hangtag" style="max-width:300px;width:100%">
          <div class="qr-hangtag-brand">
            <span>THRIFTHUB</span>
            <span>${esc(prod.kode_qr)}</span>
          </div>
          <div class="qr-frame">${buildQrSvg(prod.kode_qr, 200)}</div>
          <div>
            <div style="font-weight:700;font-size:15px">${esc(prod.nama_produk)}</div>
            <div class="muted-text">${esc(kat ? kat.nama_kategori : '-')} &bull; Size ${esc(prod.ukuran)}</div>
            <div class="price" style="margin-top:6px">${formatRp(prod.harga_jual)}</div>
          </div>
          <span class="badge ${prod.status_produk === 'TERSEDIA' ? 'badge-green' : 'badge-neutral'}">${esc(prod.status_produk)}</span>
        </div>
        <div class="muted-text" style="text-align:center;word-break:break-all">
          Isi QR ter-encode: <code>${esc(payload)}</code>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
          <button class="btn btn-forest" id="modalSimScanBtn">Simulasi Scan &rarr; Buka Produk</button>
          <button class="btn btn-outline" id="modalDownloadQrBtn">Unduh SVG</button>
          <button class="btn btn-outline" id="modalPrintQrBtn">Cetak</button>
        </div>
      </div>
    `);

    document.getElementById('modalSimScanBtn').addEventListener('click', () => {
      navigateToProductByQr(prod.kode_qr, true);
    });
    document.getElementById('modalDownloadQrBtn').addEventListener('click', () => {
      downloadProductQrSvg(prod.produk_id);
    });
    document.getElementById('modalPrintQrBtn').addEventListener('click', () => {
      window.print();
    });
  }

  async function startScannerCamera(boxEl, statusEl) {
    stopScannerCamera();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      statusEl.textContent = 'Browser ini tidak mendukung akses kamera. Gunakan input scan cepat atau upload gambar QR.';
      return;
    }

    try {
      statusEl.textContent = 'Meminta izin kamera...';
      scannerStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });

      boxEl.innerHTML = `
        <video id="qrCameraVideo" class="scanner-video" autoplay playsinline muted></video>
        <div class="scanner-reticle"></div>
      `;
      const videoEl = document.getElementById('qrCameraVideo');
      videoEl.srcObject = scannerStream;
      await videoEl.play();

      if (!('BarcodeDetector' in global)) {
        statusEl.textContent = 'Kamera aktif, tetapi browser ini belum mendukung BarcodeDetector otomatis. Gunakan input kode QR atau tombol Simulasi Scan pada label produk.';
        return;
      }

      const detector = new global.BarcodeDetector({ formats: ['qr_code'] });
      statusEl.textContent = 'Arahkan kamera ke QR Code produk ThriftHub...';

      const tick = async () => {
        if (!scannerStream || !document.getElementById('qrCameraVideo')) return;
        try {
          if (videoEl.readyState >= 2) {
            const codes = await detector.detect(videoEl);
            if (codes && codes.length > 0) {
              const raw = codes[0].rawValue;
              if (Store.findProdukByQr(raw)) {
                navigateToProductByQr(raw, true);
                return;
              }
              statusEl.textContent = `QR terbaca (${raw}), tetapi tidak cocok dengan kode produk ThriftHub.`;
            }
          }
        } catch (_err) {
          // Lanjutkan frame berikutnya
        }
        scannerTimer = setTimeout(tick, 220);
      };
      tick();
    } catch (err) {
      statusEl.textContent = `Gagal membuka kamera: ${err.message}. Gunakan input scan manual atau klik Simulasi Scan.`;
    }
  }

  async function handleQrImageUpload(file, statusEl) {
    if (!file) return;
    if ('BarcodeDetector' in global) {
      try {
        const bitmap = await createImageBitmap(file);
        const detector = new global.BarcodeDetector({ formats: ['qr_code'] });
        const codes = await detector.detect(bitmap);
        if (codes && codes.length > 0) {
          navigateToProductByQr(codes[0].rawValue, true);
          return;
        }
        statusEl.textContent = 'Tidak ada QR Code yang terdeteksi pada gambar tersebut.';
        return;
      } catch (_err) {
        // Fallback ke pengecekan nama file bila decode gambar gagal
      }
    }
    const match = file.name.match(/(QR-TH-\d+)/i);
    if (match && Store.findProdukByQr(match[1])) {
      navigateToProductByQr(match[1], true);
      return;
    }
    statusEl.textContent = 'Browser tidak mendukung decode gambar QR secara langsung. Gunakan input kode QR atau kamera di Chrome/Edge.';
  }

  function renderQrStudio(container) {
    const { state, esc, formatRp } = UI;
    const db = Store.getDb();
    const term = state.qrSearch.trim().toLowerCase();
    const products = db.produk.filter((p) => {
      if (state.qrStatusFilter !== 'ALL' && p.status_produk !== state.qrStatusFilter) return false;
      if (term && !p.kode_qr.toLowerCase().includes(term) && !p.nama_produk.toLowerCase().includes(term)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="grid-2 no-print">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Scanner QR Produk</h2>
              <p class="card-subtitle">Scan via kamera, scanner fisik, upload gambar QR, atau ketik kode untuk langsung masuk ke produk</p>
            </div>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:14px">
            <form id="qrDirectScanForm" style="display:flex;gap:8px">
              <input
                id="qrDirectScanInput"
                class="text-input"
                type="text"
                placeholder="Scan / ketik QR-TH-001 atau URL ?qr=QR-TH-001..."
                autocomplete="off"
              />
              <button class="btn btn-primary" type="submit">Buka Produk</button>
            </form>

            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn btn-forest btn-sm" id="startCameraBtn">Buka Kamera Scan</button>
              <button class="btn btn-outline btn-sm" id="stopCameraBtn">Matikan Kamera</button>
              <label class="btn btn-outline btn-sm" style="cursor:pointer">
                Upload Gambar QR
                <input id="qrFileUpload" type="file" accept="image/*" style="display:none" />
              </label>
            </div>

            <div class="scanner-box" id="scannerPreviewBox">
              <div style="padding:20px;text-align:center">
                <div style="font-weight:600">Preview Kamera Scanner</div>
                <div class="muted-text" style="color:#a9b6ab;margin-top:4px">Klik "Buka Kamera Scan" atau klik "Simulasi Scan" pada kartu produk di bawah.</div>
              </div>
            </div>
            <div class="muted-text" id="scannerStatusText">Siap memindai kode QR produk ThriftHub.</div>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Pengaturan &amp; Cetak Label QR</h2>
              <p class="card-subtitle">Setiap produk memiliki label QR unik sesuai kolom <code>produk.kode_qr</code></p>
            </div>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:12px">
            <div class="field">
              <label for="qrPayloadModeSelect">Format Data di Dalam QR Code</label>
              <select id="qrPayloadModeSelect" class="select-input">
                <option value="auto" ${state.qrPayloadMode === 'auto' ? 'selected' : ''}>Otomatis (URL saat http://, Kode QR saat file://)</option>
                <option value="code" ${state.qrPayloadMode === 'code' ? 'selected' : ''}>Kode QR Saja (contoh: QR-TH-001)</option>
                <option value="url" ${state.qrPayloadMode === 'url' ? 'selected' : ''}>URL Langsung (?qr=QR-TH-001)</option>
              </select>
            </div>
            <div class="banner banner-forest" style="padding:12px 14px">
              <div style="font-size:12.5px">
                <strong>Akses Cepat via URL:</strong><br/>
                Menambahkan <code>?qr=QR-TH-001</code> atau <code>#qr=QR-TH-001</code> pada alamat web akan langsung membuka detail produk tersebut.
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn btn-primary" id="printAllQrBtn">Cetak Semua Label QR (${products.length})</button>
            </div>
          </div>
        </section>
      </div>

      <div class="filter-bar no-print">
        <div class="field grow-2">
          <label for="qrFilterSearch">Cari Produk / Kode QR</label>
          <input id="qrFilterSearch" class="text-input" type="text" placeholder="Ketik QR-TH-... atau nama produk" value="${esc(state.qrSearch)}" />
        </div>
        <div class="field">
          <label for="qrFilterStatus">Status Produk</label>
          <select id="qrFilterStatus" class="select-input">
            <option value="ALL" ${state.qrStatusFilter === 'ALL' ? 'selected' : ''}>Semua Status</option>
            <option value="TERSEDIA" ${state.qrStatusFilter === 'TERSEDIA' ? 'selected' : ''}>TERSEDIA</option>
            <option value="TERJUAL" ${state.qrStatusFilter === 'TERJUAL' ? 'selected' : ''}>TERJUAL</option>
          </select>
        </div>
      </div>

      <div class="qr-grid">
        ${products.length ? products.map((p) => {
          const kat = Store.findKategori(p.kategori_id);
          const totStok = Store.getTotalStokProduk(p.produk_id);
          return `
            <article class="qr-hangtag">
              <div class="qr-hangtag-brand">
                <span>THRIFTHUB</span>
                <span>${esc(p.kode_qr)}</span>
              </div>
              <div class="qr-frame" title="Scan untuk buka ${esc(p.nama_produk)}">
                ${buildQrSvg(p.kode_qr, 152)}
              </div>
              <div style="width:100%">
                <div style="font-weight:700;font-size:14.5px;line-height:1.3">${esc(p.nama_produk)}</div>
                <div class="muted-text" style="margin-top:3px">${esc(kat ? kat.nama_kategori : '-')} &bull; Size ${esc(p.ukuran)}</div>
                <div class="muted-text">${esc(p.kondisi)} &bull; Stok: ${totStok}</div>
                <div class="price" style="font-size:18px;margin-top:6px">${formatRp(p.harga_jual)}</div>
              </div>
              <div style="display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap">
                <span class="badge ${p.status_produk === 'TERSEDIA' ? 'badge-green' : 'badge-neutral'}">${esc(p.status_produk)}</span>
              </div>
              <div class="no-print" style="display:flex;gap:6px;width:100%;margin-top:4px">
                <button class="btn btn-forest btn-sm" style="flex:1" data-sim-scan="${esc(p.kode_qr)}">
                  Simulasi Scan
                </button>
                <button class="btn btn-outline btn-sm" data-dl-qr="${p.produk_id}" title="Unduh file SVG">
                  SVG
                </button>
              </div>
            </article>
          `;
        }).join('') : '<div class="card empty-state" style="grid-column:1/-1">Tidak ada label produk yang cocok.</div>'}
      </div>
    `;

    const statusEl = document.getElementById('scannerStatusText');
    const previewBox = document.getElementById('scannerPreviewBox');

    document.getElementById('qrDirectScanForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('qrDirectScanInput').value;
      navigateToProductByQr(val, true);
    });

    document.getElementById('startCameraBtn').addEventListener('click', () => {
      startScannerCamera(previewBox, statusEl);
    });

    document.getElementById('stopCameraBtn').addEventListener('click', () => {
      stopScannerCamera();
      previewBox.innerHTML = `
        <div style="padding:20px;text-align:center">
          <div style="font-weight:600">Kamera Dimatikan</div>
          <div class="muted-text" style="color:#a9b6ab;margin-top:4px">Klik "Buka Kamera Scan" untuk memindai ulang.</div>
        </div>
      `;
      statusEl.textContent = 'Kamera scanner dimatikan.';
    });

    document.getElementById('qrFileUpload').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      handleQrImageUpload(file, statusEl);
    });

    document.getElementById('qrPayloadModeSelect').addEventListener('change', (e) => {
      state.qrPayloadMode = e.target.value;
      renderQrStudio(container);
    });

    document.getElementById('printAllQrBtn').addEventListener('click', () => {
      window.print();
    });

    document.getElementById('qrFilterSearch').addEventListener('input', (e) => {
      state.qrSearch = e.target.value;
      renderQrStudio(container);
      const inp = document.getElementById('qrFilterSearch');
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    });

    document.getElementById('qrFilterStatus').addEventListener('change', (e) => {
      state.qrStatusFilter = e.target.value;
      renderQrStudio(container);
    });

    container.querySelectorAll('[data-sim-scan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigateToProductByQr(btn.dataset.simScan, true);
      });
    });

    container.querySelectorAll('[data-dl-qr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        downloadProductQrSvg(Number(btn.dataset.dlQr));
      });
    });
  }

  function renderProductDetail(container) {
    const { state, esc, formatRp, getActiveRoleName, showToast } = UI;
    const db = Store.getDb();
    const role = getActiveRoleName();
    const prod = Store.findProduk(state.selectedProductId) || db.produk[0];
    if (!prod) {
      container.innerHTML = '<div class="card empty-state">Produk tidak ditemukan.</div>';
      return;
    }

    const kat = Store.findKategori(prod.kategori_id);
    const ks = prod.konsinyasi_id ? Store.findKonsinyasi(prod.konsinyasi_id) : null;
    const mitra = ks ? Store.findPengguna(ks.mitra_id) : null;
    const stokRows = Store.getStokListProduk(prod.produk_id);
    const totalStok = Store.getTotalStokProduk(prod.produk_id);
    const q4 = Store.runQuery4();
    const isPremium = q4.rows.some((r) => r.produk_id === prod.produk_id);

    const mutasiRows = Store.runQuery6().filter((m) => m.kode_qr === prod.kode_qr);
    const trxDetails = db.detail_transaksi
      .filter((d) => d.produk_id === prod.produk_id)
      .map((d) => {
        const t = db.transaksi.find((tr) => tr.transaksi_id === d.transaksi_id);
        const l = t ? Store.findLokasi(t.lokasi_id) : null;
        return { ...d, trx: t, lokasi: l };
      });

    const scanBanner = state.lastScannedQr === prod.kode_qr
      ? `
        <div class="banner banner-forest no-print">
          <div>
            <strong>Hasil Scan QR: <code>${esc(prod.kode_qr)}</code></strong>
            <div class="muted-text">Anda langsung diarahkan ke halaman detail produk <strong>${esc(prod.nama_produk)}</strong>.</div>
          </div>
          <button class="btn btn-outline btn-sm" id="scanAnotherBtn">Scan QR Lain</button>
        </div>
      `
      : '';

    container.innerHTML = `
      ${scanBanner}

      <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-outline btn-sm" id="backToStorefrontBtn">&larr; Etalase Produk</button>
        <button class="btn btn-outline btn-sm" id="backToQrStudioBtn">Galeri Label QR &amp; Scanner</button>
      </div>

      <div class="detail-hero">
        <section class="card">
          <div class="card-header">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="qr-chip">${esc(prod.kode_qr)}</span>
              ${isPremium ? '<span class="badge badge-amber">Kurasi Premium</span>' : ''}
              <span class="badge ${prod.status_produk === 'TERSEDIA' ? 'badge-green' : 'badge-neutral'}">${esc(prod.status_produk)}</span>
            </div>
            <span class="price">${formatRp(prod.harga_jual)}</span>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:16px">
            <div>
              <h2 style="font-family:var(--font-serif);font-size:24px;line-height:1.25">${esc(prod.nama_produk)}</h2>
              <p class="muted-text" style="margin-top:4px">Kategori: <strong>${esc(kat ? kat.nama_kategori : '-')}</strong></p>
            </div>

            <div class="grid-2" style="gap:10px">
              <div class="card" style="padding:12px">
                <div class="summary-line"><span class="muted-text">Ukuran</span><strong>${esc(prod.ukuran)}</strong></div>
                <div class="summary-line"><span class="muted-text">Kondisi</span><strong>${esc(prod.kondisi)}</strong></div>
                <div class="summary-line"><span class="muted-text">Total Stok</span><strong>${totalStok} unit</strong></div>
              </div>
              <div class="card" style="padding:12px">
                <div class="summary-line"><span class="muted-text">Kepemilikan</span><strong>${mitra ? 'Konsinyasi Mitra' : 'Stok Milik Toko'}</strong></div>
                <div class="summary-line"><span class="muted-text">Mitra</span><span>${mitra ? esc(mitra.nama) : '-'}</span></div>
                <div class="summary-line"><span class="muted-text">Komisi Toko</span><span>${ks ? `${Number(ks.persen_komisi_toko).toFixed(2)}%` : '-'}</span></div>
              </div>
            </div>

            <div class="card">
              <div class="card-header">
                <h3 class="card-title">Ketersediaan Stok per Cabang / Gudang (<code>stok_produk</code>)</h3>
              </div>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Lokasi</th>
                      <th>Tipe</th>
                      <th class="text-right">Stok</th>
                      <th class="no-print">Aksi Cepat</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${stokRows.length ? stokRows.map((s) => {
                      const canAddOnline = prod.status_produk === 'TERSEDIA' && s.jumlah_stok > 0;
                      const canAddPos = canAddOnline && s.lokasi && s.lokasi.tipe_lokasi === 'TOKO' && role !== 'PEMBELI';
                      return `
                        <tr>
                          <td><strong>${esc(s.lokasi ? s.lokasi.nama_lokasi : '-')}</strong><div class="muted-text">${esc(s.lokasi ? s.lokasi.alamat : '')}</div></td>
                          <td><span class="badge ${s.lokasi && s.lokasi.tipe_lokasi === 'GUDANG' ? 'badge-slate' : 'badge-green'}">${esc(s.lokasi ? s.lokasi.tipe_lokasi : '-')}</span></td>
                          <td class="text-right"><strong>${s.jumlah_stok}</strong></td>
                          <td class="no-print">
                            ${canAddOnline ? `
                              <div style="display:flex;gap:6px;flex-wrap:wrap">
                                <button class="btn btn-primary btn-sm" data-detail-online="${s.lokasi_id}">+ Keranjang Online</button>
                                ${canAddPos ? `<button class="btn btn-forest btn-sm" data-detail-pos="${s.lokasi_id}">+ Kasir POS</button>` : ''}
                              </div>
                            ` : '<span class="muted-text">Kosong</span>'}
                          </td>
                        </tr>
                      `;
                    }).join('') : '<tr><td colspan="4" class="empty-state">Belum ada catatan stok lokasi.</td></tr>'}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section class="qr-hangtag" style="width:100%">
          <div class="qr-hangtag-brand">
            <span>HANG-TAG QR PRODUK</span>
            <span>${esc(prod.kode_qr)}</span>
          </div>
          <div class="qr-frame">${buildQrSvg(prod.kode_qr, 210)}</div>
          <div style="width:100%">
            <div style="font-weight:700;font-size:15px">${esc(prod.nama_produk)}</div>
            <div class="muted-text">Size ${esc(prod.ukuran)} &bull; ${esc(prod.kondisi)}</div>
            <div class="price" style="margin-top:6px">${formatRp(prod.harga_jual)}</div>
            <div class="muted-text" style="margin-top:6px;word-break:break-all">
              Payload: <code>${esc(getQrPayload(prod.kode_qr))}</code>
            </div>
          </div>
          <div class="no-print" style="display:flex;gap:8px;width:100%">
            <button class="btn btn-outline btn-sm" style="flex:1" id="detailDownloadQrBtn">Unduh SVG</button>
            <button class="btn btn-outline btn-sm" style="flex:1" id="detailPrintQrBtn">Cetak Label</button>
          </div>
        </section>
      </div>

      <div class="grid-2 no-print">
        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Jejak Mutasi Produk (<code>mutasi_stok</code>)</h3>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Asal</th>
                  <th>Tujuan</th>
                  <th>Petugas</th>
                  <th class="text-right">Qty</th>
                </tr>
              </thead>
              <tbody>
                ${mutasiRows.length ? mutasiRows.map((m) => `
                  <tr>
                    <td class="mono">${esc(m.tanggal_mutasi)}</td>
                    <td>${esc(m.lokasi_asal)}</td>
                    <td><strong>${esc(m.lokasi_tujuan)}</strong></td>
                    <td>${esc(m.petugas_gudang)}</td>
                    <td class="text-right">${m.jumlah}</td>
                  </tr>
                `).join('') : '<tr><td colspan="5" class="empty-state">Belum ada log mutasi untuk produk ini.</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Riwayat Penjualan Produk (<code>detail_transaksi</code>)</h3>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kode Transaksi</th>
                  <th>Kanal</th>
                  <th>Lokasi</th>
                  <th class="text-right">Subtotal</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${trxDetails.length ? trxDetails.map((d) => `
                  <tr>
                    <td><code>${esc(d.trx ? d.trx.kode_transaksi : '-')}</code></td>
                    <td><span class="badge ${d.trx && d.trx.kanal === 'POS' ? 'badge-slate' : 'badge-rust'}">${esc(d.trx ? d.trx.kanal : '-')}</span></td>
                    <td>${esc(d.lokasi ? d.lokasi.nama_lokasi : '-')}</td>
                    <td class="text-right">${formatRp(d.subtotal)}</td>
                    <td><span class="badge ${d.trx && d.trx.status_pembayaran === 'LUNAS' ? 'badge-green' : 'badge-amber'}">${esc(d.trx ? d.trx.status_pembayaran : '-')}</span></td>
                  </tr>
                `).join('') : '<tr><td colspan="5" class="empty-state">Produk ini belum pernah masuk transaksi (Dead-Stock).</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;

    const scanAnotherBtn = document.getElementById('scanAnotherBtn');
    if (scanAnotherBtn) {
      scanAnotherBtn.addEventListener('click', () => {
        state.activeView = 'qrStudio';
        UI.renderAll();
      });
    }

    document.getElementById('backToStorefrontBtn').addEventListener('click', () => {
      state.activeView = 'storefront';
      UI.renderAll();
    });
    document.getElementById('backToQrStudioBtn').addEventListener('click', () => {
      state.activeView = 'qrStudio';
      UI.renderAll();
    });
    document.getElementById('detailDownloadQrBtn').addEventListener('click', () => {
      downloadProductQrSvg(prod.produk_id);
    });
    document.getElementById('detailPrintQrBtn').addEventListener('click', () => {
      window.print();
    });

    container.querySelectorAll('[data-detail-online]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Features.addToOnlineCart(prod.produk_id, Number(btn.dataset.detailOnline));
      });
    });

    container.querySelectorAll('[data-detail-pos]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const locId = Number(btn.dataset.detailPos);
        const stok = Store.getStokDiLokasi(prod.produk_id, locId);
        if (state.posLokasiId !== locId) {
          state.posLokasiId = locId;
          state.posCart = [];
        }
        Features.addPosItem(prod.produk_id, stok);
        state.activeView = 'pos';
        showToast(`"${prod.nama_produk}" ditambahkan ke struk POS.`);
        UI.renderAll();
      });
    });
  }

  Features.qrStudio = renderQrStudio;
  Features.productDetail = renderProductDetail;
  Features.openProductQrModal = openProductQrModal;
  Features.openProductDetail = openProductDetail;
  Features.navigateToProductByQr = navigateToProductByQr;
  Features.stopScannerCamera = stopScannerCamera;
})(window);
