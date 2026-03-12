<?php
require_once __DIR__ . '/config.php';
$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $cat = $_GET['category'] ?? '';
    $search = $_GET['search'] ?? '';
    $slug = $_GET['slug'] ?? '';
    
    $sql = "SELECT * FROM products WHERE 1=1";
    $params = [];
    
    if ($slug) { $sql .= " AND slug = ?"; $params[] = $slug; }
    if ($cat) { $sql .= " AND category_slug = ?"; $params[] = $cat; }
    if ($search) { $sql .= " AND (name LIKE ? OR sku LIKE ?)"; $s = "%$search%"; $params = array_merge($params, [$s, $s]); }
    
    $sql .= " ORDER BY created_at DESC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $products = $stmt->fetchAll();
    
    // Parse JSON fields
    foreach ($products as &$p) {
        $p['images'] = json_decode($p['images'] ?? '[]', true) ?: [];
        $p['tags'] = json_decode($p['tags'] ?? '[]', true) ?: [];
        $p['variants'] = json_decode($p['variants'] ?? 'null', true);
        $p['specifications'] = json_decode($p['specifications'] ?? 'null', true);
        $p['media'] = json_decode($p['media'] ?? '[]', true) ?: [];
    }
    
    jsonResponse($products);
}

if ($method === 'POST') {
    $data = getInput();
    $stmt = $pdo->prepare("INSERT INTO products (name, slug, description, short_description, price, original_price, images, category, category_slug, stock, sku, is_featured, is_trending, is_best_seller, is_new_arrival, is_flash_sale, flash_sale_end_date, tags, variants, specifications, media) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->execute([
        $data['name'] ?? '',
        $data['slug'] ?? '',
        $data['description'] ?? '',
        $data['shortDescription'] ?? null,
        $data['price'] ?? 0,
        $data['originalPrice'] ?? null,
        json_encode($data['images'] ?? [], JSON_UNESCAPED_UNICODE),
        $data['category'] ?? '',
        $data['categorySlug'] ?? '',
        $data['stock'] ?? 0,
        $data['sku'] ?? null,
        $data['isFeatured'] ?? 0,
        $data['isTrending'] ?? 0,
        $data['isBestSeller'] ?? 0,
        $data['isNewArrival'] ?? 0,
        $data['isFlashSale'] ?? 0,
        $data['flashSaleEndDate'] ?? null,
        json_encode($data['tags'] ?? [], JSON_UNESCAPED_UNICODE),
        json_encode($data['variants'] ?? null, JSON_UNESCAPED_UNICODE),
        json_encode($data['specifications'] ?? null, JSON_UNESCAPED_UNICODE),
        json_encode($data['media'] ?? [], JSON_UNESCAPED_UNICODE),
    ]);
    jsonResponse(['success' => true, 'id' => $pdo->lastInsertId()], 201);
}

if ($method === 'PUT') {
    $data = getInput();
    $id = $data['id'] ?? 0;
    if (!$id) jsonResponse(['error' => 'id required'], 400);
    
    $allowed = ['name','slug','description','short_description','price','original_price','category','category_slug','stock','sku','is_featured','is_trending','is_best_seller','is_new_arrival','is_flash_sale','flash_sale_end_date'];
    $fields = [];
    $params = [];
    
    $camelMap = [
        'shortDescription' => 'short_description', 'originalPrice' => 'original_price',
        'categorySlug' => 'category_slug', 'isFeatured' => 'is_featured',
        'isTrending' => 'is_trending', 'isBestSeller' => 'is_best_seller',
        'isNewArrival' => 'is_new_arrival', 'isFlashSale' => 'is_flash_sale',
        'flashSaleEndDate' => 'flash_sale_end_date',
    ];
    
    foreach ($data as $k => $v) {
        $col = $camelMap[$k] ?? $k;
        if (in_array($col, $allowed)) { $fields[] = "$col = ?"; $params[] = $v; }
    }
    if (isset($data['images'])) { $fields[] = "images = ?"; $params[] = json_encode($data['images'], JSON_UNESCAPED_UNICODE); }
    if (isset($data['tags'])) { $fields[] = "tags = ?"; $params[] = json_encode($data['tags'], JSON_UNESCAPED_UNICODE); }
    if (isset($data['variants'])) { $fields[] = "variants = ?"; $params[] = json_encode($data['variants'], JSON_UNESCAPED_UNICODE); }
    if (isset($data['specifications'])) { $fields[] = "specifications = ?"; $params[] = json_encode($data['specifications'], JSON_UNESCAPED_UNICODE); }
    if (isset($data['media'])) { $fields[] = "media = ?"; $params[] = json_encode($data['media'], JSON_UNESCAPED_UNICODE); }
    
    if (empty($fields)) jsonResponse(['error' => 'No fields'], 400);
    $params[] = $id;
    $pdo->prepare("UPDATE products SET " . implode(', ', $fields) . " WHERE id = ?")->execute($params);
    jsonResponse(['success' => true]);
}

if ($method === 'DELETE') {
    $id = $_GET['id'] ?? 0;
    if (!$id) jsonResponse(['error' => 'id required'], 400);
    $pdo->prepare("DELETE FROM products WHERE id = ?")->execute([$id]);
    jsonResponse(['success' => true]);
}
