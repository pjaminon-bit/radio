"""Crawl raw HTML without JavaScript in the isolated CI container."""
import urllib.request
import urllib.error
from html.parser import HTMLParser
import xml.etree.ElementTree as ET
import json
import gzip
import re

BASE = "http://127.0.0.1:8080"
ORIGIN = "https://radio.holox.nl"
PATHS = ["/", "/kerstradio", "/carnavalsradio", "/carnavalsradio-limburg", "/carnavalsradio-brabant", "/carnavalsradio-belgie", "/nederlandse-radio", "/belgische-radio", "/regionale-radio"]

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals, self.descriptions, self.links, self.titles = [], [], [], []
        self.meta = {}
        self.source_links = []
        self.in_title = False
        self.h1_texts = []
        self.in_h1 = False
        self.h1_text = ""
        self.in_schema = False
        self.schema = ""
        self.station_list = False
        self.in_station = False
        self.station_names = []
        self.station_text = ""
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "link" and a.get("rel") == "canonical": self.canonicals.append(a["href"])
        if tag == "meta" and a.get("name") == "description": self.descriptions.append(a["content"])
        if tag == "meta" and (a.get("property") or a.get("name")):
            self.meta.setdefault(a.get("property") or a.get("name"), []).append(a.get("content"))
        if tag == "a":
            self.links.append(a.get("href"))
            if a.get("data-seo-source") == "":
                self.source_links.append(a.get("href"))
        if tag == "details" and a.get("data-seo-stations") == "": self.station_list = True
        if tag == "li" and self.station_list:
            self.in_station = True
            self.station_text = ""
        if tag == "title": self.in_title = True
        if tag == "h1":
            self.in_h1 = True
            self.h1_text = ""
        if tag == "script" and a.get("type") == "application/ld+json": self.in_schema = True
    def handle_endtag(self, tag):
        if tag == "li" and self.in_station:
            self.station_names.append(self.station_text)
            self.in_station = False
        if tag == "details" and self.station_list: self.station_list = False
        if tag == "title": self.in_title = False
        if tag == "h1":
            self.h1_texts.append(self.h1_text.strip())
            self.in_h1 = False
        if tag == "script": self.in_schema = False
    def handle_data(self, data):
        if self.in_station: self.station_text += data
        if self.in_title: self.titles.append(data)
        if self.in_h1: self.h1_text += data
        if self.in_schema: self.schema += data

def get(path):
    with urllib.request.urlopen(BASE+path, timeout=10) as response:
        assert response.status == 200
        assert response.getheader('X-Robots-Tag') == 'noindex, follow', 'Default is pre-launch mode'
        return response.read().decode()

# Every HTML response has its own unpredictable CSP nonce. Validate each
# nonce against its response header and normalize only matching script attributes.
def normalized_player(body, policy):
    match = re.search(rb"'nonce-([A-Za-z0-9+/]{32})'", policy.encode())
    assert match, "Missing CSP nonce in policy"
    nonce = match.group(1)
    attributes = re.findall(rb'<script nonce="([^"]+)">', body)
    assert attributes and all(value == nonce for value in attributes), "Script nonce/header mismatch"
    return nonce, body.replace(b'<script nonce="' + nonce + b'">', b'<script nonce="[CSP]">')

def public_html(path, encoding="identity"):
    request = urllib.request.Request(BASE+path, headers={"Accept-Encoding": encoding})
    with urllib.request.urlopen(request, timeout=10) as response:
        assert response.status == 200
        assert response.getheader("X-Robots-Tag") == "noindex, follow"
        body = response.read()
        if encoding == "gzip":
            assert response.getheader("Content-Encoding") == "gzip"
            assert "accept-encoding" in response.getheader("Vary", "").lower()
        else:
            assert response.getheader("Content-Encoding") in (None, "identity")
        return body, response.getheader("Content-Security-Policy-Report-Only", "")

