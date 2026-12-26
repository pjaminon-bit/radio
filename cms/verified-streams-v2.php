<?php
declare(strict_types=1);
require_once __DIR__.'/storage.php';
require_once __DIR__.'/validate.php';

// Apply only exact old bundled stream URLs. A changed operator stream is untouched.
function repairVerifiedStreamV2(array $station): array {
    $id=$station['id']??null;
    $old=$station['stream']??null;
    if ($id==='oneworldradio' && $old==='https://playerservices.streamtheworld.com/api/livestream-redirect/OWR_DAB.mp3') {
        $station['stream']='https://playerservices.streamtheworld.com/api/livestream-redirect/OWR_INTERNATIONAL.mp3';
        if (($station['metadata']??null)===[['type'=>'triton-track','mount'=>'OWR_DAB']])
            $station['metadata']=[['type'=>'triton-track','mount'=>'OWR_INTERNATIONAL']];
    } elseif ($id==='yoursaferadio' && $old==='https://streams.radiomast.io/7f5e877e-8c01-4a7b-9435-c8bfd21f25cc') {
        $station['stream']='https://radiostream.yoursafe.nl/stream';
    }
    return $station;
}
function migrateVerifiedStreamsV2(PDO $db): void {
    $db->exec('BEGIN IMMEDIATE');
    try {
        $db->exec('CREATE TABLE IF NOT EXISTS catalog_upgrades (name TEXT PRIMARY KEY)');
        $name='verified-streams-2026-12-26';
        $query=$db->prepare('SELECT 1 FROM catalog_upgrades WHERE name=?');
        $query->execute([$name]);
        if ($query->fetchColumn()) { $db->exec('COMMIT'); return; }
        $current=currentCatalogRow($db);
        if ($current['revision']!==0) {
            $catalog=json_decode($current['data'],true,64,JSON_THROW_ON_ERROR);
            $original=$catalog;
            foreach ($catalog['stations'] as &$station) $station=repairVerifiedStreamV2($station);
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
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) migrateVerifiedStreamsV2(database());
