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
expect(count(SEO_EDITORIAL_REVIEW)===71,'All 71 reviewed active stations');
$categories=seoPages($seed['catalog']);
$brand=radioBrand($seed['catalog']);
$stationPages=seoStationPages($categories,$brand);
// SEO observation state is derived, not a catalog migration. All clocks and
// notifications are simulated: CI never contacts a production site or IndexNow.
require_once '/opt/radio/seo-indexing.php';
$firstTime=strtotime('2026-12-27T10:00:00Z');
$secondTime=$firstTime+3600;
$hashA=str_repeat('a',64); $hashB=str_repeat('b',64); $hashC=str_repeat('c',64);
$baseline=seoIndexObserve(null,['/'=>$hashA,'/radio/538'=>$hashA,'/radio/old'=>$hashB],$hashA,$firstTime,true);
expect($baseline['pending']===[] && $baseline['pages']['/']['lastmod']===null,'First observation never invents dates or submits existing URLs');
$changed=seoIndexObserve($baseline,['/'=>$hashA,'/radio/538'=>$hashB,'/radio/new'=>$hashC],$hashB,$secondTime,true);
expect($changed['pending']===['/radio/538','/radio/new','/radio/old'],'Only added changed and removed URLs');
expect($changed['pages']['/']['lastmod']===null && $changed['pages']['/radio/538']['lastmod']==='2026-12-27' && $changed['pages']['/radio/new']['lastmod']==='2026-12-27','Only changes within a known UTC day receive lastmod');
$retry=seoIndexObserve($changed,['/'=>$hashA,'/radio/538'=>$hashB,'/radio/new'=>$hashC],$hashB,$secondTime+60,true);
expect($retry['pending']===$changed['pending'] && $retry['pages']===$changed['pages'],'Unchanged content retains dates and pending retry without duplication');
$retry['pending']=[];
$nextDay=seoIndexObserve($retry,['/'=>$hashB,'/radio/538'=>$hashB,'/radio/new'=>$hashC],$hashC,$firstTime+86400,true);
expect($nextDay['pending']===['/'] && $nextDay['pages']['/']['lastmod']===null && $nextDay['pages']['/radio/538']['lastmod']==='2026-12-27','Unknown cross-day change date omitted, known dates retained');
expect(seoIndexDates($changed,$hashB)===['/radio/538'=>'2026-12-27','/radio/new'=>'2026-12-27'] && seoIndexDates($changed,$hashA)===[],'Stale snapshot cannot publish lastmod');
expect(seoIndexStateValid($changed,$secondTime) && !seoIndexStateValid($changed,$firstTime),'Future or malformed state rejected');
$bad=$changed; $bad['pending'][]='/beheer/api.php';
expect(!seoIndexStateValid($bad,$secondTime),'Private route cannot be queued');
$payload=seoIndexPayload($changed['pending'],'test-public-key');
expect($payload['host']==='radiodirect.nl' && $payload['keyLocation']==='https://radiodirect.nl/indexnow-key.txt' && $payload['urlList']===array_map(fn($p)=>'https://radiodirect.nl'.$p,$changed['pending']),'Only canonical public URL payload, including removed URLs');
expect(!seoIndexKeyValid('bad') && !seoIndexKeyValid('bad/key') && seoIndexKeyValid('test-public-key'),'IndexNow key validation');
$trackingEnv=getenv('RADIO_SEO_TRACKING_ENABLED');
putenv('RADIO_SEO_TRACKING_ENABLED=1');
$publicBrand=array_replace($brand,['publicOrigin'=>'https://radiodirect.nl','indexable'=>true]);
expect(seoIndexVerificationKey($publicBrand,'radiodirect.nl','GET','test-public-key')==='test-public-key','Canonical public verification key');
expect(seoIndexVerificationKey($publicBrand,'radiodirect.nl','HEAD','test-public-key')==='test-public-key','HEAD verification allowed');
foreach (['radio.holox.nl','www.radiodirect.nl','attacker.example'] as $host)
    expect(seoIndexVerificationKey($publicBrand,$host,'GET','test-public-key')===null,'Verification denied on '.$host);
