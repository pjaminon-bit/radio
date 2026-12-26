<?php
declare(strict_types=1);
require_once '/opt/radio/fixed-provider.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
function fixedProviderRespond(int $status,array $payload): never {
    http_response_code($status);
    if ($status===503) header('Retry-After: 5');
    echo json_encode($payload,JSON_INVALID_UTF8_SUBSTITUTE|JSON_UNESCAPED_UNICODE);
    exit;
}
if (($_SERVER['REQUEST_METHOD']??'')!=='GET') {
    header('Allow: GET');
    fixedProviderRespond(405,['error'=>'method_not_allowed']);
}
$id=$_GET['station']??null;
$sources=radioFixedProviderSources();
if (!is_string($id) || !isset($sources[$id]) || array_diff(array_keys($_GET),['station','_radio'])) {
    fixedProviderRespond(400,['error'=>'invalid_station']);
}
$request=radioRequestSlot('metadata');
if (!$request) fixedProviderRespond(503,['error'=>'temporarily_busy']);
$dir=radioGuardDirectory();
$file=$dir.'/fixed-provider-'.$id.'.json';
$key='fixed-provider-v1-'.$id;
$cached=radioReadBucket($file,$key);
if (($cached['expires']??0)>time() && is_array($cached['result'])) fixedProviderRespond(200,$cached['result']);
$lock=radioTryLock($dir,'fixed-provider-'.$id);
if (!$lock) fixedProviderRespond(503,['error'=>'temporarily_busy']);
$cached=radioReadBucket($file,$key);
if (($cached['expires']??0)>time() && is_array($cached['result'])) fixedProviderRespond(200,$cached['result']);
$slot=radioProviderSlot('metadata');
if (!$slot || !radioAllowProviderRequest('metadata')) fixedProviderRespond(503,['error'=>'temporarily_busy']);
$result=radioReadFixedProvider($sources[$id]);
if ($result===null) fixedProviderRespond(502,['error'=>'upstream_unavailable']);
radioWriteBucket($file,$key,['expires'=>time()+($id==='arrow'?8:30),'result'=>$result]);
fixedProviderRespond(200,$result);
