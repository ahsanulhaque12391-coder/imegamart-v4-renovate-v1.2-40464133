<?php
/**
 * Authentication API
 * Handles login, logout, token verification, password change
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/middleware/rate_limit.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST') {
    logAndError('Only POST method allowed', 405);
}

$data = getInput();
$action = $data['action'] ?? '';

// ─── Login ───
if ($action === 'login') {
    rateLimit('login', 5, 300); // 5 attempts per 5 minutes
    
    $email = sanitize($data['email'] ?? '', 200);
    $password = $data['password'] ?? '';

    if (!$email || !$password) {
        logAndError('Email and password required', 400);
    }

    $stmt = $pdo->prepare("SELECT * FROM admin_users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        serverLog("Failed login attempt for: $email", 'WARNING');
        logAndError('Invalid credentials', 401);
    }

    // Generate secure token
    $token = bin2hex(random_bytes(32));
    $expiry = date('Y-m-d H:i:s', strtotime('+24 hours'));

    // Store token
    $tokenData = json_encode(['token' => $token, 'userId' => $user['id'], 'expiry' => $expiry]);
    $stmt = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");
    $stmt->execute(["auth_token_$token", $tokenData, $tokenData]);

    // Clean expired tokens (housekeeping)
    try {
        $pdo->exec("DELETE FROM site_settings WHERE setting_key LIKE 'auth_token_%' AND JSON_EXTRACT(setting_value, '$.expiry') < NOW()");
    } catch (PDOException $e) { /* JSON functions may not be available */ }

    serverLog("Admin login: $email");
    jsonResponse([
        'success' => true,
        'token' => $token,
        'user' => ['id' => $user['id'], 'email' => $user['email'], 'name' => $user['name']],
    ]);
}

// ─── Verify Token ───
if ($action === 'verify') {
    $token = $data['token'] ?? '';
    if (!$token) jsonResponse(['valid' => false], 401);

    $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = ?");
    $stmt->execute(["auth_token_$token"]);
    $row = $stmt->fetch();

    if (!$row) jsonResponse(['valid' => false], 401);

    $tokenData = json_decode($row['setting_value'], true);
    if (strtotime($tokenData['expiry']) < time()) {
        $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute(["auth_token_$token"]);
        jsonResponse(['valid' => false, 'error' => 'Token expired'], 401);
    }

    jsonResponse(['valid' => true, 'userId' => $tokenData['userId']]);
}

// ─── Change Password ───
if ($action === 'change_password') {
    $token = $data['token'] ?? '';
    $currentPassword = $data['currentPassword'] ?? '';
    $newPassword = $data['newPassword'] ?? '';

    if (strlen($newPassword) < 6) {
        logAndError('New password must be at least 6 characters', 400);
    }

    // Verify token
    $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = ?");
    $stmt->execute(["auth_token_$token"]);
    $row = $stmt->fetch();
    if (!$row) logAndError('Unauthorized', 401);

    $tokenData = json_decode($row['setting_value'], true);
    $userId = $tokenData['userId'];

    // Verify current password
    $stmt = $pdo->prepare("SELECT * FROM admin_users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($currentPassword, $user['password_hash'])) {
        logAndError('Current password is incorrect', 400);
    }

    $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
    $pdo->prepare("UPDATE admin_users SET password_hash = ? WHERE id = ?")->execute([$newHash, $userId]);

    serverLog("Password changed for user ID: $userId");
    jsonResponse(['success' => true]);
}

// ─── Logout ───
if ($action === 'logout') {
    $token = $data['token'] ?? '';
    if ($token) {
        $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute(["auth_token_$token"]);
        serverLog("Admin logout");
    }
    jsonResponse(['success' => true]);
}

logAndError('Invalid action', 400);
