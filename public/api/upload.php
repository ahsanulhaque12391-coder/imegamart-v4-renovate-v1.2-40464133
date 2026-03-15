<?php
/**
 * File Upload API
 * POST: Admin only — upload product images
 * Validates file type and size, stores in /uploads/products/
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/middleware/auth.php';
require_once __DIR__ . '/middleware/rate_limit.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST') {
    logAndError('Only POST method allowed', 405);
}

requireAdmin();
rateLimit('upload', 30, 60); // 30 uploads per minute

// Check if file was uploaded
if (empty($_FILES['image'])) {
    logAndError('No image file provided. Use field name "image".', 400);
}

$file = $_FILES['image'];

// Validate upload
if ($file['error'] !== UPLOAD_ERR_OK) {
    $errors = [
        UPLOAD_ERR_INI_SIZE => 'File too large (server limit)',
        UPLOAD_ERR_FORM_SIZE => 'File too large (form limit)',
        UPLOAD_ERR_PARTIAL => 'File only partially uploaded',
        UPLOAD_ERR_NO_FILE => 'No file uploaded',
    ];
    logAndError($errors[$file['error']] ?? 'Upload error', 400);
}

// Max 5MB
$maxSize = 5 * 1024 * 1024;
if ($file['size'] > $maxSize) {
    logAndError('File size exceeds 5MB limit', 400);
}

// Validate MIME type
$allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

if (!in_array($mime, $allowedMimes)) {
    logAndError('Invalid file type. Allowed: JPG, PNG, WEBP, GIF', 400);
}

// Validate extension
$ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$allowedExts = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
if (!in_array($ext, $allowedExts)) {
    logAndError('Invalid file extension', 400);
}

// Create upload directory
$uploadDir = __DIR__ . '/../uploads/products/';
if (!is_dir($uploadDir)) {
    if (!mkdir($uploadDir, 0755, true)) {
        logAndError('Failed to create upload directory', 500, 'ERROR');
    }
}

// Generate unique filename
$filename = date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
$destination = $uploadDir . $filename;

// Move uploaded file
if (!move_uploaded_file($file['tmp_name'], $destination)) {
    logAndError('Failed to save uploaded file', 500, 'ERROR');
}

// Build public URL
$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'];
$url = "$scheme://$host/uploads/products/$filename";

serverLog("Image uploaded: $filename ({$file['size']} bytes)");
jsonResponse([
    'success' => true,
    'url' => $url,
    'filename' => $filename,
    'size' => $file['size'],
]);
