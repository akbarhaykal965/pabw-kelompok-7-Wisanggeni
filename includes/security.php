<?php
declare(strict_types=1);

const SESSION_IDLE_TIMEOUT_SECONDS = 1800; // 30 menit diam

/**
 * Memulai sesi aman dengan timeout 30 menit diam.
 */
function startSecureSession(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }

    if (isset($_SESSION['last_activity']) && (time() - (int) $_SESSION['last_activity']) > SESSION_IDLE_TIMEOUT_SECONDS) {
        session_unset();
        session_destroy();
        session_start();
        $_SESSION['flash_error'] = 'Sesi berakhir karena tidak ada aktivitas selama 30 menit.';
    }

    $_SESSION['last_activity'] = time();
}

/**
 * Escape output HTML untuk mencegah XSS.
 */
function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

/**
 * Mengambil atau membuat token CSRF pada sesi aktif.
 */
function csrfToken(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return (string) $_SESSION['csrf_token'];
}

/**
 * Memvalidasi token CSRF dari form POST.
 */
function verifyCsrfToken(?string $token): bool
{
    if (empty($_SESSION['csrf_token']) || empty($token)) {
        return false;
    }
    return hash_equals((string) $_SESSION['csrf_token'], $token);
}

/**
 * Memastikan pengguna sudah login dan memiliki salah satu peran yang diizinkan.
 *
 * @param string[] $allowedRoles
 */
function requireRole(array $allowedRoles = []): array
{
    if (empty($_SESSION['user'])) {
        header('Location: auth.php');
        exit;
    }

    $user = $_SESSION['user'];
    if ($allowedRoles !== [] && !in_array($user['nama_peran'], $allowedRoles, true)) {
        http_response_code(403);
        echo '<h1>403 Akses Ditolak</h1><p>Peran Anda (' . e($user['nama_peran']) . ') tidak memiliki izin ke halaman ini.</p>';
        exit;
    }

    return $user;
}
