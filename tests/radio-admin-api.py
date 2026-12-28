"""Integration tests against an isolated loopback RADIO container.
The backend receives a simulated trusted HTTPS Origin and a manually managed
Secure cookie; no production URL or production credentials are accepted.
"""
import copy
import http.client
import json
import os
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from http.cookies import SimpleCookie

HOST = "127.0.0.1:8082"
ORIGIN = "https://" + HOST
PASSWORD = os.environ["RADIO_TEST_PASSWORD"]


class Client:
    def __init__(self):
        self.cookie = ""
        self.csrf = ""

    def call(self, action=None, data=None, *, expected=200, csrf=True,
             origin=ORIGIN, raw=None, content_type="application/json"):
        headers = {"Host": HOST}
        if self.cookie:
            headers["Cookie"] = self.cookie
        body = None
        method = "GET"
        if action is not None or raw is not None:
            method = "POST"
            headers["Origin"] = origin
            headers["Content-Type"] = content_type
            if csrf:
                headers["X-CSRF-Token"] = self.csrf
            body = raw if raw is not None else json.dumps(
                {"action": action, **(data or {})}
            ).encode()
        conn = http.client.HTTPConnection("127.0.0.1", 8082, timeout=20)
        try:
            conn.request(method, "/beheer/api.php", body=body, headers=headers)
            response = conn.getresponse()
            result = json.loads(response.read())
            assert response.status == expected, (action, response.status, result)
            assert "no-store" in response.getheader("Cache-Control", "")
            assert response.getheader("X-Content-Type-Options") == "nosniff"
            assert response.getheader("X-Frame-Options") == "DENY"
            assert response.getheader("Referrer-Policy") == "no-referrer"
            for key, value in response.getheaders():
                if key.lower() == "set-cookie":
                    cookies = SimpleCookie()
                    cookies.load(value)
                    if "__Secure-radioadmin" in cookies:
                        morsel = cookies["__Secure-radioadmin"]
                        assert morsel["secure"] and morsel["httponly"]
                        assert morsel["path"] == "/beheer/"
                        assert morsel["samesite"].lower() == "strict"
                        self.cookie = "__Secure-radioadmin=" + morsel.value
            if "csrf" in result:
                self.csrf = result["csrf"]
            return result
        finally:
            conn.close()


# Verify both public and technical-host requests using the real HTTP app,
# never use public DNS or a production database.
def public_response(path, host, forwarded=None):
    headers = {"Host": host}
    if forwarded: headers["X-Forwarded-Host"] = forwarded
    conn = http.client.HTTPConnection("127.0.0.1",8082,timeout=20)
    conn.request("GET",path,headers=headers)
    response=conn.getresponse()
    content=response.read().decode()
    result=(response.status,response.getheader("X-Robots-Tag"),content)
    conn.close()
    return result


