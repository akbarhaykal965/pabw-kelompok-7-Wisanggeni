<?php
declare(strict_types=1);

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/includes/security.php';

startSecureSession();
$pdo = getDbConnection();

$message = '';
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? null)) {
        $error = 'Token CSRF tidak valid.';
    } else {
        $action = $_POST['action'] ?? '';

        if ($action === 'create') {
            $kodeQr = trim((string) ($_POST['kode_qr'] ?? ''));
            $nama = trim((string) ($_POST['nama_produk'] ?? ''));
            $ukuran = trim((string) ($_POST['ukuran'] ?? ''));
            $kondisi = trim((string) ($_POST['kondisi'] ?? ''));
            $harga = (float) ($_POST['harga_jual'] ?? 0);
            $kategoriId = (int) ($_POST['kategori_id'] ?? 1);

            if ($kodeQr === '' || $nama === '' || $harga < 0) {
                $error = 'Kode QR, nama produk, dan harga valid wajib diisi.';
            } else {
                $stmt = $pdo->prepare(
                    'INSERT INTO produk (kode_qr, nama_produk, ukuran, kondisi, harga_jual, status_produk, kategori_id)
                     VALUES (:kode_qr, :nama_produk, :ukuran, :kondisi, :harga_jual, :status_produk, :kategori_id)'
                );
                $stmt->execute([
                    'kode_qr'       => $kodeQr,
                    'nama_produk'   => $nama,
                    'ukuran'        => $ukuran !== '' ? $ukuran : 'All Size',
                    'kondisi'       => $kondisi !== '' ? $kondisi : 'Grade A (95%)',
                    'harga_jual'    => $harga,
                    'status_produk' => 'TERSEDIA',
                    'kategori_id'   => $kategoriId,
                ]);
                $message = 'Produk berhasil ditambahkan.';
            }
        } elseif ($action === 'update') {
            $id = (int) ($_POST['produk_id'] ?? 0);
            $nama = trim((string) ($_POST['nama_produk'] ?? ''));
            $harga = (float) ($_POST['harga_jual'] ?? 0);
            $status = trim((string) ($_POST['status_produk'] ?? 'TERSEDIA'));

            $stmt = $pdo->prepare(
                'UPDATE produk SET nama_produk = :nama_produk, harga_jual = :harga_jual, status_produk = :status_produk
                 WHERE produk_id = :produk_id'
            );
            $stmt->execute([
                'nama_produk'   => $nama,
                'harga_jual'    => $harga,
                'status_produk' => $status,
                'produk_id'     => $id,
            ]);
            $message = 'Produk berhasil diperbarui.';
        } elseif ($action === 'delete') {
            $id = (int) ($_POST['produk_id'] ?? 0);
            try {
                $stmt = $pdo->prepare('DELETE FROM produk WHERE produk_id = :produk_id');
                $stmt->execute(['produk_id' => $id]);
                $message = 'Produk berhasil dihapus.';
            } catch (PDOException $ex) {
                $error = 'Produk tidak dapat dihapus karena masih terhubung dengan data transaksi/stok.';
            }
        }
    }
}

$kategoriList = $pdo->query('SELECT kategori_id, nama_kategori FROM kategori_produk ORDER BY kategori_id')->fetchAll();
$produkList = $pdo->query(
    'SELECT p.*, k.nama_kategori
     FROM produk p
     JOIN kategori_produk k ON k.kategori_id = p.kategori_id
     ORDER BY p.produk_id DESC'
)->fetchAll();
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CRUD Produk (PHP-PDO) — ThriftHub</title>
  <link rel="stylesheet" href="css/styles.css" />
</head>
<body style="padding: 1.5rem; max-width: 1080px; margin: 0 auto;">
  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
    <h1 style="margin: 0;">CRUD Produk (PHP 8.3 + MySQL PDO)</h1>
    <div>
      <a class="btn btn-outline btn-sm" href="api/produk.php" target="_blank">Lihat API JSON</a>
      <a class="btn btn-outline btn-sm" href="index.html">Kembali ke App</a>
    </div>
  </div>

  <?php if ($message !== ''): ?>
    <div style="padding: 0.75rem; background: #dcfce7; color: #166534; border-radius: 6px; margin-bottom: 1rem;"><?= e($message) ?></div>
  <?php endif; ?>
  <?php if ($error !== ''): ?>
    <div style="padding: 0.75rem; background: #fee2e2; color: #991b1b; border-radius: 6px; margin-bottom: 1rem;"><?= e($error) ?></div>
  <?php endif; ?>

  <div class="card" style="padding: 1rem; margin-bottom: 1.5rem;">
    <h2 style="margin-top: 0;">Tambah Produk Baru</h2>
    <form method="post" action="produk_crud.php" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.75rem;">
      <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>" />
      <input type="hidden" name="action" value="create" />
      <input name="kode_qr" placeholder="Kode QR (mis. QR-TH-009)" required />
      <input name="nama_produk" placeholder="Nama Produk" required />
      <input name="ukuran" placeholder="Ukuran (M/L/XL)" />
      <input name="kondisi" placeholder="Kondisi (Grade A)" />
      <input name="harga_jual" type="number" min="0" step="1000" placeholder="Harga Jual" required />
      <select name="kategori_id">
        <?php foreach ($kategoriList as $kat): ?>
          <option value="<?= (int) $kat['kategori_id'] ?>"><?= e($kat['nama_kategori']) ?></option>
        <?php endforeach; ?>
      </select>
      <button type="submit" class="btn btn-primary btn-sm">Simpan Produk</button>
    </form>
  </div>

  <div class="card" style="padding: 1rem; overflow-x: auto;">
    <table style="width: 100%; border-collapse: collapse;">
      <thead>
        <tr>
          <th>ID</th>
          <th>Kode QR</th>
          <th>Nama Produk</th>
          <th>Kategori</th>
          <th>Harga</th>
          <th>Status</th>
          <th>Aksi</th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($produkList as $row): ?>
          <tr>
            <td><?= (int) $row['produk_id'] ?></td>
            <td><code><?= e($row['kode_qr']) ?></code></td>
            <td><?= e($row['nama_produk']) ?></td>
            <td><?= e($row['nama_kategori']) ?></td>
            <td>Rp<?= number_format((float) $row['harga_jual'], 0, ',', '.') ?></td>
            <td><?= e($row['status_produk']) ?></td>
            <td style="white-space: nowrap;">
              <form method="post" action="produk_crud.php" style="display: inline;">
                <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>" />
                <input type="hidden" name="action" value="update" />
                <input type="hidden" name="produk_id" value="<?= (int) $row['produk_id'] ?>" />
                <input type="hidden" name="nama_produk" value="<?= e($row['nama_produk']) ?>" />
                <input type="hidden" name="harga_jual" value="<?= e((string) $row['harga_jual']) ?>" />
                <input type="hidden" name="status_produk" value="<?= $row['status_produk'] === 'TERSEDIA' ? 'TERJUAL' : 'TERSEDIA' ?>" />
                <button type="submit" class="btn btn-outline btn-sm">Toggle Status</button>
              </form>
              <form method="post" action="produk_crud.php" style="display: inline;" onsubmit="return confirm('Hapus produk ini?');">
                <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>" />
                <input type="hidden" name="action" value="delete" />
                <input type="hidden" name="produk_id" value="<?= (int) $row['produk_id'] ?>" />
                <button type="submit" class="btn btn-outline btn-sm">Hapus</button>
              </form>
            </td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</body>
</html>
