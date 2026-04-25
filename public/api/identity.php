<?php
/**
 * identity.php
 * Verifies a user's identity by performing OCR on a submitted document image
 * and comparing the extracted NIN with the one stored in the database.
 *
 * Action: verifyDocument
 * Input (POST JSON):
 *   - id: string (user ID)
 *   - image: string (base64-encoded image, with or without data URI prefix)
 *   - documentType: string ('id-card' | 'driver-license' | 'passport')
 *
 * Output (JSON):
 *   - success: bool
 *   - message: string
 *   - nin_found: string|null  (the NIN extracted from the image)
 *   - nin_match: bool
 */

require_once 'db.php';
header('Content-Type: application/json');

$request = json_decode(file_get_contents('php://input'), true);
$action  = $_GET['action'] ?? '';

if ($action !== 'verifyDocument') {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid action']);
    exit;
}

// ---------- 1. Validate Request ----------
$userId       = trim($request['id']           ?? '');
$imageData    = trim($request['image']        ?? '');
$documentType = trim($request['documentType'] ?? '');

if (empty($userId) || empty($imageData)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Missing user ID or image data']);
    exit;
}

// ---------- 2. Fetch User NIN from DB ----------
$stmt = $pdo->prepare("SELECT nin FROM users WHERE id = ?");
$stmt->execute([$userId]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => 'User not found']);
    exit;
}

$storedNIN = trim($user['nin'] ?? '');

if (empty($storedNIN)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'No NIN stored for this user']);
    exit;
}

// ---------- 3. Prepare image for OCR ----------
// Strip the data URI prefix if present (e.g. "data:image/jpeg;base64,")
$base64Image = $imageData;
if (strpos($imageData, ',') !== false) {
    $base64Image = explode(',', $imageData, 2)[1];
}

// Decode the image to a temp file so we can send it as a multipart form upload
$tmpFile = tempnam(sys_get_temp_dir(), 'ocr_') . '.jpg';
file_put_contents($tmpFile, base64_decode($base64Image));

// ---------- 4. Call OCR.space API ----------
// Free API key – get your own at https://ocr.space/ocrapi (free tier: 25k req/month)
$ocrApiKey = 'helloworld'; // Replace with your own key from https://ocr.space/ocrapi

$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL            => 'https://api.ocr.space/parse/image',
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST           => true,
    CURLOPT_SSL_VERIFYPEER => false,
    CURLOPT_SSL_VERIFYHOST => false,
    CURLOPT_POSTFIELDS     => [
        'apikey'         => $ocrApiKey,
        'language'       => 'ara',        // Arabic OCR
        'isOverlayRequired' => 'false',
        'detectOrientation' => 'true',
        'scale'          => 'true',
        'file'           => new CURLFile($tmpFile, 'image/jpeg', 'document.jpg'),
    ],
]);

$ocrResponse = curl_exec($ch);
$curlError   = curl_error($ch);
curl_close($ch);

// Cleanup temp file
@unlink($tmpFile);

if ($curlError) {
    echo json_encode([
        'success'   => false,
        'message'   => 'OCR service connection failed: ' . $curlError,
        'nin_found' => null,
        'nin_match' => false,
    ]);
    exit;
}

// ---------- 5. Parse OCR Response ----------
$ocrData = json_decode($ocrResponse, true);

if (!$ocrData || $ocrData['IsErroredOnProcessing'] === true) {
    $ocrError = $ocrData['ErrorMessage'][0] ?? 'Unknown OCR error';
    echo json_encode([
        'success'   => false,
        'message'   => 'OCR processing error: ' . $ocrError,
        'nin_found' => null,
        'nin_match' => false,
    ]);
    exit;
}

// Concatenate all parsed text from all pages
$allText = '';
foreach ($ocrData['ParsedResults'] ?? [] as $result) {
    $allText .= ' ' . ($result['ParsedText'] ?? '');
}

