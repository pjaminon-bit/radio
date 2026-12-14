<?php
// The newest row of the known playlist is usable only if its Brussels clock
// is recent. Do not scan older tracks after a non-musical first row.
function recentVrtPlaylistTrack($html, ?DateTimeImmutable $now = null) {
    $now = ($now ?? new DateTimeImmutable('now'))->setTimezone(new DateTimeZone('Europe/Brussels'));
    if (!is_string($html) || trim($html) === '') return ['error'=>'playlist_invalid_html'];
    $dom = new DOMDocument();
    $previous = libxml_use_internal_errors(true);
    try { $loaded = $dom->loadHTML($html); }
    finally { libxml_clear_errors(); libxml_use_internal_errors($previous); }
    if (!$loaded) return ['error'=>'playlist_invalid_html'];
    $nodes = (new DOMXPath($dom))->query('//main//p');
    if (!$nodes) return ['error'=>'playlist_current_item_missing'];
    for ($i=0; $i<$nodes->length; $i++) {
        $clock = trim($nodes->item($i)->textContent);
        if (!preg_match('/^([01]?\d|2[0-3]):([0-5]\d)$/D', $clock, $parts)) continue;
        $minutes = (int)$now->format('G')*60 + (int)$now->format('i');
        $played = (int)$parts[1]*60 + (int)$parts[2];
        $age = ($minutes - $played + 1440) % 1440;
        if ($age > 8) return ['error'=>'playlist_current_item_stale'];
        // The next nonempty paragraph must be the current track, not a
        // heading, an advertisement or a prior song.
        for ($j=$i+1; $j<min($nodes->length,$i+4); $j++) {
            $line = trim((string)preg_replace('/\s+/u',' ',$nodes->item($j)->textContent));
            if ($line === '') continue;
            $pieces = preg_split('/\s+[–—-]\s+/u',$line,2);
            if (count($pieces) !== 2 ||
                trim($pieces[0]) === '' || trim($pieces[1]) === '' ||
                preg_match('/^(nieuws|reclame|jingle|promo|mnm hits)\b/i',trim($pieces[0]))) {
                return ['error'=>'playlist_current_item_not_track'];
            }
            return ['artist'=>trim($pieces[0]),'title'=>trim($pieces[1])];
        }
        return ['error'=>'playlist_current_item_missing'];
    }
    return ['error'=>'playlist_current_item_missing'];
}


// Keep attempts sequential under a shared budget below the browser's
// 6500ms request timeout. A recent explicit non-music row is authoritative.
function resolveVrtThemeTrack(array $config, callable $playlist, callable $icy): array {
    $deadline = microtime(true) + 5.5;
    $last = ['error'=>'vrt_theme_track_unavailable'];
    foreach ($config['playlist_urls'] ?? [] as $url) {
        $remaining = $deadline - microtime(true);
        if ($remaining < 0.1) return $last;
        $result = $playlist($url, min(1.75, $remaining));
        if (isset($result['artist'], $result['title'])) return $result + ['source'=>$url];
        $last = $result;
        if (($result['error'] ?? '') === 'playlist_current_item_not_track') return $result;
    }
    foreach (array_unique(array_filter([$config['metadata_stream'] ?? null, $config['stream'] ?? null])) as $url) {
        $remaining = $deadline - microtime(true);
        if ($remaining < 0.1) return $last;
        $result = $icy($url, $config['label'], min(3.0, $remaining));
        if (isset($result['artist'], $result['title'])) return $result + ['source'=>'vrt-icy'];
        $last = $result;
    }
    return $last;
}
