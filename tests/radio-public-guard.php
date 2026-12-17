<?php
require '/opt/radio/public-guard.php';
function guardCheck($value,$message) {
    if (!$value) throw new RuntimeException($message);
}
$dir=sys_get_temp_dir().'/radio-guard-test-'.bin2hex(random_bytes(8));
try {
    foreach (['metadata'=>4,'artwork'=>3,'image'=>4] as $kind=>$limit) {
        $locks=[];
        for ($i=0;$i<$limit;$i++) {
            $lock=radioProviderSlot($kind,$dir);
            guardCheck(is_resource($lock),'Slot missing: '.$kind);
            $locks[]=$lock;
        }
        guardCheck(radioProviderSlot($kind,$dir)===null,'Slot limit exceeded');
        $other=radioProviderSlot($kind==='metadata'?'artwork':'metadata',$dir);
        guardCheck(is_resource($other),'Groups must be independent');
        fclose($other);
        fclose(array_pop($locks));
        $replacement=radioProviderSlot($kind,$dir);
        guardCheck(is_resource($replacement),'Released slot not reusable');
        fclose($replacement);
        foreach ($locks as $lock) fclose($lock);
    }
    $key='original';
    $file=radioCacheBucket($dir,'track',$key);
    $lock=radioTryLock($dir,'test');
    guardCheck(is_resource($lock) && radioTryLock($dir,'test')===null,'Exclusive lock failed');
    radioWriteBucket($file,$key,['expires'=>100,'result'=>['title'=>'Song A']]);
    guardCheck(radioReadBucket($file,$key)['result']['title']==='Song A','Cache roundtrip');
    guardCheck(radioReadBucket($file,'different')===null,'Foreign key accepted');
    $collision=null;
    $buckets=[];
    // Pigeonhole guarantee, not a probabilistic collision with a chosen key.
    for ($i=0;$i<2049;$i++) {
        $candidate='test-'.$i;
        $path=radioCacheBucket($dir,'track',$candidate);
        if (isset($buckets[$path]) && $collision===null) {
            $key=$buckets[$path]; $collision=$candidate; $file=$path;
        }
        $buckets[$path]=$candidate;
    }
    guardCheck(count($buckets)<=2048 && $collision!==null,'Bucket bounds/collision');
    radioWriteBucket($file,$key,['expires'=>100,'result'=>['title'=>'Song A']]);
    radioWriteBucket($file,$collision,['expires'=>101,'result'=>['title'=>'Song B']]);
    guardCheck(radioReadBucket($file,$key)===null && radioReadBucket($file,$collision)['result']['title']==='Song B','Collision returned wrong track');
    radioWriteBucket($file,$collision,['result'=>str_repeat('x',131073)]);
    guardCheck(radioReadBucket($file,$collision)['result']['title']==='Song B','Oversized payload replaced cache');
    fclose($lock);
    guardCheck(!is_file($file.'.part'),'Temporary file not removed');
    guardCheck(radioUpstreamHost('https://api.joe.be/2.4/tracks/plays','metadata')==='api.joe.be','Known metadata host');
    guardCheck(radioUpstreamHost('https://cdn.streamtheworld.com/live','stream')!==null,'Known stream subdomain');
    guardCheck(radioUpstreamHost('https://upload.wikimedia.org/a.jpg','image')!==null,'Known image host');
    foreach (['http://api.joe.be/','https://api.joe.be.invalid/','https://user@api.joe.be/','https://api.joe.be:8443/','https://127.0.0.1/','https://api.joe.be\\@invalid/'] as $url)
        guardCheck(radioUpstreamHost($url,'metadata')===null,'Unsafe URL allowed');
    foreach (['127.0.0.1','10.0.0.1','169.254.169.254','100.64.0.1','::1','::ffff:127.0.0.1','fc00::1','fe80::1','64:ff9b::a00:1','2002:7f00:1::'] as $ip)
        guardCheck(!radioPublicIp($ip),'Nonpublic IP allowed');
    guardCheck(radioPublicIp('8.8.8.8') && radioPublicIp('2606:4700:4700::1111'),'Public IP blocked');
    guardCheck(radioUpstreamHost('https://api.joe.be:443/2.4/tracks/plays','metadata')==='api.joe.be','Default HTTPS port rejected');
    guardCheck(radioUpstreamHost('https://cdn.streamtheworld.com:443/live','stream')==='cdn.streamtheworld.com','Canonical stream redirect rejected');
    guardCheck(radioUpstreamHost('https://cdn.streamtheworld.com:444/live','stream')===null,'Nondefault stream port accepted');
    guardCheck(radioUpstreamHost('https://api.joe.be:80/','metadata')===null,'Nondefault HTTPS port accepted');

    // Deterministic DNS fixtures: no live DNS or production requests.
    $dnsFixture=static fn($a,$aaaa)=>static fn($host,$type)=>$type===DNS_A?$a:$aaaa;
    $publicV4=[['ip'=>'8.8.8.8']];
    $publicV6=[['ipv6'=>'2606:4700:4700::1111']];
    $noFallback=static function ($host) { throw new RuntimeException('Unexpected DNS fallback'); };
    $failure=null;
    guardCheck(radioResolvePublic('api.joe.be',$dnsFixture($publicV4,false),$noFallback,$failure)===['8.8.8.8'] && $failure===null,
        'Failed AAAA lookup discarded public A answer');
    guardCheck(radioResolvePublic('api.joe.be',$dnsFixture([],$publicV6),$noFallback,$failure)===['2606:4700:4700::1111'],
        'IPv6-only answer discarded');
    guardCheck(radioResolvePublic('api.joe.be',$dnsFixture($publicV4,$publicV6),$noFallback,$failure)===['8.8.8.8','2606:4700:4700::1111'],
        'Dual-stack answers discarded');
    guardCheck(radioResolvePublic('api.joe.be',$dnsFixture(false,false),static fn($host)=>['8.8.8.8','8.8.8.8'],$failure)===['8.8.8.8'],
        'Validated system resolver fallback failed');
    guardCheck(radioResolvePublic('api.joe.be',$dnsFixture(false,$publicV6),static fn($host)=>false,$failure)===['2606:4700:4700::1111'],
        'Failed A lookup discarded IPv6 answer');
    guardCheck(radioResolvePublic('api.joe.be',$dnsFixture(false,false),static fn($host)=>false,$failure)===[] && $failure==='dns_empty',
        'Empty DNS answers did not fail closed');
    guardCheck(radioResolvePublic('api.joe.be',$dnsFixture($publicV4,[['ipv6'=>'::1']]),$noFallback,$failure)===[] && $failure==='dns_nonpublic',
        'Mixed public/private DNS answer accepted');
    guardCheck(radioResolvePublic('api.joe.be',$dnsFixture([['ip'=>'10.0.0.1']],false),$noFallback,$failure)===[] && $failure==='dns_nonpublic',
        'Unsafe A answer must not trigger fallback');
    guardCheck(radioResolvePublic('api.joe.be',$dnsFixture(false,false),static fn($host)=>['8.8.8.8','127.0.0.1'],$failure)===[] && $failure==='dns_nonpublic',
        'Unsafe system resolver answer accepted');
    guardCheck(radioResolvePublic('api.joe.be',$dnsFixture(false,false),static fn($host)=>['not-an-ip'],$failure)===[] && $failure==='dns_nonpublic',
        'Malformed fallback answer accepted');
    for ($i=0;$i<60;$i++) guardCheck(radioAllowProviderRequest('artwork',$dir,120),'Budget rejected early');
    guardCheck(!radioAllowProviderRequest('artwork',$dir,120),'Budget exceeded');
    guardCheck(radioAllowProviderRequest('metadata',$dir,120),'Independent budget blocked');
    guardCheck(radioAllowProviderRequest('artwork',$dir,180),'New window blocked');
    $requests=[];
    for ($i=0;$i<16;$i++) { $slot=radioRequestSlot('artwork',$dir); guardCheck(is_resource($slot),'Request slot missing'); $requests[]=$slot; }
    guardCheck(radioRequestSlot('artwork',$dir)===null,'Request admission exceeded');
    foreach ($requests as $slot) fclose($slot);
    $policyDb=new PDO('sqlite::memory:',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
    guardCheck(radioSecurityPolicy($policyDb)['limits']===['metadata'=>180,'artwork'=>60,'image'=>120],'Default security policy');
    guardCheck(radioSaveSecurityPolicy($policyDb,['metadata'=>120,'artwork'=>40,'image'=>80],0),'Save policy');
    guardCheck(radioSecurityPolicy($policyDb)===['revision'=>1,'limits'=>['metadata'=>120,'artwork'=>40,'image'=>80]],'Policy roundtrip');
    guardCheck(!radioSaveSecurityPolicy($policyDb,['metadata'=>120,'artwork'=>40,'image'=>80],0),'Stale policy accepted');
    $rejected=false;
    try { radioSaveSecurityPolicy($policyDb,['metadata'=>0,'artwork'=>40,'image'=>80],1); }
    catch (InvalidArgumentException $e) { $rejected=true; }
    guardCheck($rejected,'Unsafe policy accepted');
    require_once '/opt/radio/player-security.php';
    guardCheck(radioCspReportKeys(['effective-directive'=>'script-src-elem','blocked-uri'=>'inline'])===['csp_script','csp_inline'],'CSP script classification');
    guardCheck(radioCspReportKeys(['effective-directive'=>'connect-src','blocked-uri'=>'https://www.gstatic.com/path?private=1'])===['csp_connect','csp_google'],'CSP source classification');
    guardCheck(radioCspReportKeys(['effective-directive'=>'../../private','blocked-uri'=>['malformed']])===['csp_other','csp_unknown'],'Untrusted CSP inputs not retained');
    guardCheck(radioCspReportKeys(['blocked-uri'=>'https://gstatic.com.example.org/private'])===['csp_other','csp_https'],'CSP host boundaries');
    $nonce=base64_encode(random_bytes(24));
    guardCheck(str_contains(radioPlayerCspCandidate($nonce),"'nonce-".$nonce."'"),'CSP nonce policy');
    guardCheck(str_contains(radioNonceScripts('<script>trusted()</script>',$nonce),'nonce="'.$nonce.'"'),'Trusted script nonce');
    radioSecurityCount('csp_reports',$dir);
    guardCheck(radioSecurityCounters($dir)['csp_reports']===1,'CSP count not registered');
    guardCheck(radioSecurityCounters($dir)['artwork_rejected']>=1,'Rejection count missing');
    $audit=radioAuditOpen(':memory:');
    $now=time();
    guardCheck(radioAuditPolicy($audit)===['days'=>30,'revision'=>0],'Audit defaults');
    radioAuditWrite($audit,'login_ok',$now);
    radioAuditWrite($audit,'login_ok',$now);
    radioAuditWrite($audit,'upstream_blocked',$now,true);
    radioAuditWrite($audit,'upstream_blocked',$now,true);
    $rows=array_column(radioAuditStatus($audit)['rows'],null,'event');
    guardCheck($rows['login_ok']['hits']===2 && !$rows['login_ok']['sampled'],'Login aggregation');
    guardCheck($rows['upstream_blocked']['hits']===1 && $rows['upstream_blocked']['sampled'],'Public event sampling');
    $bad=false;
    try { radioAuditWrite($audit,'https://private.example/secret',$now); }
    catch (InvalidArgumentException $e) { $bad=true; }
    guardCheck($bad,'Arbitrary audit text accepted');
    $old=intdiv($now-8*86400,60);
    $audit->prepare("INSERT INTO audit_events VALUES(?,'login_failed',1)")->execute([$old]);
    guardCheck(radioAuditSave($audit,7,0),'Audit retention save');
    guardCheck(!radioAuditSave($audit,30,0),'Stale retention accepted');
    guardCheck(radioAuditStatus($audit)['total']===2,'Expired event retained');
    $bad=false;
    try { radioAuditSave($audit,0,1); } catch (InvalidArgumentException $e) { $bad=true; }
    guardCheck($bad,'Invalid retention accepted');
    guardCheck(radioAuditSave($audit,30,1),'Restore default retention');
    $minute=intdiv($now,60);
    $bulk=$audit->prepare("WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<10005)
        INSERT INTO audit_events SELECT ?-n,'login_failed',1 FROM seq");
    $bulk->execute([$minute]);
    radioAuditPrune($audit,$now);
    guardCheck(radioAuditStatus($audit)['total']===10000,'Audit row cap exceeded');
    guardCheck(count(radioAuditStatus($audit)['rows'])===100,'Audit response unbounded');
    echo "Public provider guard and security audit checks passed\n";
} finally {
    foreach (glob($dir.'/*') ?: [] as $file) unlink($file);
    if (is_dir($dir)) rmdir($dir);
}
