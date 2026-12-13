<?php
declare(strict_types=1);
require_once __DIR__.'/seo.php';

// The same canonical registry and renderer used by player.php; no separate
// JS approximation and no outgoing requests from the administrator's server.
function seoAudit(array $catalog,string $webRoot): array {
    $brand=radioBrand($catalog);
    $categories=seoPages($catalog);
    $pages=$categories+seoStationPages($categories,$brand);
    $rows=[]; $titles=[]; $descriptions=[];
    foreach ($pages as $path=>$page) {
        $station=$page['station']??null;
        $issues=[];
        $row=['path'=>$path,'label'=>$page['label'],'stationId'=>$station['id']??null,
            'title'=>$page['title'],'description'=>$page['description'],
            'canonical'=>$brand['publicOrigin'].$path,'issues'=>[]];
        foreach (['title','description'] as $field) {
            $value=trim($page[$field]);
            if ($value==='') $issues[]=$field==='title'?'Titel ontbreekt':'Meta-omschrijving ontbreekt';
            elseif ($field==='title') $titles[strtolower(preg_replace('/\s+/u',' ',$value))][]=$path;
            else $descriptions[strtolower(preg_replace('/\s+/u',' ',$value))][]=$path;
        }
        if ($station!==null) {
            $row['editorial']=seoStationText($station)!=='';
            if (!$row['editorial']) $issues[]='Aanvullende zendertekst ontbreekt';
            $logo=$station['logo']??'';
            if ($logo==='') {$row['logo']='missing';$issues[]='Logo ontbreekt';}
            elseif (str_starts_with($logo,'/')) {
                $row['logo']=is_file($webRoot.$logo)?'local':'missing';
                if ($row['logo']==='missing') $issues[]='Lokaal logobestand ontbreekt';
            } else {$row['logo']='external';$issues[]='Extern logo niet gecontroleerd';}
            $row['stream']='untested';
        } else {
            $row['stationCount']=count($page['stations']);
        }
        $row['issues']=$issues;
        $rows[$path]=$row;
    }
    foreach (['Dubbele titel'=>$titles,'Dubbele meta-omschrijving'=>$descriptions] as $label=>$groups) {
        foreach ($groups as $paths) if (count($paths)>1) foreach ($paths as $path) $rows[$path]['issues'][]=$label;
    }
    $inactive=[];
    foreach (SEO_PAGES as $path=>$page) if (!isset($categories[$path])) $inactive[]=['path'=>$path,'label'=>$page['label']];
    return ['rows'=>array_values($rows),'inactive'=>$inactive,
        'stationCount'=>count($pages)-count($categories),
        'categoryCount'=>count(array_filter($categories,fn($page)=>empty($page['info']))),
        'informationCount'=>count(array_filter($categories,fn($page)=>!empty($page['info']))),
        'indexable'=>$brand['indexable'],'origin'=>$brand['publicOrigin']];
}
