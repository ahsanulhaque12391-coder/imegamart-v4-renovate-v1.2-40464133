<?php
/**
 * Payment Gateway API — bKash Tokenized Checkout
 * 
 * POST actions: save_settings, create_payment, execute_payment, query_payment, callback
 * GET: Returns payment settings (admin only)
 */
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/bKashCheckout.php';

try {
    $pdo = getDB();
} catch (Exception $e) {
    serverLog('Payment API DB connection failed: ' . $e->getMessage(), 'ERROR');
    jsonResponse(['success' => false, 'error' => 'ডাটাবেস সংযোগ ব্যর্থ'], 500);
}

// Ensure payment_settings table exists
try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS payment_settings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        gateway_name VARCHAR(50) UNIQUE NOT NULL,
        credentials TEXT NOT NULL,
        is_enabled TINYINT(1) DEFAULT 0,
        is_default TINYINT(1) DEFAULT 0,
        mode VARCHAR(20) DEFAULT 'live',
        payment_type VARCHAR(20) DEFAULT 'number',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    
    // Add payment_type column if missing (for existing installs)
    try {
        $pdo->query("SELECT payment_type FROM payment_settings LIMIT 0");
    } catch (PDOException $e) {
        $pdo->exec("ALTER TABLE payment_settings ADD COLUMN payment_type VARCHAR(20) DEFAULT 'number' AFTER mode");
    }
} catch (PDOException $e) {
    serverLog('payment_settings table creation failed: ' . $e->getMessage(), 'ERROR');
    jsonResponse(['success' => false, 'error' => 'payment_settings টেবিল তৈরি ব্যর্থ: ' . $e->getMessage()], 500);
}

// Ensure payment_transactions table exists
try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS payment_transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id VARCHAR(50) NOT NULL,
        payment_method VARCHAR(30) NOT NULL,
        payment_id VARCHAR(100) DEFAULT NULL,
        trx_id VARCHAR(100) DEFAULT NULL,
        amount DECIMAL(10,2) DEFAULT 0,
        payer_reference VARCHAR(100) DEFAULT NULL,
        status VARCHAR(30) DEFAULT 'initiated',
        raw_response TEXT DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_order_id (order_id),
        INDEX idx_payment_id (payment_id),
        INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
} catch (PDOException $e) {
    serverLog('payment_transactions table creation failed: ' . $e->getMessage(), 'ERROR');
}

$method = $_SERVER['REQUEST_METHOD'];

// ─── GET: Payment gateway settings ───
if ($method === 'GET') {
    requireAdmin(['admin', 'moderator']);
    
    try {
        $stmt = $pdo->prepare("SELECT * FROM payment_settings");
        $result = [];
        foreach ($stmt->execute() ? $stmt->fetchAll() : [] as $row) {
            $creds = json_decode($row['credentials'], true) ?: [];
            // Mask secrets
            foreach ($creds as $k => $v) {
                if (in_array($k, ['app_secret', 'password'])) {
                    $creds[$k] = $v ? str_repeat('•', 8) : '';
                }
            }
            $result[$row['gateway_name']] = [
                'enabled' => (bool)$row['is_enabled'],
                'credentials' => $creds,
                'is_default' => (bool)$row['is_default'],
                'mode' => $row['mode'] ?? 'live',
                'payment_type' => $row['payment_type'] ?? 'number',
            ];
        }
        jsonResponse(['success' => true, 'data' => $result]);
    } catch (PDOException $e) {
        serverLog('Payment GET error: ' . $e->getMessage(), 'ERROR');
        jsonResponse(['success' => true, 'data' => []]);
    }
}