# Verify lossless compression and the existing transfer-size gate.
raw, raw_policy = public_html("/")
compressed, compressed_policy = public_html("/", "gzip")
raw_nonce, raw_normalized = normalized_player(raw, raw_policy)
gzip_nonce, gzip_normalized = normalized_player(gzip.decompress(compressed), compressed_policy)
assert gzip_nonce != raw_nonce, "CSP nonce reused across responses"
assert gzip_normalized == raw_normalized
assert len(compressed) < len(raw)*0.60, (len(compressed), len(raw))
print(f"Public HTML transfer: {len(compressed)} bytes gzip vs {len(raw)} bytes identity")

def check_social(page, path):
    # Check every sitemap entry, not only a fixed sample of station previews.
    assert page.meta["og:url"] == [ORIGIN+path]
    for key in ("og:title", "og:description", "og:image", "og:image:secure_url",
                "og:image:alt", "twitter:card", "twitter:title", "twitter:description",
                "twitter:image", "twitter:image:alt"):
        assert len(page.meta[key]) == 1 and page.meta[key][0], (path, key)
    assert page.meta["og:image"] == page.meta["og:image:secure_url"] == page.meta["twitter:image"]
    assert page.meta["og:image"][0].startswith("https://")
    assert page.meta["og:title"] == page.meta["twitter:title"]
    assert page.meta["og:description"] == page.meta["twitter:description"]

def check_sources(page, graph, path):
    citations = graph[1].get("citation", [])
    assert [entry["url"] for entry in citations] == page.source_links, (path, citations, page.source_links)
    assert len(page.source_links) == len(set(page.source_links)), path
    assert all(entry["@type"] == "WebPage" and entry["name"] and entry["url"].startswith("https://")
               for entry in citations), path
    # A missing source is not an empty or invented citation.
    assert ("citation" in graph[1]) == bool(page.source_links), path

def check_breadcrumbs(page, graph, path):
    if path == "/":
        assert len(graph) == 3
        return
    crumb = graph[3]
    assert crumb["@type"] == "BreadcrumbList"
    assert graph[1]["breadcrumb"]["@id"] == crumb["@id"]
    items = crumb["itemListElement"]
    assert items[0]["item"] == ORIGIN+"/"
    assert items[-1]["item"] == ORIGIN+path
    assert [i["position"] for i in items] == list(range(1, len(items)+1))
    assert all(i["item"][len(ORIGIN):] in page.links for i in items[:-1])

# Default prelaunch fixture has no verified observation or public key.
root = ET.fromstring(get("/sitemap.xml"))
assert not root.findall(".//{*}lastmod"), "No invented sitemap modification dates"
try:
    urllib.request.urlopen(BASE+"/indexnow-key.txt", timeout=10)
    raise AssertionError("Disabled IndexNow key unexpectedly available")
except urllib.error.HTTPError as error:
    assert error.code == 404
    assert error.headers.get("X-Robots-Tag") == "noindex"
