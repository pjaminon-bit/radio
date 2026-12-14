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
    assert status == 200 and json.loads(body)["debug"] == {"fixture": True}
    for path in [
        "/be-nowplaying.php?station=mnm",
        "/be-nowplaying.php?station=klara&debug=1",
        "/radio-artwork.php?artist=GuardFixtureArtist&title=GuardFixtureSong",
    ]:
        status, headers, body = get(path)
        assert status == 503 and headers.get("retry-after") == "5", (path, status, body)
        assert "Expired song" not in body.decode()
    assert get("/be-nowplaying.php?station=invalid-fixture")[0] == 400
    status, headers, body = get("/")
    assert status == 200, "Player must remain available during provider saturation"
    assert headers.get("x-frame-options") == "SAMEORIGIN"
    assert headers.get("strict-transport-security") == "max-age=31536000"
    assert "camera=()" in headers.get("permissions-policy","")
    assert "object-src 'none'" in headers.get("content-security-policy-report-only","")
    assert "content-security-policy" not in headers, "Public CSP must remain report-only"
    assert "report-uri /radio-csp-report.php" in headers["content-security-policy-report-only"]
    conn = http.client.HTTPConnection("127.0.0.1",8080,timeout=10)
    try:
        conn.request("POST","/radio-csp-report.php",body=json.dumps({"csp-report":{"effective-directive":"script-src-elem"}}),headers={"Content-Type":"application/csp-report"})
        report = conn.getresponse()
        assert report.status == 204
        report.read()
    finally:
        conn.close()
    assert get("/radio-csp-report.php")[0] == 405
    status, headers, _ = get("/beheer/")
    assert status == 200 and "default-src 'none'" in headers.get("content-security-policy","")
    assert headers.get("x-frame-options") == "DENY"
finally:
    proc.stdin.close()
    assert proc.wait(timeout=10) == 0
print("Public provider HTTP guard checks passed")
