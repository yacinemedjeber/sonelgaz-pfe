<?php
require_once 'db.php';
header('Content-Type: application/json; charset=utf-8');

$request = json_decode(file_get_contents('php://input'), true);
$action = $_GET['action'] ?? '';
$userId = $request['userId'] ?? $_GET['userId'] ?? '';

if (empty($userId)) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "User ID required"]);
    exit;
}

if ($action === 'list') {
    $stmt = $pdo->prepare("SELECT * FROM meters WHERE user_id = ?");
    $stmt->execute([$userId]);
    echo json_encode(["success" => true, "meters" => $stmt->fetchAll()]);
} elseif ($action === 'add') {
    $meterNumber = $request['meterNumber'] ?? '';
    $customerNumber = $request['customerNumber'] ?? '';
    $serviceType = $request['serviceType'] ?? 'electricity';

    if (empty($meterNumber)) {
        echo json_encode(["success" => false, "message" => "Meter number required"]);
        exit;
    }

    try {
        $stmt = $pdo->prepare("INSERT INTO meters (user_id, meterNumber, customerNumber, serviceType, last_bill_date) VALUES (?, ?, ?, ?, ?)");
        // Set last_bill_date to 90 days ago to trigger first bill or today to start cycle
        $lastBillDate = date('Y-m-d'); 
        $stmt->execute([$userId, $meterNumber, $customerNumber, $serviceType, $lastBillDate]);
        echo json_encode(["success" => true, "meterId" => $pdo->lastInsertId()]);
    } catch (PDOException $e) {
        if ($e->getCode() == 23000) {
            echo json_encode(["success" => false, "message" => "Meter number already exists"]);
        } else {
            echo json_encode(["success" => false, "message" => "Database error"]);
        }
    }
} elseif ($action === 'remove') {
    $meterId = $request['meterId'] ?? '';
    if (empty($meterId)) {
        echo json_encode(["success" => false, "message" => "Meter ID required"]);
        exit;
    }
    $stmt = $pdo->prepare("DELETE FROM meters WHERE id = ? AND user_id = ?");
    $stmt->execute([$meterId, $userId]);
    echo json_encode(["success" => true]);
} else {
    echo json_encode(["success" => false, "message" => "Invalid action"]);
}
?>
