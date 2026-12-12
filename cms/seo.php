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
        'text'=>'In het tabblad NL staan landelijke Nederlandse radiostations en hun beschikbare themakanalen. Wissel tussen muziek, nieuws, sport en talkradio zonder een aparte app voor elke omroep te openen. Zoek een station op naam of ontdek de muziekkanalen bij een zender. Je vindt regionale Nederlandse radio via NL Lokaal. De uitzendingen komen rechtstreeks van de zenders of hun streamingproviders.'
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
        'text'=>'In het tabblad NL Lokaal vind je regionale Nederlandse radiozenders. Luister naar nieuws uit de regio, lokale programma’s en muziek, ook wanneer je buiten het normale FM-bereik bent. Zoek naar een omroep in het overzicht of bewaar een zender als favoriet. Voor landelijke zenders kun je terecht bij Nederlandse radio.'
    ]
];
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
        if ($group!=='' && !$page['stations']) { unset($pages[$path]); continue; }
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
function seoStationPages(array $pages,array $brand): array {
    $result=[];
    foreach ($pages['/']['stations'] as $station) {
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
        if (!empty($station['metadata'])) $text.='Als de bron trackinformatie levert, zie je het actuele nummer en de artiest. ';
        if (!empty($station['program'])) $text.='Wanneer beschikbaar toont de speler ook het actuele programma. ';
        $result[seoStationPath($station)]=[
            'group'=>$group,'label'=>$name,'title'=>$name.' live luisteren | '.$brand['name'],
            'description'=>$description,'heading'=>$name.' online luisteren','text'=>$text,
            'stations'=>[$station],'station'=>$station,'indexable'=>true
        ];
    }
    return $result;
}
function seoHead(array $page,string $path,array $brand): string {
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
    $schema=json_encode(['@context'=>'https://schema.org','@graph'=>[
        ['@type'=>'WebSite','@id'=>$brand['publicOrigin'].'/#website','url'=>$brand['publicOrigin'].'/','name'=>$brand['name'],'inLanguage'=>'nl'],
        ['@type'=>$station?'WebPage':'CollectionPage','@id'=>$url.'#page','url'=>$url,'name'=>$page['title'],'description'=>$page['description'],
         'inLanguage'=>'nl','isPartOf'=>['@id'=>$brand['publicOrigin'].'/#website'],'mainEntity'=>['@id'=>$stationList['@id']]],
        $stationList
    ]],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_THROW_ON_ERROR);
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
    foreach (preg_split('/\R\s*\R/u',$page['text']) as $paragraph) $html.='<p>'.seoEscape($paragraph).'</p>';
    if (!isset($page['station']) && $page['stations']) {
        $html.='<details data-seo-stations=""><summary>Beschikbare zenders ('.count($page['stations']).')</summary><ul>';
        foreach ($page['stations'] as $station) {
            $html.='<li><a href="'.seoEscape(seoStationPath($station)).'">'.seoEscape($station['name']).'</a></li>';
        }
        $html.='</ul></details>';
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
