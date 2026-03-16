<?php
/**
 * File Upload API — Performance Optimized
 * POST: Admin only — upload product images
 * Auto-converts to WebP, resizes to max 1200px width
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
rateLimit('upload', 30, 60);

if (empty($_FILES['image'])) {
    logAndError('No image file provided. Use field name "image".', 400);
}

$file = $_FILES['image'];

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

// Create upload directory
$uploadDir = __DIR__ . '/../uploads/products/';
if (!is_dir($uploadDir)) {
    if (!mkdir($uploadDir, 0755, true)) {
        logAndError('Failed to create upload directory', 500, 'ERROR');
    }
}

// ─── Image Processing: Resize + WebP conversion ───
$maxWidth = 1200;
$quality = 82; // WebP quality (good balance of size vs quality)
$useWebP = function_exists('imagewebp');
$finalExt = $useWebP ? 'webp' : strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$filename = date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $finalExt;
$destination = $uploadDir . $filename;

$processed = false;

if (function_exists('imagecreatefromjpeg')) {
    // GD library available — resize and convert
    $srcImage = null;
    switch ($mime) {
        case 'image/jpeg': $srcImage = @imagecreatefromjpeg($file['tmp_name']); break;
        case 'image/png':  $srcImage = @imagecreatefrompng($file['tmp_name']); break;
        case 'image/webp': $srcImage = @imagecreatefromwebp($file['tmp_name']); break;
        case 'image/gif':  $srcImage = @imagecreatefromgif($file['tmp_name']); break;
    }

    if ($srcImage) {
        $origW = imagesx($srcImage);
        $origH = imagesy($srcImage);

        // Resize if wider than maxWidth
        if ($origW > $maxWidth) {
            $newW = $maxWidth;
            $newH = intval($origH * ($maxWidth / $origW));
            $resized = imagecreatetruecolor($newW, $newH);
            
            // Preserve transparency for PNG
            if ($mime === 'image/png') {
                imagealphablending($resized, false);
                imagesavealpha($resized, true);
            }
            
            imagecopyresampled($resized, $srcImage, 0, 0, 0, 0, $newW, $newH, $origW, $origH);
            imagedestroy($srcImage);
            $srcImage = $resized;
        }

        // Save as WebP if possible, otherwise original format
        if ($useWebP) {
            $processed = imagewebp($srcImage, $destination, $quality);
        } elseif ($mime === 'image/jpeg') {
            $processed = imagejpeg($srcImage, $destination, 85);
        } elseif ($mime === 'image/png') {
            $processed = imagepng($srcImage, $destination, 8);
        }

        imagedestroy($srcImage);
    }
}

// Fallback: just move the file as-is
if (!$processed) {
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    $filename = date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    $destination = $uploadDir . $filename;
    if (!move_uploaded_file($file['tmp_name'], $destination)) {
        logAndError('Failed to save uploaded file', 500, 'ERROR');
    }
}

// Build public URL
$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'];
$url = "$scheme://$host/uploads/products/$filename";
$finalSize = filesize($destination);

serverLog("Image uploaded: $filename (original: {$file['size']}B → optimized: {$finalSize}B)");
jsonResponse([
    'success' => true,
    'url' => $url,
    'filename' => $filename,
    'size' => $finalSize,
    'originalSize' => $file['size'],
    'optimized' => $processed,
]);
