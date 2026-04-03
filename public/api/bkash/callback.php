<?php
/**
 * bKash Callback Handler
 * Receives redirect from bKash after customer approval/cancel
 * Executes payment server-side then redirects to frontend
 * PHP 7.4 compatible
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/token.php';

$paymentID = isset($_GET['paymentID']) ? $_GET['paymentID'] : (isset($_POST['paymentID']) ? $_POST['paymentID'] : '');
$status = isset($_GET['status']) ? $_GET['status'] : (isset($_POST['status']) ? $_POST['status'] : '');

// Determine frontend base URL
$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : 'localhost';
$frontendBase = $protocol . '://' . $host;

// Cancelled by user
if ($status === 'cancel') {
    $pdo = getDB();
    if ($paymentID && preg_match('/^[A-Za-z0-9]+$/', $paymentID)) {
        try {
            $pdo->prepare("UPDATE payment_transactions SET status = 'cancelled' WHERE payment_id = ?")
                ->execute(array($paymentID));
        } catch (PDOException $e) {}
    }
    header('Location: ' . $frontendBase . '/bkash/callback?status=cancel&paymentID=' . urlencode($paymentID));
    exit;
}

// Failed
if ($status === 'failure' || empty($paymentID) || !preg_match('/^[A-Za-z0-9]+$/', $paymentID)) {
    $pdo = getDB();
    if ($paymentID && preg_match('/^[A-Za-z0-9]+$/', $paymentID)) {
        try {
            $pdo->prepare("UPDATE payment_transactions SET status = 'failed' WHERE payment_id = ?")
                ->execute(array($paymentID));
        } catch (PDOException $e) {}
    }
    header('Location: ' . $frontendBase . '/bkash/callback?status=failure&paymentID=' . urlencode($paymentID));
    exit;
}

// Success — execute payment server-side
$credentials = getBkashCredentials();
if (!$credentials) {
    header('Location: ' . $frontendBase . '/bkash/callback?status=failure&paymentID=' . urlencode($paymentID) . '&error=not_configured');
    exit;
}

try {
    $token = grantBkashToken($credentials);
    $pdo = getDB();

    $url = $credentials['base_url'] . '/tokenized/checkout/execute';
    $body = json_encode(array('paymentID' => $paymentID));
    $headers = array(
        'Content-Type: application/json',
        'Accept: application/json',
        'Authorization: ' . $token,
        'X-APP-Key: ' . $credentials['app_key'],
    );

    $response = bkashCurlPost($url, $body, $headers);

    $statusCode = isset($response['statusCode']) ? $response['statusCode'] : '';
    $txnStatus = isset($response['transactionStatus']) ? $response['transactionStatus'] : '';
    $trxID = isset($response['trxID']) ? $response['trxID'] : '';
    $paidAmount = isset($response['amount']) ? floatval($response['amount']) : 0;

    if ($statusCode === '0000' && $txnStatus === 'Completed') {
        // Verify amount
        $stmt = $pdo->prepare("SELECT order_id, amount FROM payment_transactions WHERE payment_id = ?");
        $stmt->execute(array($paymentID));
        $txnRow = $stmt->fetch(PDO::FETCH_ASSOC);

        $amountValid = true;
        $orderId = '';
        if ($txnRow) {
            $expectedAmount = floatval($txnRow['amount']);
            $orderId = $txnRow['order_id'];
            if ($expectedAmount > 0 && abs($expectedAmount - $paidAmount) > 1) {
                $amountValid = false;
                if (function_exists('serverLog')) {
                    serverLog("bKash callback AMOUNT MISMATCH: expected=$expectedAmount, paid=$paidAmount", 'ERROR');
                }
                $pdo->prepare("UPDATE payment_transactions SET status = 'amount_mismatch', raw_response = ? WHERE payment_id = ?")
                    ->execute(array(json_encode($response), $paymentID));
            }
        }

        if ($amountValid) {
            // Update transaction
            $pdo->prepare("UPDATE payment_transactions SET status = 'completed', trx_id = ?, amount = ?, raw_response = ? WHERE payment_id = ?")
                ->execute(array($trxID, $paidAmount, json_encode($response), $paymentID));

            // Update order
            if ($orderId) {
                $pdo->prepare("UPDATE orders SET payment = 'bkash', payment_txn_id = ?, status = 'confirmed' WHERE order_id = ?")
                    ->execute(array($trxID, $orderId));
            }

            if (function_exists('serverLog')) {
                serverLog("bKash callback success: paymentID=$paymentID, trxID=$trxID, amount=$paidAmount");
            }

            header('Location: ' . $frontendBase . '/bkash/callback?status=success&paymentID=' . urlencode($paymentID) . '&trxID=' . urlencode($trxID));
            exit;
        }

        // Amount mismatch
        header('Location: ' . $frontendBase . '/bkash/callback?status=failure&paymentID=' . urlencode($paymentID) . '&error=amount_mismatch');
        exit;
    }

    // Execution failed
    $pdo->prepare("UPDATE payment_transactions SET status = 'failed', raw_response = ? WHERE payment_id = ?")
        ->execute(array(json_encode($response), $paymentID));

    $errorMsg = isset($response['statusMessage']) ? $response['statusMessage'] : 'execution_failed';
    header('Location: ' . $frontendBase . '/bkash/callback?status=failure&paymentID=' . urlencode($paymentID) . '&error=' . urlencode($errorMsg));
    exit;

} catch (Exception $e) {
    if (function_exists('serverLog')) {
        serverLog('bKash callback exception: ' . $e->getMessage(), 'ERROR');
    }
    header('Location: ' . $frontendBase . '/bkash/callback?status=failure&paymentID=' . urlencode($paymentID) . '&error=' . urlencode($e->getMessage()));
    exit;
}
