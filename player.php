<?php
declare(strict_types=1);
require_once '/opt/radio/storage.php';
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: private, no-cache, max-age=0, must-revalidate');
// Keep old bookmarks and installed launch URLs working, without exposing
// the internal PHP/HTML filename or depending on the TLS proxy's scheme.
if (explode('?', $_SERVER['REQUEST_URI'] ?? '/', 2)[0] === '/radio.html') {
    $query = $_SERVER['QUERY_STRING'] ?? '';
    header('Location: /' . ($query === '' ? '' : '?' . $query), true, 302);
    exit;
}
$template = __DIR__ . '/radio.html';
if (!is_file(CATALOG_DB)) { readfile($template); exit; }
try {
    $state = readCatalog();
    if (!$state['revision']) { readfile($template); exit; }
    $catalog = $state['catalog'];
    $christmasEnabled = $catalog['settings']['christmasEnabled'] ?? false;
    $catalog['stations'] = array_values(array_filter($catalog['stations'], fn($s) =>
        empty($s['hidden']) && ($christmasEnabled || empty($s['christmas']))));
    $json = json_encode($catalog, ENCODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
    // Remove the bundled fallback list from published pages, including hidden stations.
    $html = file_get_contents($template);
    $start = strpos($html, 'const radioCatalog = null;');
    $end = strpos($html, '/* End of bundled station catalog */', $start);
    $after = strpos($html, "\n", $end);
    if ($start === false || $end === false || $after === false) throw new RuntimeException('Template');
    echo substr($html, 0, $start), 'const radioCatalog = ', $json, ";\nconst stations = radioCatalog.stations;", substr($html, $after);
} catch (Throwable $e) {
    error_log('Radio: catalogus kon niet worden geladen.');
    http_response_code(503);
    echo 'Radio is tijdelijk niet beschikbaar.';
}
