<?php
/**
 * Categories API
 * GET: Public — list categories
 * POST/PUT/DELETE: Admin only
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/middleware/auth.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

// ─── GET: Public ───
if ($method === 'GET') {
    $stmt = $pdo->query("SELECT * FROM categories ORDER BY sort_order ASC");
    jsonResponse($stmt->fetchAll());
}

// ─── POST: Create (Admin) ───
if ($method === 'POST') {
    requireAdmin();
    $data = getInput();
    
    if (empty($data['name']) || empty($data['slug'])) {
        logAndError('Category name and slug are required', 400);
    }
    
    $stmt = $pdo->prepare("INSERT INTO categories (name, slug, icon, image_url, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?)");
    $stmt->execute([
        sanitize($data['name'] ?? '', 200),
        sanitize($data['slug'] ?? '', 200),
        sanitize($data['icon'] ?? 'ShoppingBasket', 50),
        $data['imageUrl'] ?? $data['image_url'] ?? null,
        intval($data['isActive'] ?? $data['is_active'] ?? 1),
        intval($data['sortOrder'] ?? $data['sort_order'] ?? 0),
    ]);
    serverLog("Category created: " . ($data['name'] ?? ''));
    jsonResponse(['success' => true, 'id' => $pdo->lastInsertId()], 201);
}

// ─── PUT: Update (Admin) ───
if ($method === 'PUT') {
    requireAdmin();
    $data = getInput();
    $id = intval($data['id'] ?? 0);
    if (!$id) logAndError('Category id is required', 400);

    $fields = [];
    $params = [];
    $map = ['name', 'slug', 'icon', 'sort_order', 'is_active'];
    $camelMap = ['sortOrder' => 'sort_order', 'isActive' => 'is_active'];

    foreach ($data as $k => $v) {
        $col = $camelMap[$k] ?? $k;
        if (in_array($col, $map)) { $fields[] = "$col = ?"; $params[] = $v; }
    }
    if (isset($data['imageUrl']) || isset($data['image_url'])) {
        $fields[] = "image_url = ?";
        $params[] = $data['imageUrl'] ?? $data['image_url'];
    }

    if (empty($fields)) logAndError('No fields to update', 400);
    $params[] = $id;
    $pdo->prepare("UPDATE categories SET " . implode(', ', $fields) . " WHERE id = ?")->execute($params);
    serverLog("Category updated: ID=$id");
    jsonResponse(['success' => true]);
}

// ─── DELETE: Remove (Admin) ───
if ($method === 'DELETE') {
    requireAdmin();
    $id = intval($_GET['id'] ?? 0);
    if (!$id) logAndError('Category id is required', 400);
    
    $pdo->prepare("DELETE FROM categories WHERE id = ?")->execute([$id]);
    serverLog("Category deleted: ID=$id");
    jsonResponse(['success' => true]);
}
