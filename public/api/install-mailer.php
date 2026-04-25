<?php
// install-mailer.php
// Script to safely download PHPMailer files using cURL for XAMPP environments
function downloadFile($url, $path) {
    if (file_exists($path)) return "File " . basename($path) . " already exists.<br>";
    
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    $data = curl_exec($ch);
    $error = curl_error($ch);
    curl_close($ch);
    
    if ($data === false) {
        return "<span style='color:red'>Failed to download $url: $error</span><br>";
    }
    
    file_put_contents($path, $data);
    return "<span style='color:green'>Downloaded " . basename($path) . " successfully.</span><br>";
}

if (!is_dir(__DIR__ . '/PHPMailer')) {
    mkdir(__DIR__ . '/PHPMailer', 0777, true);
}

echo "<h1>PHPMailer Installer</h1>";
echo downloadFile('https://raw.githubusercontent.com/PHPMailer/PHPMailer/master/src/Exception.php', __DIR__ . '/PHPMailer/Exception.php');
echo downloadFile('https://raw.githubusercontent.com/PHPMailer/PHPMailer/master/src/PHPMailer.php', __DIR__ . '/PHPMailer/PHPMailer.php');
echo downloadFile('https://raw.githubusercontent.com/PHPMailer/PHPMailer/master/src/SMTP.php', __DIR__ . '/PHPMailer/SMTP.php');
echo "<h2>Installation complete!</h2>";
?>
