<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($method) {
    case 'GET':
        if ($id !== null) {
            if ($id <= 0) {
                json_out(['error' => 'Invalid feeder id'], 400);
            }
            $stmt = db()->prepare('SELECT id, name, barangays_served, created_at FROM feeders WHERE id = ?');
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if (!$row) {
                json_out(['error' => 'Feeder not found'], 404);
            }
            json_out($row);
        }

        $stmt = db()->query('SELECT id, name, barangays_served, created_at FROM feeders ORDER BY name ASC');
        json_out($stmt->fetchAll());

    case 'POST':
        require_staff();
        $input = json_decode(file_get_contents('php://input') ?: '{}', true) ?? [];
        $name = trim((string)($input['name'] ?? ''));
        $barangays = trim((string)($input['barangays_served'] ?? ''));

        if ($name === '' || $barangays === '') {
            json_out(['error' => 'Feeder name and barangays_served are required'], 400);
        }

        $stmt = db()->prepare('INSERT INTO feeders (name, barangays_served) VALUES (?, ?)');
        $stmt->execute([$name, $barangays]);
        json_out(['id' => (int)db()->lastInsertId(), 'created' => true], 201);

    case 'PUT':
        require_staff();
        if (!$id || $id <= 0) {
            json_out(['error' => 'Missing or invalid id'], 400);
        }
        $input = json_decode(file_get_contents('php://input') ?: '{}', true) ?? [];
        $name = trim((string)($input['name'] ?? ''));
        $barangays = trim((string)($input['barangays_served'] ?? ''));

        if ($name === '' || $barangays === '') {
            json_out(['error' => 'Feeder name and barangays_served are required'], 400);
        }

        $stmt = db()->prepare('UPDATE feeders SET name = ?, barangays_served = ? WHERE id = ?');
        $stmt->execute([$name, $barangays, $id]);
        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Feeder not found or no changes made'], 404);
        }
        json_out(['id' => $id, 'updated' => true]);

    case 'DELETE':
        require_staff();
        if (!$id || $id <= 0) {
            json_out(['error' => 'Missing or invalid id'], 400);
        }
        $stmt = db()->prepare('DELETE FROM feeders WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Feeder not found'], 404);
        }
        json_out(['deleted' => true, 'id' => $id]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}