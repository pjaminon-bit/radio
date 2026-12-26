# RadioDirect operationele monitoring (fase 7D)

## Signalen en bronnen
- Externe uptimebewaking blijft zelfstandig; bestaande ChatGPT-dagrapportage is niet vervangen. De GitHub-zendermeting is geen wereldwijde uptimecheck.
- Bestaande vier dagelijkse quality-rondes blijven op 02:23, 08:23, 14:23 en 20:23 UTC staan, plus iedere bevestigde succesvolle main-push-release en handmatige start. De release-trigger start pas na de workflow Test and deploy radio; PR-, fork- en mislukte releases worden niet gemeten via deze trigger. GitHub-planning kan uitblijven; geen meetronde betekent geen uitspraak over beschikbaarheid.
- Een meetrapport rapporteert herhaalde technische afwijkingen (twee pogingen in dezelfde ronde) per zender/veld: stream, track, programma, logo en artwork. Afwezige data of niet-geconfigureerde/niet-bemonsterde velden zijn geen bevestigde storing. Geen automatische streamwijzigingen.
- Nieuwe artifact radio-monitor bevat uitsluitend toegestane ID's/statussen; geen URL's, tracks, bezoekersgegevens of geheimen. Een HTTP 401/403/429 bij navigatie is een toegangssignaal, geen algemene website-uitval. Een ontbrekend/ongeldig/onvolledig rapport wordt als meetprobleem getoond. De oorspronkelijke failure/exitcodes en per-zenderrapporten blijven intact.
- GitHub Actions → RadioDirect zenderkwaliteit → Summary/artifacts: operationeel signaal en volledige meetdetails. Beheer → Zenderkwaliteit behoudt de bestaande link naar deze rondes.

## Optionele automatische incidentmeldingen
Standaard alleen rapporten. De repository is publiek. Schakel publieke GitHub-incidenten pas in als de beheerder die bestemming bewust kiest: Settings → Secrets and variables → Actions → Variables → New repository variable, naam RADIO_MONITOR_ISSUES, waarde 1. Geen token/secret aanmaken: uitsluitend een aparte main-only signal-job krijgt tijdelijk issues:write. Geen wijziging aan releasegate of Cloudflare. GitHub-notificaties hangen af van je abonnement/notificatie-instellingen; controleer dat je de issues volgt. Er wordt geen e-mail/WhatsApp/webhook aan een derde partij gestuurd.

- Hoogstens één automatisch open issue per soort (meetinfrastructuur en zenderafwijkingen). Alleen bij openen, inhoudelijke verandering of bevestigd herstel wordt een issue bijgewerkt of een reactie geplaatst. Identieke opeenvolgende signalen veroorzaken geen nieuwe incidentactie. Standaard GitHub Actions-failuremeldingen kunnen nog wel per run worden verzonden.
- Een geblokkeerde/onvolledige ronde opent of actualiseert alleen het meetinfrastructuurissue. Bestaande zenderincidenten blijven staan; geen nieuwe zenderincidenten uit onvolledige rondes. Een volledige ronde sluit het meetprobleem, niet automatisch alle zenderproblemen.
- Een zenderincident blijft open totdat eerder gemelde velden daadwerkelijk weer observed zijn in een volledige ronde. Niet-configuratie, ontbrekende data, verwijderde zenders of niet-bemonsterde artwork zijn geen herstel. Een verwijderde/gewijzigde zender kan een handmatige beoordeling en sluiting vereisen. Geen claims over alle landen/apparaten.
- Alleen exact herkenbare eigen bot-issues worden aangepast; bij dubbele of beschadigde state stopt de job in plaats van andere issues te overschrijven. Niet handmatig de machine-state in de issueomschrijving wijzigen. Zet de variabele uit voor deactivering; bestaande issues worden niet automatisch verwijderd.
- Na activatie: verifieer op een echte ronde de issuecreatie, herhaalde status zonder nieuwe reactie en een werkelijk herstelde meting. Testgevallen in CI gebruiken uitsluitend fixtures; geen kunstmatige productie-incidenten. 7A is nog geblokkeerd door runner-HTTP 403; eerst Cloudflare Security Events beoordelen, geen bypass.

