<?php
declare(strict_types=1);
// Fixed public read-only GitHub endpoint. Never accept a URL or token from the browser.
const RADIO_QUALITY_RUNS = 'https://api.github.com/repos/pjaminon-bit/radio/actions/workflows/radio-quality.yml/runs?per_page=5&branch=main';
function radioQualityNormalize(mixed $payload): array {
    if (!is_array($payload) || !is_array($payload['workflow_runs'] ?? null)) return ['state'=>'unavailable'];
    $runs=[];
    foreach (array_slice($payload['workflow_runs'],0,5) as $row) {
        if (!is_array($row) || !is_int($row['id'] ?? null) || $row['id']<=0) continue;
        $status=$row['status'] ?? '';
        if (!in_array($status,['queued','in_progress','completed','waiting','requested','pending'],true)) continue;
        $conclusion=$row['conclusion'] ?? null;
        if (!in_array($conclusion,[null,'success','failure','cancelled','timed_out','skipped','neutral','action_required','stale'],true)) $conclusion=null;
        $date=$row['created_at'] ?? '';
        if (!is_string($date) || !preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/D',$date) || strtotime($date)===false) continue;
        $runs[]=['id'=>$row['id'],'status'=>$status,'conclusion'=>$conclusion,'createdAt'=>$date];
    }
    return ['state'=>$runs?'ready':'empty','runs'=>$runs];
}
function radioQualityStatus(): array {
    $buffer='';
    $ch=curl_init(RADIO_QUALITY_RUNS);
    try {
        curl_setopt_array($ch,[CURLOPT_HTTPHEADER=>['Accept: application/vnd.github+json','User-Agent: RadioDirect-management'],
            CURLOPT_CONNECTTIMEOUT_MS=>1200,CURLOPT_TIMEOUT_MS=>4000,CURLOPT_FOLLOWLOCATION=>false,
            CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,
            CURLOPT_WRITEFUNCTION=>function($ch,string $chunk) use (&$buffer): int {
                if (strlen($buffer)+strlen($chunk)>262144) return 0;
                $buffer.=$chunk; return strlen($chunk);
            }]);
        curl_exec($ch);
        if (curl_errno($ch)!==0 || curl_getinfo($ch,CURLINFO_RESPONSE_CODE)!==200) return ['state'=>'unavailable'];
        return radioQualityNormalize(json_decode($buffer,true,32));
    } finally {curl_close($ch);}
}
