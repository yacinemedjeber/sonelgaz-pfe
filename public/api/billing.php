<?php
require_once 'db.php';
header('Content-Type: application/json; charset=utf-8');

// PHPMailer setup
$mailerDir = __DIR__ . '/PHPMailer';
if (file_exists($mailerDir . '/PHPMailer.php')) {
    require_once $mailerDir . '/Exception.php';
    require_once $mailerDir . '/PHPMailer.php';
    require_once $mailerDir . '/SMTP.php';
}

function calculateTieredCost($totalValue, $rawTiers, $fixedFee = 0, $taxRate = 0.19) {
    $tiers = json_decode($rawTiers, true);
    if (!$tiers) return 0;

    $remaining = $totalValue;
    $lowerBound = 0;
    $totalSubtotal = 0;

    foreach ($tiers as $tier) {
        // Parse range like "0 - 125 kWh" or "1001+"
        $range = $tier['range'] ?? '';
        $limit = 1000000; // Infinity default
        
        if (preg_match('/(\d+)\s*-\s*(\d+)/', $range, $matches)) {
            $limit = (int)$matches[2];
        } elseif (preg_match('/(\d+)\+/', $range, $matches)) {
            $limit = 1000000;
        }

        $tierCapacity = $limit - $lowerBound;
        $consumptionInTier = 0;

        if ($remaining > 0) {
            $consumptionInTier = ($tierCapacity > $remaining) ? $remaining : $tierCapacity;
            $remaining -= $consumptionInTier;
        }

        $price = (float)($tier['price'] ?? 0);
        $totalSubtotal += ($consumptionInTier * $price);
        $lowerBound = $limit;
    }

    $subtotalWithFee = $totalSubtotal + $fixedFee;
    return $subtotalWithFee + ($subtotalWithFee * $taxRate);
}

function sendBillEmail($email, $name, $billNumber, $amount, $period) {
    global $mailerDir;
    if (!file_exists($mailerDir . '/PHPMailer.php')) return false;

    $mail = new \PHPMailer\PHPMailer\PHPMailer(true);
    try {
        $mail->isSMTP();
        $mail->Host       = SMTP_HOST;
        $mail->SMTPAuth   = true;
        $mail->Username   = SMTP_USER;
        $mail->Password   = SMTP_PASS;
        $mail->SMTPSecure = \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port       = SMTP_PORT;
        $mail->SMTPOptions = ['ssl' => ['verify_peer' => false, 'verify_peer_name' => false, 'allow_self_signed' => true]];

        $mail->setFrom(SMTP_FROM_EMAIL, SMTP_FROM_NAME);
        $mail->addAddress($email, $name);
        $mail->isHTML(true);
        $mail->CharSet = 'UTF-8';
        $mail->Subject = "فاتورة جديدة صدرت – سونلغاز (#$billNumber)";
        
        $mail->Body = "
            <div dir='rtl' style='font-family:sans-serif;max-width:500px;margin:auto;padding:25px;border:1px solid #e2e8f0;border-radius:15px'>
                <h2 style='color:#008AC9;text-align:center'>فاتورة استهلاك الكهرباء والغاز</h2>
                <p>مرحباً <b>{$name}</b>،</p>
                <p>لقد صدرت فاتورتك الدورية الجديدة للفترة الواقعة في <b>{$period}</b>.</p>
                <div style='background:#f8fafc;padding:15px;border-radius:10px;margin:20px 0'>
                    <p style='margin:5px 0'><b>رقم الفاتورة:</b> {$billNumber}</p>
                    <p style='margin:5px 0'><b>المبلغ الإجمالي:</b> <span style='color:#008AC9;font-weight:bold'>".number_format($amount, 2)." دج</span></p>
                </div>
                <p>تعتبر هذه الفاتورة دورية كل 90 يوماً وتغطي كامل استهلاكك لتلك الفترة.</p>
                <hr style='border:0;border-top:1px solid #e2e8f0;margin:20px 0'>
                <p style='font-size:12px;color:#94a3b8;text-align:center'>هذه رسالة تلقائية، يرجى عدم الرد عليها.</p>
            </div>";

        $mail->send();
        return true;
    } catch (\Exception $e) {
        return false;
    }
}

$action = $_GET['action'] ?? '';
$userId = $_GET['userId'] ?? '';

if ($action === 'checkAndGenerate') {
    if (empty($userId)) {
        echo json_encode(["success" => false, "message" => "userId required"]);
        exit;
    }

    // Get User and their Meters
    $stmt = $pdo->prepare("SELECT u.name, u.email, m.* FROM users u JOIN meters m ON u.id = m.user_id WHERE u.id = ?");
    $stmt->execute([$userId]);
    $items = $stmt->fetchAll();

    $generatedCount = 0;
    
    // Get Tariffs
    $tStmt = $pdo->query("SELECT * FROM tariffs");
    $tariffs = [];
    foreach ($tStmt->fetchAll() as $t) {
        $tariffs[$t['service_type']] = $t;
    }

    foreach ($items as $m) {
        $lastBill = $m['last_bill_date'];
        if (!$lastBill) $lastBill = substr($m['created_at'], 0, 10);
        
        $diff = (time() - strtotime($lastBill)) / (60*60*24);
        
        if ($diff >= 90) {
            $periodEnd = date('Y-m-d');
            
            // Calculate consumption between $lastBill and $periodEnd
            $cStmt = $pdo->prepare("SELECT SUM(value) FROM consumptions WHERE meterNumber = ? AND date BETWEEN ? AND ?");
            $cStmt->execute([$m['meterNumber'], $lastBill, $periodEnd]);
            $totalConsumption = (float)$cStmt->fetchColumn();
            
            if ($totalConsumption > 0) {
                $tariff = $tariffs[$m['serviceType']] ?? null;
                if ($tariff) {
                    $billAmount = calculateTieredCost($totalConsumption, $tariff['tiers_json'], $tariff['fixed_fee'], $tariff['tax_rate']);
                    $billNumber = 'INV-' . strtoupper(substr(md5(uniqid()), 0, 8));

                    // Insert Bill
                    $ins = $pdo->prepare("INSERT INTO bills (meter_id, billNumber, period_start, period_end, consumptionValue, totalAmount, status) VALUES (?, ?, ?, ?, ?, ?, 'pending')");
                    $ins->execute([$m['id'], $billNumber, $lastBill, $periodEnd, $totalConsumption, $billAmount]);
                    
                    // Update Meter
                    $upd = $pdo->prepare("UPDATE meters SET last_bill_date = ? WHERE id = ?");
                    $upd->execute([$periodEnd, $m['id']]);

                    // Send Email
                    sendBillEmail($m['email'], $m['name'], $billNumber, $billAmount, "$lastBill - $periodEnd");
                    
                    $generatedCount++;
                }
            }
        }
    }

    echo json_encode(["success" => true, "billsGenerated" => $generatedCount]);
} elseif ($action === 'list') {
    // List bills for a user's meters
    $stmt = $pdo->prepare("SELECT b.*, m.meterNumber, m.serviceType FROM bills b JOIN meters m ON b.meter_id = m.id WHERE m.user_id = ? ORDER BY b.period_end DESC");
    $stmt->execute([$userId]);
    echo json_encode(["success" => true, "bills" => $stmt->fetchAll()]);
} else {
    echo json_encode(["success" => false, "message" => "Invalid action"]);
}
?>
