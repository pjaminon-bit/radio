# Carnaval 2027 – brononderzoek en acceptatie

Onderzoek 26 december 2026. Implementatie in PR #153; niet automatisch mergen of publiceren. Review en actuele volledige CI zijn vereist. Geen TinyFish. Basis PR #152, merge af1f7a214c2e6a0db89d0bac15e1c47e022174a1; release [51999720308](https://github.com/pjaminon-bit/radio/actions/runs/51999720308) succesvol incl. live buildcontrole.

## Zenderonderzoek en catalogusbesluit

| Zender | Bron / bevinding | Streamkandidaat / status |
|---|---|---|
| Carnaval Radio | https://www.carnaval-radio.nl/ (jaarrond Limburgse en Duitse carnavalsmuziek) | https://secure1.reliastream.com/Carnaval-Radio/; (door opdrachtgever opgegeven, bronidentiteit en playback nog controleren) |
| L11 Alaaf | https://www.l1.nl/radio/l11-alaaf-radio/live (officiële site niet toegankelijk via onderzoekstool); https://radiostations.nl/l11-alaaf/ | Exacte HTTPS audiostream nog vaststellen; geen L1-hoofdstream overnemen |
| Radio Vastelaovend | https://radiovastelaovend.nl/ (niet toegankelijk via onderzoekstool); https://encore.nl/case/radio-vastelaovend; https://radiostations.nl/radio-vastelaovend/ | Directe HTTPS mount nog bevestigen |
| Carnavalsradio Moesland | https://deoptocht.nl/carnavalsradio/ (24/7, live-uitzendingen en verzoekjes) | Exacte HTTPS stream uit officiële speler vaststellen |
| CV ZAK Radio | https://cvzak.nl/carnaval-radio/mobiel/luister-opties/ | https://stream.cvzak.nl/default officieel gepubliceerd, tweemaal playback bevestigd; opgenomen als seizoenszender |
| Dweilradio | https://www.omroepbrabant.nl/radio/programma/9900772/dweilradio | Programma van Omroep Brabant; geen bewezen afzonderlijke stream, niet toevoegen als aparte zender |
| LRL Alaaf | https://lrl.radio/alaaf/; https://www.webradiostreams.nl/streaming1.html | https://strw2.openstream.co/1506 uit gids, identiteit en playback nog controleren |
| Victoria Carnaval Continu | https://www.radiovictoria.be/ (afzonderlijke carnavalsstream aangekondigd) | Exacte HTTPS stream nog vaststellen |
| Oilsjt Mjoezik | https://www.oilsjtmjoezik.be/luister; https://www.freqtrail.com/stations/BE?https=1&page=4 | https://stream.oilsjtmjoezik.be/ afgeleid uit gids (exacte mount nog bevestigen); geen jaarrondclaim |
| AjoinMusic | https://ajoinmusic.be/ (officiële URL's en playlist) | https://play.ajoinmusic.be/ajoinmusic.mp3 en https://play.ajoinmusic.be/ajoinmusic.aac, één station-ID; tweemaal playback bevestigd, MP3 opgenomen als seizoenszender |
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

## Implementatiecontract

