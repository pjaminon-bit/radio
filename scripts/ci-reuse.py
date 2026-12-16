"""Conservative reuse of a successful PR test for the exact merged Git tree."""
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

BUILD = re.compile(r"build-[0-9a-f]{12}")
SHA = re.compile(r"[0-9a-f]{40}")


def git_tree():
    return subprocess.check_output(["git", "rev-parse", "HEAD^{tree}"], text=True).strip()


def gh_json(endpoint):
    return json.loads(subprocess.check_output(
        ["gh", "api", "--method", "GET", endpoint], text=True, timeout=30
    ))


def output(key, value):
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as file:
        file.write(f"{key}={value}\n")


def eligible_pr(pr, repo, commit):
    return (
        pr.get("merged_at") is not None
        and pr.get("merge_commit_sha") == commit
        and pr.get("base", {}).get("ref") == "main"
        and (pr.get("base", {}).get("repo") or {}).get("full_name") == repo
        and (pr.get("head", {}).get("repo") or {}).get("full_name") == repo
        and bool(SHA.fullmatch(pr.get("head", {}).get("sha") or ""))
    )


def eligible_run(run, repo, head):
    return (
        run.get("event") == "pull_request"
        and run.get("status") == "completed"
        and run.get("conclusion") == "success"
        and run.get("head_sha") == head
        and (run.get("head_repository") or {}).get("full_name") == repo
        and type(run.get("id")) is int
        and type(run.get("run_attempt")) is int
    )


def matching_build(manifest, tree, pr, run, repo):
    expected = {
        "schema": 1,
        "repository": repo,
        "tree": tree,
        "pr": pr["number"],
        "head": pr["head"]["sha"],
        "run_id": run["id"],
        "attempt": run["run_attempt"],
    }
    build = manifest.get("build")
    if all(manifest.get(k) == v for k, v in expected.items()) and isinstance(build, str) and BUILD.fullmatch(build):
        return build
    return None


def download_manifest(repo, run):
    name = f"radio-tested-tree-{run['run_attempt']}"
    with tempfile.TemporaryDirectory() as directory:
        subprocess.run(["gh", "run", "download", str(run["id"]), "--repo", repo,
                        "--name", name, "--dir", directory], check=True, timeout=30)
        path = Path(directory) / "manifest.json"
        if path.stat().st_size > 8192:
            raise ValueError("Unexpected manifest size")
        return json.loads(path.read_text(encoding="utf-8"))


def find_reusable(repo, commit, tree):
    prs = gh_json(f"repos/{repo}/commits/{commit}/pulls?per_page=30")
    for candidate in prs:
        pr = gh_json(f"repos/{repo}/pulls/{candidate['number']}")
        if not eligible_pr(pr, repo, commit):
            continue
        head = pr["head"]["sha"]
        runs = gh_json(f"repos/{repo}/actions/workflows/radio.yml/runs"
                       f"?event=pull_request&head_sha={head}&status=success&per_page=30")
        for run in runs.get("workflow_runs", []):
            if not eligible_run(run, repo, head):
                continue
            try:
                build = matching_build(download_manifest(repo, run), tree, pr, run, repo)
                if build:
                    print(f"Reusing successful PR #{pr['number']} run {run['id']} attempt {run['run_attempt']}; identical Git tree {tree}.")
                    return build
            except Exception as exc:
                print(f"Cannot use test evidence from run {run['id']}: {type(exc).__name__}")
    return None


def gate():
    build = None
    if os.environ.get("GITHUB_EVENT_NAME") == "push" and os.environ.get("GITHUB_REF") == "refs/heads/main":
        try:
            build = find_reusable(os.environ["GITHUB_REPOSITORY"], os.environ["GITHUB_SHA"], git_tree())
        except Exception as exc:
            print(f"Unable to verify prior testing ({type(exc).__name__}); running full suite.")
    if build:
        output("reused", "true")
        output("build", build)
    else:
        print("No matching successful PR test evidence; running full suite.")
        output("reused", "false")