## Runner-toegang via Cloudflare (optioneel, standaard uit)

De meetrondes #9–#13 (24–25 december 2026) kregen HTTP 403 bij de eerste navigatie, vóór de eerste zender. De oorzaak aan edge/origin moet worden bevestigd. Een Ray ID toont dat Cloudflare het antwoord verwerkt, niet dat Cloudflare de blokkade veroorzaakte. Nieuwe rondes bewaren een afzonderlijk `radio-quality-failure` artifact met beperkte diagnose (status, fase, eventueel gevalideerde CF-Ray en challenge-indicator). Een ontbrekend zenderrapport geeft geen tweede uploadfout; de werkelijke meetfout blijft rood.

1. Na groene CI: merge de PR. Start een ronde op main. Zoek tijdstip en eventuele CF-Ray uit de Summary/het failure-artifact in Cloudflare Security Events voor radiodirect.nl. Controleer bij geen passend event ook originlogs. Geen uitzondering totdat de blokkerende regel is geïdentificeerd.
2. Als een specifieke custom rule, Super Bot Fight Mode of managed rule legitieme monitoring tegenhoudt, genereer lokaal met `openssl rand -hex 32` een unieke geheime waarde. Sla die op in GitHub → Settings → Secrets and variables → Actions → New repository secret, naam `RADIO_QUALITY_EDGE_TOKEN`. Geen waarde in Git, variabelen, screenshots, chats of logs. Gebruik uitsluitend dezelfde waarde in de afgebakende Cloudflare-regel. De runner gebruikt een Secure, HttpOnly, SameSite=Strict, host-only cookie op https://radiodirect.nl/. Geen globale headers, CMS- of Cloudflare-API-rechten. Zonder secret blijft de anonieme openbare controle intact.
3. Definieer onderstaande match in de Cloudflare expression editor (vervang uitsluitend de placeholder). Voeg indien nodig een exact geïdentificeerd publiek leespad toe na controle; nooit een algemene host-exceptie:

```
(http.host eq "radiodirect.nl"
 and http.request.method in {"GET" "HEAD"}
 and (http.request.uri.path in {"/" "/radio.html" "/radio-manifest.json" "/radio-version.json" "/be-nowplaying.php" "/radio-artwork.php" "/radio-artwork-image.php" "/android-chrome-192x192.png" "/android-chrome-512x512.png" "/apple-touch-icon.png"}
      or starts_with(http.request.uri.path, "/assets/radio/"))
 and http.cookie contains "__Host-rd-monitor=REPLACE_WITH_64_HEX_SECRET")
```

Op Pro of hoger kan de laatste voorwaarde exact worden gemaakt met `any(http.request.cookies["__Host-rd-monitor"][*] == "REPLACE_WITH_64_HEX_SECRET")`. Gebruik voor een eigen blokkeerregel uitsluitend een uitzondering op die regel (bestaande expressie AND NOT bovenstaande match). Voor Super Bot Fight Mode of een specifiek managed-rule-ID: gebruik uitsluitend die skip-optie, met logging aan. Geen skip van alle custom/managed rules of rate limits. Alle beheer-/CMS-paden, POST-verzoeken, andere hosts, onbevoegde bezoekers en originbeveiliging blijven uitgesloten.