class PublicSEO(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals, self.descriptions, self.robots, self.titles = [], [], [], []
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        if tag == "meta" and attrs.get("name") == "description":
            self.descriptions.append(attrs.get("content"))
        if tag == "meta" and attrs.get("name") == "robots":
            self.robots.append(attrs.get("content"))
        if tag == "title":
            self.in_title = True

    def handle_data(self, data):
        if self.in_title:
            self.titles.append(data)

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False


def assert_published_seo(client, revision, sample_paths):
    # Compare independent HTTP rendering to the authenticated published audit.
    # No extra publication, DNS lookup or production access. The expected
    # sitemap is derived from the current revision, not a fixed station count.
    audit = client.call("seoAudit", {"scope": "published"})
    assert audit["revision"] == revision and audit["scope"] == "published"
    host = audit["origin"].split("://", 1)[1]
    expected_robots = None if audit["indexable"] else "noindex, follow"
    status, robots, xml = public_response("/sitemap.xml", host)
    assert status == 200 and robots == expected_robots
    root = ET.fromstring(xml)
    assert root.tag == "{http://www.sitemaps.org/schemas/sitemap/0.9}urlset"
    locations = [node.text for node in root.findall(".//{*}loc")]
    rows = {row["path"]: row for row in audit["rows"]}
    assert len(locations) == len(set(locations))
    assert set(locations) == {row["canonical"] for row in rows.values()}
    assert all(row["canonical"] == audit["origin"] + path for path, row in rows.items())
    assert not root.findall(".//{*}lastmod"), "Tracking disabled: no invented modification dates"
    status, robots, body = public_response("/robots.txt", host)
    assert status == 200 and robots == expected_robots
    assert ("Sitemap: " + audit["origin"] + "/sitemap.xml" in body) == audit["indexable"]
    for path in sample_paths:
        status, robots, html = public_response(path, host)
        if path not in rows:
            assert status == 404 and robots == "noindex", path
            continue
        assert status == 200 and robots == expected_robots, path
        page = PublicSEO()
        page.feed(html)
        row = rows[path]
        assert page.canonicals == [row["canonical"]], path
        assert "".join(page.titles) == row["title"], path
        assert page.descriptions == [row["description"]], path
        assert all("noindex" not in tag.lower() for tag in page.robots), path
    return set(rows)

admin = Client()
state = admin.call()
assert state["authenticated"] is False
assert "catalog" not in state and "history" not in state
admin.call("auditStatus", expected=401)
admin.call("saveAudit", expected=401)
admin.call("securityStatus", expected=401)
admin.call("saveSecurity", expected=401)
admin.call("cacheStatus", expected=401)
admin.call("saveCache", expected=401)
admin.call("history", expected=401)
admin.call("seoAudit", expected=401)
admin.call("qualityStatus", expected=401)
admin.call("analyticsStatus", expected=401)
admin.call("restore", {"revision": 1, "sourceRevision": 0}, expected=401)
admin.call("login", {"password": PASSWORD}, csrf=False, expected=403)
admin.call("login", {"password": PASSWORD}, origin="https://invalid.example", expected=403)
admin.call("login", {"password": PASSWORD}, content_type="text/plain", expected=415)
old_cookie, old_csrf = admin.cookie, admin.csrf
state = admin.call("login", {"password": PASSWORD})
assert state["authenticated"] and state["revision"] == 0
assert admin.cookie != old_cookie and admin.csrf != old_csrf
initial = state["catalog"]
security = admin.call("securityStatus")
assert security["limits"] == {"metadata":180,"artwork":60,"image":120}
assert security["policy_mode"] == "report-only" and security["storage"]["effective_max_mb"] == 1000
assert security["runtime"]["worker_nonroot"] is True
assert security["runtime"]["code_readonly"] is True
assert security["runtime"]["display_errors_off"] is True
assert security["runtime"]["php_version_hidden"] is True
audit_log=admin.call("auditStatus")
assert audit_log["days"] == 30
assert any(row["event"]=="login_ok" for row in audit_log["rows"])
assert any(row["event"]=="csrf_rejected" for row in audit_log["rows"])
log_policy={"days":14,"revision":audit_log["revision"]}
admin.call("saveAudit",log_policy,csrf=False,expected=403)
for days in [0,91,14.5,True]:
    admin.call("saveAudit",{**log_policy,"days":days},expected=422)
updated_log=admin.call("saveAudit",log_policy)
assert updated_log["days"]==14 and updated_log["revision"]==audit_log["revision"]+1
assert any(row["event"]=="audit_saved" for row in updated_log["rows"])
admin.call("saveAudit",log_policy,expected=409)
assert admin.call()["revision"]==0
security_policy = {"limits":{"metadata":120,"artwork":40,"image":80},"revision":security["revision"]}
admin.call("saveSecurity", security_policy, csrf=False, expected=403)
admin.call("saveSecurity", security_policy, origin="https://invalid.example", expected=403)
for bad in [0, 181, 30.5, True]:
    admin.call("saveSecurity", {**security_policy,"limits":{**security_policy["limits"],"metadata":bad}}, expected=422)
saved_security = admin.call("saveSecurity", security_policy)
assert saved_security["limits"] == security_policy["limits"]
assert admin.call("securityStatus")["revision"] == saved_security["revision"]
admin.call("saveSecurity", security_policy, expected=409)
assert admin.call()["revision"] == 0

audit = admin.call("seoAudit", {"catalog": initial})
assert len(initial["stations"]) == 160
from datetime import datetime
from zoneinfo import ZoneInfo
today = datetime.now(ZoneInfo("Europe/Amsterdam")).date().isoformat()
carnival_active = "2027-01-07" <= today <= "2027-02-10"
carnival_ids = {"cvzak", "ajoinmusic", "l11alaaf", "vastelaovend", "oilsjtmjoezik", "enkaavee", "radiokamiel", "de3kes", "venlostedje", "schuimkoppen"}
visible_carnival = 3 + 7 * carnival_active
assert audit["stationCount"] == 150 + visible_carnival
hitlist_paths = set(["/top-2000","/kink-1500","/kink-album-top-1000","/veronica-top-3000","/veronica-top-v-1000","/veronica-top-1000-80s","/veronica-top-1000-90s","/radio-10-top-4000","/538-party-top-1000","/538-00s-top-1000","/q-top-1500","/foute-1500","/evergreen-top-1000","/sky-radio-christmas-top-50","/sky-radio-valentine-top-101","/joe-top-2000","/qmusic-belgie-top-1000","/radio2-belgie-top-2000","/de-tijdloze-100","/nederlandstalige-top-1000","/willy-new-wave-100","/nostalgie-top-3000","/nostalgie-80s-90s-top-2000"])
assert hitlist_paths <= {row["path"] for row in audit["rows"] if row["stationId"] is None}
assert audit["categoryCount"] == 22 + len(hitlist_paths)
assert audit["informationCount"] == 5
assert len(audit["rows"]) == 177 + visible_carnival + len(hitlist_paths)
# The new evergreen category is audited even with an empty public station list.
carnival_rows = [row for row in audit["rows"] if row["path"] == "/carnavalsradio"]
assert len(carnival_rows) == 1
assert carnival_rows[0]["stationId"] is None
assert carnival_rows[0]["stationCount"] == visible_carnival
for region, count in (("limburg", 3 + int(carnival_active)), ("brabant", 2 * carnival_active), ("belgie", 4 * carnival_active)):
    row = next(r for r in audit["rows"] if r["path"] == "/carnavalsradio-" + region)
    assert row["stationCount"] == count and not row["issues"]
assert carnival_rows[0]["canonical"] == "https://radio.holox.nl/carnavalsradio"
assert not carnival_rows[0]["issues"]
assert not any(row["path"] == "/carnavalsradio" for row in audit["inactive"])
assert not any(row["stationId"] == "veronicarock" for row in audit["rows"])
assert not any(row["stationId"] == "pinguinfiesta" for row in audit["rows"])
# Verify every visible station has exactly one audit row, not just the total.
expected_station_ids = {s["id"] for s in initial["stations"] if not s.get("hidden") and (not s.get("christmas") or initial["settings"]["christmasEnabled"]) and (not s.get("carnivalSeasonal") or carnival_active)}
station_rows = [row for row in audit["rows"] if row["stationId"] is not None]
assert len(station_rows) == len(expected_station_ids)
assert {row["stationId"] for row in station_rows} == expected_station_ids
assert len({row["path"] for row in audit["rows"]}) == len(audit["rows"])
assert all(row["editorial"] and row["logo"] == "local" and row["stream"] == "untested"
           for row in audit["rows"] if row["stationId"] is not None)
assert not any(row["issues"] for row in audit["rows"])
# Audit the two logo assets even outside the real Carnaval window.
active_carnival = json.loads(json.dumps(initial))
active_carnival["settings"]["carnivalMode"] = "on"
active_audit = admin.call("seoAudit", {"catalog": active_carnival})
active_rows = [row for row in active_audit["rows"] if row["stationId"] in carnival_ids]
assert {row["stationId"] for row in active_rows} == carnival_ids
assert all(row["logo"] == "local" and row["editorial"] and not row["issues"] for row in active_rows)
admin.call("seoAudit", {"catalog": initial}, csrf=False, expected=403)
admin.call("seoAudit", {"scope": "published"}, csrf=False, expected=403)
admin.call("seoAudit", {"scope": "unknown"}, expected=422)
published_audit = admin.call("seoAudit", {"scope": "published", "catalog": {"invalid": True}})
assert published_audit["scope"] == "published" and published_audit["revision"] == 0
assert published_audit["rows"] == audit["rows"]
assert admin.call()["revision"] == 0
draft = copy.deepcopy(initial)
draft["stations"][0]["seoText"] = ""
draft["stations"][0]["logo"] = "/assets/radio/logos/does-not-exist.png"
draft["stations"][0]["seoTitle"] = "Duplicate title"
draft["stations"][0]["seoDescription"] = "Duplicate description"
draft["settings"]["seo"] = {"/": {"title": "Duplicate title", "description": "Duplicate description"}}
draft["settings"]["christmasEnabled"] = False
draft["settings"]["carnivalEnabled"] = False
audit = admin.call("seoAudit", {"catalog": draft})
rows = {row["path"]: row for row in audit["rows"]}
assert set(rows["/radio/npo1"]["issues"]) >= {"Aanvullende zendertekst ontbreekt", "Lokaal logobestand ontbreekt", "Dubbele titel", "Dubbele meta-omschrijving"}
assert set(rows["/"]["issues"]) == {"Dubbele titel", "Dubbele meta-omschrijving"}
assert "/kerstradio" not in rows and any(row["path"] == "/kerstradio" for row in audit["inactive"])
assert rows["/carnavalsradio"]["stationCount"] == 0
assert not any(row["path"] == "/carnavalsradio" for row in audit["inactive"])
assert rows["/radio/npo1"]["canonical"] == "https://radio.holox.nl/radio/npo1"
# Two visible, equally named stations may legitimately serve different regions.
same_name = copy.deepcopy(initial)
for country, station_id in (("NL", "test-same-name-nl"), ("BE", "test-same-name-be")):
    station = copy.deepcopy(initial["stations"][0])
    station.update(id=station_id, name="Gelijknamige testzender", country=country)
    for field in ("seoTitle", "seoDescription", "seoText", "province"):
        station.pop(field, None)
    same_name["stations"].append(station)
same_rows = {row["path"]: row for row in admin.call("seoAudit", {"catalog": same_name})["rows"]}
for station_id, region in (("test-same-name-nl", "Nederland"), ("test-same-name-be", "België")):
    row = same_rows["/radio/"+station_id]
    assert row["title"] == "Gelijknamige testzender ("+region+") live luisteren | radio."
    assert "Dubbele titel" not in row["issues"]
assert same_rows["/radio/test-same-name-nl"]["description"] != same_rows["/radio/test-same-name-be"]["description"]
same_name["stations"][-1]["seoTitle"] = "Eigen Belgische titel"
same_rows = {row["path"]: row for row in admin.call("seoAudit", {"catalog": same_name})["rows"]}
assert same_rows["/radio/test-same-name-be"]["title"] == "Eigen Belgische titel"
same_name["stations"][-1]["hidden"] = True
same_rows = {row["path"]: row for row in admin.call("seoAudit", {"catalog": same_name})["rows"]}
assert "/radio/test-same-name-be" not in same_rows
assert same_rows["/radio/test-same-name-nl"]["title"] == "Gelijknamige testzender live luisteren | radio."
assert admin.call()["catalog"] == initial and admin.call()["revision"] == 0
cache = admin.call("cacheStatus")
assert cache["retention_days"] == 30 and cache["max_mb"] == 0
policy = {"days": 45, "maxMb": 512, "revision": cache["revision"]}
admin.call("saveCache", policy, csrf=False, expected=403)
for bad in [{"days": 0}, {"days": 3651}, {"maxMb": -1}, {"maxMb": 1.5}]:
    admin.call("saveCache", {**policy, **bad}, expected=422)
saved = admin.call("saveCache", policy)
assert saved["retention_days"] == 45 and saved["max_mb"] == 512
admin.call("saveCache", policy, expected=409)
assert admin.call("cacheStatus")["revision"] == saved["revision"]
assert admin.call()["revision"] == 0
history = admin.call("history")
assert history["revision"] == 0 and len(history["history"]) == 1
assert history["history"][0]["published_at"] is None
admin.call(raw=b"null", expected=400)
admin.call(raw=b"[]", expected=400)
admin.call(raw=b"{broken", expected=400)
admin.call("history", csrf=False, expected=403)
admin.call("history", origin="https://invalid.example", expected=403)
admin.call("publish", {"revision": "0", "catalog": initial}, expected=400)
invalid = copy.deepcopy(initial)
invalid["settings"]["unexpected"] = True
admin.call("publish", {"revision": 0, "catalog": invalid}, expected=422)
invalid = copy.deepcopy(initial)
invalid["stations"][0]["stream"] = "http://example.invalid/"
admin.call("publish", {"revision": 0, "catalog": invalid}, expected=422)
changed = copy.deepcopy(initial)
hidden = copy.deepcopy(changed["stations"][0])
hidden["id"] = "test-hidden-private"
hidden["name"] = "Private test station"
hidden["hidden"] = True
changed["stations"].append(hidden)
future = copy.deepcopy(changed["stations"][0])
future["id"] = "test-future-seo"
future["name"] = "Nieuwe SEO testzender"
future.pop("seoText", None)
future["genres"] = ["rock-radio", "dance-radio"]
next(s for s in changed["stations"] if s["id"]=="538")["seoTitle"] = "Radio 538 live online | {brand}"
next(s for s in changed["stations"] if s["id"]=="538")["seoDescription"] = 'Test & <script id="seo-meta-xss">test</script>'
for field, value in [("seoTitle", ["invalid"]), ("seoDescription", "x"*401)]:
    invalid = copy.deepcopy(changed)
    invalid["stations"][0][field] = value
    admin.call("publish", {"revision": 0, "catalog": invalid}, expected=422)
changed["stations"].append(future)
hidden["genres"] = ["rock-radio"]
for station in changed["stations"]:
    if station["id"] in ("eftelingkids", "ketnethits", "arrow"):
        station["genres"] = []
for bad_genres in ("rock-radio", ["unknown"], ["rock-radio", "rock-radio"], [123]):
    invalid = copy.deepcopy(changed)
    invalid["stations"][0]["genres"] = bad_genres
    admin.call("publish", {"revision": 0, "catalog": invalid}, expected=422)
next(s for s in changed["stations"] if s["id"]=="stubru")["seoText"] = 'Studio Brussel: test & <script id="station-seo-xss">alert(1)</script>'
next(s for s in changed["stations"] if s["id"]=="538")["seoText"] = ""
invalid = copy.deepcopy(changed)
invalid["stations"][0]["seoText"] = ["invalid"]
admin.call("publish", {"revision": 0, "catalog": invalid}, expected=422)
changed["settings"]["showThemes"] = False
changed["settings"]["disabledMenu"] = ["order"]
for invalid_schedule in (None, {}, {"start":"2027-02-29","end":"2027-03-01"}, {"start":"2027-03-02","end":"2027-03-01"}, {"start":"2027-01-01","end":"2027-01-02","extra":True}):
    invalid = copy.deepcopy(changed)
    invalid["settings"]["christmasSchedule"] = invalid_schedule
    admin.call("publish", {"revision": 0, "catalog": invalid}, expected=422)
changed["settings"]["christmasEnabled"] = False
changed["settings"]["carnivalEnabled"] = False
changed["settings"]["seo"] = {"/": {"title": 'SEO test <script id="seo-xss">alert(1)</script>', "text": "Test & publicatie"}}
changed["settings"]["branding"] = {
    "name": 'Radio & Muziek <test>', "publicOrigin": "https://radio.example.test", "indexable": True,
    "googleVerification": "test-google-token_123", "bingVerification": "TESTBING123",
    "homeTitle": "Live luisteren | {brand}", "logo": "https://assets.example.test/logo.png",
    "favicon": "/android-chrome-192x192.png", "socialImage": "https://assets.example.test/share.png",
    "appName": "Mijn radio", "appShortName": "Radio",
    "icon192": "https://assets.example.test/192.png", "icon512": "https://assets.example.test/512.png",
    "privacyController": "Test & beheer <script id='privacy-xss'>",
    "privacyContact": "privacy@example.test",
    "privacyLogs": "Technische verzoekgegevens voor testbeveiliging.",
    "privacyRetention": "Testtermijn 14 dagen.",
    "privacyDetails": "Testinformatie.\nTweede regel.",
}
for key, value in [
    ("googleVerification", '"><script>alert(1)</script>'),
    ("bingVerification", ["invalid"]),
    ("publicOrigin", "https://example.test/path"),
    ("publicOrigin", "https://example.test@evil.test"),
    ("publicOrigin", "http://example.test"),
    ("publicOrigin", "https://example.test:443"),
    ("favicon", "javascript:alert(1)"),
    ("logo", "//evil.test/logo.png"),
    ("indexable", "true"),
    ("name", ""),
    ("privacyContact", "privacy@example.test?subject=invalid"),
    ("privacyContact", "test%0a@example.test"),
    ("privacyContact", ["privacy@example.test"]),
    ("privacyController", " "),
    ("privacyLogs", "x"*2001),
    ("privacyRetention", "x\x00y"),
    ("privacyDetails", ["invalid"]),
]:
    invalid = copy.deepcopy(changed)
    invalid["settings"]["branding"][key] = value
    admin.call("publish", {"revision": 0, "catalog": invalid}, expected=422)
invalid = copy.deepcopy(changed)
invalid["settings"]["seo"]["/unknown"] = {"title": "Invalid"}
admin.call("publish", {"revision": 0, "catalog": invalid}, expected=422)
audit = admin.call("seoAudit", {"catalog": changed})
audit_rows = {row["path"]: row for row in audit["rows"]}
assert "/radio/test-hidden-private" not in audit_rows
assert audit_rows["/radio/test-future-seo"]["editorial"] is False
assert audit_rows["/radio/538"]["editorial"] is False
assert audit_rows["/radio/stubru"]["editorial"] is True
assert audit_rows["/radio/538"]["title"] == "Radio 538 live online | Radio & Muziek <test>"
assert audit_rows["/radio/test-future-seo"]["canonical"] == "https://radio.example.test/radio/test-future-seo"
published = admin.call("publish", {"revision": 0, "catalog": changed})
assert published["revision"] == 1 and published["catalog"] == changed
published_audit = admin.call("seoAudit", {"scope": "published", "catalog": initial})
assert published_audit["scope"] == "published" and published_audit["revision"] == 1
assert published_audit["rows"] == audit["rows"]
seo_samples = ("/", "/over", "/radio/538", "/radio/stubru", "/radio/test-future-seo", "/radio/test-hidden-private", "/kerstradio")
published_paths = assert_published_seo(admin, 1, seo_samples)
assert "/radio/test-future-seo" in published_paths
assert "/radio/test-hidden-private" not in published_paths and "/kerstradio" not in published_paths
assert admin.call()["revision"] == 1
history = admin.call("history")
assert [row["revision"] for row in history["history"]] == [1, 0]
assert history["history"][0]["station_count"] == len(changed["stations"])
assert history["history"][0]["visible_count"] == sum(not s.get("hidden") and not s.get("christmas") and not s.get("carnival") for s in changed["stations"])
assert all("data" not in row and "catalog" not in row for row in history["history"])
second = Client()
second.call()
second.call("login", {"password": PASSWORD})
admin.call("restore", {"revision": 0, "sourceRevision": 0}, expected=400)
admin.call("restore", {"revision": 1, "sourceRevision": -1}, expected=400)
restored = admin.call("restore", {"revision": 1, "sourceRevision": 0})
assert restored["revision"] == 2 and restored["catalog"] == initial
restored_paths = assert_published_seo(admin, 2, seo_samples)
assert "/radio/test-future-seo" not in restored_paths and "/radio/test-hidden-private" not in restored_paths
second.call("restore", {"revision": 1, "sourceRevision": 0}, expected=409)
second.call("publish", {"revision": 1, "catalog": changed}, expected=409)
history = admin.call("history")
assert history["history"][0]["kind"] == "restore"
assert history["history"][0]["restored_from"] == 0
admin.call("restore", {"revision": 2, "sourceRevision": 1})
assert assert_published_seo(admin, 3, seo_samples) == published_paths
conn = http.client.HTTPConnection("127.0.0.1", 8082, timeout=20)
conn.request("GET", "/")
response = conn.getresponse()
body = response.read().decode()
assert response.status == 200 and "test-hidden-private" not in body
assert '"disabledMenu":["order"]' in body
assert '"christmasEnabled":false' in body
assert '"id":"skychristmas"' not in body and '"id":"joechristmas"' not in body
assert "SEO test &lt;script" in body and '<script id="seo-xss">' not in body
assert "Test &amp; publicatie" in body
assert "Test &amp; beheer &lt;script" in body and "<script id='privacy-xss'>" not in body
assert 'href="mailto:privacy@example.test"' in body
assert "Technische verzoekgegevens voor testbeveiliging." in body
assert "Testtermijn 14 dagen." in body
assert "Testinformatie.<br>" in body and "Tweede regel." in body
assert "Je privacyrechten" in body and "https://autoriteitpersoonsgegevens.nl/" in body
conn.close()
for path, status in [("/kerstradio",404),("/sitemap.xml",200)]:
    conn = http.client.HTTPConnection("127.0.0.1",8082,timeout=20)
    conn.request("GET",path)
    response = conn.getresponse()
    assert response.status == status
    content = response.read().decode()
    if path == "/sitemap.xml": assert "/kerstradio" not in content
    conn.close()

origin="https://radio.example.test"
# The public www alias must consolidate to the configured HTTPS origin.
# The canonical target is never derived from Host or X-Forwarded-Host.
for method, path, target in [
    ("GET", "/", "/"), ("HEAD", "/", "/"),
    ("GET", "/nederlandse-radio", "/nederlandse-radio"),
    ("GET", "/radio/538/?utm_source=test", "/radio/538?utm_source=test"),
    ("GET", "/robots.txt", "/robots.txt"), ("GET", "/sitemap.xml", "/sitemap.xml"),
    ("GET", "/over", "/over"),
]:
    conn = http.client.HTTPConnection("127.0.0.1",8082,timeout=20)
    conn.request(method,path,headers={"Host":"www.radio.example.test","X-Forwarded-Host":"attacker.example"})
    response=conn.getresponse()
    assert response.status==301 and response.getheader("Location")==origin+target, (method,path,response.status)
    response.read()
    conn.close()
# Legacy directory URLs must consolidate in a single hop on the public alias.
# Preserve query strings and never redirect the technical host to another host.
for host, prefix in [
    ("radio.example.test", ""), ("www.radio.example.test", origin),
    ("radio.holox.nl", ""), ("attacker.example", ""),
]:
    for method in ["GET", "HEAD"]:
        for path in ["/radio.html", "/player.php", "/radio-stations", "/radio-stations/"]:
            conn = http.client.HTTPConnection("127.0.0.1",8082,timeout=20)
            conn.request(method,path+"?utm_source=legacy",headers={
                "Host":host,"X-Forwarded-Host":"attacker.example"})
            response=conn.getresponse()
            assert response.status==301 and response.getheader("Location")==prefix+"/?utm_source=legacy", (host,method,path,response.status)
            response.read()
            conn.close()
status, robots, _ = public_response("/radio-stations-unknown","radio.example.test")
assert status==404 and robots=="noindex"
status, robots, _ = public_response("/radio/538?radio-view=1","www.radio.example.test")
assert status==200 and robots=="noindex, follow"
status, robots, _ = public_response("/radio/nonexistent-station","www.radio.example.test")
assert status==404 and robots=="noindex"
status, robots, _ = public_response("/radio/pinguinfiesta","radio.example.test")
assert status==404 and robots=="noindex"
status, robots, _ = public_response("/radio/veronicarock","radio.example.test")
assert status==404 and robots=="noindex"
status, robots, _ = public_response("/","attacker.example","www.radio.example.test")
assert status==200 and robots=="noindex, follow"
status, robots, html=public_response("/", "radio.example.test")
assert status==200 and robots is None
assert '<meta name="google-site-verification" content="test-google-token_123">' in html
assert '<meta name="msvalidate.01" content="TESTBING123">' in html
status, robots, html=public_response("/", "radio.holox.nl", "radio.example.test")
assert status==200 and robots=="noindex, follow"
assert "test-google-token_123" not in html and "TESTBING123" not in html
status, robots, html=public_response("/nederlandse-radio","radio.example.test")
assert status==200 and robots is None
assert '<link rel="canonical" href="'+origin+'/nederlandse-radio">' in html
assert 'Radio &amp; Muziek &lt;test&gt;' in html and '<test>' not in html
assert '<img class="brand-logo" src="https://assets.example.test/logo.png"' in html
assert 'data-brand-favicon="fixed"' in html
assert 'content="https://assets.example.test/share.png"' in html
assert 'name="apple-mobile-web-app-title" content="Radio"' in html
status, robots, html=public_response("/nederlandse-radio","radio.holox.nl","radio.example.test")
assert status==200 and robots=="noindex, follow"
assert '<link rel="canonical" href="'+origin+'/nederlandse-radio">' in html
status, robots, html=public_response("/nederlandse-radio","attacker.example")
assert status==200 and robots=="noindex, follow"
assert "attacker.example" not in html
status, robots, html=public_response("/radio/stubru","radio.example.test")
assert status==200 and robots is None
assert "Studio Brussel: test &amp; &lt;script" in html and '<script id="station-seo-xss">' not in html
assert 'data-seo-source=""' not in html, "Do not attach reviewed source links to custom CMS text"
assert '"citation":' not in html, "Do not attribute custom CMS text to the bundled editorial sources"
assert 'name="radio-entry-station" content="stubru"' in html
status, robots, html=public_response("/radio/538","radio.example.test")
assert status==200 and robots is None
assert '<title>Radio 538 live online | Radio &amp; Muziek &lt;test&gt;</title>' in html
assert 'content="Test &amp; &lt;script id=&quot;seo-meta-xss&quot;&gt;test&lt;/script&gt;"' in html
assert '<script id="seo-meta-xss">' not in html
status, robots, body=public_response("/radio/538?radio-view=1","radio.example.test")
assert status==200 and robots=="noindex, follow"
view=json.loads(body)
assert view["path"]=="/radio/538"
assert view["head"] in html and view["content"] in html
status, robots, body=public_response("/radio/538?radio-view=1","radio.holox.nl","radio.example.test")
assert status==200 and robots=="noindex, follow"
assert json.loads(body)==view
status, robots, body=public_response("/?radio-view=1","radio.example.test")
assert status==200 and robots=="noindex, follow"
assert 'name="google-site-verification" content="test-google-token_123"' in json.loads(body)["head"]
for unavailable in ["/radio/test-hidden-private","/radio/skychristmas","/radio/nonexistent-station"]:
    status, robots, body=public_response(unavailable+"?radio-view=1","radio.example.test")
    assert status==404 and robots=="noindex"
status, robots, html=public_response("/radio/test-future-seo","radio.example.test")
assert status==200 and robots is None
assert 'name="radio-entry-station" content="test-future-seo"' in html
assert '<link rel="canonical" href="'+origin+'/radio/test-future-seo">' in html
assert '<title>Nieuwe SEO testzender live luisteren | Radio &amp; Muziek &lt;test&gt;</title>' in html
status, robots, html=public_response("/radio/test-future-seo","radio.holox.nl")
assert status==200 and robots=="noindex, follow"
for path in ["/radio/test-hidden-private","/radio/skychristmas","/radio/nonexistent-station"]:
    status, robots, html=public_response(path,"radio.example.test")
    assert status==404 and robots=="noindex"
for genre in ("rock-radio", "dance-radio"):
    status, robots, html = public_response("/"+genre, "radio.example.test")
    assert status == 200 and robots is None
    assert 'href="/radio/test-future-seo"' in html
    assert 'href="/radio/test-hidden-private"' not in html
    assert 'href="/radio/arrow"' not in html
status, robots, html = public_response("/kinder-radio", "radio.example.test")
assert status == 404 and robots == "noindex"
# Disabled categories have no canonical target to redirect to.
for path in ("/kerstradio/", "/kinder-radio/", "/radio/skychristmas/"):
    status, robots, _ = public_response(path, "radio.example.test")
    assert status == 404 and robots == "noindex"
# Preserve the permanent redirect and query for available routes.
for path in ("/rock-radio", "/carnavalsradio", "/radio/538", "/over"):
    conn = http.client.HTTPConnection("127.0.0.1",8082,timeout=20)
    conn.request("GET",path+"/?utm_source=test",headers={"Host":"radio.example.test"})
    response = conn.getresponse()
    assert response.status == 301 and response.getheader("Location") == path+"?utm_source=test"
    response.read()
    conn.close()
# The reserved view parameter is never indexable, even on info pages.
for path in ("/over", "/contact", "/help", "/privacy", "/rechten"):
    status, robots, html = public_response(path, "radio.example.test")
    assert status == 200 and robots is None
    status, robots, html = public_response(path+"?radio-view=1", "radio.example.test")
    assert status == 200 and robots == "noindex, follow"
    assert '<link rel="canonical" href="'+origin+path+'">' in html
# The editorial contact information uses only the explicitly published CMS
# contact address; the about page preserves the configured brand.
status, robots, html = public_response("/over", "radio.example.test")
assert status == 200 and robots is None
assert "Radio &amp; Muziek &lt;test&gt; is een onafhankelijk radio-overzicht" in html
assert "geen omroep" in html and "eigen luisterlink" in html
status, robots, html = public_response("/contact", "radio.example.test")
assert status == 200 and robots is None
assert 'href="mailto:privacy@example.test"' in html
assert "redacties en omroepen" in html and "correctie" in html
# Unlike disabled Christmas, Carnaval retains an indexable canonical page.
status, robots, html = public_response("/carnavalsradio", "radio.example.test")
assert status == 200 and robots is None
assert '<link rel="canonical" href="'+origin+'/carnavalsradio">' in html
assert "Er zijn momenteel geen carnavalszenders in het openbare aanbod." in html
status, _, xml=public_response("/sitemap.xml","radio.example.test")
assert origin+"/carnavalsradio" in xml
assert "/radio/pinguinfiesta" not in xml
assert "/radio/veronicarock" not in xml
assert origin+"/rock-radio" in xml and origin+"/kinder-radio" not in xml
assert all(origin+p in xml for p in ["/radio/stubru","/radio/538","/radio/test-future-seo"])
assert "/radio/test-hidden-private" not in xml and "/radio/skychristmas" not in xml
assert status==200 and origin+"/nederlandse-radio" in xml and "radio.holox.nl" not in xml
assert "/radio-stations" not in xml and "/radio.html" not in xml and "/player.php" not in xml
status, _, robots_text=public_response("/robots.txt","radio.example.test")
assert status==200 and "Sitemap: "+origin+"/sitemap.xml" in robots_text
status, robots, robots_text=public_response("/robots.txt","radio.holox.nl","radio.example.test")
assert status==200 and robots=="noindex, follow" and "Sitemap:" not in robots_text
assert "Allow: /" in robots_text
status, _, body=public_response("/radio-manifest.json","radio.example.test")
manifest=json.loads(body)
assert status==200 and manifest["name"]=="Mijn radio" and manifest["short_name"]=="Radio"
assert manifest["id"]=="/radio.html" and manifest["scope"]=="/" and manifest["start_url"]=="/"
assert [i["src"] for i in manifest["icons"]]==["https://assets.example.test/192.png","https://assets.example.test/512.png"]
# The selectable brand uses existing schema fields and leaves the domain/index flag alone.
state = admin.call()
branded = copy.deepcopy(state["catalog"])
asset = "/assets/radio/radiodirect-v1/"
brand = branded["settings"]["branding"]
brand.update(name="RadioDirect", logo=asset+"mark.svg", favicon=asset+"favicon.svg",
             socialImage=asset+"social-1200x630.png", appName="RadioDirect", appShortName="RadioDirect",
             icon192=asset+"icon-192.png", icon512=asset+"icon-512.png")
branded["settings"]["christmasEnabled"] = True
revision = state["revision"]
saved = admin.call("publish", {"revision": revision, "catalog": branded})
assert saved["catalog"]["settings"]["branding"]["publicOrigin"] == origin
assert saved["catalog"]["settings"]["branding"]["indexable"] is True
status, robots, html = public_response("/", "radio.holox.nl")
assert status == 200 and robots == "noindex, follow"
assert '<html lang="nl" data-radio-brand="radiodirect">' in html

# Fresh unauthenticated CMS HTML must use the published brand before JS or login.
status, robots, login_html = public_response("/beheer/", "radio.holox.nl")
assert status == 200 and robots == "noindex, nofollow"
assert '<html lang="nl" data-radio-brand="radiodirect">' in login_html
assert '<title>RadioDirect · Beheer</title>' in login_html
assert '<span id="cmsBrandMark">' in login_html
assert '<span id="cmsBrandName" hidden>RadioDirect</span>' in login_html
assert '/beheer/assets/radio/radiodirect-v1/wordmark-light.svg' in login_html
assert '/beheer/assets/radio/radiodirect-v1/wordmark-dark.svg' in login_html
assert '<form id="login" method="post" hidden>' in login_html
assert "catalog" not in Client().call()

# The entire accessible logo is a fixed SVG image; no font-dependent lettering.
import xml.etree.ElementTree as ET
outlines = []
for theme, ink, accent in [("light","#0B1F3B","#0069B5"),("dark","#F3F6FB","#00B4FF")]:
    url = asset+"wordmark-"+theme+".svg"
    assert 'src="'+url+'" alt="RadioDirect" width="190" height="40"' in html
    conn = http.client.HTTPConnection("127.0.0.1",8082,timeout=10)
    conn.request("GET",url)
    response = conn.getresponse()
    data = response.read()
    conn.close()
    assert response.status == 200 and "image/svg+xml" in response.getheader("Content-Type","")
    root = ET.fromstring(data)
    ns = {"s":"http://www.w3.org/2000/svg"}
    assert root.attrib["viewBox"] == "0 0 190 40"
    assert len(root.findall(".//s:rect",ns)) == 5
    paths = root.findall(".//s:path",ns)
    assert len(paths) == 2 and [p.attrib["fill"] for p in paths] == [ink,accent]
    assert root.find("s:g",ns).attrib["fill"] == accent
    assert not root.findall(".//s:text",ns) and not root.findall(".//s:image",ns)
    outlines.append([p.attrib["d"] for p in paths])
assert outlines[0] == outlines[1]
assert 'href="'+asset+'icon-180.png"' in html
assert 'href="'+asset+'favicon.svg" data-brand-favicon="fixed"' in html
assert 'content="'+origin+asset+'social-wordmark-1200x630.png"' in html
# Verify the preview HTML as a crawler receives it, without executing scripts.
for ua in ("WhatsApp/2.0", "facebookexternalhit/1.1"):
    conn = http.client.HTTPConnection("127.0.0.1",8082,timeout=10)
    conn.request("GET","/",headers={"Host":"radio.example.test","User-Agent":ua})
    response = conn.getresponse()
    markup = response.read().decode()
    conn.close()
    assert response.status == 200 and "text/html" in response.getheader("Content-Type","")
    head = markup.split("</head>",1)[0]
    for key in ("og:title","og:description","og:url","og:site_name","og:image","og:image:secure_url","og:image:type","og:image:width","og:image:height","og:image:alt"):
        assert head.count('property="'+key+'"') == 1, key
    assert 'property="og:image" content="'+origin+asset+'social-wordmark-1200x630.png"' in head
    assert 'property="og:image:secure_url" content="'+origin+asset+'social-wordmark-1200x630.png"' in head
    assert 'property="og:image:type" content="image/png"' in head
    assert 'property="og:image:width" content="1200"' in head
    assert 'property="og:image:height" content="630"' in head
    assert 'name="twitter:card" content="summary_large_image"' in head
    assert head.index('property="og:image"') < 8192
    conn = http.client.HTTPConnection("127.0.0.1",8082,timeout=10)
    conn.request("GET",asset+"social-wordmark-1200x630.png",headers={"Host":"radio.example.test","User-Agent":ua})
    response = conn.getresponse()
    data = response.read()
    conn.close()
    assert response.status == 200 and "image/png" in response.getheader("Content-Type","")
    assert data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) < 300000
    assert int.from_bytes(data[16:20],"big") == 1200
    assert int.from_bytes(data[20:24],"big") == 630
