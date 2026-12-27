<?php
declare(strict_types=1);
require_once __DIR__.'/seo.php';

// Opt-in, fixed production origin. No submission endpoints or URL inputs
// exposed to browsers or derived from request headers/CMS content.
const SEO_INDEX_ORIGIN = 'https://radiodirect.nl';
const SEO_INDEX_KEY_PATH = '/indexnow-key.txt';
const SEO_INDEX_ENDPOINT = 'https://api.indexnow.org/indexnow';
const SEO_INDEX_STATE = 'seo-index-state.json';
const SEO_INDEX_MAX_BYTES = 2097152;

function seoIndexEnabled(array $brand): bool {
    return getenv('RADIO_SEO_TRACKING_ENABLED')==='1' &&
        ($brand['indexable']??false)===true && ($brand['publicOrigin']??'')===SEO_INDEX_ORIGIN;
}
function seoIndexKeyValid(mixed $key): bool {
    return is_string($key) && preg_match('/^[a-zA-Z0-9-]{8,128}$/D',$key)===1;
}
function seoIndexPathValid(mixed $path): bool {
    // Includes removed station/category paths, but never arbitrary URLs,
    // admin/API endpoints, parameters, fragments or asset paths.
    return is_string($path) && ($path==='/' ||
        preg_match('~^/radio/[a-z0-9][a-z0-9_-]{0,63}$~D',$path)===1 ||
        (preg_match('~^/[a-z0-9][a-z0-9-]{0,79}$~D',$path)===1 &&
            !in_array($path,['/beheer','/player','/radio','/robots','/sitemap','/indexnow-key','/radio-manifest'],true)));
}
function seoIndexVerificationKey(array $brand,string $host,string $method,mixed $key): ?string {
    return seoIndexEnabled($brand) && brandIndexable($brand,$host) &&
        seoIndexKeyValid($key) && in_array($method,['GET','HEAD'],true)?$key:null;
}
function seoIndexHashValid(mixed $hash): bool {
    return is_string($hash) && preg_match('/^[a-f0-9]{64}$/D',$hash)===1;
}
function seoIndexStateValid(mixed $state,int $now): bool {
    if (!is_array($state) || ($state['version']??null)!==1 ||
        ($state['origin']??null)!==SEO_INDEX_ORIGIN ||
        !is_int($state['observedAt']??null) || $state['observedAt']<=0 || $state['observedAt']>$now ||
        !seoIndexHashValid($state['snapshot']??null) ||
        !is_array($state['pages']??null) || !isset($state['pages']['/']) || count($state['pages'])>1200 ||
        !is_array($state['pending']??null) || !array_is_list($state['pending']) || count($state['pending'])>10000) return false;
    $observedDay=gmdate('Y-m-d',$state['observedAt']);
    foreach ($state['pages'] as $path=>$record) {
        if (!seoIndexPathValid($path) || !is_array($record) || !seoIndexHashValid($record['hash']??null) ||
            !array_key_exists('lastmod',$record)) return false;
        $date=$record['lastmod'];
        if ($date!==null && (!radioChristmasDate($date) || $date>$observedDay)) return false;
    }
    foreach ($state['pending'] as $path) if (!seoIndexPathValid($path)) return false;
    return count(array_unique($state['pending']))===count($state['pending']);
}

// Same-day observations prove the UTC date of a significant change without
// pretending to know its exact time. A cross-day gap or unknown baseline
// cannot establish a date. Keep the date of an unchanged page.
function seoIndexObserve(?array $previous,array $hashes,string $snapshot,int $now,bool $notify): array {
    if ($previous!==null && !seoIndexStateValid($previous,$now)) throw new RuntimeException('Invalid previous SEO state');
    $date=gmdate('Y-m-d',$now);
    $sameDay=$previous!==null && gmdate('Y-m-d',$previous['observedAt'])===$date;
    $old=$previous['pages']??[];
    $pages=[]; $pending=$notify?($previous['pending']??[]):[];
    foreach ($hashes as $path=>$hash) {
        $prior=$old[$path]??null;
        $unchanged=$prior!==null && $prior['hash']===$hash;
        $pages[$path]=['hash'=>$hash,'lastmod'=>$unchanged?$prior['lastmod']:($sameDay?$date:null)];
        if ($notify && $previous!==null && !$unchanged) $pending[]=$path;
    }
    if ($notify && $previous!==null) {
        foreach ($old as $path=>$record) if (!isset($hashes[$path])) $pending[]=$path;
    }
    ksort($pages,SORT_STRING);
    $pending=array_values(array_unique($pending)); sort($pending,SORT_STRING);
    $state=['version'=>1,'origin'=>SEO_INDEX_ORIGIN,'observedAt'=>$now,'snapshot'=>$snapshot,'pages'=>$pages,'pending'=>$pending];
    if (!seoIndexStateValid($state,$now)) throw new RuntimeException('Invalid SEO observation');
    return $state;
}
function seoIndexDates(array $state,string $snapshot): array {
    if (!hash_equals($state['snapshot'],$snapshot)) return [];
    $dates=[];
    foreach ($state['pages'] as $path=>$record) if ($record['lastmod']!==null) $dates[$path]=$record['lastmod'];
    return $dates;
}
function seoIndexPayload(array $paths,string $key): array {
    if (!seoIndexKeyValid($key) || !$paths || count($paths)>10000) throw new InvalidArgumentException('Invalid IndexNow batch');
    foreach ($paths as $path) if (!seoIndexPathValid($path)) throw new InvalidArgumentException('Invalid IndexNow path');
    return ['host'=>'radiodirect.nl','key'=>$key,'keyLocation'=>SEO_INDEX_ORIGIN.SEO_INDEX_KEY_PATH,
        'urlList'=>array_map(fn($path)=>SEO_INDEX_ORIGIN.$path,array_values(array_unique($paths)))];
}