urls = [node.text for node in root.findall(".//{*}loc")]
assert len(urls) == len(set(urls))
assert all(url.startswith(ORIGIN+"/") for url in urls)
sitemap_paths = {url[len(ORIGIN):] for url in urls}
info_paths = {"/over", "/contact", "/help", "/privacy", "/rechten"}
assert info_paths <= sitemap_paths
category_paths = {p for p in sitemap_paths if not p.startswith("/radio/")} - info_paths
info_titles, info_descriptions = set(), set()
for path in sorted(info_paths):
    html = get(path)
    page = Page()
    page.feed(html)
    assert page.canonicals == [ORIGIN+path]
    assert len(page.titles) == len(page.descriptions) == 1
    assert page.titles[0] and page.descriptions[0]
    assert page.titles[0] not in info_titles and page.descriptions[0] not in info_descriptions
    info_titles.add(page.titles[0])
    info_descriptions.add(page.descriptions[0])
    check_social(page, path)
    assert "/" in page.links
    assert all(p in page.links for p in info_paths)
    graph=json.loads(page.schema)["@graph"]
    assert graph[1]["url"] == ORIGIN+path and "mainEntity" not in graph[1]
    assert graph[2]["@type"] == "BreadcrumbList"
    check_sources(page, graph, path)
    assert not page.source_links
    assert 'id="stationTitle"' not in html
    assert len(page.h1_texts) == 1 and page.h1_texts[0], path
    if path == "/over":
        assert "onafhankelijk radio-overzicht" in html
        assert "geen omroep" in html
        assert "eigen luisterlink" in html
        assert "hoofd- en themakanalen" in html
        assert "informatie over rechten en bronvermelding" in html
        assert graph[1]["@type"] == "AboutPage"
        assert graph[1]["about"] == {"@id": graph[0]["@id"]}
        assert 'href="/contact"' in html and 'href="/rechten"' in html
    if path == "/contact":
        assert "redacties en omroepen" in html
        assert "correctie" in html
        assert "Er is momenteel geen openbaar contactadres ingesteld." in html
    if path == "/privacy":
        assert "Je privacyrechten" in html and "localStorage" in html
genre_examples = {
    "/jaren-80-radio": "/radio/kink80s",
    "/jaren-90-radio": "/radio/radio1090s",
    "/jaren-2000-radio": "/radio/slam00s",
    "/rock-radio": "/radio/arrow",
    "/dance-radio": "/radio/538dance",
    "/klassieke-radio": "/radio/npoklassiek",
    "/nederlandstalige-radio": "/radio/sterrennl",
    "/non-stop-radio": "/radio/qnonstop",
    "/jazz-soul-radio": "/radio/radio10soul",
    "/feest-radio": "/radio/538party",
    "/relax-radio": "/radio/radio2relax",
    "/nieuws-radio": "/radio/bnr",
    "/kinder-radio": "/radio/eftelingkids",
}
assert set(PATHS) | set(genre_examples) <= category_paths
titles, descriptions = set(), set()
category_members = {}
for path in sorted(category_paths):
    html = get(path)
    page = Page()
    page.feed(html)
    assert page.canonicals == [ORIGIN+path]
    assert len(page.descriptions) == 1 and page.descriptions[0]
    assert len(page.titles) == 1 and page.titles[0]
    assert page.titles[0] not in info_titles and page.descriptions[0] not in info_descriptions
    check_social(page, path)
    if path == "/":
        assert "zonder app" in page.descriptions[0]
        assert "telefoon, tablet of computer" in html
    assert 'id="radioSeoHeading"' in html
    # The server emits the same initial brand heading as the no-selection player.
    assert page.h1_texts == page.meta["radio-brand"], (path, page.h1_texts)
    assert page.h1_texts[0]
    assert all(p in page.links for p in category_paths if p != path)
    graph = json.loads(page.schema)["@graph"]
    assert graph[1]["url"] == ORIGIN+path
    assert graph[1]["mainEntity"]["@id"] == graph[2]["@id"]
    assert graph[2]["@type"] == "ItemList"
    check_sources(page, graph, path)
    if path == "/top-2000":
        assert page.source_links == ["https://www.nporadio2.nl/top2000"]
    if path in {"/", "/rock-radio", "/belgische-radio"}:
        assert not page.source_links
    category_members[path] = {entry["url"][len(ORIGIN):] for entry in graph[2]["itemListElement"]}
    check_breadcrumbs(page, graph, path)
    # Ordinary categories are only published when they contain stations.
    # Carnaval is explicitly evergreen: outside the season a truthful,
    # empty list is valid, but schema and visible content must still agree.
    assert graph[2]["numberOfItems"] == len(page.station_names), path
    if path.startswith("/carnavalsradio"):
        if not page.station_names:
            assert "Er zijn momenteel geen carnavalszenders in het openbare aanbod." in html
            assert not any(p and p.startswith("/radio/") for p in page.links)
            assert 'data-seo-stations=""' not in html
        else:
            assert 'data-seo-stations=""' in html
        view = json.loads(get(path+"?radio-view=1"))
        assert view["path"] == path and view["head"] in html and view["content"] in html
    else:
        assert len(page.station_names) > 0, path
    if path in genre_examples:
        assert genre_examples[path] in page.links
        assert "/radio/skychristmas" not in page.links
        assert 'data-seo-stations="" open' in html
        assert {entry["url"] for entry in graph[2]["itemListElement"]} == {ORIGIN+p for p in page.links if p and p.startswith("/radio/")}
    assert [entry["name"] for entry in graph[2]["itemListElement"]] == page.station_names
    assert [entry["position"] for entry in graph[2]["itemListElement"]] == list(range(1, len(page.station_names)+1))
    assert 'name="robots" content="max-image-preview:large"' in html
    titles.add(page.titles[0])
    descriptions.add(page.descriptions[0])
