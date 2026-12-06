"""Crawl raw HTML without JavaScript in the isolated CI container."""
import urllib.request
from html.parser import HTMLParser
import xml.etree.ElementTree as ET
import json

BASE = "http://127.0.0.1:8080"
ORIGIN = "https://radio.holox.nl"
PATHS = ["/", "/kerstradio", "/nederlandse-radio", "/belgische-radio", "/regionale-radio"]

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals, self.descriptions, self.links, self.titles = [], [], [], []
        self.in_title = False
        self.in_schema = False
        self.schema = ""
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "link" and a.get("rel") == "canonical": self.canonicals.append(a["href"])
        if tag == "meta" and a.get("name") == "description": self.descriptions.append(a["content"])
        if tag == "a": self.links.append(a.get("href"))
        if tag == "title": self.in_title = True
        if tag == "script" and a.get("type") == "application/ld+json": self.in_schema = True
    def handle_endtag(self, tag):
        if tag == "title": self.in_title = False
        if tag == "script": self.in_schema = False
    def handle_data(self, data):
        if self.in_title: self.titles.append(data)
        if self.in_schema: self.schema += data

def get(path):
    with urllib.request.urlopen(BASE+path, timeout=10) as response:
        assert response.status == 200
        assert response.getheader('X-Robots-Tag') == 'noindex, follow', 'Default is pre-launch mode'
        return response.read().decode()

titles, descriptions = set(), set()
for path in PATHS:
    html = get(path)
    page = Page()
    page.feed(html)
    assert page.canonicals == [ORIGIN+path]
    assert len(page.descriptions) == 1 and page.descriptions[0]
    assert len(page.titles) == 1 and page.titles[0]
    assert 'id="radioSeoHeading"' in html
    assert all(p in page.links for p in PATHS if p != path)
    assert json.loads(page.schema)["@graph"][1]["url"] == ORIGIN+path
    titles.add(page.titles[0])
    descriptions.add(page.descriptions[0])
assert len(titles) == len(descriptions) == len(PATHS)
assert "Sitemap: "+ORIGIN+"/sitemap.xml" in get("/robots.txt")
root = ET.fromstring(get("/sitemap.xml"))
assert {node.text for node in root.findall(".//{*}loc")} == {ORIGIN+p for p in PATHS}
print("SEO: raw HTML, metadata, structured data, internal links and XML sitemap verified.")
