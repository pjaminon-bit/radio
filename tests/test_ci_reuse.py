"""Regression tests for the deployment test-evidence policy."""
import importlib.util
import unittest
from unittest.mock import patch
from pathlib import Path

spec = importlib.util.spec_from_file_location("ci_reuse", Path(__file__).resolve().parents[1] / "scripts" / "ci-reuse.py")
ci = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ci)


class ReuseTests(unittest.TestCase):
    def setUp(self):
        self.repo = "owner/radio"
        self.commit = "a" * 40
        self.tree = "b" * 40
        self.head = "c" * 40
        self.pr = {"number": 42, "merged_at": "2026-01-01", "merge_commit_sha": self.commit,
                   "base": {"ref": "main", "repo": {"full_name": self.repo}},
                   "head": {"sha": self.head, "repo": {"full_name": self.repo}}}
        self.run = {"id": 123, "run_attempt": 2, "event": "pull_request", "status": "completed",
                    "conclusion": "success", "head_sha": self.head,
                    "head_repository": {"full_name": self.repo}}
        self.manifest = {"schema": 1, "repository": self.repo, "tree": self.tree, "pr": 42,
                         "head": self.head, "run_id": 123, "attempt": 2, "build": "build-0123456789ab"}

    def test_exact_merge_and_tree(self):
        self.assertTrue(ci.eligible_pr(self.pr, self.repo, self.commit))
        self.assertTrue(ci.eligible_run(self.run, self.repo, self.head))
        self.assertEqual(ci.matching_build(self.manifest, self.tree, self.pr, self.run, self.repo), self.manifest["build"])

    def test_direct_push_unmerged_wrong_base_and_fork(self):
        self.assertFalse(ci.eligible_pr(self.pr, self.repo, "d" * 40))
        self.assertFalse(ci.eligible_pr(dict(self.pr, merged_at=None), self.repo, self.commit))
        self.assertFalse(ci.eligible_pr(dict(self.pr, base={"ref": "other", "repo": {"full_name": self.repo}}), self.repo, self.commit))
        self.assertFalse(ci.eligible_pr(dict(self.pr, head={"sha": self.head, "repo": {"full_name": "fork/radio"}}), self.repo, self.commit))

    def test_failed_or_wrong_run(self):
        for changed in ({"conclusion": "failure"}, {"status": "in_progress"}, {"event": "push"}, {"head_sha": "d" * 40}, {"head_repository": None}):
            self.assertFalse(ci.eligible_run(dict(self.run, **changed), self.repo, self.head))

    def test_bad_evidence(self):
        for changed in ({"tree": "d" * 40}, {"pr": 43}, {"head": "d" * 40}, {"run_id": 124}, {"attempt": 1}, {"repository": "fork/radio"}, {"build": "invalid"}, {"schema": 0}):
            self.assertIsNone(ci.matching_build(dict(self.manifest, **changed), self.tree, self.pr, self.run, self.repo))

    def test_api_lookup_and_missing_artifact(self):
        responses = [[{"number": 42}], self.pr, {"workflow_runs": [self.run]}]
        with patch.object(ci, "gh_json", side_effect=responses), patch.object(ci, "download_manifest", return_value=self.manifest):
            self.assertEqual(ci.find_reusable(self.repo, self.commit, self.tree), self.manifest["build"])
        with patch.object(ci, "gh_json", side_effect=responses), patch.object(ci, "download_manifest", side_effect=FileNotFoundError):
            self.assertIsNone(ci.find_reusable(self.repo, self.commit, self.tree))
        with patch.object(ci, "gh_json", return_value=[]):
            self.assertIsNone(ci.find_reusable(self.repo, self.commit, self.tree))


class SmokeDiagnosticTests(unittest.TestCase):
    def setUp(self):
        self.expected = "build-0123456789ab"
        self.body = b'<h1 id="stationTitle">Radio</h1>'
        self.headers = {"X-Content-Type-Options": "nosniff",
                        "Content-Security-Policy": "object-src 'none'"}
        self.version_headers = {"Cache-Control": "no-cache"}

    def test_exact_build_and_required_markers(self):
        self.assertEqual(ci.smoke_mismatches(self.expected, self.expected, self.body,
                                             self.headers, self.version_headers), [])

    def test_each_failed_criterion_is_reported(self):
        cases = [
            ("build-aaaaaaaaaaaa", self.body, self.headers, self.version_headers,
             "build mismatch (actual build-aaaaaaaaaaaa)"),
            (self.expected, b"", self.headers, self.version_headers, "player marker missing"),
            (self.expected, self.body, dict(self.headers, **{"X-Content-Type-Options": ""}),
             self.version_headers, "nosniff header missing or incorrect"),
            (self.expected, self.body, dict(self.headers, **{"Content-Security-Policy": ""}),
             self.version_headers, "object-src CSP missing or incorrect"),
            (self.expected, self.body, self.headers, {}, "version no-cache directive missing"),
        ]
        for actual, body, headers, version_headers, message in cases:
            with self.subTest(message=message):
                self.assertEqual(ci.smoke_mismatches(self.expected, actual, body, headers,
                                                     version_headers), [message])

    def test_multiple_failures_and_untrusted_fingerprint(self):
        self.assertEqual(ci.smoke_mismatches(self.expected, "::error::untrusted", b"", {}, {}), [
            "build mismatch (actual invalid fingerprint)",
            "player marker missing",
            "nosniff header missing or incorrect",
            "object-src CSP missing or incorrect",
            "version no-cache directive missing",
        ])


if __name__ == "__main__":
    unittest.main()
