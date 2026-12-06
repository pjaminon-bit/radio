<?php
declare(strict_types=1);
// Empty disposable container only.
require '/opt/radio/storage.php';
require '/opt/radio/validate.php';
function expect(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}
expect(!is_file(CATALOG_DB),'Use an empty test database');
$seed=readCatalog()['catalog'];
$christmas=array_values(array_filter($seed['stations'],fn($s)=>!empty($s['christmas'])));
expect(array_column($christmas,'id')===['skychristmas','qchristmas','joechristmas','nostalgiechristmas'],'Four verified provider definitions');
expect($seed['settings']['christmasEnabled']===true,'Default global setting');
$legacy=$seed;
unset($legacy['settings']['christmasEnabled']);
$legacy['stations']=array_values(array_filter($legacy['stations'],fn($s)=>empty($s['christmas'])));
$legacy['stations'][0]['name']='Custom existing station';
$legacy['stations'][1]['hidden']=true;
$legacy['settings']['disabledMenu']=['order'];
$db=database();
$raw=json_encode($legacy,ENCODE);
$db->prepare('INSERT INTO catalog VALUES(1,9,?)')->execute([$raw]);
$state=readCatalog();
expect($state['revision']===9,'Read-only compatibility does not change revision');
expect(count($state['catalog']['stations'])===count($legacy['stations'])+4,'Append only missing seasonal entries');
expect(array_slice($state['catalog']['stations'],0,count($legacy['stations']))===$legacy['stations'],'Custom names, hidden state and order preserved');
expect($db->query('SELECT data FROM catalog WHERE id=1')->fetchColumn()===$raw,'No data mutation on read');
expect($state['catalog']['settings']['disabledMenu']===['order'],'Existing menu rules preserved');
$catalog=$state['catalog'];
$catalog['settings']['christmasEnabled']=false;
$catalog['stations']=array_values(array_filter($catalog['stations'],fn($s)=>$s['id']!=='qchristmas'));
$catalog=validateCatalog($catalog);
expect(publish($catalog,9),'Publish global toggle and deliberate deletion');
expect(readCatalog()['catalog']===$catalog,'Do not resurrect a deleted station or change global false');
expect($db->query('SELECT data FROM catalog_history WHERE revision=9')->fetchColumn()===$raw,'Original historical data preserved');
$restored=restoreCatalog(9,10);
expect($restored['revision']===11,'Restore is a new revision');
expect($restored['catalog']['settings']['christmasEnabled']===true,'Legacy restore applies compatibility defaults');
expect(array_column(array_slice($restored['catalog']['stations'],-4),'id')===array_column($christmas,'id'),'Legacy restore gets missing Christmas channels');
echo "Christmas catalog compatibility, global toggle, deletion and restore passed.\n";
