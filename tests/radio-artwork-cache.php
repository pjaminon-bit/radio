<?php
require_once __DIR__.'/../cms/artwork-cache.php';
require_once __DIR__.'/../radio-artwork-photo-select.php';

function checkCache($condition, $message) {
    if (!$condition) throw new RuntimeException($message);
}
$root = sys_get_temp_dir().'/radio-images-'.bin2hex(random_bytes(8));
try {
    $db = artworkStore($root);
    $source = 'https://coverartarchive.org/release-group/01234567-89ab-cdef-0123-456789abcdef/front-500';
    $result = ['creditUrl'=>'https://musicbrainz.org/release-group/example'];
    $local = registerArtwork($db,$source,$result);
    $id = hash('sha256',$source);
    checkCache($local === '/radio-artwork-image.php?id='.$id, 'Expected a local URL');
    checkCache(registerArtwork($db,$source,$result) === $local, 'Duplicate registration');
    checkCache(registerArtwork($db,'https://example.org/a.jpg',$result) === null, 'Unknown source');
    $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=');
    $calls = 0;
    $download = function ($url) use (&$calls,$source,$png) {
        checkCache($url === $source,'Unexpected source URL');
        $calls++;
        return $png;
    };
    for ($i=0; $i<2; $i++) {
        [$file,$mime,$bytes] = openArtworkImage($db,$root,$id,$download);
        checkCache($mime === 'image/png' && $bytes === strlen($png) && stream_get_contents($file) === $png,'Invalid image');
        fclose($file);
        if ($i === 0) $db->exec('UPDATE images SET last_used=0');
    }
    checkCache($calls === 1,'Cache hit downloaded again');
    pruneArtwork($db,$root,30);
    $path = artworkShard($root,$id).'/'.$id;
    checkCache(is_file($path),'Recently used file pruned');
    $db->exec('UPDATE images SET last_used=0');
    pruneArtwork($db,$root,30);
    checkCache(!is_file($path) && openArtworkImage($db,$root,$id,$download) === null,'Expired item retained');
    registerArtwork($db,$source,$result);
    checkCache(openArtworkImage($db,$root,$id,fn()=>'not an image') === null,'Invalid image stored');
    checkCache(openArtworkImage($db,$root,$id,$download) === null && $calls === 1,'Failed request immediately retried');
    echo "Artwork cache checks passed\n";
} finally {
    unset($db);
    if (is_dir($root)) {
        $items = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS),
            RecursiveIteratorIterator::CHILD_FIRST);
        foreach ($items as $item) {
            if ($item->isDir()) rmdir($item->getPathname());
            else unlink($item->getPathname());
        }
        rmdir($root);
    }
}