// Actual canonical head, visible SEO content, public information and station
// listening destination; no nonce, request time, analytics or build timestamp.
// Seasonal membership and hitlist promotion use the same registry as the player.
function seoIndexPageHashes(array $pages,array $brand,string $template): array {
    $hashes=[];
    foreach ($pages as $path=>$page) {
        if (!($page['indexable']??true)) continue;
        $head=seoHead($page,$path,$brand,seoBreadcrumbs($pages,$path));
        $body=!empty($page['info'])?radioPublicInfo($page,$path,$brand,$template):seoContent($pages,$path);
        $station=$page['station']??[];
        $listening=array_intersect_key($station,array_flip(['stream','metadata','program','logo']));
        $hashes[$path]=hash('sha256',json_encode([$head,$page['heading'],$body,seoHitlistLinks($pages,$path),$listening],
            JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR));
    }
    ksort($hashes,SORT_STRING);
    return $hashes;
}
// Fast guard for sitemap reads. On a changed build, catalogue or seasonal
// state, omit dates until the next verified observation; never serve stale dates.
function seoIndexSnapshotKey(array $pages,array $brand,string $build): string {
    return hash('sha256',json_encode([$build,$brand,$pages],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR));
}
function seoIndexBuild(string $json): ?string {
    $data=json_decode($json,true);
    $build=is_array($data)?($data['build']??null):null;
    return is_string($build) && preg_match('/^build-[a-f0-9]{12}$/D',$build)===1?$build:null;
}
function seoIndexLocalBuild(): ?string {
    return seoIndexBuild((string)@file_get_contents('/var/www/html/radio-version.json',false,null,0,4096));
}
function seoIndexReadState(string $file,int $now): ?array {
    if (is_link($file)) throw new RuntimeException('Unsafe SEO state');
    if (!file_exists($file)) return null;
    if (!is_file($file)) throw new RuntimeException('Invalid SEO state file');
    $raw=file_get_contents($file,false,null,0,SEO_INDEX_MAX_BYTES+1);
    if (!is_string($raw) || strlen($raw)>SEO_INDEX_MAX_BYTES) throw new RuntimeException('Invalid SEO state size');
    $state=json_decode($raw,true,32,JSON_THROW_ON_ERROR);
    if (!seoIndexStateValid($state,$now)) throw new RuntimeException('Invalid SEO state');
    return $state;
}
function seoIndexWriteState(string $file,array $state): void {
    $json=json_encode($state,JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
    if (strlen($json)>SEO_INDEX_MAX_BYTES || is_link($file)) throw new RuntimeException('Unsafe SEO state write');
    $temp=tempnam(dirname($file),'.seo-index-');
    if ($temp===false) throw new RuntimeException('SEO state staging failed');
    try {
        if (dirname($temp)!==dirname($file) || !chmod($temp,0600) ||
            file_put_contents($temp,$json,LOCK_EX)!==strlen($json) || !rename($temp,$file)) {
            throw new RuntimeException('SEO state write failed');
        }
    } finally {
        if (is_file($temp)) unlink($temp);
    }
}
function seoIndexSitemapDates(array $pages,array $brand,bool $indexable): array {
    if (!$indexable || !seoIndexEnabled($brand)) return [];
    try {
        $build=seoIndexLocalBuild();
        if ($build===null) return [];
        $state=seoIndexReadState(DATA_DIR.'/'.SEO_INDEX_STATE,time());
        return $state===null?[]:seoIndexDates($state,seoIndexSnapshotKey($pages,$brand,$build));
    } catch (Throwable $e) {
        // The sitemap remains available if optional tracking state is missing/corrupt.
        return [];
    }
}

// Bounded, fixed HTTPS calls, never follow redirects or log the key/payload.
function seoIndexHttp(string $url,?string $payload=null): array {
    $allowed=[SEO_INDEX_ORIGIN.'/radio-version.json',SEO_INDEX_ORIGIN.'/robots.txt',SEO_INDEX_ORIGIN.SEO_INDEX_KEY_PATH,SEO_INDEX_ENDPOINT];
    if (!in_array($url,$allowed,true) || (($payload!==null)!==($url===SEO_INDEX_ENDPOINT))) throw new InvalidArgumentException('Invalid indexing destination');
    $body=''; $ch=curl_init($url);
    try {
        $options=[CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,CURLOPT_FOLLOWLOCATION=>false,
            CURLOPT_CONNECTTIMEOUT=>4,CURLOPT_TIMEOUT=>12,
            CURLOPT_USERAGENT=>'RadioDirect/1.0 SEO observation',
            CURLOPT_HTTPHEADER=>['Cache-Control: no-cache'],
            CURLOPT_WRITEFUNCTION=>function($ch,string $chunk) use (&$body): int {
                if (strlen($body)+strlen($chunk)>65536) return 0;
                $body.=$chunk; return strlen($chunk);
            }];
        if ($payload!==null) {
            $options[CURLOPT_POST]=true; $options[CURLOPT_POSTFIELDS]=$payload;
            $options[CURLOPT_HTTPHEADER]=['Content-Type: application/json; charset=utf-8'];
        }
        curl_setopt_array($ch,$options);
        curl_exec($ch);
        return [curl_errno($ch)===0?(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE):0,$body];
    } finally {curl_close($ch);}
}
function seoIndexLive(string $build): bool {
    [$status,$version]=seoIndexHttp(SEO_INDEX_ORIGIN.'/radio-version.json');
    if ($status!==200 || seoIndexBuild($version)!==$build) return false;
    [$status,$robots]=seoIndexHttp(SEO_INDEX_ORIGIN.'/robots.txt');
    return $status===200 && in_array('Sitemap: '.SEO_INDEX_ORIGIN.'/sitemap.xml',
        preg_split('/\R/',$robots),true);
}
function seoIndexRun(): void {
    require_once __DIR__.'/storage.php';
    if (getenv('RADIO_SEO_TRACKING_ENABLED')!=='1') return;
    umask(0077);
    $file=DATA_DIR.'/'.SEO_INDEX_STATE; $lockPath=$file.'.lock';
    if (is_link($lockPath)) throw new RuntimeException('Unsafe SEO state lock');
    $lock=fopen($lockPath,'c');
    if ($lock===false) throw new RuntimeException('SEO state lock unavailable');
    try {
        if (!flock($lock,LOCK_EX|LOCK_NB)) return;
        $now=new DateTimeImmutable('now',new DateTimeZone('Europe/Amsterdam'));
        $catalog=is_file(CATALOG_DB)?readCatalog()['catalog']:json_decode(
            (string)file_get_contents(__DIR__.'/defaults.json'),true,64,JSON_THROW_ON_ERROR);
        $brand=radioBrand($catalog);
        if (!seoIndexEnabled($brand)) return;
        $key=getenv('RADIO_INDEXNOW_KEY');
        $notify=$key!==false && $key!=='';
        if ($notify && !seoIndexKeyValid($key)) throw new RuntimeException('Invalid IndexNow configuration');
        $build=seoIndexLocalBuild();
        if ($build===null || !seoIndexLive($build)) throw new RuntimeException('Public build/indexing not verified');
        $catalog['settings']['christmasEnabled']=radioChristmasAvailable($catalog['settings'],$now);
        unset($catalog['settings']['christmasSchedule']);
        $pages=seoPages($catalog,$now);
        $pages+=seoStationPages($pages,$brand);
        $template=file_get_contents('/var/www/html/radio.html');
        if ($template===false) throw new RuntimeException('SEO template unavailable');
        $hashes=seoIndexPageHashes($pages,$brand,$template);
        $snapshot=seoIndexSnapshotKey($pages,$brand,$build);
        // Verify that this deployment is still public after computing the snapshot.
        if (!seoIndexLive($build)) throw new RuntimeException('Public deployment changed during observation');
        $timestamp=$now->getTimestamp();
        if (gmdate('Y-m-d',$timestamp)!==gmdate('Y-m-d')) throw new RuntimeException('Observation crossed UTC date boundary');
        $previous=seoIndexReadState($file,$timestamp);
        $state=seoIndexObserve($previous,$hashes,$snapshot,$timestamp,$notify);
        // Persist pending changes before sending. A failed request never loses
        // its queue; a crash after acceptance can retry the same small batch.
        seoIndexWriteState($file,$state);
        if ($notify && $state['pending']) {
            [$status,$body]=seoIndexHttp(SEO_INDEX_ORIGIN.SEO_INDEX_KEY_PATH);
            if ($status!==200 || trim($body)!==$key) throw new RuntimeException('Public IndexNow key not verified');
            $payload=json_encode(seoIndexPayload($state['pending'],$key),JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
            [$status]=seoIndexHttp(SEO_INDEX_ENDPOINT,$payload);
            if (!in_array($status,[200,202],true)) throw new RuntimeException('IndexNow request not accepted (HTTP '.$status.')');
            $count=count($state['pending']);
            $state['pending']=[];
            seoIndexWriteState($file,$state);
            echo 'IndexNow accepted '.$count." changed URLs (HTTP ".$status.")\n";
        } else echo 'SEO observation saved; no URLs submitted'."\n";
    } finally {fclose($lock);}
}
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) {
    try {seoIndexRun();}
    catch (Throwable $e) {
        // Avoid leaking secrets or internal response contents to container logs.
        fwrite(STDERR,"SEO observation or IndexNow submission failed; retained pending state if available.\n");
        exit(1);
    }
}
