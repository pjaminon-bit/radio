<?php
declare(strict_types=1);
require_once __DIR__.'/storage.php';
require_once __DIR__.'/validate.php';

// Append-only publication upgrade. Never replace an existing ID, name or stream.
function migrateCarnivalExpansion(PDO $db): void {
    $db->exec('BEGIN IMMEDIATE');
    try {
        $db->exec('CREATE TABLE IF NOT EXISTS catalog_upgrades (name TEXT PRIMARY KEY)');
        $migrationName='carnival-2027-initial';
        $query=$db->prepare('SELECT 1 FROM catalog_upgrades WHERE name=?');
        $query->execute([$migrationName]);
        if ($query->fetchColumn()) { $db->exec('COMMIT'); return; }
        $current=currentCatalogRow($db);
        if ($current['revision']!==0) {
            $catalog=json_decode($current['data'],true,64,JSON_THROW_ON_ERROR);
            $original=$catalog;
            $incoming=json_decode(file_get_contents(__DIR__.'/carnival-expansion.json'),true,64,JSON_THROW_ON_ERROR);
            foreach ($incoming as $candidate) {
                if (count($catalog['stations'])>=1000) break;
                $collision=false;
                foreach ($catalog['stations'] as $s) {
                    if ($s['id']===$candidate['id'] || $s['stream']===$candidate['stream']
                        || strcasecmp(trim($s['name']),trim($candidate['name']))===0) {
                        $collision=true; break;
                    }
                }
                if (!$collision) $catalog['stations'][]=$candidate;
            }
            // Legacy published catalogues gain a plan once. Never reset an explicit plan or override.
            $catalog['settings']+=['carnivalEnabled'=>true,'carnivalMode'=>'auto','carnivalSchedule'=>RADIO_CARNIVAL_FIRST_WINDOW];
            if ($catalog!==$original) {
                ensureHistory($db);
                writeCatalogRevision($db,$current,validateCatalog($catalog));
            }
        }
        $db->prepare('INSERT INTO catalog_upgrades(name) VALUES(?)')->execute([$migrationName]);
        $db->exec('COMMIT');
    } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
}
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) migrateCarnivalExpansion(database());