assert len(titles) == len(descriptions) == len(category_paths)
robots = get("/robots.txt")
assert "Allow: /" in robots and "Sitemap:" not in robots, "Pre-launch robots must not advertise indexable URLs"
# User-agent independence at the origin: no special AI-only content and no
# relaxation of the technical host's prelaunch policy. This is not a WAF test.
for agent in ("OAI-SearchBot", "PerplexityBot", "Googlebot", "Claude-SearchBot"):
    request = urllib.request.Request(BASE+"/robots.txt", headers={"User-Agent":agent})
    with urllib.request.urlopen(request, timeout=10) as response:
        assert response.status == 200 and response.read().decode() == robots, agent
    request = urllib.request.Request(BASE+"/radio/qmusic?radio-view=1", headers={"User-Agent":agent})
    with urllib.request.urlopen(request, timeout=10) as response:
        assert response.status == 200 and response.getheader("X-Robots-Tag") == "noindex, follow", agent
        view = json.load(response)
        assert view["path"] == "/radio/qmusic" and "Het Foute Uur" in view["content"], agent
home = Page()
home.feed(get("/"))
station_paths = {p for p in home.links if p and p.startswith("/radio/")}
assert station_paths and len(station_paths) == len(home.station_names)
assert {"/radio/npo2", "/radio/538", "/radio/qmusic", "/radio/skyradio", "/radio/stubru", "/radio/npo1"} <= station_paths
assert sitemap_paths == category_paths | station_paths | info_paths
assert {entry["url"] for entry in json.loads(home.schema)["@graph"][2]["itemListElement"]} == {ORIGIN+p for p in station_paths}
reviewed_sources = {
    "/radio/qmusic": ("https://qmusic.nl/online-radio-luisteren", "Het Foute Uur"),
    "/radio/538top50": ("https://www.538.nl/muziek/hitlijsten/538-top-50", "1 januari 2027"),
    "/radio/stubru": ("https://www.vrt.be/nl/ons-aanbod/studio-brussel", "concerten"),
    "/radio/willy": ("https://www.willy.radio/programmas/het-beste-uit-de-willy-1000", "Willy 1000"),
    "/radio/tijdloze": ("https://www.vrt.be/nl/ons-aanbod/de-tijdloze", "De Tijdloze 100"),
    "/radio/npo2": ("https://www.nporadio2.nl/top2000", "Top 2000"),
}
assert set(reviewed_sources) <= station_paths
for path in sorted(station_paths):
    html = get(path)
    station_page = Page()
    station_page.feed(html)
    assert station_page.canonicals == [ORIGIN+path]
    check_social(station_page, path)
    if path in reviewed_sources:
        source, detail = reviewed_sources[path]
        assert source in station_page.links and detail in html, path
        assert 'data-seo-source=""' in html
    assert 'name="radio-entry-station" content="'+path.split("/")[-1]+'"' in html
    assert "/" in station_page.links
    graph = json.loads(station_page.schema)["@graph"]
    assert graph[1]["url"] == ORIGIN+path and graph[2]["@type"] == "BroadcastService"
    check_sources(station_page, graph, path)
    if path in reviewed_sources:
        assert reviewed_sources[path][0] in station_page.source_links
    if path == "/radio/538":
        assert not station_page.source_links
    check_breadcrumbs(station_page, graph, path)
    related = {p for p in station_page.links if p and p.startswith("/radio/")}
    assert path not in related and related <= station_paths and len(related) <= 6
    # Keep every existing discovery link, but put categories that actually
    # contain this station before generic navigation links.
    discover_html = re.search(r'<nav aria-label="Radio ontdekken">(.*?)</nav>', html, re.S)
    assert discover_html, path
    discover = Page()
    discover.feed(discover_html.group(1))
    assert set(discover.links) == category_paths and len(discover.links) == len(category_paths), path
    matching = {p for p, members in category_members.items() if p != "/" and path in members}
    assert set(discover.links[:len(matching)]) == matching, (path, matching, discover.links)
    if path in {"/radio/538top50", "/radio/538nonstop"}:
        assert "/radio/538" in related, (path, related)
    if path == "/radio/538":
        assert station_page.titles[0].startswith("Radio 538 live luisteren")
        assert "reguliere uitzending" in station_page.descriptions[0]
    if path == "/radio/538top50":
        assert station_page.titles[0].startswith("538 Top 50 themakanaal luisteren")
        assert "afzonderlijke themastream" in station_page.descriptions[0]
    if path == "/radio/gpradio":
        assert graph[2]["name"] == "GPR Sportradio"
        assert "GPR Sportradio" in station_page.titles[0]
        assert "Grand Prix Radio" in station_page.descriptions[0]
        # The default-brand fixture can use its own generic social image.
        # The RadioDirect-brand fixture verifies the exact station PNG.
        assert "GPR Sportradio" in station_page.meta["og:title"][0]
    if path == "/radio/oneworldradio":
        assert graph[2]["name"] == "Tomorrowland One World Radio"
    if path == "/radio/kink80s":
        assert "/radio/radio1080s" in related
    assert '<h1 id="stationTitle">' in html
    assert station_page.h1_texts == [graph[2]["name"]], (path, station_page.h1_texts)
    assert graph[2]["name"] in station_page.titles[0]
    assert station_page.titles[0] not in titles | info_titles
    titles.add(station_page.titles[0])
    assert len(station_page.descriptions) == 1 and station_page.descriptions[0]
    assert station_page.descriptions[0] not in descriptions | info_descriptions
    descriptions.add(station_page.descriptions[0])
    # Dynamic navigation must use the exact same server-rendered SEO content,
    # including custom metadata, links and structured data.
    view = json.loads(get(path+"?radio-view=1"))
    assert view["path"] == path
    assert view["head"] in html and view["content"] in html
root_html = get("/")
root_view = json.loads(get("/?radio-view=1"))
assert root_view["path"] == "/" and root_view["head"] in root_html and root_view["content"] in root_html
redirect_body, redirect_policy = public_html("/radio/538/?campaign=test")
canonical_body, canonical_policy = public_html("/radio/538")
redirect_nonce, redirect_normalized = normalized_player(redirect_body, redirect_policy)
canonical_nonce, canonical_normalized = normalized_player(canonical_body, canonical_policy)
assert redirect_nonce != canonical_nonce
assert redirect_normalized == canonical_normalized
try:
    get("/radio/nonexistent-station")
    raise AssertionError("Unknown station must not return 200")
except urllib.error.HTTPError as error:
    assert error.code == 404
alias = Page()
alias.feed(get("/nederlandse-radio?utm_source=test"))
assert alias.canonicals == [ORIGIN+"/nederlandse-radio"]
print("SEO: raw HTML, visible catalogue/schema parity, metadata, internal links and XML sitemap verified.")
