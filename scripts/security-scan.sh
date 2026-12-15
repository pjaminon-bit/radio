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
SEMGREP='semgrep/semgrep:1.189.0@sha256:2408c330d17e5454690bb878ecbe48161ca20dca131c763128f0dc4b01e27d40'
ZAP='ghcr.io/zaproxy/zaproxy:stable@sha256:d0fa70b1d435b883ed66ab97f8b50a5406dc75e9fbaeef80a8884293c8f9437c'

# Secrets are a blocking gate. The log is redacted; no raw findings artifact.
docker run --rm --network none -v "$work/source:/src:ro" "$GITLEAKS" \
  dir --redact=100 --no-banner --verbose /src
printf 'Gitleaks: no secrets detected in the checked-out tree.\n' >> "$GITHUB_STEP_SUMMARY"

# Scan the very same local image tested by the existing quality gate.
docker save radiodirect-ci -o "$work/radio.tar"
docker run --rm -v "$work/radio.tar:/image/radio.tar:ro" "$TRIVY" \
  image --input /image/radio.tar --scanners vuln --severity HIGH,CRITICAL \
  --format json --exit-code 0 --timeout 8m > "$reports/trivy.json"

# Findings are evaluated by the blocking gate after collecting the reports.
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
python3 scripts/security-gate.py "$reports"
