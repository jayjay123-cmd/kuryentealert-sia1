<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($method) {
    case 'GET':
        $sql = 'SELECT i.id, i.feeder_id, f.name AS feeder_name, f.barangays_served,
                       i.title, i.description, i.scheduled_date, i.status, i.created_at
                FROM interruptions i
                LEFT JOIN feeders f ON f.id = i.feeder_id
                WHERE 1=1';
        $params = [];

        if (!empty($_GET['feeder_id'])) {
            $sql .= ' AND i.feeder_id = ?';
            $params[] = (int)$_GET['feeder_id'];
        }

        if (!empty($_GET['barangay'])) {
            $sql .= ' AND f.barangays_served LIKE ?';
            $params[] = '%' . trim((string)$_GET['barangay']) . '%';
        }

        if (!empty($_GET['status'])) {
            $sql .= ' AND i.status = ?';
            $params[] = trim((string)$_GET['status']);
        }

        $scope = $_GET['scope'] ?? '';
        if ($scope === 'current_upcoming') {
            $sql .= ' AND i.scheduled_date >= CURDATE()';
        }

        $sql .= ' ORDER BY i.scheduled_date ASC, i.id DESC';
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        json_out($stmt->fetchAll());

    case 'POST':
        require_staff();
        $input = json_decode(file_get_contents('php://input') ?: '{}', true) ?? [];
        $feederId = (int)($input['feeder_id'] ?? 0);
        $title = trim((string)($input['title'] ?? ''));
        $description = trim((string)($input['description'] ?? ''));
        $scheduledDate = trim((string)($input['scheduled_date'] ?? ''));
        $status = trim((string)($input['status'] ?? 'scheduled'));

        if ($feederId <= 0 || $title === '' || $scheduledDate === '') {
            json_out(['error' => 'feeder_id, title, and scheduled_date are required'], 400);
        }

        $stmt = db()->prepare(
            'INSERT INTO interruptions (feeder_id, title, description, scheduled_date, status)
             VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([$feederId, $title, $description, $scheduledDate, $status]);
        json_out(['id' => (int)db()->lastInsertId(), 'created' => true], 201);

    case 'PUT':
        require_staff();
        if (!$id || $id <= 0) {
            json_out(['error' => 'Missing or invalid id'], 400);
        }
        $input = json_decode(file_get_contents('php://input') ?: '{}', true) ?? [];
        $feederId = (int)($input['feeder_id'] ?? 0);
        $title = trim((string)($input['title'] ?? ''));
        $description = trim((string)($input['description'] ?? ''));
        $scheduledDate = trim((string)($input['scheduled_date'] ?? ''));
        $status = trim((string)($input['status'] ?? 'scheduled'));

        if ($feederId <= 0 || $title === '' || $scheduledDate === '') {
            json_out(['error' => 'feeder_id, title, and scheduled_date are required'], 400);
        }

        $stmt = db()->prepare(
            'UPDATE interruptions
             SET feeder_id = ?, title = ?, description = ?, scheduled_date = ?, status = ?
             WHERE id = ?'
        );
        $stmt->execute([$feederId, $title, $description, $scheduledDate, $status, $id]);

        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Interruption not found or no changes made'], 404);
        }

        json_out(['id' => $id, 'updated' => true]);

    case 'DELETE':
        require_staff();
        if (!$id || $id <= 0) {
            json_out(['error' => 'Missing or invalid id'], 400);
        }
        $stmt = db()->prepare('DELETE FROM interruptions WHERE id = ?');
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Interruption not found'], 404);
        }

        json_out(['deleted' => true, 'id' => $id]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}