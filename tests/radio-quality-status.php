<?php
declare(strict_types=1);
require __DIR__.'/../cms/quality-status.php';
function verify(bool $condition): void {if (!$condition) throw new RuntimeException('Quality status test failed');}
verify(radioQualityNormalize(null)===['state'=>'unavailable']);
verify(radioQualityNormalize(['workflow_runs'=>[]])===['state'=>'empty','runs'=>[]]);
$result=radioQualityNormalize(['workflow_runs'=>[
    ['id'=>42,'status'=>'completed','conclusion'=>'failure','created_at'=>'2026-12-20T20:00:00Z','html_url'=>'https://invalid.example/'],
    ['id'=>'evil','status'=>'completed','created_at'=>'2026-12-20T20:00:00Z'],
    ['id'=>43,'status'=>'in_progress','conclusion'=>null,'created_at'=>'2026-12-21T02:00:00Z']
]]);
verify($result===['state'=>'ready','runs'=>[
    ['id'=>42,'status'=>'completed','conclusion'=>'failure','createdAt'=>'2026-12-20T20:00:00Z'],
    ['id'=>43,'status'=>'in_progress','conclusion'=>null,'createdAt'=>'2026-12-21T02:00:00Z']
]]);
echo "Quality status normalization OK\n";
