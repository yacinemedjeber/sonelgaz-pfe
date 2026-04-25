<?php
require_once 'db.php';
header('Content-Type: application/json');



$request = json_decode(file_get_contents('php://input'), true);
$action = $_GET['action'] ?? '';

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $serviceType = $_GET['serviceType'] ?? 'electricity';
        $userId = intval($_GET['userId'] ?? 0);

        // استعلام ذكي يدمج النصائح مع حالة التكملة للمستخدم الحالي
        $sql = "SELECT t.*, 
                CASE WHEN utc.user_id IS NOT NULL THEN 1 ELSE 0 END as done
                FROM tips t
                LEFT JOIN user_tip_completions utc ON t.id = utc.tip_id AND utc.user_id = ?
                WHERE t.service_type = ?
                ORDER BY t.id ASC";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$userId, $serviceType]);
        $tips = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // تحويل القيمة done إلى boolean ليرتاح React في التعامل معها
        foreach ($tips as &$tip) {
            $tip['done'] = (bool)$tip['done'];
        }

        echo json_encode(["success" => true, "tips" => $tips]);
        exit;

    } elseif ($action === 'toggle' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $userId = $request['userId'] ?? 0;
        $tipId  = $request['tipId'] ?? 0;
        $done   = (bool)($request['done'] ?? false);

        if (!$userId || !$tipId) {
             echo json_encode(["success" => false, "message" => "Missing data", "debug" => $request]);
             exit;
        }

        if ($done) {
            $stmt = $pdo->prepare("REPLACE INTO user_tip_completions (user_id, tip_id) VALUES (?, ?)");
            $success = $stmt->execute([$userId, $tipId]);
        } else {
            $stmt = $pdo->prepare("DELETE FROM user_tip_completions WHERE user_id = ? AND tip_id = ?");
            $success = $stmt->execute([$userId, $tipId]);
        }
        
        echo json_encode(["success" => $success, "done" => $done]);

    } elseif ($action === 'completed' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        // Force integer conversion for the incoming userId
        $userId = isset($_GET['userId']) ? intval($_GET['userId']) : 0;
        
        if (!$userId) {
            echo json_encode(["success" => false, "completedTipIds" => [], "message" => "Invalid userId"]);
            exit;
        }
        
        $stmt = $pdo->prepare("SELECT tip_id FROM user_tip_completions WHERE user_id = ?");
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        echo json_encode([
            "success" => true, 
            "completedTipIds" => array_map('intval', $rows)
        ]);

    } elseif ($action === 'add' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        // Admin: add a new tip
        $stmt = $pdo->prepare("INSERT INTO tips (service_type, category, title_ar, title_fr, description_ar, description_fr, impact) VALUES (?,?,?,?,?,?,?)");
        $stmt->execute([
            $request['serviceType'],
            $request['category'],
            $request['titleAr'],
            $request['titleFr'],
            $request['descriptionAr'],
            $request['descriptionFr'],
            $request['impact'] ?? 'medium'
        ]);
        echo json_encode(["success" => true, "id" => $pdo->lastInsertId()]);

    } elseif ($action === 'delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $stmt = $pdo->prepare("DELETE FROM tips WHERE id = ?");
        $stmt->execute([$request['id']]);
        echo json_encode(["success" => true]);

    } else {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Invalid request"]);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "DB error: " . $e->getMessage()]);
}
?>
