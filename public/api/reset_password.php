<?php
/**
 * reset_password.php
 * Handles 3-step password reset flow:
 *   1. requestReset  – validates email, generates a 6-digit token, emails it
 *   2. verifyToken   – checks the token is correct and not expired (15 min TTL)
 *   3. updatePassword – sets the new hashed password and clears the token
 */

require_once 'db.php';
header('Content-Type: application/json');

// Ensure the reset_token columns exist
try {
    $pdo->exec("
        ALTER TABLE users
            ADD COLUMN reset_token       VARCHAR(10)   DEFAULT NULL,
            ADD COLUMN reset_token_expiry DATETIME     DEFAULT NULL
    ");
} catch (PDOException $e) {}

$request = json_decode(file_get_contents('php://input'), true);
$action  = $_GET['action'] ?? '';

// ─────────────────────────────────────────────────
// 1.  REQUEST RESET  (send email with 6-digit code)
// ─────────────────────────────────────────────────
if ($action === 'requestReset') {
    $email = trim($request['email'] ?? '');

    if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid email address']);
        exit;
    }

    // Check the user exists
    $stmt = $pdo->prepare("SELECT id, name FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    // Always return success (security: do not reveal whether email exists)
    if (!$user) {
        echo json_encode(['success' => true, 'mail_sent' => false]);
        exit;
    }

    // Generate 6-digit token + 15-minute expiry
    $token  = sprintf('%06d', mt_rand(0, 999999));
    $expiry = date('Y-m-d H:i:s', strtotime('+15 minutes'));

    $stmt = $pdo->prepare("UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE id = ?");
    $stmt->execute([$token, $expiry, $user['id']]);

    // ── Send email via PHPMailer ──
    $mailerDir = __DIR__ . '/PHPMailer';
    if (!file_exists($mailerDir . '/PHPMailer.php')) {
        echo json_encode(['success' => false, 'message' => 'PHPMailer not found. Please install it manually.']);
        exit;
    }

    require_once $mailerDir . '/Exception.php';
    require_once $mailerDir . '/PHPMailer.php';
    require_once $mailerDir . '/SMTP.php';

    $mail = new \PHPMailer\PHPMailer\PHPMailer(true);
    $mailSent  = false;
    $mailError = '';

    try {
        $mail->isSMTP();
        $mail->Host       = SMTP_HOST;
        $mail->SMTPAuth   = true;
        $mail->Username   = SMTP_USER;
        $mail->Password   = SMTP_PASS;
        $mail->SMTPSecure = \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port       = SMTP_PORT;
        $mail->SMTPOptions = ['ssl' => [
            'verify_peer'       => false,
            'verify_peer_name'  => false,
            'allow_self_signed' => true,
        ]];

        $mail->setFrom(SMTP_FROM_EMAIL, SMTP_FROM_NAME);
        $mail->addAddress($email, $user['name']);
        $mail->isHTML(true);
        $mail->CharSet = 'UTF-8';
        $mail->Subject = 'Password Reset Code – Sonelgaz';
        $mail->Body    = "
            <div dir='rtl' style='font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px'>
              <h2 style='color:#008AC9;margin-bottom:8px'>إعادة تعيين كلمة المرور</h2>
              <p>مرحباً <b>" . htmlspecialchars($user['name']) . "</b>،</p>
              <p>رمز إعادة التعيين الخاص بك هو:</p>
              <div style='text-align:center;margin:24px 0'>
                <span style='font-size:36px;font-weight:bold;letter-spacing:12px;color:#008AC9'>{$token}</span>
              </div>
              <p style='color:#6b7280;font-size:13px'>ينتهي هذا الرمز خلال <b>15 دقيقة</b>.</p>
              <p style='color:#6b7280;font-size:13px'>إذا لم تطلب إعادة التعيين، يمكنك تجاهل هذه الرسالة.</p>
            </div>";
        $mail->AltBody = "رمز إعادة التعيين: {$token}  (صالح 15 دقيقة)";
        $mail->send();
        $mailSent = true;
    } catch (\Exception $e) {
        $mailError = $mail->ErrorInfo ?: $e->getMessage();
    }

    echo json_encode([
        'success'    => true,
        'mail_sent'  => $mailSent,
        'mail_error' => $mailError,
    ]);

// ─────────────────────────────────────────────────
// 2.  VERIFY TOKEN
// ─────────────────────────────────────────────────
} elseif ($action === 'verifyToken') {
    $email = trim($request['email'] ?? '');
    $token = trim($request['token'] ?? '');

    if (empty($email) || empty($token)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Missing email or token']);
        exit;
    }

    $stmt = $pdo->prepare("
        SELECT id FROM users
        WHERE email = ?
          AND reset_token = ?
          AND reset_token_expiry > NOW()
    ");
    $stmt->execute([$email, $token]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user) {
        echo json_encode(['success' => true]);
    } else {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid or expired code']);
    }

// ─────────────────────────────────────────────────
// 3.  UPDATE PASSWORD
// ─────────────────────────────────────────────────
} elseif ($action === 'updatePassword') {
    $email    = trim($request['email']    ?? '');
    $token    = trim($request['token']    ?? '');
    $password = trim($request['password'] ?? '');

    if (empty($email) || empty($token) || empty($password)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Missing fields']);
        exit;
    }

    if (strlen($password) < 6) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Password must be at least 6 characters']);
        exit;
    }

    // Re-validate token before changing password
    $stmt = $pdo->prepare("
        SELECT id FROM users
        WHERE email = ?
          AND reset_token = ?
          AND reset_token_expiry > NOW()
    ");
    $stmt->execute([$email, $token]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid or expired code. Please request a new one.']);
        exit;
    }

    $hash = password_hash($password, PASSWORD_BCRYPT);
    $stmt = $pdo->prepare("
        UPDATE users
        SET password_hash = ?, reset_token = NULL, reset_token_expiry = NULL
        WHERE id = ?
    ");
    $stmt->execute([$hash, $user['id']]);

    echo json_encode(['success' => true, 'message' => 'Password updated successfully']);

} else {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid action']);
}
?>
