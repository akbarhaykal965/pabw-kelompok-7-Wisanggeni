<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/db.php';

header('Content-Type: application/json; charset=utf-8');

try {
    $pdo = getDbConnection();
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        if (!empty($_GET['kode_qr'])) {
            $stmt = $pdo->prepare(
                'SELECT p.produk_id, p.kode_qr, p.nama_produk, p.ukuran, p.kondisi, p.harga_jual, p.status_produk,
                        k.nama_kategori, COALESCE(SUM(s.jumlah_stok), 0) AS total_stok
                 FROM produk p
                 JOIN kategori_produk k ON k.kategori_id = p.kategori_id
                 LEFT JOIN stok_produk s ON s.produk_id = p.produk_id
                 WHERE p.kode_qr = :kode_qr
                 GROUP BY p.produk_id'
            );
            $stmt->execute(['kode_qr' => trim((string) $_GET['kode_qr'])]);
            $item = $stmt->fetch();

            if (!$item) {
                http_response_code(404);
                echo json_encode(['status' => 'error', 'message' => 'Produk tidak ditemukan'], JSON_PRETTY_PRINT);
                exit;
            }

            echo json_encode(['status' => 'ok', 'data' => $item], JSON_PRETTY_PRINT);
            exit;
        }

        $stmt = $pdo->query(
            'SELECT p.produk_id, p.kode_qr, p.nama_produk, p.ukuran, p.kondisi, p.harga_jual, p.status_produk,
                    k.nama_kategori, COALESCE(SUM(s.jumlah_stok), 0) AS total_stok
             FROM produk p
             JOIN kategori_produk k ON k.kategori_id = p.kategori_id
             LEFT JOIN stok_produk s ON s.produk_id = p.produk_id
             GROUP BY p.produk_id
             ORDER BY p.produk_id ASC'
        );
        $items = $stmt->fetchAll();

        echo json_encode([
            'status' => 'ok',
            'count'  => count($items),
            'data'   => $items,
        ], JSON_PRETTY_PRINT);
        exit;
    }

    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method tidak diizinkan'], JSON_PRETTY_PRINT);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Kesalahan server database'], JSON_PRETTY_PRINT);
}
