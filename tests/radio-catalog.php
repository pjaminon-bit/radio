<?php
declare(strict_types=1);
// Run only inside a fresh, disposable RADIO test container.
require '/opt/radio/storage.php';
require '/opt/radio/validate.php';
function expect(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}
expect(!is_file(CATALOG_DB), 'Use a fresh test volume.');
$seed = readCatalog();

 // Editorial defaults are shared by the public renderer and CMS audit, without
 // touching the persisted catalogue or replacing explicit custom fields.
$map=array_column($seed['catalog']['stations'],null,'id');
expect(count(SEO_EDITORIAL_REVIEW)===65,'All reviewed active stations');
$categories=seoPages($seed['catalog']);
$brand=radioBrand($seed['catalog']);
$stationPages=seoStationPages($categories,$brand);
$titles=[]; $descriptions=[];
foreach (SEO_EDITORIAL_REVIEW as $id=>$review) {
    $station=$map[$id];
    expect(seoEditorialIdentity($station,$review),'Reviewed identity '.$id);
    foreach ($review['new'] as $field=>$value) {
        expect(seoReviewedStationField($station,$field)===$value,'Effective default '.$id.' '.$field);
        $custom=$station; $custom[$field]='Eigen tekst '.$field;
        expect(seoReviewedStationField($custom,$field)===$custom[$field],'Custom field preserved '.$id.' '.$field);
    }
    $empty=$station; $empty['seoText']='';
    expect(seoStationText($empty)==='','Explicit empty editorial preserved '.$id);
    $renamed=$station; $renamed['name']='Eigen zendernaam';
    expect(seoReviewedStationField($renamed,'seoDescription')===($station['seoDescription']??null),'Renamed station unchanged '.$id);
    $page=$stationPages['/radio/'.$id];
    expect($page['title']===brandText($review['new']['seoTitle'],$brand),'Rendered reviewed title '.$id);
    expect($page['description']===brandText($review['new']['seoDescription'],$brand),'Rendered reviewed description '.$id);
    expect(str_starts_with($page['text'],$review['new']['seoText']),'Rendered reviewed editorial '.$id);
    $titles[]=$page['title']; $descriptions[]=$page['description'];
    $related=seoRelatedStations($categories['/']['stations'],$station);
    expect(count($related)<=6 && !in_array($id,array_column($related,'id'),true),'Related links bounded '.$id);
    foreach ($related as $other) expect((bool)($other['christmas']??false)===(bool)($station['christmas']??false),'Seasonal link separation '.$id);
}
expect(count(array_unique($titles))===65 && count(array_unique($descriptions))===65,'Reviewed metadata unique');
expect(seoReviewedRelatedPriority($map['qmusic'],$map['qmusicnl'])>0,'Main Qmusic connects to new theme');
expect(seoReviewedRelatedPriority($map['radio2limburg'],$map['radio2antwerpen'])>0,'Regional Radio2 connects to new edition');
$custom=$map['qmusicnl'];$custom['name']='Eigen zender';
expect(seoReviewedRelatedPriority($map['qmusic'],$custom)===0,'No curated link to renamed identity');
$filtered=$seed['catalog']; foreach ($filtered['stations'] as &$s) if($s['id']==='qmusicnl') $s['hidden']=true; unset($s);
$visible=seoPages($filtered);
expect(!in_array('qmusicnl',array_column(seoRelatedStations($visible['/']['stations'],$map['qmusic']),'id'),true),'Hidden related excluded');
expect(readCatalog()===$seed,'SEO review does not modify catalog');

$config = validateCatalog($seed['catalog']);
expect($config === $seed['catalog'], 'Seed fields must round-trip without changes.');
expect($seed['revision'] === 0 && count($config['stations']) === 150, 'Bundled catalog');
$seasonal = array_values(array_filter($config['stations'],fn($s)=>!empty($s['christmas'])));
expect(count($seasonal)===6,'Six Christmas channels');
expect(array_column($seasonal,'country')===['NL','NL','BE','BE','BE','BE'],'Country classification');
expect($config['settings']['christmasEnabled']===true,'Default global setting');
$invalid=$config;
$invalid['settings']['defaultStation']=$seasonal[0]['id'];
try { validateCatalog($invalid); throw new RuntimeException('Christmas default accepted'); }
catch (InvalidArgumentException $expected) {}
$invalid=$config;
$invalid['settings']['christmasEnabled']='false';
try { validateCatalog($invalid); throw new RuntimeException('Invalid Christmas flag accepted'); }
catch (InvalidArgumentException $expected) {}
$copy = $config['stations'][0];
$copy['id'] = 'test-zender';
$copy['country'] = 'BE';
array_unshift($config['stations'], $copy);
$config['stations'][1]['hidden'] = true;
$config['settings'] = ['defaultStation'=>'test-zender','showThemes'=>false,'christmasEnabled'=>true,'disabledMenu'=>['order','dark','sleep']];
expect(publish(validateCatalog($config),0), 'First publication');
expect(!publish($seed['catalog'],0), 'Stale revision must fail');
expect(readCatalog()['catalog'] === $config, 'Published order, settings and visibility');
$invalid = $config;
$invalid['settings']['defaultStation'] = $config['stations'][1]['id'];
try { validateCatalog($invalid); throw new RuntimeException('Hidden default accepted'); }
catch (InvalidArgumentException $expected) {}
ob_start();
require '/var/www/html/player.php';
$html = ob_get_clean();
expect(preg_match('/const radioCatalog = (\{[^\n]+\});/', $html, $matches) === 1, 'Published player');
$public = json_decode($matches[1],true,64,JSON_THROW_ON_ERROR);
expect($public['settings']['disabledMenu'] === ['order','dark','sleep'], 'Published menu settings');
expect($public['stations'][0]['id'] === 'test-zender', 'Published station');
expect(!in_array($invalid['settings']['defaultStation'],array_column($public['stations'],'id'),true), 'Hidden station');
array_shift($config['stations']);
$config['settings']['defaultStation']=$config['stations'][1]['id'];
expect(publish(validateCatalog($config),1), 'Delete a station');
echo "Catalog validation, publication, conflict handling and player rendering passed.\n";
