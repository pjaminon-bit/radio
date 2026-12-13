<?php
declare(strict_types=1);
// CLI only; never expose backup contents via the web root.
require_once __DIR__.'/artwork-cache.php';

function backupCheck(bool $ok,string $message): void {
    if (!$ok) throw new RuntimeException($message);
}
function backupDb(string $path): PDO {
    $db=new PDO('sqlite:'.$path,null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
    $db->exec('PRAGMA busy_timeout=10000');
    return $db;
}
function backupIntegrity(string $path): void {
    backupCheck(is_file($path) && !is_link($path),'Database missing or unsafe');
    $db=backupDb($path);
    backupCheck($db->query('PRAGMA integrity_check')->fetchColumn()==='ok','SQLite integrity check failed');
    $db->query('SELECT revision,data FROM catalog WHERE id=1')->fetch();
}
function backupPolicy(string $data): ?array {
    $path=$data.'/artwork/index.sqlite';
    if (!is_file($path)) return null;
    backupCheck(!is_link($path),'Unsafe artwork index');
    $db=backupDb($path);
    $row=$db->query('SELECT retention_days,max_mb FROM cache_control WHERE id=1')->fetch(PDO::FETCH_ASSOC);
    if (!$row) return null;
    $days=$row['retention_days']===null?null:(int)$row['retention_days'];
    $mb=(int)$row['max_mb'];
    backupCheck(($days===null || ($days>=1 && $days<=3650)) && $mb>=0 && $mb<=1000000,'Invalid cache policy');
    return ['retention_days'=>$days,'max_mb'=>$mb];
}
function backupWrite(string $path,string $value): void {
    backupCheck(file_put_contents($path,$value,LOCK_EX)===strlen($value),'Backup write failed');
    backupCheck(chmod($path,0600),'Backup permissions failed');
}
function backupHash(string $path): string {
    $hash=hash_file('sha256',$path);
    backupCheck(is_string($hash),'Checksum failed');
    return $hash;
}
function backupVerify(string $dir): array {
    backupCheck(is_dir($dir) && !is_link($dir),'Unsafe backup directory');
    $files=['catalog.sqlite','admin.hash','policy.json'];
    $manifestPath=$dir.'/manifest.json';
    backupCheck(is_file($manifestPath) && !is_link($manifestPath),'Missing manifest');
    $manifest=json_decode((string)file_get_contents($manifestPath),true,16,JSON_THROW_ON_ERROR);
    backupCheck(is_array($manifest) && ($manifest['format']??null)===1 && is_int($manifest['created']??null) &&
        is_array($manifest['sha256']??null) && array_keys($manifest['sha256'])===$files,'Invalid manifest');
    foreach ($files as $file) {
        $path=$dir.'/'.$file;
        backupCheck(is_file($path) && !is_link($path) && is_string($manifest['sha256'][$file]) &&
            hash_equals($manifest['sha256'][$file],backupHash($path)),'Backup checksum mismatch');
    }
    backupIntegrity($dir.'/catalog.sqlite');
    $hash=trim((string)file_get_contents($dir.'/admin.hash'));
    backupCheck(password_get_info($hash)['algoName']==='argon2id','Invalid administrator hash');
    $policy=json_decode((string)file_get_contents($dir.'/policy.json'),true,8,JSON_THROW_ON_ERROR);
    backupCheck($policy===null || (is_array($policy) && array_keys($policy)===['retention_days','max_mb'] &&
        ($policy['retention_days']===null || (is_int($policy['retention_days']) && $policy['retention_days']>=1 && $policy['retention_days']<=3650)) &&
        is_int($policy['max_mb']) && $policy['max_mb']>=0 && $policy['max_mb']<=1000000),'Invalid backup policy');
    return $manifest;
}
// Do not recursively remove arbitrary directories or follow symbolic links.
function backupRemove(string $dir): void {
    if (!is_dir($dir) || is_link($dir)) return;
    $allowed=['catalog.sqlite','catalog.sqlite-journal','catalog.sqlite-wal','catalog.sqlite-shm','admin.hash','policy.json','manifest.json'];
    $entries=array_values(array_diff(scandir($dir),['.','..']));
    if (array_diff($entries,$allowed)) return;
    foreach ($entries as $file) {
        if (is_dir($dir.'/'.$file) && !is_link($dir.'/'.$file)) return;
    }
    foreach ($entries as $file) unlink($dir.'/'.$file);
    rmdir($dir);
}
function backupList(string $dest): array {
    $list=[];
    foreach (glob($dest.'/radio-*',GLOB_ONLYDIR)?:[] as $dir) {
        if (is_link($dir) || !preg_match('/^radio-[0-9]{8}T[0-9]{6}Z-[a-f0-9]{12}$/D',basename($dir))) continue;
        // Cheap listing; only verify candidates as needed. Never trust a timestamp
        // alone as evidence that a recoverable backup exists.
        $path=$dir.'/manifest.json';
        if (!is_file($path) || is_link($path)) continue;
        $manifest=json_decode((string)@file_get_contents($path,false,null,0,8192),true);
        if (is_int($manifest['created']??null) && $manifest['created']<=time()) $list[$dir]=$manifest['created'];
    }
    arsort($list,SORT_NUMERIC);
    return $list;
}
function backupLatest(array $list): ?int {
    foreach ($list as $dir=>$created) {
        try {
            backupVerify($dir);
            return $created;
        } catch (Throwable $e) {
            fwrite(STDERR,"Invalid backup: ".basename($dir)."\n");
        }
    }
    return null;
}
function backupCreate(string $data,string $dest,int $keepDays,int $intervalHours,bool $force=false): ?string {
    umask(0077);
    backupCheck($keepDays>=1 && $keepDays<=365 && $intervalHours>=1 && $intervalHours<=168,'Invalid backup policy');
    backupCheck(is_dir($data) && is_dir($dest) && !is_link($dest) && is_writable($dest),'Backup destination unavailable');
    $dataReal=realpath($data); $destReal=realpath($dest);
    backupCheck($dataReal!==false && $destReal!==false && $dataReal!==$destReal &&
        !str_starts_with($destReal,$dataReal.'/') && !str_starts_with($dataReal,$destReal.'/'),'Backup must be outside data directory');
    $dataStat=stat($data); $destStat=stat($dest);
    backupCheck($dataStat!==false && $destStat!==false &&
        ($dataStat['dev']!==$destStat['dev'] || $dataStat['ino']!==$destStat['ino']),
        'Backup destination aliases the data directory');
    backupCheck((fileperms($dest)&0077)===0,'Backup destination must be private (0700)');
    $lock=fopen($dest.'/.backup.lock','c');
    backupCheck(is_resource($lock),'Backup lock unavailable');
    if (!flock($lock,LOCK_EX|LOCK_NB)) {fclose($lock); throw new RuntimeException('Backup already running');}
    $temp=null;
    try {
        $list=backupList($dest);
        $latest=backupLatest($list);
        if (!$force && $latest!==null && $latest>time()-$intervalHours*3600) return null;
        // A killed process may leave one staging directory. Remove only
        // our recognized old partials, while holding the exclusive lock.
        foreach (glob($dest.'/.partial-*',GLOB_ONLYDIR)?:[] as $partial) {
            if (preg_match('/^\.partial-[0-9]{8}T[0-9]{6}Z-[a-f0-9]{12}$/D',basename($partial)) &&
                !is_link($partial) && filemtime($partial)<time()-86400) backupRemove($partial);
        }
        $catalog=$data.'/catalog.sqlite'; $admin=$data.'/admin.hash';
        backupCheck(is_file($catalog) && !is_link($catalog) && is_file($admin) && !is_link($admin),'Catalog or administrator hash not initialized');
        $hashBefore=(string)file_get_contents($admin);
        backupCheck(password_get_info(trim($hashBefore))['algoName']==='argon2id','Invalid administrator hash');
        $name='radio-'.gmdate('Ymd\THis\Z').'-'.bin2hex(random_bytes(6));
        $temp=$dest.'/.partial-'.substr($name,6);
        backupCheck(mkdir($temp,0700),'Cannot create staging directory');
        $db=backupDb($catalog);
        // VACUUM INTO creates a consistent SQLite snapshot, including committed WAL data.
        $db->exec('VACUUM INTO '.$db->quote($temp.'/catalog.sqlite'));
        unset($db);
        backupCheck(chmod($temp.'/catalog.sqlite',0600),'Snapshot permissions failed');
        backupIntegrity($temp.'/catalog.sqlite');
        $policy=backupPolicy($data);
        backupCheck(hash_equals($hashBefore,(string)file_get_contents($admin)),'Administrator password changed during backup; retry');
        backupWrite($temp.'/admin.hash',$hashBefore);
        backupWrite($temp.'/policy.json',json_encode($policy,JSON_THROW_ON_ERROR));
        $checksums=[];
        foreach (['catalog.sqlite','admin.hash','policy.json'] as $file) $checksums[$file]=backupHash($temp.'/'.$file);
        backupWrite($temp.'/manifest.json',json_encode(['format'=>1,'created'=>time(),'sha256'=>$checksums],JSON_THROW_ON_ERROR));
        backupVerify($temp);
        $final=$dest.'/'.$name;
        backupCheck(rename($temp,$final),'Cannot publish backup');
        $temp=null;
        // Keep the new verified bundle even if older bundles exceed retention.
        foreach ($list as $dir=>$created) {
            if ($created>=time()-$keepDays*86400) continue;
            try {backupVerify($dir);}
            catch (Throwable $e) {continue;} // leave corrupt bundles for investigation
            backupRemove($dir);
        }
        return $final;
    } finally {
        if ($temp!==null) backupRemove($temp);
        fclose($lock);
    }
}
function backupRestore(string $bundle,string $target): void {
    umask(0077);
    backupVerify($bundle);
    backupCheck(is_dir($target) && !is_link($target) && is_writable($target) &&
        array_values(array_diff(scandir($target),['.','..']))===[],'Restore requires an empty, private, offline target directory');
    backupCheck((fileperms($target)&0077)===0,'Restore target must be private (0700)');
    // Never overwrite an existing data volume. A failed restore must be discarded.
    foreach (['catalog.sqlite','admin.hash'] as $file) {
        backupCheck(copy($bundle.'/'.$file,$target.'/'.$file) && chmod($target.'/'.$file,0600),'Restore copy failed');
        backupCheck(hash_equals(backupHash($bundle.'/'.$file),backupHash($target.'/'.$file)),'Restore checksum mismatch');
    }
    backupIntegrity($target.'/catalog.sqlite');
    $policy=json_decode((string)file_get_contents($bundle.'/policy.json'),true,8,JSON_THROW_ON_ERROR);
    if ($policy!==null) {
        $db=artworkStore($target.'/artwork');
        $db->prepare('UPDATE cache_control SET retention_days=?,max_mb=? WHERE id=1')
            ->execute([$policy['retention_days'],$policy['max_mb']]);
    }
}
function backupMounted(string $path): bool {
    // Exact mountpoint, not merely a directory on the container layer.
    foreach (file('/proc/self/mountinfo',FILE_IGNORE_NEW_LINES)?:[] as $line) {
        $parts=explode(' ',$line);
        if (($parts[4]??null)===$path) return true;
    }
    return false;
}
function backupEnvInt(string $name,int $default,int $max): int {
    $raw=getenv($name);
    if ($raw===false || $raw==='') return $default;
    $value=filter_var($raw,FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>$max]]);
    backupCheck($value!==false,'Invalid '.$name);
    return $value;
}
function backupCli(array $argv): int {
    $dest='/var/backups/radio';
    $data='/var/lib/radio';
    try {
        $mode=$argv[1]??'due';
        if ($mode==='verify' && count($argv)===3) {
            backupVerify($argv[2]); echo "Backup verified\n"; return 0;
        }
        if ($mode==='restore' && count($argv)===4) {
            // The live directory is never a CLI restore target, even if empty.
            $target=realpath($argv[3]); $live=realpath($data);
            backupCheck($target!==false && ($live===false || ($target!==$live && !str_starts_with($target,$live.'/'))),
                'Use a separate offline restore directory');
            if ($live!==false) {
                $liveStat=stat($live); $targetStat=stat($target);
                backupCheck($liveStat!==false && $targetStat!==false &&
                    ($liveStat['dev']!==$targetStat['dev'] || $liveStat['ino']!==$targetStat['ino']),
                    'Restore target aliases live data');
            }
            backupRestore($argv[2],$argv[3]); echo "Restore staged and verified\n"; return 0;
        }
        backupCheck(in_array($mode,['due','now','status'],true) && count($argv)<=2,'Use due, now, status, verify <bundle> or restore <bundle> <empty-dir>');
        backupCheck(backupMounted($dest),'Mount a separate private backup volume at '.$dest);
        backupCheck(is_dir($dest) && !is_link($dest) && (fileperms($dest)&0077)===0,'Backup volume must be private (0700)');
        $hours=backupEnvInt('RADIO_BACKUP_INTERVAL_HOURS',6,168);
        $days=backupEnvInt('RADIO_BACKUP_RETENTION_DAYS',14,365);
        if ($mode==='status') {
            $list=backupList($dest);
            $created=backupLatest($list);
            backupCheck($created!==null,'No verified backup');
            echo 'Latest verified backup: '.gmdate(DATE_ATOM,$created).'; candidates: '.count($list)."\n";
            backupCheck($created>=time()-($hours+1)*3600,'Backup overdue');
            return 0;
        }
        $result=backupCreate($data,$dest,$days,$hours,$mode==='now');
        if ($result!==null) echo 'Verified backup: '.basename($result)."\n";
        return 0;
    } catch (Throwable $e) {
        fwrite(STDERR,'Radio backup failed: '.$e->getMessage()."\n");
        return 1;
    }
}
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) exit(backupCli($argv));
