<?php
/**
 * Customer Authentication API
 * Signup, Login, Profile, Logout for customers
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/middleware/rate_limit.php';
require_once __DIR__ . '/middleware/cache.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST') {
    logAndError('Only POST method allowed', 405);
}

function customerSchemaColumnExists(PDO $pdo, string $column): bool {
    try {
        $stmt = $pdo->prepare("SHOW COLUMNS FROM customers LIKE ?");
        $stmt->execute([$column]);
        return (bool)$stmt->fetch();
    } catch (PDOException $e) {
        return false;
    }
}

function customerSchemaHasUniqueIndex(PDO $pdo, string $column): bool {
    try {
        $indexes = $pdo->query("SHOW INDEX FROM customers")->fetchAll();
        foreach ($indexes as $index) {
            if (($index['Column_name'] ?? '') === $column && (int)($index['Non_unique'] ?? 1) === 0) {
                return true;
            }
        }
    } catch (PDOException $e) {
        return false;
    }

    return false;
}

function ensureCustomerSchema(PDO $pdo): void {
    try {
        $pdo->exec("CREATE TABLE IF NOT EXISTS customers (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(200) NOT NULL,
            phone VARCHAR(20) DEFAULT NULL,
            email VARCHAR(255) DEFAULT NULL,
            district VARCHAR(100) DEFAULT NULL,
            address TEXT DEFAULT NULL,
            password_hash VARCHAR(255) DEFAULT NULL,
            is_active TINYINT(1) DEFAULT 1,
            total_orders INT DEFAULT 0,
            total_spent DECIMAL(12,2) DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uniq_customers_phone (phone),
            UNIQUE KEY uniq_customers_email (email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    } catch (PDOException $e) {
        serverLog('Customers table creation error: ' . $e->getMessage(), 'ERROR');
        return;
    }

    $schemaUpdates = [
        "ALTER TABLE customers MODIFY COLUMN email VARCHAR(255) DEFAULT NULL",
        "ALTER TABLE customers MODIFY COLUMN phone VARCHAR(20) DEFAULT NULL",
    ];

    foreach ($schemaUpdates as $query) {
        try {
            $pdo->exec($query);
        } catch (PDOException $e) {
            serverLog('Customer schema modify failed: ' . $e->getMessage(), 'ERROR');
        }
    }

    $missingColumns = [
        'district' => "ALTER TABLE customers ADD COLUMN district VARCHAR(100) DEFAULT NULL AFTER email",
        'address' => "ALTER TABLE customers ADD COLUMN address TEXT DEFAULT NULL AFTER district",
        'password_hash' => "ALTER TABLE customers ADD COLUMN password_hash VARCHAR(255) DEFAULT NULL AFTER address",
        'is_active' => "ALTER TABLE customers ADD COLUMN is_active TINYINT(1) DEFAULT 1 AFTER password_hash",
        'total_orders' => "ALTER TABLE customers ADD COLUMN total_orders INT DEFAULT 0 AFTER is_active",
        'total_spent' => "ALTER TABLE customers ADD COLUMN total_spent DECIMAL(12,2) DEFAULT 0 AFTER total_orders",
        'updated_at' => "ALTER TABLE customers ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at",
    ];

    foreach ($missingColumns as $column => $query) {
        if (!customerSchemaColumnExists($pdo, $column)) {
            try {
                $pdo->exec($query);
            } catch (PDOException $e) {
                serverLog("Customer schema column ensure failed for {$column}: " . $e->getMessage(), 'ERROR');
            }
        }
    }

    if (!customerSchemaHasUniqueIndex($pdo, 'email')) {
        try {
            $pdo->exec("ALTER TABLE customers ADD UNIQUE KEY uniq_customers_email (email)");
        } catch (PDOException $e) {
            serverLog('Customer email unique index ensure failed: ' . $e->getMessage(), 'ERROR');
        }
    }

    if (!customerSchemaHasUniqueIndex($pdo, 'phone')) {
        try {
            $pdo->exec("ALTER TABLE customers ADD UNIQUE KEY uniq_customers_phone (phone)");
        } catch (PDOException $e) {
            serverLog('Customer phone unique index ensure failed: ' . $e->getMessage(), 'ERROR');
        }
    }
}

ensureCustomerSchema($pdo);

$data = getInput();
$action = $data['action'] ?? '';

// ─── Signup ───
if ($action === 'signup') {
    $name = sanitize($data['name'] ?? '', 200);
    $email = strtolower(trim($data['email'] ?? ''));
    $phone = sanitize($data['phone'] ?? '', 20);
    $password = $data['password'] ?? '';

    if (!$name) logAndError('নাম আবশ্যক', 400);
    if (!$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) logAndError('সঠিক ইমেইল দিন', 400);
    if (strlen($password) < 6) logAndError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে', 400);

    rateLimit('customer_signup', 5, 300, $email);

    // Check duplicate
    $stmt = $pdo->prepare("SELECT id FROM customers WHERE email = ?");
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        logAndError('এই ইমেইল দিয়ে আগেই একাউন্ট আছে', 409);
    }

    try {
        $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
        $stmt = $pdo->prepare("INSERT INTO customers (name, email, phone, password_hash) VALUES (?, ?, ?, ?)");
        $stmt->execute([$name, $email, $phone ?: null, $hash]);
        $customerId = $pdo->lastInsertId();

        // Auto-login: generate token
        $token = bin2hex(random_bytes(32));
        $expiry = date('Y-m-d H:i:s', strtotime('+30 days'));
        $tokenData = json_encode([
            'token' => $token,
            'customerId' => (int)$customerId,
            'email' => $email,
            'name' => $name,
            'type' => 'customer',
            'expiry' => $expiry,
        ]);
        $stmt = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");
        $stmt->execute(["customer_token_$token", $tokenData, $tokenData]);

        serverLog("Customer signup: $email");
        jsonResponse([
            'success' => true,
            'token' => $token,
            'customer' => ['id' => (int)$customerId, 'name' => $name, 'email' => $email, 'phone' => $phone],
        ], 201);
    } catch (PDOException $e) {
        serverLog("Customer signup DB error: " . $e->getMessage(), 'ERROR');
        logAndError('সাইন আপ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।', 500);
    }
}

// ─── Login ───
if ($action === 'login') {
    $email = strtolower(trim($data['email'] ?? ''));
    $password = $data['password'] ?? '';

    if (!$email || !$password) logAndError('ইমেইল ও পাসওয়ার্ড দিন', 400);

    rateLimit('customer_login', 10, 300, $email);

    $stmt = $pdo->prepare("SELECT id, name, email, phone, address, password_hash, is_active FROM customers WHERE email = ?");
    $stmt->execute([$email]);
    $customer = $stmt->fetch();

    if (!$customer || empty($customer['password_hash']) || !password_verify($password, (string)$customer['password_hash'])) {
        logAndError('ইমেইল বা পাসওয়ার্ড ভুল', 401);
    }

    if (!(int)$customer['is_active']) {
        logAndError('আপনার একাউন্ট নিষ্ক্রিয়', 403);
    }

    $token = bin2hex(random_bytes(32));
    $expiry = date('Y-m-d H:i:s', strtotime('+30 days'));
    $tokenData = json_encode([
        'token' => $token,
        'customerId' => (int)$customer['id'],
        'email' => $customer['email'],
        'name' => $customer['name'],
        'type' => 'customer',
        'expiry' => $expiry,
    ]);
    $stmt = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");
    $stmt->execute(["customer_token_$token", $tokenData, $tokenData]);

    serverLog("Customer login: $email");
    jsonResponse([
        'success' => true,
        'token' => $token,
        'customer' => [
            'id' => (int)$customer['id'],
            'name' => $customer['name'],
            'email' => $customer['email'],
            'phone' => $customer['phone'],
            'address' => $customer['address'],
        ],
    ]);
}

// ─── Verify Token ───
if ($action === 'verify') {
    $token = $data['token'] ?? '';
    if (!$token || strlen($token) !== 64) jsonResponse(['valid' => false], 401);

    $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = ?");
    $stmt->execute(["customer_token_$token"]);
    $row = $stmt->fetch();

    if (!$row) jsonResponse(['valid' => false], 401);

    $tokenData = json_decode($row['setting_value'], true);
    if (!$tokenData || ($tokenData['type'] ?? '') !== 'customer') jsonResponse(['valid' => false], 401);
    if (strtotime($tokenData['expiry']) < time()) {
        $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute(["customer_token_$token"]);
        jsonResponse(['valid' => false], 401);
    }

    // Fetch fresh customer data
    $stmt = $pdo->prepare("SELECT id, name, email, phone, address, is_active FROM customers WHERE id = ?");
    $stmt->execute([(int)$tokenData['customerId']]);
    $customer = $stmt->fetch();

    if (!$customer || !(int)$customer['is_active']) {
        jsonResponse(['valid' => false], 401);
    }

    jsonResponse([
        'valid' => true,
        'customer' => [
            'id' => (int)$customer['id'],
            'name' => $customer['name'],
            'email' => $customer['email'],
            'phone' => $customer['phone'],
            'address' => $customer['address'],
        ],
    ]);
}

// ─── Update Profile ───
if ($action === 'update_profile') {
    $token = $data['token'] ?? '';
    if (!$token || strlen($token) !== 64) logAndError('লগইন করুন', 401);

    $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = ?");
    $stmt->execute(["customer_token_$token"]);
    $row = $stmt->fetch();
    if (!$row) logAndError('সেশন মেয়াদ উত্তীর্ণ', 401);

    $tokenData = json_decode($row['setting_value'], true);
    if (!$tokenData || ($tokenData['type'] ?? '') !== 'customer' || strtotime($tokenData['expiry']) < time()) {
        logAndError('সেশন মেয়াদ উত্তীর্ণ। আবার লগইন করুন।', 401);
    }

    $customerId = (int)$tokenData['customerId'];
    $fields = [];
    $params = [];

    if (isset($data['name'])) { $fields[] = "name = ?"; $params[] = sanitize($data['name'], 200); }
    if (isset($data['phone'])) { $fields[] = "phone = ?"; $params[] = sanitize($data['phone'], 20); }
    if (isset($data['address'])) { $fields[] = "address = ?"; $params[] = $data['address']; }

    if (empty($fields)) logAndError('আপডেট করার কিছু নেই', 400);

    $params[] = $customerId;
    $pdo->prepare("UPDATE customers SET " . implode(', ', $fields) . " WHERE id = ?")->execute($params);

    serverLog("Customer profile updated: ID=$customerId");
    jsonResponse(['success' => true]);
}

// ─── Logout ───
if ($action === 'logout') {
    $token = $data['token'] ?? '';
    if ($token) {
        $pdo->prepare("DELETE FROM site_settings WHERE setting_key = ?")->execute(["customer_token_$token"]);
    }
    jsonResponse(['success' => true]);
}

logAndError('Invalid action', 400);
