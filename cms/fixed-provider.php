<?php
declare(strict_types=1);
require_once __DIR__.'/public-guard.php';

// Exact fixed sources. No request parameter can supply a URL or redirect target.
function radioFixedProviderSources(): array {
    return [
        '538'=>['type'=>'talpa-home','url'=>'https://www.538.nl/'],
        'skyradio'=>['type'=>'talpa-home','url'=>'https://www.skyradio.nl/'],
        'radio10'=>['type'=>'talpa-home','url'=>'https://www.radio10.nl/'],
        'veronica'=>['type'=>'mediahuis-home','url'=>'https://www.radioveronica.nl/'],
        '100nl'=>['type'=>'mediahuis-home','url'=>'https://www.100p.nl/'],
        'slam'=>['type'=>'mediahuis-home','url'=>'https://www.slam.nl/'],
        'bnr'=>['type'=>'bnr-mini','url'=>'https://mini-player.bnr.nl/'],
        'arrow'=>['type'=>'arrow','url'=>'https://player.arrow.nl/index.php?c=Arrow%20Classic%20Rock'],
    ];
}
function radioProviderText(mixed $value): string {
    if (!is_string($value)) return '';
    $text=preg_replace('/[\p{Z}\s\x00-\x1f\x7f]+/u',' ',trim($value));
    if (!is_string($text) || $text==='' || strlen($text)>250 ||
        preg_match('~https?://|<|>|^(unknown|undefined|null|offline|unavailable)$~i',$text)) return '';
    return trim($text);
}

// Recognize only the on-air section; do not treat unrelated headlines as programmes.
// null = unexpected payload/source unavailable, empty = recognized, no current value.
function radioExtractProviderPayload(string $type,string $body): ?array {
    if ($type==='arrow') {
        $data=json_decode($body,true);
        if (!is_array($data) || !array_key_exists('artist',$data) || !array_key_exists('title',$data) ||
            !(is_string($data['artist']) || $data['artist']===null) ||
            !(is_string($data['title']) || $data['title']===null)) return null;
        return ['artist'=>radioProviderText($data['artist']),'title'=>radioProviderText($data['title'])];
    }
    if (!in_array($type,['talpa-home','mediahuis-home','bnr','bnr-mini'],true) || $body==='') return null;
    $dom=new DOMDocument();
    if (!@$dom->loadHTML('<?xml encoding="UTF-8">'.$body,LIBXML_NONET|LIBXML_NOERROR|LIBXML_NOWARNING)) return null;
    $xp=new DOMXPath($dom);
    foreach ($xp->query('//script|//style|//noscript|//template|//svg|//*[@hidden]|//*[@aria-hidden="true"]') as $node) {
        $node->parentNode?->removeChild($node);
    }
    if ($type==='bnr-mini') {
        foreach ($xp->query('//body//a[@href]') as $link) {
            $href=$link->getAttribute('href');
            if (!preg_match('~^https://(?:www\.)?bnr\.nl/~i',$href)) continue;
            $value=radioProviderText($link->textContent);
            if (!preg_match('/^(.+?)\s*(\d{1,2}:\d{2})\s*[-–]\s*\d{1,2}:\d{2}\s*uur$/ui',$value,$m)) continue;
            $title=radioProviderText($m[1]);
            if ($title!=='') return ['program'=>$title];
        }
        return null;
    }
    if ($type==='mediahuis-home') {
        // Mediahuis live title appears directly before the "Eerder op" playlist
        // heading. Require that boundary; never use article/section headings.
        $candidate='';
        $count=0;
        foreach ($xp->query('//body//h1|//body//h2') as $heading) {
            if (++$count>12) break;
            $value=radioProviderText($heading->textContent);
            if (preg_match('/^eerder op\b/i',$value)) {
                return $candidate!==''?['program'=>$candidate]:null;
            }
            if ($heading->nodeName==='h2' && $value!=='' &&
                !preg_match('/^(acties|nieuws|ontdek|playlist|programma|stations|radiozenders|home|live)$/i',$value)) {
                if ($candidate==='') $candidate=$value;
            }
        }
        return null;
    }
    // Talpa publishes "Nu Live" followed by the on-air h3 and timeslot;
    // BNR is accepted only when the on-air section can be recognized too.
    $distance=null;
    foreach ($xp->query('//body//text()[normalize-space(.)!=""]|//body//h3') as $node) {
        $value=radioProviderText($node->textContent);
        if ($value==='') continue;
        if ($node->nodeType===XML_TEXT_NODE &&
            preg_match($type==='bnr'?'/^(nu live|nu op bnr|live op bnr):?$/i':'/^nu live:?$/i',$value)) {
            $distance=0;
            continue;
        }
        if ($distance===null) continue;
        if (++$distance>20) return null;
        if ($node->nodeName==='h3') {
            if (preg_match('/^(nieuws|acties|playlist|programmering|luister ook naar|speciaal voor jou|radiozenders|meer zenders)$/i',$value)) return null;
            return ['program'=>$value];
        }
    }
    return null;
}

// DNS pinning, verified HTTPS, no redirect, no visitor data, bounded download.
function radioReadFixedProvider(array $source): ?array {
    $ch=radioPinnedCurl($source['url'],'program');
    if (!$ch) return null;
    $body='';
    try {
        $ok=curl_setopt_array($ch,[
            CURLOPT_CONNECTTIMEOUT_MS=>1800,CURLOPT_TIMEOUT_MS=>4500,
            CURLOPT_ENCODING=>'',CURLOPT_USERAGENT=>'RadioDirect/1.0',
            CURLOPT_HTTPHEADER=>['Accept: '.($source['type']==='arrow'?'application/json':'text/html,application/xhtml+xml'),'Accept-Language: nl-NL,nl;q=0.9'],
            CURLOPT_WRITEFUNCTION=>static function($ch,$chunk) use (&$body) {
                if (strlen($body)+strlen($chunk)>2*1024*1024) return 0;
                $body.=$chunk;
                return strlen($chunk);
            }
        ]) && curl_exec($ch)!==false;
        $status=(int)curl_getinfo($ch,CURLINFO_HTTP_CODE);
        if (!$ok) { radioLogUpstreamFailure('program','curl',curl_errno($ch)); return null; }
        if ($status!==200) { radioLogUpstreamFailure('program','http',$status); return null; }
        // Do not mistake edge challenge documents for an empty programme.
        return radioExtractProviderPayload($source['type'],$body);
    } finally { curl_close($ch); }
}
