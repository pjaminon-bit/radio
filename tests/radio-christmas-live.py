"""Bounded real-provider diagnostics, only against a disposable radio container."""
import concurrent.futures
import json
import shutil
import subprocess
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = "http://127.0.0.1:8080"
CATALOG = json.load(open(sys.argv[1], encoding="utf-8"))
STATIONS = [s for s in CATALOG["stations"] if s.get("christmas")]
assert {s["id"] for s in STATIONS} == {
    "skychristmas", "qchristmas", "joechristmas", "nostalgiechristmas"
}


def get(url, limit, timeout=10):
    req = urllib.request.Request(url, headers={"User-Agent": "RADIO/Christmas-diagnostic"})
    with urllib.request.urlopen(req, timeout=timeout) as response:
        return response.read(limit), response.headers.get("Content-Type", ""), response.geturl()


def probe(station):
    result = {"station": station["id"]}
    try:
        data, content_type, final = get(station["stream"], 32768, 10)
        audio = {"bytes": len(data), "content_type": content_type, "https": final.startswith("https://")}
        audio["ok"] = len(data) >= 8192 and content_type.lower().startswith(("audio/", "application/octet-stream"))
        if shutil.which("ffprobe") and audio["ok"]:
            run = subprocess.run(
                ["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name",
                 "-of", "json", "-i", "pipe:0"], input=data, capture_output=True, timeout=8
            )
            codecs = json.loads(run.stdout or b"{}").get("streams", [])
            audio["codecs"] = codecs
            audio["ok"] = any(c.get("codec_type") == "audio" for c in codecs)
        result["audio"] = audio
    except Exception as error:
        result["audio"] = {"ok": False, "error": str(error)}
    try:
        if station["id"] == "skychristmas":
            raw, _, _ = get("https://np.tritondigital.com/public/nowplaying?mountName=SRGSTR08&numberToFetch=2&eventType=track", 200000, 10)
            block = ET.fromstring(raw).find(".//nowplaying-info")
            props = [p.text or "" for p in block.findall("property")] if block is not None else []
            if len(props) >= 4:
                duration, start = int(props[0]), int(props[1])
                now = time.time() * 1000
                if duration and start and not start - 4000 <= now <= start + duration + 7000:
                    raise RuntimeError("Triton last track is outside its playback window")
                artist, title = props[3].strip(), props[2].strip()
            else:
                raise RuntimeError("No current Triton track")
        else:
            raw, _, _ = get(ROOT+"/be-nowplaying.php?"+urllib.parse.urlencode({"station": station["id"]}), 100000, 12)
            track = json.loads(raw)
            artist, title = track.get("artist", ""), track.get("title", "")
        result["metadata"] = {"ok": bool(artist and title), "artist": artist, "title": title}
        if not artist or not title:
            raise RuntimeError("Provider did not expose a current artist/title")
    except Exception as error:
        result["metadata"] = {"ok": False, "error": str(error)}
        result["artwork"] = {"ok": False, "reason": "No current track metadata"}
        return result
    try:
        raw, _, _ = get(ROOT+"/radio-artwork.php?"+urllib.parse.urlencode({"artist": artist, "title": title}), 200000, 20)
        art = json.loads(raw)
        image = art.get("image")
        if not image:
            result["artwork"] = {"ok": False, "reason": "No verified artwork returned"}
        elif urllib.parse.urlparse(image).scheme != "https":
            result["artwork"] = {"ok": False, "reason": "Artwork URL is not HTTPS"}
        else:
            sample, content_type, _ = get(image, 8192, 8)
            result["artwork"] = {"ok": bool(sample) and content_type.startswith("image/"),
                                  "kind": art.get("kind"), "content_type": content_type}
    except Exception as error:
        result["artwork"] = {"ok": False, "error": str(error)}
    return result


with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    results = list(pool.map(probe, STATIONS))
for row in results:
    print(json.dumps(row, ensure_ascii=False), flush=True)
if not all(row["audio"]["ok"] and row["metadata"]["ok"] and
           row["artwork"]["ok"] and row["artwork"].get("kind") == "album" for row in results):
    print("External live diagnostics incomplete: inspect per-station evidence; simulated browser coverage is separate.")
    sys.exit(1)
print("All four real streams, metadata responses and album images verified.")
