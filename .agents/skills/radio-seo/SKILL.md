---
name: radio-seo
description: RADIO-specific SEO and CMS rules for every search-visibility change.
---
# RADIO SEO
Read the upstream MIT-licensed SEO Skills AI technical, content, sitemap and schema skills in ../seo-technical, ../seo-content, ../seo-sitemap and ../seo-schema. Source: https://github.com/seoskillsai/seo-skills-ai (commit 7daed7f36e2d3a74fe864854014e6a432d23e0f6). License: ../seo-upstream-LICENSE.txt.
Apply Google Search Essentials (https://developers.google.com/search/docs/essentials) and the existing RADIO functional contract first. Keep the player above the explanatory copy. No arbitrary minimum word count, hidden keywords, doorway pages, invented reviews or unverified search volume. Use distinct helpful Dutch copy and actual visible catalogue entries. Canonical URLs, crawlable links, server-rendered metadata, escaping, conditional category availability and XML sitemap must agree. Keep the CMS noindex and protect its authenticated publication/history flow. No live database migration or tracking scripts for SEO. Measure real search performance with Search Console after deployment; do not promise rankings.

Use only the configured public HTTPS origin for canonical, social metadata, structured data and sitemap. Do not derive canonical from request headers. Prelaunch defaults to noindex; public indexing requires the explicit CMS switch and a matching public Host header preserved by the proxy. The technical hostname stays accessible but noindex. Do not force a redirect for the technical host at the origin or trust arbitrary forwarded host headers. The exact www alias of an enabled, configured non-www public origin may redirect only registered public GET/HEAD pages, robots and sitemap to that validated HTTPS origin. Preserve query, prelaunch, fragment and admin behavior; never use incoming Host as a redirect target. Keep PWA manifest identity/scope stable and refresh CMS-controlled manifest network-first.


## Verplicht voor huidige en toekomstige openbare pagina's

Alle openbare luisterpagina's worden automatisch opgenomen in de centrale SEO-router, canonicals, sitemap en crawlbare interne navigatie, inclusief iedere nieuwe zichtbare CMS-zender. Handmatig geschreven SEO-tekst is een verbetering, geen voorwaarde om een werkende unieke luisterpagina in de sitemap op te nemen. Genereer titel, beschrijving en zichtbare tekst uit werkelijke pagina- of catalogusgegevens; verzin geen genres, bereik, programma's of populariteitsclaims. De primaire waarde is het luisteren naar de specifieke zender.

Nieuwe openbare categoriepagina's worden geregistreerd in SEO_PAGES (of de opvolgende centrale registry), met een eigen titel, beschrijving, heading, inhoud en relevante zenderselectie; de publieke route, CMS, sitemap en links gebruiken diezelfde registry. Voeg geen los publiek HTML-bestand toe dat deze SEO-laag omzeilt. Niet-openbare, verwijderde, verborgen of globaal uitgeschakelde pagina's mogen niet in de publieke sitemap. Het prelaunch noindex-beleid en de CMS-beveiliging blijven altijd leidend.

CI moet alle sitemap-URL's dynamisch crawlen op HTTP-status, canonical, unieke titel/beschrijving, structured data en interne bereikbaarheid; verifieer bovendien de automatische opname van een nieuw aangemaakte zender zonder SEO-invoer. Nieuwe routes buiten deze architectuur vereisen expliciete tests en integratie in dezelfde SEO-laag.


Zenderkaarten gebruiken echte `/radio/{id}`-links. Gewone selectie en terug/vooruit werken binnen dezelfde speler; gewijzigde URL, canonical, server-SEO en getoonde zender moeten overeenkomen. Dezelfde PHP-renderer levert de volledige HTML en de noindex JSON-fragmenten voor de History API. Gebruik geen tweede SEO-dataset. Houd fragmentverzoeken onafhankelijk van audio, voorkom race conditions en cache ze nooit als offline HTML. Bij netwerkfouten moet de nieuwe route een passende tijdelijke titel en beschrijving tonen, nooit metadata van de vorige zender. Test server/client-pariteit en browsergeschiedenis in CI.


## SEO-regressiebewaking na groeifase

Bij iedere wijziging aan stations, bronvermeldingen, CMS, hitlijsten, seizoensplanning, publicatie of routes:

- Controleer vóór de wijziging alle geraakte tests en fixtures, inclusief expliciete aantallen en metadata. Werk verouderde verwachtingen inhoudelijk correct bij in dezelfde PR; behoud bestaande assertions en dekking. Voeg tests toe voor het nieuwe gedrag en eventuele negatieve gevallen.
- De dynamische raw-HTML-crawl in `tests/radio-seo.py` blijft de volledige sitemap controleren. `tests/radio-admin-api.py` vergelijkt daarnaast de daadwerkelijk gepubliceerde sitemap en representatieve HTTP-metadata met de CMS-audit, inclusief publiceren, terugzetten en opnieuw publiceren. Geen handmatig bijgehouden URL-tellijst als vervanging voor de registry.
- Behoud de scheiding tussen zoekintenties, de zichtbare bronvermelding en JSON-LD, en de canonieke host/noindex-regels. Een verborgen of verwijderde zender en een daardoor niet-beschikbare hitlijst mogen geen publieke sitemap-URL behouden.
- `tests/radio-catalog.php` bewaakt de afgeleide wijzigingsstate en de XML-uitvoer: geen datum bij onbekende inhoud, ontbrekende/corrupte/verouderde state, andere build of uitgeschakelde tracking; geen massale IndexNow-inzending bij de nulmeting. Test seizoens- en hitlijstovergangen met een vaste tijd. Geen uitgaande IndexNow-verzoeken in CI.
- Volg de volledige bestaande CI en bevestig het productie-buildfingerprint na merge. Behandel een incidentele browserfout als onopgelost totdat de oorzaak is aangetoond; geen test uitschakelen of automatische retry toevoegen om de gate groen te maken.
- Controleer afzonderlijk de publieke bereikbaarheid via Cloudflare, werkelijke botverificatie, IndexNow-activering en definitieve GSC-data. Een groene CI is geen bewijs van externe indexering, backlinks of AI-vermeldingen.