expect(seoIndexVerificationKey($publicBrand,'radiodirect.nl','POST','test-public-key')===null,'Verification accepts only GET/HEAD');
expect(seoIndexVerificationKey(array_replace($publicBrand,['indexable'=>false]),'radiodirect.nl','GET','test-public-key')===null,'Prelaunch key denied');
expect(seoIndexVerificationKey(array_replace($publicBrand,['publicOrigin'=>'https://radio.example.test']),'radio.example.test','GET','test-public-key')===null,'Nonproduction key denied');
putenv('RADIO_SEO_TRACKING_ENABLED=0');
expect(seoIndexVerificationKey($publicBrand,'radiodirect.nl','GET','test-public-key')===null,'Opt-in required');
putenv($trackingEnv===false?'RADIO_SEO_TRACKING_ENABLED':'RADIO_SEO_TRACKING_ENABLED='.$trackingEnv);
$trackingOnly=seoIndexObserve($baseline,['/'=>$hashB],$hashC,$secondTime,false);
expect($trackingOnly['pending']===[] && $trackingOnly['pages']['/']['lastmod']==='2026-12-27','Tracking without network submission');
$removedCategory=seoIndexObserve(null,['/'=>$hashA,'/old-category'=>$hashB],$hashA,$firstTime,true);
$removedCategory=seoIndexObserve($removedCategory,['/'=>$hashA],$hashA,$secondTime,true);
expect($removedCategory['pending']===['/old-category'],'Former category URL remains eligible for deletion notification');
$stateFile=tempnam(sys_get_temp_dir(),'radio-seo-test-');
expect($stateFile!==false,'Temporary SEO state file');
try {
    seoIndexWriteState($stateFile,$changed);
    expect(seoIndexReadState($stateFile,$secondTime)===$changed,'Atomic SEO state roundtrip');
    file_put_contents($stateFile,'invalid JSON');
    try {
        seoIndexReadState($stateFile,$secondTime);
        throw new RuntimeException('Corrupt state accepted');
    } catch (JsonException $expected) {}
} finally { unlink($stateFile); }
$xml=seoSitemap($stationPages,$brand,['/radio/538'=>'2026-12-27','/radio/qmusic'=>'invalid<date>']);
expect(str_contains($xml,'/radio/538</loc><lastmod>2026-12-27</lastmod>') && !str_contains($xml,'invalid<date>') && substr_count($xml,'<lastmod>')===1,'Sitemap includes only known valid dates');
$allPages=$categories+$stationPages;
$template=(string)file_get_contents('/var/www/html/radio.html');
$beforeHashes=seoIndexPageHashes($allPages,$brand,$template);
$changedPages=$allPages;
$changedPages['/radio/538']['description']='Andere werkelijk gepubliceerde beschrijving';
$afterHashes=seoIndexPageHashes($changedPages,$brand,$template);
expect($beforeHashes['/radio/538']!==$afterHashes['/radio/538'] && $beforeHashes['/radio/qmusic']===$afterHashes['/radio/qmusic'],'Page-specific SEO fingerprint');
expect(seoIndexSnapshotKey($allPages,$brand,'build-aaaaaaaaaaaa')!==seoIndexSnapshotKey($changedPages,$brand,'build-aaaaaaaaaaaa'),'Content invalidates snapshot');
expect(seoIndexSnapshotKey($allPages,$brand,'build-aaaaaaaaaaaa')!==seoIndexSnapshotKey($allPages,$brand,'build-bbbbbbbbbbbb'),'Release invalidates snapshot');