# Station and category previews are server-rendered, use local PNGs, and keep SEO intact.
with open(os.path.join(os.path.dirname(__file__), "../cms/phase7f-expansion.json"), encoding="utf-8") as expansion_file:
    expansion = json.load(expansion_file)
phase7f_previews = [("/radio/"+station["id"], "social-stations/"+os.path.basename(station["logo"]).rsplit(".", 1)[0]+"-"+station["logo"].rsplit(".", 1)[1]+".png") for station in expansion]
for route, filename in [("/radio/538","social-stations/538-png.png"),
                        ("/radio/bruut","social-stations/bruut-svg.png"),
                        ("/radio/gpradio","social-stations/gprsportradio-svg.png"),
                        ("/kerstradio","social-christmas-1200x630.png")] + phase7f_previews:
    status, _, markup = public_response(route, "radio.example.test")
    assert status == 200, route
    head = markup.split("</head>",1)[0]
    image_path = asset+filename
    assert 'property="og:image" content="'+origin+image_path+'"' in head, route
    assert 'name="twitter:image" content="'+origin+image_path+'"' in head
    assert 'property="og:image:width" content="1200"' in head
    assert 'property="og:image:height" content="630"' in head
    if route == "/radio/gpradio":
        assert 'property="og:title" content="GPR Sportradio live | RadioDirect"' in head
        assert '<title>GPR Sportradio live luisteren | RadioDirect</title>' in head
        assert "Grand Prix Radio" in head
    if route == "/radio/538":
        assert 'property="og:title" content="Radio 538 live | RadioDirect"' in head
        assert '<title>Radio 538 live online | RadioDirect</title>' in head
    conn = http.client.HTTPConnection("127.0.0.1",8082,timeout=10)
    conn.request("GET",image_path)
    response = conn.getresponse()
    data = response.read()
    conn.close()
    assert response.status == 200 and data[:8] == b"\x89PNG\r\n\x1a\n"
    assert int.from_bytes(data[16:20],"big") == 1200 and int.from_bytes(data[20:24],"big") == 630
