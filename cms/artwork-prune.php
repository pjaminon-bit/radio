<?php
require_once __DIR__.'/artwork-cache.php';
$root = '/var/lib/radio/artwork';
$days = filter_var(getenv('RADIO_ARTWORK_RETENTION_DAYS'), FILTER_VALIDATE_INT,
    ['options'=>['min_range'=>1,'max_range'=>3650]]);
pruneArtwork(artworkStore($root), $root, $days ?: 30);
