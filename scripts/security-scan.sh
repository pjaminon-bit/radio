#!/usr/bin/env bash
# Run only against a fresh CI runner, the checked-out tree and its tested image.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test -n "${RUNNER_TEMP:-}"
umask 077
work="$(mktemp -d "$RUNNER_TEMP/radio-security.XXXXXX")"
reports="$RUNNER_TEMP/radio-security-reports"
mkdir -p "$reports" "$work/source"
network="radio-security-${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}"
target="radio-zap-${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}"
cleanup() {
  docker rm -f "$target" >/dev/null 2>&1 || true
  docker network rm "$network" >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT
# No .git credentials, untracked data, environment files or production volumes.
git archive HEAD | tar -x -C "$work/source"
chmod 755 "$work" "$work/source"
# Scanner images pinned where verified; no runner token or Docker socket passed.
GITLEAKS='ghcr.io/gitleaks/gitleaks:v8.30.1@sha256:b109bc5f8f76a38196a3e413704fc5b9e3c32360bce4e4b603bd6f45b3721dbb'
TRIVY='ghcr.io/aquasecurity/trivy:0.76.0@sha256:166061a4a15c64a94a3aab430659e2c166dc0815fbc54a222c6d56d64132f552'
SEMGREP='semgrep/semgrep:1.189.0'
ZAP='ghcr.io/zaproxy/zaproxy:stable'

# Secrets are a blocking gate. The log is redacted; no raw findings artifact.
docker run --rm --network none -v "$work/source:/src:ro" "$GITLEAKS" \
  dir --redact=100 --no-banner /src
printf 'Gitleaks: no secrets detected in the checked-out tree.\n' >> "$GITHUB_STEP_SUMMARY"

# Scan the very same local image tested by the existing quality gate.
docker save radiodirect-ci -o "$work/radio.tar"
docker run --rm -v "$work/radio.tar:/image/radio.tar:ro" "$TRIVY" \
  image --input /image/radio.tar --scanners vuln --severity HIGH,CRITICAL \
  --format json --exit-code 0 --timeout 8m > "$reports/trivy.json"

# Initial baseline: report findings; fail if the scanner itself cannot execute.
# No Semgrep account/token, no source upload; registry rule download only.
docker run --rm -v "$work/source:/src:ro" -w /src "$SEMGREP" \
  semgrep scan --config p/security-audit --metrics=off --disable-version-check \
  --exclude radio.html --exclude .agents --exclude tests --json \
  cms beheer src/radio player.php be-nowplaying.php radio-artwork.php radio-artwork-image.php radio-csp-report.php \
  > "$reports/semgrep.json"

# ZAP baseline is passive, unauthenticated, and isolated from public networks.
# Start a completely fresh application with no production volume or credentials.
docker pull "$ZAP"
docker network create --internal "$network" >/dev/null
docker run -d --name "$target" --network "$network" radiodirect-ci >/dev/null
ready=0
for i in $(seq 1 30); do
  if docker exec "$target" php -r '$s=@file_get_contents("http://127.0.0.1/"); exit(is_string($s) && str_contains($s,"stationTitle")?0:1);'; then
    ready=1
    break
  fi
  sleep 1
done
test "$ready" = 1
# Only this temporary output folder is writable by the non-root ZAP image.
mkdir "$work/zap"
chmod 777 "$work/zap"
zap_status=0
docker run --rm --network "$network" -v "$work/zap:/zap/wrk:rw" "$ZAP" \
  zap-baseline.py -t "http://$target/" -m 1 -T 5 -J zap.json -z "-silent" || zap_status=$?
# 1/2 = findings; 3 or runtime failure = actual scan error.
if [ "$zap_status" -gt 2 ]; then exit "$zap_status"; fi
test -s "$work/zap/zap.json"
cp "$work/zap/zap.json" "$reports/zap.json"
python3 - "$reports" <<'PY'
import json, os, sys
from pathlib import Path
p=Path(sys.argv[1])
trivy=json.loads((p/"trivy.json").read_text())
semgrep=json.loads((p/"semgrep.json").read_text())
zap=json.loads((p/"zap.json").read_text())
vulns=sum(len(r.get("Vulnerabilities") or []) for r in trivy.get("Results",[]))
findings=len(semgrep.get("results",[]))
alerts=sum(len(site.get("alerts",[])) for site in zap.get("site",[]))
with open(os.environ["GITHUB_STEP_SUMMARY"],"a",encoding="utf-8") as f:
    f.write(f"\n### Security baseline (review required)\n\n"
            f"- Trivy high/critical findings: {vulns}\n"
            f"- Semgrep findings: {findings}\n"
            f"- ZAP passive alert types: {alerts}\n"
            "\nFindings are advisory until reviewed; scanner execution and secret detection are blocking. Download radio-security-report for details. This is not a production penetration test.\n")
if not isinstance(trivy.get("Results"),list) or not isinstance(semgrep.get("results"),list) or not zap.get("site"):
    raise SystemExit("Missing or incomplete security scan results")
PY
