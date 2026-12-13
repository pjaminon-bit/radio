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
    'icon512'=>'',
    'privacyController'=>'',
    'privacyContact'=>'',
    'privacyLogs'=>'',
    'privacyRetention'=>'',
    'privacyDetails'=>''
];
const RADIODIRECT_ASSETS = '/assets/radio/radiodirect-v1/';
const RADIODIRECT_PRESET = [
    'name'=>'RadioDirect',
    'logo'=>RADIODIRECT_ASSETS.'mark.svg',
    'favicon'=>RADIODIRECT_ASSETS.'favicon.svg',
    'socialImage'=>RADIODIRECT_ASSETS.'social-1200x630.png',
    'appName'=>'RadioDirect',
    'appShortName'=>'RadioDirect',
    'icon192'=>RADIODIRECT_ASSETS.'icon-192.png',
    'icon512'=>RADIODIRECT_ASSETS.'icon-512.png'
];
function radioDirectIdentity(array $brand): bool {
    return $brand['name']===RADIODIRECT_PRESET['name'] && $brand['logo']===RADIODIRECT_PRESET['logo'];
}
function brandAppleIcon(array $brand): string {
    return $brand['icon192']===RADIODIRECT_PRESET['icon192'] ? RADIODIRECT_ASSETS.'icon-180.png'
        : ($brand['icon192']!==''?$brand['icon192']:'/apple-touch-icon.png');
}
function radioDirectMark(): string {
    return '<svg class="rd-mark" viewBox="0 0 40 40" fill="currentColor" aria-hidden="true" focusable="false">'
        .'<rect x="2" y="14" width="4" height="12" rx="2"/><rect x="10" y="9" width="4" height="22" rx="2"/>'
        .'<rect x="18" y="4" width="4" height="32" rx="2"/><rect x="26" y="9" width="4" height="22" rx="2"/>'
        .'<rect x="34" y="14" width="4" height="12" rx="2"/></svg>';
}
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
    if (radioDirectIdentity($brand)) {
        $manifest['theme_color']='#0B1F3B';
        $manifest['background_color']='#0B1F3B';
        foreach ([192,512] as $size) {
            $key='icon'.$size;
            if ($brand[$key]===RADIODIRECT_PRESET[$key]) $manifest['icons'][]=[
                'src'=>RADIODIRECT_ASSETS.'maskable-'.$size.'.png','sizes'=>$size.'x'.$size,
                'type'=>'image/png','purpose'=>'maskable'
            ];
        }
    }
    return $manifest;
}


// Only deliberately published contact details are exposed. Unconfigured
// installations retain the existing technical hostname, not a fictional email.
function radioPrivacyEmail(mixed $value): bool {
    return is_string($value) && strlen($value)<=254 && ($value==='' ||
        (filter_var($value,FILTER_VALIDATE_EMAIL)!==false && !preg_match('/[^a-zA-Z0-9._+@-]/',$value)));
}
function radioUpstreamUserAgent(): string {
    static $agent;
    if ($agent!==null) return $agent;
    $brand=BRAND_DEFAULTS;
    try {
        require_once __DIR__.'/storage.php';
        if (is_file(CATALOG_DB)) $brand=radioBrand(readCatalog()['catalog']);
    } catch (Throwable $e) { /* Artwork remains independent of CMS availability. */ }
    $origin=validPublicOrigin($brand['publicOrigin'])?$brand['publicOrigin']:BRAND_DEFAULTS['publicOrigin'];
    $contact=radioPrivacyEmail($brand['privacyContact'])?$brand['privacyContact']:'';
    return $agent='RadioPlayer/2.0 ('.$origin.'/'.($contact!==''?'; contact: '.$contact:'').')';
}
