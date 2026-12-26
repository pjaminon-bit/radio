<?php
declare(strict_types=1);
require '/opt/radio/gpr-rebrand.php';
function expect(bool $ok,string $message): void {if(!$ok) throw new RuntimeException($message);}
expect(!is_file(CATALOG_DB),'Disposable database only');
$seed=readCatalog()['catalog'];
$defaults=array_column($seed['stations'],null,'id')['gpradio'];
expect(count(array_filter($seed['stations'],fn($s)=>empty($s['carnival'])))===150 && $defaults['name']==='GPR Sportradio','Rebranded seed, unchanged count');
expect($defaults['logo']==='/assets/radio/logos/gprsportradio.svg','Local logo');
$legacy=$defaults;
$legacy['name']='Grand Prix Radio';$legacy['mark']='GP';$legacy['logo']='/assets/radio/logos/gpradio.png';
$legacy['accent']='#e62234';$legacy['rgb']='230,34,52';
unset($legacy['seoTitle'],$legacy['seoDescription'],$legacy['seoText']);
expect(gprRebrandStation($legacy,$defaults)===$defaults,'Legacy brand upgraded');
$custom=$legacy;
$custom['stream']='https://example.invalid/custom.mp3';$custom['metadata']=[];$custom['hidden']=true;
$custom['logo']='/assets/radio/logos/npo1.png';$custom['seoText']='Eigen tekst';
$custom['accent']='#123456';$custom['rgb']='18,52,86';
$modified=gprRebrandStation($custom,$defaults);
foreach(['id','stream','metadata','hidden','logo','seoText','accent','rgb'] as $field)
    expect($modified[$field]===$custom[$field],'Preserve '.$field);
expect($modified['name']==='GPR Sportradio','Rename known brand only');
$custom['name']='Eigen sportzender';
expect(gprRebrandStation($custom,$defaults)===$custom,'Preserve custom name');
$old=$seed;
foreach($old['stations'] as &$s) if($s['id']==='gpradio') $s=$legacy;
unset($s);
$old['settings']['defaultStation']='gpradio';
$old['settings']['showThemes']=false;
$db=database();
$db->prepare('INSERT INTO catalog VALUES(1,7,?)')->execute([json_encode($old,ENCODE)]);
migrateGprRebrand($db);
$state=readCatalog();
$expected=$seed;$expected['settings']=$old['settings'];
expect($state['revision']===8 && $state['catalog']===$expected,'One revision, same order, IDs, stream, metadata and settings');
migrateGprRebrand($db);expect(readCatalog()===$state,'Idempotent');
$restored=restoreCatalog(7,8);migrateGprRebrand($db);expect(readCatalog()===$restored,'Historical restore respected');
echo "GPR station rebrand, preservation and idempotence passed.\n";
