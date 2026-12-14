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
echo "MFA tests passed\n";
