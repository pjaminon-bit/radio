<?php
declare(strict_types=1);
require '/opt/radio/nl-expansion.php';
function expect(bool $ok,string $message): void {if(!$ok) throw new RuntimeException($message);}
expect(!is_file(CATALOG_DB),'Disposable database only');
$seed=readCatalog()['catalog'];
$new=json_decode(file_get_contents('/opt/radio/nl-expansion.json'),true,64,JSON_THROW_ON_ERROR);
$previous=array_column(json_decode(file_get_contents('/opt/radio/nl-expansion-previous.json'),true,64,JSON_THROW_ON_ERROR),null,'id');
$ids=array_merge(array_column($new,'id'),array_column(json_decode(file_get_contents('/opt/radio/phase7f-expansion.json'),true,64,JSON_THROW_ON_ERROR),'id'));
$legacy=$seed;
$legacy['stations']=array_values(array_filter($seed['stations'],fn($s)=>!in_array($s['id'],$ids,true)));
$legacy['stations'][0]['name']='Eigen NPO naam';
$legacy['settings']['showThemes']=false;
$legacy['stations'][]=$previous['qmusiclimburg'];
$db=database();
$db->prepare('INSERT INTO catalog VALUES(1,7,?)')->execute([json_encode($legacy,ENCODE)]);
migrateNlExpansion($db);
$state=readCatalog();
expect($state['revision']===8,'One revision');
$map=array_column($state['catalog']['stations'],null,'id');
foreach($new as $s) expect($map[$s['id']]===$s,'Published '.$s['id']);
expect($state['catalog']['settings']===$legacy['settings'],'Preserved settings');
expect($state['catalog']['stations'][0]===$legacy['stations'][0],'Preserved customization');
expect(!isset($map['qmusicnl'],$map['veronicarock']),'No unverified stations');
migrateNlExpansion($db);expect(readCatalog()===$state,'Idempotent');
$restored=restoreCatalog(7,8);migrateNlExpansion($db);
expect(readCatalog()===$restored,'Restore respected');
echo "NL expansion publication, preservation and idempotence passed.\n";
