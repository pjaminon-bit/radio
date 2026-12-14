import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location("security_gate", pathlib.Path(__file__).resolve().parents[1] / "scripts/security-gate.py")
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)


class GateTests(unittest.TestCase):
    def reports(self):
        return (
            {"Results": [{"Class": "os-pkgs", "Packages": [{"Name": "apache2"}], "Vulnerabilities": []}]},
            {"results": [], "errors": [], "paths": {"scanned": ["player.php"]}},
            {"site": [{"alerts": []}]},
        )

    def test_clean(self):
        self.assertEqual(gate.classify(*self.reports())["blockers"], [])

    def test_patchable_critical_blocks_and_counts_are_deduplicated(self):
        t, s, z = self.reports()
        t["Results"][0]["Vulnerabilities"] = [
            {"VulnerabilityID": "CVE-fixture", "Severity": "CRITICAL", "FixedVersion": "1.1"},
            {"VulnerabilityID": "CVE-fixture", "Severity": "HIGH", "FixedVersion": "1.1"},
            {"VulnerabilityID": "CVE-other", "Severity": "CRITICAL"},
        ]
        result = gate.classify(t, s, z)
        self.assertEqual(result["unique_cves"], 2)
        self.assertEqual(result["fixable_critical"], 1)
        self.assertEqual(result["unfixed_critical"], 1)
        self.assertTrue(result["blockers"])

    def test_unfixed_and_medium_advisory_but_visible(self):
        t, s, z = self.reports()
        t["Results"][0]["Vulnerabilities"] = [{"VulnerabilityID": "CVE-fixture", "Severity": "CRITICAL"}]
        z["site"][0]["alerts"] = [{"riskcode": "2"}]
        result = gate.classify(t, s, z)
        self.assertEqual(result["unfixed_critical"], 1)
        self.assertEqual(result["zap_alerts"], 1)
        self.assertFalse(result["blockers"])

    def test_semgrep_and_zap_high_block(self):
        t, s, z = self.reports()
        s["results"] = [{"check_id": "test"}]
        z["site"][0]["alerts"] = [{"riskcode": "3"}]
        self.assertEqual(len(gate.classify(t, s, z)["blockers"]), 2)

    def test_incomplete_reports_fail(self):
        for index, replacement in [(0, {"Results": []}), (1, {"results": [], "errors": ["scan failed"]}), (2, {"site": []})]:
            reports = list(self.reports())
            reports[index] = replacement
            with self.assertRaises(ValueError):
                gate.classify(*reports)


if __name__ == "__main__":
    unittest.main()
