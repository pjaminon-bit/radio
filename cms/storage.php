<?php
declare(strict_types=1);
const DATA_DIR = '/var/lib/radio';
const CATALOG_DB = DATA_DIR . '/catalog.sqlite';
const ENCODE = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR;

function database(): PDO {
    static $db;
    if ($db) return $db;
    umask(0077);
    $db = new PDO('sqlite:' . CATALOG_DB, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $db->exec('PRAGMA busy_timeout=5000');
    $db->exec('CREATE TABLE IF NOT EXISTS catalog (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, data TEXT NOT NULL);
               CREATE TABLE IF NOT EXISTS attempts (bucket TEXT PRIMARY KEY, started INTEGER NOT NULL, hits INTEGER NOT NULL)');
    return $db;
}

function readCatalog(): array {
    $row = database()->query('SELECT revision,data FROM catalog WHERE id=1')->fetch(PDO::FETCH_ASSOC);
    $json = $row ? $row['data'] : file_get_contents(__DIR__ . '/defaults.json');
    return ['revision' => (int)($row['revision'] ?? 0), 'catalog' => json_decode($json, true, 64, JSON_THROW_ON_ERROR)];
}
function publish(array $catalog, int $revision): bool {
    $db = database();
    $db->exec('BEGIN IMMEDIATE');
    try {
        $current = (int)$db->query('SELECT revision FROM catalog WHERE id=1')->fetchColumn();
        if ($current !== $revision) {
            $db->exec('ROLLBACK');
            return false;
        }
        $db->prepare('INSERT OR REPLACE INTO catalog VALUES(1,?,?)')->execute([$revision+1,json_encode($catalog, ENCODE)]);
        $db->exec('COMMIT');
        return true;
    } catch (Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
}
