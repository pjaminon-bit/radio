<?php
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
    return $db;
}

function registerArtwork($db, $url, $result) {
    if (!is_string($url)) return null;
    $cover = preg_match('~^https://coverartarchive\.org/release-group/[0-9a-f-]{36}/front-(250|500)$~Di', $url);
    if (!$cover && artworkCommonsFilename($url) === null) return null;
    $id = hash('sha256', $url);
    $query = $db->prepare('INSERT INTO images(id,source,credit_url,credit_label,last_used)
        VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
        credit_url=excluded.credit_url, credit_label=excluded.credit_label
        WHERE credit_url<>excluded.credit_url OR credit_label<>excluded.credit_label');
    $query->execute([$id, $url, $result['creditUrl'], $result['creditLabel'] ?? '', time()]);
    return '/radio-artwork-image.php?id='.$id;
}

function artworkShard($root, $id) {
    $dir = $root.'/files/'.substr($id, 0, 2);
    if (!is_dir($dir) && !mkdir($dir, 0700, true) && !is_dir($dir)) {
        throw new RuntimeException('Artwork shard unavailable');
    }
    return $dir;
}

// A fixed set of shard locks also coordinates file deletion with active downloads.
function lockArtworkShard($dir) {
    $lock = fopen($dir.'/.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) throw new RuntimeException('Artwork lock unavailable');
    return $lock;
}

function fetchArtworkBytes($url) {
    $deadline = microtime(true) + 8;
    for ($hop = 0; $hop < 6; $hop++) {
        $parts = parse_url($url);
        $host = strtolower($parts['host'] ?? '');
        if (($parts['scheme'] ?? '') !== 'https' || isset($parts['user']) || isset($parts['pass']) ||
            isset($parts['port']) || !preg_match('~^(coverartarchive\.org|upload\.wikimedia\.org|(?:[a-z0-9-]+\.)*archive\.org)$~D', $host)) return null;
        $ms = (int)(1000 * ($deadline - microtime(true)));
        if ($ms <= 0) return null;
        $bytes = '';
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT_MS => min(2000, $ms), CURLOPT_TIMEOUT_MS => $ms,
            CURLOPT_USERAGENT => 'RC045-radio/2.0 (contact: webmaster@rc045.nl)',
            CURLOPT_WRITEFUNCTION => static function ($ch, $chunk) use (&$bytes) {
                if (strlen($bytes) + strlen($chunk) > 4 * 1024 * 1024) return 0;
                $bytes .= $chunk;
                return strlen($chunk);
            }
        ]);
        $ok = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $next = curl_getinfo($ch, CURLINFO_REDIRECT_URL);
        curl_close($ch);
        if (!$ok) return null;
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
    $lock = lockArtworkShard($dir);
    try {
        $lookup->execute([$id]);
        $row = $lookup->fetch();
        $lookup->closeCursor();
        if (!$row || $row['retry_after'] > time()) return null;
        $path = $dir.'/'.$id;
        if (!$row['mime'] || !is_file($path)) {
            $bytes = $download($row['source']);
            $info = is_string($bytes) ? @getimagesizefromstring($bytes) : false;
            if (!$info || !in_array($info['mime'], ['image/jpeg','image/webp','image/png'], true)) {
                $db->prepare('UPDATE images SET retry_after=? WHERE id=?')->execute([time()+60,$id]);
                return null;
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
        return [$file, $row['mime'], $row['bytes']];
    } finally {
        fclose($lock);
    }
}

function pruneArtwork($db, $root, $days) {
    $cutoff = time() - $days * 86400;
    $expired = $db->prepare('SELECT id FROM images WHERE last_used < ? ORDER BY last_used LIMIT 256');
    $check = $db->prepare('SELECT 1 FROM images WHERE id=? AND last_used < ?');
    $delete = $db->prepare('DELETE FROM images WHERE id=? AND last_used < ?');
    do {
        $expired->execute([$cutoff]);
        $ids = $expired->fetchAll(PDO::FETCH_COLUMN);
        foreach ($ids as $id) {
            $dir = artworkShard($root, $id);
            $lock = lockArtworkShard($dir);
            try {
                $check->execute([$id,$cutoff]);
                $stale = $check->fetchColumn();
                $check->closeCursor();
                if (!$stale) continue;
                foreach ([$dir.'/'.$id, $dir.'/'.$id.'.part'] as $path) {
                    if (is_file($path) && !unlink($path)) throw new RuntimeException('Artwork cleanup failed');
                }
                $delete->execute([$id,$cutoff]);
            } finally {
                fclose($lock);
            }
        }
    } while (count($ids) === 256);
}
