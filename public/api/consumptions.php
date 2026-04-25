<?php
ini_set('display_errors', 0);
error_reporting(0);
ob_start();

require_once 'db.php';

ob_clean();
header('Content-Type: application/json; charset=utf-8');

// Ensure consumptions table exists with correct schema (now includes customerNumber and customerName)
try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS consumptions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customerNumber VARCHAR(50) DEFAULT NULL,
        customerName VARCHAR(255) DEFAULT NULL,
        meterNumber VARCHAR(50) NOT NULL,
        serviceType ENUM('electricity','gas') NOT NULL,
        date DATE NOT NULL,
        value DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_reading (meterNumber, serviceType, date)
    )");
    // Add columns if they don't exist yet (for existing installations)
    try { $pdo->exec("ALTER TABLE consumptions ADD COLUMN customerNumber VARCHAR(50) DEFAULT NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE consumptions ADD COLUMN customerName VARCHAR(255) DEFAULT NULL"); } catch (Exception $e) {}
} catch (PDOException $e) {}

$action = $_GET['action'] ?? '';

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $meterNumber    = $_GET['meterNumber'] ?? '';
        $customerNumber = $_GET['customerNumber'] ?? '';
        $serviceType    = $_GET['serviceType'] ?? '';

        if (empty($meterNumber) && empty($customerNumber)) {
            echo json_encode(["success" => false, "message" => "Meter number or customer number required"]);
            exit;
        }

        // Build dynamic query
        $conditions = [];
        $params = [];

        if (!empty($meterNumber)) {
            $conditions[] = "meterNumber = ?";
            $params[] = $meterNumber;
        }
        if (!empty($customerNumber)) {
            $conditions[] = "customerNumber = ?";
            $params[] = $customerNumber;
        }
        if (!empty($serviceType)) {
            $conditions[] = "serviceType = ?";
            $params[] = $serviceType;
        }

        $sql = "SELECT * FROM consumptions WHERE " . implode(" AND ", $conditions) . " ORDER BY date ASC";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        echo json_encode(["success" => true, "consumptions" => $stmt->fetchAll()]);

    } elseif ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'import') {
        $request = json_decode(file_get_contents('php://input'), true);
        $records = $request['records'] ?? [];

        if (empty($records)) {
            echo json_encode(["success" => false, "message" => "No records to import"]);
            exit;
        }

        $pdo->beginTransaction();

        // Upsert: update value and name if same reading already exists
        $stmt = $pdo->prepare(
            "INSERT INTO consumptions (customerNumber, customerName, meterNumber, serviceType, date, value)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE 
                value = VALUES(value), 
                customerNumber = VALUES(customerNumber),
                customerName = VALUES(customerName)"
        );

        $importedCount = 0;
        $errors = [];

        foreach ($records as $i => $r) {
            $customerNumber = trim($r['customerNumber'] ?? '');
            $customerName   = trim($r['customerName'] ?? '');
            $meterNumber    = trim($r['meterNumber'] ?? '');
            $serviceType    = strtolower(trim($r['serviceType'] ?? ''));
            $dateRaw        = trim($r['date'] ?? '');
            $value          = floatval($r['value'] ?? 0);
            $rowNum         = $i + 2; // +2 because row 1 is header

            // Validate required fields
            if (empty($meterNumber)) {
                $errors[] = "Row $rowNum: Missing meter number (MeterNumber)";
                continue;
            }
            if (!in_array($serviceType, ['electricity', 'gas'])) {
                $errors[] = "Row $rowNum: ServiceType must be 'electricity' or 'gas', got '$serviceType'";
                continue;
            }

            // Convert date DD/MM/YYYY → YYYY-MM-DD
            if (preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/', $dateRaw, $m)) {
                $date = $m[3] . '-' . str_pad($m[2], 2, '0', STR_PAD_LEFT) . '-' . str_pad($m[1], 2, '0', STR_PAD_LEFT);
            } else {
                $errors[] = "Row $rowNum: Date '$dateRaw' is invalid. Expected DD/MM/YYYY";
                continue;
            }

            if ($value < 0) {
                $errors[] = "Row $rowNum: Negative value ($value) is not allowed";
                continue;
            }

            $stmt->execute([$customerNumber ?: null, $customerName ?: null, $meterNumber, $serviceType, $date, $value]);
            $importedCount++;
        }


        $pdo->commit();

        $adminEmail = $request['adminEmail'] ?? 'admin@sonelgaz.dz';
        $logMsg = $isRTL ? "استيراد $importedCount قراءة جديدة" : "Import de $importedCount lectures CSV";
        if (count($errors) > 0) $logMsg .= " (" . count($errors) . " " . ($isRTL ? "خطأ" : "erreurs") . ")";
        
        logActivity($pdo, $adminEmail, $logMsg, "تم استيراد الملف بنجاح. عدد السجلات: $importedCount", 'import', 'success');

        echo json_encode([
            "success"       => true,
            "importedCount" => $importedCount,
            "skippedCount"  => count($errors),
            "errors"        => $errors
        ]);
    }
} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
}
?>
