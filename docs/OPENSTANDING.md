# RadioDirect — openstaande punten na het ontwikkeltraject

Peildatum 22 december 2026. De ontwikkelfasen zijn technisch afgerond tot #133 (34 unit, 414 browser groen, live build-42b40dbd13fe). De afsluitende GPR-correctie moet nog door CI en na gebruikersmerge op productie worden gecontroleerd. De onderstaande punten zijn operationele acceptatie, geen bewijs van een fout in de bestaande code. Geen nieuwe ontwikkelfase zonder concrete bevinding.

| Prioriteit | Onderwerp | Actie en acceptatie |
| --- | --- | --- |
| 1 | Release GPR | Groene CI, consistente backup, merge door operator; controleer exacte live fingerprint, GPR-naam/nieuw logo/SEO op /radio/gpradio, 152 zenders, 175 sitemap-URLs en One World Radio. Controleer oude favorieten en zenderkeuze. |
| 2 | Cloudflare (7A/7G) | Onderzoek Security Events voor 22 december 10:10:09 NL (GitHub-run 51018644371, HTTP 403 vóór catalogus), en de gewone browserchallenge bij NPO Radio 2. Bepaal de specifieke regel; geen brede whitelist of uitschakeling. Eventueel geautoriseerd meetpad na diagnose. |
| 3 | Alle 152 streams (7A/7G) | Start bestaande RadioDirect zenderkwaliteit workflow op main na toegangsherstel; bewaar volledige per-ID resultaten en controleer audio/track/programma/logo. Artwork is steekproef per ronde; controleer de resterende zenders. Reproduceer alleen werkelijk vastgestelde fouten. GPR en One World Radio inbegrepen. |
| 4 | Back-up en herstel (7E) | Coolify: controleer bestaande /var/lib/radio en afzonderlijke privé /var/backups/radio; opt-in RADIO_BACKUP_ENABLED indien nog niet actief. Controleer status-json, volgende automatische geldige snapshot, versleutelde off-host kopie en herstel in geïsoleerde omgeving. Zie BACKUP-RECOVERY.md. Hostbackup alleen is geen bewezen applicatieherstel. |
| 5 | Statistieken (7B) | Beslis of Umami geactiveerd moet worden; controleer bestaande installatie, privacystatus en configuratie volgens deploy/umami.md. Verifieer echte toegestane meting en CMS, opt-out en privacytekst; geen verzonnen verkeer. Indien bewust uitgeschakeld, markeer niet van toepassing. |
| 6 | SEO (7C) | Controleer Google Search Console en Bing Webmaster Tools: sitemap /sitemap.xml, indexdekking, canonicals, klikken/CTR en beschikbare Core Web Vitals. Controleer www/technisch domein en edge-headers. Zie SEO-MONITORING.md; technische SEO is geen bewijs van indexering. |
| 7 | Monitoring (7D) | Controleer het bestaande onafhankelijke uptime-alarm en ontvangst van GitHub-failure meldingen. Optioneel RADIO_MONITOR_ISSUES=1 alleen als publieke incidentissues gewenst zijn; verifieer lifecycle na eerste geldige zenderobservatie. |
| 8 | Fysieke praktijktest (7G) | Volg PRACTICAL-ACCEPTANCE.md: Chrome/Firefox/Safari, echte iOS/Android PWA, Chromecast, AirPlay, lockscreen, netwerkverlies/herstel en 60 minuten echt luisteren. Native SW-test in CI groen; geen hardwareproef. |
| 9 | CMS productie | Geautoriseerde login en read-only Publicatie controleren; controleer actuele gepubliceerde revisie en SEO-audit, backupstatus en instellingen. Wijzig geen live data om te testen. |

De eigenaar heeft de keuze bij optionele analytics en openbare incidentissues. Markeer deze pas als afgerond na bewuste keuze en controle; deel geen credentials of geheime backupinhoud in GitHub. Als alle toepasselijke punten zijn geverifieerd, zijn geen verdere ontwikkelfasen nodig.
