<?php
declare(strict_types=1);
require_once __DIR__.'/storage.php';
require_once __DIR__.'/validate.php';

// Attach only sourced local logos to known unchanged Carnaval identities.
// Preserve custom logos, renamed/repointed stations, all settings and IDs.
function carnivalLocalLogo(array $station,array $defaults): array {
    $id=$station['id']??null;
    if (!is_string($id) || !isset($defaults[$id])) return $station;
    $source=$defaults[$id];
    foreach (['name','country','stream'] as $key) {
        if (($station[$key]??null)!==$source[$key]) return $station;
    }
    if (($station['carnival']??false)!==true || ($station['logo']??'')!=='') return $station;
    $station['logo']=$source['logo'];
    return $station;
}
function migrateCarnivalLogos(PDO $db): void {
    $db->exec('BEGIN IMMEDIATE');
    try {
        $db->exec('CREATE TABLE IF NOT EXISTS catalog_upgrades (name TEXT PRIMARY KEY)');
        $name='carnival-local-logos-2026-12-27';
        $query=$db->prepare('SELECT 1 FROM catalog_upgrades WHERE name=?');
        $query->execute([$name]);
        if ($query->fetchColumn()) { $db->exec('COMMIT'); return; }
        $current=currentCatalogRow($db);
        if ($current['revision']!==0) {
            $catalog=json_decode($current['data'],true,64,JSON_THROW_ON_ERROR);
            $original=$catalog;
            $defaults=array_column(json_decode(file_get_contents(__DIR__.'/carnival-expansion.json'),true,64,JSON_THROW_ON_ERROR),null,'id');
            foreach ($catalog['stations'] as &$station) $station=carnivalLocalLogo($station,$defaults);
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
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) migrateCarnivalLogos(database());
