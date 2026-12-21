# RadioDirect operationele monitoring (fase 7D)

## Signalen en bronnen
- Externe uptimebewaking blijft zelfstandig; bestaande ChatGPT-dagrapportage is niet vervangen. De GitHub-zendermeting is geen wereldwijde uptimecheck.
- Bestaande vier dagelijkse quality-rondes blijven op 02:23, 08:23, 14:23 en 20:23 UTC staan, plus gerichte main-push en handmatige start. GitHub-planning kan uitblijven; geen meetronde betekent geen uitspraak over beschikbaarheid.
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

## Incidentprocedure
1. Vergelijk bij een meetprobleem de onafhankelijke uptimebron met GitHub. Kijk bij HTTP 403 naar de edge-/originlogs, bij ontbrekend rapport naar setup/joblog, bij achterstallige planning naar Actions. Geen zenderstoring afleiden uit deze gevallen.
2. Bij een herhaalde zenderafwijking: inspecteer report, veld en hercontrole; verifieer met een echte browser en/of provider voordat catalogus of provider gewijzigd wordt. Houd regionale en apparaatbeperkingen apart.
3. Bij herstel: bevestig volgende volledige meetronde en daadwerkelijke beschikbaarheid waar mogelijk. Geen wijziging nodig bij normale afwezigheid van metadata.
4. Houd per incident tijd, bron, runlink, observatie, actie en herstelbewijs vast. Geen ruwe bezoekersgegevens of geheimen publiceren.