// Exercise the actual sitemap reader and its production-origin guard without
// starting the network observer. The file is derived state in this fresh,
// disposable container, never a production data volume.
$statePath=DATA_DIR.'/'.SEO_INDEX_STATE;
expect(!file_exists($statePath) && !is_link($statePath),'Fresh isolated SEO state');
$localBuild=seoIndexLocalBuild();
expect($localBuild!==null,'Container build fingerprint available');
$stateNow=time();
$stateSnapshot=seoIndexSnapshotKey($allPages,$publicBrand,$localBuild);
$sidecar=seoIndexObserve(null,$beforeHashes,$stateSnapshot,$stateNow,false);
$knownDay=gmdate('Y-m-d',$stateNow);
$sidecar['pages']['/radio/538']['lastmod']=$knownDay;
try {
    putenv('RADIO_SEO_TRACKING_ENABLED=1');
    expect(seoIndexSitemapDates($allPages,$publicBrand,true)===[],'Missing state falls back safely');
    seoIndexWriteState($statePath,$sidecar);
    expect(seoIndexSitemapDates($allPages,$publicBrand,true)===['/radio/538'=>$knownDay],'Matching observed sitemap date');
    $verifiedXml=seoSitemap($allPages,$publicBrand,seoIndexSitemapDates($allPages,$publicBrand,true));
    expect(substr_count($verifiedXml,'<lastmod>')===1 && str_contains($verifiedXml,'/radio/538</loc><lastmod>'.$knownDay.'</lastmod>'),'Only verified date reaches XML');
    expect(seoIndexSitemapDates($allPages,$publicBrand,false)===[],'Noncanonical host cannot use observation dates');
    expect(seoIndexSitemapDates($allPages,$brand,true)===[],'Other origin cannot use production observation dates');
    expect(seoIndexSitemapDates($changedPages,$publicBrand,true)===[],'Changed publication cannot reuse stale sitemap dates');
    putenv('RADIO_SEO_TRACKING_ENABLED=0');
    expect(seoIndexSitemapDates($allPages,$publicBrand,true)===[],'Disabled tracking suppresses stored dates');
    putenv('RADIO_SEO_TRACKING_ENABLED=1');
    $sidecar['snapshot']=seoIndexSnapshotKey($allPages,$publicBrand,$localBuild==='build-aaaaaaaaaaaa'?'build-bbbbbbbbbbbb':'build-aaaaaaaaaaaa');
    seoIndexWriteState($statePath,$sidecar);
    expect(seoIndexSitemapDates($allPages,$publicBrand,true)===[],'Different deployment cannot reuse stale sitemap dates');
    file_put_contents($statePath,'invalid JSON');
    expect(seoIndexSitemapDates($allPages,$publicBrand,true)===[],'Corrupt sidecar keeps sitemap usable');
} finally {
    if (is_file($statePath)) unlink($statePath);
    putenv($trackingEnv===false?'RADIO_SEO_TRACKING_ENABLED':'RADIO_SEO_TRACKING_ENABLED='.$trackingEnv);
}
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
    expect(seoReviewedStationSources($empty)===[],'No reviewed sources with empty editorial '.$id);
    $renamed=$station; $renamed['name']='Eigen zendernaam';
    expect(seoReviewedStationField($renamed,'seoDescription')===($station['seoDescription']??null),'Renamed station unchanged '.$id);
    expect(seoReviewedStationSources($renamed)===[],'No reviewed sources for renamed station '.$id);
    expect(seoReviewedStationSources($station)===($review['sources']??[]),'Reviewed sources match '.$id);
    $customText=$station; $customText['seoText']='Eigen redactionele tekst';
    expect(seoReviewedStationSources($customText)===[],'No reviewed sources for custom editorial '.$id);
    $page=$stationPages['/radio/'.$id];
    expect($page['title']===brandText($review['new']['seoTitle'],$brand),'Rendered reviewed title '.$id);
    expect($page['description']===brandText($review['new']['seoDescription'],$brand),'Rendered reviewed description '.$id);
    expect(str_starts_with($page['text'],$review['new']['seoText']),'Rendered reviewed editorial '.$id);
    $titles[]=$page['title']; $descriptions[]=$page['description'];
    $related=seoRelatedStations($categories['/']['stations'],$station);
    expect(count($related)<=6 && !in_array($id,array_column($related,'id'),true),'Related links bounded '.$id);
    foreach ($related as $other) expect((bool)($other['christmas']??false)===(bool)($station['christmas']??false),'Seasonal link separation '.$id);
}
expect(count(array_unique($titles))===71 && count(array_unique($descriptions))===71,'Reviewed metadata unique for all 71 stations');
expect(seoReviewedRelatedPriority($map['qmusic'],$map['qmusicnl'])>0,'Main Qmusic connects to new theme');
expect(seoReviewedRelatedPriority($map['radio2limburg'],$map['radio2antwerpen'])>0,'Regional Radio2 connects to new edition');
$custom=$map['qmusicnl'];$custom['name']='Eigen zender';
expect(seoReviewedRelatedPriority($map['qmusic'],$custom)===0,'No curated link to renamed identity');
$filtered=$seed['catalog']; foreach ($filtered['stations'] as &$s) if($s['id']==='qmusicnl') $s['hidden']=true; unset($s);
$visible=seoPages($filtered);
expect(!in_array('qmusicnl',array_column(seoRelatedStations($visible['/']['stations'],$map['qmusic']),'id'),true),'Hidden related excluded');
// Keyword-intent regression: the main broadcast and its chart stream are
// independent entities, never competing copies or aliases of each other.
$main538=$stationPages['/radio/538'];
$chart538=$stationPages['/radio/538top50'];
expect(str_starts_with($main538['title'],'Radio 538 live luisteren'),'Main 538 listening intent');
expect(str_starts_with($chart538['title'],'538 Top 50 themakanaal luisteren'),'Chart-specific listening intent');
expect(str_contains($main538['description'],'reguliere uitzending'),'Main broadcast description');
expect(str_contains($chart538['description'],'afzonderlijke themastream'),'Chart stream description');
expect(in_array('538',array_column(seoRelatedStations($categories['/']['stations'],$map['538top50']),'id'),true),'Chart links back to the main broadcast');
expect(str_contains($categories['/']['description'],'zonder app'),'Homepage browser listening intent');
expect(str_contains($categories['/']['text'],'telefoon, tablet of computer'),'Homepage device guidance');
expect(str_contains($categories['/regionale-radio']['text'],'provincienaam'),'Regional listening intent');
expect(readCatalog()===$seed,'SEO review does not modify catalog');

