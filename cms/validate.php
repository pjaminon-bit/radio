<?php
declare(strict_types=1);
require_once __DIR__.'/seo.php';
function check(bool $valid, string $message): void {
    if (!$valid) throw new InvalidArgumentException($message);
}
function shortText(mixed $v, int $max = 160): bool {
    return is_string($v) && trim($v) !== '' && strlen($v) <= $max && !preg_match('/[\x00-\x1f\x7f]/', $v);
}
function httpsUrl(mixed $url): bool {
    if (!shortText($url, 2048) || !filter_var($url, FILTER_VALIDATE_URL)) return false;
    $parts = parse_url($url);
    return ($parts['scheme'] ?? '') === 'https' && isset($parts['host']) &&
        !isset($parts['user']) && !isset($parts['pass']) && !str_contains($url, '\\');
}
function provider(mixed $provider, bool $program): void {
    $fields = $program
        ? ['npo-mini'=>'channel','npo-live'=>'url','npo5-home'=>'url','talpa-home'=>'url','mediahuis-home'=>'url','bnr'=>'url']
        : ['npo-mini'=>'channel','triton'=>'mount','triton-track'=>'mount','dpg'=>'url','arrow'=>'url','be'=>'station'];
    check(is_array($provider) && is_string($provider['type'] ?? null), 'De bron mist een type.');
    $key = $fields[$provider['type']] ?? null;
    check($key !== null && array_key_exists($key, $provider) && count($provider) === 2, 'Controleer het type en de velden van de bron.');
    $v = $provider[$key];
    check($key === 'url' ? httpsUrl($v) : (is_string($v) && preg_match('/^[a-zA-Z0-9._-]{1,120}$/D',$v) === 1), 'Ongeldige bronwaarde.');
}
function validateCatalog(mixed $catalog): array {
    check(is_array($catalog) && !array_diff(array_keys($catalog), ['stations','settings']), 'Catalogus ontbreekt of bevat onbekende velden.');
    $stations = $catalog['stations'] ?? null;
    $settings = $catalog['settings'] ?? null;
    check(is_array($stations) && array_is_list($stations) && count($stations) >= 1 && count($stations) <= 1000, 'Gebruik 1 tot 1000 zenders.');
    $ids = []; $visible = []; $streams=[];
    foreach ($stations as &$s) {
        check(is_array($s) && !array_diff(array_keys($s), ['id','name','country','mark','logo','stream','accent','rgb','metadata','program','noise','preRollTrackGuardSeconds','province','hidden','christmas','carnival','carnivalSeasonal','seoText','genres','seoTitle','seoDescription']), 'Onbekend zenderveld.');
        $id = $s['id'] ?? null;
        check(is_string($id) && preg_match('/^[a-z0-9][a-z0-9_-]{0,63}$/D',$id) && !isset($ids[$id]), 'Elke zender heeft een unieke ID nodig met kleine letters, cijfers, _ of -.');
        $ids[$id] = true;
        check(shortText($s['name'] ?? null) && shortText($s['mark'] ?? null,24), "$id: naam en logotekst zijn verplicht.");
        check(in_array($s['country'] ?? null, ['NL','LOCAL_NL','BE'],true), "$id: onbekende zendergroep.");
        check(httpsUrl($s['stream'] ?? null), "$id: gebruik een HTTPS-stream.");
        $logo = $s['logo'] ?? '';
        check(is_string($logo) && ($logo === '' || httpsUrl($logo) || preg_match('#^/assets/radio/logos/(?:themes/)?[a-zA-Z0-9_-]+\.(?:png|svg)$#D',$logo)), "$id: ongeldig logo.");
        check(is_string($s['accent'] ?? null) && preg_match('/^#[a-f0-9]{6}$/iD',$s['accent']), "$id: ongeldige accentkleur.");
        $rgb = $s['rgb'] ?? '';
        check(is_string($rgb) && preg_match('/^[0-9]{1,3}(,[0-9]{1,3}){2}$/D',$rgb) && max(array_map('intval',explode(',',$rgb))) <= 255, "$id: gebruik drie RGB-waarden van 0 tot 255.");
        if (array_key_exists('genres',$s)) {
            $genres=$s['genres']; $allowed=seoGenreLabels();
            check(is_array($genres) && array_is_list($genres) && count($genres)<=count($allowed), "$id: ongeldige genres.");
            foreach ($genres as $genre) check(is_string($genre) && isset($allowed[$genre]), "$id: onbekend genre.");
            check(count(array_unique($genres))===count($genres), "$id: dubbele genres.");
        }
        foreach (['seoTitle'=>160,'seoDescription'=>400] as $key=>$limit) {
            if (array_key_exists($key,$s)) {
                $v=$s[$key];
                check(is_string($v) && ($v==='' || (shortText($v,$limit) && preg_match('//u',$v)===1)), "$id: ongeldig SEO-veld $key.");
            }
        }
        if (array_key_exists('seoText',$s)) {
            $v=$s['seoText'];
            check(is_string($v) && strlen($v)<=4000 && preg_match('//u',$v)===1 &&
                !preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/',$v), "$id: ongeldige SEO-tekst.");
        }
        if (isset($s['province'])) check(shortText($s['province']), "$id: ongeldige provincie.");
        if (isset($s['preRollTrackGuardSeconds'])) check(is_int($s['preRollTrackGuardSeconds']) && $s['preRollTrackGuardSeconds'] >= 0 && $s['preRollTrackGuardSeconds'] <= 600, "$id: gebruik 0 tot 600 seconden.");
        if (isset($s['metadata'])) {
            check(is_array($s['metadata']) && array_is_list($s['metadata']) && count($s['metadata']) <= 16, "$id: metadata moet een lijst zijn.");
            foreach ($s['metadata'] as $p) provider($p,false);
        }
        if (isset($s['program'])) provider($s['program'], true);
        if (isset($s['noise'])) {
            check(is_array($s['noise']) && array_is_list($s['noise']) && count($s['noise']) <= 100, "$id: ongeldige lijst met filterwoorden.");
            foreach ($s['noise'] as $word) check(shortText($word), "$id: ongeldig filterwoord.");
        }
        check(!array_key_exists('hidden',$s) || is_bool($s['hidden']), "$id: ongeldige zichtbaarheid.");
        check(!array_key_exists('christmas',$s) || is_bool($s['christmas']), "$id: ongeldige kerstzenderinstelling.");
        check(empty($s['christmas']) || in_array($s['country'],['NL','BE'],true), "$id: kerstzenders horen bij Nederland of België.");
        foreach (['carnival','carnivalSeasonal'] as $key) check(!array_key_exists($key,$s) || is_bool($s[$key]), "$id: ongeldige carnavalszenderinstelling.");
        check(empty($s['carnival']) || (in_array($s['country'],['NL','BE'],true) && empty($s['christmas'])), "$id: carnavalszenders horen bij Nederland of België en niet bij Kerst.");
        check(empty($s['carnivalSeasonal']) || !empty($s['carnival']), "$id: een seizoenszender moet een carnavalszender zijn.");
        // Do not publish a second entry for the same Carnaval stream.
        $streamKey=$s['stream'];
        if (array_key_exists($streamKey,$streams)) check(empty($s['carnival'])&&!$streams[$streamKey], "$id: deze carnavalsstream bestaat al.");
        $streams[$streamKey]=!empty($s['carnival']);
        // A normal default station must always remain available.
        if (empty($s['hidden']) && empty($s['christmas']) && empty($s['carnival'])) $visible[$id] = true;
    }
    unset($s);
    check(is_array($settings) && !array_diff(array_keys($settings), ['defaultStation','showThemes','disabledMenu','christmasEnabled','christmasSchedule','carnivalEnabled','carnivalMode','carnivalSchedule','hitlistPromotions','seo','branding']) && is_string($settings['defaultStation'] ?? null) && isset($visible[$settings['defaultStation']]), 'Kies een zichtbare standaardzender die geen seizoenszender is.');
    check(is_bool($settings['showThemes'] ?? null), 'Kies of themakanalen standaard zichtbaar zijn.');
    check(!array_key_exists('christmasEnabled',$settings) || is_bool($settings['christmasEnabled']), 'Ongeldige globale kerstinstelling.');
    // Older restored catalogues remain exact except for this explicit off
    // value. This prevents a restore from silently reimporting new channels.
    $result = ['defaultStation'=>$settings['defaultStation'], 'showThemes'=>$settings['showThemes'],
        'christmasEnabled'=>$settings['christmasEnabled'] ?? false];
    if (array_key_exists('carnivalEnabled',$settings)) {
        check(is_bool($settings['carnivalEnabled']), 'Ongeldige globale carnavalsinstelling.');
        $result['carnivalEnabled']=$settings['carnivalEnabled'];
    }
    if (array_key_exists('carnivalMode',$settings)) {
        check(in_array($settings['carnivalMode'],['auto','on','off'],true), 'Kies automatisch, aan of uit voor Carnaval.');
        $result['carnivalMode']=$settings['carnivalMode'];
    }
    if (array_key_exists('carnivalSchedule',$settings)) {
        check(radioValidCarnivalSchedule($settings['carnivalSchedule']), 'Kies geldige begin- en einddatums voor Carnaval.');
        $result['carnivalSchedule']=$settings['carnivalSchedule'];
    }
    if (array_key_exists('christmasSchedule',$settings)) {
        check(radioValidChristmasSchedule($settings['christmasSchedule']), 'Kies geldige begin- en einddatums voor kerst (einddatum niet vóór begindatum).');
        $result['christmasSchedule']=$settings['christmasSchedule'];
    }
    if (array_key_exists('disabledMenu', $settings)) {
        $keys = ['order','dark','themes','track','program','services','art','artist','mini','sleep','animations','install'];
        $disabled = $settings['disabledMenu'];
        check(is_array($disabled) && array_is_list($disabled) && count($disabled) <= count($keys), 'Ongeldige menuopties.');
        foreach ($disabled as $key) check(in_array($key,$keys,true), 'Onbekende menuoptie.');
        $result['disabledMenu'] = array_values(array_unique($disabled));
    }
    if (array_key_exists('hitlistPromotions',$settings)) {
        $promotions=$settings['hitlistPromotions'];
        check(is_array($promotions) && count($promotions)<=count(SEO_PAGES),'Ongeldige hitlijstpromoties.');
        foreach ($promotions as $path=>$plan) {
            check(isset(SEO_PAGES[$path]['hitlist']) && radioValidHitlistPromotion($plan),'Kies een geldige hitlijst, modus en planning.');
        }
        $result['hitlistPromotions']=$promotions;
    }
    if (array_key_exists('seo',$settings)) {
        $seo=$settings['seo'];
        check(is_array($seo) && !array_diff(array_keys($seo),array_keys(SEO_PAGES)), 'Onbekende SEO-pagina.');
        foreach ($seo as $path=>$fields) {
            check(is_array($fields) && !array_diff(array_keys($fields),array_keys(SEO_LIMITS)), 'Onbekend SEO-veld.');
            foreach ($fields as $key=>$value) {
                $valid=is_string($value) && trim($value)!=='' && strlen($value)<=SEO_LIMITS[$key] && preg_match('//u',$value)===1;
                if ($valid) $valid=!preg_match($key==='text'?'/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/':'/[\x00-\x1f\x7f]/',$value);
                check($valid,'Ongeldige SEO-tekst voor '.$path.' ('.$key.').');
            }
        }
        $result['seo']=$seo;
    }
    if (array_key_exists('branding',$settings)) {
        $branding=$settings['branding'];
        check(is_array($branding) && !array_diff(array_keys($branding),array_keys(BRAND_DEFAULTS)), 'Onbekend merkveld.');
        foreach ($branding as $key=>$value) {
            if ($key==='indexable') $valid=is_bool($value);
            elseif ($key==='publicOrigin') $valid=validPublicOrigin($value);
            elseif (in_array($key,['googleVerification','bingVerification'],true)) $valid=is_string($value) && ($value==='' || preg_match('/^[A-Za-z0-9_-]{1,256}$/D',$value)===1);
            elseif (in_array($key,['logo','favicon','socialImage','icon192','icon512'],true)) $valid=brandAsset($value);
            elseif ($key==='privacyContact') $valid=radioPrivacyEmail($value);
            elseif (in_array($key,['privacyController','privacyLogs','privacyRetention','privacyDetails'],true)) {
                $limit=['privacyController'=>240,'privacyLogs'=>2000,'privacyRetention'=>1000,'privacyDetails'=>6000][$key];
                $valid=is_string($value) && strlen($value)<=$limit && preg_match('//u',$value)===1 &&
                    !preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/',$value) && ($value==='' || trim($value)!=='');
            }
            else {
                $limit=['name'=>80,'homeTitle'=>160,'appName'=>100,'appShortName'=>40][$key];
                $valid=is_string($value) && strlen($value)<=$limit && preg_match('//u',$value)===1 &&
                    !preg_match('/[\x00-\x1f\x7f]/',$value) && ($key==='name'?trim($value)!=='':($value===''||trim($value)!==''));
            }
            check($valid,'Ongeldige merkinstelling: '.$key.'.');
        }
        $result['branding']=$branding;
    }
    return ['stations'=>$stations, 'settings'=>$result];
}
