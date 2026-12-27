<?php
declare(strict_types=1);
require_once '/opt/radio/storage.php';
require_once '/opt/radio/seo.php';
require_once '/opt/radio/seo-indexing.php';
require_once '/opt/radio/player-security.php';
require_once '/opt/radio/analytics.php';
header('Cache-Control: private, no-cache, max-age=0, must-revalidate');
$path=explode('?',$_SERVER['REQUEST_URI'] ?? '/',2)[0];
// Known historical directory URLs share the homepage as their replacement.
$legacyDirectory=in_array($path,['/radio.html','/player.php','/radio-stations','/radio-stations/'],true);
try {
    $state=is_file(CATALOG_DB)?readCatalog():[
        'revision'=>0,'catalog'=>json_decode(file_get_contents('/opt/radio/defaults.json'),true,64,JSON_THROW_ON_ERROR)
    ];
    $catalog=$state['catalog']; $brand=radioBrand($catalog);
    if ($path===SEO_INDEX_KEY_PATH) {
        header('Content-Type: text/plain; charset=utf-8');
        header('X-Robots-Tag: noindex');
        $key=getenv('RADIO_INDEXNOW_KEY');
        if (!seoIndexEnabled($brand) || !brandIndexable($brand,$_SERVER['HTTP_HOST']??'') ||
            !seoIndexKeyValid($key) || !in_array($_SERVER['REQUEST_METHOD']??'',['GET','HEAD'],true)) {
            http_response_code(404); return;
        }
        echo $key; return;
    }
    if ($legacyDirectory) {
        $target='/';
        $query=$_SERVER['QUERY_STRING'] ?? '';
        $publicHost=parse_url($brand['publicOrigin'],PHP_URL_HOST);
        // Combine the legacy path and public www redirects in one hop.
        // On prelaunch, technical, fragment and unrecognized hosts stay relative.
        if ($brand['indexable'] && validPublicOrigin($brand['publicOrigin']) &&
            !str_starts_with($publicHost,'www.') &&
            strtolower($_SERVER['HTTP_HOST'] ?? '')==='www.'.$publicHost &&
            in_array($_SERVER['REQUEST_METHOD'] ?? '', ['GET','HEAD'],true) &&
            ($_GET['radio-view'] ?? null)!=='1') {
            $target=$brand['publicOrigin'].'/';
        }
        // Never put raw whitespace/control characters into a Location header.
        if (preg_match('/[\\x00-\\x20\\x7f]/',$query)) $query='';
        header('Location: '.$target.($query===''?'':'?'.$query),true,301);
        exit;
    }
    // Resolve the effective flag once per request: catalogue, SEO, sitemap
    // and fragment responses agree even at midnight. Keep CMS dates private.
    $now=new DateTimeImmutable('now',new DateTimeZone('Europe/Amsterdam'));
    $catalog['settings']['christmasEnabled']=radioChristmasAvailable($catalog['settings'],$now);
    $carnivalTabAvailable=radioCarnivalAvailable($catalog['settings'],$now);
    unset($catalog['settings']['christmasSchedule']);
    $pages=[];
    if (!in_array($path,['/robots.txt','/radio-manifest.json'],true)) {
        $pages=seoPages($catalog,$now);
        // Only sitemap needs all station records; ordinary pages need at most one.
        if ($path==='/sitemap.xml') $pages+=seoStationPages($pages,$brand);
        elseif (str_starts_with($path,'/radio/')) $pages+=seoStationPages($pages,$brand,rtrim($path,'/'));
    }
    // The known public www alias may reach this application through a separate
    // reverse proxy. Consolidate only published public GET/HEAD routes; do not
    // redirect the technical host, admin/API endpoints, or private fragments.
    $publicPath=$path==='/'?'/':rtrim($path,'/');
    $publicHost=parse_url($brand['publicOrigin'],PHP_URL_HOST);
    $query=$_SERVER['QUERY_STRING'] ?? '';
    if ($brand['indexable'] && validPublicOrigin($brand['publicOrigin']) &&
        !str_starts_with($publicHost,'www.') &&
        strtolower($_SERVER['HTTP_HOST'] ?? '')==='www.'.$publicHost &&
        in_array($_SERVER['REQUEST_METHOD'] ?? '', ['GET','HEAD'],true) &&
        ($_GET['radio-view'] ?? null)!=='1' &&
        (isset($pages[$publicPath]) || in_array($path,['/robots.txt','/sitemap.xml'],true)) &&
        !preg_match('/[\\x00-\\x20\\x7f]/',$query)) {
        header('Location: '.$brand['publicOrigin'].$publicPath.($query===''?'':'?'.$query),true,301);
        exit;
    }
    if ($path!=='/' && str_ends_with($path,'/') && isset($pages[rtrim($path,'/')])) {
        $query=$_SERVER['QUERY_STRING'] ?? '';
        header('Location: '.rtrim($path,'/').($query===''?'':'?'.$query),true,301);
        exit;
    }
    $indexable=brandIndexable($brand,$_SERVER['HTTP_HOST'] ?? '');
    $isFragment=($_GET['radio-view'] ?? null)==='1';
    if (!$indexable || (isset($pages[$path]) && ($isFragment || !($pages[$path]['indexable'] ?? true)))) header('X-Robots-Tag: noindex, follow');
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
        echo seoSitemap($pages,$brand,seoIndexSitemapDates($pages,$brand,$indexable)); return;
    }
    header('Content-Type: text/html; charset=utf-8');
    // Keep nonce-bearing HTML out of shared/ordinary HTTP caches. The
    // service worker deliberately stores its own complete offline response.
    header('Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate');
    $nonce=base64_encode(random_bytes(24));
    radioPlayerCspHeaders($nonce);
    if (!isset($pages[$path])) {
        http_response_code(404); header('X-Robots-Tag: noindex');
        echo radioInfoDocument($brand,'<title>Pagina niet beschikbaar | '.seoEscape($brand['name']).'</title><meta name="robots" content="noindex">','Pagina niet beschikbaar','<p>Deze pagina of zender is momenteel niet beschikbaar. <a href="/">Bekijk alle radiozenders</a>.</p>');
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
    if (!empty($pages[$path]['info'])) {
        $template=file_get_contents(__DIR__.'/radio.html');
        if ($template===false) throw new RuntimeException('Template');
        $info=radioInfoDocument($brand,$head,$pages[$path]['heading'],radioPublicInfo($pages[$path],$path,$brand,$template));
        radioServerTrafficRecord($_SERVER['REQUEST_METHOD'] ?? '',$_SERVER['HTTP_HOST'] ?? '',$isFragment);
        echo str_replace('</body>',radioAnalyticsMarkup().'</body>',radioAnalyticsPrivacy($info));
        return;
    }
    $content=seoContent($pages,$path);
    $hitlistLinks=seoHitlistLinks($pages,$path);
    // The player requests only the SEO fragment, never a second audio/player shell.
    // The ordinary URL remains the server-rendered, crawlable HTML document.
    if ($isFragment) {
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: private, no-store');
        header('X-Robots-Tag: noindex, follow');
        echo json_encode([
            'path'=>$path,
            'head'=>$head,
            'content'=>$content,
            'hitlistLinks'=>$hitlistLinks
        ],ENCODE|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);
        return;
    }
    $html=file_get_contents(__DIR__.'/radio.html');
    if ($html===false) throw new RuntimeException('Template');
    // Only the trusted template is modified, before catalog/user data is inserted.
    $html=radioNonceScripts($html,$nonce);
    $availableStations=array_values(array_filter($catalog['stations'],fn($s)=>radioCarnivalStationAvailable($s,$catalog['settings'],$now) && ($catalog['settings']['christmasEnabled'] || empty($s['christmas']))));
    $hasCarnivalStation=(bool)array_filter($availableStations,fn($s)=>!empty($s['carnival']));
    if ($state['revision'] || $hasCarnivalStation || $carnivalTabAvailable) {
        $catalog['stations']=$availableStations;
        $catalog['settings']['carnivalTabEnabled']=$carnivalTabAvailable && $hasCarnivalStation;
        unset($catalog['settings']['carnivalSchedule'],$catalog['settings']['carnivalMode'],$catalog['settings']['carnivalEnabled']);
        foreach ($catalog['stations'] as &$publicStation) unset($publicStation['seoText'],$publicStation['seoTitle'],$publicStation['seoDescription'],$publicStation['genres']);
        unset($publicStation);
        unset($catalog['settings']['seo'],$catalog['settings']['branding'],$catalog['settings']['hitlistPromotions']);
        $json=json_encode($catalog,ENCODE|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);
        $start=strpos($html,'const radioCatalog = null;');
        $end=$start===false?false:strpos($html,'/* End of bundled station catalog */',$start);
        $after=$end===false?false:strpos($html,"\n",$end);
        if ($start===false || $end===false || $after===false) throw new RuntimeException('Template');
        $html=substr($html,0,$start).'const radioCatalog = '.$json.";\nconst stations = radioCatalog.stations;".substr($html,$after);
    }
    $html=str_replace('<title>radio.</title>',$head,$html,$headCount);
    $html=str_replace('<!-- radio:seo-content -->',$content,$html,$bodyCount);
    $html=str_replace('<!-- radio:hitlist-banner -->',seoHitlistBanner($hitlistLinks),$html,$bannerCount);
    // Give the raw HTML the same initial identity as the player without a saved station.
    // The existing route-specific SEO heading and client-side station selection are unchanged.
    $playerHeading=$pages[$path]['station']['name'] ?? $brand['name'];
    $html=str_replace('<h1 id="stationTitle"></h1>','<h1 id="stationTitle">'.seoEscape($playerHeading).'</h1>',$html,$headingCount);
    if ($headCount!==1 || $bodyCount!==1 || $bannerCount!==1 || $headingCount!==1) throw new RuntimeException('SEO template');
    // Fixed template markers, escaped once. No user-provided HTML.
    $name=seoEscape($brand['name']);
    $favicon=seoEscape($brand['favicon']!==''?$brand['favicon']:'/android-chrome-192x192.png');
    $apple=seoEscape(brandAppleIcon($brand));
    $logo=$brand['logo']===''?'<span class="brand-dot"></span>':'<img class="brand-logo" src="'.seoEscape($brand['logo']).'" alt="" width="32" height="32">';
    $brandNameMarkup=$name;
    if (radioDirectIdentity($brand)) {
        $html=str_replace('<html lang="nl">','<html lang="nl" data-radio-brand="radiodirect">',$html);
        $html=str_replace('content="#080a0f"','content="#081525"',$html);
        $logo='';
        $brandNameMarkup=radioDirectWordmark('light').radioDirectWordmark('dark');
    }
    $privacy=radioPrivacyDisclosure($brand);
    $replacements=[
        '<!-- radio:privacy-contact -->'=>$privacy,
        '<!-- radio:year -->2026'=>gmdate('Y'),
        '<!-- radio:footer-brand -->radio.'=>$name,
        '<!-- radio:report-contact --><a id="radioReportLink" class="radio-privacy-link" href="/contact" target="_blank" rel="noopener noreferrer">Probleem melden</a>'=>radioPrivacyEmail($brand['privacyContact']) && $brand['privacyContact']!==''?'<a id="radioReportLink" class="radio-privacy-link" href="/contact" target="_blank" rel="noopener noreferrer" data-contact="'.seoEscape($brand['privacyContact']).'">Probleem melden</a>':'<a id="radioReportLink" class="radio-privacy-link" href="/contact" target="_blank" rel="noopener noreferrer">Probleem melden</a>',
        '<!-- radio:brand-mark --><span class="brand-dot"></span>'=>$logo,
        '<!-- radio:brand-name -->radio.'=>$brandNameMarkup,
        '<!-- radio:install-name -->Installeer radio.'=>'Installeer '.seoEscape(brandAppName($brand)),
        'href="/android-chrome-192x192.png" data-brand-favicon=""'=>'href="'.$favicon.'" data-brand-favicon="'.($brand['favicon']!==''?'fixed':'').'"',
        'href="/apple-touch-icon.png"'=>'href="'.$apple.'"',
        'name="apple-mobile-web-app-title" content="radio."'=>'name="apple-mobile-web-app-title" content="'.seoEscape(brandShortName($brand)).'"',
        '<!-- radio:brand-meta -->'=>'<meta name="radio-brand" content="'.$name.'"><meta name="radio-app-name" content="'.seoEscape(brandAppName($brand)).'">'
    ];
    radioServerTrafficRecord($_SERVER['REQUEST_METHOD'] ?? '',$_SERVER['HTTP_HOST'] ?? '',$isFragment);
    echo str_replace('</body>',radioAnalyticsMarkup().'</body>',radioAnalyticsPrivacy(strtr($html,$replacements)));
} catch (Throwable $e) {
    error_log('Radio: catalogus kon niet worden geladen.');
    http_response_code(503); header('Content-Type: text/plain; charset=utf-8');
    echo 'Radio is tijdelijk niet beschikbaar.';
}
