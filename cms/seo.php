<?php
declare(strict_types=1);
const RADIO_ORIGIN = 'https://radio.holox.nl';
const SEO_PAGES = [
    '/' => [
        'group'=>'','label'=>'Alle radiozenders',
        'title'=>'Online radio luisteren | Nederlandse en Belgische webradio | radio.',
        'description'=>'Luister live naar Nederlandse, Belgische en regionale radiozenders. Kies je favoriete webradio, ontdek themakanalen en bekijk welke muziek er speelt.',
        'heading'=>'Online radio luisteren',
        'text'=>'Met radio. luister je online naar live radio uit Nederland en België. Kies een station in het zenderoverzicht en druk op afspelen. Zoek op zendernaam, bewaar favorieten en stel je eigen zendervolgorde in wanneer deze optie beschikbaar is. Naast landelijke stations vind je regionale radio en themakanalen met verschillende muziekstijlen. Voor zenders die deze informatie aanbieden zie je ook het actuele nummer, de artiest en het programma. Internetradio werkt rechtstreeks in je browser; een FM-ontvanger is niet nodig.'
    ],
    '/kerstradio'=>[
        'group'=>'CHRISTMAS','label'=>'Kerstradio',
        'title'=>'Kerstradio luisteren | Live kerstzenders en kerstmuziek | radio.',
        'description'=>'Ontdek Nederlandse en Belgische kerstzenders op één plek. Luister online naar kerstmuziek, kerstklassiekers en feestelijke radio.',
        'heading'=>'Kerstradio en kerstzenders luisteren',
        'text'=>'Zin in kerstmuziek tijdens het werk, het versieren van de kerstboom of een gezellige avond thuis? In het tabblad Kerst vind je de beschikbare Nederlandse en Belgische kerstzenders. Kies een zender voor kerstklassiekers en feestelijke muziek. De programmering en beschikbaarheid worden bepaald door de omroepen en kunnen per seizoen veranderen. Heb je het tabblad Kerst verborgen, dan kun je het in je persoonlijke instellingen weer inschakelen zolang kerstzenders beschikbaar zijn.'
    ],
    '/nederlandse-radio'=>[
        'group'=>'NL','label'=>'Nederlandse radio',
        'title'=>'Nederlandse radio luisteren | Live radio uit Nederland | radio.',
        'description'=>'Luister online naar landelijke Nederlandse radiozenders. Ontdek muziek, nieuws, sport en themaradio in één overzichtelijke speler.',
        'heading'=>'Nederlandse radiozenders online luisteren',
        'text'=>'In het tabblad NL staan landelijke Nederlandse radiostations en hun beschikbare themakanalen. Wissel tussen muziek, nieuws, sport en talkradio zonder een aparte app voor elke omroep te openen. Zoek een station op naam of ontdek de muziekkanalen bij een zender. Je vindt regionale Nederlandse radio via NL Lokaal. De uitzendingen komen rechtstreeks van de zenders of hun streamingproviders.'
    ],
    '/belgische-radio'=>[
        'group'=>'BE','label'=>'Belgische radio',
        'title'=>'Belgische radio luisteren | Vlaamse radio live | radio.',
        'description'=>'Luister naar Belgische en Vlaamse radiozenders via internet. Ontdek beschikbare muziekzenders, nieuws en themakanalen.',
        'heading'=>'Belgische en Vlaamse radio luisteren',
        'text'=>'Via het tabblad BE luister je naar beschikbare Belgische radiozenders, waaronder Vlaamse stations met muziek, nieuws en actualiteit. Zoek op de naam van je favoriete zender en start de livestream in je browser. Zo kun je ook buiten België naar een station luisteren wanneer de omroep de stream op jouw locatie beschikbaar stelt. Gebruik favorieten om je vertrouwde stations snel terug te vinden.'
    ],
    '/regionale-radio'=>[
        'group'=>'LOCAL_NL','label'=>'Regionale radio',
        'title'=>'Regionale radio luisteren | Lokale Nederlandse radio | radio.',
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
    $pages = SEO_PAGES;
    $stations = array_filter($catalog['stations'], fn($s)=>empty($s['hidden']) && (empty($s['christmas']) || !empty($catalog['settings']['christmasEnabled'])));
    foreach ($pages as $path=>&$page) {
        $group=$page['group'];
        $page['stations']=array_values(array_filter($stations,fn($s)=>
            $group==='' || ($group==='CHRISTMAS' ? !empty($s['christmas']) : empty($s['christmas']) && $s['country']===$group)));
        if ($group!=='' && !$page['stations']) { unset($pages[$path]); continue; }
        foreach (SEO_LIMITS as $field=>$limit) $page[$field]=$catalog['settings']['seo'][$path][$field] ?? $page[$field];
    }
    unset($page);
    return $pages;
}
function seoHead(array $page,string $path): string {
    $url=RADIO_ORIGIN.$path; $title=seoEscape($page['title']); $description=seoEscape($page['description']);
    $schema=json_encode(['@context'=>'https://schema.org','@graph'=>[
        ['@type'=>'WebSite','@id'=>RADIO_ORIGIN.'/#website','url'=>RADIO_ORIGIN.'/','name'=>'radio.','inLanguage'=>'nl'],
        ['@type'=>'WebPage','@id'=>$url.'#page','url'=>$url,'name'=>$page['title'],'description'=>$page['description'],
         'inLanguage'=>'nl','isPartOf'=>['@id'=>RADIO_ORIGIN.'/#website']]
    ]],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_THROW_ON_ERROR);
    return "<title>$title</title>\n<meta name=\"description\" content=\"$description\">\n"
        ."<link rel=\"canonical\" href=\"$url\">\n<meta name=\"radio-directory\" content=\"".seoEscape($page['group'])."\">\n"
        ."<meta property=\"og:type\" content=\"website\"><meta property=\"og:site_name\" content=\"radio.\">\n"
        ."<meta property=\"og:title\" content=\"$title\"><meta property=\"og:description\" content=\"$description\"><meta property=\"og:url\" content=\"$url\">\n"
        ."<meta property=\"og:image\" content=\"".RADIO_ORIGIN."/android-chrome-512x512.png\">\n"
        ."<meta name=\"twitter:card\" content=\"summary\"><meta name=\"twitter:title\" content=\"$title\"><meta name=\"twitter:description\" content=\"$description\">\n"
        ."<meta name=\"twitter:image\" content=\"".RADIO_ORIGIN."/android-chrome-512x512.png\">\n"
        ."<script type=\"application/ld+json\">$schema</script>";
}
function seoContent(array $pages,string $path): string {
    $page=$pages[$path];
    $html='<section class="radio-seo" aria-labelledby="radioSeoHeading"><h2 id="radioSeoHeading">'.seoEscape($page['heading']).'</h2>';
    foreach (preg_split('/\R\s*\R/u',$page['text']) as $paragraph) $html.='<p>'.seoEscape($paragraph).'</p>';
    if ($path!=='/' && $page['stations']) {
        $html.='<details><summary>Beschikbare zenders ('.count($page['stations']).')</summary><ul>';
        foreach ($page['stations'] as $station) $html.='<li>'.seoEscape($station['name']).'</li>';
        $html.='</ul></details>';
    }
    $html.='<nav aria-label="Radio ontdekken">';
    foreach ($pages as $url=>$entry) if ($url!==$path) $html.='<a href="'.seoEscape($url).'">'.seoEscape($entry['label']).'</a> ';
    return $html.'</nav></section>';
}
function seoSitemap(array $pages): string {
    $xml='<?xml version="1.0" encoding="UTF-8"?>'."\n".'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    foreach (array_keys($pages) as $path) $xml.='<url><loc>'.RADIO_ORIGIN.$path.'</loc></url>';
    return $xml.'</urlset>';
}
