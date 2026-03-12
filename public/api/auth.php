<?php
require_once __DIR__ . '/config.php';
$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $data = getInput();
    $action = $data['action'] ?? '';
    
    if ($action === 'login') {
        $email = $data['email'] ?? '';
        $password = $data['password'] ?? '';
        
        if (!$email || !$password) {
            jsonResponse(['error' => 'Email and password required'], 400);
        }
        
        $stmt = $pdo->prepare("SELECT * FROM admin_users WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch();
        
        if (!$user || !password_verify($password, $user['password_hash'])) {
            jsonResponse(['error' => 'Invalid credentials'], 401);
        }
        
        // Generate simple token
        $token = bin2hex(random_bytes(32));
        
        // Store token in settings (simple approach)
        $expiry = date('Y-m-d H:i:s', strtotime('+24 hours'));
        $stmt = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");
        $tokenData = json_encode(['token' => $token, 'userId' => $user['id'], 'expiry' => $expiry]);
        $stmt->execute(["auth_token_$token", $tokenData, $tokenData]);
        
        jsonResponse([
            'success' => true,
            'token' => $token,
            'user' => ['id' => $user['id'], 'email' => $user['email'], 'name' => $user['name']],
        ]);
    }
    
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
    
    if ($action === 'change_password') {
        $token = $data['token'] ?? '';
        $currentPassword = $data['currentPassword'] ?? '';
        $newPassword = $data['newPassword'] ?? '';
        
        // Verify token
        $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = ?");
        $stmt->execute(["auth_token_$token"]);
        $row = $stmt->fetch();
        if (!$row) jsonResponse(['error' => 'Unauthorized'], 401);
        
        $tokenData = json_decode($row['setting_value'], true);
        $userId = $tokenData['userId'];
        
        // Verify current password
        $stmt = $pdo->prepare("SELECT * FROM admin_users WHERE id = ?");
        $stmt->execute([$userId]);
        $user = $stmt->fetch();
        
        if (!$user || !password_verify($currentPassword, $user['password_hash'])) {
            jsonResponse(['error' => 'Current password is incorrect'], 400);
        }
        
        // Update password
        $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
        $pdo->prepare("UPDATE admin_users SET password_hash = ? WHERE id = ?")->execute([$newHash, $userId]);
        
        jsonResponse(['success' => true]);
    }
    
    if ($action === 'logout') {
        $token = $data['token'] ?? '';
        if ($token) {
            $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute(["auth_token_$token"]);
        }
        jsonResponse(['success' => true]);
    }
}

jsonResponse(['error' => 'Invalid request'], 400);
