<?php
declare(strict_types=1);
require '/opt/radio/verified-streams-v3.php';
function expect(bool $ok,string $message): void {if(!$ok) throw new RuntimeException($message);}
expect(!is_file(CATALOG_DB),'Disposable database only');
$seed=readCatalog()['catalog'];
$map=array_column($seed['stations'],null,'id');
$old=$seed;
$legacyUrls=[
    'eftelingkids'=>'https://ice.cr2.streamzilla.xlcdn.com:8000/sz=efteling=hdstream',
    'radiomaria'=>'https://stream.radiomaria.nl',
];
$newUrls=[
    'eftelingkids'=>'https://media-edge3.hostin.live/efteling.mp3',
    'radiomaria'=>'https://stream.radiomaria.nl/mp3',
];
foreach ($old['stations'] as &$station) {
    $id=$station['id'];
    if (isset($legacyUrls[$id])) {
        expect($station['stream']===$newUrls[$id],'Seed URL '.$id);
        $station['stream']=$legacyUrls[$id];
    }
}
unset($station);
foreach ($legacyUrls as $id=>$url) {
    $legacy=array_column($old['stations'],null,'id')[$id];
    expect(repairVerifiedStreamV3($legacy)===$map[$id],'Exact default corrected '.$id);
    $legacy['hidden']=true;
    $want=$legacy; $want['stream']=$newUrls[$id];
    expect(repairVerifiedStreamV3($legacy)===$want,'Custom fields preserved '.$id);
    $legacy['stream']='https://example.invalid/custom.mp3';
    expect(repairVerifiedStreamV3($legacy)===$legacy,'Custom stream preserved '.$id);
}
$db=database();
$db->prepare('INSERT INTO catalog VALUES(1,7,?)')->execute([json_encode($old,ENCODE)]);
migrateVerifiedStreamsV3($db);
$state=readCatalog();
expect($state['revision']===8 && $state['catalog']===$seed,'One revision, exact seed parity');
migrateVerifiedStreamsV3($db);expect(readCatalog()===$state,'Idempotent');
$restored=restoreCatalog(7,8);migrateVerifiedStreamsV3($db);expect(readCatalog()===$restored,'Historical restore respected');
echo "Efteling and Radio Maria stream repair passed.\n";
