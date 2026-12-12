<?php
declare(strict_types=1);
const BRAND_DEFAULTS = [
    'name'=>'radio.',
    'publicOrigin'=>'https://radio.holox.nl',
    'indexable'=>false,
    'googleVerification'=>'',
    'bingVerification'=>'',
    'homeTitle'=>'',
    'logo'=>'',
    'favicon'=>'',
    'socialImage'=>'',
    'appName'=>'',
    'appShortName'=>'',
    'icon192'=>'',
    'icon512'=>''
];
function radioBrand(array $catalog): array {
    return array_replace(BRAND_DEFAULTS,$catalog['settings']['branding'] ?? []);
}
// A configured public URL is a bare HTTPS DNS origin, never a request header.
function validPublicOrigin(mixed $value): bool {
    return is_string($value) && strlen($value)<=261 &&
        preg_match('~^https://(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$~D',$value)===1;
}
function brandAsset(mixed $value): bool {
    return is_string($value) && ($value==='' ||
        preg_match('~^/(?:apple-touch-icon\.png|android-chrome-(?:192x192|512x512)\.png|assets/radio/[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)*\.(?:png|svg|webp|jpg|jpeg|ico))$~D',$value)===1 ||
        (strlen($value)<=2048 && filter_var($value,FILTER_VALIDATE_URL)!==false &&
         (parse_url($value,PHP_URL_SCHEME)==='https') && parse_url($value,PHP_URL_HOST) &&
         parse_url($value,PHP_URL_USER)===null && parse_url($value,PHP_URL_PASS)===null &&
         !preg_match('/[\x00-\x20\x7f\\\\]/',$value)));
}
function brandAssetUrl(array $brand,string $key,string $fallback=''): string {
    $value=$brand[$key]!==''?$brand[$key]:$fallback;
    return str_starts_with($value,'/')?$brand['publicOrigin'].$value:$value;
}
function brandText(string $text,array $brand): string {
    return str_replace('{brand}',$brand['name'],$text);
}
function brandAppName(array $brand): string {
    return $brand['appName']!==''?$brand['appName']:$brand['name'];
}
function brandShortName(array $brand): string {
    return $brand['appShortName']!==''?$brand['appShortName']:$brand['name'];
}
// Host must be preserved by the trusted proxy. Do not trust X-Forwarded-Host,
// CF headers or the arbitrary incoming Host as a source of canonical URLs.
function brandIndexable(array $brand,string $host): bool {
    return $brand['indexable'] && strtolower($host)===parse_url($brand['publicOrigin'],PHP_URL_HOST);
}
function brandManifest(array $brand,array $manifest): array {
    $manifest['name']=brandAppName($brand);
    $manifest['short_name']=brandShortName($brand);
    foreach ($manifest['icons'] as &$icon) {
        $key=$icon['sizes']==='192x192'?'icon192':'icon512';
        if ($brand[$key]!=='') {
            $icon['src']=$brand[$key];
            // The browser determines the image MIME type; do not claim PNG
            // when the CMS provides another format.
            unset($icon['type']);
        }
    }
    unset($icon);
    return $manifest;
}
