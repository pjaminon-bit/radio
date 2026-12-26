"""Independent live checks against a disposable PR image. No production writes."""
import json
import urllib.request
import urllib.error
import concurrent.futures
import os

IDS = ("538", "skyradio", "radio10", "veronica", "100nl", "slam", "bnr", "arrow")

def check(station):
    url = "http://127.0.0.1:8080/radio-provider.php?station=" + station
    try:
        with urllib.request.urlopen(url, timeout=12) as response:
            status = response.status
            data = json.loads(response.read(4096))
        if station == "arrow":
            valid = isinstance(data.get("artist"), str) and isinstance(data.get("title"), str)
            value = valid and bool(data["artist"] and data["title"])
        else:
            valid = isinstance(data.get("program"), str)
            value = valid and bool(data["program"])
        state = "observed" if value else "no_data" if valid else "invalid_response"
    except urllib.error.HTTPError as error:
        status, state = error.code, "upstream_or_admission_error"
        if station == "arrow":
            try:
                with urllib.request.urlopen("http://127.0.0.1:8080/be-nowplaying.php?station=arrow", timeout=12) as response:
                    status = response.status
                    data = json.loads(response.read(4096))
                state = "observed" if data.get("artist") and data.get("title") else "no_data" if data.get("noTrack") else "invalid_response"
            except urllib.error.HTTPError as fallback:
                status, state = fallback.code, "upstream_or_admission_error"
            except (OSError, ValueError):
                status, state = None, "unverified"
    except (OSError, ValueError):
        status, state = None, "unverified"
    return {"id": station, "http": status, "state": state}

# Bound parallelism to avoid fighting the shared metadata slot.
results = []
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
    results = list(pool.map(check, IDS))
with open("radio-provider-live.json", "w", encoding="utf-8") as file:
    json.dump(results, file, indent=2)
for result in results:
    print("PROVIDER_LIVE", json.dumps(result))
if os.getenv("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
        summary.write("## Vaste programma-/trackproviders (PR-image)\n\n| Zender | HTTP | Waarneming |\n|---|---|---|\n")
        for result in results:
            summary.write(f"| {result['id']} | {result['http']} | {result['state']} |\n")
        summary.write("\nGeen afspeel- of indexeringsgarantie; bronfouten blijven zichtbaar in de gewone kwaliteitsmeting.\n")
