---
name: radio-design
description: Project-specific design, implementation and verification rules for radio.holox.nl, the RADIO player and its CMS. Read before modifying or reviewing any radio UI, station, preference, playback, metadata, performance, PWA, CMS, security or deployment behavior.
---

# RADIO Design Skill

## 1. Scope and priorities

RADIO is a compact, single-page radio tuner with a separate authenticated single-page CMS at /beheer/. It is not a marketing landing page. The main task is selecting a real station and listening without friction; browsing must never interrupt the current stream unless the listener selects another station.

Priority: explicit user requirements and safety > existing behavior and data integrity > RADIO-specific design contract > applicable general design principles. Read this skill for every project change. Read the local [functional contract](references/functional-contract.md) when touching behavior, and the [quality gate](references/quality-gate.md) before implementation and review.

For design changes also read the two existing upstream skills in their installed versions:

- .agents/skills/frontend-design/SKILL.md (Anthropic).
- .agents/skills/design-taste-frontend/SKILL.md (Leonxlnx; pinned Taste Skill 2.5.1). If missing, run the submodule initialization from AGENTS.md.

Retain their applicable principles: intentional typography, meaningful hierarchy, equal content edges, real assets, consistent controls, readable copy, responsive layouts, restrained motion, actual browser review. Their marketing-specific hero, full-screen sections, decorative stock photos, shaders, card loops and dealt moments are not appropriate for this functional player or CMS. Do not copy upstream templates or change their pinned versions as part of normal RADIO work. This project skill is an original adaptation, not a replacement of upstream licenses.

## Layout freeze

The approved public RadioDirect layout is frozen at PR #119 (`ec2f508d1fad8353731bb36fbd0976fda4c789fb`). Do not restyle, resize, reorder, change breakpoints or motion unless explicitly requested or required to fix a verified regression. Keep the public CSS and visual markup unchanged during station-quality and monitoring work. Management additions use the existing CMS primitives.

## 2. Visual identity

**Concept:** a compact modern radio studio, with the station and actual music as the identity. The cover or logo is the one prominent visual. Do not add a competing hero, decorative icon system, oversized headings, fake metadata or generic dashboard cards.

### Canonical tokens

The source of truth is src/radio/css/01-foundation.css. Keep the existing Avenir Next / Segoe UI Variable / Segoe UI / system-ui stack; do not introduce external font requests. Use the actual theme-aware tokens instead of copying their literal values into each component.

| Role | Dark | Light |
| --- | --- | --- |
| Background | #101216 | #f4f5f7 |
| Studio surface / menu | #191d23 | #ffffff |
| Primary text | #f4f5f7 | #111318 |
| Muted text | #a4abb6 (explicit dark), #9297a2 (system dark) | #566070 |
| Accent | Current station accent | Current station accent |

For the selected RadioDirect profile (exact configured name and built-in mark), the server emits `data-radio-brand="radiodirect"` before first paint. Its intentional palette differs from the legacy/custom brand palette above. The token owner remains 01-foundation.css; CMS mirrors these semantic roles in beheer.css.

| RadioDirect role | Dark | Light |
| --- | --- | --- |
| Background | #081525 | #F5F7FA |
| Surface / menu | #0B1F3B | #FFFFFF |
| Primary text | #F3F6FB | #0B1F3B |
| Muted text | #A6B7CC | #52647B |
| Border | #2D4159 | #DCE3EB |
| Active card | #102F49 | #E8F5FF |
| Brand accent and primary action | #00B4FF | #0069B5 |
| Primary action text | #0B1F3B | #FFFFFF |

RadioDirect uses the brand accent for card selection, the primary play control, favorites and focus, while the current station retains its own accent for artwork and existing playback-context controls. Keep the existing local system font, three-bar on-air indicator, independent 44px controls and reduced-motion behavior. No general body gradient or first-play sweep in RadioDirect; preserve the explicitly selected seasonal view. Use four main directory columns from 1024px, three at 761–1023px, two at 360–760px and one below 360px. Preserve family expansion and search alignment. The separate five-bar wordmark is static. Brand activation or restore switches the profile; do not silently migrate catalog fields or user preferences.

- Shared spacing: 4, 8, 12, 16, 24, 32 px (--ui-space-1 through --ui-space-6).
- Control, card and surface radii: 10, 12 and 16 px. Preserve existing intentional logo and artwork exceptions.
- Shared interaction target: 44 px (--ui-touch-target); protect keyboard focus and avoid adjacent hit-area conflicts.
- Existing motion tokens: 160 ms and 220 ms ease. Motion is feedback, not decoration. Explicit theme-family disclosure uses a short 160 ms vertical slide in and out; search, render, disabled animations and reduced motion settle immediately. Preserve the final card geometry, focus and continuous audio.
- Support explicit light, explicit dark and system preference. Do not assume the dark token set is universal. CMS uses its existing matching neutral palette in beheer/beheer.css; it has no dynamic station accent.
- Change a shared token in its owner only, with computed-value and screenshot review for all themes; don't add competing global override layers.

### Layout and hierarchy

