<?php
declare(strict_types=1);
// Only run in an empty disposable test container, never with a production volume.
require '/opt/radio/storage.php';
require '/opt/radio/validate.php';
function expect(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}
expect(!is_file(CATALOG_DB),'Use an empty test database');
$seed=readCatalog()['catalog'];
$db=database();
$legacy=$seed;
$legacy['stations'][0]['name']='Legacy catalog';
$db->prepare('INSERT INTO catalog VALUES(1,7,?)')->execute([json_encode($legacy,ENCODE)]);
$history=catalogHistory();
expect($history['revision']===7 && count($history['history'])===1,'Legacy current version is visible');
expect((int)$history['history'][0]['revision']===7 && $history['history'][0]['published_at']===null,'No invented legacy date');
expect(readCatalog()['catalog']===$legacy,'Reading history does not change legacy catalog');
$next=$legacy;
$next['stations'][0]['name']='New publication';
expect(publish(validateCatalog($next),7),'First publication after upgrade');
expect(!publish($seed,7),'Stale publish rejected');
expect(readCatalog()['catalog']===$next,'Current catalog intact');
$history=catalogHistory();
expect(array_map('intval',array_column($history['history'],'revision'))===[8,7],'Baseline and new publication captured');
expect($history['history'][0]['kind']==='publish' && $history['history'][0]['published_at']>0,'Publication metadata');
expect(!array_key_exists('data',$history['history'][0]),'History returns summary only');
expect(restoreCatalog(7,7)===false,'Stale restore rejected');
expect(restoreCatalog(1,8)===null,'Missing revision rejected');
$restored=restoreCatalog(7,8);
expect($restored['revision']===9 && $restored['catalog']===$legacy,'Restore publishes a new revision');
expect(readCatalog()['catalog']===$legacy,'Restore changes only active catalog');
$history=catalogHistory();
expect($history['history'][0]['kind']==='restore' && (int)$history['history'][0]['restored_from']===7,'Restore provenance');
expect(restoreCatalog(8,9)['catalog']===$next,'Restoration is itself reversible');
$before=readCatalog();
$db->prepare('UPDATE catalog_history SET data=? WHERE revision=7')->execute(['{"stations":[],"settings":{}}']);
try {
    restoreCatalog(7,10);
    throw new RuntimeException('Invalid historical catalog accepted');
} catch (InvalidArgumentException $expected) {}
expect(readCatalog()===$before,'Invalid restore rolled back atomically');
for ($r=10;$r<65;$r++) expect(publish($next,$r),'Publication for retention test');
$history=catalogHistory();
expect($history['revision']===65 && count($history['history'])===HISTORY_LIMIT,'History is bounded');
expect(array_map('intval',array_column($history['history'],'revision'))===range(65,16),'Only most recent versions retained');
expect(restoreCatalog(7,65)===null,'Expired version cannot be restored');
expect(restoreCatalog(16,65)['revision']===66,'Oldest retained version is restorable');
expect(count(catalogHistory()['history'])===HISTORY_LIMIT,'Retention remains bounded after restore');
echo "History migration, conflict handling, retention and transactional restore passed.\n";
