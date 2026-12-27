<?php
declare(strict_types=1);
// Empty disposable container only. Simulate a published pre-Christmas catalog.
require '/opt/radio/storage.php';
require '/opt/radio/validate.php';
function expect(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}
expect(!is_file(CATALOG_DB),'Use an empty test database');
$seed=readCatalog()['catalog'];
$window=['start'=>'2026-11-15','end'=>'2027-01-06'];
$planned=$seed;
$planned['settings']['christmasSchedule']=$window;
expect(validateCatalog($planned)===$planned,'Schedule round-trip');
foreach ([
    ['2026-11-14T22:59:59Z',false],
    ['2026-11-14T23:00:00Z',true],
    ['2027-01-06T22:59:59Z',true],
    ['2027-01-06T23:00:00Z',false],
    ['2027-11-20T12:00:00Z',false]
] as [$instant,$expected]) {
    $clock=new DateTimeImmutable($instant);
    expect(radioChristmasAvailable($planned['settings'],$clock)===$expected,'Local boundary '.$instant);
    $categories=seoPages($planned,$clock);
    $pages=$categories+seoStationPages($categories,radioBrand($planned));
    expect(isset($pages['/kerstradio'],$pages['/radio/qchristmas'])===$expected,'SEO routes agree '.$instant);
    expect(str_contains(seoSitemap($pages,radioBrand($planned)),'/radio/qchristmas')===$expected,'Sitemap agrees '.$instant);
}
$summer=['christmasEnabled'=>true,'christmasSchedule'=>['start'=>'2027-07-01','end'=>'2027-07-01']];
expect(radioChristmasAvailable($summer,new DateTimeImmutable('2027-06-30T22:00:00Z')),'DST and one-day period');
expect(!radioChristmasAvailable($summer,new DateTimeImmutable('2027-07-01T22:00:00Z')),'DST exclusive next midnight');
expect(!radioChristmasAvailable(['christmasEnabled'=>false,'christmasSchedule'=>$window],new DateTimeImmutable('2026-12-25T12:00:00Z')),'Manual off overrides plan');
expect(radioChristmasAvailable($seed['settings']),'Legacy manual on unchanged');
foreach ([null,[],['start'=>'2026-02-29','end'=>'2027-01-06'],['start'=>'2027-01-07','end'=>'2027-01-06'],['start'=>'2026-11-15','end'=>'2027-01-06','extra'=>true],['start'=>1,'end'=>'2027-01-06'],['start'=>'2026-11-15T00:00:00','end'=>'2027-01-06']] as $invalid) {
    $bad=$seed;$bad['settings']['christmasSchedule']=$invalid;
    try {validateCatalog($bad);throw new RuntimeException('Invalid Christmas schedule accepted');}
    catch (InvalidArgumentException $e) {}
    expect(!radioChristmasAvailable($bad['settings']),'Invalid schedule fails closed');
}
$legacy=$seed;
$legacy['stations']=array_values(array_filter($seed['stations'],fn($s)=>empty($s['christmas'])));
$legacy['stations'][0]['name']='Eigen NPO naam';
$legacy['stations'][1]['hidden']=true;
$legacy['settings']['showThemes']=false;
$legacy['settings']['disabledMenu']=['order'];
unset($legacy['settings']['christmasEnabled']);
$db=database();
$db->prepare('INSERT INTO catalog VALUES(1,7,?)')->execute([json_encode($legacy,ENCODE)]);
$state=readCatalog();
expect($state['revision']===8,'One new migration revision');
expect($state['catalog']['settings']['christmasEnabled']===true,'Global enabled on upgrade');
expect(array_slice($state['catalog']['stations'],0,count($legacy['stations']))===$legacy['stations'],'All existing stations untouched');
expect($state['catalog']['settings']['showThemes']===false && $state['catalog']['settings']['disabledMenu']===['order'],'Existing settings unchanged');
expect(count($state['catalog']['stations'])===count($legacy['stations'])+6,'Add six seasonal channels');
expect(readCatalog()===$state,'Idempotent migration');
expect(!publish($legacy,7),'Stale pre-migration writer rejected');
$history=catalogHistory();
expect(array_map('intval',array_column($history['history'],'revision'))===[8,7],'Migration records prior revision');
$restore=restoreCatalog(7,8);
expect($restore['revision']===9 && $restore['catalog']['stations']===$legacy['stations'],'Restore original catalog');
expect($restore['catalog']['settings']['christmasEnabled']===false,'Restore legacy with explicit seasonal off');
expect(readCatalog()===$restore,'No reimport after legacy restore');
$back=restoreCatalog(8,9);
expect($back['catalog']===$state['catalog'],'Restore seasonal version');
$off=$back['catalog'];
$off['settings']['christmasEnabled']=false;
expect(publish(validateCatalog($off),10),'Disable Christmas globally');
expect(readCatalog()['catalog']===$off,'Global off retains CMS stations');
// Publish a future schedule; public view resolves to off while CMS retains
// the enabled flag, future dates, and all six seasonal entries.
$future=$back['catalog'];
$tomorrow=(new DateTimeImmutable('now',new DateTimeZone('Europe/Amsterdam')))->modify('+2 days')->format('Y-m-d');
$future['settings']['christmasSchedule']=['start'=>$tomorrow,'end'=>$tomorrow];
$future=validateCatalog($future);
expect(publish($future,11),'Publish future schedule');
expect(readCatalog()['catalog']===$future,'Schedule persisted without removing stations');
$history=catalogHistory();
expect((int)$history['history'][0]['visible_count']===count(array_filter($future['stations'],fn($s)=>radioCarnivalStationAvailable($s,$future['settings'])&&empty($s['christmas']))),'History count uses effective availability');
ob_start();
require '/var/www/html/player.php';
$html=ob_get_clean();
expect(preg_match('/const radioCatalog = (\{[^\n]+\});/',$html,$matches)===1,'Public catalog injected');
$public=json_decode($matches[1],true,64,JSON_THROW_ON_ERROR);
expect($public['settings']['christmasEnabled']===false,'Public effective flag off outside schedule');
expect(!array_key_exists('christmasSchedule',$public['settings']),'No private schedule in player');
expect(readCatalog()['catalog']===$future,'Public render did not mutate schedule');
expect(count(array_filter($public['stations'],fn($s)=>!empty($s['christmas'])))===0,'No seasonal stations leak into public player when disabled');
echo "Christmas migration, history, global visibility and restoration passed.\n";

