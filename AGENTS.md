# RADIO project instructions

## Required project skill

For every change or review of this repository, first read [.agents/skills/radio-design/SKILL.md](.agents/skills/radio-design/SKILL.md). Its functional contract and quality gate are in the same skill directory under references/. Follow them for design, playback, metadata, performance, CMS, security and release work. The project-specific rules take precedence over generic marketing layouts; preserve existing functionality and data unless an explicit change is requested.

## Projectskills voor ontwerpwerk

De RADIO-projectskills staan onder `.agents/skills/`. Voor `design-taste-frontend` verwijst die map naar de vastgelegde versie van Leonxlnx/taste-skill. Als `.agents/skills/design-taste-frontend/SKILL.md` in een nieuwe checkout ontbreekt, haal de bestanden op vanuit de projectroot:

```sh
git submodule update --init -- .agents/vendor/taste-skill
```

Lees bij visuele wijzigingen ook `.agents/skills/frontend-design/SKILL.md` en `.agents/skills/design-taste-frontend/SKILL.md`. Gebruik de bestaande projectbestanden en de vastgelegde upstreamversie; vervang de skills niet stilzwijgend.

## SEO-projectskill

Lees bij zoekmachineoptimalisatie ook [.agents/skills/radio-seo/SKILL.md](.agents/skills/radio-seo/SKILL.md). Deze verwijst naar de opgenomen upstream SEO-skills en de toepasselijke RADIO-regels.

## Radio bronbestanden

- `src/radio/template.html`, `src/radio/css/` en `src/radio/js/` zijn de bewerkbare bronnen.
- Genereer `radio.html` na iedere bronwijziging met `npm run build:radio` en commit beide. Controleer met `npm run check:radio`.
- Bewaar de volgorde van de klassieke JavaScript-scripts en CSS-cascade; migreer gedeelde state niet stilzwijgend naar ES-modules.
- Gebruik voor visuele wijzigingen de relevante designprincipes en de browsertests uit fase 1; claim geen gecontroleerde visuele referentie zonder review.

## Kwaliteits- en mergegate

- Volg [.agents/skills/radio-design/references/quality-gate.md](.agents/skills/radio-design/references/quality-gate.md) en gebruik de PR-template.
- Controleer de laatste head-commit: alle verplichte checks moeten daadwerkelijk geslaagd zijn voordat je adviseert te mergen. Geen tests verwijderen of overslaan om een merge mogelijk te maken.
- Beschrijf openstaande visuele, live-, hardware- en beveiligingscontroles eerlijk. Een geslaagde Coolify-webhook is geen bewijs dat de live container al draait.
- Werk uitsluitend met geïsoleerde testdatabases; raak het productievolume niet aan zonder expliciete opdracht.

## Merknaam en domein

Lees bij naamgeving [.agents/skills/radio-brand-naming/SKILL.md](.agents/skills/radio-brand-naming/SKILL.md). De drie MIT-bronnen zijn vastgelegd als git-submodules. Initialiseer alleen deze bronnen indien nodig:

```sh
git submodule update --init -- .agents/vendor/naming-process .agents/vendor/veyraskills .agents/vendor/domain-research
```

Geen externe scripts blind uitvoeren, geen domein registreren of merknaam publiceren zonder opdracht.
