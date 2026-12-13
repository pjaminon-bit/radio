<?php
declare(strict_types=1);

// Local to one container: no client IPs, unbounded keys or external services.
function radioGuardDirectory(): string {
    return rtrim(sys_get_temp_dir(),'/').'/radio-public-guard-v1';
}
function radioTryLock(string $dir, string $name) {
    if (!is_dir($dir) && !@mkdir($dir,0700,true) && !is_dir($dir)) return null;
    $handle=@fopen($dir.'/'.$name.'.lock','c');
    if (!$handle) return null;
    if (!flock($handle,LOCK_EX|LOCK_NB)) {
        fclose($handle);
        return null;
    }
    return $handle;
}
function radioProviderSlot(string $kind, ?string $dir=null) {
    $limits=['metadata'=>4,'artwork'=>3,'image'=>4];
    if (!isset($limits[$kind])) throw new InvalidArgumentException('Unknown provider group');
    $dir ??= radioGuardDirectory();
    for ($i=0;$i<$limits[$kind];$i++) {
        $lock=radioTryLock($dir,$kind.'-'.$i);
        if ($lock) return $lock;
    }
    return null;
}
// Fixed buckets bound both the cache files and their lock files. A collision
// is a cache miss, never another station's/track's response.
function radioCacheBucket(string $dir, string $kind, string $key): string {
    $limits=['track'=>2048,'artist'=>512];
    if (!isset($limits[$kind])) throw new InvalidArgumentException('Unknown cache group');
    return $dir.'/'.$kind.'-'.(hexdec(substr(hash('sha256',$key),0,6)) % $limits[$kind]).'.json';
}
function radioReadBucket(string $file,string $key): ?array {
    if (!is_file($file)) return null;
    $raw=@file_get_contents($file,false,null,0,131073);
    if (!is_string($raw) || strlen($raw)>131072) return null;
    $value=json_decode($raw,true);
    return is_array($value) && ($value['key'] ?? null)===$key &&
        is_int($value['expires'] ?? null) && array_key_exists('result',$value) &&
        ($value['result']===null || is_array($value['result'])) ? $value : null;
}
function radioWriteBucket(string $file,string $key,array $value): void {
    $payload=json_encode(['key'=>$key]+$value,JSON_INVALID_UTF8_SUBSTITUTE);
    if (!is_string($payload) || strlen($payload)>131072) return;
    // Caller holds the corresponding exclusive lock. A fixed temporary path
    // also bounds leftovers after an interrupted PHP request.
    $tmp=$file.'.part';
    if (@file_put_contents($tmp,$payload,LOCK_EX)===strlen($payload)) {
        @rename($tmp,$file);
    }
    if (is_file($tmp)) @unlink($tmp);
}
