# Carnaval 2027 – brononderzoek en acceptatie

Onderzoek 26 december 2026. **Concept, niet publiceren of mergen totdat alle acceptatiepunten zijn afgetekend.** Geen TinyFish. Basis PR #152, merge af1f7a214c2e6a0db89d0bac15e1c47e022174a1; release [51999720308](https://github.com/pjaminon-bit/radio/actions/runs/51999720308) succesvol incl. live buildcontrole.

## Zenderkandidaten (nog geen cataloguspublicatie)

| Zender | Bron / bevinding | Streamkandidaat / status |
|---|---|---|
| Carnaval Radio | https://www.carnaval-radio.nl/ (jaarrond Limburgse en Duitse carnavalsmuziek) | https://secure1.reliastream.com/Carnaval-Radio/; (door opdrachtgever opgegeven, bronidentiteit en playback nog controleren) |
| L11 Alaaf | https://www.l1.nl/radio/l11-alaaf-radio/live (officiële site niet toegankelijk via onderzoekstool); https://radiostations.nl/l11-alaaf/ | Exacte HTTPS audiostream nog vaststellen; geen L1-hoofdstream overnemen |
| Radio Vastelaovend | https://radiovastelaovend.nl/ (niet toegankelijk via onderzoekstool); https://encore.nl/case/radio-vastelaovend; https://radiostations.nl/radio-vastelaovend/ | Directe HTTPS mount nog bevestigen |
| Carnavalsradio Moesland | https://deoptocht.nl/carnavalsradio/ (24/7, live-uitzendingen en verzoekjes) | Exacte HTTPS stream uit officiële speler vaststellen |
| CV ZAK Radio | https://cvzak.nl/carnaval-radio/mobiel/luister-opties/ | https://stream.cvzak.nl/default officieel gepubliceerd, playback nog controleren |
| Dweilradio | https://www.omroepbrabant.nl/radio/programma/9900772/dweilradio | Programma van Omroep Brabant; geen bewezen afzonderlijke stream, niet toevoegen als aparte zender |
| LRL Alaaf | https://lrl.radio/alaaf/; https://www.webradiostreams.nl/streaming1.html | https://strw2.openstream.co/1506 uit gids, identiteit en playback nog controleren |
| Victoria Carnaval Continu | https://www.radiovictoria.be/ (afzonderlijke carnavalsstream aangekondigd) | Exacte HTTPS stream nog vaststellen |
| Oilsjt Mjoezik | https://www.oilsjtmjoezik.be/luister; https://www.freqtrail.com/stations/BE?https=1&page=4 | https://stream.oilsjtmjoezik.be/ afgeleid uit gids (exacte mount nog bevestigen); geen jaarrondclaim |
| AjoinMusic | https://ajoinmusic.be/ (officiële URL's en playlist) | https://play.ajoinmusic.be/ajoinmusic.mp3 en https://play.ajoinmusic.be/ajoinmusic.aac, één station-ID |
| Enkaavee | https://www.webradiostreams.nl/streaming1.html; https://tingfm.com/radio/98250 | https://enkaavee.streampartner.nl/stream, derdepartijvermelding; bevestig officiële bron |
| Gaaas Radio | https://gaaas.nl/over-ons/ | Exacte HTTPS stream nog vaststellen |
| Schuimkoppen Online | https://radioschuimkoppen.nl/muziek/ (wisselende seizoensprogrammering) | Geen duplicaat van dezelfde stream als verschillende themastations; eerst bron en seizoen vaststellen |

De bestaande read-only Playwright-kandidaatdiagnostiek test vaste kandidaten tweemaal op echte audiovoortgang (minimaal 0,5 s), rapporteert HTTP-status, beperkte foutcategorie, redirect-aantal en geobserveerde HTTPS-keten. Geen opnames, nieuwe proxy, automatische publicatie of geografische omzeiling. Een geslaagde test is geen bewijs van identiteit, jaarrond beschikbaarheid of werking op NL/BE-netwerken. Logo's, metadata en programma's pas na bronbevestiging toevoegen. Geen onbewezen stations in actieve catalogus.

## OpenSEO-onderzoek

Project 59aa06e8-1353-4fd2-b1fa-16e5813f0d7c, Nederland (2528), Nederlands, opgehaald 26 december 2026. Geschatte maandvolumes uit provider; geen eigen metingen en geen rankinggarantie.

| Zoekterm | Volume | Moeilijkheid | Intentie | Jan 2026 | Feb 2026 |
|---|---:|---:|---|---:|---:|
| carnaval radio | 880 | 0 | informational | 3600 | 5400 |
| carnavalsradio | 880 | 32 | informational | 3600 | 5400 |
| vastelaovend radio | 590 | 1 | informational | 2900 | 3600 |
| carnavalsmuziek | 390 | 6 | informational | 880 | 2900 |
| Limburgse carnavalsmuziek | 30 | 9 | informational | 50 | 170 |
| carnavalsmuziek luisteren | 10 | 0 | informational | 40 | 110 |

De eerste twee varianten delen volume, niet optellen. Geen metric teruggegeven voor carnavalsradio luisteren, carnaval radio 2027, Brabantse carnavalsmuziek, Belgische carnavalsradio, LVK muziek, Alaaf radio; niet als nul interpreteren. Zoekintentie praktisch: luisterkeuze, regionale muziek, seizoensinformatie. Centrale evergreen URL /carnavalsradio, geen jaarspecifieke doorway-pagina's. Stabiele station-ID's en unieke feitelijke profielen. Bron: https://app.openseo.so/p/59aa06e8-1353-4fd2-b1fa-16e5813f0d7c/keywords.

## Implementatiecontract (nog niet gerealiseerd)