// Independent Carnaval date boundaries, override, legacy and station policy.
$carnival=['carnivalEnabled'=>true,'carnivalMode'=>'auto','carnivalSchedule'=>RADIO_CARNIVAL_FIRST_WINDOW];
$both=$planned['settings']+$carnival;
foreach ([
    ['2027-01-06T22:59:59Z',false],
    ['2027-01-06T23:00:00Z',true],
    ['2027-02-10T22:59:59Z',true],
    ['2027-02-10T23:00:00Z',false],
    ['2028-02-07T12:00:00Z',false]
] as [$instant,$expected]) {
    expect(radioCarnivalAvailable($carnival,new DateTimeImmutable($instant))===$expected,'Carnaval boundary '.$instant);
}
$overlap=new DateTimeImmutable('2026-12-25T12:00:00Z');
$forceOn=array_replace($both,['carnivalMode'=>'on']);
expect(radioChristmasAvailable($forceOn,$overlap) && radioCarnivalAvailable($forceOn,$overlap),'Independent simultaneous seasons');
expect(!radioCarnivalAvailable(array_replace($forceOn,['carnivalEnabled'=>false]),$overlap),'Carnaval master off wins');
$forceOff=array_replace($both,['carnivalMode'=>'off']);
expect(radioChristmasAvailable($forceOff,$overlap) && !radioCarnivalAvailable($forceOff,$overlap),'Carnaval off does not change Christmas');
expect(!radioCarnivalAvailable([],$overlap),'Legacy Carnaval fails closed');
$seasonal=['carnival'=>true,'carnivalSeasonal'=>true];
$yearRound=['carnival'=>true,'carnivalSeasonal'=>false];
expect(!radioCarnivalStationAvailable($seasonal,$carnival,$overlap),'Seasonal station unavailable outside period');
expect(radioCarnivalStationAvailable($yearRound,$carnival,$overlap),'Year-round station outside period');
expect(!radioCarnivalStationAvailable($yearRound,['carnivalEnabled'=>false],$overlap),'Master off disables year-round stream');
expect(!radioCarnivalStationAvailable($yearRound+['hidden'=>true],$carnival,$overlap),'Hidden year-round stream unavailable');
expect(radioCarnivalStationAvailable(['id'=>'normal'],[],$overlap),'Ordinary station unaffected');
expect(!radioCarnivalAvailable(array_replace($forceOn,['carnivalSchedule'=>['start'=>'2027-02-30','end'=>'2027-03-01']]),$overlap),'Invalid schedule fails closed even when forced on');
$summerCarnival=array_replace($carnival,['carnivalSchedule'=>['start'=>'2027-07-01','end'=>'2027-07-01']]);
expect(radioCarnivalAvailable($summerCarnival,new DateTimeImmutable('2027-06-30T22:00:00Z')),'Carnaval DST inclusive start');
expect(!radioCarnivalAvailable($summerCarnival,new DateTimeImmutable('2027-07-01T22:00:00Z')),'Carnaval DST next midnight');
echo "Independent Carnaval scheduling helpers passed.\n";