- Onafhankelijk seizoen: globale beschikbaarheid, handmatige override, inclusieve datums in Europe/Amsterdam. Eerste periode 2027-01-07 t/m 2027-02-10; geen jaarlijkse herhaling. Scheid tabzichtbaarheid van jaarrond beschikbaarheid; geen uitgeschakelde audio-URL in publiek catalogus/JS, geen play-knop voor niet-beschikbare streams.
- Gebruik bestaande catalogusvalidator, opslag, historie, CMS-editor en SEO registry. Legacy zonder carnavalsvelden blijft geldig en heeft geen automatische publicatie van stations. Houd Kerst exact compatibel. Eén stabiele ID per identiteit; varianten zijn geen extra zender.
- /carnavalsradio altijd HTTP 200/indexeerbaar binnen bestaand indexability-beleid, ook buiten seizoen; relevante uitleg en eerlijke zenderstatus. Station-URL's en sitemap via bestaande SEO-renderer; geen soft-404 of misleidende structured data. Jaarlijkse datum alleen in inhoud, niet URL. Jaarrond-zenders behouden luisterbaarheid volgens publicatieinstellingen.
- Hergebruik tab-, order-, favorieten-, settings- en playercomponenten, zonder mediareset bij navigatie. Lokale statische SVG met rood/geel/groen, kleine confetti, serpentines en narrenkappen, alleen actief op Carnaval, beide thema's. Geen nieuwe afhankelijkheden of layoutwijzigingen buiten de opdracht. Verifieer PWA, Cast, AirPlay en Media Session.
- Acceptatie: actuele volledige CI, statische gegenereerde bronpariteit, CMS-validatie/publish/restore, datumgrenzen incl. zomertijd, onafhankelijke toggles, simultane seizoenen, voorkeuren, search, mobile/browsermatrix, SEO/canonical/sitemap/schema, offline, beveiliging en performance. Fysieke Cast/AirPlay en NL/BE-playback expliciet rapporteren indien niet uitgevoerd.
- Skills: AGENTS.md en projectstatus geraadpleegd; radio-design, functional contract, quality gate, radio-seo, frontend-design, baseline-ui, better-ui, fixing-accessibility, frontend-ui-engineering, interaction-design, interface-design en ECC coding/TDD/security/API/search-first/verification opgehaald. Pinned design-taste-frontend SKILL.md niet opvraagbaar (GitHub 404); lokale checkout/submodule-initialisatie niet beschikbaar. De ontbrekende pinned skill kon niet worden beoordeeld; project-specifieke regels en overige geraadpleegde skills zijn leidend.

## Uitgevoerde streamdiagnostiek

