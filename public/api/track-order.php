<?php
/**
 * Order Tracking API — Public
 * Allows customers to check order status by order_id + phone
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/middleware/rate_limit.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'GET') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

rateLimit('track_order', 20, 60);

$orderId = sanitize($_GET['order_id'] ?? '', 50);
$phone = preg_replace('/[^0-9]/', '', sanitize($_GET['phone'] ?? '', 20));

if (!$orderId || !$phone) {
    jsonResponse(['error' => 'অর্ডার আইডি এবং ফোন নম্বর দিন'], 400);
}

if (!preg_match('/^01[3-9]\d{8}$/', $phone)) {
    jsonResponse(['error' => 'সঠিক ফোন নম্বর দিন'], 400);
}

$pdo = getDB();

$stmt = $pdo->prepare("SELECT id, order_id, customer_name, district, status, tracking_number, courier_name, subtotal, delivery, discount, total, payment, created_at FROM orders WHERE order_id = ? AND customer_phone = ?");
$stmt->execute([$orderId, $phone]);
$order = $stmt->fetch();

if (!$order) {
    jsonResponse(['error' => 'অর্ডার পাওয়া যায়নি। অর্ডার আইডি ও ফোন নম্বর সঠিক কিনা দেখুন।'], 404);
}

// Fetch order items
$itemStmt = $pdo->prepare("SELECT product_name, variant, quantity, price, total FROM order_items WHERE order_id = ?");
$itemStmt->execute([$order['id']]);
$items = $itemStmt->fetchAll();

jsonResponse([
    'success' => true,
    'order' => [
        'orderId' => $order['order_id'],
        'customerName' => $order['customer_name'],
        'district' => $order['district'],
        'status' => $order['status'],
        'trackingNumber' => $order['tracking_number'],
        'courierName' => $order['courier_name'],
        'subtotal' => floatval($order['subtotal']),
        'delivery' => floatval($order['delivery']),
        'discount' => floatval($order['discount'] ?? 0),
        'total' => floatval($order['total']),
        'payment' => $order['payment'],
        'createdAt' => $order['created_at'],
        'items' => $items,
    ],
]);