// Editorial snippet targets, not limits on custom CMS metadata.
$snippetBrand=$brand;
$snippetBrand['name']='RadioDirect';
foreach (['/','/carnavalsradio','/carnavalsradio-limburg','/carnavalsradio-brabant','/carnavalsradio-belgie','/kerstradio','/nederlandse-radio','/regionale-radio'] as $path) {
    expect(mb_strlen(brandText(SEO_PAGES[$path]['title'],$snippetBrand))<=60,'Compact title '.$path);
}
$snippetDescriptions=[];
foreach (SEO_PAGES as $path=>$definition) {
    if (!isset($definition['hitlist']) && !in_array($path,['/dance-radio','/feest-radio','/jazz-soul-radio','/kinder-radio'],true)) continue;
    $description=brandText($definition['description'],$snippetBrand);
    expect(mb_strlen($description)>=70 && mb_strlen($description)<=160,'Useful description length '.$path);
    $snippetDescriptions[]=$description;
}
expect(count($snippetDescriptions)===27 && count(array_unique($snippetDescriptions))===27,'Unique audited descriptions');


$hitlistCatalog=$seed['catalog'];
$hitlistCatalog['settings']['hitlistPromotions']=[
    '/top-2000'=>['mode'=>'auto','start'=>'2027-12-25','end'=>'2027-12-31'],
    '/kink-1500'=>['mode'=>'on','start'=>'','end'=>''],
    '/538-party-top-1000'=>['mode'=>'off','start'=>'','end'=>'']
];
$validatedHitlist=validateCatalog($hitlistCatalog);
expect($validatedHitlist['settings']['hitlistPromotions']===$hitlistCatalog['settings']['hitlistPromotions'],'Promotion roundtrip');
$before=new DateTimeImmutable('2027-12-24T22:59:59Z');
$start=new DateTimeImmutable('2027-12-24T23:00:00Z');
$end=new DateTimeImmutable('2027-12-31T23:00:00Z');
foreach ([$before,$start,$end] as $moment) {
    $pages=seoPages($validatedHitlist,$moment);
    expect(isset($pages['/top-2000'],$pages['/kink-1500']),'Evergreen hitlists');
    expect(array_column($pages['/top-2000']['stations'],'id')===['npo2'],'NPO Radio 2 exact stream identity');
    $links=array_column(seoHitlistLinks($pages,'/'),'href');
    expect(in_array('/top-2000',$links,true)===($moment===$start),'Inclusive Amsterdam date boundary');
    expect(in_array('/kink-1500',$links,true)&&!in_array('/538-party-top-1000',$links,true),'Manual override');
    expect(seoHitlistLinks($pages,'/top-2000')===[['href'=>'/radio/npo2','label'=>'Luister live naar NPO Radio 2','directory'=>false]],'Direct listening CTA');
    expect(str_contains(seoSitemap($pages,$brand),$brand['publicOrigin'].'/top-2000'),'Stable sitemap off season');
}
expect(radioHitlistPromotionActive([], '/top-2000',new DateTimeImmutable('2026-12-27T12:00:00Z')),'Verified 2026 initial banner');
expect(!radioHitlistPromotionActive([], '/top-2000',new DateTimeImmutable('2027-01-01T00:00:00Z')),'No unverified annual dates');
foreach (['/unknown'=>['mode'=>'on','start'=>'','end'=>''],'/top-2000'=>['mode'=>'auto','start'=>'2027-02-30','end'=>'2027-03-01']] as $path=>$badPlan) {
    $bad=$hitlistCatalog;$bad['settings']['hitlistPromotions']=[$path=>$badPlan];
    try { validateCatalog($bad); throw new RuntimeException('Invalid promotion accepted'); }
    catch (InvalidArgumentException $expected) {}
}
$hiddenHitlist=$validatedHitlist;
foreach ($hiddenHitlist['stations'] as &$item) if($item['id']==='npo2') $item['hidden']=true;
unset($item);
$hiddenPages=seoPages($hiddenHitlist,$start);
expect(!isset($hiddenPages['/top-2000'])&&!in_array('/top-2000',array_column(seoHitlistLinks($hiddenPages,'/'),'href'),true),'Hidden station cannot be promoted');

