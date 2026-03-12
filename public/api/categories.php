<?php
require_once __DIR__ . '/config.php';
$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $pdo->query("SELECT * FROM categories ORDER BY sort_order ASC");
    jsonResponse($stmt->fetchAll());
}

if ($method === 'POST') {
    $data = getInput();
    $stmt = $pdo->prepare("INSERT INTO categories (name, slug, icon, image_url, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?)");
    $stmt->execute([
        $data['name'] ?? '',
        $data['slug'] ?? '',
        $data['icon'] ?? 'ShoppingBasket',
        $data['imageUrl'] ?? null,
        $data['isActive'] ?? 1,
        $data['sortOrder'] ?? 0,
    ]);
    jsonResponse(['success' => true, 'id' => $pdo->lastInsertId()], 201);
}

if ($method === 'PUT') {
    $data = getInput();
    $id = $data['id'] ?? 0;
    if (!$id) jsonResponse(['error' => 'id required'], 400);
    
    $fields = [];
    $params = [];
    foreach (['name', 'slug', 'icon', 'sort_order', 'is_active'] as $f) {
        $camel = lcfirst(str_replace('_', '', ucwords($f, '_')));
        if (isset($data[$camel]) || isset($data[$f])) {
            $fields[] = "$f = ?";
            $params[] = $data[$camel] ?? $data[$f];
        }
    }
    if (isset($data['imageUrl'])) { $fields[] = "image_url = ?"; $params[] = $data['imageUrl']; }
    
    if (empty($fields)) jsonResponse(['error' => 'No fields'], 400);
    $params[] = $id;
    $pdo->prepare("UPDATE categories SET " . implode(', ', $fields) . " WHERE id = ?")->execute($params);
    jsonResponse(['success' => true]);
}

if ($method === 'DELETE') {
    $id = $_GET['id'] ?? 0;
    if (!$id) jsonResponse(['error' => 'id required'], 400);
    $pdo->prepare("DELETE FROM categories WHERE id = ?")->execute([$id]);
    jsonResponse(['success' => true]);
}
