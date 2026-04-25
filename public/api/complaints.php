<?php
require_once 'db.php';
header('Content-Type: application/json');

$request = json_decode(file_get_contents('php://input'), true);
$action = $_GET['action'] ?? '';

try {
    if ($action === 'submit' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        // Submit a new complaint from the user
        $userId       = $request['userId'] ?? null;
        $subject      = $request['subject'] ?? '';
        $subjectFr    = $request['subjectFr'] ?? $subject;
        $description  = $request['description'] ?? '';
        $descriptionFr= $request['descriptionFr'] ?? $description;
        $meterNumber  = $request['meterNumber'] ?? '';
        $customerNumber = $request['customerNumber'] ?? '';
        $userName     = $request['userName'] ?? '';
        $userNameFr   = $request['userNameFr'] ?? $userName;

        if (empty($subject) || empty($description)) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Subject and description are required"]);
            exit;
        }

        // Generate a unique complaint code
        $code = 'CMP-' . strtoupper(substr(md5(uniqid()), 0, 8));
        $dateSubmitted = date('d/m/Y');

        $stmt = $pdo->prepare("INSERT INTO complaints 
            (complaint_code, user_id, subject, subjectFr, description, descriptionFr, meterNumber, customerNumber, userName, userNameFr, dateSubmitted)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([$code, $userId, $subject, $subjectFr, $description, $descriptionFr, $meterNumber, $customerNumber, $userName, $userNameFr, $dateSubmitted]);

        echo json_encode([
            "success" => true,
            "complaintCode" => $code
        ]);

        // Auto-notify user
        if ($userId) {
            $nStmt = $pdo->prepare("INSERT INTO notifications (user_id, title_ar, title_fr, message_ar, message_fr, type) VALUES (?, ?, ?, ?, ?, ?)");
            $nStmt->execute([
                $userId,
                'تم استلام شكواك',
                'Réclamation reçue',
                "شكراً لك. تم تسجيل شكواك برقم: $code. سنقوم بمراجعتها قريباً.",
                "Merci. Votre réclamation a été enregistrée avec le code : $code. Nous l'examinerons bientôt.",
                'info'
            ]);
        }

    } elseif ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // Fetch complaints - filter by userId (preferred) or meterNumber
        $userId      = $_GET['userId'] ?? '';
        $meterNumber = $_GET['meterNumber'] ?? '';

        if (!empty($userId)) {
            $stmt = $pdo->prepare("SELECT * FROM complaints WHERE user_id = ? ORDER BY created_at DESC");
            $stmt->execute([$userId]);
        } elseif (!empty($meterNumber)) {
            $stmt = $pdo->prepare("SELECT * FROM complaints WHERE meterNumber = ? ORDER BY created_at DESC");
            $stmt->execute([$meterNumber]);
        } else {
            // Admin: fetch all complaints
            $stmt = $pdo->query("SELECT * FROM complaints ORDER BY created_at DESC");
        }

        echo json_encode(["success" => true, "complaints" => $stmt->fetchAll()]);

    } elseif ($action === 'update' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $id = $request['id'] ?? '';
        $status = $request['status'] ?? '';
        $adminComments = $request['adminComments'] ?? '';

        $stmt = $pdo->prepare("UPDATE complaints SET status = ?, adminComments = ? WHERE id = ?");
        $stmt->execute([$status, $adminComments, $id]);

        // Notify user about status change
        $cStmt = $pdo->prepare("SELECT user_id, complaint_code, subject FROM complaints WHERE id = ?");
        $cStmt->execute([$id]);
        $complaint = $cStmt->fetch(PDO::FETCH_ASSOC);

        if ($complaint && $complaint['user_id']) {
            $statusLabels = [
                'pending' => ['قيد الانتظار', 'En attente'],
                'inProgress' => ['قيد المعالجة', 'En cours'],
                'resolved' => ['تم الحل', 'Résolue']
            ];
            $label = $statusLabels[$status] ?? ['تحديث', 'Mise à jour'];

            $nStmt = $pdo->prepare("INSERT INTO notifications (user_id, title_ar, title_fr, message_ar, message_fr, type) VALUES (?, ?, ?, ?, ?, ?)");
            $nStmt->execute([
                $complaint['user_id'],
                "تحديث لشكواك: {$complaint['complaint_code']}",
                "Mise à jour réclamation : {$complaint['complaint_code']}",
                "تغيرت حالة شكواك ({$complaint['subject']}) إلى: {$label[0]}.",
                "L'état de votre réclamation ({$complaint['subject']}) a changé pour : {$label[1]}.",
                $status === 'resolved' ? 'success' : 'info'
            ]);
        }

        echo json_encode(["success" => true]);

    } else {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Invalid request"]);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
}
?>
