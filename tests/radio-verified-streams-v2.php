<?php
declare(strict_types=1);
require '/opt/radio/verified-streams-v2.php';
function expect(bool $ok,string $message): void {if(!$ok) throw new RuntimeException($message);}
expect(!is_file(CATALOG_DB),'Disposable database only');
$seed=readCatalog()['catalog'];
$map=array_column($seed['stations'],null,'id');
$old=$seed;
foreach ($old['stations'] as &$station) {
    if ($station['id']==='oneworldradio') {
        $station['stream']='https://playerservices.streamtheworld.com/api/livestream-redirect/OWR_DAB.mp3';
        $station['metadata']=[['type'=>'triton-track','mount'=>'OWR_DAB']];
    }
    if ($station['id']==='yoursaferadio') $station['stream']='https://streams.radiomast.io/7f5e877e-8c01-4a7b-9435-c8bfd21f25cc';
}
unset($station);
foreach (['oneworldradio','yoursaferadio'] as $id) {
    $legacy=array_column($old['stations'],null,'id')[$id];
    expect(repairVerifiedStreamV2($legacy)===$map[$id],'Default corrected '.$id);
    $legacy['stream']='https://example.invalid/custom.mp3';
    expect(repairVerifiedStreamV2($legacy)===$legacy,'Custom stream preserved '.$id);
}
$legacy=array_column($old['stations'],null,'id')['oneworldradio'];
$legacy['metadata']=[]; $legacy['hidden']=true;
$want=$legacy; $want['stream']=$map['oneworldradio']['stream'];
expect(repairVerifiedStreamV2($legacy)===$want,'Custom metadata and visibility preserved');
$db=database();
$db->prepare('INSERT INTO catalog VALUES(1,7,?)')->execute([json_encode($old,ENCODE)]);
migrateVerifiedStreamsV2($db);
$state=readCatalog();
expect($state['revision']===8 && $state['catalog']===$seed,'One revision, exact seed parity');
migrateVerifiedStreamsV2($db);expect(readCatalog()===$state,'Idempotent');
$restored=restoreCatalog(7,8);migrateVerifiedStreamsV2($db);expect(readCatalog()===$restored,'Restore respected');
echo "Verified stream changes, custom fields and rollback passed.\n";
