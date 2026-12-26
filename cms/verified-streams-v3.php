<?php
declare(strict_types=1);
require_once __DIR__.'/storage.php';
require_once __DIR__.'/validate.php';

// Exact-match repair; never overwrite a customized stream or other station fields.
function repairVerifiedStreamV3(array $station): array {
    $id=$station['id']??null;
    $old=$station['stream']??null;
    if ($id==='eftelingkids' && $old==='https://ice.cr2.streamzilla.xlcdn.com:8000/sz=efteling=hdstream') {
        $station['stream']='https://media-edge3.hostin.live/efteling.mp3';
    }
    elseif ($id==='radiomaria' && $old==='https://stream.radiomaria.nl') {
        $station['stream']='https://stream.radiomaria.nl/mp3';
    }
    return $station;
}
function migrateVerifiedStreamsV3(PDO $db): void {
    $db->exec('BEGIN IMMEDIATE');
    try {
        $db->exec('CREATE TABLE IF NOT EXISTS catalog_upgrades (name TEXT PRIMARY KEY)');
        $name='verified-streams-v3-2026-12-26';
        $query=$db->prepare('SELECT 1 FROM catalog_upgrades WHERE name=?');
        $query->execute([$name]);
        if ($query->fetchColumn()) { $db->exec('COMMIT'); return; }
        $current=currentCatalogRow($db);
        if ($current['revision']!==0) {
            $catalog=json_decode($current['data'],true,64,JSON_THROW_ON_ERROR);
            $original=$catalog;
            foreach ($catalog['stations'] as &$station) $station=repairVerifiedStreamV3($station);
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
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) migrateVerifiedStreamsV3(database());