4. Als de blokkade van het gratis Bot Fight Mode komt, werkt een WAF-Skip niet. Laat de beveiliging intact en beoordeel een afzonderlijke geautoriseerde monitoringarchitectuur of Super Bot Fight Mode; geen IP-range van GitHub breed allowlisten. Als de origin blokkeert: herstel de betreffende originregel, niet de edge. Zie https://developers.cloudflare.com/bots/get-started/bot-fight-mode/ en https://developers.cloudflare.com/waf/custom-rules/skip/options/.
5. Start na configuratie Actions → RadioDirect zenderkwaliteit → Run workflow op main. Controleer dat de navigatie slaagt, het rapport rijen voor werkelijke zenders bevat en eventuele zenderafwijkingen onafhankelijk beoordeeld worden. Controleer ook een normale anonieme browser en beheer-authenticatie. Een geautoriseerde run is geen onafhankelijke anonieme uptimecheck. Rollback: verwijder eerst de Cloudflare-uitzondering en daarna het GitHub-secret; draai een anonieme ronde. Roteer de waarde bij vermoeden van blootstelling. Geen productie- of edgewijziging door de PR zelf.

## Incidentprocedure
1. Vergelijk bij een meetprobleem de onafhankelijke uptimebron met GitHub. Kijk bij HTTP 403 naar de edge-/originlogs, bij ontbrekend rapport naar setup/joblog, bij achterstallige planning naar Actions. Geen zenderstoring afleiden uit deze gevallen.
2. Bij een herhaalde zenderafwijking: inspecteer report, veld en hercontrole; verifieer met een echte browser en/of provider voordat catalogus of provider gewijzigd wordt. Houd regionale en apparaatbeperkingen apart.
3. Bij herstel: bevestig volgende volledige meetronde en daadwerkelijke beschikbaarheid waar mogelijk. Geen wijziging nodig bij normale afwezigheid van metadata.
4. Houd per incident tijd, bron, runlink, observatie, actie en herstelbewijs vast. Geen ruwe bezoekersgegevens of geheimen publiceren.

## Gerichte kandidaatdiagnose (geen cataloguswijziging)

Actions → Live targeted station diagnostics draait op relevante PR-wijzigingen en handmatig. De providerjob test alleen de nieuwe vaste endpoints in een geïsoleerde PR-image; de browserjob vergelijkt de gepubliceerde streams en expliciete kandidaten met echte, gedempte audiovoortgang (twee pogingen). Geen audio-opname, credentials, proxy, geo-omzeiling, automatische vervanging of productiepublicatie. Een groene diagnosejob betekent dat de observatie is afgerond, niet dat alle kandidaten werken; de normale RadioDirect zenderkwaliteit-workflow blijft ongewijzigd. Controleer de resultaten en de zenderidentiteit, licentie/regio en echte afspeelbaarheid in NL/BE voordat een alternatief wordt gepubliceerd.

De hoofdmeting behoudt de oorspronkelijke `stream`-status (primaire URL). Bij een mislukte primaire stream met een exact passende lokale fallback wordt die fallback apart als `streamFallback` gemeten. `fallbackObserved` telt de laatste succesvolle terugvalwaarnemingen; het meetrapport vermeldt de zender-ID's. Een succesvolle terugvalstream wist de primaire afwijking niet. De gewone incident-/exitregels blijven ongewijzigd.

De kandidaatdiagnose probeert tevens de openbare exacte kanaalkeuze op de officiële themakanaalwebsite van Veronica. Alleen begrensde HTTPS-URL's op de bekende streamhosts zonder query, tokens of credentials worden in het diagnoseartefact opgenomen en afgespeeld. Een mislukte bronwaarneming blijft expliciet zichtbaar; geen automatische publicatie of wijziging aan de live catalogus.

Pinguin Fiesta is op expliciet verzoek uit de actieve catalogus verwijderd. De diagnose test alleen resterende zenders. Per afspeelpoging worden beperkte HTTP-statuscodes en vaste netwerkfoutcategorieën vastgelegd naast de media-observatie; geen ruwe foutmeldingen, headers of verzoek-URL's in pogingsdata. Een time-out op de Amerikaanse runner bewijst geen algemene storing of geografische blokkade.
