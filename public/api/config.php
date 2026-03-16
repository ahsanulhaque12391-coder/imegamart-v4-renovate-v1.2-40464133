<?php
/**
 * Database & Application Configuration — Performance Optimized
 * 
 * SECURITY: Create a config.local.php file with your real credentials.
 */

// Load local configuration
$localConfig = __DIR__ . '/config.local.php';
if (file_exists($localConfig)) {
    require_once $localConfig;
} else {
    define('DB_HOST', 'localhost');
    define('DB_NAME', 'your_database_name');
    define('DB_USER', 'your_database_user');
    define('DB_PASS', 'your_database_password');
    define('SITE_DOMAIN', '*');
    define('SETUP_KEY', '');
}

// Load utilities
require_once __DIR__ . '/utils/logger.php';

// CORS Headers
$allowedOrigin = defined('SITE_DOMAIN') && SITE_DOMAIN !== '*' ? SITE_DOMAIN : '*';
header("Access-Control-Allow-Origin: $allowedOrigin");
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

// Preflight — respond immediately
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header('Access-Control-Max-Age: 86400'); // Cache preflight for 24h
    http_response_code(204); // No Content (faster than 200)
    exit;
}

function getDB(): PDO {
    static $pdo = null;
    if ($pdo !== null) return $pdo;
    
    try {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE  => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES    => false,
                PDO::ATTR_PERSISTENT          => true,  // Connection pooling
                PDO::MYSQL_ATTR_FOUND_ROWS    => true,
            ]
        );
        
        // Optimize MySQL session for read-heavy workload
        $pdo->exec("SET SESSION sql_mode='STRICT_TRANS_TABLES,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION'");
        $pdo->exec("SET SESSION group_concat_max_len = 1000000");
        
        return $pdo;
    } catch (PDOException $e) {
        serverLog('Database connection failed: ' . $e->getMessage(), 'CRITICAL');
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Database connection failed']);
        exit;
    }
}

function jsonResponse($data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function getInput(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    if (!is_array($data)) return [];
    return $data;
}

function sanitize(string $value, int $maxLen = 500): string {
    $value = trim($value);
    $value = strip_tags($value);
    $value = htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
    return mb_substr($value, 0, $maxLen);
}
