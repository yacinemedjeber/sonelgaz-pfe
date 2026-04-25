<?php
require 'db.php';

try {
    $stmt = $pdo->query("SELECT * FROM tariffs");
    $tariffs = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo "<html dir='rtl'><head><meta charset='UTF-8'><title>بيانات الشرائح</title></head><body>";
    echo "<h2 style='font-family: sans-serif; color: #1E88E5;'>قاعدة البيانات: جدول tariffs</h2>";
    echo "<pre style='background: #f4f4f4; padding: 15px; border-radius: 5px; direction: ltr; text-align: left; font-family: monospace; font-size: 14px;'>";
    
    foreach ($tariffs as &$row) {
        if (isset($row['tiers_json'])) {
            $row['tiers_json_decoded'] = json_decode($row['tiers_json'], true);
        }
    }
    
    echo json_encode($tariffs, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    echo "</pre>";
    echo "</body></html>";

} catch (PDOException $e) {
    echo "Error: " . $e->getMessage();
}
?>
