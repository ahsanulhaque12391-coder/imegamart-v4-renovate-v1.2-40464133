<?php
require_once __DIR__ . '/config.php';

$pdo = getDB();

$queries = [
    // Orders table
    "CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id VARCHAR(50) UNIQUE NOT NULL,
        customer_name VARCHAR(200) NOT NULL,
        customer_phone VARCHAR(20) NOT NULL,
        district VARCHAR(100) NOT NULL,
        address TEXT NOT NULL,
        product_name TEXT NOT NULL,
        quantity INT DEFAULT 1,
        variant VARCHAR(200) DEFAULT NULL,
        subtotal DECIMAL(10,2) DEFAULT 0,
        delivery DECIMAL(10,2) DEFAULT 0,
        total DECIMAL(10,2) DEFAULT 0,
        payment VARCHAR(20) DEFAULT 'cod',
        payment_phone VARCHAR(20) DEFAULT NULL,
        payment_txn_id VARCHAR(100) DEFAULT NULL,
        status VARCHAR(30) DEFAULT 'pending',
        tracking_number VARCHAR(100) DEFAULT NULL,
        courier_name VARCHAR(50) DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    // Categories table
    "CREATE TABLE IF NOT EXISTS categories (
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

    // Products table
    "CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(500) NOT NULL,
        slug VARCHAR(500) UNIQUE NOT NULL,
        description TEXT,
        short_description VARCHAR(500) DEFAULT NULL,
        price DECIMAL(10,2) NOT NULL,
        original_price DECIMAL(10,2) DEFAULT NULL,
        images TEXT,
        category VARCHAR(200) DEFAULT NULL,
        category_slug VARCHAR(200) DEFAULT NULL,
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
        media TEXT DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    // Add media column if missing (for existing installs)
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS media TEXT DEFAULT NULL AFTER specifications",

    // Site settings table
    "CREATE TABLE IF NOT EXISTS site_settings (
        setting_key VARCHAR(100) PRIMARY KEY,
        setting_value TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    // Admin users table
    "CREATE TABLE IF NOT EXISTS admin_users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(200) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(200) DEFAULT 'Admin',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    // Hero slides table
    "CREATE TABLE IF NOT EXISTS hero_slides (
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

    // Coupons table
    "CREATE TABLE IF NOT EXISTS coupons (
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
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
];

$results = [];
foreach ($queries as $sql) {
    try {
        $pdo->exec($sql);
        $results[] = ['success' => true];
    } catch (PDOException $e) {
        $results[] = ['success' => false, 'error' => $e->getMessage()];
    }
}

// Insert default admin if not exists
try {
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM admin_users");
    $stmt->execute();
    if ($stmt->fetchColumn() == 0) {
        $hash = password_hash('admin123', PASSWORD_DEFAULT);
        $pdo->prepare("INSERT INTO admin_users (email, password_hash, name) VALUES (?, ?, ?)")
            ->execute(['admin@immbd.com', $hash, 'Admin']);
        $results[] = ['admin_created' => true];
    }
} catch (PDOException $e) {
    $results[] = ['admin_error' => $e->getMessage()];
}

// Insert default categories if empty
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
        foreach ($cats as $c) {
            $stmt->execute($c);
        }
        $results[] = ['categories_seeded' => true];
    }
} catch (PDOException $e) {
    $results[] = ['categories_error' => $e->getMessage()];
}

jsonResponse(['message' => 'Setup complete', 'results' => $results]);
