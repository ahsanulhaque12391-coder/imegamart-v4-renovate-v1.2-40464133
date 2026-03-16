<?php
/**
 * Admin Forgot Password API
 * POST: Send reset code + link to admin email via SMTP
 * Rate limited: 3 requests per hour per IP
 */
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../middleware/rate_limit.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

rateLimit('forgot_password', 3, 3600); // 3 per hour

$data = getInput();
$email = sanitize(trim($data['email'] ?? ''), 255);

if (!$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(['error' => 'Valid email is required'], 400);
}

$pdo = getDB();

// Create password_resets table if not exists
$pdo->exec("CREATE TABLE IF NOT EXISTS admin_password_resets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    reset_token VARCHAR(128) NOT NULL,
    reset_code VARCHAR(6) NOT NULL,
    expires_at DATETIME NOT NULL,
    attempts INT DEFAULT 0,
    used TINYINT(1) DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_token (reset_token),
    INDEX idx_email (email),
    INDEX idx_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

// Check if admin exists
$stmt = $pdo->prepare("SELECT id, name, email FROM admin_users WHERE email = ?");
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user) {
    // Don't reveal if email exists (security)
    jsonResponse(['success' => true, 'message' => 'If this email is registered, a reset code has been sent.']);
}

// Invalidate previous tokens for this email
$pdo->prepare("UPDATE admin_password_resets SET used = 1 WHERE email = ? AND used = 0")->execute([$email]);

// Generate secure token and OTP
$resetToken = bin2hex(random_bytes(32)); // 64 chars
$resetCode = str_pad(random_int(100000, 999999), 6, '0', STR_PAD_LEFT);
$expiresAt = date('Y-m-d H:i:s', strtotime('+15 minutes'));

// Store hashed code (security)
$hashedCode = password_hash($resetCode, PASSWORD_DEFAULT);

$stmt = $pdo->prepare("INSERT INTO admin_password_resets (email, reset_token, reset_code, expires_at) VALUES (?, ?, ?, ?)");
$stmt->execute([$email, $resetToken, $hashedCode, $expiresAt]);

// Build reset link
$domain = defined('SITE_DOMAIN') && SITE_DOMAIN !== '*' ? SITE_DOMAIN : ('https://' . ($_SERVER['HTTP_HOST'] ?? 'localhost'));
$resetLink = rtrim($domain, '/') . "/manage-imx9k2v/reset-password?token=" . $resetToken;

// Build email
$siteName = 'DesiHaat';
$htmlBody = "
<html>
<body style='font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px; margin: 0;'>
    <div style='max-width: 500px; margin: 0 auto; background: #fff; border-radius: 12px; padding: 30px; box-shadow: 0 2px 15px rgba(0,0,0,0.1);'>
        <div style='text-align: center; margin-bottom: 25px;'>
            <h2 style='color: #dc2626; margin: 0;'>🔐 Password Reset</h2>
            <p style='color: #888; font-size: 14px; margin-top: 5px;'>{$siteName} Admin Panel</p>
        </div>
        
        <p style='color: #333; font-size: 15px;'>Hello <strong>{$user['name']}</strong>,</p>
        <p style='color: #555; font-size: 14px;'>A password reset was requested for your admin account. Use either method below:</p>
        
        <div style='text-align: center; margin: 25px 0;'>
            <p style='color: #666; font-size: 13px; margin-bottom: 8px;'>Your 6-digit reset code:</p>
            <span style='font-size: 32px; font-weight: bold; letter-spacing: 8px; background: #fef2f2; padding: 15px 30px; border-radius: 10px; color: #dc2626; display: inline-block; border: 2px dashed #fca5a5;'>{$resetCode}</span>
        </div>
        
        <div style='text-align: center; margin: 20px 0;'>
            <p style='color: #666; font-size: 13px; margin-bottom: 10px;'>Or click the button below:</p>
            <a href='{$resetLink}' style='display: inline-block; background: #dc2626; color: #fff; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px;'>Reset Password</a>
        </div>
        
        <hr style='border: none; border-top: 1px solid #eee; margin: 25px 0;'>
        
        <p style='color: #999; font-size: 12px; text-align: center;'>⏱️ This code expires in <strong>15 minutes</strong>.</p>
        <p style='color: #999; font-size: 11px; text-align: center;'>If you didn't request this, ignore this email. Your password will remain unchanged.</p>
    </div>
</body>
</html>";

// Send via SMTP using PHP mail() with custom From header
$fromEmail = 'forgotpass@' . (parse_url($domain, PHP_URL_HOST) ?: 'desihaat.shop');
$headers = "MIME-Version: 1.0\r\n";
$headers .= "Content-type: text/html; charset=UTF-8\r\n";
$headers .= "From: {$siteName} <{$fromEmail}>\r\n";
$headers .= "Reply-To: noreply@" . (parse_url($domain, PHP_URL_HOST) ?: 'desihaat.shop') . "\r\n";
$headers .= "X-Mailer: PHP/" . phpversion() . "\r\n";

$mailSent = @mail($email, "Password Reset Code - {$siteName}", $htmlBody, $headers);

if (!$mailSent) {
    serverLog("Failed to send password reset email to: {$email}", 'ERROR');
    // Still return success to not reveal if email sending failed (security)
}

serverLog("Password reset requested for: {$email}, token generated", 'INFO');
jsonResponse(['success' => true, 'message' => 'Reset code sent to your email.']);