status, _, markup = public_response("/radio/test-future-seo", "radio.example.test")
assert status == 200 and 'property="og:title" content="Nieuwe SEO testzender live | RadioDirect"' in markup
assert 'property="og:image" content="'+origin+asset+'social-stations/' in markup
status, _, body = public_response("/radio-manifest.json", "radio.example.test")
manifest = json.loads(body)
assert status == 200 and manifest["name"] == "RadioDirect"
assert manifest["id"] == "/radio.html" and manifest["scope"] == "/" and manifest["start_url"] == "/"
assert [(i["sizes"], i["purpose"]) for i in manifest["icons"]] == [
    ("192x192","any"),("512x512","any"),("192x192","maskable"),("512x512","maskable")]
for icon in manifest["icons"]:
    conn = http.client.HTTPConnection("127.0.0.1",8082,timeout=10)
    conn.request("GET",icon["src"])
    response = conn.getresponse()
    data = response.read()
    conn.close()
    assert response.status == 200 and data[:8] == b"\x89PNG\r\n\x1a\n"
    size = int(icon["sizes"].split("x")[0])
    assert int.from_bytes(data[16:20],"big") == int.from_bytes(data[20:24],"big") == size
# Restore the custom branding in this disposable database; previous identity still works.
restored = admin.call("restore", {"revision": saved["revision"], "sourceRevision": revision})
assert restored["catalog"] == state["catalog"]
status, robots, login_html = public_response("/beheer/", "radio.holox.nl")
assert status == 200 and robots == "noindex, nofollow"
assert '<html lang="nl">' in login_html
# The configured display name differs from appName and contains HTML-sensitive text.
assert '<title>Radio &amp; Muziek &lt;test&gt; · Beheer</title>' in login_html
assert '<span id="cmsBrandName">Radio &amp; Muziek &lt;test&gt;</span>' in login_html
assert 'Radio & Muziek <test>' not in login_html
assert '<span id="cmsBrandMark" hidden>' in login_html
admin.call("logout")
admin.call()
admin.call("history", expected=401)
admin.call("restore", {"revision": 3, "sourceRevision": 0}, expected=401)
# Enable MFA only inside the disposable fixture, using an independently calculated TOTP.
import hashlib
import hmac
import secrets
import subprocess
import time
mfa_secret = secrets.token_hex(20)
def configure_mfa(secret):
    php = r'require "/opt/radio/storage.php"; require "/opt/radio/admin-mfa.php"; $db=database(); $s=getenv("FIXTURE_MFA"); if (!adminMfaConfigure($db,adminMfaState($db),$s===""?null:$s,-1)) exit(1);'
    subprocess.run(["docker","exec","-u","www-data","-e","FIXTURE_MFA="+secret,"radio-admin","php","-r",php],check=True)
