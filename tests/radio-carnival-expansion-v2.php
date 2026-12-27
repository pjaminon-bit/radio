<?php
declare(strict_types=1);
require '/opt/radio/carnival-expansion-v2.php';
function expect(bool $ok,string $message): void {if(!$ok) throw new RuntimeException($message);}
expect(!is_file(CATALOG_DB),'Disposable database only');
$seed=readCatalog()['catalog'];
$legacy=$seed;
$new=['l11alaaf','vastelaovend','oilsjtmjoezik','enkaavee','radiokamiel','de3kes','venlostedje','schuimkoppen'];
$legacy['stations']=array_values(array_filter($seed['stations'],fn($s)=>!in_array($s['id'],array_merge($new,['ajoinmusic']),true)));
foreach($legacy['stations'] as &$s) if($s['id']==='cvzak') $s['name']='Eigen Carnaval naam';
unset($s);
$legacy['settings']['carnivalMode']='off';
$db=database();
$db->prepare('INSERT INTO catalog VALUES(1,7,?)')->execute([json_encode($legacy,ENCODE)]);
migrateCarnivalExpansionV2($db);
$state=readCatalog();
expect($state['revision']===8,'New revision');
expect($state['catalog']['settings']===$legacy['settings'],'Preserve settings');
expect(array_slice($state['catalog']['stations'],0,count($legacy['stations']))===$legacy['stations'],'Preserve existing custom stations');
expect(array_column(array_slice($state['catalog']['stations'],count($legacy['stations'])),'id')===$new,'Only new verified stations; do not restore removed old station');
migrateCarnivalExpansionV2($db);
expect(readCatalog()===$state,'Idempotent');
$restored=restoreCatalog(7,8);
migrateCarnivalExpansionV2($db);
expect(readCatalog()===$restored,'Respect restore');
echo "Regional Carnaval migration passed.\n";
