<?php
/**
 * File Upload API — Enterprise Hardened
 * POST: Admin only — upload product images
 * Auto-converts to WebP, resizes to max 1200px width
 * Validates file type, size, and content
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/middleware/auth.php';
require_once __DIR__ . '/middleware/rate_limit.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST') {
    logAndError('Only POST method allowed', 405);
}

requireAdmin(['admin', 'moderator']);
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

// Validate MIME type via file content (not extension)
$allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

if (!in_array($mime, $allowedMimes)) {
    logAndError('Invalid file type. Allowed: JPG, PNG, WEBP, GIF', 400);
}

// Double-check: verify actual image dimensions (prevents disguised files)
$imageInfo = @getimagesize($file['tmp_name']);
if ($imageInfo === false) {
    serverLog("Upload rejected: file claims to be image but getimagesize failed: {$file['name']}", 'WARNING');
    logAndError('Invalid image file. File content does not match an image.', 400);
}

// Prevent path traversal in original filename
$originalName = basename($file['name']);
if (preg_match('/[\/\\\\]/', $originalName) || strpos($originalName, '..') !== false) {
    logAndError('Invalid filename', 400);
}

// Create upload directory
$uploadDir = __DIR__ . '/../uploads/products/';
if (!is_dir($uploadDir)) {
    if (!mkdir($uploadDir, 0755, true)) {
        logAndError('Failed to create upload directory', 500, 'ERROR');
    }
    // Block direct PHP execution in uploads directory
    @file_put_contents($uploadDir . '.htaccess', "Options -Indexes\n<FilesMatch \"\\.(php|phar|phtml|php[0-9])$\">\n  Order allow,deny\n  Deny from all\n</FilesMatch>\n");
}

// ─── Image Processing: Resize + WebP conversion ───
$maxWidth = 1200;
$targetHeight = 1500;
$quality = 92;
$useWebP = function_exists('imagewebp');
$finalExt = $useWebP ? 'webp' : strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$filename = date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $finalExt;
$destination = $uploadDir . $filename;

$processed = false;

if (function_exists('imagecreatefromjpeg')) {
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

        // Center-crop to 4:5 ratio then resize to 1200x1500
        $targetRatio = $maxWidth / $targetHeight; // 0.8
        $srcRatio = $origW / $origH;

        $sx = 0; $sy = 0; $sw = $origW; $sh = $origH;
        if ($srcRatio > $targetRatio) {
            // Source is wider — crop sides
            $sw = intval($origH * $targetRatio);
            $sx = intval(($origW - $sw) / 2);
        } elseif ($srcRatio < $targetRatio) {
            // Source is taller — crop top/bottom
            $sh = intval($origW / $targetRatio);
            $sy = intval(($origH - $sh) / 2);
        }

        $newW = $maxWidth;
        $newH = $targetHeight;

        $resized = imagecreatetruecolor($newW, $newH);
        if ($mime === 'image/png') {
            imagealphablending($resized, false);
            imagesavealpha($resized, true);
        }
        imagecopyresampled($resized, $srcImage, 0, 0, $sx, $sy, $newW, $newH, $sw, $sh);
        imagedestroy($srcImage);
        $srcImage = $resized;

        if ($useWebP) {
            $processed = imagewebp($srcImage, $destination, $quality);
        } elseif ($mime === 'image/jpeg') {
            $processed = imagejpeg($srcImage, $destination, 92);
        } elseif ($mime === 'image/png') {
            $processed = imagepng($srcImage, $destination, 8);
        }

        imagedestroy($srcImage);
    }
}

// Fallback: just move the file as-is
if (!$processed) {
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif'])) {
        logAndError('Invalid file extension', 400);
    }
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