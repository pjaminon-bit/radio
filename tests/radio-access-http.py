"""Cloudflare Access gate: isolated origin, generated signing key, no external traffic."""
import http.client
import json
import subprocess
import time

NAME = "radio-access-fixture"
HOST = "admin.example.test"
TEAM = "https://fixture.cloudflareaccess.com"
AUD = "a" * 64
PORT = 8085

# Simulate Cloudflare's public certificate response using an ephemeral RSA key.
# Only the public cert is stored in this disposable container. Never log tokens.
PHP = r'''
require "/opt/radio/admin-access.php";
$c=radioAccessConfig();
$key=openssl_pkey_new(["private_key_bits"=>2048,"private_key_type"=>OPENSSL_KEYTYPE_RSA]);
$csr=openssl_csr_new(["commonName"=>"fixture"],$key,["digest_alg"=>"sha256"]);
$cert=openssl_csr_sign($csr,null,$key,1,["digest_alg"=>"sha256"]);
if (!$cert || !openssl_x509_export($cert,$pem)) exit(2);
$kid=str_repeat("b",64);
$path=radioAccessCachePath($c["team"]);
if (file_put_contents($path,json_encode(["expires"=>time()+300,"certs"=>[["kid"=>$kid,"cert"=>$pem]]]))===false) exit(3);
file_put_contents("/var/lib/radio/admin.hash",password_hash("fixture-only-password",PASSWORD_ARGON2ID));
function b64($s) { return rtrim(strtr(base64_encode($s),"+/","-_"),"="); }
function token($h,$p,$key) {
    $msg=b64(json_encode($h)).".".b64(json_encode($p));
    if (!openssl_sign($msg,$sig,$key,OPENSSL_ALGO_SHA256)) exit(4);
    return $msg.".".b64($sig);
}
$h=["alg"=>"RS256","kid"=>$kid,"typ"=>"JWT"];
$p=["iss"=>$c["team"],"aud"=>[$c["aud"]],"type"=>"app","sub"=>"fixture-user","email"=>"fixture@example.test",
    "exp"=>time()+240,"nbf"=>time()-5,"iat"=>time()-5];
$valid=token($h,$p,$key);
$parts=explode(".",$valid);
$parts[1]=b64(json_encode(array_replace($p,["email"=>"modified@example.test"])));
$tokens=["valid"=>$valid,"tampered"=>implode(".",$parts),
    "expired"=>token($h,array_replace($p,["exp"=>time()-1]),$key),
    "future"=>token($h,array_replace($p,["nbf"=>time()+60]),$key),
    "wrongAud"=>token($h,array_replace($p,["aud"=>[str_repeat("c",64)]]),$key),
    "wrongIssuer"=>token($h,array_replace($p,["iss"=>"https://other.cloudflareaccess.com"]),$key),
    "wrongType"=>token($h,array_replace($p,["type"=>"org"]),$key),
    "wrongAlg"=>token(array_replace($h,["alg"=>"HS256"]),$p,$key),
    "unknownKid"=>token(array_replace($h,["kid"=>str_repeat("d",64)]),$p,$key),
    "noEmail"=>token($h,array_replace($p,["email"=>""]),$key)];
echo json_encode($tokens);
'''

def request(path, host=HOST, token=None, method="GET", extra=None):
    headers = {"Host": host}
    if token is not None:
        headers["Cf-Access-Jwt-Assertion"] = token
    if extra:
        headers.update(extra)
    conn = http.client.HTTPConnection("127.0.0.1", PORT, timeout=10)
    try:
        conn.request(method, path, headers=headers)
        response = conn.getresponse()
        return response.status, dict((k.lower(), v) for k,v in response.getheaders()), response.read()
    finally:
        conn.close()

subprocess.run(["docker","run","-d","--name",NAME,"-p",f"127.0.0.1:{PORT}:80",
    "-e",f"RADIO_ACCESS_HOST={HOST}","-e",f"RADIO_ACCESS_TEAM={TEAM}",
    "-e",f"RADIO_ACCESS_AUD={AUD}","radiodirect-ci"],check=True)
try:
    for _ in range(20):
        try:
            if request("/",host="public.example.test")[0] == 200:
                break
        except OSError:
            pass
        time.sleep(1)
    else:
        raise AssertionError("Origin did not start")
    tokens = json.loads(subprocess.check_output(
        ["docker","exec","-u","www-data",NAME,"php","-r",PHP],text=True))
    protected = ["/beheer/","/beheer/index.php","/beheer/api.php","/beheer/beheer.js?v=fixture","/beheer/beheer.css",
        "/beheer/assets/radio/logos/npo1.png", "/beheer/assets/radio/logos/themes/pinguin.png",
        "/beheer/assets/radio/radiodirect-v1/wordmark-light.svg", "/beheer/assets/radio/radiodirect-v1/icon-192.png"]
    for path in protected:
        assert request(path)[0] == 403, path
        assert request(path,extra={"Cf-Access-Authenticated-User-Email":"fixture@example.test",
            "X-Forwarded-Host":HOST,"Cookie":"CF_Authorization=fake"})[0] == 403, path
        status, headers, body = request(path,token=tokens["valid"])
        assert status == 200, (path,status)
        assert "no-store" in headers["cache-control"]
        if "/assets/radio/" in path:
            assert headers["content-type"] == ("image/png" if path.endswith(".png") else "image/svg+xml")
            assert body.startswith(b"\x89PNG\r\n\x1a\n") if path.endswith(".png") else b"<svg" in body
            assert "location" not in headers
            assert request(path,host="public.example.test",token=tokens["valid"])[0] == 403
            assert request(path,token=tokens["valid"],method="HEAD")[2] == b""
            assert request(path,token=tokens["valid"],method="POST")[0] == 405
        if path.endswith("api.php"):
            assert json.loads(body)["authenticated"] is False
        for key in ("tampered","expired","future","wrongAud","wrongIssuer","wrongType","wrongAlg","unknownKid","noEmail"):
            assert request(path,token=tokens[key])[0] == 403, (path,key)
    status,headers,_ = request("/beheer/",host="public.example.test")
    assert status == 302 and headers["location"] == f"https://{HOST}/beheer/"
    assert request("/beheer/api.php",host="public.example.test",token=tokens["valid"])[0] == 403
    assert request("/beheer/beheer.js",host="public.example.test",token=tokens["valid"])[0] == 403
    assert request("/beheer/",host="public.example.test",method="POST")[0] == 403
    assert request("/beheer/access-assets.php",token=tokens["valid"])[0] == 404
    assert request("/beheer/api.php",method="POST")[0] == 403
    assert request("/",host="public.example.test")[0] == 200
    assert request("/radio-version.json",host="public.example.test")[0] == 200
    assert request("/assets/radio/logos/npo1.png",host="public.example.test")[0] == 200
    for path in ("/beheer/assets/radio/logos/missing.png", "/beheer/assets/radio/logos/sources.json", "/beheer/assets/radio/radiodirect-v1/mark.svg"):
        assert request(path,token=tokens["valid"])[0] == 404, path
    # Incomplete configuration cannot silently disable the gate.
    subprocess.run(["docker","exec",NAME,"php","-r",
        'putenv("RADIO_ACCESS_AUD"); require "/opt/radio/admin-access.php"; try {radioAccessConfig(); exit(1);} catch (RuntimeException) {exit(0);}'],check=True)
finally:
    subprocess.run(["docker","rm","-f",NAME],check=True)
print("Cloudflare Access origin gate: signed identity, rejection, redirect, assets and existing CMS login verified")
