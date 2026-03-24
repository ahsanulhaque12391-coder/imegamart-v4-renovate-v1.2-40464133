<?php
/**
 * Password Reset API — Rate Limited
 * Step 1: Send code via email
 * Step 2: Verify code → get reset token
 * Step 3: Reset password with token
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/middleware/rate_limit.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST') {
    jsonResponse(['error' => 'Invalid request'], 400);
}

$data = getInput();
$action = $data['action'] ?? '';

// ─── Step 1: Send Reset Code ───
if ($action === 'send_code') {
    rateLimit('reset_code', 3, 300); // 3 attempts per 5 minutes
    
    $email = sanitize(trim($data['email'] ?? ''), 255);
    if (!$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(['error' => 'Valid email is required'], 400);
    }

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

    // Store reset code
    $key = "reset_code_" . $user['id'];
    $value = json_encode(['code' => password_hash($code, PASSWORD_DEFAULT), 'expiry' => $expiry, 'email' => $email, 'attempts' => 0]);
    $stmt = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");
    $stmt->execute([$key, $value, $value]);

    // Send email
    $to = $email;
    $subject = "Password Reset Code";
    $siteDomain = defined('SITE_DOMAIN') ? SITE_DOMAIN : 'your site';
    $htmlBody = "
    <html>
    <body style='font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px;'>
        <div style='max-width: 500px; margin: 0 auto; background: #fff; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);'>
            <h2 style='color: #333; text-align: center;'>🔐 Password Reset</h2>
            <p style='color: #555;'>Hello <strong>{$user['name']}</strong>,</p>
            <p style='color: #555;'>Your password reset code is:</p>
            <div style='text-align: center; margin: 25px 0;'>
                <span style='font-size: 32px; font-weight: bold; letter-spacing: 8px; background: #f0f0f0; padding: 15px 30px; border-radius: 8px; color: #333;'>{$code}</span>
            </div>
            <p style='color: #888; font-size: 13px; text-align: center;'>This code expires in <strong>15 minutes</strong>.</p>
            <p style='color: #888; font-size: 12px; text-align: center; margin-top: 20px;'>If you didn't request this, ignore this email.</p>
        </div>
    </body>
    </html>";

    // Send via SMTP mailer (falls back to PHP mail() if SMTP not configured)
    require_once __DIR__ . '/utils/mailer.php';
    $domain = parse_url($siteDomain, PHP_URL_HOST) ?: 'immbd.com';
    $fromEmail = defined('SMTP_FROM_EMAIL') ? SMTP_FROM_EMAIL : ('forgotpass@' . $domain);
    $fromName = defined('SMTP_FROM_NAME') ? SMTP_FROM_NAME : 'Admin';

    $mailSent = sendEmail($to, $subject, $htmlBody, $fromEmail, $fromName);

    if (!$mailSent) {
        $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute([$key]);
        serverLog("Failed to send reset email to: {$email}", 'ERROR');
        jsonResponse(['error' => 'Failed to send email. Please contact server admin.'], 500);
    }

    jsonResponse(['success' => true, 'message' => 'Reset code sent to your email.']);
}

// ─── Step 2: Verify Code ───
if ($action === 'verify_code') {
    rateLimit('verify_code', 5, 300); // 5 attempts per 5 minutes

    $email = sanitize(trim($data['email'] ?? ''), 255);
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

    // Check expiry
    if (strtotime($resetData['expiry']) < time()) {
        $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute([$key]);
        jsonResponse(['error' => 'Code expired. Please request a new one.'], 400);
    }

    // Check attempts (max 5)
    $attempts = intval($resetData['attempts'] ?? 0);
    if ($attempts >= 5) {
        $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute([$key]);
        jsonResponse(['error' => 'Too many incorrect attempts. Request a new code.'], 400);
    }

    // Verify code using password_verify (hashed storage)
    if (!password_verify($code, $resetData['code'])) {
        // Increment attempts
        $resetData['attempts'] = $attempts + 1;
        $pdo->prepare("UPDATE site_settings SET setting_value = ? WHERE setting_key = ?")
            ->execute([json_encode($resetData), $key]);
        jsonResponse(['error' => 'Invalid code. Please try again.'], 400);
    }

    // Generate reset token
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
    rateLimit('reset_password', 3, 300);

    $resetToken = $data['resetToken'] ?? '';
    $newPassword = $data['newPassword'] ?? '';

    if (!$resetToken || !$newPassword) jsonResponse(['error' => 'Token and new password are required'], 400);
    if (strlen($newPassword) < 8) jsonResponse(['error' => 'Password must be at least 8 characters'], 400);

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

    serverLog("Password reset for user ID: " . $tokenData['userId']);
    jsonResponse(['success' => true, 'message' => 'Password reset successfully.']);
}

jsonResponse(['error' => 'Invalid action'], 400);