[Run 52000349548](https://github.com/pjaminon-bit/radio/actions/runs/52000349548), job [160778871433](https://github.com/pjaminon-bit/radio/actions/runs/52000349548/job/160778871433), 26 december 2026 20:57–20:58 CET. CV ZAK, AjoinMusic MP3 en AAC, Oilsjt Mjoezik en Enkaavee: twee maal audiovoortgang, HTTP 200, HTTPS-only, nul redirects. CV ZAK en AjoinMusic hebben de exacte adressen officieel gepubliceerd. Oilsjt en Enkaavee blijven kandidaten totdat identiteit van de exacte URL bevestigd is. Carnaval Radio: tweemaal mediafout code 4. LRL Alaaf: tweemaal timeout. Geen uitspraak over beschikbaarheid op alle geografische locaties of in februari. CV ZAK en AjoinMusic zijn vervolgens in de PR-catalogus opgenomen; productie is niet gewijzigd.

## Geïmplementeerd in PR #153

- CMS > Spelerinstellingen > Carnaval: globale schakelaar, auto/on/off, éénmalige datumperiode 7 januari t/m 10 februari 2027, Europe/Amsterdam. Datumvalidatie, actuele conceptstatus, afzonderlijke groep, stationeditor, seizoensvlag, cross-country volgorde en bestaande publicatie-/herstelhistorie. Geen wijziging aan bestaande kerstinstellingen.
- Verse installaties: 150 bestaande zenders plus CV ZAK en AjoinMusic (152 opgeslagen). Bestaande installaties: idempotente additieve catalogusmigratie met behoud van eigen velden, volgorde en instellingen, controle op dubbele identiteit/URL en herstelbare historie. Beide opgenomen zenders zijn conservatief als seizoensgebonden gemarkeerd; geen bewijs van jaarrond uitzending. Een bewezen jaarrond-zender kan afzonderlijk worden ingesteld en blijft met master aan buiten de periode beschikbaar. Geen onbewezen logo, metadata of programma overgenomen; tekstmarkeringen dienen als fallback.
- De publieke catalogus, CMS-audit, SEO en sitemap delen dezelfde effectieve serverstatus. Master uit: geen Carnaval-streams publiek; handmatig uit of buiten periode: alleen gepubliceerde jaarrond-zenders. De planner herhaalt niet jaarlijks; de wijziging geldt op nieuwe/online geladen spelerpagina's, niet door actieve audio geforceerd te stoppen. Offline shell kan de laatst geladen toestand bevatten; live stream vereist netwerk.
- Eigen tab Carnaval naast Kerst, NL en BE. Onafhankelijke voorkeur, favorieten (station en groep), order, zoeken (incl. vastelaovend/alaaf), toetsenbord, directe station- en categorielinks. Zenders niet dubbel in de tabbladen. Achtergrond lokaal/static met rood-geel-groen, confetti, serpentines en narrenkappen, alleen geselecteerd Carnaval; licht/donker/systeem en forced colors. Bij smalle schermen met Carnaval zichtbare labels zonder tabiconen. Bestaande audio-engine, miniplayer, Cast, AirPlay en Media Session hergebruikt. Gegenereerde HTML en PWA-cache bijgewerkt.
- /carnavalsradio blijft een inhoudelijke HTTP 200-pagina met canonical, ItemList, interne links, sitemap en eigen social preview, ook zonder actieve zenders; stationroutes hebben afzonderlijke title/description, BroadcastService, canonical, breadcrumbs, links en sitemap zolang beschikbaar. Uitgeschakelde seizoenstationroutes geven 404/noindex, geen soft-404 of play-knop. Jaarrond-zenderroutes blijven beschikbaar volgens publicatiestatus. Geen claim van Google-indexering of ranking.
- Regressies voor migratie/idempotentie/herstel, daggrenzen en zomertijd, ongeldige planning/default/dubbelen, onafhankelijke seizoenen, CMS API, SEO, actieve overlap-browserfixture en ononderbroken audio. Bestaande CI-gates behouden. Fysieke Cast/AirPlay en geografische NL/BE-playback zijn niet uitgevoerd. Browser-mediafixtures zijn geen echte audiotest.

## CI-correctie

[Run 52001288773](https://github.com/pjaminon-bit/radio/actions/runs/52001288773): Docker, JS-unit en PHP-regressies inclusief planning en evergreen SEO geslaagd; raw HTML SEO-crawl faalde op de eis dat elke categorie minimaal één station bevat. De crawl controleert nu de expliciete uitzondering voor /carnavalsradio en eist bij nul stations een eerlijke lege melding, geen stationlinks, schema/HTML-pariteit en identieke SEO-fragmentweergave. Voor alle overige categorieën blijft minstens één zender vereist. Geen test uitgeschakeld. Nieuwe volledige CI moet nog slagen.

- [Run 52003556794](https://github.com/pjaminon-bit/radio/actions/runs/52003556794): raw HTML SEO-crawl geslaagd, CMS API-fixture faalde op oude categorie-aantallen. Nu 19 categorieën en 174 pagina's, met expliciete Carnaval-audit, canonical, sitemap en indexeerbaarheid; de CMS-browserfixture toont ook de nieuwe lege categorie. Geen bestaande controle uitgeschakeld. Volledige CI vereist.

- [Run 52016705123](https://github.com/pjaminon-bit/radio/actions/runs/52016705123): herhaalde live kandidaattest opnieuw geslaagd voor CV ZAK, AjoinMusic MP3/AAC, Oilsjt en Enkaavee (ieder 2/2 HTTP 200, HTTPS, nul redirects). Voor de laatste twee is officiële exacte URL-identiteit nog niet bevestigd; niet opgenomen. Overige kandidaten ontbreken wegens onzekere/ongeldige streams, niet wegens een codebeperking.
- [Run 52016705135](https://github.com/pjaminon-bit/radio/actions/runs/52016705135): gegenereerde bron, unit, Docker, PHP en geauthenticeerde CMS-API geslaagd op head fb17005; browser/security waren nog niet afgerond bij deze documentatie-update. De actuele PR-checks zijn leidend.

## 27 december 2026 – lokale zenderlogo's
- AjoinMusic: origineel PNG van de [officiële site](https://ajoinmusic.be/wp-content/uploads/2024/12/Ajoin_music-logo-800.png) (800×529, 169191 bytes).
- CV ZAK: PNG van [TuneIn](https://cdn-radiotime-logos.tunein.com/s167688d.png) (300×300, 29128 bytes). De [officiële luisteropties](https://cvzak.nl/carnaval-radio/mobiel/luister-opties/) verwijzen expliciet naar de TuneIn-zendervermelding. Geen rechtstreeks uitgeversbestand vastgesteld; bron is de door de zender gelinkte distributiepartner. Geen eigen ontwerp of rechtenclaim.
- [Eenmalige retrieval 52081508793](https://github.com/pjaminon-bit/radio/actions/runs/52081508793): HTTPS-download, begrensde PNG-afmetingen, CRC en SHA-256 gecontroleerd. De twee originele bytesets staan onder assets/radio/logos; bronmanifest carnival-sources.json. Tijdelijke workflow verwijderd; geen nieuwe externe fetch bij build, runtime of listener. Bestaande lokale social-previewbuilder levert ook twee individuele PNG's.
- Seed en eenmalige, identity-bound revisioned migratie: alleen lege logo's bij exact bekende ID/naam/land/stream worden ingevuld. Eigen logo's, voorkeuren, historie, planning, verborgen status, stream en metadata intact. Bestaande layouts onveranderd. Tests op bestandshash, CMS-audit, publicatie/herstel, HTTP-bestand, social en browserdecode. Actuele CI vereist; productie nog niet geverifieerd.

## Uitbreiding regionale zenders en SEO (PR #155, 27 december 2026)

- Vijf extra zenders: L11 Alaaf en Radio Vastelaovend (Nederlands Limburg), Oilsjt Mjoezik, ENKAAVEE en Radio Kamiel (België). Alle vijf tweemaal daadwerkelijk afgespeeld via HTTPS in Chromium; zie [broncontrole](https://github.com/pjaminon-bit/radio/actions/runs/52088457063). Logo's zijn lokaal genormaliseerd met herkomst, afmetingen en SHA-256 in carnival-sources.json. Geen externe logo-download bij runtime of deployment.
- L11 Alaaf en Radio Vastelaovend zijn ook buiten de carnavalsperiode gepubliceerd (doorlopend aanbod volgens zendergidsen, daadwerkelijke bereikbaarheid getest op 27 december); de Belgische nieuwe zenders blijven conservatief seizoensgebonden. De bestaande twee behouden hun instellingen. Geen Moesland, Carnaval Radio of Radio Peejenland: HTTPS-playback faalde of liep vast. Geen onbewezen streams.
- Regiopagina's: /carnavalsradio-limburg, /carnavalsradio-brabant, /carnavalsradio-belgie. Iedere pagina blijft indexeerbaar, bevat eigen tekst, title/description, canonical, breadcrumbs, ItemList, interne links en sitemap. België heeft voorrang boven provincienaam; Nederlands Limburg en Noord-Brabant afzonderlijk. Overige carnavalsstations blijven onder Alle. Regiofilter wisselt binnen dezelfde speler; globale zoekfunctie blijft alle regio's doorzoeken.
- Zoekonderzoek OpenSEO, project 59aa06e8-1353-4fd2-b1fa-16e5813f0d7c, Nederlands, 27 december 2026: NL vastelaovend radio/radio vastelaovend 590 per maand (varianten niet optellen, KD 1/7), L11 Alaaf radio 210 (KD 0), Limburgse carnavalsmuziek 30 (KD 9), carnavalsradio Brabant 10; BE Oilsjt Mjoezik 2.400 (KD 6), ENKAAVEE 1.000 (KD 9), Radio Kamiel 390 (KD 0), carnavalsmuziek 260 (KD 11), carnaval radio 210 (KD 28). Dit zijn providerinschattingen, geen gemeten RadioDirect-verkeer of gegarandeerde posities. Prioriteit op specifieke zenderzoekopdrachten en regionale intentie. Indexatie en Search Console pas na productie controleren.
- Bronpagina's: radioko.com/nl/l11-alaaf/, l1.nl/radio/l11-alaaf-radio/live, radiostations.nl/radio-vastelaovend/, radiovastelaovend.nl, oilsjtmjoezik.be/luister, freqtrail.com/stations/BE, enkaavee.be, tingfm.com/radio/98250, radiokamiel.be, webradiostreams.nl/streaming1.html. Exacte stream-URL's in catalogus; identificatie op bron en waar beschikbaar ICY-naam. De originele twee zenders blijven ongewijzigd.
- Migratie v2 voegt alleen de vijf nieuwe IDs toe, behoudt bestaande instellingen en wijzigingen, slaat conflicten over en respecteert restore. Browser-, SEO-, admin-, migratie- en logo-tests uitgebreid. Volledige CI vereist voordat deze PR gemerged wordt.
