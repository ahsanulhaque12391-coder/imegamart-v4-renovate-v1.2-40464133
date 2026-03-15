<?php
/**
 * Simple file-based rate limiter for cPanel hosting
 * Uses /tmp or a writable directory for rate tracking
 */

function rateLimit(string $action = 'default', int $maxAttempts = 30, int $windowSeconds = 60): void {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $key = md5($action . '_' . $ip);
    
    $dir = sys_get_temp_dir() . '/rate_limits';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    
    $file = "$dir/$key.json";
    
    $data = ['attempts' => [], 'blocked_until' => 0];
    if (file_exists($file)) {
        $data = json_decode(file_get_contents($file), true) ?: $data;
    }
    
    // Check if currently blocked
    if ($data['blocked_until'] > time()) {
        $retryAfter = $data['blocked_until'] - time();
        http_response_code(429);
        header("Retry-After: $retryAfter");
        echo json_encode(['success' => false, 'error' => 'Too many requests. Try again later.', 'retry_after' => $retryAfter]);
        exit;
    }
    
    // Clean old attempts outside window
    $cutoff = time() - $windowSeconds;
    $data['attempts'] = array_values(array_filter($data['attempts'], fn($t) => $t > $cutoff));
    
    // Check if over limit
    if (count($data['attempts']) >= $maxAttempts) {
        $data['blocked_until'] = time() + $windowSeconds;
        file_put_contents($file, json_encode($data));
        http_response_code(429);
        header("Retry-After: $windowSeconds");
        echo json_encode(['success' => false, 'error' => 'Rate limit exceeded. Please wait.', 'retry_after' => $windowSeconds]);
        exit;
    }
    
    // Record this attempt
    $data['attempts'][] = time();
    file_put_contents($file, json_encode($data));
}