def otp_at(step):
    digest=hmac.new(bytes.fromhex(mfa_secret),step.to_bytes(8,"big"),hashlib.sha1).digest()
    offset=digest[-1]&15
    return str((int.from_bytes(digest[offset:offset+4],"big")&0x7fffffff)%1000000).zfill(6)
old = Client()
old.call()
old.call("login", {"password":PASSWORD})
configure_mfa(mfa_secret)
assert old.call()["authenticated"] is False
assert old.call()["mfaRequired"] is True
old.call("history",expected=401)
client=Client()
assert client.call()["mfaRequired"] is True
client.call("login",{"password":PASSWORD},expected=401)
step=int(time.time())//30
code=otp_at(step)
client.call("login",{"password":PASSWORD,"otp":"not-a-code"},expected=401)
assert client.call("login",{"password":PASSWORD,"otp":code})["authenticated"]
assert client.call("securityStatus")["mfa_enabled"] is True
assert any(row["event"]=="mfa_failed" for row in client.call("auditStatus")["rows"])
other=Client()
other.call()
other.call("login",{"password":PASSWORD,"otp":code},expected=401)
configure_mfa("")
assert client.call()["authenticated"] is False
assert client.call()["mfaRequired"] is False
client.call("login",{"password":PASSWORD})
# All sessions are invalidated server-side, including the initiating session.
other = Client()
other.call()
other.call("login", {"password": PASSWORD})
unauthorized = Client()
unauthorized.call()
unauthorized.call("revokeSessions", expected=401)
client.call("revokeSessions", csrf=False, expected=403)
assert client.call()["authenticated"] is True
assert other.call()["authenticated"] is True
assert client.call("revokeSessions")["ok"] is True
assert client.call()["authenticated"] is False
assert other.call()["authenticated"] is False
other.call("history", expected=401)
client.call("login", {"password": PASSWORD})
assert any(row["event"] == "sessions_revoked" for row in client.call("auditStatus")["rows"])
client.call("logout")
# Rate limiting is account-wide across sessions. A valid password is also
# rejected while the bucket is blocked; do this last in the disposable DB.
for attempt in range(10):
    client = Client()
    client.call()
    client.call("login", {"password": "intentionally-wrong"}, expected=401)
