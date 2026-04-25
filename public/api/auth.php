<?php
// Suppress PHP notices/warnings that would corrupt JSON output
ini_set('display_errors', 0);
error_reporting(0);
ob_start();

require_once 'db.php';

// Clear any accidental output from db.php
ob_clean();

header('Content-Type: application/json; charset=utf-8');

$request = json_decode(file_get_contents('php://input'), true);
$action = $_GET['action'] ?? '';

if ($action === 'register') {
    $name = $request['name'] ?? '';
    $email = $request['email'] ?? '';
    $password = $request['password'] ?? '';
    $nin = $request['nin'] ?? '';
    $metersList = $request['meters'] ?? []; // Array of meters info

    // Ensure identity columns exist
    try { 
        // Fallback for older MariaDB/MySQL avoiding IF NOT EXISTS syntax errors which might crash PDO silently.
        try { $pdo->exec("ALTER TABLE users ADD COLUMN id_image VARCHAR(255) DEFAULT NULL"); } catch (Exception $e) {}
        try { $pdo->exec("ALTER TABLE users ADD COLUMN identity_status ENUM('not_submitted', 'pending', 'verified', 'rejected') DEFAULT 'not_submitted'"); } catch (Exception $e) {}
        try { $pdo->exec("ALTER TABLE users ADD COLUMN meterNumber VARCHAR(50) DEFAULT NULL"); } catch (Exception $e) {}
        try { $pdo->exec("ALTER TABLE users ADD COLUMN customerNumber VARCHAR(50) DEFAULT NULL"); } catch (Exception $e) {}
        try { $pdo->exec("ALTER TABLE users ADD COLUMN nin VARCHAR(50) DEFAULT NULL"); } catch (Exception $e) {}
    } catch (PDOException $e) {}

    if (empty($name) || empty($email) || empty($password)) {
        echo json_encode(["success" => false, "message" => "Missing required fields"]);
        exit;
    }

    $hash = password_hash($password, PASSWORD_BCRYPT);
    $idImage = $request['id_image'] ?? null; // سنرسل اسم الملف بعد رفعه

    try {
        $pdo->beginTransaction();
        
        $stmt = $pdo->prepare("INSERT INTO users (name, email, password_hash, nin, id_image, identity_status) VALUES (?, ?, ?, ?, ?, ?)");
        $status = $idImage ? 'pending' : 'not_submitted';
        $stmt->execute([$name, $email, $hash, $nin, $idImage, $status]);
        
        $userId = $pdo->lastInsertId();
        
        // Add Multiple Meters
        if (!empty($metersList) && is_array($metersList)) {
            $stmtM = $pdo->prepare("INSERT INTO meters (user_id, meterNumber, customerNumber, serviceType, isVerified) VALUES (?, ?, ?, ?, 0)");
            foreach ($metersList as $meter) {
                $mNum = $meter['meterNumber'] ?? '';
                $cNum = $meter['customerNumber'] ?? '';
                $sType = $meter['serviceType'] ?? 'electricity';
                
                if (!empty($mNum)) {
                    $stmtM->execute([$userId, $mNum, $cNum, $sType]);
                }
            }
        }

        $pdo->commit();
        
        // Fetch meters for the response
        $stmt = $pdo->prepare("SELECT * FROM meters WHERE user_id = ?");
        $stmt->execute([$userId]);
        $meters = $stmt->fetchAll();

        echo json_encode([
            "success" => true, 
            "user" => [
                "id" => (string)$userId,
                "email" => $email,
                "name" => $name,
                "role" => "user",
                "nin" => $nin,
                "identity_status" => $status,
                "meters" => $meters
            ]
        ]);
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        file_put_contents('debug.txt', date('[Y-m-d H:i:s] ') . "Register DB Error: " . $e->getMessage() . "\n", FILE_APPEND);
        if ($e->getCode() == 23000) {
            echo json_encode(["success" => false, "message" => "Email or Meter Number already exists"]);
        } else {
            echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
        }
    }
}

