<?php
/**
 * Database & Application Configuration
 * 
 * SECURITY: Create a config.local.php file with your real credentials.
 * The config.local.php file should NOT be committed to version control.
 * 
 * Example config.local.php:
 * <?php
 * define('DB_HOST', 'localhost');
 * define('DB_NAME', 'your_database');
 * define('DB_USER', 'your_db_user');
 * define('DB_PASS', 'your_db_password');
 * define('SITE_DOMAIN', 'https://yourdomain.com');
 * define('SETUP_KEY', 'your_random_setup_key');
 */

// Load local configuration (not committed to git)
$localConfig = __DIR__ . '/config.local.php';
if (file_exists($localConfig)) {
    require_once $localConfig;
} else {
    // Fallback defaults — CHANGE THESE for production
    define('DB_HOST', 'localhost');
    define('DB_NAME', 'your_database_name');
    define('DB_USER', 'your_database_user');
    define('DB_PASS', 'your_database_password');
    define('SITE_DOMAIN', '*'); // Set to your actual domain in production
    define('SETUP_KEY', ''); // Set a random key to protect setup
}

// Load utilities
require_once __DIR__ . '/utils/logger.php';

// CORS Headers — restrict to actual domain in production
$allowedOrigin = defined('SITE_DOMAIN') && SITE_DOMAIN !== '*' ? SITE_DOMAIN : '*';
header("Access-Control-Allow-Origin: $allowedOrigin");
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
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
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );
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
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function getInput(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    if (!is_array($data)) return [];
    return $data;
}

/**
 * Sanitize a string input
 */
function sanitize(string $value, int $maxLen = 500): string {
    $value = trim($value);
    $value = strip_tags($value);
    $value = htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
    return mb_substr($value, 0, $maxLen);
}
