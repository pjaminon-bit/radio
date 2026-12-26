<?php
declare(strict_types=1);
require_once __DIR__.'/season-schedule.php';
const DATA_DIR = '/var/lib/radio';
const CATALOG_DB = DATA_DIR . '/catalog.sqlite';
const ENCODE = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR;
const HISTORY_LIMIT = 50;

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
    $db = database();
    migrateChristmasCatalog($db);
    $row = currentCatalogRow($db);
    return ['revision'=>$row['revision'],'catalog'=>json_decode($row['data'],true,64,JSON_THROW_ON_ERROR)];
}
// History is created additively by management operations and the versioned upgrade.
function ensureHistory(PDO $db): void {
    $db->exec("CREATE TABLE IF NOT EXISTS catalog_history (
        revision INTEGER PRIMARY KEY,
        data TEXT NOT NULL,
        published_at INTEGER,
        kind TEXT NOT NULL CHECK(kind IN ('baseline','publish','restore')),
        restored_from INTEGER,
        station_count INTEGER NOT NULL,
        visible_count INTEGER NOT NULL
    )");
}

function snapshot(PDO $db, int $revision, string $json, ?int $publishedAt, string $kind, ?int $restoredFrom = null): void {
    $catalog = json_decode($json, true, 64, JSON_THROW_ON_ERROR);
    $stations = $catalog['stations'];
    $at=$publishedAt===null?null:new DateTimeImmutable('@'.$publishedAt);
    $christmasAvailable=radioChristmasAvailable($catalog['settings'],$at);
    $visible = count(array_filter($stations, fn($s) => radioCarnivalStationAvailable($s,$catalog['settings'],$at) && (empty($s['christmas']) || $christmasAvailable)));
    $db->prepare('INSERT OR IGNORE INTO catalog_history
        (revision,data,published_at,kind,restored_from,station_count,visible_count)
        VALUES(?,?,?,?,?,?,?)')->execute([$revision,$json,$publishedAt,$kind,$restoredFrom,count($stations),$visible]);
}

function currentCatalogRow(PDO $db): array {
    $row = $db->query('SELECT revision,data FROM catalog WHERE id=1')->fetch(PDO::FETCH_ASSOC);
    if ($row) return ['revision'=>(int)$row['revision'],'data'=>$row['data']];
    $json = file_get_contents(__DIR__ . '/defaults.json');
    if ($json === false) throw new RuntimeException('Default catalog unavailable');
    return ['revision'=>0,'data'=>$json];
}

// A one-time additive upgrade of a previously published catalog. Never
// overwrite an existing station ID, delete a station or reset settings.
function migrateChristmasCatalog(PDO $db): void {
    $row = currentCatalogRow($db);
    if ($row['revision'] === 0) return;
    $catalog = json_decode($row['data'],true,64,JSON_THROW_ON_ERROR);
    if (array_key_exists('christmasEnabled',$catalog['settings'])) return;
    require_once __DIR__ . '/validate.php';
    ensureHistory($db);
    $db->exec('BEGIN IMMEDIATE');
    try {
        $current = currentCatalogRow($db);
        $catalog = json_decode($current['data'],true,64,JSON_THROW_ON_ERROR);
        // Recheck under the write lock; another request may have migrated.
        if (array_key_exists('christmasEnabled',$catalog['settings'])) {
            $db->exec('COMMIT');
            return;
        }
        $defaults = json_decode(file_get_contents(__DIR__ . '/defaults.json'),true,64,JSON_THROW_ON_ERROR);
        $ids = array_fill_keys(array_column($catalog['stations'],'id'),true);
        foreach ($defaults['stations'] as $station) {
            if (count($catalog['stations']) >= 1000) break;
            if (!empty($station['christmas']) && !isset($ids[$station['id']])) {
                $catalog['stations'][] = $station;
                $ids[$station['id']] = true;
            }
        }
        $catalog['settings']['christmasEnabled'] = true;
        writeCatalogRevision($db,$current,validateCatalog($catalog));
        $db->exec('COMMIT');
    } catch (Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
}

function catalogHistory(): array {
    $db = database();
    migrateChristmasCatalog($db);
    ensureHistory($db);
    // Keep the summary and current revision consistent, without modifying a legacy catalog.
    $db->beginTransaction();
    try {
        $current = currentCatalogRow($db);
        $rows = $db->query('SELECT revision,published_at,kind,restored_from,station_count,visible_count
            FROM catalog_history ORDER BY revision DESC LIMIT '.HISTORY_LIMIT)->fetchAll(PDO::FETCH_ASSOC);
        if (!$rows || (int)$rows[0]['revision'] !== $current['revision']) {
            $catalog = json_decode($current['data'],true,64,JSON_THROW_ON_ERROR);
            $stations = $catalog['stations'];
            $christmasAvailable=radioChristmasAvailable($catalog['settings']);
            array_unshift($rows, [
                'revision'=>$current['revision'],'published_at'=>null,'kind'=>'baseline','restored_from'=>null,
                'station_count'=>count($stations),'visible_count'=>count(array_filter($stations,fn($s)=>radioCarnivalStationAvailable($s,$catalog['settings']) && (empty($s['christmas']) || $christmasAvailable)))
            ]);
        }
        $rows = array_slice($rows,0,HISTORY_LIMIT);
        $db->commit();
        return ['revision'=>$current['revision'],'history'=>$rows];
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }
}

function writeCatalogRevision(PDO $db, array $current, array $catalog, ?int $restoredFrom = null): array {
    $revision = $current['revision'];
    $json = json_encode($catalog, ENCODE);
    // Capture the current legacy version on the first write, before replacing it.
    // Unknown historical publication dates remain null instead of inventing one.
    snapshot($db,$revision,$current['data'],null,'baseline');
    $db->prepare('INSERT OR REPLACE INTO catalog VALUES(1,?,?)')->execute([$revision+1,$json]);
    snapshot($db,$revision+1,$json,time(),$restoredFrom === null ? 'publish' : 'restore',$restoredFrom);
    $db->exec('DELETE FROM catalog_history WHERE revision NOT IN
        (SELECT revision FROM catalog_history ORDER BY revision DESC LIMIT '.HISTORY_LIMIT.')');
    return ['revision'=>$revision+1,'catalog'=>$catalog];
}

function publish(array $catalog, int $revision): bool {
    $db = database();
    migrateChristmasCatalog($db);
    ensureHistory($db);
    $db->exec('BEGIN IMMEDIATE');
    try {
        $current = currentCatalogRow($db);
        if ($current['revision'] !== $revision) {
            $db->exec('ROLLBACK');
            return false;
        }
        writeCatalogRevision($db,$current,$catalog);
        $db->exec('COMMIT');
        return true;
    } catch (Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
}

// false = optimistic concurrency conflict; null = revision no longer available.
function restoreCatalog(int $sourceRevision, int $revision): array|false|null {
    $db = database();
    migrateChristmasCatalog($db);
    ensureHistory($db);
    $db->exec('BEGIN IMMEDIATE');
    try {
        $current = currentCatalogRow($db);
        if ($current['revision'] !== $revision) {
            $db->exec('ROLLBACK');
            return false;
        }
        if ($sourceRevision >= $revision) {
            $db->exec('ROLLBACK');
            return null;
        }
        $stmt = $db->prepare('SELECT data FROM catalog_history WHERE revision=?');
        $stmt->execute([$sourceRevision]);
        $json = $stmt->fetchColumn();
        if ($json === false) {
            $db->exec('ROLLBACK');
            return null;
        }
        // A historical catalog must still meet current validation rules.
        $catalog = validateCatalog(json_decode($json,true,64,JSON_THROW_ON_ERROR));
        $state = writeCatalogRevision($db,$current,$catalog,$sourceRevision);
        $db->exec('COMMIT');
        return $state;
    } catch (Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
}
