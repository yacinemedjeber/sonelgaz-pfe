<?php
require_once 'db.php';

// PHPMailer setup
$mailerDir = __DIR__ . '/PHPMailer';
if (file_exists($mailerDir . '/PHPMailer.php')) {
    require_once $mailerDir . '/Exception.php';
    require_once $mailerDir . '/PHPMailer.php';
    require_once $mailerDir . '/SMTP.php';
}

/**
 * Sends a welcome email to a newly created user
 */
function sendWelcomeEmail($email, $name, $password, $meter, $customer) {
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
        $mail->Subject = 'بيانات حسابك الجديد – Sonelgaz';
        
        $mail->Body = "
            <div dir='rtl' style='font-family:sans-serif;max-width:500px;margin:auto;padding:25px;border:1px solid #e2e8f0;border-radius:15px'>
                <h2 style='color:#008AC9;text-align:center'>مرحباً بك في سونلغاز</h2>
                <p>مرحباً <b>{$name}</b>،</p>
                <p>لقد قام مدير النظام بإنشاء حساب لك في تطبيق تتبع استهلاك الكهرباء والغاز.</p>
                <div style='background:#f8fafc;padding:15px;border-radius:10px;margin:20px 0'>
                    <p style='margin:5px 0'><b>البريد الإلكتروني:</b> {$email}</p>
                    <p style='margin:5px 0'><b>كلمة المرور:</b> <span style='color:#008AC9;font-weight:bold'>{$password}</span></p>
                </div>";
        if ($meter || $customer) {
            $mail->Body .= "<p style='font-size:14px;color:#64748b'>معلومات العداد: " . ($meter ? "رقم العداد: $meter" : "") . " " . ($customer ? "رقم الزبون: $customer" : "") . "</p>";
        }
        $mail->Body .= "
                <p style='color:#ef4444;font-size:13px'>يرجى تغيير كلمة المرور بعد تسجيل الدخول لأول مرة.</p>
                <hr style='border:0;border-top:1px solid #e2e8f0;margin:20px 0'>
                <p style='font-size:12px;color:#94a3b8;text-align:center'>هذه رسالة تلقائية، يرجى عدم الرد عليها.</p>
            </div>";

        $mail->send();
        return true;
    } catch (\Exception $e) {
        return false;
    }
}

/**
 * Sends a notification email about identity verification result
 */
function sendVerificationEmail($email, $name, $status) {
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
        
        if ($status === 'verified') {
            $mail->Subject = 'تم تفعيل حسابك بنجاح – Sonelgaz';
            $mail->Body = "
                <div dir='rtl' style='font-family:sans-serif;max-width:500px;margin:auto;padding:25px;border:1px solid #e2e8f0;border-radius:15px'>
                    <h2 style='color:#00A651;text-align:center'>تم تفعيل هويتك بنجاح</h2>
                    <p>مرحباً <b>{$name}</b>،</p>
                    <p>يسعدنا إبلاغك بأن إدارة سونلغاز قد قامت بمراجعة وثائق هويتك والموافقة عليها.</p>
                    <p style='background:#f0fdf4;padding:15px;border-radius:10px;color:#166534'>
                        يمكنك الآن الوصول إلى كافة ميزات التطبيق، بما في ذلك بيانات الاستهلاك الحقيقية وتفاصيل الفواتير الدقيقة.
                    </p>
                    <p>نتمنى لك تجربة مفيدة مع تطبيقنا.</p>
                    <hr style='border:0;border-top:1px solid #e2e8f0;margin:20px 0'>
                    <p style='font-size:12px;color:#94a3b8;text-align:center'>هذه رسالة تلقائية من نظام سونلغاز.</p>
                </div>";
        } else {
            $mail->Subject = 'تحديث بخصوص طلب التحقق من الهوية – Sonelgaz';
            $mail->Body = "
                <div dir='rtl' style='font-family:sans-serif;max-width:500px;margin:auto;padding:25px;border:1px solid #e2e8f0;border-radius:15px'>
                    <h2 style='color:#ef4444;text-align:center'>تم رفض طلب التحقق</h2>
                    <p>مرحباً <b>{$name}</b>،</p>
                    <p>نعتذر لإبلاغك بأنه تم رفض طلب التحقق من هويتك بعد مراجعة البيانات المقدمة.</p>
                    <div style='background:#fef2f2;padding:15px;border-radius:10px;color:#991b1b;margin:20px 0'>
                        <p style='margin:0'><b>بناءً على ذلك، يرجى مراجعة وثائق هويتك والتأكد من صحتها.</b></p>
                    </div>
                    <p>يمكنك الدخول إلى حسابك لتعديل المعلومات المطلوبة وإعادة تقديم الطلب.</p>
                    <hr style='border:0;border-top:1px solid #e2e8f0;margin:20px 0'>
                    <p style='font-size:12px;color:#94a3b8;text-align:center'>هذه رسالة تلقائية من نظام سونلغاز.</p>
                </div>";
        }

        $mail->send();
        return true;
    } catch (\Exception $e) {
        return false;
    }
}

