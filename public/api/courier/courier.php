<?php
/**
 * Courier API — Unified endpoint for courier operations
 * 
 * POST actions: save_settings, create_order, track, cancel, test_connection, get_locations
 * GET: Returns courier settings (admin only)
 */
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/CourierManager.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

// ─── GET: Retrieve courier settings ───
if ($method === 'GET') {
    requireAdmin(['admin', 'moderator']);
    
    $manager = new CourierManager($pdo);
    $settings = $manager->getSettings();
    
    // Mask sensitive credentials
    $masked = [];
    foreach ($settings as $name => $config) {
        $creds = $config['credentials'];
        $maskedCreds = [];
        foreach ($creds as $key => $value) {
            if (in_array($key, ['client_secret', 'password', 'secret_key', 'app_secret'])) {
                $maskedCreds[$key] = $value ? str_repeat('•', 8) : '';
            } else {
                $maskedCreds[$key] = $value;
            }
        }
        $masked[$name] = [
            'enabled' => $config['enabled'],
            'is_default' => $config['is_default'],
            'credentials' => $maskedCreds,
        ];
    }
    
    jsonResponse(['success' => true, 'data' => $masked]);
}

// ─── POST: Courier operations ───
if ($method === 'POST') {
    $data = getInput();
    $action = $data['action'] ?? '';
    
    switch ($action) {
        case 'save_settings':
            requireAdmin(['admin', 'moderator']);
            $courierName = sanitize($data['courier_name'] ?? '', 50);
            $credentials = $data['credentials'] ?? [];
            $enabled = (bool)($data['enabled'] ?? false);
            $isDefault = (bool)($data['is_default'] ?? false);
            
            if (!$courierName) logAndError('courier_name is required', 400);
            if (!in_array($courierName, ['pathao', 'steadfast', 'bkash'])) {
                logAndError('Invalid courier/payment name', 400);
            }

            // For updates, preserve existing secrets if masked values sent
            $manager = new CourierManager($pdo);
            $existing = $manager->getSettings()[$courierName]['credentials'] ?? [];
            foreach ($credentials as $key => $value) {
                if ($value === str_repeat('•', 8) && !empty($existing[$key])) {
                    $credentials[$key] = $existing[$key];
                }
            }
            
            if ($manager->saveSettings($courierName, $credentials, $enabled, $isDefault)) {
                serverLog("Courier settings saved: $courierName");
                jsonResponse(['success' => true, 'message' => 'Settings saved']);
            } else {
                logAndError('Failed to save settings', 500);
            }
            break;

        case 'test_connection':
            requireAdmin(['admin', 'moderator']);
            $courierName = sanitize($data['courier_name'] ?? '', 50);
            
            $manager = new CourierManager($pdo);
            $courier = $manager->getCourier($courierName);
            
            if (!$courier) {
                // Try to instantiate directly with provided or stored credentials even if not enabled
                $settings = $manager->getSettings();
                $config = $settings[$courierName] ?? null;
                if (!$config || empty($config['credentials'])) {
                    logAndError("'$courierName' কনফিগার করা হয়নি। প্রথমে credentials সেভ করুন তারপর টেস্ট করুন।", 400);
                }
                // Temporarily create courier instance for testing
                try {
                    if ($courierName === 'pathao') {
                        require_once __DIR__ . '/PathaoCourier.php';
                        $courier = new PathaoCourier($pdo, $config['credentials']);
                    } elseif ($courierName === 'steadfast') {
                        require_once __DIR__ . '/SteadfastCourier.php';
                        $courier = new SteadfastCourier($config['credentials']);
                    } else {
                        logAndError("Unknown courier: $courierName", 400);
                    }
                } catch (Exception $e) {
                    jsonResponse(['success' => false, 'error' => 'Courier তৈরি করতে ব্যর্থ: ' . $e->getMessage()], 400);
                }
            }
            
            try {
                if ($courierName === 'pathao') {
                    $stores = $courier->getStores();
                    jsonResponse(['success' => true, 'message' => 'Pathao সংযুক্ত হয়েছে!', 'data' => ['stores' => $stores]]);
                } elseif ($courierName === 'steadfast') {
                    $balance = $courier->getBalance();
                    jsonResponse(['success' => true, 'message' => 'Steadfast সংযুক্ত হয়েছে!', 'data' => $balance]);
                }
            } catch (Exception $e) {
                $errMsg = $e->getMessage();
                // Add helpful hints for common Pathao errors
                if ($courierName === 'pathao') {
                    if (strpos($errMsg, '401') !== false || strpos($errMsg, 'Unauthorized') !== false) {
                        $errMsg .= ' — Client ID, Secret, Username বা Password ভুল হতে পারে।';
                    } elseif (strpos($errMsg, 'Could not resolve') !== false || strpos($errMsg, 'curl') !== false) {
                        $errMsg .= ' — Base URL চেক করুন। Production: https://api-hermes.pathao.com/aladdin/api/v1';
                    }
                }
                jsonResponse(['success' => false, 'error' => $errMsg], 400);
            }
            break;

        case 'create_order':
            requireAdmin(['admin', 'moderator']);
            $courierName = sanitize($data['courier_name'] ?? '', 50);
            $orderData = $data['order_data'] ?? [];
            
            $manager = new CourierManager($pdo);
            $courier = $courierName ? $manager->getCourier($courierName) : $manager->getDefaultCourier();
            $actualName = $courierName ?: $manager->getDefaultCourierName();
            
            if (!$courier) {
                logAndError('No courier configured', 400);
            }
            
            try {
                $result = $courier->createDeliveryOrder($orderData);
                
                // Update order with courier info
                if (!empty($data['order_id'])) {
                    $consignmentId = $result['consignment_id'] ?? '';
                    $trackingCode = $result['tracking_code'] ?? $consignmentId;
                    
                    $pdo->prepare("UPDATE orders SET courier_name = ?, tracking_number = ? WHERE order_id = ?")
                        ->execute([$actualName, $consignmentId, $data['order_id']]);
                    
                    // Store in courier_orders table
                    $pdo->prepare("INSERT INTO courier_orders (order_id, courier_name, consignment_id, tracking_code, status, raw_response) VALUES (?, ?, ?, ?, 'pending', ?)")
                        ->execute([
                            $data['order_id'],
                            $actualName,
                            $consignmentId,
                            $trackingCode,
                            json_encode($result['raw'] ?? []),
                        ]);
                }
                
                serverLog("Courier order created via $actualName for order: " . ($data['order_id'] ?? 'unknown'));
                jsonResponse(['success' => true, 'data' => $result]);
            } catch (Exception $e) {
                serverLog("Courier order failed: " . $e->getMessage(), 'ERROR');
                jsonResponse(['success' => false, 'error' => $e->getMessage()], 400);
            }
            break;

        case 'track':
            requireAdmin(['admin', 'moderator']);
            $courierName = sanitize($data['courier_name'] ?? '', 50);
            $consignmentId = sanitize($data['consignment_id'] ?? '', 100);
            
            if (!$consignmentId) logAndError('consignment_id required', 400);
            
            $manager = new CourierManager($pdo);
            $courier = $manager->getCourier($courierName);
            
            if (!$courier) logAndError("Courier '$courierName' not available", 400);
            
            try {
                $status = $courier->trackParcel($consignmentId);
                
                // Update courier_orders table
                $statusValue = $status['delivery_status'] ?? $status['status'] ?? $status['order_status'] ?? 'unknown';
                $pdo->prepare("UPDATE courier_orders SET status = ?, last_update = NOW(), raw_response = ? WHERE consignment_id = ?")
                    ->execute([$statusValue, json_encode($status), $consignmentId]);
                
                jsonResponse(['success' => true, 'data' => $status]);
            } catch (Exception $e) {
                jsonResponse(['success' => false, 'error' => $e->getMessage()], 400);
            }
            break;

        case 'cancel':
            requireAdmin(['admin', 'moderator']);
            $courierName = sanitize($data['courier_name'] ?? '', 50);
            $consignmentId = sanitize($data['consignment_id'] ?? '', 100);
            
            $manager = new CourierManager($pdo);
            $courier = $manager->getCourier($courierName);
            
            if (!$courier) logAndError("Courier '$courierName' not available", 400);
            
            try {
                $result = $courier->cancelDelivery($consignmentId);
                
                $pdo->prepare("UPDATE courier_orders SET status = 'cancelled' WHERE consignment_id = ?")
                    ->execute([$consignmentId]);
                
                jsonResponse(['success' => true, 'data' => $result]);
            } catch (Exception $e) {
                jsonResponse(['success' => false, 'error' => $e->getMessage()], 400);
            }
            break;

        case 'get_locations':
            requireAdmin(['admin', 'moderator']);
            $locationType = $data['type'] ?? '';
            $parentId = intval($data['parent_id'] ?? 0);
            
            $manager = new CourierManager($pdo);
            $courier = $manager->getCourier('pathao');
            
            if (!$courier) logAndError('Pathao not configured', 400);
            
            try {
                switch ($locationType) {
                    case 'cities':
                        jsonResponse(['success' => true, 'data' => $courier->getCities()]);
                    case 'zones':
                        jsonResponse(['success' => true, 'data' => $courier->getZones($parentId)]);
                    case 'areas':
                        jsonResponse(['success' => true, 'data' => $courier->getAreas($parentId)]);
                    default:
                        logAndError('Invalid location type', 400);
                }
            } catch (Exception $e) {
                jsonResponse(['success' => false, 'error' => $e->getMessage()], 400);
            }
            break;

        default:
            logAndError('Invalid action', 400);
    }
}

// logAndError is inherited from logger.php via config.php
