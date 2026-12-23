<?php
require '/opt/radio/admin-mfa.php';
function checkMfa(bool $valid,string $message): void {
    if (!$valid) throw new RuntimeException($message);
}
$db=new PDO('sqlite::memory:',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$initial=adminMfaState($db);
checkMfa($initial['secret']===null,'MFA must be opt-in');
$vector=bin2hex('12345678901234567890');
checkMfa(adminMfaCode($vector,1)==='287082','RFC 6238 vector');
checkMfa(adminMfaBase32($vector)==='GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ','Base32 vector');
$secret=bin2hex(random_bytes(20));
checkMfa(adminMfaConfigure($db,$initial,$secret,-1),'Enrollment');
$state=adminMfaState($db);
checkMfa($state['secret']===$secret,'State saved');
checkMfa(adminMfaCredential('hash',$state)!==adminMfaCredential('hash',$initial),'Prior session not revoked');
$code=adminMfaCode($secret,100);
checkMfa(!adminMfaConsume($db,$state,'invalid',3000),'Invalid OTP accepted');
checkMfa(adminMfaConsume($db,$state,$code,3000),'Valid OTP rejected');
checkMfa(!adminMfaConsume($db,$state,$code,3000),'Replayed OTP accepted');
checkMfa(!adminMfaConsume($db,$state,adminMfaCode($secret,99),3000),'Older OTP accepted');
checkMfa(adminMfaConsume($db,$state,adminMfaCode($secret,101),3030),'Next OTP rejected');
checkMfa(!adminMfaConfigure($db,$initial,null,-1),'Stale reset accepted');
checkMfa(adminMfaConfigure($db,$state,null,-1),'Recovery failed');
checkMfa(adminMfaState($db)['secret']===null,'Recovery not persisted');
checkMfa(adminMfaCredential('hash',adminMfaState($db))!==adminMfaCredential('hash',$initial),'Old session resurrected');
$before=adminMfaState($db);
$credential=adminSessionCredential($db,'hash',$before);
checkMfa($credential===adminMfaCredential('hash',$before),'Existing credentials compatible until revocation');
adminSessionRevoke($db);
checkMfa(adminMfaState($db)===$before,'Revocation must not change MFA');
checkMfa(adminSessionCredential($db,'hash',$before)!==$credential,'Session must be revoked');
$credential=adminSessionCredential($db,'hash',$before);
adminSessionRevoke($db);
checkMfa(adminSessionCredential($db,'hash',$before)!==$credential,'Second revocation');
require '/opt/radio/admin-access.php';
putenv('RADIO_ACCESS_HOST'); putenv('RADIO_ACCESS_TEAM'); putenv('RADIO_ACCESS_AUD');
putenv('RADIO_ACCESS_REQUIRED=0');
checkMfa(radioAccessConfig()===null,'Optional Access compatibility');
putenv('RADIO_ACCESS_REQUIRED=1');
$denied=false;
try { radioAccessConfig(); } catch (RuntimeException $e) { $denied=true; }
checkMfa($denied,'Required Access must fail closed if config missing');
putenv('RADIO_ACCESS_REQUIRED');
require '/opt/radio/security-alerts.php';
$fixture=str_repeat('a',64);
foreach (['http://127.0.0.1:8123/api/webhook/','http://169.254.169.254:8123/api/webhook/','http://8.8.8.8:8123/api/webhook/','http://10.0.0.1:80/api/webhook/','http://10.0.0.1:8123/other/'] as $prefix) {
    putenv('RADIO_HA_SECURITY_WEBHOOK='.$prefix.$fixture);
    checkMfa(radioSecurityAlertUrl()===null,'Unsafe notification destination accepted');
}
putenv('RADIO_HA_SECURITY_WEBHOOK=http://10.0.0.1:8123/api/webhook/'.$fixture);
checkMfa(radioSecurityAlertUrl()!==null,'Valid LAN destination rejected');
checkMfa(!radioSecurityAlert('invalid'),'Unlisted event accepted');
putenv('RADIO_HA_SECURITY_WEBHOOK');
checkMfa(!radioSecurityAlert('test'),'Disabled notification attempted');
echo "MFA, revocation, Access requirement and notification configuration tests passed\n";
