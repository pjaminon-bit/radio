<?php
declare(strict_types=1);
require '/opt/radio/carnival-logos.php';
function expect(bool $ok,string $message): void {if(!$ok) throw new RuntimeException($message);}
expect(!is_file(CATALOG_DB),'Disposable database only');
$seed=readCatalog()['catalog'];
$defaults=array_column(json_decode(file_get_contents('/opt/radio/carnival-expansion.json'),true,64,JSON_THROW_ON_ERROR),null,'id');
$old=$seed;
foreach($old['stations'] as &$s) if(isset($defaults[$s['id']])) {
    expect($s['logo']==='/assets/radio/logos/'.$s['id'].'.png','New seed local logo');
    expect(is_file('/var/www/html'.$s['logo']),'Local file exists');
    expect(is_file('/var/www/html/assets/radio/radiodirect-v1/social-stations/'.$s['id'].'-png.png'),'Local social preview exists');
    $s['logo']='';
    expect(carnivalLocalLogo($s,$defaults)===$defaults[$s['id']],'Attach only local logo');
    foreach (['name'=>'Eigen naam','country'=>'BE'===$s['country']?'NL':'BE','stream'=>'https://example.invalid/custom.mp3','logo'=>'/assets/radio/logos/npo1.png','carnival'=>false] as $key=>$value) {
        $custom=$s;$custom[$key]=$value;
        expect(carnivalLocalLogo($custom,$defaults)===$custom,'Preserve custom '.$key);
    }
}
unset($s);
$old['settings']['carnivalMode']='off';
$old['settings']['christmasEnabled']=false;
foreach($old['stations'] as &$s) if($s['id']==='cvzak') $s['hidden']=true;
unset($s);
$expected=$old;
foreach($expected['stations'] as &$s) if(isset($defaults[$s['id']])) $s['logo']=$defaults[$s['id']]['logo'];
unset($s);
$db=database();
$db->prepare('INSERT INTO catalog VALUES(1,7,?)')->execute([json_encode($old,ENCODE)]);
migrateCarnivalLogos($db);
$state=readCatalog();
expect($state['revision']===8&&$state['catalog']===$expected,'One revision with only logo changes');
migrateCarnivalLogos($db);expect(readCatalog()===$state,'Idempotent');
$restored=restoreCatalog(7,8);migrateCarnivalLogos($db);
expect($restored['catalog']===$old&&readCatalog()===$restored,'Historical restore respected');
echo "Carnaval local logo assets, social previews, migration, preservation and restore passed.\n";
