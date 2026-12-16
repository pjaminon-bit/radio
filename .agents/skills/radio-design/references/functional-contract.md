# RADIO functional and technical contract

Paths are relative to the repository root unless stated otherwise. The implementation and tests, not this document alone, are the source of truth. If they differ, inspect the discrepancy; don't silently change existing behavior to match prose.

## Source ownership

| Area | Source |
| --- | --- |
| HTML and script order | src/radio/template.html |
| Theme tokens | src/radio/css/01-foundation.css |
| Player, controls, station directory | src/radio/css/02-header-player.css, 03-controls.css, 04-stations.css |
| Responsive/miniplayer, search/regions | src/radio/css/05-miniplayer-responsive.css, 06-search-region.css |
| Shared component rules, settings, studio refinements | src/radio/css/07-design-system.css, 08-settings-privacy.css, 09-studio-refinements.css |
| Preferences | src/radio/js/preferences.js; theme-bootstrap.js |
| Station catalog, state, fetch, Cast/AirPlay | src/radio/js/core/01-config.js through 05-cast-airplay.js |
| Theme/logo, station directory | src/radio/js/core/06-theme-and-logos.js, 07-stations.js |
| Artwork, audio, metadata, program and Wikipedia | src/radio/js/core/08-track-artwork.js through 12-wikipedia.js |
| Timers, navigation, Media Session, initialization | src/radio/js/core/13-timers-navigation.js through 15-initialise.js |
| Miniplayer, search, PWA, order, settings, privacy | src/radio/js/*.js |
| CMS editor | beheer/index.php, beheer/beheer.js, beheer/beheer.css |
| CMS API/storage/validation | beheer/api.php, cms/storage.php, cms/validate.php |
| Catalog injection / seed / shell | player.php, cms/seed.cjs, radio-sw.js, radio-manifest.json |
| Public provider adapters | be-nowplaying.php, radio-artwork*.php |

The builder scripts/build-radio.cjs assembles the inline CSS/JS and template into radio.html. Edit src/radio/ and regenerate; do not make a fix exclusively in the generated file. Core fragments share one classic JavaScript scope. Preserve script order, CSS cascade, exact catalog marker boundaries used by player.php and cms/seed.cjs, and local asset URLs. Avoid framework migrations, new remote fonts and unnecessary dependencies. A structural refactor should be byte-equivalent where behavior and appearance are not meant to change.

## Functionality that must remain available

- Select/play/pause, volume/mute, previous/next station, sleep timer, buffering, error and reconnect handling; preserve media and Cast events, AirPlay, keyboard actions and Media Session.
- Restore the saved station by stable station ID, with its correct NL / NL Lokaal / BE region. On a fresh homepage visit without a saved station ID, show the configured brand and a station-selection hint inside the existing player; do not select a card, load audio, fetch station metadata or save a station before explicit selection. Keep the homepage URL and share the homepage until selection. Direct links and invalid saved station IDs retain their existing handling and configured fallback. Manual browsing of a different tab or search results does not change the playing station. Search spans all regions and includes temporarily hidden theme channels as before.
- Station and country favorites, theme families, expanded/collapsed panels, personal order (including keyboard-accessible move controls and pointer drag), all relevant local settings, CMS-controlled menu options and default station. Keep IDs stable; renaming an existing station must not invalidate favorites/order.
- Track and program data, pre-roll suppression, existing provider selection/fallbacks, music service links (Spotify, Apple Music, Deezer, Tidal), Wikipedia links, album artwork, artist photo attribution and independent visibility choices.
- Main player and synchronized miniplayer; light/dark/system appearance, reduced motion and animation preference, installable PWA, offline shell and privacy information.
- Authenticated CMS: add, duplicate, edit, move, hide and remove stations; stream preview; global settings and menu availability; publish with conflict protection; history and restore.

Do not remove a working feature to solve layout, performance or compatibility. Preserve the storage keys and semantics in preferences.js and callers. Browser storage may be blocked or malformed; failure cannot prevent playback. Use the central adapter; personal preferences never become part of the shared CMS history.

## Network and performance invariants

- Current defaults in 01-config.js: track refresh 15 s, program refresh 60 s, request timeout 6500 ms. Existing stale thresholds, provider order and pre-roll guards remain in effect. Hidden paused pages do not poll; active listening and foreground resumption retain refresh behavior.
- Keep request scopes independent: abort superseded station metadata/program requests; abort obsolete Wikipedia/track requests; artwork has its own generation/controller. Never abort the audio or casting transport with a metadata controller.
- Share identical in-flight smart GETs only within the same request scope; do not turn live data into a permanent cache. Keep the 10-second NPO cache and existing bounded artwork/Wikipedia caching. A cancelled lookup is not a negative result. Do not create new external sources or arbitrary server-side URL fetching.
- Prefer updating existing DOM nodes; rebuild the directory only when needed (catalog, preferences or ordering changes, or the temporary theme-search transition). Coalesce layout measurements per frame. Keep lazy loading for station logos.
- Do not claim a production performance improvement without measured before/after conditions and metrics. Test request counts and behavior independently of real network variability.
- Root directory URL is /. Selecting a station by its real /radio/{id} link, search or next/previous updates the URL using same-document history without recreating the player. Browser back/forward selects the historical station and preserves current play/pause intent. Initial root/category loads retain their URLs; direct station loads select the station without autoplay. Route SEO uses the same server renderer, independent cancellable requests, noindex JSON fragments and a matching fallback when offline. Explicitly hiding the active seasonal group returns its URL to / without stopping audio, so reload respects the saved visibility preference. Keep radio.html as the internal generated template and redirect legacy /radio.html links to / with their query string. CMS stays at /beheer/. Preserve the manifest ID (/radio.html) for existing installations; start URL and service-worker scope are /. PWA uses network-first no-store navigation and the last successful root shell offline; station navigations can fall back to that shell without replacing it or masking online 404s. Cache static shell assets only, not live audio, metadata, CMS responses or administrative content. Keep /radio-version.json uncached; its `build` ID is a content/package fingerprint, not a Git SHA. Its independent `version` field is the UTC image-build timestamp (`YYYYMMDD-HHMMSS`), displayed in settings with the legacy fingerprint as a rollback fallback. Never include the display timestamp in the deployment fingerprint.

## CMS, security and data integrity

- Existing production catalog and persistent /var/lib/radio volume must not be changed by code/CI tests. Use fresh disposable containers and fixture credentials. Never write secrets, live database content or real user settings to Git or test reports.
- Keep immutable existing station IDs, supported groups/provider schemas, HTTPS stream/logo validation, a visible default station and disabled menu settings. Global controls take precedence where designed; otherwise personal preferences take precedence over defaults. No arbitrary server-side stream/logo fetch.
- Preserve HTTPS, secure HttpOnly SameSite=Strict session cookies, CSRF and same-origin checks, account-wide login rate limits, session expiration, no-store API responses and strict CMS CSP. Do not loosen a control to make a test pass.
- Publish and restore atomically with optimistic revision checks. Retain at most 50 catalog revisions including current publication. Restore creates a new revision; validate historical data before writing, retain draft on failure or cancellation, and require explicit confirmation before overwriting a draft with a restoration. Do not invent dates for the legacy baseline.
- Take a consistent backup of the existing volume before changes that affect persistent storage. History is not a backup; previously overwritten pre-history versions cannot be recovered. Avoid destructive migration, reset, volume deletion and manual DB writes unless separately authorized.
- Public player CSP enforces the non-script baseline (object-src none, self base-uri/form-action/frame-ancestors). The nonce-based candidate is report-only by default and may be explicitly enabled with RADIO_PUBLIC_CSP=enforce only after origin inventory, report-only measurements and real external stream/Cast/AirPlay verification; do not impose an untested restrictive policy. Keep nonces limited to the trusted template before untrusted data substitution, never persist raw CSP reports, and preserve the inert SEO JSON-LD fragment contract. Preserve the CMS policy. Keep public adapter input allowlisting, protocol constraints and work budgets. Do not claim a full security or DoS audit from regression tests.

## Seasonal stations

Christmas stations have a boolean christmas field, may belong to NL or BE, and are separate from regular theme families. The global CMS christmasEnabled flag overrides personal visibility; global off excludes Christmas stations from the public catalog, hides the personal toggle, and keeps the CMS entries. Personal radio-show-christmas-stations defaults on and filters both display and navigation. Pin seasonal stations ahead of the normal personal order without changing stored ranks. Toggling off must not stop an already-playing stream; reload falls back to a normal default. Preserve all non-seasonal stations and personal ordering. A pre-feature catalog migration is additive, transactional, revisioned and idempotent; restoring a legacy revision explicitly disables the feature and never reimports stations. Test the actual artwork pipeline with unique tracks and report live availability separately from fixture results.

- Seasonal directory: Kerst precedes NL and BE. The NL main tab shows national stations and a collapsible Regionale zenders (LOCAL_NL) section beneath them, not subtabs. The original region codes, separate favorites (main NL star and regional section star), order and playback navigation remain unchanged. The regional SEO route remains available. Opening NL from another main tab starts with the regional section collapsed; selecting/restoring a regional station or searching for a matching regional station opens it without hiding national stations in the normal directory. The regional disclosure supports native keyboard activation. Search is a collapsed magnifier on every viewport; click or slash opens and focuses the field, Escape or the magnifier closes it and clears the query. The existing Christmas flag and personal/global toggles determine availability, not a new station country. Each station appears once; restore a selected Christmas station into Kerst, exclude it from ordinary country cards and navigation when disabled, and keep personal country ordering and favorites. Hide the country-star action on the fixed-first seasonal tab. Search remains global and can find seasonal stations by actual country or seasonal terms. At narrow widths keep the three main tabs on one row without shrinking the 44 px touch targets; the regional disclosure is part of the directory, not the toolbar.

## Public release information

The shared SEO registry owns `/over`, `/contact`, `/help`, `/privacy` and `/rechten`. They have standalone HTML, canonical metadata, sitemap entries and the same published brand/contact values. The technical privacy text is shared with the existing dialog. No unverified data retention, legal permissions or contact details may be invented. Home navigation through the logo and sharing the selected station must not interrupt playback. The neutral welcome respects directory preferences; returning to its history entry must not interrupt a station already selected. The local Docker healthcheck tests player delivery independently of upstream media. Production logging, physical playback and restore acceptance remain manual checks.

The header install shortcut offers the existing mobile native prompt when available, otherwise browser-specific guidance without navigating away. It is hidden when globally disabled or already installed; the settings entry remains. Sharing is located in the settings menu, which remains accessible for sharing even when all optional settings are disabled. The station heading contains only the title. Preserve seasonal background only for the selected Christmas tab and use the same tab selection surface as NL and BE.

Favorite controls share the local Lucide Star SVG defined in the player template (18 px, 1.8 stroke, outline/filled via aria-pressed). Keep the accessible button, 44 px hit target, existing persisted IDs and separate country/regional state; the decorative icon must not handle clicks or receive focus. See radio-design/SKILL.md for the icon standard.
