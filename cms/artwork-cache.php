<?php
require_once __DIR__.'/branding.php';
require_once __DIR__.'/public-guard.php';
// The standalone image endpoint does not load the artwork lookup script.
// Resolve the same pure photo validator in the checkout and Docker image.
$artworkPhotoSelector = dirname(__DIR__).'/radio-artwork-photo-select.php';
require_once (is_file($artworkPhotoSelector) ? $artworkPhotoSelector : '/var/www/html/radio-artwork-photo-select.php');
unset($artworkPhotoSelector);

class ArtworkBusy extends RuntimeException {}
// Image bytes and their rebuildable index live outside Apache's document root.
function artworkStore($root) {
    if (!is_dir($root) && !mkdir($root, 0700, true) && !is_dir($root)) {
        throw new RuntimeException('Artwork directory unavailable');
    }
    $db = new PDO('sqlite:'.$root.'/index.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ]);
    $db->exec('PRAGMA busy_timeout=5000');
    $db->exec('CREATE TABLE IF NOT EXISTS images (
        id TEXT PRIMARY KEY, source TEXT NOT NULL, credit_url TEXT NOT NULL,
        credit_label TEXT NOT NULL, last_used INTEGER NOT NULL,
        mime TEXT, bytes INTEGER, retry_after INTEGER NOT NULL DEFAULT 0
    )');
    $db->exec('CREATE INDEX IF NOT EXISTS images_last_used ON images(last_used)');
    $db->exec('CREATE TABLE IF NOT EXISTS cache_control (
        id INTEGER PRIMARY KEY CHECK(id=1), retention_days INTEGER, max_mb INTEGER NOT NULL DEFAULT 0,
        revision INTEGER NOT NULL DEFAULT 0, started INTEGER NOT NULL, last_cleanup INTEGER,
        hits INTEGER NOT NULL DEFAULT 0, downloads INTEGER NOT NULL DEFAULT 0,
        failures INTEGER NOT NULL DEFAULT 0, removed INTEGER NOT NULL DEFAULT 0
    )');
    if (!$db->query('SELECT 1 FROM cache_control WHERE id=1')->fetchColumn()) {
        $db->exec("INSERT OR IGNORE INTO cache_control(id,started) VALUES(1,strftime('%s','now'))");
    }
    return $db;
}

function artworkDefaultDays() {
    $days = filter_var(getenv('RADIO_ARTWORK_RETENTION_DAYS'), FILTER_VALIDATE_INT,
        ['options'=>['min_range'=>1,'max_range'=>3650]]);
    return $days ?: 30;
}

// The saved zero policy means automatic (1 GB), not unlimited.
// A deployment-wide ceiling remains in force even for older large settings.
function artworkEffectiveMaxMb(int $configured): int {
    $ceiling=filter_var(getenv('RADIO_ARTWORK_HARD_MAX_MB'),FILTER_VALIDATE_INT,
        ['options'=>['min_range'=>1,'max_range'=>1000000]]) ?: 4096;
    return min($configured>0?$configured:1000,$ceiling);
}
function artworkCacheStatus($db) {
    $row = $db->query('SELECT cache_control.*,
        (SELECT COUNT(*) FROM images WHERE mime IS NOT NULL) AS files,
        (SELECT COALESCE(SUM(bytes),0) FROM images WHERE mime IS NOT NULL) AS used_bytes
        FROM cache_control WHERE id=1')->fetch();
    $row['retention_days'] ??= artworkDefaultDays();
    $row['effective_max_mb']=artworkEffectiveMaxMb((int)$row['max_mb']);
    unset($row['id']);
    return $row;
}

function saveArtworkSettings($db, $days, $mb, $revision) {
    if (!is_int($days) || $days < 1 || $days > 3650 ||
        !is_int($mb) || $mb < 0 || $mb > 1000000 ||
        !is_int($revision) || $revision < 0) {
        throw new InvalidArgumentException('Kies 1–3650 dagen en 0–1.000.000 MB, in hele getallen.');
    }
    $save = $db->prepare('UPDATE cache_control SET retention_days=?,max_mb=?,revision=revision+1
        WHERE id=1 AND revision=?');
    $save->execute([$days,$mb,$revision]);
    return $save->rowCount() === 1;
}

function registerArtwork($db, $url, $result) {
    if (!is_string($url)) return null;
    $cover = preg_match('~^https://coverartarchive\.org/release-group/[0-9a-f-]{36}/front-(250|500)$~Di', $url);
    if (!$cover && artworkCommonsFilename($url) === null) return null;
    $id = hash('sha256', $url);
    $query = $db->prepare('INSERT INTO images(id,source,credit_url,credit_label,last_used)
        SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM images WHERE id=?)
          OR (SELECT COUNT(*) FROM images)<50000 ON CONFLICT(id) DO UPDATE SET
        credit_url=excluded.credit_url, credit_label=excluded.credit_label
        WHERE credit_url<>excluded.credit_url OR credit_label<>excluded.credit_label');
    $query->execute([$id, $url, $result['creditUrl'], $result['creditLabel'] ?? '', time(),$id]);
    $exists=$db->prepare('SELECT 1 FROM images WHERE id=?');
    $exists->execute([$id]);
    return $exists->fetchColumn()?'/radio-artwork-image.php?id='.$id:null;
}

function artworkShard($root, $id) {
    $dir = $root.'/files/'.substr($id, 0, 2);
    if (!is_dir($dir) && !mkdir($dir, 0700, true) && !is_dir($dir)) {
        throw new RuntimeException('Artwork shard unavailable');
    }
    return $dir;
}

// A fixed set of shard locks also coordinates file deletion with active downloads.
function lockArtworkShard($dir, $nonBlocking=false) {
    $lock = fopen($dir.'/.lock', 'c');
    if (!$lock) throw new RuntimeException('Artwork lock unavailable');
    if (!flock($lock, LOCK_EX | ($nonBlocking ? LOCK_NB : 0))) {
        fclose($lock);
        if ($nonBlocking) throw new ArtworkBusy('Artwork temporarily busy');
        throw new RuntimeException('Artwork lock unavailable');
    }
    return $lock;
}

function fetchArtworkBytes($url) {
    $deadline = microtime(true) + 8;
    for ($hop = 0; $hop < 6; $hop++) {
        $parts = parse_url($url);
        $host = strtolower($parts['host'] ?? '');
        if (($parts['scheme'] ?? '') !== 'https' || isset($parts['user']) || isset($parts['pass']) ||
            (isset($parts['port']) && $parts['port']!==443) || !preg_match('~^(coverartarchive\.org|(?:upload|thumb)\.wikimedia\.org|(?:[a-z0-9-]+\.)*archive\.org)$~D', $host)) return null;
        if ($host === 'thumb.wikimedia.org' && artworkCommonsFilename($url) === null) return null;
        $ms = (int)(1000 * ($deadline - microtime(true)));
        if ($ms <= 0) return null;
        $bytes = '';
        $ch = radioPinnedCurl($url,'image');
        if (!$ch) return null;
        curl_setopt_array($ch, [
            CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT_MS => min(2000, $ms), CURLOPT_TIMEOUT_MS => $ms,
            CURLOPT_USERAGENT => radioUpstreamUserAgent(),
            CURLOPT_WRITEFUNCTION => static function ($ch, $chunk) use (&$bytes) {
                if (strlen($bytes) + strlen($chunk) > 4 * 1024 * 1024) return 0;
                $bytes .= $chunk;
                return strlen($chunk);
            }
        ]);
        $ok = curl_exec($ch);
        $errno = curl_errno($ch);
        $code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $next = curl_getinfo($ch, CURLINFO_REDIRECT_URL);
        curl_close($ch);
        if (!$ok) { radioLogUpstreamFailure('image','curl',$errno); return null; }
        if ($code>=400 && $code!==404) radioLogUpstreamFailure('image','http',(int)$code);
        if ($code === 200) return $bytes;
        if (!in_array($code, [301,302,303,307,308], true) || !$next) return null;
        $url = preg_replace('~^http://~i', 'https://', $next);
    }
    return null;
}

function openArtworkImage($db, $root, $id, $download = 'fetchArtworkBytes') {
    if (!preg_match('/^[0-9a-f]{64}$/D', $id)) return null;
    $lookup = $db->prepare('SELECT * FROM images WHERE id=?');
    $lookup->execute([$id]);
    if (!$lookup->fetch()) return null;
    $lookup->closeCursor();
    $dir = artworkShard($root, $id);
    $lock = lockArtworkShard($dir,true);
    $providerSlot = null;
    $capacityLock = null;
    try {
        $lookup->execute([$id]);
        $row = $lookup->fetch();
        $lookup->closeCursor();
        if (!$row || $row['retry_after'] > time()) return null;
        $path = $dir.'/'.$id;
        $miss = !$row['mime'] || !is_file($path);
        if ($miss) {
            $providerSlot=radioProviderSlot('image');
            if (!$providerSlot || !radioAllowProviderRequest('image')) throw new ArtworkBusy('Image provider temporarily busy');
            $bytes = $download($row['source']);
            $info = is_string($bytes) ? @getimagesizefromstring($bytes) : false;
            if (!$info || strlen($bytes)>4*1024*1024 ||
                $info[0]<1 || $info[1]<1 || $info[0]>6000 || $info[1]>6000 || $info[0]*$info[1]>16000000 ||
                !in_array($info['mime'], ['image/jpeg','image/webp','image/png'], true)) {
                $db->prepare('UPDATE images SET retry_after=? WHERE id=?')->execute([time()+60,$id]);
                $db->exec('UPDATE cache_control SET failures=failures+1 WHERE id=1');
                return null;
            }
            // Serialize admission and writes across different shards. Cached
            // files remain available; an over-budget miss is temporary, not corrupt.
            $capacityLock=radioTryLock($root,'capacity');
            if (!$capacityLock) throw new ArtworkBusy('Artwork capacity temporarily busy');
            $policy=(int)$db->query('SELECT max_mb FROM cache_control WHERE id=1')->fetchColumn();
            $used=(int)$db->query('SELECT COALESCE(SUM(bytes),0) FROM images')->fetchColumn();
            $free=@disk_free_space($root);
            if ($used+strlen($bytes)>artworkEffectiveMaxMb($policy)*1000000 ||
                $free===false || $free-strlen($bytes)<128*1024*1024) {
                radioSecurityCount('storage_rejected');
                throw new ArtworkBusy('Artwork capacity limit');
            }
            $tmp = $path.'.part';
            try {
                if (file_put_contents($tmp, $bytes) !== strlen($bytes) || !rename($tmp, $path)) {
                    throw new RuntimeException('Artwork write failed');
                }
            } finally {
                if (is_file($tmp)) unlink($tmp);
            }
            $row['mime'] = $info['mime'];
            $row['bytes'] = strlen($bytes);
            $db->prepare('UPDATE images SET mime=?,bytes=?,last_used=?,retry_after=0 WHERE id=?')
                ->execute([$row['mime'],$row['bytes'],time(),$id]);
        } elseif ($row['last_used'] <= time()-3600) {
            $db->prepare('UPDATE images SET last_used=? WHERE id=?')->execute([time(),$id]);
        }
        $file = fopen($path, 'rb');
        if (!$file) throw new RuntimeException('Artwork read failed');
        $db->exec($miss ? 'UPDATE cache_control SET downloads=downloads+1 WHERE id=1'
            : 'UPDATE cache_control SET hits=hits+1 WHERE id=1');
        return [$file, $row['mime'], $row['bytes']];
    } finally {
        if ($capacityLock) fclose($capacityLock);
        if ($providerSlot) fclose($providerSlot);
        fclose($lock);
    }
}

function pruneArtwork($db, $root, $days, $maxMb = 0) {
    $cutoff = time() - $days * 86400;
    $expired = $db->prepare('SELECT id,last_used FROM images WHERE last_used < ? ORDER BY last_used LIMIT 256');
    $delete = $db->prepare('DELETE FROM images WHERE id=? AND last_used=?');
    $lookup = $db->prepare('SELECT last_used,bytes FROM images WHERE id=?');
    // Only one cleaner chooses eviction candidates, even during overlapping deployments.
    $cleaner = fopen($root.'/.prune.lock','c');
    if (!$cleaner) throw new RuntimeException('Cache-onderhoud kan niet starten.');
    try {
        if (!flock($cleaner, LOCK_EX | LOCK_NB)) return;
        do {
            $expired->execute([$cutoff]);
            $rows = $expired->fetchAll();
            $excess = null;
            if (!$rows && $maxMb > 0) {
                $excess = (int)$db->query('SELECT COALESCE(SUM(bytes),0) FROM images')->fetchColumn() - $maxMb * 1000000;
                if ($excess <= 0) break;
                $rows = $db->query('SELECT id,last_used FROM images WHERE bytes>0 ORDER BY last_used,id LIMIT 256')->fetchAll();
            }
            foreach ($rows as $candidate) {
                $id = $candidate['id'];
                $dir = artworkShard($root, $id);
                $lock = lockArtworkShard($dir);
                try {
                    $lookup->execute([$id]);
                    $row = $lookup->fetch();
                    $lookup->closeCursor();
                    if (!$row || $row['last_used'] !== $candidate['last_used']) continue;
                    $hadFile = is_file($dir.'/'.$id);
                    foreach ([$dir.'/'.$id, $dir.'/'.$id.'.part'] as $path) {
                        if (is_file($path) && !unlink($path)) throw new RuntimeException('Artwork cleanup failed');
                    }
                    $delete->execute([$id,$candidate['last_used']]);
                    if ($hadFile) $db->exec('UPDATE cache_control SET removed=removed+1 WHERE id=1');
                    if ($excess !== null) {
                        $excess -= (int)$row['bytes'];
                        if ($excess <= 0) break;
                    }
                } finally {
                    fclose($lock);
                }
            }
        } while ($rows);
        $db->prepare('UPDATE cache_control SET last_cleanup=? WHERE id=1')->execute([time()]);
    } finally {
        fclose($cleaner);
    }
}
