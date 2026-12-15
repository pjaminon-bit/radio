<?php
declare(strict_types=1);
require_once '/opt/radio/admin-access.php';
radioRequireAccess();
$path=explode('?',$_SERVER['REQUEST_URI']??'',2)[0];
$asset=match($path) {
    '/beheer/beheer.js'=>['beheer.js','application/javascript; charset=utf-8'],
    '/beheer/beheer.css'=>['beheer.css','text/css; charset=utf-8'],
    default=>null,
};
// Serve only bundled station logos and fixed CMS brand previews. Never fetch
// external URLs or use an unrestricted request path as a filesystem path.
if ($asset===null && preg_match('~^/beheer(/assets/radio/(?:logos/(?:themes/)?[a-zA-Z0-9_-]+\.(?:png|svg)|radiodirect-v1/(?:icon-192\.png|wordmark-(?:light|dark)\.svg)))$~D',$path,$matches)) {
    $asset=['..'.$matches[1],str_ends_with($matches[1],'.svg')?'image/svg+xml':'image/png'];
}
if ($asset===null || !is_file(__DIR__.'/'.$asset[0])) radioAccessDeny(404);
if (!in_array($_SERVER['REQUEST_METHOD']??'',['GET','HEAD'],true)) radioAccessDeny(405);
header('Cache-Control: private, no-store');
header('Content-Type: '.$asset[1]);
header('X-Robots-Tag: noindex, nofollow');
if ($_SERVER['REQUEST_METHOD']==='GET') readfile(__DIR__.'/'.$asset[0]);
