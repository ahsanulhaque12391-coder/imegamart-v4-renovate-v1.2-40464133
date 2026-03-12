<?php
require_once __DIR__ . '/config.php';
$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $key = $_GET['key'] ?? '';
    if ($key) {
        $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = ?");
        $stmt->execute([$key]);
        $row = $stmt->fetch();
        jsonResponse(['value' => $row ? json_decode($row['setting_value'], true) : null]);
    }
    $stmt = $pdo->query("SELECT * FROM site_settings");
    $settings = [];
    foreach ($stmt->fetchAll() as $row) {
        $settings[$row['setting_key']] = json_decode($row['setting_value'], true);
    }
    jsonResponse($settings);
}

if ($method === 'POST') {
    $data = getInput();
    $key = $data['key'] ?? '';
    $value = $data['value'] ?? null;
    if (!$key) jsonResponse(['error' => 'key required'], 400);
    
    $stmt = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");
    $encoded = json_encode($value, JSON_UNESCAPED_UNICODE);
    $stmt->execute([$key, $encoded, $encoded]);
    jsonResponse(['success' => true]);
}
