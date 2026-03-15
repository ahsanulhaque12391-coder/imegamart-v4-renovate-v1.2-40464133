<?php
/**
 * Settings API
 * GET: Public — load site settings (hero, delivery, contact etc.)
 * POST: Admin only — save settings
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/middleware/auth.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

// ─── GET: Public ───
if ($method === 'GET') {
    $key = sanitize($_GET['key'] ?? '', 100);
    if ($key) {
        $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = ?");
        $stmt->execute([$key]);
        $row = $stmt->fetch();
        $value = $row ? json_decode($row['setting_value'], true) : null;
        // If json_decode fails, return raw value
        if ($value === null && $row) $value = $row['setting_value'];
        jsonResponse(['value' => $value]);
    }

    // Return all non-auth settings
    $stmt = $pdo->query("SELECT * FROM site_settings WHERE setting_key NOT LIKE 'auth_token_%' AND setting_key NOT LIKE 'reset_%'");
    $settings = [];
    foreach ($stmt->fetchAll() as $row) {
        $decoded = json_decode($row['setting_value'], true);
        $settings[$row['setting_key']] = $decoded !== null ? $decoded : $row['setting_value'];
    }
    jsonResponse($settings);
}

// ─── POST: Save setting (Admin only) ───
if ($method === 'POST') {
    requireAdmin();
    $data = getInput();
    $key = sanitize($data['key'] ?? '', 100);
    $value = $data['value'] ?? null;

    if (!$key) logAndError('Setting key is required', 400);

    // Don't allow overwriting auth tokens via settings API
    if (strpos($key, 'auth_token_') === 0 || strpos($key, 'reset_') === 0) {
        logAndError('Cannot modify auth settings via this endpoint', 403);
    }

    $encoded = is_string($value) ? $value : json_encode($value, JSON_UNESCAPED_UNICODE);
    $stmt = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");
    $stmt->execute([$key, $encoded, $encoded]);
    
    serverLog("Setting saved: $key");
    jsonResponse(['success' => true]);
}
