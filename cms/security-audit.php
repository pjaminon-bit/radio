<?php
declare(strict_types=1);

// Separate, private, rebuildable audit store. No arbitrary event text, IP,
// user agent, request body, password, OTP, URL, token or catalog data.
function radioAuditLabels(): array {
    return [
        'login_ok'=>'Succesvolle aanmelding',
        'login_failed'=>'Aanmelding geweigerd',
        'login_limited'=>'Inloglimiet bereikt',
        'mfa_failed'=>'Authenticatiecode geweigerd',
        'mfa_enabled'=>'MFA geactiveerd of vernieuwd',
        'mfa_disabled'=>'MFA via terminal uitgeschakeld',
        'password_changed'=>'Beheerwachtwoord gewijzigd',
        'logout'=>'Uitgelogd',
        'sessions_revoked'=>'Alle CMS-sessies ingetrokken',
        'csrf_rejected'=>'Origin- of CSRF-controle geweigerd',
        'security_saved'=>'API-beveiligingsinstellingen gewijzigd',
        'cache_saved'=>'Cachebeleid gewijzigd',
        'audit_saved'=>'Bewaartermijn logboek gewijzigd',
        'catalog_published'=>'Zendercatalogus gepubliceerd',
        'catalog_restored'=>'Catalogusversie hersteld',
        'metadata_rejected'=>'Metadataverzoeken begrensd',
        'artwork_rejected'=>'Artworkverzoeken begrensd',
        'image_rejected'=>'Afbeeldingsverzoeken begrensd',
        'upstream_blocked'=>'Externe verbinding geweigerd of DNS niet gevalideerd',
        'storage_rejected'=>'Opslagbeveiliging geactiveerd',
        'csp_reports'=>'CSP-melding ontvangen'
    ];
}
function radioAuditOpen(?string $path=null): PDO {
    $path ??= '/var/lib/radio/security-audit.sqlite';
    $old=umask(0077);
    try {
        $db=new PDO('sqlite:'.$path,null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
        $db->exec('PRAGMA busy_timeout=100');
        $db->exec('CREATE TABLE IF NOT EXISTS audit_events (minute INTEGER NOT NULL, event TEXT NOT NULL, hits INTEGER NOT NULL, PRIMARY KEY(minute,event)) WITHOUT ROWID;
            CREATE TABLE IF NOT EXISTS audit_policy (id INTEGER PRIMARY KEY CHECK(id=1), days INTEGER NOT NULL CHECK(days BETWEEN 7 AND 90), revision INTEGER NOT NULL);
            INSERT OR IGNORE INTO audit_policy VALUES(1,30,0)');
        return $db;
    } finally { umask($old); }
}
function radioAuditPolicy(PDO $db): array {
    $row=$db->query('SELECT days,revision FROM audit_policy WHERE id=1')->fetch(PDO::FETCH_ASSOC);
    return ['days'=>(int)$row['days'],'revision'=>(int)$row['revision']];
}
function radioAuditPrune(PDO $db,?int $now=null): void {
    $now ??= time();
    $cut=intdiv($now-radioAuditPolicy($db)['days']*86400,60);
    $stmt=$db->prepare('DELETE FROM audit_events WHERE minute<?');
    $stmt->execute([$cut]);
    // Fixed maximum regardless of traffic or retention. SQLite can reuse pages.
    $db->exec('DELETE FROM audit_events WHERE (minute,event) IN
        (SELECT minute,event FROM audit_events ORDER BY minute DESC,event DESC LIMIT -1 OFFSET 10000)');
}
function radioAuditWrite(PDO $db,string $event,?int $now=null,bool $sampled=false): void {
    if (!isset(radioAuditLabels()[$event])) throw new InvalidArgumentException('Unknown audit event');
    $now ??= time();
    $db->exec('BEGIN IMMEDIATE');
    try {
        $stmt=$db->prepare('INSERT INTO audit_events VALUES(?,?,1) ON CONFLICT(minute,event) DO UPDATE SET hits=CASE WHEN CAST(? AS INTEGER)=1 THEN hits ELSE MIN(hits+1,2147483647) END');
        $stmt->execute([intdiv($now,60),$event,$sampled?1:0]);
        radioAuditPrune($db,$now);
        $db->exec('COMMIT');
    } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
}
// Logging must never prevent listening, login, or configuration persistence.
// Public/hostile events are sampled once per event type per minute BEFORE
// opening SQLite. Existing counters continue to count individual rejections.
function radioAuditEvent(string $event,bool $sampled=false): void {
    if (!isset(radioAuditLabels()[$event]) || !is_dir('/var/lib/radio')) return;
    try {
        if ($sampled) {
            $dir=sys_get_temp_dir().'/radio-audit-sampling';
            if (!is_dir($dir) && !@mkdir($dir,0700,true) && !is_dir($dir)) return;
            $lock=@fopen($dir.'/'.$event.'.lock','c+');
            if (!$lock) return;
            try {
                if (!flock($lock,LOCK_EX|LOCK_NB)) return;
                $minute=(string)intdiv(time(),60);
                if (stream_get_contents($lock,32)===$minute) return;
                // Record the attempt before SQLite access, including on failure.
                rewind($lock);
                if (!ftruncate($lock,0) || fwrite($lock,$minute)!==strlen($minute) || !fflush($lock)) return;
                radioAuditWrite(radioAuditOpen(),$event,null,true);
            } finally { fclose($lock); }
        } else radioAuditWrite(radioAuditOpen(),$event);
    } catch (Throwable $e) { error_log('Radio audit: opslag niet beschikbaar'); }
}
function radioAuditSave(PDO $db,mixed $days,mixed $revision): bool {
    if (!is_int($days) || $days<7 || $days>90 || !is_int($revision) || $revision<0 || $revision>=PHP_INT_MAX)
        throw new InvalidArgumentException('Kies 7–90 dagen in hele getallen.');
    $db->exec('BEGIN IMMEDIATE');
    try {
        $stmt=$db->prepare('UPDATE audit_policy SET days=?,revision=revision+1 WHERE id=1 AND revision=?');
        $stmt->execute([$days,$revision]);
        if ($stmt->rowCount()!==1) { $db->exec('ROLLBACK'); return false; }
        radioAuditPrune($db);
        $db->exec('COMMIT');
        return true;
    } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
}
function radioAuditStatus(PDO $db): array {
    radioAuditPrune($db);
    $rows=$db->query('SELECT minute,event,hits FROM audit_events ORDER BY minute DESC,event DESC LIMIT 100')->fetchAll(PDO::FETCH_ASSOC);
    $labels=radioAuditLabels();
    $result=[];
    foreach ($rows as $row) {
        if (!isset($labels[$row['event']])) continue;
        $result[]=['time'=>(int)$row['minute']*60,'event'=>$row['event'],'label'=>$labels[$row['event']],
            'hits'=>(int)$row['hits'],'sampled'=>in_array($row['event'],['login_limited','csrf_rejected','metadata_rejected','artwork_rejected','image_rejected','upstream_blocked','storage_rejected','csp_reports'],true)];
    }
    return radioAuditPolicy($db)+['rows'=>$result,'total'=>(int)$db->query('SELECT COUNT(*) FROM audit_events')->fetchColumn()];
}
function radioRuntimeStatus(): array {
    $proc=@file_get_contents('/proc/self/status',false,null,0,16384);
    $nnp=is_string($proc)&&preg_match('/^NoNewPrivs:\s*([01])$/m',$proc,$m) ? $m[1]==='1' : null;
    return ['worker_nonroot'=>function_exists('posix_geteuid')?posix_geteuid()!==0:null,
        'code_readonly'=>!is_writable('/var/www/html')&&!is_writable('/opt/radio')&&!is_writable('/var/www/html/beheer/api.php'),
        'php_version_hidden'=>!filter_var(ini_get('expose_php'),FILTER_VALIDATE_BOOLEAN),
        'display_errors_off'=>!filter_var(ini_get('display_errors'),FILTER_VALIDATE_BOOLEAN),
        'no_new_privileges'=>$nnp];
}
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) {
    try { radioAuditPrune(radioAuditOpen()); exit(0); }
    catch (Throwable $e) { fwrite(STDERR,"Security log cleanup failed\n"); exit(1); }
}
