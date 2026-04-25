<?php
/**
 * notifications.php
 * Handles user notifications and broadcasts.
 */

require_once 'db.php';
header('Content-Type: application/json');

$request = json_decode(file_get_contents('php://input'), true);
$action = $_GET['action'] ?? '';

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // Fetch notifications for a user (includes global ones)
        $userId = $_GET['userId'] ?? null;
        
        if ($userId) {
            // Fetch personal + global notifications
            $stmt = $pdo->prepare("SELECT * FROM notifications WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT 50");
            $stmt->execute([$userId]);
        } else {
            // General fetch (admin or public broadcasts)
            $stmt = $pdo->query("SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50");
        }
        
        $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(["success" => true, "notifications" => $notifications]);

    } elseif ($action === 'read' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        // Mark notification as read
        $id = $request['id'] ?? '';
        if (!$id) {
            echo json_encode(["success" => false, "message" => "Missing notification ID"]);
            exit;
        }

        $stmt = $pdo->prepare("UPDATE notifications SET is_read = 1 WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(["success" => true]);

    } elseif ($action === 'send' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        // Send a new notification (Admin action)
        $userId = $request['user_id'] ?? null; // Can be NULL for broadcast
        $titleAr = $request['title_ar'] ?? '';
        $titleFr = $request['title_fr'] ?? '';
        $messageAr = $request['message_ar'] ?? '';
        $messageFr = $request['message_fr'] ?? '';
        $type = $request['type'] ?? 'info';

        if (empty($titleAr) || empty($messageAr)) {
            echo json_encode(["success" => false, "message" => "Title and message are required"]);
            exit;
        }

        $stmt = $pdo->prepare("INSERT INTO notifications (user_id, title_ar, title_fr, message_ar, message_fr, type) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$userId, $titleAr, $titleFr, $messageAr, $messageFr, $type]);

        echo json_encode(["success" => true, "id" => $pdo->lastInsertId()]);

    } else {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Invalid request"]);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
}
?>
