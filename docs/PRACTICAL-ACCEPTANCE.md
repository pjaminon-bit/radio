# RadioDirect — praktische acceptatie (7G)

Doel: vaststellen wat daadwerkelijk werkt op de gepubliceerde versie, zonder productiegegevens, beveiliging of layout te wijzigen. Een synthetische test is geen bewijs van werkelijke audio, hardware of zoekmachine-indexering.

## Baseline en bevindingen — 22 december 2026

| Controle | Bewijs | Status |
| --- | --- | --- |
| #132 release | 34 unit, 411 browsergevallen, PHP/SEO/social/security; main 51060490281 | Geslaagd |
| Live build | build-42b40dbd13fe / 20261222-124404 | Bevestigd |
| Openbare catalogus / sitemap | 152 zenderlinks, 175 sitemap-URLs; vier nieuwe stationroutes steekproef canonical/OG | Bevestigd |
| Quality-run 51018644371 | HTTP 403 vóór cataloguslezing; 0 stations. Oudere hoofdcommit | Geblokkeerd |
| Gewone publieke browsersessie | Homepage/UI zichtbaar, Cloudflare Verify you are human bij NPO Radio 2 | Gedeeltelijk / geblokkeerd |
| Nieuwe native PWA-fixture | CI 51069178543 en 51074564174: Firefox/WebKit geslaagd, Chromium niet geactiveerd. Trace toont onafgeronde 404-bodies en acht hangende assetverzoeken; fixture levert nu lege 404 met gesloten verbindingen. Lokale HTTP-contracttest groen. | Nieuwe CI vereist |
| Werkelijke audio en metadata | Geen audio gestart tijdens deze fase | Niet geverifieerd |
| Fysieke PWA, Cast, AirPlay, Safari/iOS, Android, lang luisteren | Geen apparaatproef uitgevoerd | Niet geverifieerd |

De browsermatrix gebruikt Playwright Chromium, Firefox en WebKit; de hoofdtests vervangen media-events en blokkeren serviceworkers. De nieuwe afzonderlijke native worker-fixture laat de browser werkelijk een SW registreren en simuleert een release en een netwerkfout op een tijdelijke loopback-origin. Dit is geen PWA-installatie op iOS/Android en geen echte audiodecodering.

## 1. Toegang eerst

Controleer Cloudflare → radiodirect.nl → Security → Events rond 22 december 10:10:09 Nederlandse tijd (09:10:09 UTC, GitHub quality-run). Zoek daarnaast op de tijd van de reguliere browserchallenge (zie run 3a3c4d3b-f93a-4b6d-a23c-bfc3528ab40f). Leg de actie, product/regelaanduiding en route vast, eventueel Ray ID; deel geen persoonsgegevens of geheimen. Als er geen passend edge-event is, beoordeel originlogs. Geen blanket whitelist van GitHub, geen uitzetten van bescherming en geen browservermomming. Beslis over een specifiek geautoriseerd meetpad pas na diagnose. De publiek toegankelijke HTML-extractie en een blokkade van een andere client kunnen naast elkaar bestaan; dit is geen algemene uitval.

## 2. Alle zenders

Gebruik na toegangsherstel de bestaande workflow **RadioDirect zenderkwaliteit** via Actions (main, Run workflow). Bewaar runlink, build, rapporttijd en catalogusaantal. Alleen een geldige complete ronde kan 152 zenders beoordelen. Controleer per ID stream (werkelijke voortgang van het media-element), track, programma, logo en artwork. De normale runner bemonstert 12 artworkvelden per ronde; herhaal op geschikte verschillende tijdvensters en controleer resterende ID's handmatig. Geen_data, niet_configured of niet_sampled is geen defect. Een mislukte start van de runner is geen zenderstoring. Herhaal waargenomen afwijkingen met echte luisterclient en juiste regio; pas catalogus of provider aan als de oorzaak voldoende bewezen is. Geen streamvervanging uitsluitend vanwege een geblokkeerde meting.

## 3. Apparaat- en duurtest

Per rij noteer: build, apparaat, OS/browser-versie, netwerk, start/eindtijd, station-ID, stappen, daadwerkelijk geluid, media-/UI-status, resultaat, reproduceerbaarheid. Test met een gangbare NL- en BE-zender en minstens één nieuwe zender (Pinguin Indie, JOE Gold of Concertzender); dit zijn gekozen steekproeven, geen uitspraak over andere stations.

| Omgeving | Praktijkproef | Acceptatie |
| --- | --- | --- |
| Desktop Chrome, Firefox en Safari | Kies zender, play/pause, volume, volgende/vorige, zoek en favoriet, terug/vooruit, genre navigatie tijdens playback | Werkelijke audio; juiste zender/URL; geen onbedoelde onderbreking, juiste player/miniplayer |
| Desktop of mobiel, netwerkonderbreking | Tijdens afspelen verbinding kort weg en terug; noteer fout/bufferstatus, herstel en eventueel benodigde actie. Herhaal met handmatige pauze tijdens onderbreking | Geen fictieve playing-status; herstel volgens bestaande contract; geen onverwachte autoplay na bewuste pauze |
| Lang luisteren | 60 minuten per geselecteerde omgeving, scherm aan/uit indien van toepassing, wissel netwerk alleen op eigen apparaat | Geen onverklaarde stop of metadata die bij vorige zender blijft; noteer echte onderbrekingen, niet alleen visuele status |
| iOS Safari en geïnstalleerde webapp | Toevoegen aan beginscherm, starten, station kiezen, vergrendelscherm, hervatten, offline openen, daarna online herladen | Laatste shell beschikbaar, actuele build na online terugkeer; geen verzonnen offline audio |
| Android Chrome en geïnstalleerde PWA | Installeren, achtergrond/lockscreen, offline shell, netwerkherstel, nieuwe build zonder identiteitverlies | Zelfde app-identiteit, actuele online shell en werkelijke playback wanneer netwerk beschikbaar is |
| Fysieke Chromecast | Selecteer eigen ontvanger, start/stop, wissel station, volume, verbreek sessie | Werkelijke audio op juiste ontvanger, correcte controls en voorspelbaar terug naar lokaal |
| Fysieke AirPlay (Safari/iPhone) | Kies eigen AirPlay-ontvanger, luister, wissel zender, verbreek verbinding | Werkelijke audio op ontvanger, geen onbedoelde dubbele playback, normale lokale hervatting |

Gebruik eigen of geautoriseerde testhardware; geen cast naar onbekende apparaten. Bij onverwacht gedrag noteer exacte stappen en logs zonder geheimen. Controleer recente track/programma-informatie alleen waar de provider gegevens aanbiedt. Vergelijk met de omroep op hetzelfde tijdstip; albumcover mag ontbreken als geen betrouwbare afbeelding beschikbaar is. Controleer alle 34 nieuwe social previews op lokale PNG 1200x630 en daadwerkelijk publieke share-preview; CI heeft image- en SEO-regressies, WhatsApp-cache is daarvan onafhankelijk.

## 4. Afronding

Markeer iedere controle afzonderlijk als geslaagd, afwijking, geblokkeerd of niet geverifieerd. Geen algemene groene 7G-status tot volledige meting en fysieke acceptatie. Leg bevindingen in PROJECT-STATUS vast. Een nieuwe PR is alleen nodig voor aantoonbare correcties of ontbrekende regressiedekking. De publieke layout blijft bevroren.
