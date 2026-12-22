<?php
declare(strict_types=1);

// Operational origin-load totals only. No request logs, paths, station IDs,
// IP addresses, user agents, cookies, identifiers or per-visit records.
const RADIO_TRAFFIC_STORE = '/var/lib/radio/server-traffic.sqlite';
function radioServerTrafficEnabled(): bool {
    return getenv('RADIO_ANALYTICS_ENABLED')==='1'
        && preg_match('/^[a-z0-9][a-z0-9.-]+$/D',strtolower((string)getenv('RADIO_ANALYTICS_HOST')))===1;
}
function radioServerTrafficNow(?DateTimeImmutable $now=null): DateTimeImmutable {
    $tz=new DateTimeZone('Europe/Amsterdam');
    return $now===null ? new DateTimeImmutable('now',$tz) : $now->setTimezone($tz);
}
function radioServerTrafficOpen(string $path): PDO {
    $old=umask(0077);
    try {
        $db=new PDO('sqlite:'.$path,null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
        $db->exec('PRAGMA busy_timeout=25');
        return $db;
    } finally { umask($old); }
}
function radioServerTrafficRecord(string $method,string $host,bool $fragment,
    string $path=RADIO_TRAFFIC_STORE,?DateTimeImmutable $now=null): void {
    if (!radioServerTrafficEnabled() || $method!=='GET' || $fragment
        || strtolower($host)!==strtolower((string)getenv('RADIO_ANALYTICS_HOST'))) return;
    try {
        $now=radioServerTrafficNow($now);
        $db=radioServerTrafficOpen($path);
        $db->exec('CREATE TABLE IF NOT EXISTS traffic_daily (
            day TEXT PRIMARY KEY, requests INTEGER NOT NULL CHECK(requests>=0)
        ) WITHOUT ROWID');
        $db->beginTransaction();
        $db->prepare('INSERT INTO traffic_daily(day,requests) VALUES(?,1)
            ON CONFLICT(day) DO UPDATE SET requests=requests+1')->execute([$now->format('Y-m-d')]);
        $db->prepare('DELETE FROM traffic_daily WHERE day<?')->execute([$now->modify('-179 days')->format('Y-m-d')]);
        $db->commit();
    } catch (Throwable $e) {
        // Best effort: never delay audio or fail a public page for telemetry.
        // No per-request error logging or retry loop.
    }
}
function radioServerTrafficSummary(mixed $period,string $path=RADIO_TRAFFIC_STORE,
    ?DateTimeImmutable $now=null): array {
    if (!in_array($period,['today','7','30','90'],true)) throw new InvalidArgumentException('Ongeldige statistiekperiode.');
    if (!radioServerTrafficEnabled()) return ['state'=>'disabled'];
    if (!is_file($path)) return ['state'=>'empty'];
    try {
        $now=radioServerTrafficNow($now);
        $days=$period==='today'?1:(int)$period;
        $first=$now->modify('-'.($days-1).' days')->format('Y-m-d');
        $last=$now->format('Y-m-d');
        $db=radioServerTrafficOpen($path);
        $db->exec('PRAGMA query_only=ON');
        $coverage=$db->prepare('SELECT MIN(day) FROM traffic_daily WHERE day BETWEEN ? AND ?');
        $coverage->execute([$now->modify('-179 days')->format('Y-m-d'),$last]);
        $since=$coverage->fetchColumn();
        if (!is_string($since)) return ['state'=>'empty'];
        $sum=$db->prepare('SELECT COALESCE(SUM(requests),0) FROM traffic_daily WHERE day BETWEEN ? AND ?');
        $sum->execute([$first,$last]);
        return ['state'=>'ready','requests'=>$since>$last?null:(int)$sum->fetchColumn(),'since'=>$since];
    } catch (Throwable $e) {
        return ['state'=>'unavailable'];
    }
}
