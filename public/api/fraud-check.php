<?php
/**
 * Public Fraud Check API — for checkout flow
 * Uses courier API to check phone fraud history
 * Rate-limited to prevent abuse
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/middleware/rate_limit.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST') {
    logAndError('Only POST allowed', 405);
}

$data = getInput();
$phone = sanitize($data['phone'] ?? '', 20);

if (!$phone || !preg_match('/^01[3-9]\d{8}$/', $phone)) {
    logAndError('সঠিক ফোন নম্বর দিন', 400);
}

// Rate limit: 20 checks per 5 minutes per IP
rateLimit('fraud_check_public', 20, 300);

$results = [];

// Load courier settings
try {
    $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = ?");
    
    // Steadfast
    $stmt->execute(['courier_steadfast']);
    $sfRow = $stmt->fetch();
    if ($sfRow) {
        $sfConfig = json_decode($sfRow['setting_value'], true);
        if (!empty($sfConfig['credentials']['api_key']) && !empty($sfConfig['enabled'])) {
            try {
                require_once __DIR__ . '/courier/SteadfastCourier.php';
                $sf = new SteadfastCourier($sfConfig['credentials']);
                $sfData = $sf->fraudCheck($phone);
                $d = $sfData['data'] ?? $sfData;
                $delivered = intval($d['delivery_count'] ?? $d['total_delivered'] ?? $d['delivered'] ?? 0);
                $returned = intval($d['return_count'] ?? $d['total_return'] ?? $d['returned'] ?? 0);
                $cancelled = intval($d['cancelled_count'] ?? $d['cancelled'] ?? 0);
                $total = intval($d['total_parcel'] ?? $d['total_count'] ?? 0) ?: ($delivered + $returned + $cancelled);
                $flagged = ($d['fraud_status'] ?? 0) == 1 || !empty($d['is_fraud']) || !empty($d['flagged']);
                
                $results[] = [
                    'source' => 'steadfast',
                    'available' => true,
                    'totalDelivered' => $delivered,
                    'totalReturned' => $returned,
                    'totalCancelled' => $cancelled,
                    'totalParcels' => $total,
                    'deliveryRate' => $total > 0 ? round(($delivered / $total) * 100) : 0,
                    'returnRate' => $total > 0 ? round(($returned / $total) * 100) : 0,
                    'flagged' => $flagged,
                ];
            } catch (Exception $e) {
                $results[] = [
                    'source' => 'steadfast',
                    'available' => false,
                    'error' => $e->getMessage(),
                ];
            }
        }
    }
} catch (PDOException $e) {
    // DB error — continue without courier data
}

// Calculate combined risk
$riskLevel = 'safe';
$riskScore = 0;
$codBlocked = false;

foreach ($results as $r) {
    if (!($r['available'] ?? false)) continue;
    if ($r['flagged'] ?? false) { $riskLevel = 'high'; $riskScore = max($riskScore, 90); $codBlocked = true; }
    if (($r['returnRate'] ?? 0) > 50) { $riskLevel = 'high'; $riskScore = max($riskScore, 80); $codBlocked = true; }
    elseif (($r['returnRate'] ?? 0) > 25) { if ($riskLevel !== 'high') $riskLevel = 'medium'; $riskScore = max($riskScore, 50); }
    if (($r['totalCancelled'] ?? 0) > 5) { if ($riskLevel !== 'high') $riskLevel = 'medium'; $riskScore = max($riskScore, 45); }
}

jsonResponse([
    'success' => true,
    'riskLevel' => $riskLevel,
    'riskScore' => $riskScore,
    'codBlocked' => $codBlocked,
    'courierData' => $results,
]);
