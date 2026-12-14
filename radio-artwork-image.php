<?php
require_once '/opt/radio/artwork-cache.php';

header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
if (!in_array($_SERVER['REQUEST_METHOD'], ['GET','HEAD'], true)) {
    header('Allow: GET, HEAD');
    http_response_code(405);
    exit;
}
$id = $_GET['id'] ?? '';
if (!is_string($id) || !preg_match('/^[0-9a-f]{64}$/D', $id)) {
    http_response_code(404);
    exit;
}
$requestSlot=radioRequestSlot('image');
if (!$requestSlot) {
    header('Retry-After: 5'); http_response_code(503); exit;
}
try {
    $root = '/var/lib/radio/artwork';
    $image = openArtworkImage(artworkStore($root), $root, $id);
    if (!$image) {
        http_response_code(404);
        exit;
    }
    [$stream, $mime, $size] = $image;
    header('Content-Type: '.$mime);
    header('Content-Length: '.$size);
    header('Cache-Control: private, max-age=3600');
    if ($_SERVER['REQUEST_METHOD'] === 'GET') fpassthru($stream);
    fclose($stream);
} catch (ArtworkBusy $e) {
    header('Retry-After: 5');
    http_response_code(503);
} catch (Throwable $e) {
    error_log('Artwork image: '.$e->getMessage());
    http_response_code(503);
}
