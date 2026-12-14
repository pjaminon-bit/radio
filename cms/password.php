<?php
declare(strict_types=1);
require __DIR__ . '/storage.php';
if (PHP_SAPI !== 'cli' || !stream_isatty(STDIN)) exit("Gebruik de interactieve terminal van de RADIO-container.\n");
if (!is_writable(DATA_DIR)) exit("De datamap is niet schrijfbaar.\n");
fwrite(STDOUT, "Nieuw beheerwachtwoord (minimaal 14 tekens): ");
system('stty -echo', $status);
if ($status !== 0) exit("Verborgen invoer niet beschikbaar.\n");
try {
    $password = rtrim((string) fgets(STDIN), "\r\n");
    fwrite(STDOUT, "\nHerhaal het wachtwoord: ");
    $repeat = rtrim((string) fgets(STDIN), "\r\n");
} finally {
    system('stty echo');
    fwrite(STDOUT, "\n");
}
if (!hash_equals($password, $repeat) || strlen($password) < 14 || strlen($password) > 256) exit("Niet opgeslagen. Controleer lengte en herhaling.\n");
umask(0077);
$hash = password_hash($password, PASSWORD_ARGON2ID);
if (fileowner(DATA_DIR) !== posix_geteuid() && posix_geteuid() !== 0) exit("Onvoldoende rechten op de datamap.\n");
if (posix_geteuid() === 0 && (!chown(DATA_DIR, 'www-data') || !chmod(DATA_DIR, 0700))) exit("Datamap kon niet worden ingesteld.\n");
$tmp = tempnam(DATA_DIR, '.password-');
try {
    if (file_put_contents($tmp, $hash) === false ||
        (posix_geteuid() === 0 && !chown($tmp, 'www-data')) ||
        !rename($tmp, DATA_DIR . '/admin.hash')) throw new RuntimeException('Opslaan mislukt');
} finally { if (is_file($tmp)) unlink($tmp); }
// The audit file must remain owned by the web worker, also for root CLI use.
if (posix_geteuid()===0) {
    $record = 'require "/opt/radio/security-audit.php"; radioAuditEvent("password_changed");';
    system('su -s /bin/sh www-data -c '.escapeshellarg('php -r '.escapeshellarg($record)));
} else {
    require_once __DIR__.'/security-audit.php';
    radioAuditEvent('password_changed');
}
echo "Wachtwoord opgeslagen. Log in op /beheer/.\n";
