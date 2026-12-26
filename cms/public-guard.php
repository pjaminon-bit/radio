<?php
declare(strict_types=1);
require_once __DIR__.'/security-audit.php';

// Local to one container: no client IPs, unbounded keys or external services.
function radioGuardDirectory(): string {
    return rtrim(sys_get_temp_dir(),'/').'/radio-public-guard-v1';
}
function radioTryLock(string $dir, string $name) {
    if (!is_dir($dir) && !@mkdir($dir,0700,true) && !is_dir($dir)) return null;
    $handle=@fopen($dir.'/'.$name.'.lock','c+');
    if (!$handle) return null;
    if (!flock($handle,LOCK_EX|LOCK_NB)) {
        fclose($handle);
        return null;
    }
    return $handle;
}
function radioProviderSlot(string $kind, ?string $dir=null) {
    $limits=['metadata'=>4,'artwork'=>3,'image'=>4];
    if (!isset($limits[$kind])) throw new InvalidArgumentException('Unknown provider group');
    $dir ??= radioGuardDirectory();
    for ($i=0;$i<$limits[$kind];$i++) {
        $lock=radioTryLock($dir,$kind.'-'.$i);
        if ($lock) return $lock;
    }
    radioSecurityCount($kind.'_rejected',$dir);
    return null;
}
// Fixed buckets bound both the cache files and their lock files. A collision
// is a cache miss, never another station's/track's response.
function radioCacheBucket(string $dir, string $kind, string $key): string {
    $limits=['track'=>2048,'artist'=>512];
    if (!isset($limits[$kind])) throw new InvalidArgumentException('Unknown cache group');
    return $dir.'/'.$kind.'-'.(hexdec(substr(hash('sha256',$key),0,6)) % $limits[$kind]).'.json';
}
function radioReadBucket(string $file,string $key): ?array {
    if (!is_file($file)) return null;
    $raw=@file_get_contents($file,false,null,0,131073);
    if (!is_string($raw) || strlen($raw)>131072) return null;
    $value=json_decode($raw,true);
    return is_array($value) && ($value['key'] ?? null)===$key &&
        is_int($value['expires'] ?? null) && array_key_exists('result',$value) &&
        ($value['result']===null || is_array($value['result'])) ? $value : null;
}
function radioWriteBucket(string $file,string $key,array $value): void {
    $payload=json_encode(['key'=>$key]+$value,JSON_INVALID_UTF8_SUBSTITUTE);
    if (!is_string($payload) || strlen($payload)>131072) return;
    // Caller holds the corresponding exclusive lock. A fixed temporary path
    // also bounds leftovers after an interrupted PHP request.
    $tmp=$file.'.part';
    if (@file_put_contents($tmp,$payload,LOCK_EX)===strlen($payload)) {
        @rename($tmp,$file);
    }
    if (is_file($tmp)) @unlink($tmp);
}


