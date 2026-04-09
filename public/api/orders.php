<?php
/**
 * Orders API — Performance Optimized
 * POST (create): Public — customers place orders
 * GET/PUT/DELETE: Admin only — requires authentication
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/middleware/auth.php';
require_once __DIR__ . '/middleware/rate_limit.php';
require_once __DIR__ . '/middleware/cache.php';
require_once __DIR__ . '/utils/server_tracking.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

// ─── GET: List orders (Admin only) with pagination ───
if ($method === 'GET') {
    requireAdmin(['admin', 'moderator', 'viewer']);
    
    $status = sanitize($_GET['status'] ?? '', 30);
    $search = sanitize($_GET['search'] ?? '', 200);
    $page = max(1, intval($_GET['page'] ?? 1));
    $limit = min(100, max(1, intval($_GET['limit'] ?? 50)));
    $offset = ($page - 1) * $limit;

    $orderCols = "id, order_id, customer_name, customer_phone, district, address, subtotal, delivery, discount, total, payment, payment_phone, payment_txn_id, status, tracking_number, courier_name, notes, created_at";

    $sql = "SELECT $orderCols FROM orders WHERE 1=1";
    $countSql = "SELECT COUNT(*) FROM orders WHERE 1=1";
    $params = [];

    if ($status && $status !== 'all') {
        $sql .= " AND status = ?";
        $countSql .= " AND status = ?";
        $params[] = $status;
    }
    if ($search) {
        $sql .= " AND (order_id LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)";
        $countSql .= " AND (order_id LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)";
        $s = "%$search%";
        $params = array_merge($params, [$s, $s, $s]);
    }

    $countStmt = $pdo->prepare($countSql);
    $countStmt->execute($params);
    $totalItems = (int)$countStmt->fetchColumn();

    $sql .= " ORDER BY created_at DESC LIMIT ? OFFSET ?";
    $params[] = $limit;
    $params[] = $offset;

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $orders = $stmt->fetchAll();

    // Batch fetch order items (single query instead of N+1)
    $orderIds = array_column($orders, 'id');
    $itemsByOrder = [];
    if (!empty($orderIds)) {
        $placeholders = implode(',', array_fill(0, count($orderIds), '?'));
        $itemStmt = $pdo->prepare("SELECT order_id, product_id, product_name, variant, quantity, price, total FROM order_items WHERE order_id IN ($placeholders)");
        $itemStmt->execute($orderIds);
        foreach ($itemStmt->fetchAll() as $item) {
            $itemsByOrder[$item['order_id']][] = $item;
        }
    }
    foreach ($orders as &$o) {
        $o['items'] = $itemsByOrder[$o['id']] ?? [];
    }

    jsonResponse([
        'data' => $orders,
        'pagination' => [
            'page' => $page,
            'limit' => $limit,
            'total' => $totalItems,
            'totalPages' => max(1, ceil($totalItems / $limit)),
        ],
    ]);
}

// ─── POST: Create order (Public — customer checkout) ───
if ($method === 'POST') {
    rateLimit('order_create', 10, 60);

    $data = getInput();

    $requiredFields = ['customerName', 'customerPhone', 'district', 'address'];
    foreach ($requiredFields as $field) {
        if (empty($data[$field])) {
            logAndError("Missing required field: $field", 400);
        }
    }

    $phone = preg_replace('/[^0-9]/', '', $data['customerPhone']);
    if (!preg_match('/^01[3-9]\d{8}$/', $phone)) {
        logAndError('Invalid phone number format', 400);
    }

    $orderId = $data['orderId'] ?? ('IM' . substr(time(), -8));
    
    $items = $data['items'] ?? [];
    
    if (empty($items) && !empty($data['productName'])) {
        $items = [[
            'productId' => $data['productId'] ?? null,
            'productName' => $data['productName'],
            'quantity' => intval($data['quantity'] ?? 1),
            'price' => floatval($data['price'] ?? $data['subtotal'] ?? 0),
            'variant' => $data['variant'] ?? null,
        ]];
    }

    if (empty($items)) {
        logAndError('At least one item is required', 400);
    }

    $pdo->beginTransaction();
    
    try {
        // Validate stock AND enforce server-side pricing for all items
        $serverSubtotal = 0;
        foreach ($items as &$item) {
            $productId = intval($item['productId'] ?? 0);
            $qty = max(1, intval($item['quantity'] ?? 1));
            $item['quantity'] = $qty;
            
            if ($productId > 0) {
                $stockStmt = $pdo->prepare("SELECT id, name, price, stock FROM products WHERE id = ? FOR UPDATE");
                $stockStmt->execute([$productId]);
                $product = $stockStmt->fetch();
                
                if (!$product) {
                    throw new Exception("Product not found: ID $productId");
                }
                
                if ($product['stock'] < $qty) {
                    throw new Exception("Insufficient stock for '{$product['name']}'. Available: {$product['stock']}, Requested: $qty");
                }
                
                // SECURITY: Use server-side price, ignore client-sent price
                $item['price'] = floatval($product['price']);
                $item['_dbProductId'] = $product['id'];
            }
            
            $serverSubtotal += floatval($item['price']) * $qty;
        }
        unset($item);
        
        // Recalculate total server-side to prevent price manipulation
        $deliveryCharge = floatval($data['delivery'] ?? 0);
        $discount = floatval($data['discount'] ?? 0);
        if ($deliveryCharge < 0) $deliveryCharge = 0;
        if ($discount < 0) $discount = 0;
        if ($discount > $serverSubtotal) $discount = $serverSubtotal;
        $serverTotal = $serverSubtotal + $deliveryCharge - $discount;

        $stmt = $pdo->prepare("INSERT INTO orders (order_id, customer_name, customer_phone, district, address, subtotal, delivery, discount, total, payment, payment_phone, payment_txn_id, coupon_code, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')");
        $stmt->execute([
            $orderId,
            sanitize($data['customerName'], 200),
            $phone,
            sanitize($data['district'], 100),
            sanitize($data['address'], 1000),
            $serverSubtotal,
            $deliveryCharge,
            $discount,
            $serverTotal,
            sanitize($data['payment'] ?? 'cod', 20),
            $data['paymentPhone'] ?? null,
            $data['paymentTxnId'] ?? null,
            $data['couponCode'] ?? null,
        ]);
        $dbOrderId = $pdo->lastInsertId();

        $itemStmt = $pdo->prepare("INSERT INTO order_items (order_id, product_id, product_name, variant, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?, ?)");
        $stockStmt = $pdo->prepare("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?");

        foreach ($items as $item) {
            $qty = intval($item['quantity'] ?? 1);
            $price = floatval($item['price'] ?? 0);
            $productId = intval($item['_dbProductId'] ?? $item['productId'] ?? 0) ?: null;

            $itemStmt->execute([
                $dbOrderId,
                $productId,
                sanitize($item['productName'] ?? '', 500),
                $item['variant'] ?? null,
                $qty,
                $price,
                $price * $qty,
            ]);

            if ($productId) {
                $stockStmt->execute([$qty, $productId, $qty]);
            }
        }

        // Upsert customer by phone — only update non-auth fields, don't overwrite password_hash
        $custCheckStmt = $pdo->prepare("SELECT id, password_hash FROM customers WHERE phone = ?");
        $custCheckStmt->execute([$phone]);
        $existingCust = $custCheckStmt->fetch();
        
        if ($existingCust) {
            // Update existing customer stats (don't touch auth fields)
            $pdo->prepare("UPDATE customers SET name = COALESCE(NULLIF(?, ''), name), district = COALESCE(NULLIF(?, ''), district), address = COALESCE(NULLIF(?, ''), address), total_orders = total_orders + 1, total_spent = total_spent + ? WHERE id = ?")->execute([
                sanitize($data['customerName'], 200),
                sanitize($data['district'], 100),
                sanitize($data['address'], 1000),
                $serverTotal,
                $existingCust['id'],
            ]);
        } else {
            // Insert new guest customer
            try {
                $pdo->prepare("INSERT INTO customers (name, phone, district, address, total_orders, total_spent) VALUES (?, ?, ?, ?, 1, ?)")->execute([
                    sanitize($data['customerName'], 200),
                    $phone,
                    sanitize($data['district'], 100),
                    sanitize($data['address'], 1000),
                    $serverTotal,
                ]);
            } catch (PDOException $e) {
                // Ignore duplicate key — customer may have been created by signup concurrently
                serverLog("Customer insert skipped (likely exists): " . $e->getMessage(), 'INFO');
            }
        }

        // Increment coupon usage count if coupon was used
        $couponCode = $data['couponCode'] ?? null;
        if ($couponCode) {
            $pdo->prepare("UPDATE coupons SET used_count = used_count + 1 WHERE code = ? AND is_active = 1")->execute([strtoupper($couponCode)]);
            cacheInvalidate('coupon:');
        }

        $pdo->commit();
        
        // Invalidate product cache (stock changed)
        cacheInvalidate('products:');
        
        serverLog("Order created: $orderId, items: " . count($items));

        // ── Server-side Purchase tracking (fires even if browser closes) ──
        $eventId = $data['eventId'] ?? generateServerEventId();
        try {
            fireServerPurchaseEvent([
                'order_id' => $orderId,
                'total' => $serverTotal,
                'items' => $items,
                'customer_name' => $data['customerName'] ?? '',
                'customer_phone' => $phone,
                'customer_email' => $data['customerEmail'] ?? '',
                'district' => $data['district'] ?? '',
            ], $eventId);
        } catch (Exception $trackErr) {
            serverLog("Server tracking failed (non-critical): " . $trackErr->getMessage(), 'WARN');
        }

        jsonResponse(['success' => true, 'orderId' => $orderId, 'id' => $dbOrderId, 'eventId' => $eventId], 201);

    } catch (Exception $e) {
        $pdo->rollBack();
        serverLog("Order creation failed: " . $e->getMessage(), 'ERROR');
        jsonResponse(['success' => false, 'error' => $e->getMessage()], 400);
    }
}

// ─── PUT: Update order (Admin only) ───
if ($method === 'PUT') {
    requireAdmin(['admin', 'moderator']);
    $data = getInput();
    $orderId = $data['orderId'] ?? $data['order_id'] ?? '';
    if (!$orderId) logAndError('orderId is required', 400);

    $fields = [];
    $params = [];

    $allowedFields = ['status', 'tracking_number', 'courier_name', 'notes'];
    $camelMap = ['trackingNumber' => 'tracking_number', 'courierName' => 'courier_name'];

    foreach ($data as $k => $v) {
        $col = $camelMap[$k] ?? $k;
        if (in_array($col, $allowedFields)) {
            $fields[] = "$col = ?";
            $params[] = sanitize($v, 200);
        }
    }

    if (empty($fields)) logAndError('No fields to update', 400);

    $params[] = $orderId;
    $pdo->prepare("UPDATE orders SET " . implode(', ', $fields) . " WHERE order_id = ?")->execute($params);
    serverLog("Order updated: $orderId");
    jsonResponse(['success' => true]);
}

// ─── DELETE: Delete order (Admin only) — restore stock ───
if ($method === 'DELETE') {
    requireAdmin(['admin', 'moderator']);
    $orderId = sanitize($_GET['id'] ?? '', 50);
    if (!$orderId) logAndError('Order id is required', 400);
    
    $pdo->beginTransaction();
    try {
        // Find the internal order ID
        $orderStmt = $pdo->prepare("SELECT id FROM orders WHERE order_id = ?");
        $orderStmt->execute([$orderId]);
        $order = $orderStmt->fetch();
        
        if ($order) {
            // Restore stock for each item
            $itemsStmt = $pdo->prepare("SELECT product_id, quantity FROM order_items WHERE order_id = ?");
            $itemsStmt->execute([$order['id']]);
            $restoreStmt = $pdo->prepare("UPDATE products SET stock = stock + ? WHERE id = ?");
            foreach ($itemsStmt->fetchAll() as $item) {
                if ($item['product_id']) {
                    $restoreStmt->execute([$item['quantity'], $item['product_id']]);
                }
            }
        }
        
        $pdo->prepare("DELETE FROM orders WHERE order_id = ?")->execute([$orderId]);
        $pdo->commit();
        cacheInvalidate('products:');
        serverLog("Order deleted (stock restored): $orderId");
        jsonResponse(['success' => true]);
    } catch (Exception $e) {
        $pdo->rollBack();
        serverLog("Order deletion failed: " . $e->getMessage(), 'ERROR');
        jsonResponse(['success' => false, 'error' => 'Failed to delete order'], 500);
    }
}
