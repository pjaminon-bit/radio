<?php
declare(strict_types=1);
require_once '/opt/radio/public-guard.php';
require_once '/opt/radio/player-security.php';
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST'); http_response_code(405); exit;
}
if (strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/csp-report') {
    http_response_code(415); exit;
}
$raw=file_get_contents('php://input',false,null,0,16385);
if (!is_string($raw) || strlen($raw)>16384) { http_response_code(413); exit; }
$report=json_decode($raw,true,8);
if (!is_array($report) || !is_array($report['csp-report'] ?? null)) { http_response_code(400); exit; }
// Untrusted telemetry: aggregate only. Never persist URLs, source samples,
// user agents or addresses. A saturated budget silently drops reports.
if (radioAllowProviderRequest('csp')) {
    radioSecurityCount('csp_reports');
    foreach (radioCspReportKeys($report['csp-report']) as $key) radioSecurityCount($key);
}
http_response_code(204);
