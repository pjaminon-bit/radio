<?php
declare(strict_types=1);
require_once __DIR__.'/storage.php';
require_once __DIR__.'/validate.php';

// Explicit, one-time publication upgrade. Restoring an older revision does
// not re-import stations. Existing custom station fields and settings stay intact.
function migrateNlExpansion(PDO $db): void {
    migrateChristmasCatalog($db);
    $db->exec('BEGIN IMMEDIATE');
    try {
        $db->exec('CREATE TABLE IF NOT EXISTS catalog_upgrades (name TEXT PRIMARY KEY)');
        $migrationName='nl-expansion-2026-12-15';
        $query=$db->prepare('SELECT 1 FROM catalog_upgrades WHERE name=?');
        $query->execute([$migrationName]);
        if ($query->fetchColumn()) { $db->exec('COMMIT'); return; }
        $current=currentCatalogRow($db);
        if ($current['revision']!==0) {
            $catalog=json_decode($current['data'],true,64,JSON_THROW_ON_ERROR);
            $original=$catalog;
            $incoming=json_decode(file_get_contents(__DIR__.'/nl-expansion.json'),true,64,JSON_THROW_ON_ERROR);
            $previous=array_column(json_decode(file_get_contents(__DIR__.'/nl-expansion-previous.json'),true,64,JSON_THROW_ON_ERROR),null,'id');
            foreach ($incoming as $candidate) {
                $id=$candidate['id'];
                $ids=array_column($catalog['stations'],'id');
                $index=array_search($id,$ids,true);
                $collision=false;
                foreach ($catalog['stations'] as $s) {
                    if ($s['id']!==$id && ($s['stream']===$candidate['stream'] || strcasecmp(trim($s['name']),trim($candidate['name']))===0)) { $collision=true; break; }
                }
                if ($collision) continue;
                if ($index===false) $catalog['stations'][]=$candidate;
                elseif (isset($previous[$id]) && $catalog['stations'][$index]==$previous[$id]) $catalog['stations'][$index]=$candidate;
            }
            foreach ($catalog['stations'] as &$s) {
                if ($s['id']==='veronicanonstop' && $s['stream']==='https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR09.mp3') {
                    $s['stream']='https://stream.radioveronica.nl/dab02';
                    if (($s['metadata']??[])===[['type'=>'triton-track','mount'=>'SRGSTR09']]) $s['metadata']=[['type'=>'be','station'=>'veronicanonstop']];
                }
            }
            unset($s);
            if ($catalog!==$original) { ensureHistory($db); writeCatalogRevision($db,$current,validateCatalog($catalog)); }
        }
        $db->prepare('INSERT INTO catalog_upgrades(name) VALUES(?)')->execute([$migrationName]);
        $db->exec('COMMIT');
    } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
}
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) migrateNlExpansion(database());
