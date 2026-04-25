<?php
// setup.php
require_once 'config.php';

try {
    // 0. Connect without DB first
    $pdo = new PDO("mysql:host=" . DB_HOST . ";charset=utf8mb4", DB_USER, DB_PASS);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // 1. Create Database using config
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `" . DB_NAME . "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $pdo->exec("USE `" . DB_NAME . "`");

    // 2. Create Users Table (Keep role as per user request)
    $pdo->exec("CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('user', 'admin') DEFAULT 'user',
        nin VARCHAR(18),
        phone VARCHAR(20),
        address TEXT,
        id_image VARCHAR(255),
        identity_status ENUM('not_submitted', 'pending', 'verified', 'rejected') DEFAULT 'not_submitted',
        verification_code VARCHAR(10),
        is_verified TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )");

    // Ensure columns exist for older installations
    try { $pdo->exec("ALTER TABLE users ADD COLUMN phone VARCHAR(20) DEFAULT NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN address TEXT DEFAULT NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN id_image VARCHAR(255) DEFAULT NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN identity_status ENUM('not_submitted', 'pending', 'verified', 'rejected') DEFAULT 'not_submitted'"); } catch (Exception $e) {}

    // 3. Create Admins Table
    $pdo->exec("CREATE TABLE IF NOT EXISTS admins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY(user_id)
    )");

    // 4. Create Meters Table (Supports multiple meters per user)
    $pdo->exec("CREATE TABLE IF NOT EXISTS meters (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        meterNumber VARCHAR(50) NOT NULL UNIQUE,
        customerNumber VARCHAR(50),
        serviceType ENUM('electricity', 'gas') NOT NULL,
        isVerified TINYINT(1) DEFAULT 0,
        last_bill_date DATE DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX(user_id)
    )");

    // 5. Create Bills Table
    $pdo->exec("CREATE TABLE IF NOT EXISTS bills (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meter_id INT NOT NULL,
        billNumber VARCHAR(50) NOT NULL UNIQUE,
        period_start DATE NOT NULL,
        period_end DATE NOT NULL,
        consumptionValue DECIMAL(10,2) NOT NULL,
        totalAmount DECIMAL(10,2) NOT NULL,
        status ENUM('pending', 'paid', 'overdue') DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX(meter_id)
    )");

    // 6. Create Tariffs Table
    $pdo->exec("CREATE TABLE IF NOT EXISTS tariffs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        service_type ENUM('electricity', 'gas') NOT NULL UNIQUE,
        tiers_json TEXT NOT NULL,
        fixed_fee DECIMAL(10,2) DEFAULT 0,
        tax_rate DECIMAL(4,2) DEFAULT 0.19,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )");

    // 7. Create Consumptions Table
    $pdo->exec("CREATE TABLE IF NOT EXISTS consumptions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meterNumber VARCHAR(50) NOT NULL,
        serviceType ENUM('electricity', 'gas') NOT NULL,
        date DATE NOT NULL,
        value DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY(meterNumber, serviceType, date)
    )");

    // 8. Migration Logic: Move data from Users to Meters and Admins
    // Move Admins
    $pdo->exec("INSERT IGNORE INTO admins (user_id) SELECT id FROM users WHERE role = 'admin'");

    // Move Meters if users table still has older columns
    $res = $pdo->query("SHOW COLUMNS FROM users LIKE 'meterNumber'");
    if ($res->rowCount() > 0) {
        $users = $pdo->query("SELECT id, meterNumber, customerNumber, is_verified FROM users WHERE meterNumber IS NOT NULL AND meterNumber != ''")->fetchAll();
        foreach ($users as $u) {
            // Default 90-day bills start from a baseline
            $lastBillDate = '2026-01-01'; // Default baseline for sync
            $pdo->prepare("INSERT IGNORE INTO meters (user_id, meterNumber, customerNumber, serviceType, isVerified, last_bill_date) VALUES (?, ?, ?, 'electricity', ?, ?)")
                ->execute([$u['id'], $u['meterNumber'], $u['customerNumber'], $u['is_verified'], $lastBillDate]);
        }
    }

    // 9. Create Complaints, Tips, Notifications tables (keeping existing logic)
    $pdo->exec("CREATE TABLE IF NOT EXISTS complaints (
        id INT AUTO_INCREMENT PRIMARY KEY,
        complaint_code VARCHAR(20) NOT NULL UNIQUE,
        user_id INT,
        subject VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        status ENUM('pending', 'inProgress', 'resolved') DEFAULT 'pending',
        dateSubmitted VARCHAR(30),
        meterNumber VARCHAR(50),
        adminComments TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )");

    $pdo->exec("CREATE TABLE IF NOT EXISTS tips (
        id INT AUTO_INCREMENT PRIMARY KEY,
        service_type ENUM('electricity', 'gas') NOT NULL,
        category VARCHAR(50) NOT NULL,
        title_ar VARCHAR(255) NOT NULL,
        title_fr VARCHAR(255) NOT NULL,
        description_ar TEXT NOT NULL,
        description_fr TEXT NOT NULL,
        impact ENUM('high', 'medium', 'low') DEFAULT 'medium',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )");

    $pdo->exec("CREATE TABLE IF NOT EXISTS user_tip_completions (
        user_id INT NOT NULL,
        tip_id INT NOT NULL,
        completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, tip_id)
    )");

    $pdo->exec("CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        title_ar VARCHAR(255) NOT NULL,
        title_fr VARCHAR(255) NOT NULL,
        message_ar TEXT NOT NULL,
        message_fr TEXT NOT NULL,
        type ENUM('info', 'warning', 'success', 'danger') DEFAULT 'info',
        is_read TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )");

    // Seed default admin
    $adminCount = $pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
    if ($adminCount == 0) {
        $adminPass = password_hash('admin123', PASSWORD_BCRYPT);
        $pdo->exec("INSERT INTO users (name, email, password_hash, role) VALUES ('Admin User', 'admin@sonelgaz.dz', '$adminPass', 'admin')");
        $lastId = $pdo->lastInsertId();
        $pdo->exec("INSERT INTO admins (user_id) VALUES ($lastId)");
    }

    echo "<h1>Database Refactor Successful!</h1><p>Tables 'admins', 'meters', and 'bills' created. Data migrated successfully.</p><a href='../../'>Return to App</a>";

} catch (PDOException $e) {
    echo "<h1>Creation Failed</h1><p>" . $e->getMessage() . "</p>";
}
?>
