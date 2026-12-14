<?php
declare(strict_types=1);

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
    return null;
}
function radioAllowProviderRequest(string $kind, ?string $dir=null, ?int $now=null): bool {
    $limits=['metadata'=>180,'artwork'=>60,'image'=>120];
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
        if ($hits >= $limits[$kind]) return false;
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
        isset($parts['user']) || isset($parts['pass']) || isset($parts['port']) ||
        preg_match('/[\x00-\x20\x7f\\\\]/',$url)) return null;
    $host=strtolower($parts['host'] ?? '');
    $groups=[
        'metadata'=>['nuopstubru.appspot.com','www.nuopstubru.appspot.com','nuopderadio.be','www.nuopderadio.be','radio.menu','www.radio.menu','www.vrt.be','api.joe.be','api.qmusic.be','api.willy.radio'],
        'stream'=>['streamtheworld.com','stream.qmusic.nl','audio-streaming.joe.be','revma.com','stream.noordzee105.be','live.radiostudio.be','vrtcdn.be','qmusic.be','qmusic.nl','joe.be','radiostudio.be','noordzee105.be'],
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
function radioResolvePublic(string $host): array {
    $records=@dns_get_record($host,DNS_A|DNS_AAAA);
    if (!is_array($records)) return [];
    $ips=[];
    foreach ($records as $record) {
        $ip=$record['ip'] ?? $record['ipv6'] ?? null;
        if ($ip===null) continue;
        if (!radioPublicIp($ip)) return [];
        $ips[]=$ip;
    }
    return array_values(array_unique($ips));
}
function radioPinnedCurl(string $url,string $group) {
    $host=radioUpstreamHost($url,$group);
    if ($host===null) return null;
    $ips=radioResolvePublic($host);
    if (!$ips) return null;
    // Keep the hostname for TLS/SNI, bind the connection to validated IPs.
    $addresses=array_map(static fn($ip)=>str_contains($ip,':')?'['.$ip.']':$ip,$ips);
    $ch=curl_init($url);
    if (!$ch) return null;
    if (!curl_setopt_array($ch,[
        CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS, CURLOPT_REDIR_PROTOCOLS=>CURLPROTO_HTTPS,
        CURLOPT_FOLLOWLOCATION=>false, CURLOPT_PROXY=>'', CURLOPT_PRE_PROXY=>'',
        CURLOPT_RESOLVE=>[$host.':443:'.implode(',',$addresses)],
        CURLOPT_SSL_VERIFYPEER=>true, CURLOPT_SSL_VERIFYHOST=>2
    ])) { curl_close($ch); return null; }
    return $ch;
}
