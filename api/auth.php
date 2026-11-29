<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

function ensure_session(): void {
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_start();
    }
}

function current_user(): ?array {
    ensure_session();
    if (empty($_SESSION['user']) || !is_array($_SESSION['user'])) {
        return null;
    }
    return $_SESSION['user'];
}

function require_staff(): array {
    $user = current_user();
    if (!$user || !in_array(($user['role'] ?? ''), ['coop_staff', 'staff'], true)) {
        json_out(['error' => 'Staff access required'], 403);
    }
    return $user;
}

$isDirectEntry = realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === realpath(__FILE__);
if ($isDirectEntry) {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    switch ($method) {
        case 'GET':
            json_out(['user' => current_user()]);

        case 'POST':
            ensure_session();
            $input = json_decode(file_get_contents('php://input') ?: '{}', true) ?? [];
            if (($input['action'] ?? '') === 'logout') {
                $_SESSION = [];
                if (ini_get('session.use_cookies')) {
                    $params = session_get_cookie_params();
                    setcookie(
                        session_name(),
                        '',
                        time() - 42000,
                        $params['path'],
                        $params['domain'],
                        (bool)$params['secure'],
                        (bool)$params['httponly']
                    );
                }
                session_destroy();
                json_out(['logged_out' => true]);
            }

            $email = trim((string)($input['email'] ?? ''));
            $password = (string)($input['password'] ?? '');

            if ($email === '' || $password === '') {
                json_out(['error' => 'Email and password are required'], 400);
            }

            $stmt = db()->prepare(
                'SELECT id, full_name, full_name AS name, email, password_hash, role, barangay
                 FROM users
                 WHERE email = ?
                 LIMIT 1'
            );
            $stmt->execute([$email]);
            $user = $stmt->fetch();

            if (!$user || !password_verify($password, (string)$user['password_hash'])) {
                json_out(['error' => 'Invalid credentials'], 401);
            }

            unset($user['password_hash']);
            $_SESSION['user'] = $user;
            json_out(['user' => $user]);

        case 'DELETE':
            ensure_session();
            $_SESSION = [];
            session_destroy();
            json_out(['logged_out' => true]);

        default:
            json_out(['error' => 'Method not allowed'], 405);
    }
}