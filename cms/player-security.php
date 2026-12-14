<?php
declare(strict_types=1);

function radioPlayerCspMode(): string {
    return getenv('RADIO_PUBLIC_CSP')==='enforce'?'enforce':'report-only';
}
function radioPlayerCspBaseline(): string {
    return "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
}
function radioPlayerCspCandidate(string $nonce): string {
    return "default-src 'self'; script-src 'self' 'nonce-".$nonce."' https://www.gstatic.com https://*.gstatic.com https://*.google.com; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; media-src 'self' https: blob:; connect-src 'self' https: wss:; font-src 'self'; frame-src https://*.google.com https://*.gstatic.com; worker-src 'self' blob:; manifest-src 'self'; ".radioPlayerCspBaseline()."; report-uri /radio-csp-report.php";
}
function radioPlayerCspHeaders(string $nonce): void {
    // Never set a nonce on arbitrary markup supplied by a user.
    if (radioPlayerCspMode()==='enforce') {
        header('Content-Security-Policy: '.radioPlayerCspCandidate($nonce));
    } else {
        header('Content-Security-Policy: '.radioPlayerCspBaseline());
        header('Content-Security-Policy-Report-Only: '.radioPlayerCspCandidate($nonce));
    }
}
function radioNonceScripts(string $trusted,string $nonce): string {
    if (!preg_match('/^[A-Za-z0-9+\/]{32}$/D',$nonce)) throw new InvalidArgumentException('Invalid CSP nonce');
    // The generated template uses literal inline script tags. JSON-LD head
    // data is hex-escaped by seoHead before adding its nonce.
    return str_replace(
        ['<script>','<script type="application/ld+json">'],
        ['<script nonce="'.$nonce.'">','<script type="application/ld+json" nonce="'.$nonce.'">'],
        $trusted
    );
}
// Fixed buckets only. Never return or store the raw directive, blocked URI,
// document URI, script sample, source file, referrer or visitor address.
function radioCspReportKeys(array $report): array {
    $directive=$report['effective-directive']??$report['violated-directive']??'';
    $directive=is_string($directive)?strtolower(explode(' ',$directive,2)[0]):'';
    $group=match(true) {
        in_array($directive,['script-src','script-src-elem','script-src-attr'],true)=>'script',
        in_array($directive,['style-src','style-src-elem','style-src-attr'],true)=>'style',
        $directive==='connect-src'=>'connect',
        $directive==='media-src'=>'media',
        $directive==='img-src'=>'image',
        in_array($directive,['frame-src','child-src','frame-ancestors'],true)=>'frame',
        default=>'other'
    };
    $uri=$report['blocked-uri']??'';
    $uri=is_string($uri)?$uri:'';
    $source=match(true) {
        $uri==='inline'=>'inline',
        $uri==='eval'||$uri==='wasm-eval'=>'eval',
        str_starts_with($uri,'data:')||str_starts_with($uri,'blob:')=>'data_blob',
        str_starts_with($uri,'http:')=>'http',
        str_starts_with($uri,'https:')||str_starts_with($uri,'wss:')=>'https',
        default=>'unknown'
    };
    if ($source==='https') {
        $host=strtolower((string)parse_url($uri,PHP_URL_HOST));
        if (in_array($host,['google.com','gstatic.com'],true)||str_ends_with($host,'.google.com')||str_ends_with($host,'.gstatic.com')) $source='google';
    }
    return ['csp_'.$group,'csp_'.$source];
}
