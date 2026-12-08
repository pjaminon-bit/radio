<?php
require_once __DIR__.'/artwork-cache.php';
$root = '/var/lib/radio/artwork';
$db = artworkStore($root);
$settings = artworkCacheStatus($db);
pruneArtwork($db, $root, $settings['retention_days'], $settings['max_mb']);