header('Content-Type: application/json');

$request = json_decode(file_get_contents('php://input'), true);
$action = $_GET['action'] ?? '';

$action = $_GET['action'] ?? '';

// Ensure admin_logs table exists
try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS admin_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        admin_email VARCHAR(100) NOT NULL,
        action VARCHAR(255) NOT NULL,
        details TEXT,
        type ENUM('import', 'update', 'create', 'delete', 'system') NOT NULL,
        status ENUM('success', 'error') DEFAULT 'success',
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )");
    $pdo->exec("ALTER TABLE users ADD COLUMN status VARCHAR(20) DEFAULT 'active'");
} catch (PDOException $e) {}

// Basic error handling wrapper
try {
    if ($action === 'users') {
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $stmt = $pdo->query("SELECT id, name, email, role, customerNumber, meterNumber, nin, id_image, identity_status, status, created_at FROM users");
            echo json_encode(["success" => true, "users" => $stmt->fetchAll()]);
        }
    } elseif ($action === 'verify_identity') {
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $userId = $request['userId'] ?? '';
            $status = $request['status'] ?? '';
            $adminEmail = $request['adminEmail'] ?? 'admin@sonelgaz.dz';

            // Get user details for logging and status check
            $stmtU = $pdo->prepare("SELECT name, email, identity_status FROM users WHERE id = ?");
            $stmtU->execute([$userId]);
            $user = $stmtU->fetch();
            
            if (!$user) {
                echo json_encode(["success" => false, "message" => "User not found"]);
                exit;
            }

            // If already verified/rejected, ignore duplicate requests to prevent multiple notifications
            if ($user['identity_status'] === $status && $status === 'verified') {
                echo json_encode(["success" => true, "message" => "Already verified"]);
                exit;
            }

            $userName = $user['name'];

            if ($status === 'rejected') {
                // Send email
                if ($user) {
                    sendVerificationEmail($user['email'], $user['name'], 'rejected');
                }
                
                // Update status to rejected 
                $stmt = $pdo->prepare("UPDATE users SET identity_status = ? WHERE id = ?");
                $stmt->execute(['rejected', $userId]);

                // Delete the user's meters since their identity was rejected
                $stmtM = $pdo->prepare("DELETE FROM meters WHERE user_id = ?");
                $stmtM->execute([$userId]);

                logActivity($pdo, $adminEmail, "رفض طلب التحقق للمستخدم: $userName", "تم تغيير حالة الحساب إلى مرفوض ومسح العدادات", 'update');
            } else {
                $stmt = $pdo->prepare("UPDATE users SET identity_status = ? WHERE id = ?");
                $stmt->execute([$status, $userId]);
                $actText = ($status === 'verified') ? "قبول طلب التحقق للمستخدم: $userName" : "تحديث حالة التحقق للمستخدم: $userName إلى $status";
                logActivity($pdo, $adminEmail, $actText, "تم تغيير حالة الهوية في قاعدة البيانات", 'update');

                // Notify user in-app
                if ($status === 'verified') {
                    // Send Email notification
                    if ($user) {
                        sendVerificationEmail($user['email'], $user['name'], 'verified');
                    }
                    
                    $nStmt = $pdo->prepare("INSERT INTO notifications (user_id, title_ar, title_fr, message_ar, message_fr, type) VALUES (?, ?, ?, ?, ?, ?)");
                    $nStmt->execute([
                        $userId,
                        'تم تفعيل الحساب',
                        'Identité vérifiée',
                        'مبروك! تم التحقق من هويتك يدوياً من قبل الإدارة وتفعيل ميزات حسابك.',
                        'Félicitations ! Votre identité a été vérifiée manuellement par l\'administration.',
                        'success'
                    ]);
                }
            }

            if ($status === 'verified') {
                // Get user meter number safely
                $stmtUser = $pdo->prepare("SELECT meterNumber FROM users WHERE id = ?");
                $stmtUser->execute([$userId]);
                $userData = $stmtUser->fetch();
                
                if ($userData && $userData['meterNumber']) {
                    $meter = $userData['meterNumber'];
                    // Check for existing data
                    $stmtCount = $pdo->prepare("SELECT COUNT(*) FROM consumptions WHERE meterNumber = ?");
                    $stmtCount->execute([$meter]);
                    $count = $stmtCount->fetchColumn();
                    
                    if ($count == 0 || $count < 10) { // If no data or very little, add some history
                        $insertStmt = $pdo->prepare("INSERT INTO consumptions (meterNumber, serviceType, date, value) VALUES (?, ?, ?, ?)");
                        $countAdded = 0;
                        for ($i = 30; $i >= 0; $i--) {
                            $date = date('Y-m-d', strtotime("-$i days"));
                            $insertStmt->execute([$meter, 'electricity', $date, rand(10, 25) + (rand(0, 99)/100)]);
                            $insertStmt->execute([$meter, 'gas', $date, rand(2, 8) + (rand(0, 99)/100)]);
                            $countAdded += 2;
                        }
                        logActivity($pdo, 'System', "توليد قراءات تلقائية للمستخدم: $userName", "تم إنشاء $countAdded قراءة تجريبية للعداد $meter", 'create', 'success');
                    }
                }
            }
            echo json_encode(["success" => true]);
        }
    } elseif ($action === 'meters') {
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $stmt = $pdo->query("SELECT m.*, u.name as userName, u.email as userEmail 
                                FROM meters m 
                                JOIN users u ON m.user_id = u.id 
                                WHERE u.identity_status != 'rejected'
                                ORDER BY m.isVerified ASC, m.id DESC");
            echo json_encode(["success" => true, "meters" => $stmt->fetchAll()]);
        }
    } elseif ($action === 'verify_meter') {
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $meterId = $request['meterId'] ?? '';
            $status = $request['status'] ?? 1; // 1 for verified, 0 for pending
            $adminEmail = $request['adminEmail'] ?? 'admin@sonelgaz.dz';

            $stmt = $pdo->prepare("UPDATE meters SET isVerified = ? WHERE id = ?");
            $stmt->execute([$status, $meterId]);

            // Get meter details for logging
            $stmtM = $pdo->prepare("SELECT m.meterNumber, u.name as userName FROM meters m JOIN users u ON m.user_id = u.id WHERE m.id = ?");
            $stmtM->execute([$meterId]);
            $meter = $stmtM->fetch();
            
            if ($meter) {
                $act = $status == 1 ? "تفعيل العداد" : "إلغاء تفعيل العداد";
                logActivity($pdo, $adminEmail, "$act: {$meter['meterNumber']}", "المستخدم: {$meter['userName']}", 'update');
            }

            echo json_encode(["success" => true]);
        }
    } elseif ($action === 'delete_meter') {
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $meterId = $request['meterId'] ?? '';
            $adminEmail = $request['adminEmail'] ?? 'admin@sonelgaz.dz';

            $stmt = $pdo->prepare("DELETE FROM meters WHERE id = ?");
            $stmt->execute([$meterId]);
            logActivity($pdo, $adminEmail, "حذف العداد نهائياً", "ID: $meterId", 'delete');
            echo json_encode(["success" => true]);
        }
    } elseif ($action === 'complaints') {
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $stmt = $pdo->query("SELECT * FROM complaints ORDER BY id DESC");
            echo json_encode(["success" => true, "complaints" => $stmt->fetchAll()]);
        }
    } elseif ($action === 'update_complaint') {
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $id = $request['id'] ?? '';
            $status = $request['status'] ?? '';
            $adminComments = $request['adminComments'] ?? '';
            $adminEmail = $request['adminEmail'] ?? 'admin@sonelgaz.dz';

            $stmt = $pdo->prepare("UPDATE complaints SET status = ?, adminComments = ? WHERE id = ?");
            $stmt->execute([$status, $adminComments, $id]);
            logActivity($pdo, $adminEmail, "تحديث حالة الشكوى رقم $id", "الحالة الجديدة: $status", 'update');

            // Notify user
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
        }
    } elseif ($action === 'save_user') {
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $id = $request['id'] ?? null;
            $name = $request['name'] ?? '';
            $email = $request['email'] ?? '';
            $role = $request['role'] ?? 'user';
            $adminEmail = $request['adminEmail'] ?? 'admin@sonelgaz.dz';

            if ($id) {
                // Update
                $stmt = $pdo->prepare("UPDATE users SET name=?, email=?, role=?, nin=?, meterNumber=?, customerNumber=?, status=? WHERE id=?");
                $stmt->execute([$name, $email, $role, $request['nin'] ?? '', $request['meterNumber'] ?? '', $request['customerNumber'] ?? '', $request['status'] ?? 'active', $id]);
                
                // Update password if provided
                if (!empty($request['password'])) {
                    $newHash = password_hash($request['password'], PASSWORD_DEFAULT);
                    $pdo->prepare("UPDATE users SET password_hash=? WHERE id=?")->execute([$newHash, $id]);
                }
                
                logActivity($pdo, $adminEmail, "تحديث معلومات المستخدم: $name", "تعديل الملف الشخصي (Id: $id)", 'update');
            } else {
                // Create
                $plainPass = !empty($request['password']) ? $request['password'] : '12345678';
                $hash = password_hash($plainPass, PASSWORD_DEFAULT);
                $nin = $request['nin'] ?? '';
                $meter = $request['meterNumber'] ?? '';
                $customer = $request['customerNumber'] ?? '';
                $status = $request['status'] ?? 'active';
                
                $stmt = $pdo->prepare("INSERT INTO users (name, email, password_hash, role, nin, meterNumber, customerNumber, identity_status, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'verified', ?)");
                $stmt->execute([$name, $email, $hash, $role, $nin, $meter, $customer, $status]);
                
                logActivity($pdo, $adminEmail, "إضافة مستخدم جديد: $name", "البريد: $email، الدور: $role", 'create');
                
                // Send Welcome Email
                sendWelcomeEmail($email, $name, $plainPass, $meter, $customer);
            }

            echo json_encode(["success" => true]);
        }
    } elseif ($action === 'delete_user') {
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $id = $request['id'] ?? null;
            $adminEmail = $request['adminEmail'] ?? 'admin@sonelgaz.dz';
            if ($id) {
                $stmtU = $pdo->prepare("SELECT name FROM users WHERE id = ?");
                $stmtU->execute([$id]);
                $u = $stmtU->fetch();
                $name = $u ? $u['name'] : "ID: $id";

                $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
                $stmt->execute([$id]);
                logActivity($pdo, $adminEmail, "حذف حساب المستخدم: $name", "تم مسح بيانات المستخدم نهائياً", 'delete');
            }
            echo json_encode(["success" => true]);
        }
    } elseif ($action === 'tariffs') {
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $stmt = $pdo->query("SELECT * FROM tariffs");
            echo json_encode(["success" => true, "tariffs" => $stmt->fetchAll()]);
        } elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $serviceType = $request['serviceType'] ?? '';
            $tiersJson = json_encode($request['tiers'] ?? []);
            $adminEmail = $request['adminEmail'] ?? 'admin@sonelgaz.dz';

            $stmt = $pdo->prepare("INSERT INTO tariffs (service_type, tiers_json) VALUES (?, ?) ON DUPLICATE KEY UPDATE tiers_json = VALUES(tiers_json)");
            $stmt->execute([$serviceType, $tiersJson]);
            logActivity($pdo, $adminEmail, "تحديث تعريفة الخدمة: $serviceType", "تم تعديل شرائح الأسعار", 'update');
            echo json_encode(["success" => true]);
        }
    } elseif ($action === 'get_logs') {
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $stmt = $pdo->query("SELECT id, admin_email as adminUser, action, timestamp, type, status FROM admin_logs ORDER BY timestamp DESC LIMIT 50");
            $logs = $stmt->fetchAll();

            // Fetch basic stats
            $totalUsers = $pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
            $totalLogs = $pdo->query("SELECT COUNT(*) FROM admin_logs")->fetchColumn();
            $totalReadings = $pdo->query("SELECT COUNT(*) FROM consumptions")->fetchColumn();
            $activeTariffs = $pdo->query("SELECT COUNT(*) FROM tariffs")->fetchColumn();

            // Calculate DB Size in MB
            $dbSizeQuery = $pdo->query("SELECT SUM(data_length + index_length) / 1024 / 1024 AS size FROM information_schema.TABLES WHERE table_schema = DATABASE()");
            $dbSize = round($dbSizeQuery->fetchColumn(), 2);

            // Calculate Uptime (Hours since first log entry)
            $firstLog = $pdo->query("SELECT MIN(timestamp) FROM admin_logs")->fetchColumn();
            $uptimeHours = 0;
            if ($firstLog) {
                $firstTime = strtotime($firstLog);
                $uptimeHours = round((time() - $firstTime) / 3600, 1);
            } else {
                $uptimeHours = 0.1; // Default minimum
            }

            // Calculate Import Success Rate
            $totalImports = $pdo->query("SELECT COUNT(*) FROM admin_logs WHERE type = 'import'")->fetchColumn();
            $successImports = $pdo->query("SELECT COUNT(*) FROM admin_logs WHERE type = 'import' AND status = 'success'")->fetchColumn();
            $importRate = ($totalImports > 0) ? round(($successImports / $totalImports) * 100, 1) : 100.0;

            echo json_encode([
                "success" => true, 
                "logs" => $logs, 
                "stats" => [
                    "totalUsers" => $totalUsers,
                    "totalLogs" => $totalLogs,
                    "totalReadings" => $totalReadings,
                    "activeTariffs" => $activeTariffs,
                    "dbSize" => $dbSize,
                    "uptime" => $uptimeHours,
                    "importRate" => $importRate
                ]
            ]);
        }
    } else {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Invalid action"]);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
}
?>
