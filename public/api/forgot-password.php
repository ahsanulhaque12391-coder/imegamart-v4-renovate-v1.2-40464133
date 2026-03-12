<?php
require_once __DIR__ . '/config.php';
$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST') {
    jsonResponse(['error' => 'Invalid request'], 400);
}

$data = getInput();
$action = $data['action'] ?? '';

// ─── Step 1: Send Reset Code ───
if ($action === 'send_code') {
    $email = trim($data['email'] ?? '');
    if (!$email) jsonResponse(['error' => 'Email is required'], 400);

    // Check if admin exists
    $stmt = $pdo->prepare("SELECT id, name, email FROM admin_users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user) {
        // Don't reveal if email exists or not (security)
        jsonResponse(['success' => true, 'message' => 'If this email is registered, a reset code has been sent.']);
    }

    // Generate 6-digit code
    $code = str_pad(random_int(100000, 999999), 6, '0', STR_PAD_LEFT);
    $expiry = date('Y-m-d H:i:s', strtotime('+15 minutes'));

    // Store reset code in settings table
    $key = "reset_code_" . $user['id'];
    $value = json_encode(['code' => $code, 'expiry' => $expiry, 'email' => $email]);
    $stmt = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");
    $stmt->execute([$key, $value, $value]);

    // Send email using PHP mail()
    $to = $email;
    $subject = "Password Reset Code - DesiHaat Admin";
    $htmlBody = "
    <html>
    <body style='font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px;'>
        <div style='max-width: 500px; margin: 0 auto; background: #fff; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);'>
            <h2 style='color: #333; text-align: center; margin-bottom: 20px;'>🔐 Password Reset</h2>
            <p style='color: #555;'>Hello <strong>{$user['name']}</strong>,</p>
            <p style='color: #555;'>Your password reset code is:</p>
            <div style='text-align: center; margin: 25px 0;'>
                <span style='font-size: 32px; font-weight: bold; letter-spacing: 8px; background: #f0f0f0; padding: 15px 30px; border-radius: 8px; color: #333;'>{$code}</span>
            </div>
            <p style='color: #888; font-size: 13px; text-align: center;'>This code will expire in <strong>15 minutes</strong>.</p>
            <p style='color: #888; font-size: 12px; text-align: center; margin-top: 20px;'>If you didn't request this, please ignore this email.</p>
        </div>
    </body>
    </html>";

    $headers = "MIME-Version: 1.0\r\n";
    $headers .= "Content-type: text/html; charset=UTF-8\r\n";
    $headers .= "From: DesiHaat Admin <forgotpass@desihaat.shop>\r\n";
    $headers .= "Reply-To: forgotpass@desihaat.shop\r\n";

    $mailSent = @mail($to, $subject, $htmlBody, $headers);

    if (!$mailSent) {
        // Clean up the stored code
        $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute([$key]);
        jsonResponse(['error' => 'Failed to send email. Please contact server admin.'], 500);
    }

    jsonResponse(['success' => true, 'message' => 'Reset code sent to your email.']);
}

// ─── Step 2: Verify Code ───
if ($action === 'verify_code') {
    $email = trim($data['email'] ?? '');
    $code = trim($data['code'] ?? '');

    if (!$email || !$code) jsonResponse(['error' => 'Email and code are required'], 400);

    $stmt = $pdo->prepare("SELECT id FROM admin_users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    if (!$user) jsonResponse(['error' => 'Invalid request'], 400);

    $key = "reset_code_" . $user['id'];
    $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = ?");
    $stmt->execute([$key]);
    $row = $stmt->fetch();

    if (!$row) jsonResponse(['error' => 'No reset code found. Please request a new one.'], 400);

    $resetData = json_decode($row['setting_value'], true);

    if (strtotime($resetData['expiry']) < time()) {
        $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute([$key]);
        jsonResponse(['error' => 'Code expired. Please request a new one.'], 400);
    }

    if ($resetData['code'] !== $code) {
        jsonResponse(['error' => 'Invalid code. Please try again.'], 400);
    }

    // Generate a temporary reset token
    $resetToken = bin2hex(random_bytes(32));
    $tokenExpiry = date('Y-m-d H:i:s', strtotime('+10 minutes'));
    $tokenKey = "reset_token_" . $resetToken;
    $tokenValue = json_encode(['userId' => $user['id'], 'expiry' => $tokenExpiry]);
    $stmt = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");
    $stmt->execute([$tokenKey, $tokenValue, $tokenValue]);

    // Delete the used code
    $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute([$key]);

    jsonResponse(['success' => true, 'resetToken' => $resetToken]);
}

// ─── Step 3: Reset Password ───
if ($action === 'reset_password') {
    $resetToken = $data['resetToken'] ?? '';
    $newPassword = $data['newPassword'] ?? '';

    if (!$resetToken || !$newPassword) jsonResponse(['error' => 'Token and new password are required'], 400);
    if (strlen($newPassword) < 6) jsonResponse(['error' => 'Password must be at least 6 characters'], 400);

    $tokenKey = "reset_token_" . $resetToken;
    $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = ?");
    $stmt->execute([$tokenKey]);
    $row = $stmt->fetch();

    if (!$row) jsonResponse(['error' => 'Invalid or expired reset token'], 400);

    $tokenData = json_decode($row['setting_value'], true);

    if (strtotime($tokenData['expiry']) < time()) {
        $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute([$tokenKey]);
        jsonResponse(['error' => 'Reset token expired. Please start over.'], 400);
    }

    $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
    $pdo->prepare("UPDATE admin_users SET password_hash = ? WHERE id = ?")->execute([$newHash, $tokenData['userId']]);

    // Clean up
    $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute([$tokenKey]);

    jsonResponse(['success' => true, 'message' => 'Password reset successfully.']);
}

jsonResponse(['error' => 'Invalid action'], 400);
