<?php
declare(strict_types=1);
require_once __DIR__.'/storage.php';
require_once __DIR__.'/validate.php';

// Explicit operator-requested retirement. Remove exactly the stable station ID.
// Keep every other station and existing settings. History remains restorable.
function retirePinguinFiesta(array $catalog,array $defaults): array {
    $original=$catalog['stations'];
    $catalog['stations']=array_values(array_filter($original,static fn($s)=>$s['id']!=='pinguinfiesta'));
    if ($catalog['stations']===$original) return $catalog;
    if (($catalog['settings']['defaultStation']??null)==='pinguinfiesta') {
        foreach ($catalog['stations'] as $s) {
            if (empty($s['hidden']) && empty($s['christmas'])) {
                $catalog['settings']['defaultStation']=$s['id'];
                return $catalog;
            }
        }
        // Only if removal would leave no visible non-seasonal default, use
        // the first existing non-seasonal station or the bundled default.
        foreach ($catalog['stations'] as &$s) {
            if (empty($s['christmas'])) {
                $s['hidden']=false;
                $catalog['settings']['defaultStation']=$s['id'];
                unset($s);
                return $catalog;
            }
        }
        unset($s);
        $default=array_column($defaults['stations'],null,'id')[$defaults['settings']['defaultStation']];
        $catalog['stations'][]=$default;
        $catalog['settings']['defaultStation']=$default['id'];
    }
    return $catalog;
}
function migratePinguinFiestaRetirement(PDO $db): void {
    $db->exec('BEGIN IMMEDIATE');
    try {
        $db->exec('CREATE TABLE IF NOT EXISTS catalog_upgrades (name TEXT PRIMARY KEY)');
        $name='retire-pinguin-fiesta-2026-12-26';
        $query=$db->prepare('SELECT 1 FROM catalog_upgrades WHERE name=?');
        $query->execute([$name]);
        if ($query->fetchColumn()) { $db->exec('COMMIT'); return; }
        $current=currentCatalogRow($db);
        if ($current['revision']!==0) {
            $catalog=json_decode($current['data'],true,64,JSON_THROW_ON_ERROR);
            $defaults=json_decode(file_get_contents(__DIR__.'/defaults.json'),true,64,JSON_THROW_ON_ERROR);
            $next=retirePinguinFiesta($catalog,$defaults);
            if ($next!==$catalog) {
                ensureHistory($db);
                writeCatalogRevision($db,$current,validateCatalog($next));
            }
        }
        $db->prepare('INSERT INTO catalog_upgrades(name) VALUES(?)')->execute([$name]);
        $db->exec('COMMIT');
    } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
}
if (PHP_SAPI==='cli' && realpath($_SERVER['SCRIPT_FILENAME']??'')===__FILE__) migratePinguinFiestaRetirement(database());
