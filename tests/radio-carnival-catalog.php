<?php
declare(strict_types=1);
// Empty disposable container. Verify an existing customized installation upgrades once.
require '/opt/radio/carnival-expansion.php';
function expect(bool $condition,string $message): void {if(!$condition) throw new RuntimeException($message);}
expect(!is_file(CATALOG_DB),'Use an empty test database');
$seed=readCatalog()['catalog'];
$legacy=$seed;
$legacy['stations']=array_values(array_filter($seed['stations'],fn($s)=>empty($s['carnival'])));
unset($legacy['settings']['carnivalEnabled'],$legacy['settings']['carnivalMode'],$legacy['settings']['carnivalSchedule']);
$legacy['settings']['christmasEnabled']=false;
$legacy['settings']['showThemes']=false;
$legacy['stations'][0]['name']='Eigen NPO naam';
$db=database();
$db->prepare('INSERT INTO catalog VALUES(1,7,?)')->execute([json_encode($legacy,ENCODE)]);
migrateCarnivalExpansion($db);
$state=readCatalog();
expect($state['revision']===8,'One migration revision');
expect(array_slice($state['catalog']['stations'],0,count($legacy['stations']))===$legacy['stations'],'Preserve existing station fields and order');
expect(array_column(array_slice($state['catalog']['stations'],count($legacy['stations'])),'id')===['cvzak','ajoinmusic','l11alaaf','vastelaovend','oilsjtmjoezik','enkaavee','radiokamiel','de3kes','venlostedje','schuimkoppen'],'Append only confirmed station identities');
expect($state['catalog']['settings']['carnivalEnabled']===true&&$state['catalog']['settings']['carnivalMode']==='auto'&&$state['catalog']['settings']['carnivalSchedule']===RADIO_CARNIVAL_FIRST_WINDOW,'New initial plan');
expect($state['catalog']['settings']['christmasEnabled']===false&&$state['catalog']['settings']['showThemes']===false,'Preserve Christmas and other settings');
migrateCarnivalExpansion($db);
expect(readCatalog()===$state,'Idempotent migration');
$restored=restoreCatalog(7,8);
expect($restored['revision']===9&&$restored['catalog']===$legacy,'Restore exactly without reimport');
migrateCarnivalExpansion($db);
expect(readCatalog()===$restored,'No reimport after restore');
$back=restoreCatalog(8,9);
expect($back['catalog']===$state['catalog'],'Restore seasonal configuration');
$active=$back['catalog'];
$active['settings']['carnivalMode']='on';
$active['settings']['christmasEnabled']=true;
foreach ($active['stations'] as &$s) if ($s['id']==='ajoinmusic') $s['carnivalSeasonal']=false;
unset($s);
$active=validateCatalog($active);
expect(publish($active,10),'Publish independent manual override');
$now=new DateTimeImmutable('2027-07-01T10:00:00Z');
$pages=seoPages($active,$now);
expect(count($pages['/carnavalsradio']['stations'])===10&&isset($pages['/kerstradio']),'Both seasons with manual on');
$off=$active;$off['settings']['carnivalMode']='off';
$pages=seoPages($off,$now);
expect(array_column($pages['/carnavalsradio']['stations'],'id')===['ajoinmusic','l11alaaf','vastelaovend','venlostedje'],'Year-round stations survive tab off');
$pages+=seoStationPages($pages,radioBrand($off));
expect(!isset($pages['/radio/cvzak'])&&isset($pages['/radio/ajoinmusic']),'Only available station URLs');
$off['settings']['carnivalEnabled']=false;
expect(seoPages($off,$now)['/carnavalsradio']['stations']===[],'Master switch removes all carnival streams');
$duplicate=$active;$copy=$duplicate['stations'][count($duplicate['stations'])-1];$copy['id']='copy-carnival';$duplicate['stations'][]=$copy;
try {validateCatalog($duplicate);throw new RuntimeException('Duplicate Carnaval stream accepted');} catch(InvalidArgumentException $expected) {}
$wrong=$active;$wrong['stations'][count($wrong['stations'])-1]['christmas']=true;
try {validateCatalog($wrong);throw new RuntimeException('Mixed seasons accepted');} catch(InvalidArgumentException $expected) {}
$_SERVER['REQUEST_URI']='/carnavalsradio';
ob_start();require '/var/www/html/player.php';$html=ob_get_clean();
expect(preg_match('/const radioCatalog = (\{[^\n]+\});/',$html,$matches)===1,'Public active Carnaval catalogue');
$public=json_decode($matches[1],true,64,JSON_THROW_ON_ERROR);
expect($public['settings']['carnivalTabEnabled']===true&&$public['settings']['christmasEnabled']===true,'Effective public flags');
expect(!isset($public['settings']['carnivalSchedule'],$public['settings']['carnivalMode'],$public['settings']['carnivalEnabled']),'No private Carnaval schedule');
expect(count(array_filter($public['stations'],fn($s)=>!empty($s['carnival'])))===10,'Active stations in player');
echo "Carnaval migration, publication, independent overrides, year-round availability, restore and player integration passed.\n";
