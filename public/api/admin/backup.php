<?php
/**
 * Database Backup API
 * GET: List backups
 * POST: Create backup
 * DELETE: Delete backup
 * GET ?download=filename: Download backup
 */
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../middleware/auth.php';

$adminId = requireAdmin();
$method = $_SERVER['REQUEST_METHOD'];

$backupDir = dirname(dirname(__DIR__)) . '/storage/backups';

// Ensure backup directory exists
if (!is_dir($backupDir)) {
    mkdir($backupDir, 0755, true);
    // Add .htaccess to protect backups
    file_put_contents($backupDir . '/.htaccess', "Order deny,allow\nDeny from all\n");
}

// ── GET: List backups or download ──
if ($method === 'GET') {
    // Download specific backup
    if (!empty($_GET['download'])) {
        $filename = basename($_GET['download']); // prevent path traversal
        $filepath = $backupDir . '/' . $filename;
        
        if (!file_exists($filepath) || !preg_match('/^backup_\d{4}-\d{2}-\d{2}_\d{6}\.(sql|zip)$/', $filename)) {
            jsonResponse(['error' => 'Backup not found'], 404);
        }
        
        header('Content-Type: application/octet-stream');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        header('Content-Length: ' . filesize($filepath));
        header('Cache-Control: no-cache');
        readfile($filepath);
        exit;
    }
    
    // List backups
    $backups = [];
    $files = glob($backupDir . '/backup_*.{sql,zip}', GLOB_BRACE);
    if ($files) {
        foreach ($files as $file) {
            $backups[] = [
                'filename' => basename($file),
                'size' => filesize($file),
                'sizeFormatted' => formatBytes(filesize($file)),
                'created' => date('Y-m-d H:i:s', filemtime($file)),
                'type' => pathinfo($file, PATHINFO_EXTENSION),
            ];
        }
        // Sort by newest first
        usort($backups, fn($a, $b) => strtotime($b['created']) - strtotime($a['created']));
    }
    
    jsonResponse(['success' => true, 'backups' => $backups, 'directory' => '/storage/backups/']);
}

// ── POST: Create backup ──
if ($method === 'POST') {
    $timestamp = date('Y-m-d_His');
    $sqlFile = $backupDir . "/backup_{$timestamp}.sql";
    
    try {
        $pdo = getDB();
        $sql = "-- DesiHaat Database Backup\n";
        $sql .= "-- Generated: " . date('Y-m-d H:i:s') . "\n";
        $sql .= "-- Database: " . DB_NAME . "\n\n";
        $sql .= "SET NAMES utf8mb4;\n";
        $sql .= "SET FOREIGN_KEY_CHECKS = 0;\n\n";
        
        // Get all tables
        $tables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
        
        foreach ($tables as $table) {
            // Table structure
            $create = $pdo->query("SHOW CREATE TABLE `{$table}`")->fetch();
            $sql .= "-- Table: {$table}\n";
            $sql .= "DROP TABLE IF EXISTS `{$table}`;\n";
            $sql .= $create['Create Table'] . ";\n\n";
            
            // Table data
            $rows = $pdo->query("SELECT * FROM `{$table}`")->fetchAll(PDO::FETCH_ASSOC);
            if (count($rows) > 0) {
                $columns = array_keys($rows[0]);
                $colList = '`' . implode('`, `', $columns) . '`';
                
                // Batch insert (500 rows per statement)
                $chunks = array_chunk($rows, 500);
                foreach ($chunks as $chunk) {
                    $values = [];
                    foreach ($chunk as $row) {
                        $vals = array_map(function($v) use ($pdo) {
                            if ($v === null) return 'NULL';
                            return $pdo->quote($v);
                        }, array_values($row));
                        $values[] = '(' . implode(', ', $vals) . ')';
                    }
                    $sql .= "INSERT INTO `{$table}` ({$colList}) VALUES\n" . implode(",\n", $values) . ";\n\n";
                }
            }
        }
        
        $sql .= "SET FOREIGN_KEY_CHECKS = 1;\n";
        
        file_put_contents($sqlFile, $sql);
        
        // Compress to zip
        $zipFile = $backupDir . "/backup_{$timestamp}.zip";
        if (class_exists('ZipArchive')) {
            $zip = new ZipArchive();
            if ($zip->open($zipFile, ZipArchive::CREATE) === true) {
                $zip->addFile($sqlFile, "backup_{$timestamp}.sql");
                $zip->close();
                unlink($sqlFile); // Remove raw SQL after zipping
                $finalFile = $zipFile;
            } else {
                $finalFile = $sqlFile;
            }
        } else {
            $finalFile = $sqlFile;
        }
        
        // Auto-delete backups older than 14 days
        $oldFiles = glob($backupDir . '/backup_*.{sql,zip}', GLOB_BRACE);
        $cutoff = time() - (14 * 86400);
        foreach ($oldFiles as $f) {
            if (filemtime($f) < $cutoff) unlink($f);
        }
        
        serverLog("Database backup created: " . basename($finalFile), 'INFO');
        
        jsonResponse([
            'success' => true,
            'filename' => basename($finalFile),
            'size' => formatBytes(filesize($finalFile)),
            'message' => 'Backup created successfully.'
        ]);
        
    } catch (\Exception $e) {
        serverLog("Backup failed: " . $e->getMessage(), 'ERROR');
        jsonResponse(['error' => 'Backup failed: ' . $e->getMessage()], 500);
    }
}

// ── DELETE: Remove backup ──
if ($method === 'DELETE') {
    $filename = basename($_GET['file'] ?? '');
    if (!$filename || !preg_match('/^backup_\d{4}-\d{2}-\d{2}_\d{6}\.(sql|zip)$/', $filename)) {
        jsonResponse(['error' => 'Invalid filename'], 400);
    }
    
    $filepath = $backupDir . '/' . $filename;
    if (!file_exists($filepath)) {
        jsonResponse(['error' => 'Backup not found'], 404);
    }
    
    unlink($filepath);
    serverLog("Backup deleted: {$filename}", 'INFO');
    jsonResponse(['success' => true, 'message' => 'Backup deleted.']);
}

jsonResponse(['error' => 'Method not allowed'], 405);

// ── Helper ──
function formatBytes($bytes) {
    if ($bytes >= 1073741824) return round($bytes / 1073741824, 2) . ' GB';
    if ($bytes >= 1048576) return round($bytes / 1048576, 2) . ' MB';
    if ($bytes >= 1024) return round($bytes / 1024, 2) . ' KB';
    return $bytes . ' B';
}
