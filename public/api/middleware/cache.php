<?php
/**
 * Smart Cache Layer
 * Priority: Redis → Memcached → File cache
 * Auto-detects available caching backend on shared hosting
 */

class AppCache {
    private static ?AppCache $instance = null;
    private ?Redis $redis = null;
    private ?Memcached $memcached = null;
    private string $fileDir;
    private string $driver = 'file'; // redis, memcached, file

    private function __construct() {
        $this->fileDir = sys_get_temp_dir() . '/app_cache';
        if (!is_dir($this->fileDir)) @mkdir($this->fileDir, 0700, true);

        // Try Redis first
        if (class_exists('Redis')) {
            try {
                $r = new Redis();
                $r->connect('127.0.0.1', 6379, 2);
                $r->ping();
                $this->redis = $r;
                $this->driver = 'redis';
                return;
            } catch (\Exception $e) { /* Redis not available */ }
        }

        // Try Memcached
        if (class_exists('Memcached')) {
            try {
                $m = new Memcached();
                $m->addServer('127.0.0.1', 11211);
                $m->getVersion(); // test connection
                $this->memcached = $m;
                $this->driver = 'memcached';
                return;
            } catch (\Exception $e) { /* Memcached not available */ }
        }
        // Fallback: file cache (always works)
    }

    public static function getInstance(): self {
        if (self::$instance === null) self::$instance = new self();
        return self::$instance;
    }

    public function getDriver(): string { return $this->driver; }

    /**
     * Get cached value
     */
    public function get(string $key): mixed {
        $key = $this->sanitizeKey($key);

        if ($this->driver === 'redis') {
            $val = $this->redis->get($key);
            return $val !== false ? json_decode($val, true) : null;
        }

        if ($this->driver === 'memcached') {
            $val = $this->memcached->get($key);
            return $val !== false ? $val : null;
        }

        // File cache
        $file = $this->fileDir . '/' . md5($key) . '.cache';
        if (!file_exists($file)) return null;
        $data = json_decode(file_get_contents($file), true);
        if (!$data || ($data['expires'] > 0 && $data['expires'] < time())) {
            @unlink($file);
            return null;
        }
        return $data['value'];
    }

    /**
     * Set cache value with TTL in seconds
     */
    public function set(string $key, mixed $value, int $ttl = 300): bool {
        $key = $this->sanitizeKey($key);

        if ($this->driver === 'redis') {
            return $this->redis->setex($key, $ttl, json_encode($value, JSON_UNESCAPED_UNICODE));
        }

        if ($this->driver === 'memcached') {
            return $this->memcached->set($key, $value, $ttl);
        }

        // File cache
        $file = $this->fileDir . '/' . md5($key) . '.cache';
        $data = ['value' => $value, 'expires' => time() + $ttl, 'key' => $key];
        return file_put_contents($file, json_encode($data, JSON_UNESCAPED_UNICODE)) !== false;
    }

    /**
     * Delete a cache key
     */
    public function delete(string $key): bool {
        $key = $this->sanitizeKey($key);

        if ($this->driver === 'redis') {
            return $this->redis->del($key) > 0;
        }
        if ($this->driver === 'memcached') {
            return $this->memcached->delete($key);
        }

        $file = $this->fileDir . '/' . md5($key) . '.cache';
        return file_exists($file) ? @unlink($file) : true;
    }

    /**
     * Invalidate all keys matching a prefix pattern
     */
    public function invalidatePrefix(string $prefix): int {
        $count = 0;
        $prefix = $this->sanitizeKey($prefix);

        if ($this->driver === 'redis') {
            $keys = $this->redis->keys($prefix . '*');
            if ($keys) { $count = $this->redis->del($keys); }
            return $count;
        }

        if ($this->driver === 'memcached') {
            // Memcached doesn't support prefix delete; flush all
            $this->memcached->flush();
            return 1;
        }

        // File cache: scan and delete matching
        foreach (glob($this->fileDir . '/*.cache') as $file) {
            $data = json_decode(file_get_contents($file), true);
            if ($data && isset($data['key']) && str_starts_with($data['key'], $prefix)) {
                @unlink($file);
                $count++;
            }
        }
        return $count;
    }

    /**
     * Flush entire cache
     */
    public function flush(): bool {
        if ($this->driver === 'redis') { $this->redis->flushDB(); return true; }
        if ($this->driver === 'memcached') { return $this->memcached->flush(); }
        array_map('unlink', glob($this->fileDir . '/*.cache'));
        return true;
    }

    /**
     * Cache stats for monitoring
     */
    public function getStats(): array {
        $stats = ['driver' => $this->driver];
        if ($this->driver === 'redis') {
            $info = $this->redis->info('stats');
            $stats['hits'] = $info['keyspace_hits'] ?? 0;
            $stats['misses'] = $info['keyspace_misses'] ?? 0;
            $stats['keys'] = $this->redis->dbSize();
        } elseif ($this->driver === 'memcached') {
            $s = $this->memcached->getStats();
            $server = array_values($s)[0] ?? [];
            $stats['hits'] = $server['get_hits'] ?? 0;
            $stats['misses'] = $server['get_misses'] ?? 0;
        } else {
            $stats['files'] = count(glob($this->fileDir . '/*.cache'));
        }
        return $stats;
    }

    private function sanitizeKey(string $key): string {
        return 'ec_' . preg_replace('/[^a-zA-Z0-9_:.-]/', '_', $key);
    }
}

// ─── Helper functions for easy use ───

function cache(): AppCache {
    return AppCache::getInstance();
}

function cacheGet(string $key): mixed {
    return AppCache::getInstance()->get($key);
}

function cacheSet(string $key, mixed $value, int $ttl = 300): bool {
    return AppCache::getInstance()->set($key, $value, $ttl);
}

function cacheDelete(string $key): bool {
    return AppCache::getInstance()->delete($key);
}

function cacheInvalidate(string $prefix): int {
    return AppCache::getInstance()->invalidatePrefix($prefix);
}
