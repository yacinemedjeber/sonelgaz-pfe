<?php
header('Content-Type: application/json');
header("Access-Control-Allow-Origin: *");

$uploadDir = '../uploads/identities/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0777, true);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_FILES['file'])) {
    $file = $_FILES['file'];
    $ext = pathinfo($file['name'], PATHINFO_EXTENSION);
    $newName = uniqid('id_') . '.' . $ext;
    $targetPath = $uploadDir . $newName;

    if (move_uploaded_file($file['tmp_name'], $targetPath)) {
        echo json_encode([
            "success" => true,
            "filename" => $newName,
            "url" => "api/uploads/identities/" . $newName
        ]);
    } else {
        echo json_encode(["success" => false, "message" => "Failed to move uploaded file"]);
    }
} else {
    echo json_encode(["success" => false, "message" => "No file uploaded"]);
}
?>
