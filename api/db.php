<?php
declare(strict_types=1);

function load_config(): array {
    $server = __DIR__ . '/../../config.php';
    if (is_file($server)) {
        return require $server;
    }

    $local = __DIR__ . '/config.local.php';
    if (is_file($local)) {
        return require $local;
    }

    json_out(['error' => 'No database config. Copy api/config.local.example.php to api/config.local.php'], 500);
    return [];
}

function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $cfg = load_config();
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $cfg['host'] ?? '127.0.0.1',
        (int)($cfg['port'] ?? 3306),
        $cfg['dbname'] ?? 'kuryentealert_db'
    );

    try {
        $pdo = new PDO($dsn, $cfg['user'] ?? 'root', $cfg['pass'] ?? '', [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (Throwable $e) {
        json_out(['error' => 'Database connection failed: ' . $e->getMessage()], 500);
    }

    return $pdo;
}

if (!function_exists('json_out')) {
    function json_out(array $data, int $status = 200): never {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data);
        exit;
    }
}