// ─── POST: Payment operations ───
if ($method === 'POST') {
    $data = getInput();
    $action = $data['action'] ?? '';
    
    switch ($action) {
        case 'save_settings':
            requireAdmin(['admin', 'moderator']);
            $gateway = sanitize($data['gateway_name'] ?? '', 50);
            $credentials = $data['credentials'] ?? [];
            $enabled = (bool)($data['enabled'] ?? false);
            $isDefault = (bool)($data['is_default'] ?? false);
            $mode = sanitize($data['mode'] ?? 'live', 20);
            $paymentType = sanitize($data['payment_type'] ?? 'number', 20);
            serverLog("Payment save_settings called: gateway={$gateway}, enabled=" . ($enabled ? 'true' : 'false') . ", mode={$mode}, type={$paymentType}, creds_keys=" . implode(',', array_keys($credentials)), 'INFO');

            if (!$gateway || !in_array($gateway, ['bkash', 'cod', 'nagad'])) {
                logAndError('Invalid gateway name: ' . $gateway, 400);
            }

            // Preserve masked secrets
            try {
                $stmt = $pdo->prepare("SELECT credentials FROM payment_settings WHERE gateway_name = ?");
                $stmt->execute([$gateway]);
                $existing = json_decode($stmt->fetchColumn() ?: '{}', true);
                foreach ($credentials as $key => $value) {
                    if ($value === str_repeat('•', 8) && !empty($existing[$key])) {
                        $credentials[$key] = $existing[$key];
                    }
                }
            } catch (PDOException $e) { /* first time */ }

            try {
                if ($isDefault) {
                    $pdo->exec("UPDATE payment_settings SET is_default = 0");
                }
                
                $stmt = $pdo->prepare("INSERT INTO payment_settings (gateway_name, credentials, is_enabled, is_default, mode, payment_type) 
                    VALUES (?, ?, ?, ?, ?, ?) 
                    ON DUPLICATE KEY UPDATE credentials = VALUES(credentials), is_enabled = VALUES(is_enabled), is_default = VALUES(is_default), mode = VALUES(mode), payment_type = VALUES(payment_type)");
                $stmt->execute([$gateway, json_encode($credentials), $enabled ? 1 : 0, $isDefault ? 1 : 0, $mode, $paymentType]);
                
                serverLog("Payment settings saved: $gateway");
                jsonResponse(['success' => true, 'message' => 'Settings saved']);
            } catch (PDOException $e) {
                logAndError('Failed to save: ' . $e->getMessage(), 500);
            }
            break;

        case 'create_payment':
            // Public — customer initiates payment
            $amount = floatval($data['amount'] ?? 0);
            $orderId = sanitize($data['order_id'] ?? '', 50);
            $callbackURL = sanitize($data['callback_url'] ?? '', 500);
            
            if ($amount <= 0) logAndError('Invalid amount', 400);
            if (!$orderId) logAndError('order_id required', 400);
            if (!$callbackURL) logAndError('callback_url required', 400);

            if (!function_exists('curl_init')) {
                serverLog('bKash payment failed: cURL extension not loaded', 'ERROR');
                logAndError('সার্ভারে cURL এক্সটেনশন নেই। হোস্টিং প্রোভাইডারকে cURL enable করতে বলুন।', 500);
            }
            
            $bkash = getBkashInstance($pdo);
            if (!$bkash) {
                serverLog('bKash create_payment failed: no valid bKash configuration found in payment_settings table', 'ERROR');
                logAndError('bKash কনফিগার করা হয়নি। অ্যাডমিন প্যানেল → কুরিয়ার → bKash ট্যাবে credentials সেট করুন এবং সেভ করুন।', 400);
            }
            
            try {
                $result = $bkash->createPayment($amount, $orderId, $callbackURL);
                jsonResponse(['success' => true, 'data' => $result]);
            } catch (Exception $e) {
                serverLog('bKash createPayment exception: ' . $e->getMessage(), 'ERROR');
                jsonResponse(['success' => false, 'error' => 'bKash পেমেন্ট তৈরি ব্যর্থ: ' . $e->getMessage()], 400);
            }
            break;

        case 'execute_payment':
            // Called after customer completes bKash flow
            $paymentID = sanitize($data['paymentID'] ?? '', 100);
            if (!$paymentID) logAndError('paymentID required', 400);
            
            $bkash = getBkashInstance($pdo);
            if (!$bkash) logAndError('bKash not configured', 400);
            
            try {
                $result = $bkash->executePayment($paymentID);
                
                // Verify successful transaction
                if (($result['statusCode'] ?? '') === '0000' && ($result['transactionStatus'] ?? '') === 'Completed') {
                    // Update payment_transactions
                    $pdo->prepare("UPDATE payment_transactions SET status = 'completed', trx_id = ?, amount = ?, payer_reference = ?, raw_response = ? WHERE payment_id = ?")
                        ->execute([
                            $result['trxID'] ?? '',
                            $result['amount'] ?? 0,
                            $result['payerReference'] ?? '',
                            json_encode($result),
                            $paymentID,
                        ]);
                    
                    // Update order payment status
                    $stmt = $pdo->prepare("SELECT order_id FROM payment_transactions WHERE payment_id = ?");
                    $stmt->execute([$paymentID]);
                    $orderId = $stmt->fetchColumn();
                    if ($orderId) {
                        $pdo->prepare("UPDATE orders SET payment = 'bkash', payment_txn_id = ?, status = 'confirmed' WHERE order_id = ?")
                            ->execute([$result['trxID'] ?? '', $orderId]);
                    }
                    
                    serverLog("bKash payment completed: $paymentID, TrxID: " . ($result['trxID'] ?? ''));
                    jsonResponse(['success' => true, 'data' => $result]);
                } else {
                    $pdo->prepare("UPDATE payment_transactions SET status = 'failed', raw_response = ? WHERE payment_id = ?")
                        ->execute([json_encode($result), $paymentID]);
                    
                    jsonResponse(['success' => false, 'error' => $result['statusMessage'] ?? 'Payment failed', 'data' => $result], 400);
                }
            } catch (Exception $e) {
                jsonResponse(['success' => false, 'error' => $e->getMessage()], 400);
            }
            break;

        case 'query_payment':
            requireAdmin(['admin', 'moderator']);
            $paymentID = sanitize($data['paymentID'] ?? '', 100);
            if (!$paymentID) logAndError('paymentID required', 400);
            
            $bkash = getBkashInstance($pdo);
            if (!$bkash) logAndError('bKash not configured', 400);
            
            try {
                $result = $bkash->queryPayment($paymentID);
                jsonResponse(['success' => true, 'data' => $result]);
            } catch (Exception $e) {
                jsonResponse(['success' => false, 'error' => $e->getMessage()], 400);
            }
            break;

        case 'callback':
            // bKash callback handler
            $paymentID = sanitize($data['paymentID'] ?? $_GET['paymentID'] ?? '', 100);
            $status = sanitize($data['status'] ?? $_GET['status'] ?? '', 50);
            
            if ($status === 'success' && $paymentID) {
                // Execute the payment
                $bkash = getBkashInstance($pdo);
                if ($bkash) {
                    try {
                        $result = $bkash->executePayment($paymentID);
                        if (($result['statusCode'] ?? '') === '0000') {
                            $pdo->prepare("UPDATE payment_transactions SET status = 'completed', trx_id = ?, amount = ?, raw_response = ? WHERE payment_id = ?")
                                ->execute([$result['trxID'] ?? '', $result['amount'] ?? 0, json_encode($result), $paymentID]);
                            
                            jsonResponse(['success' => true, 'message' => 'Payment completed', 'data' => $result]);
                        }
                    } catch (Exception $e) { /* fall through */ }
                }
            }
            
            // Failed or cancelled
            if ($paymentID) {
                $pdo->prepare("UPDATE payment_transactions SET status = ? WHERE payment_id = ?")
                    ->execute([$status === 'cancel' ? 'cancelled' : 'failed', $paymentID]);
            }
            
            jsonResponse(['success' => false, 'error' => 'Payment ' . ($status ?: 'failed')], 400);
            break;

        default:
            logAndError('Invalid action', 400);
    }
}

function getBkashInstance(PDO $pdo): ?BkashCheckout {
    try {
        $stmt = $pdo->prepare("SELECT * FROM payment_settings WHERE gateway_name = 'bkash' AND is_enabled = 1");
        $stmt->execute();
        $row = $stmt->fetch();
        if (!$row) return null;
        
        $creds = json_decode($row['credentials'], true) ?: [];
        if (empty($creds['app_key'])) return null;
        
        // Set base URL based on mode
        if (($row['mode'] ?? 'live') === 'sandbox') {
            $creds['base_url'] = 'https://tokenized.sandbox.bka.sh/v1.2.0-beta';
        } else {
            $creds['base_url'] = $creds['base_url'] ?? 'https://tokenized.pay.bka.sh/v1.2.0-beta';
        }
        
        return new BkashCheckout($pdo, $creds);
    } catch (PDOException $e) {
        return null;
    }
}

function logAndError(string $msg, int $code = 400): void {
    serverLog("Payment API: $msg", 'ERROR');
    jsonResponse(['success' => false, 'error' => $msg], $code);
}
