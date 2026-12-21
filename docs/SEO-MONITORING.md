# RadioDirect SEO-monitoring

## Eerste publieke baseline — 21 december 2026

Productie build-57364782ed1c (versie 20261221-183039). Publieke read-only extractie, geen geauthenticeerde zoekmachinegegevens.

| Controle | Waarneming |
| --- | --- |
| Sitemap | 141 unieke links: 118 zenderpagina's, 18 luisteroverzichten inclusief root, 5 informatiepagina's |
| Robots | Allow: / en publieke sitemap |
| Canonical en OG-URL | 10/10 gelijk aan gevraagde publieke URL (root, NL, BE, regionaal, kerst, rock, 538, Studio Brussel, L1, KINK) |
| Meta robots | max-image-preview:large op deze 10 routes |
| www/538 | www-eindadres in extractie, non-www canonical; exacte status en redirectketen nog niet vastgesteld |
| Technische host/538 | Eindadres non-www; exacte status en querybehoud nog niet vastgesteld |
| Indexering, klikken, vertoningen, CTR, positie, field CWV | Niet gemeten, geen toegang tot betreffende rapporten |

## Wekelijkse controle (operator)

1. Beheer → SEO → SEO-overzicht → Publicatie controleren. Noteer revisie, indexeringsinstelling, aantal pagina's en aandachtspunten. Gebruik Concept controleren alleen om voorgenomen wijzigingen te toetsen; het is geen productiecontrole. De serveraudit controleert de catalogus/renderer en lokale logo's, niet de publieke edge of index.
2. Google Search Console: https://search.google.com/search-console — juiste domeinproperty, sitemapstatus, Page Indexing, Crawl Stats, handmatige acties, beveiligingsproblemen; inspecteer root, land/regio/genre, een populaire en een nieuwe zender. Vergelijk opgegeven en door Google geselecteerde canonical. Gebruik Live Test bij nieuwe crawlproblemen. Dien niet steeds dezelfde sitemap/URLs opnieuw in.
3. Bing Webmaster Tools: https://www.bing.com/webmasters/ — sitemapstatus, URL Inspection (index en live), Site Explorer en Search Performance. Vergelijk dezelfde URL-steekproef.
4. Vergelijk in beide dashboards afgelopen 28 dagen met de voorafgaande 28 dagen (zelfde zoektype/filters en beschikbare complete datums). Noteer klikken, vertoningen, CTR, gemiddelde positie waar beschikbaar, top queries en pagina's; onderscheid merknaam en niet-merkzoekopdrachten. Geen samenvoeging van Google/Bing cijfers zonder bronlabel. Bij te weinig data: niet beschikbaar, geen nul invullen.
5. Core Web Vitals: Google field report mobiel/desktop (LCP, INP, CLS). Bij onvoldoende CrUX-data expliciet noteren. Lighthouse/PageSpeed-labmetingen apart houden; geen veldclaim uit fixture-CI. Controleer ook robots, sitemap, exacte status/redirects en cache/robots-headers aan de edge zodra toegang beschikbaar is. De GitHub-browserprobe kreeg HTTP 403; controleer werkelijke zoekmachinecrawl via de officiële tools, niet door te doen alsof een GitHub-probe Googlebot is.
6. Leg datum, meetperiode, publicatierevisie/build, databron en eventuele bevindingen vast. Prioriteit: blokkade/indexeringsfout op gewenste routes, canonical/redirect mismatch, sitemap-onbereikbaarheid, dan inhoud/CTR. Onderzoek voor wijziging; één PR per concrete verbetering. Geen verborgen zoekwoorden, geen nieuwe tracking, geen massale indexverzoeken. Tijdelijke kerstseizoensdaling niet automatisch als regressie bestempelen.

| Datum | Bron | Periode | Indexdekking/sitemap | Klikken | Vertoningen | CTR | Positie | CWV | Bevinding/actie |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-21 | Publieke extractie | momentopname | sitemap 141; index onbekend | — | — | — | — | — | www-redirect nader controleren |

Bronnen voor operatorprocedure: https://developers.google.com/search/docs/monitor-debug/search-console-start , https://developers.google.com/search/docs/appearance/core-web-vitals , https://www.bing.com/webmasters/help/url-inspection-55a30305 en https://www.bing.com/webmasters/help/search-performance-c680da36 .

Deze procedure creëert geen automatische zoekmachinekoppeling of planning; die vereist expliciet geautoriseerde toegang. Bestaande CI crawlt de hele geïsoleerde sitemap; dit bewijst geen daadwerkelijke live indexering.
