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
    $db->exec('CREATE TABLE admin_mfa (id INTEGER PRIMARY KEY, secret TEXT, generation TEXT, last_step INTEGER);
               CREATE TABLE security_policy (id INTEGER PRIMARY KEY, revision INTEGER, metadata INTEGER, artwork INTEGER, image INTEGER)');
    $db->exec("INSERT INTO admin_mfa VALUES(1,'isolated-fixture','fixture-generation',123)");
    $db->exec('INSERT INTO security_policy VALUES(1,2,120,40,80)');
    $hash=password_hash('isolated-fixture-password',PASSWORD_ARGON2ID);
    backupWrite($source.'/admin.hash',$hash);
    $art=artworkStore($source.'/artwork');
    testBackup(saveArtworkSettings($art,45,512,0),'Cache policy fixture');
    mkdir($source.'/artwork/files',0700);
    backupWrite($source.'/artwork/files/excluded.png','fixture');
    $first=backupCreate($source,$dest,14,6,true);
    testBackup(is_string($first),'First backup not created');
    testBackup(!is_dir($first.'/artwork'),'Rebuildable cache included');
    $verified=backupVerify($first);
    testBackup($verified['snapshot']===['revision'=>7,'historyCount'=>1],'Snapshot summary incorrect');
    $before=backupHash($first.'/catalog.sqlite');
    backupVerify($first);
    testBackup(backupHash($first.'/catalog.sqlite')===$before,'Verification modified the database');
    backupWrite($first.'/catalog.sqlite-wal','unverified fixture');
    $rejected=false;
    try {backupVerify($first);} catch (RuntimeException $e) {$rejected=true;}
    testBackup($rejected,'Unverified SQLite sidecar accepted');
    unlink($first.'/catalog.sqlite-wal');
    $status=backupStatus(backupList($dest),6);
    testBackup($status['state']==='ready' && $status['snapshot']['revision']===7,'Backup status incorrect');
    testBackup(backupStatus(backupList($dest),6,$verified['created']+7*3600+1)['state']==='overdue','Overdue backup reported ready');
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
    testBackup($restored->query('SELECT generation FROM admin_mfa WHERE id=1')->fetchColumn()==='fixture-generation','MFA state missing');
    testBackup((int)$restored->query('SELECT metadata FROM security_policy WHERE id=1')->fetchColumn()===120,'Security policy missing');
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
    // Newer invalid candidate is not silently hidden behind a recent valid snapshot.
    $bad=$dest.'/radio-'.gmdate('Ymd\THis\Z').'-abcdefabcdef';
    mkdir($bad,0700);
    $newestFirst=[$bad=>time(),$second=>time()-1];
    testBackup(backupStatus($newestFirst,6)['state']==='degraded','Corrupt newer backup not signalled');
    testBackup(array_key_exists($bad,backupList($dest)),'Missing manifest excluded from candidate list');
    rmdir($bad);
    backupWrite($second.'/policy.json','null');
    $rejected=false;
    try {backupRestore($second,$root.'/bad-target');} catch (RuntimeException $e) {$rejected=true;}
    testBackup($rejected && count(scandir($root.'/bad-target'))===2,'Corrupt backup restored');
    testBackup(backupLatest(backupList($dest))===null,'Corrupt backup considered successful');
    testBackup(backupStatus(backupList($dest),6)['state']==='missing','Corrupt-only set reported recoverable');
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
