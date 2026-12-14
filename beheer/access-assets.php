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
if ($asset===null) radioAccessDeny(404);
if (!in_array($_SERVER['REQUEST_METHOD']??'',['GET','HEAD'],true)) radioAccessDeny(405);
header('Cache-Control: private, no-store');
header('Content-Type: '.$asset[1]);
header('X-Robots-Tag: noindex, nofollow');
if ($_SERVER['REQUEST_METHOD']==='GET') readfile(__DIR__.'/'.$asset[0]);
