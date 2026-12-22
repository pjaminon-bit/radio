<?php
declare(strict_types=1);
require_once __DIR__.'/storage.php';
require_once __DIR__.'/validate.php';

// The station identity and stream contract are unchanged. Only known legacy
// brand fields and previously absent SEO overrides are upgraded.
function gprRebrandStation(array $station,array $defaults): array {
    if (($station['id']??null)!=='gpradio' ||
        !in_array($station['name']??null,['Grand Prix Radio','GPR Sportradio'],true)) return $station;
    $legacy=['name'=>'Grand Prix Radio','mark'=>'GP','logo'=>'/assets/radio/logos/gpradio.png'];
    foreach ($legacy as $key=>$value) {
        if (($station[$key]??null)===$value) $station[$key]=$defaults[$key];
    }
    if (($station['accent']??null)==='#e62234' && ($station['rgb']??null)==='230,34,52') {
        $station['accent']=$defaults['accent'];
        $station['rgb']=$defaults['rgb'];
    }
    foreach (['seoTitle','seoDescription','seoText'] as $key) {
        if (!array_key_exists($key,$station)) $station[$key]=$defaults[$key];
    }
    return $station;
}

function migrateGprRebrand(PDO $db): void {
    $db->exec('BEGIN IMMEDIATE');
    try {
        $db->exec('CREATE TABLE IF NOT EXISTS catalog_upgrades (name TEXT PRIMARY KEY)');
        $name='gpr-rebrand-2026-12-22';
        $query=$db->prepare('SELECT 1 FROM catalog_upgrades WHERE name=?');
        $query->execute([$name]);
        if ($query->fetchColumn()) { $db->exec('COMMIT'); return; }
        $current=currentCatalogRow($db);
        if ($current['revision']!==0) {
            $catalog=json_decode($current['data'],true,64,JSON_THROW_ON_ERROR);
            $original=$catalog;
            $defaults=array_column(json_decode(file_get_contents(__DIR__.'/defaults.json'),true,64,JSON_THROW_ON_ERROR)['stations'],null,'id')['gpradio'];
            foreach ($catalog['stations'] as &$station) $station=gprRebrandStation($station,$defaults);
            unset($station);
            if ($catalog!==$original) {
                ensureHistory($db);
                writeCatalogRevision($db,$current,validateCatalog($catalog));
            }
        }
        $db->prepare('INSERT INTO catalog_upgrades(name) VALUES(?)')->execute([$name]);
        $db->exec('COMMIT');
    } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
}
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) migrateGprRebrand(database());
