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
ob_start();
require '/var/www/html/player.php';
$html=ob_get_clean();
expect(preg_match('/const radioCatalog = (\{[^\n]+\});/',$html,$matches)===1,'Public catalog injected');
$public=json_decode($matches[1],true,64,JSON_THROW_ON_ERROR);
expect($public['settings']['christmasEnabled']===false,'Public global flag off');
expect(count(array_filter($public['stations'],fn($s)=>!empty($s['christmas'])))===0,'No seasonal stations leak into public player when disabled');
echo "Christmas migration, history, global visibility and restoration passed.\n";
