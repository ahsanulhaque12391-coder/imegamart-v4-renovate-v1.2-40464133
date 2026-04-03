<?php
/**
 * bKash Debug — shows credential status (masked) for troubleshooting
 * DELETE THIS FILE after fixing the issue
 */
require_once __DIR__ . '/config.php';

header('Content-Type: application/json');

$credentials = getBkashCredentials();

if (!$credentials) {
    echo json_encode([
        'status' => 'NO_CREDENTIALS',
        'message' => 'getBkashCredentials() returned null'
    ]);
    exit;
}

echo json_encode([
    'status' => 'OK',
    'app_key' => substr($credentials['app_key'] ?? '', 0, 8) . '...',
    'app_key_length' => strlen($credentials['app_key'] ?? ''),
    'app_secret_length' => strlen($credentials['app_secret'] ?? ''),
    'username' => $credentials['username'] ?? '',
    'password_length' => strlen($credentials['password'] ?? ''),
    'base_url' => $credentials['base_url'] ?? '',
    'mode' => $credentials['mode'] ?? '',
    'payment_type' => $credentials['payment_type'] ?? '',
], JSON_PRETTY_PRINT);
