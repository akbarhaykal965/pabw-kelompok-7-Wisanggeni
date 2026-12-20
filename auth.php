<?php
declare(strict_types=1);

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/includes/security.php';

startSecureSession();

if (isset($_GET['action']) && $_GET['action'] === 'logout') {
    session_unset();
    session_destroy();
    header('Location: auth.php');
    exit;
}

$error = $_SESSION['flash_error'] ?? '';
unset($_SESSION['flash_error']);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? null)) {
        $error = 'Token CSRF tidak valid. Muat ulang halaman dan coba lagi.';
    } else {
        $email = trim((string) ($_POST['email'] ?? ''));
        $password = (string) ($_POST['password'] ?? '');

        if ($email === '' || $password === '') {
            $error = 'Email dan password wajib diisi.';
        } else {
            $pdo = getDbConnection();
            $stmt = $pdo->prepare(
                'SELECT u.pengguna_id, u.nama, u.email, u.password_hash, p.nama_peran
                 FROM pengguna u
                 JOIN peran p ON p.peran_id = u.peran_id
                 WHERE u.email = :email
                 LIMIT 1'
            );
            $stmt->execute(['email' => $email]);
            $user = $stmt->fetch();

            if ($user && password_verify($password, (string) $user['password_hash'])) {
                session_regenerate_id(true);
                $_SESSION['user'] = [
                    'pengguna_id' => (int) $user['pengguna_id'],
                    'nama'        => $user['nama'],
                    'email'       => $user['email'],
                    'nama_peran'  => $user['nama_peran'],
                ];
                header('Location: produk_crud.php');
                exit;
            }
            $error = 'Email atau password salah.';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Login PHP Native — ThriftHub</title>
  <link rel="stylesheet" href="css/styles.css" />
</head>
<body style="padding: 2rem; max-width: 480px; margin: 0 auto;">
  <div class="card" style="padding: 1.5rem;">
    <h1 style="margin-top: 0;">Login ThriftHub (PHP + PDO)</h1>
    <p>Masuk menggunakan akun dari tabel <code>pengguna</code>.</p>

    <?php if (!empty($_SESSION['user'])): ?>
      <p>Sudah login sebagai <strong><?= e($_SESSION['user']['nama']) ?></strong> (<?= e($_SESSION['user']['nama_peran']) ?>).</p>
      <p>
        <a class="btn btn-primary btn-sm" href="produk_crud.php">Buka CRUD Produk</a>
        <a class="btn btn-outline btn-sm" href="auth.php?action=logout">Logout</a>
      </p>
    <?php else: ?>
      <?php if ($error !== ''): ?>
        <div style="padding: 0.75rem; background: #fee2e2; color: #991b1b; border-radius: 6px; margin-bottom: 1rem;">
          <?= e($error) ?>
        </div>
      <?php endif; ?>

      <form method="post" action="auth.php">
        <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>" />
        <div style="margin-bottom: 1rem;">
          <label for="email">Email</label><br />
          <input id="email" name="email" type="email" required style="width: 100%; padding: 0.5rem;" placeholder="raka.admin@thrifthub.id" />
        </div>
        <div style="margin-bottom: 1rem;">
          <label for="password">Password</label><br />
          <input id="password" name="password" type="password" required style="width: 100%; padding: 0.5rem;" />
        </div>
        <button type="submit" class="btn btn-primary btn-sm">Masuk</button>
        <a href="index.html" class="btn btn-outline btn-sm">Kembali ke Demo App</a>
      </form>
    <?php endif; ?>
  </div>
</body>
</html>
