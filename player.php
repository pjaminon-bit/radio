<?php
declare(strict_types=1);
require_once '/opt/radio/storage.php';
require_once '/opt/radio/seo.php';
header('Cache-Control: private, no-cache, max-age=0, must-revalidate');
$path=explode('?',$_SERVER['REQUEST_URI'] ?? '/',2)[0];
if (in_array($path,['/radio.html','/player.php'],true) ||
    ($path!=='/' && str_ends_with($path,'/') && isset(SEO_PAGES[rtrim($path,'/')]))) {
    $target=in_array($path,['/radio.html','/player.php'],true)?'/':rtrim($path,'/');
    $query=$_SERVER['QUERY_STRING'] ?? '';
    header('Location: '.$target.($query===''?'':'?'.$query),true,301);
    exit;
}
try {
    $state=is_file(CATALOG_DB)?readCatalog():[
        'revision'=>0,'catalog'=>json_decode(file_get_contents('/opt/radio/defaults.json'),true,64,JSON_THROW_ON_ERROR)
    ];
    $catalog=$state['catalog']; $brand=radioBrand($catalog);
    $pages=[];
    if (!in_array($path,['/robots.txt','/radio-manifest.json'],true)) {
        $pages=seoPages($catalog);
        // Only sitemap needs all station records; ordinary pages need at most one.
        if ($path==='/sitemap.xml') $pages+=seoStationPages($pages,$brand);
        elseif (str_starts_with($path,'/radio/')) $pages+=seoStationPages($pages,$brand,rtrim($path,'/'));
    }
    if ($path!=='/' && str_ends_with($path,'/') && isset($pages[rtrim($path,'/')])) {
        $query=$_SERVER['QUERY_STRING'] ?? '';
        header('Location: '.rtrim($path,'/').($query===''?'':'?'.$query),true,301);
        exit;
    }
    $indexable=brandIndexable($brand,$_SERVER['HTTP_HOST'] ?? '');
    if (!$indexable || (isset($pages[$path]) && !($pages[$path]['indexable'] ?? true))) header('X-Robots-Tag: noindex, follow');
    if ($path==='/robots.txt') {
        header('Content-Type: text/plain; charset=utf-8');
        // Crawlers must be allowed to read noindex on the technical host.
        echo "User-agent: *\nAllow: /\n";
        if ($indexable) echo "Sitemap: ".$brand['publicOrigin']."/sitemap.xml\n";
        return;
    }
    if ($path==='/radio-manifest.json') {
        header('Content-Type: application/manifest+json; charset=utf-8');
        $manifest=json_decode(file_get_contents(__DIR__.'/radio-manifest.json'),true,32,JSON_THROW_ON_ERROR);
        echo json_encode(brandManifest($brand,$manifest),ENCODE); return;
    }
    if ($path==='/sitemap.xml') {
        header('Content-Type: application/xml; charset=utf-8');
        echo seoSitemap($pages,$brand); return;
    }
    header('Content-Type: text/html; charset=utf-8');
    if (!isset($pages[$path])) {
        http_response_code(404); header('X-Robots-Tag: noindex');
        echo '<!doctype html><html lang="nl"><meta charset="utf-8"><title>Radiozender niet beschikbaar | '.seoEscape($brand['name']).'</title><h1>Radiozender niet beschikbaar</h1><p>Deze zender of zendergroep is momenteel niet beschikbaar. <a href="/">Bekijk alle radiozenders</a>.</p></html>';
        return;
    }
    // Literal replacements in the generated template; user text is never evaluated.
    $head=seoHead($pages[$path],$path,$brand,seoBreadcrumbs($pages,$path));
    // Ownership verification may precede launch, but only on the configured host.
    if ($path==='/' && strtolower($_SERVER['HTTP_HOST'] ?? '')===parse_url($brand['publicOrigin'],PHP_URL_HOST)) {
        foreach (['googleVerification'=>'google-site-verification','bingVerification'=>'msvalidate.01'] as $key=>$meta) {
            if ($brand[$key]!=='') $head.='<meta name="'.$meta.'" content="'.seoEscape($brand[$key]).'">';
        }
    }
    $content=seoContent($pages,$path);
    // The player requests only the SEO fragment, never a second audio/player shell.
    // The ordinary URL remains the server-rendered, crawlable HTML document.
    if (($_GET['radio-view'] ?? null)==='1') {
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: private, no-store');
        header('X-Robots-Tag: noindex, follow');
        echo json_encode([
            'path'=>$path,
            'head'=>$head,
            'content'=>$content
        ],ENCODE|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);
        return;
    }
    $html=file_get_contents(__DIR__.'/radio.html');
    if ($html===false) throw new RuntimeException('Template');
    if ($state['revision']) {
        $christmasEnabled=$catalog['settings']['christmasEnabled'] ?? false;
        $catalog['stations']=array_values(array_filter($catalog['stations'],fn($s)=>empty($s['hidden']) && ($christmasEnabled || empty($s['christmas']))));
        foreach ($catalog['stations'] as &$publicStation) unset($publicStation['seoText'],$publicStation['seoTitle'],$publicStation['seoDescription'],$publicStation['genres']);
        unset($publicStation);
        unset($catalog['settings']['seo'],$catalog['settings']['branding']);
        $json=json_encode($catalog,ENCODE|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);
        $start=strpos($html,'const radioCatalog = null;');
        $end=$start===false?false:strpos($html,'/* End of bundled station catalog */',$start);
        $after=$end===false?false:strpos($html,"\n",$end);
        if ($start===false || $end===false || $after===false) throw new RuntimeException('Template');
        $html=substr($html,0,$start).'const radioCatalog = '.$json.";\nconst stations = radioCatalog.stations;".substr($html,$after);
    }
    $html=str_replace('<title>radio.</title>',$head,$html,$headCount);
    $html=str_replace('<!-- radio:seo-content -->',$content,$html,$bodyCount);
    if (isset($pages[$path]['station'])) {
        $html=str_replace('<h1 id="stationTitle"></h1>','<h1 id="stationTitle">'.seoEscape($pages[$path]['station']['name']).'</h1>',$html);
    }
    if ($headCount!==1 || $bodyCount!==1) throw new RuntimeException('SEO template');
    // Fixed template markers, escaped once. No user-provided HTML.
    $name=seoEscape($brand['name']);
    $favicon=seoEscape($brand['favicon']!==''?$brand['favicon']:'/android-chrome-192x192.png');
    $apple=seoEscape(brandAppleIcon($brand));
    $logo=$brand['logo']===''?'<span class="brand-dot"></span>':'<img class="brand-logo" src="'.seoEscape($brand['logo']).'" alt="" width="32" height="32">';
    $brandNameMarkup=$name;
    if (radioDirectIdentity($brand)) {
        $html=str_replace('<html lang="nl">','<html lang="nl" data-radio-brand="radiodirect">',$html);
        $html=str_replace('content="#080a0f"','content="#081525"',$html);
        $logo=radioDirectMark();
        $brandNameMarkup='Radio<span class="rd-direct">Direct</span>';
    }
    // Public privacy disclosures are plain text. Empty fields remain omitted.
    $privacy='';
    foreach (['privacyController'=>'Verantwoordelijke','privacyContact'=>'Contact','privacyLogs'=>'Serverlogs en doeleinden',
        'privacyRetention'=>'Bewaartermijnen','privacyDetails'=>'Aanvullende privacyinformatie'] as $key=>$label) {
        if (trim($brand[$key])==='') continue;
        $value=seoEscape($brand[$key]);
        $privacy.='<h3>'.seoEscape($label).'</h3><p>'.($key==='privacyContact'
            ? '<a href="mailto:'.$value.'">'.$value.'</a>' : nl2br($value,false)).'</p>';
    }
    $privacy.='<h3>Je privacyrechten</h3><p>Afhankelijk van de verwerking kun je onder meer inzage, correctie, verwijdering, beperking, bezwaar of overdracht vragen. Je kunt ook een klacht indienen bij de <a href="https://autoriteitpersoonsgegevens.nl/">Autoriteit Persoonsgegevens</a>.</p>';
    $replacements=[
        '<!-- radio:privacy-contact -->'=>$privacy,
        '<!-- radio:brand-mark --><span class="brand-dot"></span>'=>$logo,
        '<!-- radio:brand-name -->radio.'=>$brandNameMarkup,
        '<!-- radio:install-name -->Installeer radio.'=>'Installeer '.seoEscape(brandAppName($brand)),
        'href="/android-chrome-192x192.png" data-brand-favicon=""'=>'href="'.$favicon.'" data-brand-favicon="'.($brand['favicon']!==''?'fixed':'').'"',
        'href="/apple-touch-icon.png"'=>'href="'.$apple.'"',
        'name="apple-mobile-web-app-title" content="radio."'=>'name="apple-mobile-web-app-title" content="'.seoEscape(brandShortName($brand)).'"',
        '<!-- radio:brand-meta -->'=>'<meta name="radio-brand" content="'.$name.'"><meta name="radio-app-name" content="'.seoEscape(brandAppName($brand)).'">'
    ];
    echo strtr($html,$replacements);
} catch (Throwable $e) {
    error_log('Radio: catalogus kon niet worden geladen.');
    http_response_code(503); header('Content-Type: text/plain; charset=utf-8');
    echo 'Radio is tijdelijk niet beschikbaar.';
}