Desktop: artwork | station name, current track/program and playback controls; aligned with the station directory below. Mobile: compact stacked player, no horizontal overflow. Region tabs and search belong above the station tiles. Preserve the existing region/search behavior and card-width alignment. RadioDirect theme panels use the same station-card primitives and responsive column counts as the main directory, with a small inset for the surrounding group border (one column below 360px). Legacy/custom theme panels retain one column up to 520px. Keep the existing group heading readable at 16px with semibold weight and bind its separator to the preceding word. At tablet widths the family name gets extra space without shrinking the 44px controls; main and theme logo sizes match. In the mobile two-column grid reserve two title lines in each card; regional cards retain a separate province line. Below 360px use horizontal single-column cards, retaining the 78px minimum and independent 44px actions. Keep station-action focus rings inside the clipped tile and use the same bottom clearance for scroll positioning as for the directory when the miniplayer is visible. Hide an empty utility separator with a transparent border rather than collapsing its reserved playback geometry. The player and directory are not separate page-length heroes.

Station name is the main text anchor; track/artist and program information are supporting information. Maintain existing truncation, wrap and accessible labels. Never hide meaningful controls solely to fit a layout; adapt the arrangement instead. Keep branding assets at their intended aspect ratios with object-fit: contain; use the existing local station logos and four music-service icons rather than newly drawn substitutes. Use the logo/mark fallback when an image fails.

### Component rules

| Component | Contract |
| --- | --- |
| Playback controls | One visually primary play/pause button; secondary controls share consistent heights, spacing, focus and affordances. State reflects actual media events. |
| Station tile | One restrained border/tinted active surface. No added vertical accent stripe, no strong glow, no changing dimensions on hover. |
| Active equalizer | Keep the three bars inline after the station name, never over the logo or favorite control. Show only when appropriate playback is live; preserve theme-family handling. Respect both animation preference and reduced motion. |
| Artwork | Keep old artwork from appearing on a new track. Short fade-in from fallback, no uncontrolled crossfade; same source for subtle bounded ambient layer. Preserve artist photo credit and fallbacks. |
| Miniplayer | Appears when main player is out of view, only if enabled. Mirrors actual state without fetching metadata. Album cover if available, otherwise station logo; never an uncredited artist photo. |
| Settings | Preserve grouped controls, order and all existing visibility switches. Changes reflect immediately where intended; global CMS permissions still apply. |
| CMS | Compact list/editor layout with version history, clear current/draft state, local logos and visible/hidden labels. Confirm destructive actions. Keep the last valid draft on failed writes. |

Use plain Dutch, sentence case and action names that describe what happens. Error text should say what failed and how to proceed. No gratuitous labels, badges, cards, effects or fake success messages.

## 3. Implementation process

1. Read the actual current source and latest relevant PR/CI status. Name the affected features and identify risks before editing. For visual work, write a short project-specific plan (tokens, typography, layout, motion, affected controls).
2. Make the smallest coherent change in the owning source file. Do not redesign unaffected components, rewrite the stack, replace the CMS catalog or silently remove functionality. Keep the diff reviewable.
3. Build from sources, inspect actual diff and run the relevant checks in references/quality-gate.md. Reuse existing test fixtures; add regression tests for new behavior and actual defects.
4. Review the real player and CMS screenshots at the required sizes when appearance changes. Verify both themes, keyboard focus, motion settings, control collisions and failure/fallback states. Never equate a screenshot artifact with visual approval.
5. Open a PR with scope, exact tests and results, known limitations, required manual verification and data/rollback impact. Do not recommend merging while any required check is pending or failed. Check the latest head SHA, not an earlier green run. Do not auto-merge without authorization.
6. After the user's merge, verify the main-branch run for that exact merge commit and its deployment step. A successful webhook only confirms that Coolify accepted the request; verify the live build separately if access allows. Report unverified live behavior as such.

If the task conflicts with this contract, identify the conflict and explain the proposed deviation. Do not silently relax a security check, remove a feature or mark an unexecuted test as passed. Update this skill and its references when intentional, tested changes alter the project contract.

## Public UI polish

The seasonal tree may use a theme-aware green accent when idle, but the Christmas tab must have exactly the ordinary country tab's inactive and selected surfaces. The seasonal page background remains restricted to actual Christmas selection. Favorites use fully opaque muted/selected colors (RadioDirect brand accent when selected), with the existing outlined/filled star distinction. Keep the compact subtitle subordinate to the wordmark; omit it at widths below 360px. The share action lives in the settings menu, never in the player or station title layout; installation is directly discoverable in the header as well as settings, respecting the global install switch and standalone mode. Neither utility may change media state.

Track metadata uses plain typography and a muted external-link arrow only when a verified Wikipedia match is available; reserve the arrow's inline width during lookup to avoid layout shifts. Hover and keyboard focus use the brand accent without dotted underlines. Mobile program names may occupy at most two lines, with full text retained in the DOM; playback controls remain below the identity band.

### Favorite icon standard (RadioDirect)

Use the local Lucide Star vector (https://lucide.dev/icons/star, ISC notice in src/radio/template.html) for every station, theme-channel, country and regional favorite. The canonical SVG lives in the static country favorite button; dynamically rendered buttons clone that geometry via appendRadioFavoriteIcon. Do not use Unicode stars, emoji, icon fonts or external icon requests. The icon is 18 × 18 CSS pixels on a 24 × 24 viewBox, stroke-width 1.8 with round caps and joins, using currentColor. Idle is an unfilled outline with the existing muted light / subtly brighter dark token; selected is the same shape filled with currentColor (RadioDirect brand accent). Keep opacity 1, independent 44 × 44 pixel buttons, aria-pressed, accessible names and keyboard focus. The SVG is decorative (aria-hidden, not focusable); do not change playback, persistence, spacing or the palette for this icon. Test explicit and system light/dark, all favorite types and actual browser screenshots. No new library dependency.
