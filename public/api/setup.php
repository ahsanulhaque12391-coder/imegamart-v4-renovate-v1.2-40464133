<?php
/**
 * Database Setup / Installer
 * Creates all tables, indexes, foreign keys, and seeds default data.
 * Protected: only runs when tables don't exist OR valid setup key provided.
 */
require_once __DIR__ . '/config.php';

$pdo = getDB();

// Check if already installed
$installed = false;
try {
    $stmt = $pdo->query("SELECT COUNT(*) FROM admin_users");
    $installed = $stmt->fetchColumn() > 0;
} catch (PDOException $e) {
    // Tables don't exist yet — proceed with setup
}

if ($installed) {
    // Require setup key to re-run
    $providedKey = $_GET['key'] ?? '';
    $requiredKey = defined('SETUP_KEY') ? SETUP_KEY : '';
    
    if (!$requiredKey || $providedKey !== $requiredKey) {
        jsonResponse([
            'success' => false,
            'error' => 'System already installed. Provide ?key=YOUR_SETUP_KEY to re-run setup.'
        ], 403);
    }
}

$results = [];

// ─── Core Tables ───

$queries = [
    'categories' => "CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        slug VARCHAR(200) UNIQUE NOT NULL,
        icon VARCHAR(50) DEFAULT 'ShoppingBasket',
        image_url TEXT DEFAULT NULL,
        product_count INT DEFAULT 0,
        is_active TINYINT(1) DEFAULT 1,
        sort_order INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    'products' => "CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(500) NOT NULL,
        slug VARCHAR(500) UNIQUE NOT NULL,
        description TEXT,
        short_description VARCHAR(500) DEFAULT NULL,
        price DECIMAL(10,2) NOT NULL,
        original_price DECIMAL(10,2) DEFAULT NULL,
        images TEXT,
        media TEXT DEFAULT NULL,
        category VARCHAR(200) DEFAULT NULL,
        category_slug VARCHAR(200) DEFAULT NULL,
        category_id INT DEFAULT NULL,
        stock INT DEFAULT 0,
        sku VARCHAR(50) DEFAULT NULL,
        is_featured TINYINT(1) DEFAULT 0,
        is_trending TINYINT(1) DEFAULT 0,
        is_best_seller TINYINT(1) DEFAULT 0,
        is_new_arrival TINYINT(1) DEFAULT 0,
        is_flash_sale TINYINT(1) DEFAULT 0,
        flash_sale_end_date DATETIME DEFAULT NULL,
        rating DECIMAL(2,1) DEFAULT 0,
        review_count INT DEFAULT 0,
        tags TEXT DEFAULT NULL,
        variants TEXT DEFAULT NULL,
        specifications TEXT DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_category_slug (category_slug),
        INDEX idx_category_id (category_id),
        INDEX idx_is_featured (is_featured),
        INDEX idx_is_flash_sale (is_flash_sale)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    'orders' => "CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id VARCHAR(50) UNIQUE NOT NULL,
        customer_name VARCHAR(200) NOT NULL,
        customer_phone VARCHAR(20) NOT NULL,
        district VARCHAR(100) NOT NULL,
        address TEXT NOT NULL,
        subtotal DECIMAL(10,2) DEFAULT 0,
        delivery DECIMAL(10,2) DEFAULT 0,
        discount DECIMAL(10,2) DEFAULT 0,
        total DECIMAL(10,2) DEFAULT 0,
        payment VARCHAR(20) DEFAULT 'cod',
        payment_phone VARCHAR(20) DEFAULT NULL,
        payment_txn_id VARCHAR(100) DEFAULT NULL,
        coupon_code VARCHAR(50) DEFAULT NULL,
        status VARCHAR(30) DEFAULT 'pending',
        tracking_number VARCHAR(100) DEFAULT NULL,
        courier_name VARCHAR(50) DEFAULT NULL,
        notes TEXT DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_status (status),
        INDEX idx_customer_phone (customer_phone),
        INDEX idx_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    'order_items' => "CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT DEFAULT NULL,
        product_name VARCHAR(500) NOT NULL,
        variant VARCHAR(200) DEFAULT NULL,
        quantity INT NOT NULL DEFAULT 1,
        price DECIMAL(10,2) NOT NULL,
        total DECIMAL(10,2) NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
        INDEX idx_order_id (order_id),
        INDEX idx_product_id (product_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    'customers' => "CREATE TABLE IF NOT EXISTS customers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        phone VARCHAR(20) UNIQUE NOT NULL,
        email VARCHAR(255) DEFAULT NULL,
        district VARCHAR(100) DEFAULT NULL,
        address TEXT DEFAULT NULL,
        total_orders INT DEFAULT 0,
        total_spent DECIMAL(12,2) DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_phone (phone)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    'coupons' => "CREATE TABLE IF NOT EXISTS coupons (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        type ENUM('percentage','fixed') DEFAULT 'percentage',
        value DECIMAL(10,2) NOT NULL,
        min_order_amount DECIMAL(10,2) DEFAULT 0,
        max_discount DECIMAL(10,2) DEFAULT NULL,
        usage_limit INT DEFAULT NULL,
        used_count INT DEFAULT 0,
        valid_from DATETIME NOT NULL,
        valid_to DATETIME NOT NULL,
        is_active TINYINT(1) DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_code (code),
        INDEX idx_active (is_active, valid_from, valid_to)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    'reviews' => "CREATE TABLE IF NOT EXISTS reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT DEFAULT NULL,
        customer_name VARCHAR(200) NOT NULL,
        rating TINYINT NOT NULL DEFAULT 5,
        comment TEXT,
        is_verified TINYINT(1) DEFAULT 0,
        is_approved TINYINT(1) DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
        INDEX idx_product_id (product_id),
        INDEX idx_approved (is_approved)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    'subscribers' => "CREATE TABLE IF NOT EXISTS subscribers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        is_active TINYINT(1) DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    'site_settings' => "CREATE TABLE IF NOT EXISTS site_settings (
        setting_key VARCHAR(100) PRIMARY KEY,
        setting_value LONGTEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    'admin_users' => "CREATE TABLE IF NOT EXISTS admin_users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(200) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(200) DEFAULT 'Admin',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    'hero_slides' => "CREATE TABLE IF NOT EXISTS hero_slides (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(500) DEFAULT NULL,
        subtitle VARCHAR(500) DEFAULT NULL,
        image_url TEXT NOT NULL,
        cta_text VARCHAR(200) DEFAULT NULL,
        cta_link VARCHAR(500) DEFAULT NULL,
        is_active TINYINT(1) DEFAULT 1,
        sort_order INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
];

foreach ($queries as $table => $sql) {
    try {
        $pdo->exec($sql);
        $results[] = ['table' => $table, 'status' => 'OK'];
    } catch (PDOException $e) {
        $results[] = ['table' => $table, 'status' => 'ERROR', 'error' => $e->getMessage()];
    }
}

// ─── Add columns for existing installations ───
$alterQueries = [
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS category_id INT DEFAULT NULL AFTER category_slug",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS media TEXT DEFAULT NULL AFTER specifications",
    "ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount DECIMAL(10,2) DEFAULT 0 AFTER delivery",
    "ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(50) DEFAULT NULL AFTER payment_txn_id",
    "ALTER TABLE orders ADD COLUMN IF NOT EXISTS notes TEXT DEFAULT NULL AFTER courier_name",
];

foreach ($alterQueries as $sql) {
    try { $pdo->exec($sql); } catch (PDOException $e) { /* Column may already exist */ }
}

// ─── Seed Default Admin ───
try {
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM admin_users");
    $stmt->execute();
    if ($stmt->fetchColumn() == 0) {
        $hash = password_hash('admin123', PASSWORD_DEFAULT);
        $pdo->prepare("INSERT INTO admin_users (email, password_hash, name) VALUES (?, ?, ?)")
            ->execute(['admin@immbd.com', $hash, 'Admin']);
        $results[] = ['seed' => 'admin_user', 'status' => 'created'];
    }
} catch (PDOException $e) {
    $results[] = ['seed' => 'admin_user', 'status' => 'error', 'error' => $e->getMessage()];
}

// ─── Seed Default Categories ───
try {
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM categories");
    $stmt->execute();
    if ($stmt->fetchColumn() == 0) {
        $cats = [
            ['ইলেকট্রনিক্স', 'electronics', 'Smartphone', 1],
            ['ফ্যাশন', 'fashion', 'Shirt', 2],
            ['হোম & কিচেন', 'home-kitchen', 'Home', 3],
            ['বিউটি', 'beauty', 'Sparkles', 4],
            ['স্পোর্টস', 'sports', 'Dumbbell', 5],
            ['বই', 'books', 'BookOpen', 6],
            ['গ্রোসারি', 'grocery', 'ShoppingBasket', 7],
            ['বেবি & কিডস', 'baby-kids', 'Baby', 8],
        ];
        $stmt = $pdo->prepare("INSERT INTO categories (name, slug, icon, sort_order, is_active) VALUES (?, ?, ?, ?, 1)");
        foreach ($cats as $c) { $stmt->execute($c); }
        $results[] = ['seed' => 'categories', 'status' => 'created'];
    }
} catch (PDOException $e) {
    $results[] = ['seed' => 'categories', 'status' => 'error', 'error' => $e->getMessage()];
}

serverLog('Setup completed successfully');
jsonResponse([
    'success' => true,
    'message' => '✅ Installation complete! All tables created.',
    'results' => $results,
]);
