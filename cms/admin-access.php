<?php
declare(strict_types=1);

// Cloudflare Access is optional for existing installations; any supplied
// configuration activates a fail-closed gate. No request-derived issuer,
// audience, key URL, proxy identity or cookie is trusted.
function radioAccessConfig(): ?array {
    $host=getenv('RADIO_ACCESS_HOST');
    $team=getenv('RADIO_ACCESS_TEAM');
    $aud=getenv('RADIO_ACCESS_AUD');
    $required=getenv('RADIO_ACCESS_REQUIRED');
    if ($required!==false && !in_array($required,['0','1'],true)) throw new RuntimeException('Invalid Access requirement');
    if ($host===false && $team===false && $aud===false && $required!=='1') return null;
    if (!is_string($host) || !preg_match('/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/D',$host)
        || strlen($host)>253 || !is_string($team)
        || !preg_match('#^https://[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.cloudflareaccess\.com$#D',$team)
        || !is_string($aud) || !preg_match('/^[a-f0-9]{64}$/D',$aud)) {
        throw new RuntimeException('Invalid Access configuration');
    }
    return ['host'=>$host,'team'=>$team,'aud'=>$aud];
}

function radioAccessDecode(string $encoded): string|false {
    if ($encoded==='' || !preg_match('/^[A-Za-z0-9_-]+$/D',$encoded)) return false;
    $raw=base64_decode(strtr($encoded,'-_','+/'),true);
    return $raw!==false && rtrim(strtr(base64_encode($raw),'+/','-_'),'=')===$encoded ? $raw : false;
}

// Validate inexpensive claims before looking up keys. The claims do not
// authorize anything until the cryptographic signature has been verified.
function radioAccessParse(string $token,array $config,int $now): ?array {
    if (strlen($token)>16384) return null;
    $parts=explode('.',$token);
    if (count($parts)!==3) return null;
    [$head,$body,$sig]=$parts;
    $h=radioAccessDecode($head); $b=radioAccessDecode($body); $s=radioAccessDecode($sig);
    if ($h===false || $b===false || $s===false) return null;
    try {
        $header=json_decode($h,true,16,JSON_THROW_ON_ERROR);
        $claims=json_decode($b,true,16,JSON_THROW_ON_ERROR);
    } catch (JsonException) { return null; }
    if (!is_array($header) || !is_array($claims)
        || ($header['alg']??null)!=='RS256' || isset($header['crit'])
        || !is_string($header['kid']??null) || !preg_match('/^[a-f0-9]{64}$/D',$header['kid'])
        || ($claims['iss']??null)!==$config['team'] || ($claims['type']??null)!=='app'
        || !is_array($claims['aud']??null) || !array_is_list($claims['aud'])
        || !in_array($config['aud'],$claims['aud'],true)
        || !is_int($claims['exp']??null) || $claims['exp']<=$now
        || !is_int($claims['nbf']??null) || $claims['nbf']>$now
        || !is_int($claims['iat']??null) || $claims['iat']>$now
        || !is_string($claims['sub']??null) || $claims['sub']===''
        || !is_string($claims['email']??null) || $claims['email']==='') return null;
    return ['kid'=>$header['kid'],'signed'=>$head.'.'.$body,'signature'=>$s];
}

function radioAccessVerify(array $parsed,array $certs): bool {
    foreach ($certs as $cert) {
        if (!is_array($cert) || ($cert['kid']??null)!==$parsed['kid'] || !is_string($cert['cert']??null)) continue;
        $key=@openssl_pkey_get_public($cert['cert']);
        if ($key===false) return false;
        $details=openssl_pkey_get_details($key);
        return is_array($details) && $details['type']===OPENSSL_KEYTYPE_RSA && $details['bits']>=2048
            && openssl_verify($parsed['signed'],$parsed['signature'],$key,OPENSSL_ALGO_SHA256)===1;
    }
    return false;
}

function radioAccessCachePath(string $team): string {
    return '/var/lib/radio/access-certs-'.hash('sha256',$team).'.json';
}

// Fixed HTTPS endpoint, TLS verification, no redirects and bounded response.
// Cache only public certificates for five minutes. On outage/expired cache
// deny access, never trust stale keys. The lock prevents a request stampede.
function radioAccessCerts(string $team): array {
    $path=radioAccessCachePath($team);
    $read=static function() use ($path): ?array {
        $cached=@file_get_contents($path,false,null,0,131073);
        if (!is_string($cached) || strlen($cached)>131072) return null;
        $data=json_decode($cached,true);
        return is_array($data) && is_int($data['expires']??null) && $data['expires']>time()
            && $data['expires']<=time()+300 && is_array($data['certs']??null) ? $data['certs'] : null;
    };
    $cached=$read();
    if ($cached!==null) return $cached;
    $lock=@fopen($path.'.lock','c');
    if ($lock===false) return [];
    try {
        if (!flock($lock,LOCK_EX|LOCK_NB)) {
            // A concurrent refresh may be in progress. Do not fetch again.
            return $read()??[];
        }
        $cached=$read();
        if ($cached!==null) return $cached;
        $body='';
        $curl=curl_init($team.'/cdn-cgi/access/certs');
        if ($curl===false) return [];
        try {
            curl_setopt_array($curl,[CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,CURLOPT_FOLLOWLOCATION=>false,
                CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_CONNECTTIMEOUT=>2,
                CURLOPT_TIMEOUT=>4,CURLOPT_WRITEFUNCTION=>static function($ch,string $chunk) use (&$body): int {
                    if (strlen($body)+strlen($chunk)>131072) return 0;
                    $body.=$chunk; return strlen($chunk);
                }]);
            if (curl_exec($curl)!==true || curl_getinfo($curl,CURLINFO_RESPONSE_CODE)!==200) return [];
        } finally { curl_close($curl); }
        $data=json_decode($body,true);
        $certs=$data['public_certs']??null;
        if (!is_array($certs) || count($certs)>10 || !$certs) return [];
        // Never save any JWT, identity or request header.
        $encoded=json_encode(['expires'=>time()+300,'certs'=>$certs]);
        if (!is_string($encoded) || strlen($encoded)>131072 || @file_put_contents($path.'.new',$encoded)!==strlen($encoded) || !@rename($path.'.new',$path)) return [];
        return $certs;
    } finally { fclose($lock); }
}

function radioAccessDeny(int $status): never {
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex, nofollow');
    header('Content-Type: text/plain; charset=utf-8');
    http_response_code($status);
    echo 'Toegang geweigerd.';
    exit;
}

// Every dynamic CMS entry point must call this before sessions or data access.
function radioRequireAccess(bool $page=false): void {
    try { $config=radioAccessConfig(); }
    catch (RuntimeException) { radioAccessDeny(503); }
    if ($config===null) return;
    header('Cache-Control: no-store');
    if (strtolower($_SERVER['HTTP_HOST']??'')!==$config['host']) {
        if ($page && in_array($_SERVER['REQUEST_METHOD']??'',['GET','HEAD'],true)) {
            header('X-Robots-Tag: noindex, nofollow');
            header('Location: https://'.$config['host'].'/beheer/',true,302);
            exit;
        }
        radioAccessDeny(403);
    }
    $parsed=radioAccessParse($_SERVER['HTTP_CF_ACCESS_JWT_ASSERTION']??'',$config,time());
    if ($parsed===null || !radioAccessVerify($parsed,radioAccessCerts($config['team']))) radioAccessDeny(403);
}