client = Client()
client.call()
client.call("login", {"password": PASSWORD}, expected=429)
# Public endpoints reject malformed/method inputs without an upstream request.
for method, path, status in [
    ("GET", "/radio-provider.php?station%5B%5D=538", 400),
    ("GET", "/radio-provider.php?station=unknown", 400),
    ("GET", "/radio-provider.php?station=538&url=https%3A%2F%2Fexample.invalid", 400),
    ("POST", "/radio-provider.php?station=538", 405),
    ("GET", "/be-nowplaying.php?station%5B%5D=stubru", 400),
    ("GET", "/be-nowplaying.php?station=not-a-known-station", 400),
    ("POST", "/be-nowplaying.php?station=stubru", 405),
    ("GET", "/radio-artwork.php?artist%5B%5D=x&title=foo", 200),
    ("POST", "/radio-artwork.php?artist=test&title=test", 405),
]:
    conn = http.client.HTTPConnection("127.0.0.1", 8082, timeout=20)
    conn.request(method, path)
    response = conn.getresponse()
    result = json.loads(response.read())
    assert response.status == status, (path, response.status, result)
    assert response.getheader("X-Content-Type-Options") == "nosniff"
    if path.startswith("/radio-artwork"):
        assert result["image"] is None
    else:
        assert "error" in result
    conn.close()
print("CMS HTTP API and public endpoint validation passed.")
