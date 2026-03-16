<?php
/**
 * Authentication Middleware — Cache-Optimized
 * Validates admin token from Authorization header
 * Uses cache layer to reduce DB hits on every admin request
 */

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/cache.php';

function requireAdmin(): int {
    $headers = getallheaders();
    $authHeader = '';
    foreach ($headers as $key => $value) {
        if (strtolower($key) === 'authorization') {
            $authHeader = $value;
            break;
        }
    }

    if (!$authHeader || strpos($authHeader, 'Bearer ') !== 0) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Authentication required']);
        exit;
    }

    $token = substr($authHeader, 7);
    if (empty($token) || strlen($token) !== 64) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Invalid token format']);
        exit;
    }

    // Check cache first (avoids DB query on every admin request)
    $cached = cacheGet("auth:token:$token");
    if ($cached !== null) {
        if (!empty($cached['valid']) && !empty($cached['userId'])) {
            return (int)$cached['userId'];
        }
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Invalid or expired token']);
        exit;
    }

    try {
        $pdo = getDB();
        $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = ?");
        $stmt->execute(["auth_token_$token"]);
        $row = $stmt->fetch();

        if (!$row) {
            cacheSet("auth:token:$token", ['valid' => false], 300);
            http_response_code(401);
            echo json_encode(['success' => false, 'error' => 'Invalid or expired token']);
            exit;
        }

        $tokenData = json_decode($row['setting_value'], true);
        if (!$tokenData || strtotime($tokenData['expiry']) < time()) {
            $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute(["auth_token_$token"]);
            cacheDelete("auth:token:$token");
            http_response_code(401);
            echo json_encode(['success' => false, 'error' => 'Token expired']);
            exit;
        }

        // Cache for remaining validity period
        $ttl = min(82800, strtotime($tokenData['expiry']) - time());
        cacheSet("auth:token:$token", ['valid' => true, 'userId' => $tokenData['userId']], $ttl);

        return (int)$tokenData['userId'];
    } catch (PDOException $e) {
        serverLog('Auth middleware DB error: ' . $e->getMessage(), 'ERROR');
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Authentication service unavailable']);
        exit;
    }
}
