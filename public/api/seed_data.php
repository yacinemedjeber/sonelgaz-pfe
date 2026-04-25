<?php
// public/api/seed_data.php
ini_set('display_errors', 1);
error_reporting(E_ALL);

require_once 'db.php';

echo "<h1>Sonelgaz Data Seeding Tool</h1>";
echo "<p>Generating daily consumption records for all users from 2026-02-01 to 2026-04-14...</p>";

try {
    // 1. Fetch all users
    $stmt = $pdo->query("SELECT customerNumber, meterNumber, name FROM users WHERE role = 'user'");
    $users = $stmt->fetchAll();

    if (empty($users)) {
        echo "<p style='color:red;'>No users found in the database. Please register some users first.</p>";
        exit;
    }

    echo "<p>Found " . count($users) . " users.</p>";

    // 2. Prepare UPSERT statement
    $upsertStmt = $pdo->prepare("
        INSERT INTO consumptions (customerNumber, customerName, meterNumber, serviceType, date, value)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE 
            value = VALUES(value),
            customerNumber = VALUES(customerNumber),
            customerName = VALUES(customerName)
    ");

    $startDate = new DateTime('2026-02-01');
    $endDate = new DateTime();
    $interval = new DateInterval('P1D');
    $dateRange = new DatePeriod($startDate, $interval, $endDate->modify('+1 day'));

    $totalInserted = 0;

    // 3. Loop through users and dates
    foreach ($users as $user) {
        $cNum = $user['customerNumber'];
        $mNum = $user['meterNumber'];
        $name = $user['name'];

        if (empty($mNum)) {
            echo "<p style='color:orange;'>Skipping user $name: Missing Meter Number.</p>";
            continue;
        }

        echo "Generating for: <b>$name</b> ($mNum)... ";

        foreach ($dateRange as $date) {
            $formattedDate = $date->format('Y-m-d');
            $month = (int)$date->format('m');

            // --- Electricity ---
            // Realistic range: 8-18 kWh/day
            $elecVal = round(mt_rand(85, 180) / 10, 1);
            $upsertStmt->execute([$cNum, $name, $mNum, 'electricity', $formattedDate, $elecVal]);

            // --- Gas ---
            // Higher in Feb (2)/Mar (3), lower in Apr (4)
            if ($month == 2) {
                $gasVal = round(mt_rand(150, 250) / 10, 1); // 15-25
            } elseif ($month == 3) {
                $gasVal = round(mt_rand(120, 200) / 10, 1); // 12-20
            } else {
                $gasVal = round(mt_rand(50, 120) / 10, 1);  // 5-12
            }
            $upsertStmt->execute([$cNum, $name, $mNum, 'gas', $formattedDate, $gasVal]);
            
            $totalInserted += 2;
        }
        echo "Done.<br>";
    }

    echo "<h3>Success!</h3>";
    echo "<p>Total records generated/updated: <b>$totalInserted</b></p>";
    echo "<p><a href='../index.html'>Go back to Dashboard</a></p>";

} catch (Exception $e) {
    echo "<p style='color:red;'>Error: " . $e->getMessage() . "</p>";
}
?>
