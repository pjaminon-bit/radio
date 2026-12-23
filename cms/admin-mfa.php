<?php
declare(strict_types=1);

// Single administrator, RFC 6238 (SHA-1, six digits, 30 seconds).
// Secret is private SQLite data, never included in an HTTP response.
function adminMfaState(PDO $db): array {
    $table=$db->query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='admin_mfa'")->fetchColumn();
    if (!$table) return ['secret'=>null,'generation'=>'','last_step'=>-1];
    $row=$db->query('SELECT secret,generation,last_step FROM admin_mfa WHERE id=1')->fetch(PDO::FETCH_ASSOC);
    if (!$row || !is_string($row['generation']) || !preg_match('/^[a-f0-9]{32}$/D',$row['generation']) ||
        ($row['secret']!==null && (!is_string($row['secret']) || !preg_match('/^[a-f0-9]{40}$/D',$row['secret']))))
        throw new RuntimeException('Invalid MFA state');
    return $row;
}
function adminMfaCredential(string $hash,array $state): string {
    return hash('sha256',$hash.($state['generation']===''?'':"\0".$state['generation']));
}
// A separate persistent generation invalidates all CMS sessions without changing MFA.
function adminSessionGeneration(PDO $db): string {
    if (!$db->query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='admin_session_generation'")->fetchColumn()) return '';
    $value=$db->query('SELECT generation FROM admin_session_generation WHERE id=1')->fetchColumn();
    if (!is_string($value) || !preg_match('/^[a-f0-9]{64}$/D',$value)) throw new RuntimeException('Invalid session generation');
    return $value;
}
function adminSessionCredential(PDO $db,string $hash,array $mfa): string {
    $base=adminMfaCredential($hash,$mfa);
    $generation=adminSessionGeneration($db);
    return $generation===''?$base:hash('sha256',$base."\0".$generation);
}
function adminSessionRevoke(PDO $db): void {
    $db->exec('BEGIN IMMEDIATE');
    try {
        $db->exec('CREATE TABLE IF NOT EXISTS admin_session_generation (id INTEGER PRIMARY KEY CHECK(id=1), generation TEXT NOT NULL)');
        $db->prepare('INSERT INTO admin_session_generation VALUES(1,?) ON CONFLICT(id) DO UPDATE SET generation=excluded.generation')->execute([bin2hex(random_bytes(32))]);
        $db->exec('COMMIT');
    } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
}
function adminMfaCode(string $secret,int $step): string {
    $bytes=hex2bin($secret);
    $digest=hash_hmac('sha1',pack('N2',intdiv($step,4294967296),$step%4294967296),$bytes,true);
    $offset=ord($digest[19])&15;
    $number=unpack('N',substr($digest,$offset,4))[1]&0x7fffffff;
    return str_pad((string)($number%1000000),6,'0',STR_PAD_LEFT);
}
function adminMfaMatchingStep(string $secret,mixed $code,int $now): ?int {
    if (!is_string($code) || !preg_match('/^[0-9]{6}$/D',$code)) return null;
    $current=intdiv($now,30);
    foreach ([$current,$current-1,$current+1] as $step)
        if ($step>=0 && hash_equals(adminMfaCode($secret,$step),$code)) return $step;
    return null;
}
function adminMfaConsume(PDO $db,array $state,mixed $code,int $now): bool {
    if ($state['secret']===null) return false;
    $step=adminMfaMatchingStep($state['secret'],$code,$now);
    if ($step===null) return false;
    // Atomic across concurrent sessions/workers; one successful use per time step.
    $update=$db->prepare('UPDATE admin_mfa SET last_step=? WHERE id=1 AND generation=? AND secret=? AND last_step<?');
    $update->execute([$step,$state['generation'],$state['secret'],$step]);
    return $update->rowCount()===1;
}
function adminMfaBase32(string $secret): string {
    $alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $bits='';
    foreach (str_split(hex2bin($secret)) as $byte) $bits.=str_pad(decbin(ord($byte)),8,'0',STR_PAD_LEFT);
    $encoded='';
    foreach (str_split($bits,5) as $group) $encoded.=$alphabet[bindec(str_pad($group,5,'0'))];
    return $encoded;
}
// Only invoked by trusted CLI / isolated tests. Compare generation to prevent
// simultaneous enrollment/reset overwriting each other. No web mutation.
function adminMfaConfigure(PDO $db,array $previous,?string $secret,int $step): bool {
    if (($secret!==null && !preg_match('/^[a-f0-9]{40}$/D',$secret)) || $step< -1)
        throw new InvalidArgumentException('Invalid MFA configuration');
    $db->exec('BEGIN IMMEDIATE');
    try {
        $current=adminMfaState($db);
        if (!hash_equals($current['generation'],$previous['generation'])) {
            $db->exec('ROLLBACK'); return false;
        }
        $db->exec('CREATE TABLE IF NOT EXISTS admin_mfa (id INTEGER PRIMARY KEY CHECK(id=1), secret TEXT, generation TEXT NOT NULL, last_step INTEGER NOT NULL)');
        $stmt=$db->prepare('INSERT INTO admin_mfa VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET secret=excluded.secret,generation=excluded.generation,last_step=excluded.last_step');
        $stmt->execute([$secret,bin2hex(random_bytes(16)),$step]);
        $db->exec('COMMIT');
        return true;
    } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
}

function adminMfaCli(array $argv): int {
    require_once __DIR__.'/storage.php';
    require_once __DIR__.'/security-audit.php';
    if (posix_geteuid()===0) {
        fwrite(STDERR,"Voer MFA-beheer uit als www-data, niet als root.\n");
        return 1;
    }
    $db=database();
    $previous=adminMfaState($db);
    $action=$argv[1]??'status';
    if ($action==='status') {
        echo $previous['secret']===null?"MFA: uit\n":"MFA: actief\n";
        return 0;
    }
    if (!in_array($action,['setup','disable'],true) || !stream_isatty(STDIN) || !stream_isatty(STDOUT)) {
        fwrite(STDERR,"Gebruik een interactieve, private containerterminal: status | setup | disable\n"); return 1;
    }
    if ($action==='disable') {
        echo "MFA uitschakelen en alle bestaande sessies intrekken? Typ UITSCHAKELEN: ";
        if (trim((string)fgets(STDIN))!=='UITSCHAKELEN') return 1;
        if (!adminMfaConfigure($db,$previous,null,-1)) return 1;
        radioAuditEvent('mfa_disabled');
        echo "MFA uitgeschakeld. Meld opnieuw aan; activeer zo snel mogelijk een nieuwe authenticator.\n"; return 0;
    }
    if (!is_readable(DATA_DIR.'/admin.hash')) { fwrite(STDERR,"Stel eerst het beheerwachtwoord in.\n"); return 1; }
    $secret=bin2hex(random_bytes(20));
    echo "Voeg in je authenticator een tijdgebaseerd account RadioDirect toe (SHA1, 6 cijfers, 30 seconden).\n";
    echo "Handmatige sleutel: ".adminMfaBase32($secret)."\n";
    echo "Voer de huidige code in om te activeren (vervangt een eventuele bestaande sleutel): ";
    $step=adminMfaMatchingStep($secret,trim((string)fgets(STDIN)),time());
    if ($step===null) { fwrite(STDERR,"Code ongeldig; bestaande instellingen ongewijzigd.\n"); return 1; }
    if (!adminMfaConfigure($db,$previous,$secret,$step)) { fwrite(STDERR,"Instellingen gewijzigd; probeer opnieuw.\n"); return 1; }
    radioAuditEvent('mfa_enabled');
    echo "MFA actief. Alle sessies zijn ingetrokken. Gebruik bij inloggen een nieuwe code; bewaar de sleutel veilig buiten de server.\n";
    return 0;
}
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) {
    try { exit(adminMfaCli($argv)); }
    catch (Throwable $e) { fwrite(STDERR,"MFA-beheer mislukt; controleer database en rechten.\n"); exit(1); }
}
