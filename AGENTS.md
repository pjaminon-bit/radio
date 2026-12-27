# RADIO project instructions

## Centrale projectoverdracht

Lees bij aanvang van iedere nieuwe ontwikkelfase [docs/PROJECT-STATUS.md](docs/PROJECT-STATUS.md), controleer actuele main, CI en productie tegen de opgenomen status en werk het document bij in dezelfde fase-PR. Leg audits, besluiten, gebruikte skills, PR/commit/CI-bewijs, productievalidatie, beperkingen en concrete vervolgstappen vast. Werk na een merge de geverifieerde status bij bij de eerstvolgende wijziging; markeer niet-uitgevoerde controles nooit als geslaagd. Lever aan het einde van iedere fase een direct kopieerbare overdrachtsprompt. De layoutfreeze en quality gate blijven leidend.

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

## Layoutfreeze (RadioDirect)

- De publieke RadioDirect-layout is goedgekeurd op merge `ec2f508d1fad8353731bb36fbd0976fda4c789fb` (PR #119). Bevroren: typografie, kleuren, logo- en tegelafmetingen, grid/breakpoints, playergeometrie, bediening, miniplayer, instellingenpresentatie en animaties.
- Geen visuele optimalisaties of herinrichting meer zonder expliciete opdracht. Alleen aantoonbare regressies mogen gericht worden hersteld, met behoud van de goedgekeurde eindgeometrie en een regressietest. Zenderkwaliteit, SEO, performance en beheer mogen de publieke layout niet wijzigen.

## Radio bronbestanden

- `src/radio/template.html`, `src/radio/css/` en `src/radio/js/` zijn de bewerkbare bronnen.
- Genereer `radio.html` na iedere bronwijziging met `npm run build:radio` en commit beide. Controleer met `npm run check:radio`.
- Controleer vóór elke UI/CSS-commit ook alle bestaande testverwijzingen naar de gewijzigde selectors en componenten (inclusief `tests/radio-local-assets.test.cjs`, niet alleen Playwright). Voer `npm run build:radio`, `npm run check:radio`, `npm run test:unit` en de relevante browsertests lokaal uit waar de projectomgeving beschikbaar is. Bij connector-only wijzigingen zonder lokale checkout: voer ten minste de beschikbare statische regressiecontroles en bronvergelijking vóór de commit uit, meld de ontbrekende lokale testuitvoering en verifieer de volledige CI op de actuele head. Behoud functionele assertions bij selectorrefactors; vervang verouderde structurele checks door equivalente checks plus computed-style browsertests. Geen tests overslaan, geen automatische merge.
- Bewaar de volgorde van de klassieke JavaScript-scripts en CSS-cascade; migreer gedeelde state niet stilzwijgend naar ES-modules.
- Gebruik voor visuele wijzigingen de relevante designprincipes en de browsertests uit fase 1; claim geen gecontroleerde visuele referentie zonder review.

## Kwaliteits- en mergegate

- Voor **iedere** wijziging: inventariseer vooraf de geraakte bestaande tests, fixtures, hardcoded aantallen, verplichte velden, exacte metadata/teksten en browserassertions, ook als het geen UI-wijziging is. Werk alle inhoudelijk verouderde verwachtingen in dezelfde PR bij, behoud de bestaande dekking en voeg gerichte regressietests toe. Controleer waar mogelijk lokaal vóór het openen van de PR; bij connector-only werk voer een statische vergelijking van de relevante tests en nieuwe brondata uit en meld ontbrekende lokale uitvoering. Geen mergeadvies voordat de volledige CI op de laatste PR-head geslaagd is. Geen tests afzwakken, verwijderen of overslaan om CI groen te maken.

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

## Aanvullende UI Skills (vastgezette upstreambestanden)

Lees bij iedere visuele of interactieve wijziging, naast de bestaande verplichte projectskills, de lokale [baseline-ui](.agents/skills/baseline-ui/SKILL.md), [better-ui](.agents/skills/better-ui/SKILL.md), [fixing-accessibility](.agents/skills/fixing-accessibility/SKILL.md) en [frontend-ui-engineering](.agents/skills/frontend-ui-engineering/SKILL.md). Kies aanvullend op taak:

- UI-audit of verbeterplan: [improve-ui](.agents/skills/improve-ui/SKILL.md), uitsluitend als read-only audit/planfase; een expliciet gevraagde implementatie volgt apart volgens de projectskill. Rapporteer aantoonbare bevindingen, geen verzonnen afwijkingen. Een brede projectaudit mag meer oppervlakken en bevindingen omvatten dan één upstream audit.
- Animatie, buffering, feedback en overgang: [fixing-motion-performance](.agents/skills/fixing-motion-performance/SKILL.md) en [interaction-design](.agents/skills/interaction-design/SKILL.md).
- CMS, beheer, instellingen en datatabellen: [interface-design](.agents/skills/interface-design/SKILL.md), aanvullend op de bestaande projectstijl; geen nieuwe parallelle designdocumentatie of ongevraagde herinrichting.

De projectskill, expliciete gebruikerswensen, veiligheid, toegankelijkheid, bestaande functionaliteit en data-integriteit blijven leidend. Algemene React/Tailwind/Framer Motion/GSAP/andere framework- en installatie-instructies zijn niet van toepassing op deze bestaande stack; vertaal relevante principes naar native HTML/CSS/JS/PHP en bestaande componenten. Bestaande tokens, iconen, afmetingen en timing gaan voor upstream voorbeeldwaarden; geen nieuwe dependencies, scripts, externe uploads, MCP-verbindingen of netwerkverzoeken uitsluitend vanwege een skill. Gebruik de lokale versies en de bijbehorende MIT-licenties; herzie een pin uitsluitend via een afzonderlijke beoordeelde PR. Zie [herkomst en scope](.agents/skills/ui-skills-sources.md).

Bij een UI-PR: controleer concrete toestanden (normaal, focus, geselecteerd, laden, leeg, fout en ontbrekende data waar relevant), vergelijk voor/na in de bestaande browsermatrix, beide thema's en smalle mobiele breedtes, toets toetsenbord/touch, overflow, veilige schermranden, vaste controlegeometrie en reduced motion. Voeg voor het gewijzigde gedrag waar nodig een gerichte regressietest toe. Gebruik bestaande tools en quality gate; vermeld welke skills zijn toegepast en welke controles werkelijk zijn uitgevoerd of niet geverifieerd. Geen mergeadvies voordat de verplichte checks groen zijn.

## ECC-ontwikkelvaardigheden (verplicht per taak)

Lees naast de bestaande projectskills de relevante lokale ECC-skills vóór uitvoering:

- Elke codewijziging en code-review: [.agents/skills/ecc-coding-standards/SKILL.md](.agents/skills/ecc-coding-standards/SKILL.md).
- Nieuwe functionaliteit, bugfix of refactor: [.agents/skills/ecc-tdd-workflow/SKILL.md](.agents/skills/ecc-tdd-workflow/SKILL.md); leg bij een bug eerst een gerichte falende regressietest vast waar uitvoerbaar, implementeer minimaal en controleer daarna opnieuw. Gebruik bestaande testrunners; geen nieuwe globale coverage-eis of CI-wijziging zonder opdracht.
- Auth, invoer, persoonsgegevens, opslag, rechten, secrets, API of integratie: [.agents/skills/ecc-security-review/SKILL.md](.agents/skills/ecc-security-review/SKILL.md). Ook bij de afsluitende review van een codewijziging.
- API-ontwerp of wijziging: [.agents/skills/ecc-api-design/SKILL.md](.agents/skills/ecc-api-design/SKILL.md); behoud bestaande contracten en compatibiliteit.
- Nieuwe feature, dependency of koppeling: [.agents/skills/ecc-search-first/SKILL.md](.agents/skills/ecc-search-first/SKILL.md); onderzoek eerst bestaande projectcode en betrouwbare documentatie. Geen automatische installatie of externe dataoverdracht.
- Voor iedere PR en oplevering: [.agents/skills/ecc-verification-loop/SKILL.md](.agents/skills/ecc-verification-loop/SKILL.md); volg de bestaande project-quality-gate, controleer de diff en werkelijke testresultaten op de actuele head. Vermeld toegepaste skills, bewijs en niet-uitgevoerde controles. Nooit automatisch mergen.

RadioDirect: behoud ononderbroken playback, vaste controlegeometrie, bestaande metadata-/CMS-contracten en browsermatrix. De projectregels, expliciete gebruikersopdracht, veiligheid en data-integriteit blijven leidend. ECC is uitsluitend lokale Markdown-richtlijn: voer geen upstream scripts, hooks, installaties of externe uploads uit. Gebruik native PHP/JS/CSS en de aanwezige testomgeving; vertaal frameworkvoorbeelden naar de huidige stack. Zie [herkomst, pin en MIT-licentie](.agents/skills/ecc-sources.md).