expect(!radioCarnivalAvailable(array_replace($forceOn,['carnivalSchedule'=>null]),$overlap),'Null schedule fails closed');
expect(!radioCarnivalAvailable(array_replace($forceOn,['carnivalMode'=>null]),$overlap),'Null mode fails closed');
// Evergreen category must remain crawlable without claiming available stations.
foreach ([$overlap,new DateTimeImmutable('2027-02-07T12:00:00Z'),new DateTimeImmutable('2028-07-01T12:00:00Z')] as $date) {
    $disabled=$seed; $disabled['settings']['carnivalEnabled']=false;
    $pages=seoPages($disabled,$date);
    expect(isset($pages['/carnavalsradio']),'Evergreen Carnaval route');
    expect($pages['/carnavalsradio']['stations']===[],'Disabled Carnaval stations excluded');
    expect(str_contains(seoContent($pages,'/carnavalsradio'),'geen carnavalszenders'),'Honest empty state');
    expect(str_contains(seoSitemap($pages,radioBrand($seed)),'/carnavalsradio</loc>'),'Evergreen Carnaval sitemap');
    expect(str_contains(seoHead($pages['/carnavalsradio'],'/carnavalsradio',radioBrand($seed)),'rel="canonical"'),'Evergreen canonical');
}
echo "Evergreen Carnaval landing page passed.\n";

$active=seoPages($seed,new DateTimeImmutable('2027-02-07T12:00:00Z'));
expect(array_column($active['/carnavalsradio']['stations'],'id')===['cvzak','ajoinmusic','l11alaaf','vastelaovend','oilsjtmjoezik','enkaavee','radiokamiel','de3kes','venlostedje','schuimkoppen'],'Verified regional stations');
foreach (['limburg'=>['l11alaaf','vastelaovend','de3kes','venlostedje'],'brabant'=>['cvzak','schuimkoppen'],'belgie'=>['ajoinmusic','oilsjtmjoezik','enkaavee','radiokamiel']] as $region=>$ids) {
    $route='/carnavalsradio-'.$region;
    expect(array_column($active[$route]['stations'],'id')===$ids,'Correct region '.$region);
    expect(seoBreadcrumbs($active,$route)[1]['path']==='/carnavalsradio','Regional breadcrumb');
    expect(isset($pages[$route])&&$pages[$route]['stations']===[],'Regional empty evergreen page');
}
expect(radioCarnivalRegion(['country'=>'BE','province'=>'Limburg','carnival'=>true])==='belgie','Belgian Limburg belongs to Belgium');
$limburgGuide=seoContent($pages,'/carnavalsradio-limburg');
$brabantGuide=seoContent($pages,'/carnavalsradio-brabant');
expect(str_contains($limburgGuide,'https://radiononnevot.nl/')&&str_contains($limburgGuide,'https://weertfm.nl/wieertfm/')&&str_contains($limburgGuide,'https://gaaas.nl/')&&str_contains($limburgGuide,'https://www.carnaval-radio.nl/'),'External Limburg guide');
expect(str_contains($brabantGuide,'https://www.radiopeejenland.nl/')&&str_contains($brabantGuide,'https://deoptocht.nl/carnavalsradio/')&&str_contains($brabantGuide,'Sanseveria FM')&&str_contains($brabantGuide,'Dweilradio'),'External Brabant guide');
expect(!str_contains($brabantGuide,'href="/radio/peejenland"')&&!str_contains($limburgGuide,'href="/radio/nonnevot"'),'Unverified streams are never presented as RadioDirect stations');
$activePages=$active+seoStationPages($active,radioBrand($seed));
expect(isset($activePages['/radio/cvzak'],$activePages['/radio/ajoinmusic']),'Station URLs active');
expect(seoBreadcrumbs($activePages,'/radio/cvzak')[1]['path']==='/carnavalsradio','Station breadcrumb');
expect(!in_array('cvzak',array_column($active['/nederlandse-radio']['stations'],'id'),true),'No duplicate national listing');
foreach (['carnivalEnabled'=>'true','carnivalMode'=>'invalid','carnivalSchedule'=>['start'=>'2027-02-31','end'=>'2027-03-01']] as $key=>$badValue) {
    $bad=$seed; $bad['settings'][$key]=$badValue;
    try {validateCatalog($bad);throw new RuntimeException('Invalid Carnaval settings accepted');} catch (InvalidArgumentException $e) {}
}
$bad=$seed; $bad['settings']['defaultStation']='cvzak';
try {validateCatalog($bad);throw new RuntimeException('Seasonal default accepted');} catch (InvalidArgumentException $e) {}
echo "Carnaval catalog validation and active SEO passed.\n";