// ---------- 6. Extract NIN (18 consecutive digits) from OCR text ----------
// Algerian NIN is exactly 18 digits
$extractedNIN = null;
if (preg_match('/\b(\d{18})\b/', preg_replace('/\s+/', '', $allText), $matches)) {
    $extractedNIN = $matches[1];
} elseif (preg_match('/(\d[\s\-]?){18}/', $allText, $matches)) {
    // Try again with possible spaces/dashes between digit groups
    $extractedNIN = preg_replace('/[\s\-]/', '', $matches[0]);
    if (strlen($extractedNIN) !== 18) {
        $extractedNIN = null;
    }
}

// ---------- 7. Compare NIN ----------
$ninMatch = ($extractedNIN !== null) && ($extractedNIN === $storedNIN);

// ---------- 8. Save Image and Update User Status ----------
try {
    // Generate a unique filename and save the image
    $uploadDir = '../uploads/identities/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0777, true);
    }
    
    $extension = 'jpg';
    if (strpos($imageData, 'image/png') !== false) $extension = 'png';
    elseif (strpos($imageData, 'image/webp') !== false) $extension = 'webp';
    
    $fileName = 'id_' . $userId . '_' . time() . '.' . $extension;
    file_put_contents($uploadDir . $fileName, base64_decode($base64Image));

    // Update DB
    $newStatus = $ninMatch ? 'verified' : 'pending';
    $stmt = $pdo->prepare("UPDATE users SET id_image = ?, identity_status = ? WHERE id = ?");
    $stmt->execute([$fileName, $newStatus, $userId]);
    
    // Auto-notify user
    if ($newStatus === 'verified') {
        $nStmt = $pdo->prepare("INSERT INTO notifications (user_id, title_ar, title_fr, message_ar, message_fr, type) VALUES (?, ?, ?, ?, ?, ?)");
        $nStmt->execute([
            $userId,
            'تم تفعيل الحساب',
            'Identité vérifiée',
            'مبروك! تم التحقق من هويتك بنجاح وتفعيل جميع ميزات حسابك.',
            'Félicitations ! Votre identité a été vérifiée avec succès et toutes les fonctionnalités de votre compte ont été activées.',
            'success'
        ]);
    } else {
        $nStmt = $pdo->prepare("INSERT INTO notifications (user_id, title_ar, title_fr, message_ar, message_fr, type) VALUES (?, ?, ?, ?, ?, ?)");
        $nStmt->execute([
            $userId,
            'جاري مراجعة الهوية',
            'Vérification d\'identité',
            'تم استلام وثيقتك. سيقوم أحد المشرفين بمراجعتها يدوياً قريباً.',
            'Votre document a été reçu. Un modérateur l\'examinera manuellement bientôt.',
            'info'
        ]);
    }

    // Log Activity
    $logAction = ($newStatus === 'verified') ? "تحقق تلقائي (OCR) بنجاح" : "رفع هوية للمراجعة اليدوية";
    $logDetails = $ninMatch ? "تمت مطابقة رقم التعريف الوطني تلقائياً" : "فشل التطابق التلقائي، بانتظار المدير";
    logActivity($pdo, 'system', $logAction . " - للمستخدم رقم: $userId", $logDetails, 'update');

} catch (PDOException $e) {
    // Handle status update failure
}

// ---------- 9. Return Result ----------
$isAutomatic = ($newStatus === 'verified');

echo json_encode([
    'success'   => true, // Success here means the request was processed and ID is now linked
    'is_automatic' => $isAutomatic,
    'message'   => $isAutomatic
        ? 'تم التحقق من هويتك تلقائياً بنجاح!'
        : 'تم رفع وثيقتك بنجاح. نظراً لعدم وضوح البيانات التلقائية، سيقوم أحد المشرفين بمراجعتها يدوياً وتفعيل حسابك قريباً.',
    'nin_found' => $extractedNIN,
    'nin_match' => $ninMatch,
]);
