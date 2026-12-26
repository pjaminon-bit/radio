"""Only run against the disposable CI container; no production requests."""
import http.client
import json
import select
import subprocess

PHP = r'''
require "/opt/radio/public-guard.php";
$locks=[];
foreach (["metadata"=>4,"artwork"=>3] as $kind=>$limit) {
    for ($i=0;$i<$limit;$i++) {
        $slot=radioProviderSlot($kind);
        if (!$slot) exit(1);
        $locks[]=$slot;
    }
}
$dir=radioGuardDirectory();
$station="stubru";
$stationLock=radioTryLock($dir,"now-".$station);
if (!$stationLock) exit(2);
$file=$dir."/now-".$station.".json";
radioWriteBucket($file,$station,["expires"=>time()+120,"result"=>[
    "station"=>$station,"artist"=>"Fixture artist","title"=>"Fixture song",
    "program"=>"Fixture program","image"=>"","source"=>"fixture","debug"=>["fixture"=>true]
]]);
$expired=$dir."/now-mnm.json";
$expiredLock=radioTryLock($dir,"now-mnm");
if (!$expiredLock) exit(3);
radioWriteBucket($expired,"mnm",["expires"=>time()-1,"result"=>["title"=>"Expired song"]]);
fclose($expiredLock);
echo "READY\n"; fflush(STDOUT);
try { fgets(STDIN); }
finally { @unlink($file); @unlink($expired); fclose($stationLock); }
'''

def get(path):
    conn = http.client.HTTPConnection("127.0.0.1", 8080, timeout=10)
    try:
        conn.request("GET", path)
        response = conn.getresponse()
        return response.status, dict((k.lower(), v) for k,v in response.getheaders()), response.read()
    finally:
        conn.close()

proc = subprocess.Popen(
    ["docker", "exec", "-i", "-u", "www-data", "radio", "php", "-r", PHP],
    stdin=subprocess.PIPE, stdout=subprocess.PIPE,
)
try:
    assert select.select([proc.stdout], [], [], 10)[0], "Guard fixture not ready"
    assert proc.stdout.readline() == b"READY\n"
    status, headers, body = get("/be-nowplaying.php?station=stubru")
    assert status == 200 and json.loads(body)["title"] == "Fixture song"
    assert "debug" not in json.loads(body)
    status, headers, body = get("/be-nowplaying.php?station=stubru&debug=1")
    assert status == 200 and "debug" not in json.loads(body), "Public debug query must not bypass production default"
    for path in [
        "/be-nowplaying.php?station=mnm",
        "/be-nowplaying.php?station=klara&debug=1",
        "/radio-artwork.php?artist=GuardFixtureArtist&title=GuardFixtureSong",
    ]:
        status, headers, body = get(path)
        assert status == 503 and headers.get("retry-after") == "5", (path, status, body)
        assert "Expired song" not in body.decode()
    assert get("/be-nowplaying.php?station=invalid-fixture")[0] == 400
    assert get("/be-nowplaying.php?station=veronicarock")[0] == 400
    status, headers, body = get("/")
    assert status == 200, "Player must remain available during provider saturation"
    assert headers.get("x-frame-options") == "SAMEORIGIN"
    assert headers.get("server","") == "Apache", headers.get("server")
    assert "x-powered-by" not in headers
    trace = http.client.HTTPConnection("127.0.0.1",8080,timeout=10)
    try:
        trace.request("TRACE","/")
        response=trace.getresponse()
        assert response.status == 405
        response.read()
    finally:
        trace.close()
    assert headers.get("strict-transport-security") == "max-age=31536000"
    assert "camera=()" in headers.get("permissions-policy","")
    assert "object-src 'none'" in headers.get("content-security-policy-report-only","")
    policy=headers["content-security-policy"]
    assert "object-src 'none'" in policy and "base-uri 'self'" in policy
    assert "script-src" not in policy, "Full policy must be opt-in"
    import re
    nonce=re.search(r"'nonce-([A-Za-z0-9+/]{32})'",headers["content-security-policy-report-only"])
    assert nonce and ('nonce="'+nonce.group(1)+'"').encode() in body
    _, next_headers, next_body=get("/")
    next_nonce=re.search(r"'nonce-([A-Za-z0-9+/]{32})'",next_headers["content-security-policy-report-only"])
    assert next_nonce and nonce.group(1)!=next_nonce.group(1)
    assert ('nonce="'+next_nonce.group(1)+'"').encode() in next_body
    for asset in ("/radio-sw.js","/android-chrome-192x192.png","/radio-version.json"):
        status, asset_headers, _=get(asset)
        assert status==200 and asset_headers.get("x-content-type-options")=="nosniff"
        assert asset_headers.get("strict-transport-security")=="max-age=31536000"
    assert "report-uri /radio-csp-report.php" in headers["content-security-policy-report-only"]
    conn = http.client.HTTPConnection("127.0.0.1",8080,timeout=10)
    try:
        conn.request("POST","/radio-csp-report.php",body=json.dumps({"csp-report":{"effective-directive":"script-src-elem","blocked-uri":"inline"}}),headers={"Content-Type":"application/csp-report"})
        report = conn.getresponse()
        assert report.status == 204
        report.read()
    finally:
        conn.close()
    assert get("/radio-csp-report.php")[0] == 405
    counts=json.loads(subprocess.check_output(["docker","exec","-u","www-data","radio","php","-r",
        'require "/opt/radio/public-guard.php"; echo json_encode(radioSecurityCounters());'],text=True))
    assert counts["csp_script"]>=1 and counts["csp_inline"]>=1
    status, headers, _ = get("/beheer/")
    assert status == 200 and "default-src 'none'" in headers.get("content-security-policy","")
    assert headers.get("x-frame-options") == "DENY"
finally:
    proc.stdin.close()
    assert proc.wait(timeout=10) == 0
print("Public provider HTTP guard checks passed")


# Verify a candidate runtime profile on the exact built image in isolation.
# This is a startup/health smoke check, not a production resource sizing test.
import time
image_id=subprocess.check_output(["docker","inspect","--format","{{.Image}}","radio"],text=True).strip()
name="radio-hardening-check"
subprocess.run(["docker","run","-d","--name",name,"--network","none",
    "--security-opt","no-new-privileges=true","--cap-drop","NET_RAW",
    "--pids-limit","128","--memory","512m","--cpus","1.0",image_id],check=True)
try:
    check='require "/opt/radio/security-audit.php"; echo json_encode(radioRuntimeStatus());'
    for attempt in range(30):
        result=subprocess.run(["docker","exec",name,"php","-r",
            '$s=@file_get_contents("http://127.0.0.1/"); exit(is_string($s) && str_contains($s,"stationTitle")?0:1);'],
            capture_output=True)
        if result.returncode==0:
            break
        time.sleep(1)
    else:
        raise AssertionError("Hardened test container did not start")
    runtime=json.loads(subprocess.check_output(["docker","exec","-u","www-data",name,"php","-r",check],text=True))
    assert runtime["worker_nonroot"] and runtime["code_readonly"]
    assert runtime["php_version_hidden"] and runtime["display_errors_off"]
    assert runtime["no_new_privileges"] is True
finally:
    subprocess.run(["docker","rm","-f",name],check=True)
print("Container hardening profile startup and worker protection checks passed")