- Onafhankelijk seizoen: globale beschikbaarheid, handmatige override, inclusieve datums in Europe/Amsterdam. Eerste periode 2027-01-07 t/m 2027-02-10; geen jaarlijkse herhaling. Scheid tabzichtbaarheid van jaarrond beschikbaarheid; geen uitgeschakelde audio-URL in publiek catalogus/JS, geen play-knop voor niet-beschikbare streams.
- Gebruik bestaande catalogusvalidator, opslag, historie, CMS-editor en SEO registry. Legacy zonder carnavalsvelden blijft geldig en heeft geen automatische publicatie van stations. Houd Kerst exact compatibel. Eén stabiele ID per identiteit; varianten zijn geen extra zender.
- /carnavalsradio altijd HTTP 200/indexeerbaar binnen bestaand indexability-beleid, ook buiten seizoen; relevante uitleg en eerlijke zenderstatus. Station-URL's en sitemap via bestaande SEO-renderer; geen soft-404 of misleidende structured data. Jaarlijkse datum alleen in inhoud, niet URL. Jaarrond-zenders behouden luisterbaarheid volgens publicatieinstellingen.
- Hergebruik tab-, order-, favorieten-, settings- en playercomponenten, zonder mediareset bij navigatie. Lokale statische SVG met rood/geel/groen, kleine confetti, serpentines en narrenkappen, alleen actief op Carnaval, beide thema's. Geen nieuwe afhankelijkheden of layoutwijzigingen buiten de opdracht. Verifieer PWA, Cast, AirPlay en Media Session.
- Acceptatie: actuele volledige CI, statische gegenereerde bronpariteit, CMS-validatie/publish/restore, datumgrenzen incl. zomertijd, onafhankelijke toggles, simultane seizoenen, voorkeuren, search, mobile/browsermatrix, SEO/canonical/sitemap/schema, offline, beveiliging en performance. Fysieke Cast/AirPlay en NL/BE-playback expliciet rapporteren indien niet uitgevoerd.
- Skills: AGENTS.md en projectstatus geraadpleegd; radio-design, functional contract, quality gate, radio-seo, frontend-design, baseline-ui, better-ui, fixing-accessibility, frontend-ui-engineering, interaction-design, interface-design en ECC coding/TDD/security/API/search-first/verification opgehaald. Pinned design-taste-frontend SKILL.md niet opvraagbaar (GitHub 404); lokale checkout/submodule-initialisatie niet beschikbaar. Volledige skill-review en upstream SEO-referenties nog nodig voor implementatie.

## Uitgevoerde streamdiagnostiek

[Run 52000349548](https://github.com/pjaminon-bit/radio/actions/runs/52000349548), job [160778871433](https://github.com/pjaminon-bit/radio/actions/runs/52000349548/job/160778871433), 26 december 2026 20:57–20:58 CET. CV ZAK, AjoinMusic MP3 en AAC, Oilsjt Mjoezik en Enkaavee: twee maal audiovoortgang, HTTP 200, HTTPS-only, nul redirects. CV ZAK en AjoinMusic hebben de exacte adressen officieel gepubliceerd. Oilsjt en Enkaavee blijven kandidaten totdat identiteit van de exacte URL bevestigd is. Carnaval Radio: tweemaal mediafout code 4. LRL Alaaf: tweemaal timeout. Geen uitspraak over beschikbaarheid op alle geografische locaties of in februari. Geen zender gepubliceerd.

## Technische basis op conceptbranch

Onafhankelijke pure helpers in cms/season-schedule.php met de eerste periode, auto/on/off, globale master en stationbeschikbaarheid. Jaar-rond kanalen blijven bij master aan buiten het seizoensvenster beschikbaar; master uit blokkeert ook deze kanalen. Legacy zonder instellingen blijft uit. Regressies voor onafhankelijke seizoenen, overlap, datumgrenzen en zomertijd toegevoegd aan de bestaande PHP-catalogustest. Deze helpers zijn nog niet aangesloten op CMS, publieke catalogus, SEO of speler. Geen productiewijziging. Volledige CI van de actuele head blijft noodzakelijk.

De permanente SEO-registryroute /carnavalsradio is op de conceptbranch toegevoegd met de gevraagde titel en description, unieke tekst over de regio's, LVK en 2027 en een eerlijke lege status. De centrale sitemap/canonical/links gebruiken de bestaande renderer. Er is nog geen actieve stationintegratie. De regressies controleren de route ook buiten het seizoen en zonder zenders. Lokale geïsoleerde PHP-helpercheck: 13 assertions geslaagd, inclusief grenzen, override en zomertijd; volledige project-CI niet lokaal uitgevoerd.

## CI-correctie

[Run 52001288773](https://github.com/pjaminon-bit/radio/actions/runs/52001288773): Docker, JS-unit en PHP-regressies inclusief planning en evergreen SEO geslaagd; raw HTML SEO-crawl faalde op de eis dat elke categorie minimaal één station bevat. De crawl controleert nu de expliciete uitzondering voor /carnavalsradio en eist bij nul stations een eerlijke lege melding, geen stationlinks, schema/HTML-pariteit en identieke SEO-fragmentweergave. Voor alle overige categorieën blijft minstens één zender vereist. Geen test uitgeschakeld. Nieuwe volledige CI moet nog slagen.

- [Run 52003556794](https://github.com/pjaminon-bit/radio/actions/runs/52003556794): raw HTML SEO-crawl geslaagd, CMS API-fixture faalde op oude categorie-aantallen. Nu 19 categorieën en 174 pagina's, met expliciete Carnaval-audit, canonical, sitemap en indexeerbaarheid; de CMS-browserfixture toont ook de nieuwe lege categorie. Geen bestaande controle uitgeschakeld. Volledige CI vereist.
