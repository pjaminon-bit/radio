<?php
require_once __DIR__.'/../cms/artwork-cache.php';

function checkCache($condition, $message) {
    if (!$condition) throw new RuntimeException($message);
}
// Match the standalone image endpoint: the cache must own its dependencies.
checkCache(function_exists('artworkCommonsFilename'), 'Cache must load its Commons URL validator');
checkCache(artworkCommonsFilename('https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Example_Artist.jpg/500px-Example_Artist.jpg')==='Example_Artist.jpg', 'Thumbnail URL validation available to standalone image endpoint');
checkCache(fetchArtworkBytes('https://thumb.wikimedia.org/wikipedia/en/thumb/a/ab/Example_Artist.jpg/500px-Example_Artist.jpg')===null, 'Invalid thumbnail is rejected before any network request');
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
    $state = artworkCacheStatus($db);
    checkCache($state['hits'] == 1 && $state['downloads'] == 1 && $state['failures'] == 1 && $state['removed'] == 1,
        'Expected one hit, one download, one error and one removed image');
    checkCache($state['files'] == 0 && $state['used_bytes'] == 0 && $state['last_cleanup'] > 0, 'Empty cache totals');
    checkCache(saveArtworkSettings($db, 60, 1, 0), 'Save cache policy');
    checkCache(!saveArtworkSettings($db, 10, 0, 0), 'Stale cache policy update accepted');
    $state = artworkCacheStatus(artworkStore($root));
    checkCache($state['retention_days'] == 60 && $state['max_mb'] == 1 && $state['revision'] == 1, 'Policy persistence');
    $db->exec('UPDATE images SET retry_after=0');
    $large = str_pad($png, 600000, "\0");
    $sources = [$source, str_replace('front-500','front-250',$source)];
    registerArtwork($db,$sources[0],$result);
    [$handle]=openArtworkImage($db,$root,$id,fn()=>$large);
    fclose($handle);
    registerArtwork($db,$sources[1],$result);
    $blocked=false;
    try { openArtworkImage($db,$root,hash('sha256',$sources[1]),fn()=>$large); }
    catch (ArtworkBusy $e) { $blocked=true; }
    checkCache($blocked && (int)artworkCacheStatus($db)['used_bytes']===600000,'Hard cache limit exceeded');
    checkCache(saveArtworkSettings($db,60,2,1),'Increase fixture capacity for eviction test');
    [$handle]=openArtworkImage($db,$root,hash('sha256',$sources[1]),fn()=>$large);
    fclose($handle);
    checkCache(artworkEffectiveMaxMb(0)===1000 && artworkEffectiveMaxMb(1000000)===4096,'Default safety ceiling');
    $db->prepare('UPDATE images SET last_used=? WHERE id=?')->execute([time()-86400,$id]);
    pruneArtwork($db,$root,60,0);
    $state = artworkCacheStatus($db);
    checkCache($state['files'] == 2 && $state['used_bytes'] == 1200000,'Unlimited policy or byte totals');
    pruneArtwork($db,$root,60,1);
    $state = artworkCacheStatus($db);
    checkCache(!is_file($path) && $state['files'] == 1 && $state['used_bytes'] == 600000 &&
        $state['removed'] == 2, 'Storage limit must evict the oldest file first');
    $thumb = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Example_Artist.jpg/500px-Example_Artist.jpg';
    $photo = ['creditUrl'=>'https://commons.wikimedia.org/wiki/File:Example_Artist.jpg','creditLabel'=>'Foto: Test · CC BY-SA 4.0'];
    $localPhoto = registerArtwork($db,$thumb,$photo);
    checkCache($localPhoto === '/radio-artwork-image.php?id='.hash('sha256',$thumb),'Thumbnail registration');
    $photoCalls = 0;
    $photoDownload = function ($url) use (&$photoCalls,$thumb,$png) {
        checkCache($url === $thumb,'Wrong thumbnail source'); $photoCalls++; return $png;
    };
    for ($i=0; $i<2; $i++) {
        [$handle] = openArtworkImage($db,$root,hash('sha256',$thumb),$photoDownload);
        fclose($handle);
    }
    checkCache($photoCalls === 1,'Artist photograph must share the persistent cache');
    // Saturation is temporary, not a negative image result or failed-download counter.
    $slots=[];
    for ($i=0;$i<4;$i++) {
        $slot=radioProviderSlot('image');
        checkCache(is_resource($slot),'Expected image slot');
        $slots[]=$slot;
    }
    try {
        $missing=str_replace('01234567','11234567',$source);
        registerArtwork($db,$missing,$result);
        $missingId=hash('sha256',$missing);
        $before=artworkCacheStatus($db);
        $rejected=false;
        try {
            openArtworkImage($db,$root,$missingId,fn()=>throw new RuntimeException('Unexpected upstream download'));
        } catch (ArtworkBusy $e) { $rejected=true; }
        checkCache($rejected,'Busy image download must be rejected');
        checkCache(artworkCacheStatus($db)['failures']===$before['failures'],'Busy request counted as failure');
        [$handle]=openArtworkImage($db,$root,hash('sha256',$thumb),$photoDownload);
        fclose($handle);
        checkCache($photoCalls===1,'Cache hits should not consume provider slots');
    } finally {
        foreach ($slots as $slot) fclose($slot);
    }
    [$handle]=openArtworkImage($db,$root,$missingId,fn()=>$png);
    fclose($handle);
    $shardLock=lockArtworkShard(artworkShard($root,$missingId));
    try {
        $rejected=false;
        try {openArtworkImage($db,$root,$missingId,fn()=>$png);}
        catch (ArtworkBusy $e) {$rejected=true;}
        checkCache($rejected,'Busy shard must fail fast');
    } finally {fclose($shardLock);}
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
