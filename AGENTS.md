## Projectskills voor ontwerpwerk

De RADIO-projectskills staan onder `.agents/skills/`. Voor `design-taste-frontend` verwijst die map naar de vastgelegde versie van Leonxlnx/taste-skill. Als `.agents/skills/design-taste-frontend/SKILL.md` in een nieuwe checkout ontbreekt, haal de bestanden op vanuit de projectroot:

```sh
git submodule update --init -- .agents/vendor/taste-skill
```

## Radio bronbestanden

- `src/radio/template.html`, `src/radio/css/` en `src/radio/js/` zijn de bewerkbare bronnen.
- Genereer `radio.html` na iedere bronwijziging met `npm run build:radio` en commit beide. Controleer met `npm run check:radio`.
- Bewaar de volgorde van de klassieke JavaScript-scripts en CSS-cascade; migreer gedeelde state niet stilzwijgend naar ES-modules.
- Gebruik voor visuele wijzigingen de relevante designprincipes en de browsertests uit fase 1; claim geen gecontroleerde visuele referentie zonder review.