elseif ($action === 'getUserStatus') {
    $userId = $request['id'] ?? '';
    $stmt = $pdo->prepare("SELECT id, name, email, role, nin, identity_status, phone, address FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    if ($user) {
        // Fetch meters
        $stmt = $pdo->prepare("SELECT * FROM meters WHERE user_id = ?");
        $stmt->execute([$userId]);
        $user['meters'] = $stmt->fetchAll();

        // Include initials for the frontend
        $name_parts = explode(' ', $user['name']);
        $user['initials'] = (isset($name_parts[0][0]) ? strtoupper($name_parts[0][0]) : '') . (isset($name_parts[1][0]) ? strtoupper($name_parts[1][0]) : '');
        
        echo json_encode(["success" => true, "user" => $user]);
    } else {
        echo json_encode(["success" => false, "message" => "User not found"]);
    }
} elseif ($action === 'login') {
    $email = $request['email'] ?? '';
    $password = $request['password'] ?? '';

    $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if ($user && password_verify($password, $user['password_hash'])) {
        // Fetch meters
        $stmt = $pdo->prepare("SELECT * FROM meters WHERE user_id = ?");
        $stmt->execute([$user['id']]);
        $meters = $stmt->fetchAll();

        echo json_encode([
            "success" => true, 
            "user" => [
                "id" => (string)$user['id'],
                "email" => $user['email'],
                "name" => $user['name'],
                "role" => $user['role'],
                "nin" => $user['nin'],
                "identity_status" => $user['identity_status'],
                "phone" => $user['phone'],
                "address" => $user['address'],
                "meters" => $meters
            ]
        ]);
    } else {
        http_response_code(401);
        echo json_encode(["success" => false, "message" => "Invalid email or password"]);
    }
} elseif ($action === 'updateProfile') {
    $id = $request['id'] ?? '';
    if (empty($id)) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Missing user ID"]);
        exit;
    }

    // Ensure optional profile columns exist
    try { $pdo->exec("ALTER TABLE users ADD COLUMN phone VARCHAR(20) DEFAULT NULL"); } catch (PDOException $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN address TEXT DEFAULT NULL"); } catch (PDOException $e) {}

    // Prepare update fields dynamically
    $allowedFields = ['name', 'email', 'phone', 'address', 'nin', 'meterNumber', 'customerNumber'];
    $updates = [];
    $params = [];

    foreach ($allowedFields as $field) {
        if (isset($request[$field])) {
            $updates[] = "$field = ?";
            $params[] = $request[$field];
        }
    }

    if (empty($updates)) {
        echo json_encode(["success" => true, "message" => "No changes made"]);
        exit;
    }

    $params[] = $id;
    $sql = "UPDATE users SET " . implode(', ', $updates) . " WHERE id = ?";
    
    try {
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        echo json_encode(["success" => true]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
    }
} elseif ($action === 'save_rejected_info') {
    $id = $request['id'] ?? '';
    $nin = $request['nin'] ?? '';
    $metersList = $request['meters'] ?? [];
    
    if (empty($id) || empty($nin) || empty($metersList)) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Missing required fields"]);
        exit;
    }

    try {
        $pdo->beginTransaction();
        
        // Update NIN
        $stmt = $pdo->prepare("UPDATE users SET nin = ?, identity_status = 'not_submitted' WHERE id = ?");
        $stmt->execute([$nin, $id]);
        
        // Delete old meters safely
        $stmtDel = $pdo->prepare("DELETE FROM meters WHERE user_id = ?");
        $stmtDel->execute([$id]);

        // Insert new meters
        $stmtM = $pdo->prepare("INSERT INTO meters (user_id, meterNumber, customerNumber, serviceType, isVerified) VALUES (?, ?, ?, ?, 0)");
        foreach ($metersList as $meter) {
            $mNum = $meter['meterNumber'] ?? '';
            $cNum = $meter['customerNumber'] ?? '';
            $sType = $meter['serviceType'] ?? 'electricity';
            if (!empty($mNum)) {
                $stmtM->execute([$id, $mNum, $cNum, $sType]);
            }
        }
        
        $pdo->commit();
        
        // Fetch updated user and meters for the frontend
        $stmtU = $pdo->prepare("SELECT id, name, email, role, nin, identity_status, phone, address FROM users WHERE id = ?");
        $stmtU->execute([$id]);
        $user = $stmtU->fetch();
        
        $stmtM = $pdo->prepare("SELECT * FROM meters WHERE user_id = ?");
        $stmtM->execute([$id]);
        $user['meters'] = $stmtM->fetchAll();
        
        echo json_encode(["success" => true, "user" => $user]);
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
    }
} elseif ($action === 'sendVerificationCode') {
    $id = $request['id'] ?? '';
    if (empty($id)) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Missing user ID"]);
        exit;
    }

    $code = sprintf("%06d", mt_rand(1, 999999));
    
    // Safety check: ensure column exists before updating
    try {
        $pdo->exec("ALTER TABLE users ADD COLUMN verification_code VARCHAR(10), ADD COLUMN is_verified TINYINT(1) DEFAULT 0");
    } catch (PDOException $e) {}

    $stmt = $pdo->prepare("UPDATE users SET verification_code = ? WHERE id = ?");
    $stmt->execute([$code, $id]);

    $stmt = $pdo->prepare("SELECT email, name FROM users WHERE id = ?");
    $stmt->execute([$id]);
    $user = $stmt->fetch();

    if ($user) {
        $to = $user['email'];
        
        // Check for PHPMailer
        $mailerDir = __DIR__ . '/PHPMailer';
        if (!file_exists($mailerDir . '/PHPMailer.php')) {
            echo json_encode(['success' => false, 'message' => 'PHPMailer not found. Please install it manually.']);
            exit;
        }

        require_once $mailerDir . '/Exception.php';
        require_once $mailerDir . '/PHPMailer.php';
        require_once $mailerDir . '/SMTP.php';

        $mail = new \PHPMailer\PHPMailer\PHPMailer(true);
        $mailSuccess = false;
        $mailError = "";

        try {
            // Server settings
            $mail->isSMTP();
            $mail->Host       = SMTP_HOST; 
            $mail->SMTPAuth   = true;
            $mail->Username   = SMTP_USER;
            $mail->Password   = SMTP_PASS;
            $mail->SMTPSecure = \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port       = SMTP_PORT;
            
            // Bypass SSL verification for local XAMPP
            $mail->SMTPOptions = array(
                'ssl' => array(
                    'verify_peer' => false,
                    'verify_peer_name' => false,
                    'allow_self_signed' => true
                )
            );
            
            // Recipients
            $mail->setFrom(SMTP_FROM_EMAIL, SMTP_FROM_NAME);
            $mail->addAddress($to, $user['name']);

            // Content
            $mail->isHTML(true);
            $mail->Subject = 'Your Verification Code';
            $mail->Body    = "Hello <b>" . htmlspecialchars($user['name']) . "</b>,<br><br>Your verification code is: <b style='font-size:20px; color:#008AC9'>$code</b><br><br>Thank you.";
            $mail->AltBody = "Hello " . $user['name'] . ",\n\nYour verification code is: $code\n\nThank you.";

            $mail->send();
            $mailSuccess = true;
        } catch (\Exception $e) {
            $mailError = $mail->ErrorInfo ?: $e->getMessage();
        }

        echo json_encode([
            "success" => true, 
            "_debug_code" => $code, // Kept for debugging
            "mail_sent" => $mailSuccess,
            "mail_error" => $mailError
        ]);
    } else {
        http_response_code(404);
        echo json_encode(["success" => false, "message" => "User not found"]);
    }
} elseif ($action === 'verifyCode') {
    $id = $request['id'] ?? '';
    $code = $request['code'] ?? '';

    if (empty($id) || empty($code)) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Missing ID or code"]);
        exit;
    }

    $stmt = $pdo->prepare("SELECT verification_code FROM users WHERE id = ?");
    $stmt->execute([$id]);
    $user = $stmt->fetch();

    // Comparing string to string
    if ($user && (string)$user['verification_code'] === (string)$code) {
        $stmt = $pdo->prepare("UPDATE users SET is_verified = 1 WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(["success" => true]);
    } else {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Invalid verification code"]);
    }
} elseif ($action === 'updatePassword') {
    $id = $request['id'] ?? '';
    $password = $request['password'] ?? '';

    if (empty($id) || empty($password)) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Missing ID or password"]);
        exit;
    }

    if (strlen($password) < 6) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Password must be at least 6 characters"]);
        exit;
    }

    $hash = password_hash($password, PASSWORD_BCRYPT);
    $stmt = $pdo->prepare("UPDATE users SET password_hash = ? WHERE id = ?");
    $stmt->execute([$hash, $id]);
    echo json_encode(["success" => true]);
} else {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Invalid action"]);
}
?>
