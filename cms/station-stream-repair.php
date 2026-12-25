<?php
declare(strict_types=1);
require_once __DIR__.'/storage.php';
require_once __DIR__.'/validate.php';

// Only replace a known failing bundled stream. Preserve operator changes,
// station identity, providers, ordering, visibility and all other settings.
function repairKnownStationStream(array $station): array {
    if (($station['id']??null)==='radiodecibel' &&
        ($station['stream']??null)==='https://stream.decibel.nl/decibel.mp3') {
        $station['stream']='https://playerservices.streamtheworld.com/api/livestream-redirect/RADIODECIBEL.mp3';
    }
    return $station;
}

function migrateKnownStationStreams(PDO $db): void {
    $db->exec('BEGIN IMMEDIATE');
    try {
        $db->exec('CREATE TABLE IF NOT EXISTS catalog_upgrades (name TEXT PRIMARY KEY)');
        $name='station-stream-repair-2026-12-25';
        $query=$db->prepare('SELECT 1 FROM catalog_upgrades WHERE name=?');
        $query->execute([$name]);
        if ($query->fetchColumn()) { $db->exec('COMMIT'); return; }
        $current=currentCatalogRow($db);
        if ($current['revision']!==0) {
            $catalog=json_decode($current['data'],true,64,JSON_THROW_ON_ERROR);
            $original=$catalog;
            foreach ($catalog['stations'] as &$station) $station=repairKnownStationStream($station);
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
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) migrateKnownStationStreams(database());
