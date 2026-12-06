"""Bounded live-provider diagnostics, only against the isolated radio container.

These are observations, not deterministic CI assertions: providers may have
geographic restrictions, advertisements, no ICY metadata or no album cover.
Never claim a missing album or unavailable stream as a passing live test.
"""
import json
import os
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor

ROOT = "http://127.0.0.1:8080"
STATIONS = {
    "skychristmas": "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR08.mp3",
    "qchristmas": "https://stream.qmusic.nl/thema/mp3",
    "joechristmas": "https://audio-streaming.joe.be/joe-christmas.aac",
    "nostalgiechristmas": "https://stream.rcs.revma.com/hdv48cq4ehuvv",
    "noordzeekerstbe": "https://stream.noordzee105.be/krn",
    "beonexmas": "https://live.radiostudio.be/beonexmas",
}

def open_url(url, timeout=9, headers=None):
    return urllib.request.urlopen(urllib.request.Request(url, headers={
        "User-Agent": "RADIO Christmas smoke test", **(headers or {})
    }), timeout=timeout)

def json_url(url, timeout=9):
    with open_url(url,timeout) as response:
        return json.loads(response.read(300000))

def probe_stream(pair):
    key, url = pair
    try:
        with open_url(url) as response:
            mime = response.headers.get_content_type()
            sample = response.read(8192)
            result = "audio bytes received (" + mime + ")" if sample and mime.startswith("audio/") else "NOT VERIFIED: " + mime
            return key, result
    except Exception as exc:
        return key, "NOT VERIFIED: " + type(exc).__name__

def metadata(key):
    if key == "skychristmas":
        try:
            url = "https://np.tritondigital.com/public/nowplaying?mountName=SRGSTR08&numberToFetch=2&eventType=track"
            with open_url(url) as response:
                doc = ET.fromstring(response.read(200000))
            props = [p.text or "" for p in doc.findall(".//nowplaying-info/property")]
            if len(props) >= 4 and props[2] and props[3]:
                duration = float(props[0])
                start = float(props[1])
                if duration < 1000:
                    duration *= 1000
                if start < 100000000000:
                    start *= 1000
                now = time.time() * 1000
                if start - 4000 <= now <= start + duration + 7000:
                    return props[3], props[2], "Triton"
                return "", "", "Triton track outside current playback window"
        except Exception:
            pass
    data = json_url(ROOT + "/be-nowplaying.php?station=" + key + "&debug=1")
    if data.get("artist") and data.get("title"):
        return data["artist"], data["title"], data.get("source","ICY")
    return "", "", str(data.get("debug",{}).get("errors","no track"))

def clean(value):
    return str(value).replace("|","/").replace("\n"," ").replace("\r"," ")[:240]

with ThreadPoolExecutor(max_workers=3) as executor:
    stream_results = dict(executor.map(probe_stream,STATIONS.items()))

rows = []
for key in STATIONS:
    meta_result, cover_result = "NOT VERIFIED", "NOT VERIFIED"
    try:
        artist,title,source=metadata(key)
        if artist and title:
            meta_result=f"{artist} – {title} ({source})"
            art=json_url(ROOT+"/radio-artwork.php?"+urllib.parse.urlencode({"artist":artist,"title":title}),timeout=20)
            image=art.get("image")
            if image and art.get("kind")=="album":
                # Never contact arbitrary addresses from remote metadata.
                parsed=urllib.parse.urlparse(image)
                if parsed.scheme=="https" and parsed.hostname in ("coverartarchive.org","archive.org","upload.wikimedia.org"):
                    with open_url(image) as response:
                        mime=response.headers.get_content_type()
                        sample=response.read(128)
                        if mime.startswith("image/") and sample:
                            cover_result="album image received ("+mime+")"
                        else:
                            cover_result="NOT VERIFIED: "+mime
                else:
                    cover_result="album URL returned; image not fetched (host outside allowlist)"
            elif image:
                cover_result="artist fallback, no album match"
            else:
                cover_result="no album match returned"
        else:
            meta_result="NOT VERIFIED: "+source
    except Exception as exc:
        cover_result="NOT VERIFIED: "+type(exc).__name__
    rows.append([key,stream_results[key],meta_result,cover_result])
    print(" | ".join(map(clean,rows[-1])),flush=True)

summary = "\n### Live Christmas provider diagnostics\n\n"
summary += "Audio bytes are not proof of actual decoding; the mocked browser gate tests the UI separately. Missing metadata or album art is not a pass.\n\n"
summary += "| Station | Stream | Track metadata | Album art |\n|---|---|---|---|\n"
summary += "".join("| "+" | ".join(map(clean,row))+" |\n" for row in rows)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"],"a",encoding="utf-8") as file:
        file.write(summary)
