<?php
require '/opt/radio/public-guard.php';
function guardCheck($value,$message) {
    if (!$value) throw new RuntimeException($message);
}
$dir=sys_get_temp_dir().'/radio-guard-test-'.bin2hex(random_bytes(8));
try {
    foreach (['metadata'=>4,'artwork'=>3,'image'=>4] as $kind=>$limit) {
        $locks=[];
        for ($i=0;$i<$limit;$i++) {
            $lock=radioProviderSlot($kind,$dir);
            guardCheck(is_resource($lock),'Slot missing: '.$kind);
            $locks[]=$lock;
        }
        guardCheck(radioProviderSlot($kind,$dir)===null,'Slot limit exceeded');
        $other=radioProviderSlot($kind==='metadata'?'artwork':'metadata',$dir);
        guardCheck(is_resource($other),'Groups must be independent');
        fclose($other);
        fclose(array_pop($locks));
        $replacement=radioProviderSlot($kind,$dir);
        guardCheck(is_resource($replacement),'Released slot not reusable');
        fclose($replacement);
        foreach ($locks as $lock) fclose($lock);
    }
    $key='original';
    $file=radioCacheBucket($dir,'track',$key);
    $lock=radioTryLock($dir,'test');
    guardCheck(is_resource($lock) && radioTryLock($dir,'test')===null,'Exclusive lock failed');
    radioWriteBucket($file,$key,['expires'=>100,'result'=>['title'=>'Song A']]);
    guardCheck(radioReadBucket($file,$key)['result']['title']==='Song A','Cache roundtrip');
    guardCheck(radioReadBucket($file,'different')===null,'Foreign key accepted');
    $collision=null;
    $buckets=[];
    // Pigeonhole guarantee, not a probabilistic collision with a chosen key.
    for ($i=0;$i<2049;$i++) {
        $candidate='test-'.$i;
        $path=radioCacheBucket($dir,'track',$candidate);
        if (isset($buckets[$path]) && $collision===null) {
            $key=$buckets[$path]; $collision=$candidate; $file=$path;
        }
        $buckets[$path]=$candidate;
    }
    guardCheck(count($buckets)<=2048 && $collision!==null,'Bucket bounds/collision');
    radioWriteBucket($file,$key,['expires'=>100,'result'=>['title'=>'Song A']]);
    radioWriteBucket($file,$collision,['expires'=>101,'result'=>['title'=>'Song B']]);
    guardCheck(radioReadBucket($file,$key)===null && radioReadBucket($file,$collision)['result']['title']==='Song B','Collision returned wrong track');
    radioWriteBucket($file,$collision,['result'=>str_repeat('x',131073)]);
    guardCheck(radioReadBucket($file,$collision)['result']['title']==='Song B','Oversized payload replaced cache');
    fclose($lock);
    guardCheck(!is_file($file.'.part'),'Temporary file not removed');
    echo "Public provider guard checks passed\n";
} finally {
    foreach (glob($dir.'/*') ?: [] as $file) unlink($file);
    if (is_dir($dir)) rmdir($dir);
}
