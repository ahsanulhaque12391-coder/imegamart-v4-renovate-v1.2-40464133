<?php
/**
 * Simple file-based rate limiter for cPanel hosting
 * Uses /tmp or a writable directory for rate tracking
 */

function rateLimit($action = 'default', $maxAttempts = 30, $windowSeconds = 60) {
    $ip = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : 'unknown';
    $key = md5($action . '_' . $ip);

    $dir = sys_get_temp_dir() . '/rate_limits';
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
    }

    $file = $dir . '/' . $key . '.json';
    $data = array('attempts' => array(), 'blocked_until' => 0);

    if (file_exists($file)) {
        $raw = @file_get_contents($file);
        $decoded = $raw ? json_decode($raw, true) : null;
        if (is_array($decoded)) {
            $data = $decoded;
        }
    }

    if (!isset($data['attempts']) || !is_array($data['attempts'])) {
        $data['attempts'] = array();
    }
    if (!isset($data['blocked_until'])) {
        $data['blocked_until'] = 0;
    }

    if ($data['blocked_until'] > time()) {
        $retryAfter = $data['blocked_until'] - time();
        http_response_code(429);
        header('Retry-After: ' . $retryAfter);
        echo json_encode(array('success' => false, 'error' => 'Too many requests. Try again later.', 'retry_after' => $retryAfter));
        exit;
    }

    $cutoff = time() - (int) $windowSeconds;
    $filtered = array();
    foreach ($data['attempts'] as $attempt) {
        if ($attempt > $cutoff) {
            $filtered[] = $attempt;
        }
    }
    $data['attempts'] = $filtered;

    if (count($data['attempts']) >= (int) $maxAttempts) {
        $data['blocked_until'] = time() + (int) $windowSeconds;
        @file_put_contents($file, json_encode($data));
        http_response_code(429);
        header('Retry-After: ' . (int) $windowSeconds);
        echo json_encode(array('success' => false, 'error' => 'Rate limit exceeded. Please wait.', 'retry_after' => (int) $windowSeconds));
        exit;
    }

    $data['attempts'][] = time();
    @file_put_contents($file, json_encode($data));
}
