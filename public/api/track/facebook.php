<?php
/**
 * Facebook Conversions API (CAPI) server-side event forwarder.
 * Receives events from frontend and sends to Graph API.
 */
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'error' => 'POST only']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
if (!$input) {
    echo json_encode(['success' => false, 'error' => 'Invalid JSON']);
    exit;
}

$pixelId = $input['pixel_id'] ?? '';
$accessToken = $input['access_token'] ?? '';

if (!$pixelId || !$accessToken) {
    echo json_encode(['success' => false, 'error' => 'Missing pixel_id or access_token']);
    exit;
}

// Build user_data with SHA256 hashing
$userData = [];
$rawUser = $input['user_data'] ?? [];

if (!empty($rawUser['email'])) {
    $userData['em'] = [hash('sha256', strtolower(trim($rawUser['email'])))];
}
if (!empty($rawUser['phone'])) {
    $phone = preg_replace('/[^0-9]/', '', $rawUser['phone']);
    $userData['ph'] = [hash('sha256', $phone)];
}

// IP from server (most reliable)
$userData['client_ip_address'] = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? '';
$userData['client_user_agent'] = $rawUser['client_user_agent'] ?? ($_SERVER['HTTP_USER_AGENT'] ?? '');

if (!empty($rawUser['fbc'])) $userData['fbc'] = $rawUser['fbc'];
if (!empty($rawUser['fbp'])) $userData['fbp'] = $rawUser['fbp'];
if (!empty($rawUser['external_id'])) {
    $userData['external_id'] = hash('sha256', $rawUser['external_id']);
}

// Build event
$event = [
    'event_name' => $input['event_name'] ?? 'PageView',
    'event_time' => $input['event_time'] ?? time(),
    'event_id' => $input['event_id'] ?? uniqid('evt_'),
    'event_source_url' => $input['page_url'] ?? '',
    'action_source' => 'website',
    'user_data' => $userData,
];

if (!empty($input['custom_data'])) {
    $event['custom_data'] = $input['custom_data'];
}

// Build Graph API payload
$graphPayload = [
    'data' => [$event],
    'access_token' => $accessToken,
];

// Include test_event_code if provided (for Meta Events Manager debugging)
if (!empty($input['test_event_code'])) {
    $graphPayload['test_event_code'] = $input['test_event_code'];
}

// Send to Facebook Graph API
$url = "https://graph.facebook.com/v19.0/{$pixelId}/events";
$payload = json_encode($graphPayload);

$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 10,
    CURLOPT_SSL_VERIFYPEER => true,
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

if ($curlError) {
    echo json_encode(['success' => false, 'error' => 'cURL error: ' . $curlError]);
    exit;
}

echo json_encode([
    'success' => $httpCode >= 200 && $httpCode < 300,
    'http_code' => $httpCode,
    'response' => json_decode($response, true),
]);
