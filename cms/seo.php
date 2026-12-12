<?php
declare(strict_types=1);
require_once __DIR__.'/branding.php';
const SEO_PAGES = [
    '/' => [
        'group'=>'','label'=>'Alle radiozenders',
        'title'=>'Online radio luisteren | Nederlandse en Belgische webradio | {brand}',
        'description'=>'Luister live naar Nederlandse, Belgische en regionale radiozenders. Kies je favoriete webradio, ontdek themakanalen en bekijk welke muziek er speelt.',
        'heading'=>'Online radio luisteren',
        'text'=>'Met {brand} luister je online naar live radio uit Nederland en België. Kies een station in het zenderoverzicht en druk op afspelen. Zoek op zendernaam, bewaar favorieten en stel je eigen zendervolgorde in wanneer deze optie beschikbaar is. Naast landelijke stations vind je regionale radio en themakanalen met verschillende muziekstijlen. Voor zenders die deze informatie aanbieden zie je ook het actuele nummer, de artiest en het programma. Internetradio werkt rechtstreeks in je browser; een FM-ontvanger is niet nodig.'
    ],
    '/kerstradio'=>[
        'group'=>'CHRISTMAS','label'=>'Kerstradio',
        'title'=>'Kerstradio luisteren | Live kerstzenders en kerstmuziek | {brand}',
        'description'=>'Ontdek Nederlandse en Belgische kerstzenders op één plek. Luister online naar kerstmuziek, kerstklassiekers en feestelijke radio.',
        'heading'=>'Kerstradio en kerstzenders luisteren',
        'text'=>'Zin in kerstmuziek tijdens het werk, het versieren van de kerstboom of een gezellige avond thuis? In het tabblad Kerst vind je de beschikbare Nederlandse en Belgische kerstzenders. Kies een zender voor kerstklassiekers en feestelijke muziek. De programmering en beschikbaarheid worden bepaald door de omroepen en kunnen per seizoen veranderen. Heb je het tabblad Kerst verborgen, dan kun je het in je persoonlijke instellingen weer inschakelen zolang kerstzenders beschikbaar zijn.'
    ],
    '/nederlandse-radio'=>[
        'group'=>'NL','label'=>'Nederlandse radio',
        'title'=>'Nederlandse radio luisteren | Live radio uit Nederland | {brand}',
        'description'=>'Luister online naar landelijke Nederlandse radiozenders. Ontdek muziek, nieuws, sport en themaradio in één overzichtelijke speler.',
        'heading'=>'Nederlandse radiozenders online luisteren',
        'text'=>'In het tabblad NL staan landelijke Nederlandse radiostations en hun beschikbare themakanalen. Wissel tussen muziek, nieuws, sport en talkradio zonder een aparte app voor elke omroep te openen. Zoek een station op naam of ontdek de muziekkanalen bij een zender. Je vindt regionale Nederlandse radio onder Regionale zenders in het tabblad NL. De uitzendingen komen rechtstreeks van de zenders of hun streamingproviders.'
    ],
    '/belgische-radio'=>[
        'group'=>'BE','label'=>'Belgische radio',
        'title'=>'Belgische radio luisteren | Vlaamse radio live | {brand}',
        'description'=>'Luister naar Belgische en Vlaamse radiozenders via internet. Ontdek beschikbare muziekzenders, nieuws en themakanalen.',
        'heading'=>'Belgische en Vlaamse radio luisteren',
        'text'=>'Via het tabblad BE luister je naar beschikbare Belgische radiozenders, waaronder Vlaamse stations met muziek, nieuws en actualiteit. Zoek op de naam van je favoriete zender en start de livestream in je browser. Zo kun je ook buiten België naar een station luisteren wanneer de omroep de stream op jouw locatie beschikbaar stelt. Gebruik favorieten om je vertrouwde stations snel terug te vinden.'
    ],
    '/regionale-radio'=>[
        'group'=>'LOCAL_NL','label'=>'Regionale radio',
        'title'=>'Regionale radio luisteren | Lokale Nederlandse radio | {brand}',
        'description'=>'Ontdek regionale Nederlandse radiozenders. Luister online naar muziek, regionaal nieuws en programma’s uit verschillende provincies.',
        'heading'=>'Regionale Nederlandse radio luisteren',
        'text'=>'In het tabblad NL kun je de groep Regionale zenders uitklappen om regionale Nederlandse radiozenders te ontdekken. Luister naar nieuws uit de regio, lokale programma’s en muziek, ook wanneer je buiten het normale FM-bereik bent. Zoek naar een omroep in het overzicht of bewaar een zender als favoriet. Voor landelijke zenders kun je terecht bij Nederlandse radio.'
    ],
    '/jaren-80-radio'=>[
        'group'=>'','genre'=>'jaren-80-radio','label'=>'Jaren 80 radio',
        'title'=>'Jaren 80 muziek online luisteren | {brand}',
        'description'=>'Herbeleef de muziek van de jaren tachtig met radiozenders die dit decennium in hun aanbod hebben.',
        'heading'=>'Jaren 80 muziek online luisteren',
        'text'=>'Van de pophits en synthesizers uit de jaren tachtig tot rock uit die periode: deze selectie brengt zenders met muziek uit dat decennium bij elkaar. Sommige kanalen combineren de jaren 80 met andere decennia. Kies hieronder een zender om de bijbehorende speler te openen.'
    ],
    '/jaren-90-radio'=>[
        'group'=>'','genre'=>'jaren-90-radio','label'=>'Jaren 90 radio',
        'title'=>'Jaren 90 muziek online luisteren | {brand}',
        'description'=>'Luister naar radiozenders met muziek uit de jaren negentig, van pop tot rock en dance.',
        'heading'=>'Jaren 90 muziek online luisteren',
        'text'=>'Ontdek kanalen die zich richten op de jaren negentig of deze periode combineren met de jaren 2000. De zenders bepalen zelf welke nummers en muziekstijlen worden uitgezonden. Kies hieronder een zender om de bijbehorende speler te openen.'
    ],
    '/jaren-2000-radio'=>[
        'group'=>'','genre'=>'jaren-2000-radio','label'=>'Jaren 2000 radio',
        'title'=>'Muziek uit de jaren 2000 luisteren | {brand}',
        'description'=>'Ontdek online radio met muziek uit de jaren nul en gecombineerde 90s- en 00s-kanalen.',
        'heading'=>'Muziek uit de jaren 2000 luisteren',
        'text'=>'Voor liefhebbers van muziek uit 2000 tot en met 2009 staan hier zenders met de jaren nul in hun aanbod. Kies een kanaal voor de 00s of een combinatie met de jaren negentig. Kies hieronder een zender om de bijbehorende speler te openen.'
    ],
    '/rock-radio'=>[
        'group'=>'','genre'=>'rock-radio','label'=>'Rockradio',
        'title'=>'Rockradio online luisteren | {brand}',
        'description'=>'Luister naar rockradio, classic rock, alternatieve rock en stevige rockmuziek.',
        'heading'=>'Rockradio online luisteren',
        'text'=>'Deze selectie bevat rockgerichte zenders en themakanalen. Wissel tussen classic rock, alternatieve muziek en stevigere rock; het precieze aanbod verschilt per kanaal. Kies hieronder een zender om de bijbehorende speler te openen.'
    ],
    '/dance-radio'=>[
        'group'=>'','genre'=>'dance-radio','label'=>'Dance radio',
        'title'=>'Dance radio online luisteren | {brand}',
        'description'=>'Ontdek radiozenders met dance, elektronische muziek en dj-mixen.',
        'heading'=>'Dance radio online luisteren',
        'text'=>'Van elektronische muziek tot doorlopende dj-mixen: kies een dancekanaal uit het overzicht. De zenders bieden verschillende stijlen en bepalen zelf hun programmering. Kies hieronder een zender om de bijbehorende speler te openen.'
    ],
    '/klassieke-radio'=>[
        'group'=>'','genre'=>'klassieke-radio','label'=>'Klassieke muziek',
        'title'=>'Klassieke muziek via radio luisteren | {brand}',
        'description'=>'Luister naar klassieke muziek via Nederlandse en Belgische internetradio.',
        'heading'=>'Klassieke muziek via radio luisteren',
        'text'=>'Ontdek zenders met klassieke muziek in hun programmering, van orkestwerken tot kamermuziek. Welke componisten en uitvoeringen te horen zijn verschilt per uitzending. Kies hieronder een zender om de bijbehorende speler te openen.'
    ],
    '/nederlandstalige-radio'=>[
        'group'=>'','genre'=>'nederlandstalige-radio','label'=>'Nederlandstalige muziek',
        'title'=>'Nederlandstalige radio online luisteren | {brand}',
        'description'=>'Ontdek radiozenders met Nederlandstalige muziek en muziek van Nederlandse artiesten.',
        'heading'=>'Nederlandstalige radio online luisteren',
        'text'=>'Van Nederlandstalige hits tot muziek van eigen bodem: in deze selectie vind je zenders die hier aandacht aan besteden. Niet iedere uitzending bestaat uitsluitend uit Nederlandstalige nummers. Kies hieronder een zender om de bijbehorende speler te openen.'
    ],
    '/non-stop-radio'=>[
        'group'=>'','genre'=>'non-stop-radio','label'=>'Non-stop radio',
        'title'=>'Non-stop radio online luisteren | {brand}',
        'description'=>'Luister naar doorlopende muziek via non-stop themakanalen van verschillende radiozenders.',
        'heading'=>'Non-stop radio online luisteren',
        'text'=>'Kies een kanaal met non-stop muziek voor tijdens het werken, onderweg of thuis. Ook op non-stopkanalen kunnen jingles, reclame of andere onderbrekingen voorkomen. Kies hieronder een zender om de bijbehorende speler te openen.'
    ],
    '/jazz-soul-radio'=>[
        'group'=>'','genre'=>'jazz-soul-radio','label'=>'Jazz en soul',
        'title'=>'Jazz, soul en groove radio luisteren | {brand}',
        'description'=>'Ontdek radio met jazz, soul en verwante muziekstijlen.',
        'heading'=>'Jazz, soul en groove radio luisteren',
        'text'=>'Voor jazz, soul en groove zijn er gespecialiseerde zenders en themakanalen. Kies een station dat bij je smaak past; de muziekselectie varieert per kanaal. Kies hieronder een zender om de bijbehorende speler te openen.'
    ],
    '/feest-radio'=>[
        'group'=>'','genre'=>'feest-radio','label'=>'Feestradio',
        'title'=>'Feestmuziek online luisteren | {brand}',
        'description'=>'Ontdek radiokanalen voor feestmuziek, meezingers en vrolijke hits.',
        'heading'=>'Feestmuziek online luisteren',
        'text'=>'Zet muziek aan voor een feestje of een gezellige avond. Deze selectie bevat kanalen met feestmuziek en herkenbare hits; de zender bepaalt de afspeellijst. Kies hieronder een zender om de bijbehorende speler te openen.'
    ],
    '/relax-radio'=>[
        'group'=>'','genre'=>'relax-radio','label'=>'Ontspannende muziek',
        'title'=>'Relax radio online luisteren | {brand}',
        'description'=>'Luister naar radiozenders met rustige muziek, easy listening en love songs.',
        'heading'=>'Relax radio online luisteren',
        'text'=>'Ontdek kanalen met een ontspannen muziekkeuze, bijvoorbeeld voor thuis of tijdens rustige werkzaamheden. De uitzendingen variëren per zender. Kies hieronder een zender om de bijbehorende speler te openen.'
    ],
    '/nieuws-radio'=>[
        'group'=>'','genre'=>'nieuws-radio','label'=>'Nieuwsradio',
        'title'=>'Nieuwsradio live luisteren | {brand}',
        'description'=>'Luister online naar Nederlandse en Vlaamse radio met nieuws, actualiteit en gesprekken.',
        'heading'=>'Nieuwsradio live luisteren',
        'text'=>'Volg nieuws, interviews en achtergrondinformatie via zenders met actualiteit in hun programmering. De redactionele inhoud en uitzendtijden worden bepaald door de omroepen. Kies hieronder een zender om de bijbehorende speler te openen.'
    ],
    '/kinder-radio'=>[
        'group'=>'','genre'=>'kinder-radio','label'=>'Kinderradio',
        'title'=>'Kinderradio online luisteren | {brand}',
        'description'=>'Ontdek online radio met muziek voor kinderen.',
        'heading'=>'Kinderradio online luisteren',
        'text'=>'Kies een radiokanaal met kindermuziek of hits voor jonge luisteraars. Ouders kunnen samen met hun kinderen bepalen welke zender bij hen past. Kies hieronder een zender om de bijbehorende speler te openen.'
    ]
];
// Reviewed defaults tied to the existing catalog ID and name; CMS overrides may be empty.
const SEO_GENRE_DEFAULTS = [
    '1007080'=>['100% NL 70s & 80s',['jaren-80-radio','nederlandstalige-radio']],
    '1009000'=>['100% NL 90s & 00s',['jaren-90-radio','jaren-2000-radio','nederlandstalige-radio']],
    'kink80s'=>['KINK 80\'s',['jaren-80-radio','rock-radio']],
    'radio1080s'=>['Radio 10 80\'s Hits',['jaren-80-radio']],
    'kink90s'=>['KINK 90\'s',['jaren-90-radio','rock-radio']],
    'radio1090s'=>['Radio 10 90\'s Hits',['jaren-90-radio']],
    '53890s'=>['538 90\'s',['jaren-90-radio']],
    'q90s00s'=>['Qmusic 90s & 00s',['jaren-90-radio','jaren-2000-radio']],
    'dejarennul'=>['De Jaren Nul',['jaren-2000-radio']],
    'slam00s'=>['SLAM! 00\'s',['jaren-2000-radio']],
    'arrow'=>['Arrow Classic Rock',['rock-radio']],
    'kink'=>['KINK',['rock-radio']],
    'kinkdistortion'=>['KINK Distortion',['rock-radio']],
    'willy'=>['Willy',['rock-radio']],
    'slam'=>['SLAM!',['dance-radio']],
    '538dance'=>['538 Dance Department',['dance-radio']],
    'slammix'=>['SLAM! MixMarathon',['dance-radio']],
    'slamboom'=>['SLAM! The Boom Room',['dance-radio']],
    '538ibiza'=>['538 Ibiza',['dance-radio']],
    'untz'=>['UNTZ',['dance-radio']],
    'npoklassiek'=>['NPO Klassiek',['klassieke-radio']],
    'klara'=>['Klara',['klassieke-radio']],
    'classicnl'=>['classicnl',['klassieke-radio']],
    '100nl'=>['100% NL',['nederlandstalige-radio']],
    'sterrennl'=>['NPO Sterren NL',['nederlandstalige-radio']],
    'radionl'=>['RADIONL',['nederlandstalige-radio']],
    'noordzee'=>['Radio Noordzee',['nederlandstalige-radio']],
    '100feest'=>['100% NL Feest',['nederlandstalige-radio','feest-radio']],
    '100nonstop'=>['100% NL Non-Stop',['nederlandstalige-radio','non-stop-radio']],
    'radio10nonstop'=>['Radio 10 Non-Stop',['non-stop-radio']],
    'qnonstop'=>['Qmusic Non-Stop',['non-stop-radio']],
    '538nonstop'=>['538 Non-Stop',['non-stop-radio']],
    'slamnonstop'=>['SLAM! Non Stop',['non-stop-radio']],
    'veronicanonstop'=>['Radio Veronica Non-Stop',['non-stop-radio']],
    'sublime'=>['Sublime',['jazz-soul-radio']],
    'radio10soul'=>['Radio 10 Soul & Jazz',['jazz-soul-radio']],
    'pinguingroove'=>['Pinguin Groove',['jazz-soul-radio']],
    '538party'=>['538 Party',['feest-radio']],
    'qfouteuur'=>['Qmusic Het Foute Uur',['feest-radio']],
    'radio2relax'=>['Radio 2 Relax',['relax-radio']],
    'qeasynl'=>['Qmusic Easy',['relax-radio']],
    'skylovesongs'=>['Sky Radio Love Songs',['relax-radio']],
    'npo1'=>['NPO Radio 1',['nieuws-radio']],
    'bnr'=>['BNR Nieuwsradio',['nieuws-radio']],
    'vrt1'=>['VRT Radio 1',['nieuws-radio']],
    'eftelingkids'=>['Efteling Kids Radio',['kinder-radio']],
    'ketnethits'=>['Ketnet Hits',['kinder-radio']]
];
function seoGenreLabels(): array {
    $labels=[];
    foreach (SEO_PAGES as $page) if (isset($page['genre'])) $labels[$page['genre']]=$page['label'];
    return $labels;
}
function seoStationGenres(array $station): array {
    if (isset($station['genres'])) return $station['genres'];
    $default=SEO_GENRE_DEFAULTS[$station['id']] ?? null;
    return $default && $default[0]===$station['name'] ? $default[1] : [];
}
const SEO_LIMITS = ['title'=>160,'description'=>400,'heading'=>160,'text'=>4000];
function seoEscape(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
function seoPages(array $catalog): array {
    $brand=radioBrand($catalog);
    $pages = SEO_PAGES;
    $stations = array_filter($catalog['stations'], fn($s)=>empty($s['hidden']) && (empty($s['christmas']) || !empty($catalog['settings']['christmasEnabled'])));
    foreach ($pages as $path=>&$page) {
        $group=$page['group'];
        $page['stations']=array_values(array_filter($stations,fn($s)=>
            $group==='' || ($group==='CHRISTMAS' ? !empty($s['christmas']) : empty($s['christmas']) && $s['country']===$group)));
        if (isset($page['genre'])) $page['stations']=array_values(array_filter($page['stations'],fn($s)=>empty($s['christmas']) && in_array($page['genre'],seoStationGenres($s),true)));
        if (($group!=='' || isset($page['genre'])) && !$page['stations']) { unset($pages[$path]); continue; }
        foreach (SEO_LIMITS as $field=>$limit) {
            $value=$catalog['settings']['seo'][$path][$field] ?? $page[$field];
            if ($field==='title' && !isset($catalog['settings']['seo'][$path][$field]) && $path==='/' && $brand['homeTitle']!=='') $value=$brand['homeTitle'];
            // Keep explicit editor copy; migrate only the former default title suffix.
            if ($field==='title' && str_ends_with($value,' | radio.')) $value=substr($value,0,-9).' | {brand}';
            $page[$field]=brandText($value,$brand);
        }
    }
    unset($page);
    return $pages;
}
// Editorial defaults tied to stable IDs AND original names; a repurposed
// station never inherits another broadcaster's editorial description.
// Sources: nporadio2.nl/over-npo-radio-2, 538.nl/over-538,
// qmusic.nl/top40, skyradio.nl/zenders/sky-radio.
const SEO_STATION_DEFAULTS = [
    'npo2'=>['NPO Radio 2','NPO Radio 2 combineert popmuziek uit verschillende perioden met aandacht voor Nederlandse muziek en actualiteit. De Top 2000 is een van de bekende muzieklijsten van deze publieke zender.'],
    '538'=>['Radio 538','Radio 538 richt zich op hits en dj-programma’s. De zender heeft een eigen hitlijst, de 538 TOP 50, en biedt daarnaast afzonderlijke themakanalen.'],
    'qmusic'=>['Qmusic','Qmusic brengt populaire muziek en programma’s van radio-dj’s. De Nederlandse zender is onder meer bekend van de Nederlandse Top 40 en het Foute Uur.'],
    'skyradio'=>['Sky Radio','Sky Radio draait doorlopend muziek. Het station heeft daarnaast afzonderlijke muziekkanalen voor verschillende luistermomenten.'],
    // vrt.be/nl/ons-aanbod/studio-brussel
    'stubru'=>['Studio Brussel','Studio Brussel is een Vlaamse muziekzender van VRT. Naast rock, hiphop, dance en alternatieve pop besteedt de zender aandacht aan festivals en nieuw Belgisch muziektalent, bijvoorbeeld met De Nieuwe Lichting.']
];
function seoStationPath(array $station): string {
    return '/radio/'.$station['id'];
}
function seoStationText(array $station): string {
    if (isset($station['seoText'])) return trim($station['seoText']);
    $default=SEO_STATION_DEFAULTS[$station['id']] ?? null;
    return $default && $default[0]===$station['name'] ? $default[1] : '';
}
function seoStationPages(array $pages,array $brand,?string $onlyPath=null): array {
    $result=[];
    foreach ($pages['/']['stations'] as $station) {
        if ($onlyPath!==null && seoStationPath($station)!==$onlyPath) continue;
        $name=$station['name'];
        $group=!empty($station['christmas'])?'CHRISTMAS':$station['country'];
        $region=['NL'=>'Nederland','BE'=>'België','LOCAL_NL'=>'Nederland, regionaal'][$station['country']];
        if ($station['country']==='LOCAL_NL' && !empty($station['province'])) $region.=' – '.$station['province'];
        $editorial=seoStationText($station);
        $category=['NL'=>'Nederlandse radio','BE'=>'Belgische radio','LOCAL_NL'=>'Regionale radio','CHRISTMAS'=>'Kerstradio'][$group];
        $description='Luister live naar '.$name.' via '.$brand['name'].'. '.$category;
        if ($station['country']==='LOCAL_NL' && !empty($station['province'])) $description.=' uit '.$station['province'];
        elseif ($group==='CHRISTMAS') $description.=' uit '.$region;
        $description.='. ';
        $description.=!empty($station['metadata'])?'Bekijk ook beschikbare trackinformatie.':'Start de uitzending in de online speler.';
        if (!empty($station['program'])) $description.=' Met beschikbare programma-informatie.';
        $text=$editorial!==''?$editorial."\n\n":'';
        $text.='Luister naar '.$name.' in de online radiospeler van '.$brand['name'].'. De zender staat in het overzicht '.$category.' ('.$region.'). Druk op afspelen om de uitzending te starten. ';
        if ($group==='CHRISTMAS') $text.='Deze seizoenszender is beschikbaar zolang de kerstzenders in het openbare aanbod zijn ingeschakeld. ';
        $labels=seoGenreLabels();
        $genres=empty($station['christmas'])?seoStationGenres($station):[];
        if ($genres) $text.='In het zenderoverzicht vind je dit station ook onder '.implode(', ',array_map(fn($genre)=>$labels[$genre],$genres)).'. ';
        if (!empty($station['metadata'])) $text.='Als de bron trackinformatie levert, zie je het actuele nummer en de artiest. ';
        if (!empty($station['program'])) $text.='Wanneer beschikbaar toont de speler ook het actuele programma. ';
        $result[seoStationPath($station)]=[
            'group'=>$group,'label'=>$name,'title'=>!empty($station['seoTitle'])?brandText($station['seoTitle'],$brand):$name.' live luisteren | '.$brand['name'],
            'description'=>!empty($station['seoDescription'])?brandText($station['seoDescription'],$brand):$description,'heading'=>$name.' online luisteren','text'=>$text,
            'stations'=>[$station],'station'=>$station,'indexable'=>true
        ];
    }
    return $result;
}
function seoBreadcrumbs(array $pages,string $path): array {
    if ($path==='/') return [];
    $page=$pages[$path];
    $crumbs=[['path'=>'/','label'=>'Alle radiozenders']];
    if (isset($page['station'])) {
        $parent=['NL'=>'/nederlandse-radio','BE'=>'/belgische-radio','LOCAL_NL'=>'/regionale-radio','CHRISTMAS'=>'/kerstradio'][$page['group']];
        if (isset($pages[$parent])) $crumbs[]=['path'=>$parent,'label'=>$pages[$parent]['label']];
    }
    $crumbs[]=['path'=>$path,'label'=>$page['label']];
    return $crumbs;
}
// Related stations are selected from the actual published catalogue, never from inferred genres.
function seoRelatedStations(array $stations,array $station): array {
    $genres=seoStationGenres($station); $ranked=[];
    foreach ($stations as $candidate) {
        if ($candidate['id']===$station['id'] || (bool)($candidate['christmas'] ?? false)!==(bool)($station['christmas'] ?? false)) continue;
        $sameCountry=$candidate['country']===$station['country'];
        $shared=count(array_intersect($genres,seoStationGenres($candidate)));
        $sameProvince=$sameCountry && !empty($station['province']) && $station['province']===($candidate['province'] ?? null);
        $score=10*$shared+3*(int)$sameProvince+(int)$sameCountry;
        if ($score>0) $ranked[]=['score'=>$score,'station'=>$candidate];
    }
    usort($ranked,fn($a,$b)=>$b['score']<=>$a['score']);
    return array_map(fn($entry)=>$entry['station'],array_slice($ranked,0,6));
}
function seoHead(array $page,string $path,array $brand,array $crumbs=[]): string {
    $url=$brand['publicOrigin'].$path; $title=seoEscape($page['title']); $description=seoEscape($page['description']);
    // Describe the same published, visible station names as the HTML directory.
    // Catalogue names describe the published streams, not a claim of ownership.
    $stationList=['@type'=>'ItemList','@id'=>$url.'#stations','name'=>'Beschikbare radiozenders',
        'numberOfItems'=>count($page['stations']),'itemListElement'=>[]];
    foreach ($page['stations'] as $position=>$station) {
        $stationList['itemListElement'][]=['@type'=>'ListItem','position'=>$position+1,'name'=>$station['name'],'url'=>$brand['publicOrigin'].seoStationPath($station)];
    }
    $station=$page['station'] ?? null;
    if ($station) $stationList=['@type'=>'BroadcastService','@id'=>$url.'#station','name'=>$station['name']];
    $graph=[
        ['@type'=>'WebSite','@id'=>$brand['publicOrigin'].'/#website','url'=>$brand['publicOrigin'].'/','name'=>$brand['name'],'inLanguage'=>'nl'],
        ['@type'=>$station?'WebPage':'CollectionPage','@id'=>$url.'#page','url'=>$url,'name'=>$page['title'],'description'=>$page['description'],
         'inLanguage'=>'nl','isPartOf'=>['@id'=>$brand['publicOrigin'].'/#website'],'mainEntity'=>['@id'=>$stationList['@id']]],
        $stationList
    ];
    if ($crumbs) {
        $items=[];
        foreach ($crumbs as $i=>$crumb) $items[]=['@type'=>'ListItem','position'=>$i+1,'name'=>$crumb['label'],'item'=>$brand['publicOrigin'].$crumb['path']];
        $graph[]=['@type'=>'BreadcrumbList','@id'=>$url.'#breadcrumbs','itemListElement'=>$items];
        $graph[1]['breadcrumb']=['@id'=>$url.'#breadcrumbs'];
    }
    $schema=json_encode(['@context'=>'https://schema.org','@graph'=>$graph],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_THROW_ON_ERROR);
    $name=seoEscape($brand['name']);
    $social=seoEscape(brandAssetUrl($brand,'socialImage','/android-chrome-512x512.png'));
    $entryMeta=$station?'<meta name="radio-entry-station" content="'.seoEscape($station['id']).'">':'';
    return "<title>$title</title>\n<meta name=\"description\" content=\"$description\">\n".$entryMeta
        ."<link rel=\"canonical\" href=\"$url\">\n<meta name=\"radio-directory\" content=\"".seoEscape($page['group'])."\">\n"
        ."<meta name=\"robots\" content=\"max-image-preview:large\">\n"
        ."<meta property=\"og:type\" content=\"website\"><meta property=\"og:locale\" content=\"nl_NL\"><meta property=\"og:site_name\" content=\"$name\">\n"
        ."<meta property=\"og:title\" content=\"$title\"><meta property=\"og:description\" content=\"$description\"><meta property=\"og:url\" content=\"$url\">\n"
        ."<meta property=\"og:image\" content=\"{$social}\">\n"
        ."<meta name=\"twitter:card\" content=\"summary\"><meta name=\"twitter:title\" content=\"$title\"><meta name=\"twitter:description\" content=\"$description\">\n"
        ."<meta name=\"twitter:image\" content=\"{$social}\">\n"
        ."<script type=\"application/ld+json\">$schema</script>";
}
function seoContent(array $pages,string $path): string {
    $page=$pages[$path];
    $html='<section class="radio-seo" aria-labelledby="radioSeoHeading"><h2 id="radioSeoHeading">'.seoEscape($page['heading']).'</h2>';
    $crumbs=seoBreadcrumbs($pages,$path);
    if ($crumbs) {
        $html.='<nav aria-label="Broodkruimelpad" data-seo-breadcrumbs="">';
        foreach ($crumbs as $crumb) $html.=$crumb['path']===$path?'<span aria-current="page">'.seoEscape($crumb['label']).'</span>':'<a href="'.seoEscape($crumb['path']).'">'.seoEscape($crumb['label']).'</a> ';
        $html.='</nav>';
    }
    foreach (preg_split('/\R\s*\R/u',$page['text']) as $paragraph) $html.='<p>'.seoEscape($paragraph).'</p>';
    if (!isset($page['station']) && $page['stations']) {
        $html.='<details data-seo-stations=""'.(isset($page['genre'])?' open':'').'><summary>Beschikbare zenders ('.count($page['stations']).')</summary><ul>';
        foreach ($page['stations'] as $station) {
            $html.='<li><a href="'.seoEscape(seoStationPath($station)).'">'.seoEscape($station['name']).'</a></li>';
        }
        $html.='</ul></details>';
    }
    if (isset($page['station'])) {
        $related=seoRelatedStations($pages['/']['stations'],$page['station']);
        if ($related) {
            $html.='<details open data-seo-related=""><summary>Ontdek ook deze zenders</summary><ul>';
            foreach ($related as $other) $html.='<li><a href="'.seoEscape(seoStationPath($other)).'">'.seoEscape($other['name']).'</a></li>';
            $html.='</ul></details>';
        }
    }
    $html.='<nav aria-label="Radio ontdekken">';
    foreach ($pages as $url=>$entry) if ($url!==$path && !isset($entry['station'])) $html.='<a href="'.seoEscape($url).'">'.seoEscape($entry['label']).'</a> ';
    return $html.'</nav></section>';
}
function seoSitemap(array $pages,array $brand): string {
    $xml='<?xml version="1.0" encoding="UTF-8"?>'."\n".'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    foreach ($pages as $path=>$page) if ($page['indexable'] ?? true) $xml.='<url><loc>'.$brand['publicOrigin'].$path.'</loc></url>';
    return $xml.'</urlset>';
}
