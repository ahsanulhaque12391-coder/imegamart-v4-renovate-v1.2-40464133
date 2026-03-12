<?php
require_once __DIR__ . '/config.php';
$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $status = $_GET['status'] ?? '';
    $search = $_GET['search'] ?? '';
    
    $sql = "SELECT * FROM orders WHERE 1=1";
    $params = [];
    
    if ($status && $status !== 'all') {
        $sql .= " AND status = ?";
        $params[] = $status;
    }
    if ($search) {
        $sql .= " AND (order_id LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)";
        $s = "%$search%";
        $params = array_merge($params, [$s, $s, $s]);
    }
    $sql .= " ORDER BY created_at DESC";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    jsonResponse($stmt->fetchAll());
}

if ($method === 'POST') {
    $data = getInput();
    $stmt = $pdo->prepare("INSERT INTO orders (order_id, customer_name, customer_phone, district, address, product_name, quantity, variant, subtotal, delivery, total, payment, payment_phone, payment_txn_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->execute([
        $data['orderId'] ?? 'IM' . time(),
        $data['customerName'] ?? '',
        $data['customerPhone'] ?? '',
        $data['district'] ?? '',
        $data['address'] ?? '',
        $data['productName'] ?? '',
        $data['quantity'] ?? 1,
        $data['variant'] ?? null,
        $data['subtotal'] ?? 0,
        $data['delivery'] ?? 0,
        $data['total'] ?? 0,
        $data['payment'] ?? 'cod',
        $data['paymentPhone'] ?? null,
        $data['paymentTxnId'] ?? null,
        $data['status'] ?? 'pending',
    ]);
    jsonResponse(['success' => true, 'id' => $pdo->lastInsertId()], 201);
}

if ($method === 'PUT') {
    $data = getInput();
    $orderId = $data['orderId'] ?? '';
    if (!$orderId) jsonResponse(['error' => 'orderId required'], 400);
    
    $fields = [];
    $params = [];
    
    if (isset($data['status'])) { $fields[] = "status = ?"; $params[] = $data['status']; }
    if (isset($data['trackingNumber'])) { $fields[] = "tracking_number = ?"; $params[] = $data['trackingNumber']; }
    if (isset($data['courierName'])) { $fields[] = "courier_name = ?"; $params[] = $data['courierName']; }
    
    if (empty($fields)) jsonResponse(['error' => 'No fields to update'], 400);
    
    $params[] = $orderId;
    $stmt = $pdo->prepare("UPDATE orders SET " . implode(', ', $fields) . " WHERE order_id = ?");
    $stmt->execute($params);
    jsonResponse(['success' => true]);
}

if ($method === 'DELETE') {
    $orderId = $_GET['id'] ?? '';
    if (!$orderId) jsonResponse(['error' => 'id required'], 400);
    $pdo->prepare("DELETE FROM orders WHERE order_id = ?")->execute([$orderId]);
    jsonResponse(['success' => true]);
}