def record():
    # The disposable container is still running after every required test passes.
    with urllib.request.urlopen("http://127.0.0.1:8080/radio-version.json", timeout=10) as response:
        build = json.load(response)["build"]
    if not isinstance(build, str) or not BUILD.fullmatch(build):
        raise ValueError("Invalid tested Docker build fingerprint")
    output("build", build)
    if os.environ.get("GITHUB_EVENT_NAME") == "pull_request":
        event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
        evidence = {
            "schema": 1,
            "repository": os.environ["GITHUB_REPOSITORY"],
            "tree": git_tree(),
            "pr": event["number"],
            "head": event["pull_request"]["head"]["sha"],
            "run_id": int(os.environ["GITHUB_RUN_ID"]),
            "attempt": int(os.environ["GITHUB_RUN_ATTEMPT"]),
            "build": build,
        }
        directory = Path(os.environ["RUNNER_TEMP"]) / "radio-tested-tree"
        directory.mkdir(exist_ok=True)
        (directory / "manifest.json").write_text(json.dumps(evidence) + "\n", encoding="utf-8")


def smoke_mismatches(expected, actual, body, headers, version_headers):
    """Report each failed release criterion without logging response content."""
    problems = []
    if actual != expected:
        # Never echo arbitrary data from the public endpoint into Actions logs.
        safe_actual = actual if isinstance(actual, str) and BUILD.fullmatch(actual) else "invalid fingerprint"
        problems.append(f"build mismatch (actual {safe_actual})")
    if b'id="stationTitle"' not in body:
        problems.append("player marker missing")
    if headers.get("X-Content-Type-Options") != "nosniff":
        problems.append("nosniff header missing or incorrect")
    if "object-src 'none'" not in headers.get("Content-Security-Policy", ""):
        problems.append("object-src CSP missing or incorrect")
    if "no-cache" not in version_headers.get("Cache-Control", ""):
        problems.append("version no-cache directive missing")
    return problems


def smoke():
    expected = os.environ.get("EXPECTED_BUILD", "")
    if not BUILD.fullmatch(expected):
        raise ValueError("No verified build fingerprint")
    base = os.environ["RADIO_PUBLIC_URL"].rstrip("/")
    if not base.startswith("https://"):
        raise ValueError("Public smoke URL must use HTTPS")
    for attempt in range(24):
        try:
            nonce = f"{os.environ['GITHUB_RUN_ID']}-{os.environ['GITHUB_RUN_ATTEMPT']}-{attempt}"
            def read(path):
                request = urllib.request.Request(base + path + "?ci=" + nonce,
                                                 headers={"Cache-Control": "no-cache", "User-Agent": "RadioDirect-CI/1.0"})
                with urllib.request.urlopen(request, timeout=8) as response:
                    if response.status != 200:
                        raise ValueError("Unexpected HTTP status")
                    if not response.geturl().startswith("https://"):
                        raise ValueError("Public verification must stay on HTTPS")
                    content = response.read(4 * 1024 * 1024 + 1)
                    if len(content)>4 * 1024 * 1024:
                        raise ValueError("Oversized smoke response")
                    return content, response.headers
            version, version_headers = read("/radio-version.json")
            actual = json.loads(version)["build"]
            body, headers = read("/")
            problems = smoke_mismatches(expected, actual, body, headers, version_headers)
            if not problems:
                print(f"Live player responds with tested build {expected}.")
                return
            print(f"Waiting for tested build {expected} (attempt {attempt + 1}/24): "
                  + "; ".join(problems), flush=True)
        except Exception as exc:
            print(f"Live check not ready ({type(exc).__name__}, attempt {attempt + 1}/24).", flush=True)
        if attempt < 23:
            time.sleep(10)
    raise RuntimeError("Live player did not serve the tested build within the smoke-check window")


if __name__ == "__main__":
    {"gate": gate, "record": record, "smoke": smoke}[sys.argv[1]]()
