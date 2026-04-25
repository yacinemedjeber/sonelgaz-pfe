<?php
// public/api/reset_tariffs.php
require_once 'db.php';

$defaultElectraTiers = [
  ["range" => '0 - 125 kWh', "price" => 1.7787],
  ["range" => '126 - 250 kWh', "price" => 4.1789],
  ["range" => '251 - 1000 kWh', "price" => 4.8149],
  ["range" => '1001+ kWh', "price" => 5.4796],
];

$defaultGasTiers = [
  ["range" => '0 - 1125 Th', "price" => 0.1682],
  ["range" => '1126 - 2500 Th', "price" => 0.3245],
  ["range" => '2501 - 7500 Th', "price" => 0.4025],
  ["range" => '7501+ Th', "price" => 0.4599],
];

try {
    $stmt = $pdo->prepare("INSERT INTO tariffs (service_type, tiers_json) VALUES (?, ?) ON DUPLICATE KEY UPDATE tiers_json = VALUES(tiers_json)");
    
    $stmt->execute(['electricity', json_encode($defaultElectraTiers)]);
    $stmt->execute(['gas', json_encode($defaultGasTiers)]);
    
    echo "<h1>Tariffs Reset Successful</h1>";
    echo "<p>Electricity and Gas tariffs have been reset to official prices.</p>";
    echo "<a href='../index.html'>Back to Dashboard</a>";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
?>
