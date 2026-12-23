<?php
declare(strict_types=1);

// Optional LAN-only notification channel. Never accept a destination from
// HTTP requests or log the capability URL.
function radioSecurityAlertUrl(): ?string {
    $url=getenv('RADIO_HA_SECURITY_WEBHOOK');
    if (!is_string($url) || !preg_match('~^http://([0-9.]+):8123/api/webhook/[a-f0-9]{64}$~D',$url,$m)
        || !filter_var($m[1],FILTER_VALIDATE_IP,FILTER_FLAG_IPV4)) return null;
    $parts=array_map('intval',explode('.',$m[1]));
    if (!($parts[0]===10 || ($parts[0]===192 && $parts[1]===168)
        || ($parts[0]===172 && $parts[1]>=16 && $parts[1]<=31))) return null;
    return $url;
}
function radioSecurityAlert(string $event): bool {
    if (!in_array($event,['failed_logins','login_limited','sessions_revoked','test'],true)) return false;
    $url=radioSecurityAlertUrl();
    if ($url===null) return false;
    try {
        // At most one attempt per event/ten minutes across workers and restarts.
        // Consume the slot before I/O, even if HA is temporarily unavailable.
        $old=umask(0077);
        try { $file=@fopen('/var/lib/radio/security-alert-'.$event.'.lock','c+'); }
        finally { umask($old); }
        if (!$file) return false;
        try {
            if (!flock($file,LOCK_EX|LOCK_NB)) return false;
            $now=time();
            $last=(int)stream_get_contents($file,32);
            if ($last>0 && $now-$last<600) return false;
            rewind($file);
            if (!ftruncate($file,0) || fwrite($file,(string)$now)!==strlen((string)$now) || !fflush($file)) return false;
        } finally { fclose($file); }
        $curl=curl_init($url);
        if ($curl===false) return false;
        try {
            curl_setopt_array($curl,[CURLOPT_PROTOCOLS=>CURLPROTO_HTTP,CURLOPT_FOLLOWLOCATION=>false,
                CURLOPT_PROXY=>'',CURLOPT_CONNECTTIMEOUT_MS=>350,CURLOPT_TIMEOUT_MS=>900,
                CURLOPT_POST=>true,CURLOPT_HTTPHEADER=>['Content-Type: application/json'],
                CURLOPT_POSTFIELDS=>json_encode(['event'=>$event],JSON_THROW_ON_ERROR),
                CURLOPT_WRITEFUNCTION=>static fn($ch,string $chunk): int=>strlen($chunk)]);
            $ok=curl_exec($curl);
            $status=curl_getinfo($curl,CURLINFO_RESPONSE_CODE);
            return $ok===true && $status>=200 && $status<300;
        } finally { curl_close($curl); }
    } catch (Throwable $e) { return false; }
}
function radioSecurityFailedLogin(PDO $db): void {
    try {
        if ((int)$db->query("SELECT hits FROM attempts WHERE bucket='admin'")->fetchColumn()>=5)
            radioSecurityAlert('failed_logins');
    } catch (Throwable $e) { /* notification must never prevent authentication checks */ }
}
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) {
    $ok=radioSecurityAlert('test');
    echo $ok?"Testmelding geaccepteerd door Home Assistant. Controleer je telefoon.\n":"Testmelding niet verzonden (configuratie, netwerk of cooldown).\n";
    exit($ok?0:1);
}
