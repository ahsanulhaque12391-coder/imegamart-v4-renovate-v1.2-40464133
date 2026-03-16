<?php
/**
 * Health Check & Performance Monitor
 * GET: Returns system status, cache info, DB stats
 * Use: https://yourdomain.com/api/health.php
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/middleware/cache.php';

$status = ['status' => 'ok', 'timestamp' => date('c')];

// Database check
try {
    $pdo = getDB();
    $start = microtime(true);
    $pdo->query("SELECT 1");
    $dbTime = round((microtime(true) - $start) * 1000, 2);
    $status['database'] = ['status' => 'connected', 'ping_ms' => $dbTime];
    
    // Table row counts
    $tables = ['products', 'orders', 'order_items', 'customers', 'categories', 'coupons'];
    $counts = [];
    foreach ($tables as $t) {
        try {
            $counts[$t] = (int)$pdo->query("SELECT COUNT(*) FROM $t")->fetchColumn();
        } catch (\Exception $e) {
            $counts[$t] = 'error';
        }
    }
    $status['database']['tables'] = $counts;
} catch (\Exception $e) {
    $status['database'] = ['status' => 'error', 'error' => $e->getMessage()];
    $status['status'] = 'degraded';
}

// Cache check
try {
    $cache = AppCache::getInstance();
    $status['cache'] = [
        'driver' => $cache->getDriver(),
        'stats' => $cache->getStats(),
    ];
    
    // Test cache read/write speed
    $start = microtime(true);
    $cache->set('_health_test', 'ok', 10);
    $cache->get('_health_test');
    $cache->delete('_health_test');
    $cacheTime = round((microtime(true) - $start) * 1000, 2);
    $status['cache']['ping_ms'] = $cacheTime;
} catch (\Exception $e) {
    $status['cache'] = ['driver' => 'none', 'error' => $e->getMessage()];
}

// PHP info
$status['php'] = [
    'version' => PHP_VERSION,
    'memory_limit' => ini_get('memory_limit'),
    'max_upload' => ini_get('upload_max_filesize'),
    'max_post' => ini_get('post_max_size'),
    'opcache' => function_exists('opcache_get_status') ? 'enabled' : 'disabled',
    'gd' => extension_loaded('gd') ? 'enabled' : 'disabled',
    'webp_support' => function_exists('imagewebp') ? 'yes' : 'no',
];

// Disk usage
$uploadDir = __DIR__ . '/../uploads/products/';
if (is_dir($uploadDir)) {
    $imageCount = count(glob($uploadDir . '*.*'));
    $status['storage'] = [
        'product_images' => $imageCount,
    ];
}

// Server info
$status['server'] = [
    'software' => $_SERVER['SERVER_SOFTWARE'] ?? 'unknown',
    'is_litespeed' => stripos($_SERVER['SERVER_SOFTWARE'] ?? '', 'litespeed') !== false,
];

header('Cache-Control: no-cache');
jsonResponse($status);
