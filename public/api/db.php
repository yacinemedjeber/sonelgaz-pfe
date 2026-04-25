<?php
// db.php
require_once 'config.php';

// Setup headers for JSON responses and potential CORS
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    // Connect directly to the database defined in config
    $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4";
    $pdo = new PDO($dsn, DB_USER, DB_PASS);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

    // Helper to log admin activity
    function logActivity($pdo, $email, $action, $details, $type, $status = 'success') {
        try {
            $stmt = $pdo->prepare("INSERT INTO admin_logs (admin_email, action, details, type, status) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$email, $action, $details, $type, $status]);
        } catch (PDOException $e) {
            // Silently fail logging if table doesn't exist yet
        }
    }

} catch(PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Database connection failed", "details" => $e->getMessage()]);
    exit();
}
?>

