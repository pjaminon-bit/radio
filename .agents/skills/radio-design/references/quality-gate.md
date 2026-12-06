# RADIO quality gate

## Required for every PR

Start from the current main SHA. Inspect existing failures first; never bypass a failed gate. Use the existing CI workflow .github/workflows/radio.yml (Ubuntu 24.04 for the pinned Playwright release). All required tests must pass on the latest PR head, even for documentation-only changes. Don't change production code to accommodate a faulty fixture; diagnose the logs.

For player source changes:

```sh
npm run build:radio
npm run check:radio
npm run test:unit
git diff --check
```

The CI workflow checks byte-identical assembled source, JavaScript syntax, local assets, provider/stream references, preference handling, PWA shell rules, request sharing/timeouts, Docker build, PHP syntax, catalog validation/publication/history/restore, artwork selection and authenticated HTTP API. The isolated published catalog fixture must be present for complete browser coverage.

For full CI reproduction, follow the current workflow steps, including the disposable radio-admin API container and radio-catalog fixture. Do not point fixtures at production. Use Node 22 and pinned Playwright; do not change the runner/browser versions without checking compatibility. The CMS browser fixture also needs OpenSSL: it serves real container assets over a temporary local HTTPS listener using a test-only certificate and an isolated mock API; it must never accept production endpoints.

## Browser matrix

The app gate is tests/browser/radio.spec.cjs and tests/browser/cms.spec.cjs using playwright.config.cjs.

| Viewport width | Main player themes | Engines |
| --- | --- | --- |
| 1440, 1024, 820, 768, 390, 320 px | Light and dark | Chromium, Firefox, WebKit |

Also check explicit and system theme values, reduced motion, disabled local storage, corrupted preferences, active equalizer, art/credit/fallback, theme panels at 320 px, playback events, search, favorites, personal order, metadata cancellation, shared NPO requests, CMS catalog options, history confirmations and draft retention on conflict/session expiry. The actual tests are authoritative if their names or counts change.

At the time this skill was authored, the suite has 108 browser cases (36 per engine). Report the actual latest run's count and result, not a hardcoded success claim. CI artifacts contain screenshots, traces and reports.

For visual changes review actual player and settings screenshots at every matrix size, plus relevant CMS, expanded theme, miniplayer, focus and fallback states. Check equal left/right content edges, no overflow or clipping, readable text, correct logo scale, no equalizer/name/logo/favorite overlap, sufficiently large controls, keyboard focus, appropriate contrast and absence of gratuitous animation. The album image must not leak into unrelated UI or intercept pointer events. Validate reduced motion and the animation toggle.

If an approved baseline exists, the current suite compares screenshots with maximum pixel difference ratio 0.005 and masks build version in settings. Missing baselines are review candidates, not a pass of visual comparison. Never record or replace baselines solely to silence a regression. Record only reviewed intentional changes using the README procedure in matching CI environment.

## Manual and live verification

When a change touches relevant features, verify separately on real supported devices or the live deployment:

- Actual streams, audio decoding, buffering/recovery, volume, sleep timer, playback while browsing, Media Session and physical Chromecast/AirPlay.
- Real HTTPS proxy/cookies and CMS login; history using a disposable or explicitly authorized test catalog, never a destructive production test.
- Installed PWA refresh after deployment, offline shell and recovery after network return (browser suite blocks service workers).
- Keyboard navigation, contrast, screen reader and mobile/touch ergonomics; browser checks are not a full accessibility audit.
- Before/after performance under comparable conditions, if claiming latency/network/CPU improvements.

If devices, screenshots, production credentials or network access are unavailable, mark the corresponding check **not verified** and state its impact. Do not claim a manual review occurred merely because CI created screenshots.

## Merge and release

- A PR is ready for merge only after the latest required checks conclude success; inspect each test job, including browser quality gate. Do not use the fact that GitHub allows merging as evidence that checks passed. Do not remove tests, loosen assertions or use retries to conceal defects.
- Include test evidence, affected functionality, visual review status, security/data implications and known gaps in the PR. For persistence changes note backup/rollback strategy.
- After merge, check the exact main merge commit run; verify test and deployment step. The workflow sends a Coolify webhook, not proof the new container has finished running. Verify production build/behavior independently if possible; otherwise say that deployment acceptance or live status is unverified.
- If a merge happened early or CI failed, pause further functional changes, inspect the failing job logs and submit the smallest corrective PR. Do not declare the phase complete until the current main checks are green.
- Maintain this gate; do not remove requirements or change upstream skill versions silently.
