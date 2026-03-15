<?php
/**
 * Authentication Middleware
 * Validates admin token from Authorization header
 * Apply to all admin CRUD endpoints
 */

require_once __DIR__ . '/../config.php';

function requireAdmin(): int {
    $headers = getallheaders();
    // getallheaders() may use different casing on different servers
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
    if (empty($token)) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Invalid token format']);
        exit;
    }

    try {
        $pdo = getDB();
        $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = ?");
        $stmt->execute(["auth_token_$token"]);
        $row = $stmt->fetch();

        if (!$row) {
            http_response_code(401);
            echo json_encode(['success' => false, 'error' => 'Invalid or expired token']);
            exit;
        }

        $tokenData = json_decode($row['setting_value'], true);
        if (!$tokenData || strtotime($tokenData['expiry']) < time()) {
            // Clean up expired token
            $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute(["auth_token_$token"]);
            http_response_code(401);
            echo json_encode(['success' => false, 'error' => 'Token expired']);
            exit;
        }

        return (int)$tokenData['userId'];
    } catch (PDOException $e) {
        serverLog('Auth middleware DB error: ' . $e->getMessage(), 'ERROR');
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Authentication service unavailable']);
        exit;
    }
}
