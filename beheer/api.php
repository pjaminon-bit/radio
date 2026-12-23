<?php
declare(strict_types=1);
require_once '/opt/radio/admin-access.php';
radioRequireAccess();
require '/opt/radio/storage.php';
require '/opt/radio/validate.php';
require '/opt/radio/admin-mfa.php';
require_once '/opt/radio/security-audit.php';
require_once '/opt/radio/security-alerts.php';
require_once '/opt/radio/player-security.php';
header('Cache-Control: no-store');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('X-Frame-Options: DENY');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
header('X-Robots-Tag: noindex, nofollow');
function respond(int $status, array $data): never {
    http_response_code($status);
    echo json_encode($data, ENCODE);
    exit;
}
function deny(int $status, string $message): never { respond($status, ['error'=>$message]); }
try {
    $hash = is_readable(DATA_DIR.'/admin.hash') ? trim(file_get_contents(DATA_DIR.'/admin.hash')) : '';
    if (!$hash) deny(503, 'Beheer is nog niet geactiveerd. Stel het wachtwoord in via de containerterminal.');
    ini_set('session.use_strict_mode','1');
    ini_set('session.use_only_cookies','1');
    session_name('__Secure-radioadmin');
    session_set_cookie_params(['lifetime'=>0,'path'=>'/beheer/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
    session_start();
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
    $now = time();
    $mfa=adminMfaState(database());
    $credential=adminSessionCredential(database(),$hash,$mfa);
    $auth = isset($_SESSION['credential']) && hash_equals($credential, $_SESSION['credential'])
        && $now - $_SESSION['seen'] < 1800 && $now - $_SESSION['since'] < 28800;
    if ($auth) $_SESSION['seen'] = $now;
    else unset($_SESSION['credential']);
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method === 'GET') {
        respond(200,['authenticated'=>$auth,'csrf'=>$_SESSION['csrf'],'mfaRequired'=>$mfa['secret']!==null] + ($auth ? readCatalog() : []));
    }
    if ($method !== 'POST') deny(405,'Onbekende methode.');
    if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://'.($_SERVER['HTTP_HOST'] ?? '') ||
        !hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) {
        radioAuditEvent('csrf_rejected',true);
        deny(403,'Vernieuw de pagina en probeer opnieuw.');
    }
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') deny(415,'JSON vereist.');
    $body = file_get_contents('php://input',false,null,0,1048577);
    if (strlen($body)>1048576) deny(413,'Catalogus te groot.');
    $req = json_decode($body,true,32,JSON_THROW_ON_ERROR);
    if (!is_array($req) || array_is_list($req) || !is_string($req['action'] ?? null)) deny(400,'Ongeldige actie.');
    $op = $req['action'];
    if ($op === 'login') {
        $password = $req['password'] ?? null;
        if (!is_string($password) || strlen($password)>256) deny(400,'Ongeldige invoer.');
        $db=database();
        // One account-wide window also bounds attempts through rotating proxy addresses.
        $stmt=$db->prepare("INSERT INTO attempts VALUES('admin',?,1) ON CONFLICT(bucket) DO UPDATE SET
          hits=CASE WHEN started<=? THEN 1 ELSE hits+1 END,
          started=CASE WHEN started<=? THEN excluded.started ELSE started END
          WHERE hits<10 OR started<=?");
        $cut=$now-600;
        $stmt->execute([$now,$cut,$cut,$cut]);
        if (!$stmt->rowCount()) { radioAuditEvent('login_limited',true); radioSecurityAlert('login_limited'); header('Retry-After: 600'); deny(429,'Te veel pogingen. Probeer het over tien minuten opnieuw.'); }
        if (!password_verify($password,$hash)) { radioAuditEvent('login_failed'); radioSecurityFailedLogin($db); deny(401,'Inloggegevens onjuist.'); }
        if ($mfa['secret']!==null && !adminMfaConsume($db,$mfa,$req['otp'] ?? null,$now)) {
            radioAuditEvent('mfa_failed');
            radioSecurityFailedLogin($db);
            deny(401,'Inloggegevens onjuist of code al gebruikt.');
        }
        if (!hash_equals($credential,adminSessionCredential($db,$hash,adminMfaState($db))))
            deny(401,'Inloggegevens gewijzigd. Probeer opnieuw.');
        $db->exec("DELETE FROM attempts WHERE bucket='admin'");
        session_regenerate_id(true);
        $_SESSION=['csrf'=>bin2hex(random_bytes(32)), 'credential'=>$credential,'since'=>$now,'seen'=>$now];
        radioAuditEvent('login_ok');
        respond(200,['authenticated'=>true,'csrf'=>$_SESSION['csrf'],'mfaRequired'=>$mfa['secret']!==null]+readCatalog());
    }
    if (!$auth) deny(401,'Log opnieuw in.');
    if ($op === 'revokeSessions') {
        adminSessionRevoke(database());
        radioAuditEvent('sessions_revoked');
        radioSecurityAlert('sessions_revoked');
        $_SESSION=[]; session_destroy();
        setcookie(session_name(),'', ['expires'=>1,'path'=>'/beheer/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
        respond(200,['ok'=>true]);
    }
    if ($op === 'logout') {
        radioAuditEvent('logout');
        $_SESSION=[]; session_destroy();
        setcookie(session_name(),'', ['expires'=>1,'path'=>'/beheer/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
        respond(200,['ok'=>true]);
    }
    if ($op === 'auditStatus' || $op === 'saveAudit') {
        $audit=radioAuditOpen();
        if ($op==='saveAudit') {
            if (!radioAuditSave($audit,$req['days'] ?? null,$req['revision'] ?? null))
                deny(409,'De bewaartermijn is elders gewijzigd. Vernieuw het logboek.');
            radioAuditEvent('audit_saved');
        }
        respond(200,radioAuditStatus($audit));
    }
    if ($op === 'securityStatus' || $op === 'saveSecurity') {
        require_once '/opt/radio/artwork-cache.php';
        $db=database();
        if ($op==='saveSecurity' && !radioSaveSecurityPolicy($db,$req['limits'] ?? null,$req['revision'] ?? null))
            deny(409,'De beveiligingsinstellingen zijn elders gewijzigd. Vernieuw de gegevens.');
        if ($op==='saveSecurity') radioAuditEvent('security_saved');
        $root=DATA_DIR.'/artwork';
        $cache=artworkCacheStatus(artworkStore($root));
        $free=@disk_free_space($root);
        respond(200,radioSecurityPolicy($db)+[
            'bounds'=>radioSecurityBounds(),'counters'=>radioSecurityCounters(),
            'concurrency'=>['metadata'=>4,'artwork'=>3,'image'=>4],
            'storage'=>['effective_max_mb'=>$cache['effective_max_mb'],'used_bytes'=>$cache['used_bytes'],
                'free_bytes'=>$free===false?null:(int)$free,'reserve_mib'=>128,'image_max_mib'=>4,'image_max_pixels'=>16000000],
            'policy_mode'=>radioPlayerCspMode(),'mfa_enabled'=>$mfa['secret']!==null,
            'access_active'=>radioAccessConfig()!==null,'alerts_configured'=>radioSecurityAlertUrl()!==null,
            'runtime'=>radioRuntimeStatus()
        ]);
    }
    if ($op === 'cacheStatus' || $op === 'saveCache') {
        require_once '/opt/radio/artwork-cache.php';
        $db = artworkStore(DATA_DIR.'/artwork');
        if ($op === 'saveCache' && !saveArtworkSettings($db, $req['days'] ?? null,
            $req['maxMb'] ?? null, $req['revision'] ?? null)) {
            deny(409,'De cache-instellingen zijn elders gewijzigd. Vernieuw de gegevens en probeer opnieuw.');
        }
        if ($op==='saveCache') radioAuditEvent('cache_saved');
        respond(200,artworkCacheStatus($db));
    }
    if ($op === 'seoAudit') {
        require_once '/opt/radio/seo-audit.php';
        $scope=$req['scope'] ?? 'draft';
        if ($scope==='published') {
            // Read the current revision from server storage, never the submitted draft.
            $row=currentCatalogRow(database());
            $published=json_decode($row['data'],true,64,JSON_THROW_ON_ERROR);
            respond(200,seoAudit($published,dirname(__DIR__))+['scope'=>'published','revision'=>$row['revision']]);
        }
        if ($scope!=='draft') throw new InvalidArgumentException('Ongeldige SEO-controlescope.');
        respond(200,seoAudit(validateCatalog($req['catalog'] ?? null),dirname(__DIR__))+['scope'=>'draft']);
    }
    if ($op === 'qualityStatus') {
        require_once '/opt/radio/quality-status.php';
        session_write_close();
        respond(200,radioQualityStatus());
    }
    if ($op === 'analyticsStatus') {
        require_once '/opt/radio/analytics.php';
        session_write_close();
        $analytics=radioAnalyticsStatus($req['period'] ?? '7');
        $analytics['originTraffic']=radioServerTrafficSummary($req['period'] ?? '7');
        if ($analytics['state']==='ready') {
            // Use the published catalog, not the editor's unpublished draft.
            $published=json_decode(currentCatalogRow(database())['data'],true,64,JSON_THROW_ON_ERROR);
            $analytics+=radioAnalyticsGroups($analytics['minutes'],$published['stations']);
            $names=array_column($published['stations'],'name','id');
            foreach (['stations','minutes'] as $ranking) {
                if ($analytics[$ranking]===null) continue;
                foreach ($analytics[$ranking] as &$row) {
                    $id=substr($row['label'],7);
                    if (isset($names[$id])) $row['name']=$names[$id];
                }
                unset($row);
            }
        }
        respond(200,$analytics);
    }
    if ($op === 'history') respond(200,catalogHistory());
    if (!in_array($op,['publish','restore'],true)) deny(400,'Onbekende actie.');
    $revision = $req['revision'] ?? null;
    if (!is_int($revision) || $revision<0 || $revision>=PHP_INT_MAX) deny(400,'Ongeldige versie.');
    $conflict = 'Een andere sessie heeft wijzigingen gepubliceerd. Herlaad voordat je opnieuw bewerkt.';
    if ($op === 'restore') {
        $source = $req['sourceRevision'] ?? null;
        if (!is_int($source) || $source<0 || $source >= $revision) deny(400,'Ongeldige herstelversie.');
        $state = restoreCatalog($source,$revision);
        if ($state === false) deny(409,$conflict);
        if ($state === null) deny(404,'Deze versie is niet meer beschikbaar.');
        radioAuditEvent('catalog_restored');
        respond(200,$state);
    }
    $catalog = validateCatalog($req['catalog'] ?? null);
    if (!publish($catalog,$revision)) deny(409,$conflict);
    radioAuditEvent('catalog_published');
    respond(200,['revision'=>$revision+1,'catalog'=>$catalog]);
} catch (InvalidArgumentException $e) { deny(422,$e->getMessage()); }
catch (JsonException $e) { deny(400,'Ongeldige JSON.'); }
catch (Throwable $e) { error_log('Radio beheer: '.get_class($e)); deny(500,'Beheer kan de gegevens niet verwerken.'); }
