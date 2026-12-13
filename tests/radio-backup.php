<?php
require '/opt/radio/backup.php';
function testBackup($ok,$message) {
    if (!$ok) throw new RuntimeException($message);
}
$root=sys_get_temp_dir().'/radio-backup-test-'.bin2hex(random_bytes(8));
mkdir($root,0700);
try {
    foreach (['source','backups','restored','bad-target'] as $dir) mkdir($root.'/'.$dir,0700);
    $source=$root.'/source'; $dest=$root.'/backups';
    $db=backupDb($source.'/catalog.sqlite');
    $db->exec('PRAGMA journal_mode=WAL');
    $db->exec('CREATE TABLE catalog (id INTEGER PRIMARY KEY,revision INTEGER,data TEXT);
               CREATE TABLE catalog_history (revision INTEGER PRIMARY KEY,data TEXT);
               CREATE TABLE attempts (bucket TEXT PRIMARY KEY,started INTEGER,hits INTEGER)');
    $db->prepare('INSERT INTO catalog VALUES(1,?,?)')->execute([7,'{"stations":[],"settings":{"branding":{"name":"Fixture"}}}']);
    $db->exec("INSERT INTO catalog_history VALUES(6,'old revision')");
    $hash=password_hash('isolated-fixture-password',PASSWORD_ARGON2ID);
    backupWrite($source.'/admin.hash',$hash);
    $art=artworkStore($source.'/artwork');
    testBackup(saveArtworkSettings($art,45,512,0),'Cache policy fixture');
    mkdir($source.'/artwork/files',0700);
    backupWrite($source.'/artwork/files/excluded.png','fixture');
    $first=backupCreate($source,$dest,14,6,true);
    testBackup(is_string($first),'First backup not created');
    testBackup(!is_dir($first.'/artwork'),'Rebuildable cache included');
    testBackup(backupCreate($source,$dest,14,6)===null,'Schedule ignored');
    $snapshot=backupDb($first.'/catalog.sqlite');
    testBackup((int)$snapshot->query('SELECT revision FROM catalog')->fetchColumn()===7,'Committed WAL data missing');
    testBackup($snapshot->query('SELECT data FROM catalog_history')->fetchColumn()==='old revision','History missing');
    unset($snapshot);
    $db->exec('UPDATE catalog SET revision=8');
    backupRestore($first,$root.'/restored');
    $restored=backupDb($root.'/restored/catalog.sqlite');
    testBackup((int)$restored->query('SELECT revision FROM catalog')->fetchColumn()===7,'Restore did not use snapshot');
    testBackup((int)$db->query('SELECT revision FROM catalog')->fetchColumn()===8,'Source changed by backup or restore');
    testBackup(password_verify('isolated-fixture-password',file_get_contents($root.'/restored/admin.hash')),'Hash not restored');
    $policy=backupPolicy($root.'/restored');
    testBackup($policy===['retention_days'=>45,'max_mb'=>512],'Cache policy not restored');
    $rejected=false;
    try {backupRestore($first,$root.'/restored');} catch (RuntimeException $e) {$rejected=true;}
    testBackup($rejected,'Overwrite of existing restore target allowed');
    $manifest=json_decode(file_get_contents($first.'/manifest.json'),true);
    $manifest['created']=time()-15*86400;
    backupWrite($first.'/manifest.json',json_encode($manifest));
    $second=backupCreate($source,$dest,14,6,true);
    testBackup(is_string($second) && !is_dir($first),'Retention did not remove expired bundle');
    backupVerify($second);
    backupWrite($second.'/policy.json','null');
    $rejected=false;
    try {backupRestore($second,$root.'/bad-target');} catch (RuntimeException $e) {$rejected=true;}
    testBackup($rejected && count(scandir($root.'/bad-target'))===2,'Corrupt backup restored');
    testBackup(backupLatest(backupList($dest))===null,'Corrupt backup considered successful');
    testBackup(!backupMounted($dest),'Unmounted directory accepted as mount');
    unset($db,$art,$restored);
    echo "Backup and restore checks passed\n";
} finally {
    $items=new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root,FilesystemIterator::SKIP_DOTS),RecursiveIteratorIterator::CHILD_FIRST);
    foreach ($items as $item) {
        if ($item->isDir()) rmdir($item->getPathname());
        else unlink($item->getPathname());
    }
    rmdir($root);
}