// Use actual rendered page fingerprints across a deterministic Amsterdam
// promotion boundary, then hide the only station belonging to the hitlist.
$beforePromotion=seoPages($validatedHitlist,$before);
$beforePromotion+=seoStationPages($beforePromotion,$brand);
$activePromotion=seoPages($validatedHitlist,$start);
$activePromotion+=seoStationPages($activePromotion,$brand);
$hiddenPages+=seoStationPages($hiddenPages,$brand);
$beforePromotionHashes=seoIndexPageHashes($beforePromotion,$brand,$template);
$activePromotionHashes=seoIndexPageHashes($activePromotion,$brand,$template);
$hiddenPromotionHashes=seoIndexPageHashes($hiddenPages,$brand,$template);
expect(array_keys($beforePromotionHashes)===array_keys($activePromotionHashes),'Banner activation preserves canonical URL set');
expect($beforePromotionHashes['/']!==$activePromotionHashes['/'],'Banner change invalidates homepage fingerprint');
expect($beforePromotionHashes['/top-2000']===$activePromotionHashes['/top-2000'],'Banner schedule does not alter evergreen hitlist content');
$promotionBaseline=seoIndexObserve(null,$beforePromotionHashes,seoIndexSnapshotKey($beforePromotion,$brand,$localBuild),$before->getTimestamp(),true);
$promotionChanged=seoIndexObserve($promotionBaseline,$activePromotionHashes,seoIndexSnapshotKey($activePromotion,$brand,$localBuild),$start->getTimestamp(),true);
expect($promotionChanged['pending']===['/'],'Only changed homepage queued at hitlist promotion boundary');
$promotionChanged['pending']=[];
$withdrawn=seoIndexObserve($promotionChanged,$hiddenPromotionHashes,seoIndexSnapshotKey($hiddenPages,$brand,$localBuild),$start->getTimestamp()+1,true);
expect(!isset($withdrawn['pages']['/radio/npo2']) && !isset($withdrawn['pages']['/top-2000']),'Withdrawn pages removed from observation');
expect(in_array('/radio/npo2',$withdrawn['pending'],true) && in_array('/top-2000',$withdrawn['pending'],true),'Station and dependent hitlist both queued on withdrawal');
$withdrawnXml=seoSitemap($hiddenPages,$brand);
expect(!str_contains($withdrawnXml,'/radio/npo2</loc>') && !str_contains($withdrawnXml,'/top-2000</loc>'),'Withdrawal removes both URLs from sitemap');


$config = validateCatalog($seed['catalog']);
expect($config === $seed['catalog'], 'Seed fields must round-trip without changes.');
expect($seed['revision'] === 0 && count($config['stations']) === 160, 'Bundled catalog');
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
