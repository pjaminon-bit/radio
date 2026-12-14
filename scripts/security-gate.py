"""Classify complete security reports; enforce narrowly defined high-risk gates."""
import json
import os
import sys
from pathlib import Path


def classify(trivy, semgrep, zap):
    results = trivy.get("Results")
    if not isinstance(results, list) or not results:
        raise ValueError("Missing Trivy scan results")
    if not any(r.get("Class") == "os-pkgs" and r.get("Packages") for r in results):
        raise ValueError("Trivy did not inventory OS packages")
    findings = semgrep.get("results")
    scanned = semgrep.get("paths", {}).get("scanned")
    if not isinstance(findings, list) or not scanned or semgrep.get("errors") != []:
        raise ValueError("Incomplete Semgrep scan")
    sites = zap.get("site")
    if not isinstance(sites, list) or not sites or any(not isinstance(s.get("alerts"), list) for s in sites):
        raise ValueError("Incomplete ZAP scan")
    vulns = [v for r in results for v in (r.get("Vulnerabilities") or [])]
    if any(not v.get("VulnerabilityID") or v.get("Severity") not in {"HIGH", "CRITICAL"} for v in vulns):
        raise ValueError("Unexpected Trivy finding")
    critical = [v for v in vulns if v["Severity"] == "CRITICAL"]
    fixable = [v for v in vulns if str(v.get("FixedVersion") or "").strip()]
    fixable_critical = [v for v in critical if str(v.get("FixedVersion") or "").strip()]
    alerts = [a for s in sites for a in s["alerts"]]
    if any(str(a.get("riskcode")) not in {"0", "1", "2", "3"} for a in alerts):
        raise ValueError("Unknown ZAP risk rating")
    high_alerts = [a for a in alerts if str(a["riskcode"]) == "3"]
    # Previous baseline had no source-code findings. Review all new ones.
    blocks = []
    if fixable_critical:
        blocks.append("Critical package findings with an available fix")
    if findings:
        blocks.append("Semgrep source-code findings")
    if high_alerts:
        blocks.append("High-risk ZAP alerts")
    return {
        "package_findings": len(vulns),
        "unique_cves": len({v["VulnerabilityID"] for v in vulns}),
        "critical": len(critical),
        "fixable": len(fixable),
        "fixable_critical": len(fixable_critical),
        "unfixed_critical": len(critical)-len(fixable_critical),
        "semgrep": len(findings),
        "zap_alerts": len(alerts),
        "zap_high": len(high_alerts),
        "blockers": blocks,
    }


def main():
    directory = Path(sys.argv[1])
    try:
        reports = [json.loads((directory / f"{name}.json").read_text()) for name in ("trivy", "semgrep", "zap")]
        result = classify(*reports)
    except (OSError, ValueError, TypeError, KeyError) as error:
        raise SystemExit(f"Security evidence incomplete: {error}")
    (directory / "security-summary.json").write_text(json.dumps(result, indent=2) + "\n")
    summary = (
        "### Security gate\n\n"
        f"- Package findings: {result['package_findings']} ({result['unique_cves']} distinct IDs)\n"
        f"- Critical: {result['critical']}; with available fix: {result['fixable_critical']}; without known fix: {result['unfixed_critical']}\n"
        f"- All findings with available fixes: {result['fixable']}\n"
        f"- Semgrep: {result['semgrep']}; ZAP: {result['zap_alerts']} alert types, {result['zap_high']} high\n"
        f"- Gate: {'BLOCKED — ' + '; '.join(result['blockers']) if result['blockers'] else 'PASSED — advisory findings still require review'}\n\n"
        "Unfixed critical and high package findings, and medium/low ZAP alerts remain visible. Review them; a green gate is not proof of an exploitable-vulnerability-free system.\n"
    )
    print(summary)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as out:
            out.write(summary)
    if result["blockers"]:
        raise SystemExit("Security gate failed")


if __name__ == "__main__":
    main()
