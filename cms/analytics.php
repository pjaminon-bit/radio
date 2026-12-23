<?php
declare(strict_types=1);
require_once __DIR__.'/server-traffic.php';

// Environment-only configuration: no catalog writes and no secrets in HTML.
function radioAnalyticsConfig(): ?array {
    if (getenv('RADIO_ANALYTICS_ENABLED') !== '1') return null;
    $origin = rtrim((string)getenv('RADIO_UMAMI_PUBLIC_ORIGIN'), '/');
    $website = strtolower((string)getenv('RADIO_UMAMI_WEBSITE_ID'));
    $host = strtolower((string)getenv('RADIO_ANALYTICS_HOST'));
    if (!preg_match('~^https://[a-z0-9][a-z0-9.-]+$~D', $origin)
        || !preg_match('/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/D', $website)
        || !preg_match('/^[a-z0-9][a-z0-9.-]+$/D', $host)) return null;
    return ['origin'=>$origin,'website'=>$website,'host'=>$host];
}
function radioAnalyticsMarkup(): string {
    $c = radioAnalyticsConfig();
    if (!$c || strtolower($_SERVER['HTTP_HOST'] ?? '') !== $c['host']) return '';
    $esc = fn($v)=>htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $version = json_decode((string)@file_get_contents('/var/www/html/radio-version.json'),true);
    $build = is_array($version) && is_string($version['version'] ?? null) ? $version['version'] : '';
    return '<script defer src="/assets/radio/analytics.js?v='.hash_file('sha256','/var/www/html/assets/radio/analytics.js').'" data-collector="'.$esc($c['origin']).'/api/send" data-website="'.$esc($c['website']).'" data-host="'.$esc($c['host']).'" data-build="'.$esc($build).'"></script>';
}
function radioAnalyticsPrivacy(string $html): string {
    if (radioServerTrafficEnabled() && strtolower($_SERVER['HTTP_HOST'] ?? '')===strtolower((string)getenv('RADIO_ANALYTICS_HOST'))) {
        $marker='De radiopagina gebruikt zelf geen advertentie- of analyticscode.';
        $html=str_replace($marker,'De server houdt daarnaast het totale aantal opgevraagde openbare HTML-pagina’s per kalenderdag bij voor inzicht in serverbelasting. Deze telling bevat geen IP-adressen, browsergegevens, pagina-adressen, cookies of individuele bezoekgegevens. Ook bots en herhaalde verzoeken kunnen meetellen. De totalen staan los van de optionele Umami-meting en worden bij nieuwe tellingen opgeschoond tot de laatste 180 kalenderdagen. '.$marker,$html);
    }
    if (radioAnalyticsMarkup() === '') return $html;
    return str_replace('De radiopagina gebruikt zelf geen advertentie- of analyticscode.',
        'De radiopagina gebruikt geen advertentietracking. RadioDirect gebruikt zelf-gehoste Umami-statistieken voor bezoek, bediening, afgespeelde zenders en technische kwaliteit. Umami verwerkt technische verbindingsgegevens, waaronder het IP-adres, de browser en het besturingssysteem, om met een wisselende sleutel bezoeken te schatten. Ook de browsertaal, het apparaattype, het land (een schatting) en de herkomst van het bezoek worden gebruikt voor gegroepeerde statistieken. RadioDirect stuurt geen account-ID, zoektekst, tracktitel, volledige verwijzende URL of luisteropname mee. Er worden geen trackingcookies geplaatst. De meting is niet noodzakelijk voor afspelen. <label><input type="checkbox" id="radioAnalyticsOptOut"> Statistieken voor deze browser uitschakelen</label>. Dit onthoudt alleen je keuze. Bij Do Not Track of Global Privacy Control staan statistieken standaard uit. Wil je ondanks dit browsersignaal vrijwillig deelnemen aan uitsluitend de eigen RadioDirect-statistieken, haal dan zelf het vinkje weg. Je kunt dit op ieder moment terugdraaien door het opnieuw aan te vinken. Gegevens worden niet gebruikt voor advertenties of verkocht.', $html);
}
function radioAnalyticsNumber(mixed $v): ?int {
    if (is_array($v)) $v=$v['value'] ?? null;
    return (is_int($v)||is_float($v)) && is_finite((float)$v) && $v>=0 && $v<=PHP_INT_MAX ? (int)$v : null;
}
function radioAnalyticsRows(mixed $value): ?array {
    if (!is_array($value) || !array_is_list($value)) return null;
    $out=[];
    foreach (array_slice($value,0,50) as $row) {
        if (!is_array($row)) return null;
        $n=radioAnalyticsNumber($row['y']??null);
        $label=$row['x']??'';
        if (!is_string($label)||$n===null) return null;
        $out[]=['label'=>substr($label,0,240),'count'=>$n];
    }
    return $out;
}
// Umami 3.4.1 path ranking excludes custom events. Use aggregate event properties.
function radioAnalyticsStationRows(mixed $value, ?int $total): ?array {
    if (!is_array($value) || !array_is_list($value)) return null;
    $out=[];
    foreach ($value as $row) {
        if (!is_array($row)) return null;
        $id=$row['value']??null;
        $count=radioAnalyticsNumber($row['total']??null);
        if ($count===null) return null;
        if (!is_string($id) || !preg_match('/^[a-z0-9][a-z0-9_-]{0,63}$/D',$id)) continue;
        $out[]=['label'=>'/radio/'.$id,'count'=>$count];
    }
    usort($out,fn($a,$b)=>$b['count']<=>$a['count'] ?: strcmp($a['label'],$b['label']));
    // Existing events may predate the station property. Missing attribution is not zero listening.
    if (!$out && ($total===null || $total>0)) return null;
    return array_slice($out,0,50);
}
function radioAnalyticsEventCount(?array $rows, string $event): ?int {
    if ($rows===null) return null;
    foreach ($rows as $row) if ($row['label']===$event) return $row['count'];
    return count($rows)<50 ? 0 : null;
}
function radioAnalyticsAttribution(?array $rows, ?int $total): ?array {
    if ($rows===null || $total===null) return null;
    $attributed=array_sum(array_column($rows,'count'));
    return is_int($attributed) && $attributed<=$total ? ['attributed'=>$attributed,'total'=>$total] : null;
}
function radioAnalyticsGroups(?array $rows, array $stations): array {
    if ($rows===null) return ['regions'=>null,'genres'=>null];
    $byId=array_column($stations,null,'id');
    $regions=[]; $genres=[];
    $regionLabels=['NL'=>'Nederland landelijk','LOCAL_NL'=>'Nederland regionaal','BE'=>'België'];
    $genreLabels=seoGenreLabels();
    foreach ($rows as $row) {
        $id=substr($row['label'],7);
        $station=$byId[$id]??null;
        $region=$regionLabels[$station['country']??'']??'Onbekende zendergroep';
        $regions[$region]=($regions[$region]??0)+$row['count'];
        $labels=$station ? array_values(array_intersect_key($genreLabels,array_flip(seoStationGenres($station)))) : [];
        if (!$labels) $labels=['Geen genre-indeling'];
        foreach ($labels as $label) $genres[$label]=($genres[$label]??0)+$row['count'];
    }
    $rank=static function(array $counts): array {
        arsort($counts,SORT_NUMERIC); $out=[];
        foreach ($counts as $label=>$count) $out[]=['label'=>$label,'count'=>$count];
        return $out;
    };
    return ['regions'=>$rank($regions),'genres'=>$rank($genres)];
}
function radioAnalyticsResult(array $results): array {
    $summary=[]; $comparison=[];
    foreach (['pageviews','visitors','visits','bounces','totaltime'] as $name) {
        $summary[$name]=radioAnalyticsNumber($results['summary'][$name]??null);
        $comparison[$name]=radioAnalyticsNumber($results['summary']['comparison'][$name]??$results['summary'][$name]['prev']??null);
    }
    if ($summary['visitors']===null || $summary['pageviews']===null) return ['state'=>'unavailable'];
    $out=['state'=>'ready','summary'=>$summary,'comparison'=>$comparison,
        'active'=>radioAnalyticsNumber($results['active']['visitors']??$results['active'][0]['x']??null),
        'recentListeners'=>radioAnalyticsNumber($results['recentListeners']['data']['visitors']??null)];
    foreach (['events','devices','sources','browsers','operatingSystems','languages','countries','pages'] as $name)
        $out[$name]=radioAnalyticsRows($results[$name]??null);
    if ($out['pages']!==null) $out['pages']=array_values(array_filter($out['pages'],
        fn($row)=>preg_match('~^/(?:radio/[a-z0-9][a-z0-9_-]{0,63}|[a-z0-9-]{1,80})?/?$~D',$row['label'])));
    $out['listening']=[];
    foreach (['plays'=>'radio_play','minutes'=>'radio_minute','switches'=>'radio_switch','buffers'=>'radio_buffer','errors'=>'radio_stream_error'] as $key=>$event)
        $out['listening'][$key]=radioAnalyticsEventCount($out['events'],$event);
    foreach (['stations'=>'plays','minutes'=>'minutes'] as $name=>$key) {
        $out[$name]=radioAnalyticsStationRows($results[$name]??null,$out['listening'][$key]);
        $out[$name.'Attribution']=radioAnalyticsAttribution($out[$name],$out['listening'][$key]);
    }
    return $out;
}
function radioAnalyticsStatus(mixed $period): array {
    $c=radioAnalyticsConfig();
    if (!$c) return ['state'=>getenv('RADIO_ANALYTICS_ENABLED')==='1'?'unconfigured':'disabled'];
    $origin=rtrim((string)getenv('RADIO_UMAMI_API_ORIGIN'),'/');
    $key=(string)getenv('RADIO_UMAMI_API_KEY');
    // Only operator-supplied fixed origins, no arbitrary URL or redirects.
    if (!preg_match('~^https?://[a-zA-Z0-9][a-zA-Z0-9.-]*(?::[0-9]{1,5})?$~D',$origin)
        || $key==='' || preg_match('/[\r\n]/',$key)) return ['state'=>'unconfigured'];
    if (!in_array($period,['today','7','30','90'],true)) throw new InvalidArgumentException('Ongeldige statistiekperiode.');
    $now=new DateTimeImmutable('now',new DateTimeZone('Europe/Amsterdam'));
    $start=$now->setTime(0,0);
    if ($period!=='today') $start=$start->modify('-'.((int)$period-1).' days');
    $query=['startAt'=>$start->getTimestamp()*1000,'endAt'=>$now->getTimestamp()*1000,'timezone'=>'Europe/Amsterdam'];
    $root=$origin.'/api/websites/'.$c['website'];
    $recent=['startAt'=>$query['endAt']-300000,'endAt'=>$query['endAt'],'timezone'=>'Europe/Amsterdam'];
    // Concurrent bounded reads: no locks across external calls; do not expose upstream errors or tokens.
    $spec=[
        'summary'=>['stats',$query],
        'active'=>['active',[]],
        'events'=>['metrics',$query+['type'=>'event','limit'=>50]],
        'stations'=>['event-data/values',$query+['eventName'=>'radio_play','propertyName'=>'station']],
        'minutes'=>['event-data/values',$query+['eventName'=>'radio_minute','propertyName'=>'station']],
        'recentListeners'=>['events/stats',$recent+['event'=>'radio_minute','eventType'=>2]],
        'browsers'=>['metrics',$query+['type'=>'browser','limit'=>10]],
        'operatingSystems'=>['metrics',$query+['type'=>'os','limit'=>10]],
        'languages'=>['metrics',$query+['type'=>'language','limit'=>15]],
        'countries'=>['metrics',$query+['type'=>'country','limit'=>15]],
        'pages'=>['metrics',$query+['type'=>'path','limit'=>30]],
        'devices'=>['metrics',$query+['type'=>'device','limit'=>10]],
        'sources'=>['metrics',$query+['type'=>'referrer','limit'=>15]],
    ];
    $multi=curl_multi_init(); $handles=[]; $buffers=[]; $results=[];
    try {
        foreach ($spec as $name=>[$path,$params]) {
            $buffers[$name]='';
            $ch=curl_init($root.'/'.$path.($params?'?'.http_build_query($params):''));
            curl_setopt_array($ch,[CURLOPT_HTTPHEADER=>['Authorization: Bearer '.$key,'Accept: application/json'],
                CURLOPT_CONNECTTIMEOUT_MS=>1000,CURLOPT_TIMEOUT_MS=>3500,CURLOPT_FOLLOWLOCATION=>false,
                CURLOPT_PROTOCOLS=>CURLPROTO_HTTP|CURLPROTO_HTTPS,
                CURLOPT_WRITEFUNCTION=>function($ch,string $chunk) use (&$buffers,$name): int {
                    if (strlen($buffers[$name])+strlen($chunk)>262144) return 0;
                    $buffers[$name].=$chunk; return strlen($chunk);
                }]);
            curl_multi_add_handle($multi,$ch); $handles[$name]=$ch;
        }
        do {
            $status=curl_multi_exec($multi,$running);
            if ($running && $status===CURLM_OK && curl_multi_select($multi,0.2)===-1) usleep(10000);
        } while ($running && $status===CURLM_OK);
        foreach ($handles as $name=>$ch) {
            $results[$name]=curl_getinfo($ch,CURLINFO_RESPONSE_CODE)===200 && curl_errno($ch)===0
                ? json_decode($buffers[$name],true,32) : null;
        }
    } finally {
        foreach ($handles as $ch) {curl_multi_remove_handle($multi,$ch);curl_close($ch);}
        curl_multi_close($multi);
    }
    return radioAnalyticsResult($results);
}