// Persistent, bounded policy. A separate table in the existing catalog DB
// is included in SQLite backups; the public reader never creates a database.
function radioSecurityBounds(): array {
    return ['metadata'=>['min'=>30,'max'=>180], 'artwork'=>['min'=>10,'max'=>60],
        'image'=>['min'=>20,'max'=>120]];
}
function radioSecurityPolicy(?PDO $db=null): array {
    $bounds=radioSecurityBounds();
    $defaults=['revision'=>0,'limits'=>array_column($bounds,'max')];
    $defaults['limits']=array_combine(array_keys($bounds),$defaults['limits']);
    try {
        if ($db===null) {
            if (!is_file('/var/lib/radio/catalog.sqlite')) return $defaults;
            $db=new PDO('sqlite:/var/lib/radio/catalog.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
            $db->exec('PRAGMA query_only=ON; PRAGMA busy_timeout=100');
        }
        $row=$db->query('SELECT revision,metadata,artwork,image FROM security_policy WHERE id=1')->fetch(PDO::FETCH_ASSOC);
        if (!$row) return $defaults;
        $limits=[];
        foreach ($bounds as $key=>$bound) {
            $value=(int)$row[$key];
            $limits[$key]=max($bound['min'],min($bound['max'],$value));
        }
        return ['revision'=>(int)$row['revision'],'limits'=>$limits];
    } catch (PDOException $e) { return $defaults; }
}
function radioSaveSecurityPolicy(PDO $db,mixed $limits,mixed $revision): bool {
    $bounds=radioSecurityBounds();
    if (!is_int($revision) || $revision<0 || $revision>=PHP_INT_MAX ||
        !is_array($limits) || count($limits)!==count($bounds)) throw new InvalidArgumentException('Ongeldige beveiligingsinstellingen.');
    foreach ($bounds as $key=>$bound) {
        $value=$limits[$key] ?? null;
        if (!is_int($value) || $value<$bound['min'] || $value>$bound['max'])
            throw new InvalidArgumentException('Kies voor iedere API een geheel getal binnen de getoonde grenzen.');
    }
    $db->exec('CREATE TABLE IF NOT EXISTS security_policy (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, metadata INTEGER NOT NULL, artwork INTEGER NOT NULL, image INTEGER NOT NULL)');
    $db->exec('INSERT OR IGNORE INTO security_policy VALUES(1,0,180,60,120)');
    $stmt=$db->prepare('UPDATE security_policy SET revision=revision+1,metadata=?,artwork=?,image=? WHERE id=1 AND revision=?');
    $stmt->execute([$limits['metadata'],$limits['artwork'],$limits['image'],$revision]);
    return $stmt->rowCount()===1;
}

// Best-effort aggregate counters, no IP addresses, URLs, credentials or raw reports.
// Fixed filenames and nonblocking locks avoid making telemetry a new DoS surface.
function radioSecurityCounterKeys(): array {
    return ['metadata_rejected','artwork_rejected','image_rejected','upstream_blocked','storage_rejected','csp_reports',
        'csp_script','csp_style','csp_connect','csp_media','csp_image','csp_frame','csp_other',
        'csp_inline','csp_eval','csp_google','csp_https','csp_http','csp_data_blob','csp_unknown'];
}
function radioSecurityCount(string $key,?string $dir=null): void {
    if (!in_array($key,radioSecurityCounterKeys(),true)) return;
    $lock=radioTryLock($dir ?? radioGuardDirectory(),'counter-'.$key);
    if (!$lock) return;
    try {
        rewind($lock);
        $count=min(2147483646,max(0,(int)stream_get_contents($lock,32)));
        rewind($lock);
        if (ftruncate($lock,0)) { fwrite($lock,(string)($count+1)); fflush($lock); }
    } finally { fclose($lock); }
    // Test directories are isolated; never write fixture events to the real log.
    if (($dir===null || $dir===radioGuardDirectory()) && (!str_starts_with($key,'csp_') || $key==='csp_reports')) radioAuditEvent($key,true);
}
function radioSecurityCounters(?string $dir=null): array {
    $dir ??= radioGuardDirectory();
    $counts=[];
    foreach (radioSecurityCounterKeys() as $key) {
        $raw=@file_get_contents($dir.'/counter-'.$key.'.lock',false,null,0,32);
        $counts[$key]=max(0,(int)$raw);
    }
    return $counts;
}
function radioSecurityBudgetLimits(): array {
    return radioSecurityPolicy()['limits'];
}

// Fixed per-container admission budget: no reliance on spoofable proxy headers.
// Cache hits do not consume the more restrictive upstream work budget.
function radioRequestSlot(string $kind, ?string $dir=null) {
    $limits=['metadata'=>24,'artwork'=>16,'image'=>24];
    if (!isset($limits[$kind])) throw new InvalidArgumentException('Unknown request group');
    $dir ??= radioGuardDirectory();
    for ($i=0;$i<$limits[$kind];$i++) {
        $lock=radioTryLock($dir,'request-'.$kind.'-'.$i);
        if ($lock) return $lock;
    }
    radioSecurityCount($kind.'_rejected',$dir);
    return null;
}
function radioAllowProviderRequest(string $kind, ?string $dir=null, ?int $now=null): bool {
    $limits=$kind==='csp'?['csp'=>120]:($dir===null?radioSecurityBudgetLimits():['metadata'=>180,'artwork'=>60,'image'=>120]);
    if (!isset($limits[$kind])) throw new InvalidArgumentException('Unknown provider group');
    $dir ??= radioGuardDirectory();
    $now ??= time();
    $lock=radioTryLock($dir,'budget-'.$kind);
    if (!$lock) return false;
    try {
        $window=intdiv($now,60);
        rewind($lock);
        $state=json_decode((string)stream_get_contents($lock,256),true);
        $hits=($state['window'] ?? null)===$window ? (int)($state['hits'] ?? 0) : 0;
        if ($hits >= $limits[$kind]) {
            if ($kind!=='csp') radioSecurityCount($kind.'_rejected',$dir);
            return false;
        }
        $payload=json_encode(['window'=>$window,'hits'=>$hits+1]);
        rewind($lock);
        if (!ftruncate($lock,0) || fwrite($lock,$payload)!==strlen($payload) || !fflush($lock)) return false;
        return true;
    } finally { fclose($lock); }
}

// Separate provider groups; suffix matching is label-boundary aware.
function radioUpstreamHost(string $url,string $group): ?string {
    $parts=parse_url($url);
    if (!is_array($parts) || ($parts['scheme'] ?? '')!=='https' ||
        isset($parts['user']) || isset($parts['pass']) || (isset($parts['port']) && $parts['port']!==443) ||
        preg_match('/[\x00-\x20\x7f\\\\]/',$url)) return null;
    $host=strtolower($parts['host'] ?? '');
    $groups=[
        'metadata'=>['nuopstubru.appspot.com','www.nuopstubru.appspot.com','nuopderadio.be','www.nuopderadio.be','radio.menu','www.radio.menu','www.vrt.be','api.joe.be','api.qmusic.be','api.willy.radio'],
        'stream'=>['streamtheworld.com','stream.qmusic.nl','audio-streaming.joe.be','revma.com','stream.noordzee105.be','live.radiostudio.be','vrtcdn.be','qmusic.be','qmusic.nl','joe.be','radiostudio.be','noordzee105.be','stream.joe.nl','audio-streaming.joe.nl','icecast-qmusicnl-cdp.triple-it.nl','stream.tukkerfm.nl','stream.sublime.nl','stream.radioveronica.nl','stream.player.arrow.nl'],
        'program'=>['www.538.nl','www.skyradio.nl','www.radio10.nl','www.radioveronica.nl','www.100p.nl','www.slam.nl','www.bnr.nl','mini-player.bnr.nl','player.arrow.nl'],
        'artwork'=>['musicbrainz.org','coverartarchive.org','en.wikipedia.org','nl.wikipedia.org','commons.wikimedia.org'],
        'image'=>['coverartarchive.org','archive.org','upload.wikimedia.org','thumb.wikimedia.org']
    ];
    if (!isset($groups[$group])) return null;
    foreach ($groups[$group] as $allowed) {
        if ($host===$allowed || (in_array($group,['stream','image'],true) && str_ends_with($host,'.'.$allowed))) return $host;
    }
    return null;
}
function radioPublicIp(string $ip): bool {
    if (!filter_var($ip,FILTER_VALIDATE_IP,FILTER_FLAG_GLOBAL_RANGE)) return false;
    $packed=inet_pton($ip);
    // Explicitly exclude mapped and transition addresses, including NAT64.
    if (strlen($packed)===16 && (substr($packed,0,12)===str_repeat("\0",10)."\xff\xff" ||
        substr($packed,0,2)==="\x20\x02" || substr($packed,0,4)==="\x20\x01\0\0" ||
        substr($packed,0,4)==="\0\x64\xff\x9b")) return false;
    return true;
}
// Resolve the address families independently: an AAAA failure must not discard
// a valid A answer (or vice versa). The system IPv4 resolver is a bounded
// fallback in number of lookups, not an unpinned cURL retry or public DNS bypass.
function radioResolvePublic(string $host, ?callable $lookup=null, ?callable $ipv4Fallback=null, ?string &$failure=null): array {
    $failure=null;
    $lookup ??= static fn(string $name,int $type)=>@dns_get_record($name,$type);
    $ipv4Fallback ??= static fn(string $name)=>@gethostbynamel($name);
    $v4=$lookup($host,DNS_A);
    $v6=$lookup($host,DNS_AAAA);
    $ips=[];
    foreach ([$v4,$v6] as $records) {
        if (!is_array($records)) continue;
        foreach ($records as $record) {
            $ip=$record['ip'] ?? $record['ipv6'] ?? null;
            if ($ip===null) continue;
            if (!is_string($ip) || !radioPublicIp($ip)) {
                $failure='dns_nonpublic';
                return [];
            }
            $ips[]=$ip;
        }
    }
    // Never use the fallback to override an explicitly unsafe DNS answer.
    if ($v4===false || !$ips) {
        $fallback=$ipv4Fallback($host);
        if (is_array($fallback)) {
            foreach ($fallback as $ip) {
                if (!is_string($ip) || !filter_var($ip,FILTER_VALIDATE_IP,FILTER_FLAG_IPV4) || !radioPublicIp($ip)) {
                    $failure='dns_nonpublic';
                    return [];
                }
                $ips[]=$ip;
            }
        }
    }
    if (!$ips) $failure='dns_empty';
    return array_values(array_unique($ips));
}

// Rate-limited operator-only diagnostics. Fixed groups/reasons, no URL,
// hostname, response body, IP, credentials or user input in the log.
function radioLogUpstreamFailure(string $group,string $reason,int $code=0): void {
    if (!in_array($group,['metadata','stream','program','artwork','image'],true) ||
        !in_array($reason,['url','dns_empty','dns_nonpublic','curl_init','curl_setup','curl','http'],true)) return;
    $lock=radioTryLock(radioGuardDirectory(),'upstream-log-'.$group.'-'.$reason);
    if (!$lock) return;
    try {
        $minute=intdiv(time(),60);
        rewind($lock);
        if ((int)stream_get_contents($lock,32)===$minute) return;
        rewind($lock);
        if (ftruncate($lock,0) && fwrite($lock,(string)$minute)!==false && fflush($lock)) {
            error_log('Radio upstream '.$group.' '.$reason.' code='.max(0,min(999,$code)));
        }
    } finally { fclose($lock); }
}
function radioPinnedCurl(string $url,string $group) {
    $host=radioUpstreamHost($url,$group);
    if ($host===null) { radioSecurityCount('upstream_blocked'); radioLogUpstreamFailure($group,'url'); return null; }
    $failure=null;
    $ips=radioResolvePublic($host,null,null,$failure);
    if (!$ips) {
        radioSecurityCount('upstream_blocked');
        radioLogUpstreamFailure($group,$failure ?? 'dns_empty');
        return null;
    }
    // Keep the hostname for TLS/SNI, bind the connection to validated IPs.
    $addresses=array_map(static fn($ip)=>str_contains($ip,':')?'['.$ip.']':$ip,$ips);
    $ch=curl_init($url);
    if (!$ch) { radioLogUpstreamFailure($group,'curl_init'); return null; }
    if (!curl_setopt_array($ch,[
        CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS, CURLOPT_REDIR_PROTOCOLS=>CURLPROTO_HTTPS,
        CURLOPT_FOLLOWLOCATION=>false, CURLOPT_PROXY=>'', CURLOPT_PRE_PROXY=>'',
        CURLOPT_RESOLVE=>[$host.':443:'.implode(',',$addresses)],
        CURLOPT_SSL_VERIFYPEER=>true, CURLOPT_SSL_VERIFYHOST=>2
    ])) { radioLogUpstreamFailure($group,'curl_setup',curl_errno($ch)); curl_close($ch); return null; }
    return $ch;
}
