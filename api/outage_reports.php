<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($method) {
    case 'GET':
        $user = current_user();
        $sql = 'SELECT r.id,
                       r.resident_id,
                       r.resident_id AS user_id,
                       u.full_name AS reporter_name,
                       u.full_name AS resident_name,
                       r.interruption_id,
                       r.barangay,
                       r.description,
                       r.description AS details,
                       r.status,
                       r.created_at
                FROM outage_reports r
                LEFT JOIN users u ON u.id = r.resident_id
                WHERE 1=1';
        $params = [];

        if ($user && ($user['role'] ?? '') === 'resident') {
            $sql .= ' AND r.resident_id = ?';
            $params[] = (int)$user['id'];
        }

        if (!empty($_GET['interruption_id'])) {
            $sql .= ' AND r.interruption_id = ?';
            $params[] = (int)$_GET['interruption_id'];
        }

        if (!empty($_GET['barangay'])) {
            $sql .= ' AND r.barangay = ?';
            $params[] = trim((string)$_GET['barangay']);
        }

        if (!empty($_GET['status'])) {
            $sql .= ' AND r.status = ?';
            $params[] = trim((string)$_GET['status']);
        }

        $sql .= ' ORDER BY r.created_at DESC, r.id DESC';
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        json_out($stmt->fetchAll());

    case 'POST':
        $user = current_user();
        if (!$user) {
            json_out(['error' => 'Authentication required to submit outage report'], 401);
        }

        $input = json_decode(file_get_contents('php://input') ?: '{}', true) ?? [];
        $barangay = trim((string)($input['barangay'] ?? ($user['barangay'] ?? '')));
        $description = trim((string)($input['description'] ?? ($input['details'] ?? '')));
        $interruptionId = isset($input['interruption_id']) && $input['interruption_id'] !== ''
            ? (int)$input['interruption_id']
            : null;
        $residentId = (int)$user['id'];

        if ($barangay === '' || $description === '') {
            json_out(['error' => 'barangay and description are required'], 400);
        }

        $status = 'open';
        if ($interruptionId === null) {
            $findStmt = db()->prepare(
                "SELECT i.id
                 FROM interruptions i
                 INNER JOIN feeders f ON f.id = i.feeder_id
                 WHERE i.status = 'ongoing'
                   AND LOWER(f.barangays_served) LIKE LOWER(?)
                 ORDER BY i.scheduled_date DESC, i.id DESC
                 LIMIT 1"
            );
            $findStmt->execute(['%' . $barangay . '%']);
            $matchedId = $findStmt->fetchColumn();
            if ($matchedId !== false) {
                $interruptionId = (int)$matchedId;
                $status = 'linked_to_interruption';
            }
        } else {
            $status = 'linked_to_interruption';
        }

        $stmt = db()->prepare(
            'INSERT INTO outage_reports (resident_id, interruption_id, barangay, description, status)
             VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([$residentId, $interruptionId, $barangay, $description, $status]);
        json_out([
            'id' => (int)db()->lastInsertId(),
            'interruption_id' => $interruptionId,
            'status' => $status,
            'created' => true,
        ], 201);

    case 'PUT':
        require_staff();
        if (!$id || $id <= 0) {
            json_out(['error' => 'Missing or invalid id'], 400);
        }
        $input = json_decode(file_get_contents('php://input') ?: '{}', true) ?? [];
        $status = trim((string)($input['status'] ?? 'open'));
        $rawDesc = $input['description'] ?? ($input['details'] ?? null);
        $description = $rawDesc !== null ? trim((string)$rawDesc) : null;
        $interruptionId = array_key_exists('interruption_id', $input)
            ? ($input['interruption_id'] !== null && $input['interruption_id'] !== '' ? (int)$input['interruption_id'] : null)
            : null;

        if ($description !== null) {
            $stmt = db()->prepare(
                'UPDATE outage_reports SET status = ?, description = ?, interruption_id = ? WHERE id = ?'
            );
            $stmt->execute([$status, $description, $interruptionId, $id]);
        } else {
            $stmt = db()->prepare('UPDATE outage_reports SET status = ? WHERE id = ?');
            $stmt->execute([$status, $id]);
        }

        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Outage report not found or no changes made'], 404);
        }

        json_out(['id' => $id, 'updated' => true]);

    case 'DELETE':
        require_staff();
        if (!$id || $id <= 0) {
            json_out(['error' => 'Missing or invalid id'], 400);
        }
        $stmt = db()->prepare('DELETE FROM outage_reports WHERE id = ?');
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Outage report not found'], 404);
        }

        json_out(['deleted' => true, 'id' => $id]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}