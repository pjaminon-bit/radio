# RadioDirect – beveiligingsfase 6 en 7

## Wat de image zelf afdwingt

De Apache-configuratie verbergt versies (ServerTokens Prod, ServerSignature Off), weigert TRACE, begrenst HTTP-requestbodies tot 2 MiB en activeert time-outs voor traag aangeleverde requests. Het bestaande CMS houdt zijn eigen JSON-limiet van 1 MiB; CSP-rapporten zijn afzonderlijk begrensd. PHP toont geen versieheader of interne foutdetails en logt fouten server-side. De applicatiebestanden zijn eigendom van root en niet schrijfbaar voor de webworker. De bestaande Apache-parent heeft nog rootrechten om workers en de onderhoudstaken als www-data te starten. Het containerbestandssysteem is niet volledig read-only. Geen wijziging van de bestaande volumes, poort 80, database, streamroutes of backupconfiguratie.

Beheer → Beveiliging → Containerbeveiliging toont de werkelijk gemeten workerrechten, schrijfbaarheid van code, PHP-instellingen en Linux NoNewPrivs-vlag. Onbekend betekent niet geverifieerd. Dit is geen host- of netwerkattestatie.

## Aanvullende Coolify-instellingen (handmatig, na groene CI)

1. Maak eerst een consistente back-up: controleer `su -s /bin/sh www-data -c 'php /opt/radio/backup.php status'` en voer zo nodig een nieuwe back-up uit naar het bestaande aparte backupvolume. Bewaar bestaande Coolify-instellingen voor rollback. Verander of verwijder geen volumes.
2. In de RadioDirect-applicatie, General → Custom Docker Options, voeg toe aan bestaande noodzakelijke opties, zonder deze blind te overschrijven:

   ```text
   --security-opt no-new-privileges=true --cap-drop NET_RAW --pids-limit 128
   ```

   Gebruik geen privileged mode, Docker-socket, host-PID-/IPC-namespace of onnodige devices. Behoud de standaard seccomp/AppArmor-bescherming. Controleer de daadwerkelijk gegenereerde containerconfiguratie en de deploymentlogs. De CI smoke-test start dezelfde image met deze opties, zonder netwerktoegang buiten loopback. Dat is geen productietest.
3. Resource Limits: meet het huidige CPU-/geheugengebruik en de pieken (inclusief CMS-login met Argon2id en backup). Het geïsoleerde startprofiel gebruikt 1 CPU, 512 MiB RAM en 128 processen; dit zijn testwaarden, geen gegarandeerd veilige productielimieten. Kies productiegrenzen pas na meting; houd ruimte voor de PHP-workers en onderhoud. Redeploy en controleer gezondheid, inloggen, publicatie, caching en backupstatus.
4. Houd alleen noodzakelijke proxy-/appnetwerken verbonden. Geen openbare hostpoort voor de container; alleen de bestaande reverse proxy/tunnel. Verifieer alle bereikbare hostnamen, inclusief het technische domein. Als Cloudflare Tunnel wordt gebruikt, voorkom directe toegang tot de origin met de host-/firewallconfiguratie. Isoleer interne diensten en beperk uitgaand verkeer waar mogelijk zonder publieke metadata-DNS/HTTPS te blokkeren. Verifieer streamproviders, artwork, echte apparaten en beheer. Geen wijzigingen aan Cloudflare of firewall vanuit de repository.
5. Basisimages: behoud de gekozen Node 22 en PHP 8.3 release-lijnen. Controleer de bestaande Trivy-resultaten en beveiligingsupdates wekelijks, test bijgewerkte patchimages gecontroleerd en vernieuw de Coolify-image (zo nodig zonder buildcache). Vanaf fase 8 zijn de basisimages vastgelegd op de geverifieerde digests van de succesvolle main-run na PR #78. Houd die actueel via bewuste, geteste upgrades. Zie security-phase-8.md.
6. Bij storing: verwijder uitsluitend de nieuw toegevoegde runtimeopties, herstel eerdere resource-/netwerkinstellingen en redeploy de vorige compatibele image. Controleer dat data- en backupvolumes behouden blijven. Behoud MFA-afdwinging en CMS-toegangscontrole.

Officiële documentatie:
- https://coolify.io/docs/applications/builds/custom-docker-options
- https://coolify.io/docs/applications/configuration/resource-limits
- https://docs.docker.com/reference/cli/docker/container/run/

## Beveiligingslogboek

Beheer → Beveiliging → Beveiligingslogboek: meest recente 100 regels, met aantal opgeslagen regels en direct instelbare bewaartermijn (7–90 dagen, standaard 30). Gebeurtenissen worden gegroepeerd per type en UTC-minuut; de browser toont de lokale tijd. Succesvolle/mislukte aanmeldingen, OTP-afwijzingen, uitloggen, wijzigingen aan beveiligings- en cachebeleid, publicatie/herstel en terminal-MFA/wachtwoordwijzigingen worden vastgelegd. Publieke blokkades, CSP-meldingen, CSRF-afwijzingen en inloglimieten worden maximaal eenmaal per type per minuut waargenomen, om misbruik van de logopslag te beperken. Bestaande indicatieve tellers blijven zichtbaar. Een logregel "waargenomen" is geen exact aantal incidenten.

De private SQLite-opslag `/var/lib/radio/security-audit.sqlite` overleeft een containerredeploy met hetzelfde volume. Geen wachtwoorden, OTP, sessies, IP-adressen, URL's of ruwe CSP-meldingen worden opgeslagen. Verlopen regels worden verwijderd bij lezen/schrijven en via de bestaande onderhoudslus; maximaal 10.000 regels blijven bewaard. SQLite hergebruikt vrijgekomen pagina's; het databasebestand krimpt niet noodzakelijk meteen. Bij schrijfproblemen wordt een generieke servermelding gelogd en blijft de betreffende applicatiehandeling werken. Het is een best-effort operationeel logboek, niet fraudebestendige externe auditopslag.

Het logboek en het eigen bewaartermijnbeleid worden bewust niet toegevoegd aan de bestaande herstelbundel: die bevat catalogus, beheerhash en cachebeleid. Herstel op een nieuw volume start het logboek leeg op 30 dagen; gewone redeploy behoudt het. Pas de bewaartermijn en privacy-informatie aan de feitelijke organisatiepraktijk aan. Externe Apache-, Cloudflare- en Coolify-logs vallen buiten deze instelling.

## Tests en acceptatie

De bestaande PHP-, HTTP-, API- en CMS-browsertests zijn uitgebreid met opslaggrenzen, retentie, authenticatie/CSRF, versieconflicten, vaste eventtypes, groeps-/samplelogica, workerrechten, Apache-headers/TRACE en een geïsoleerd runtimeprofiel. Geen extra zelfstandige workflow; bestaande securityscanners en mergegate blijven behouden. Verifieer de uiteindelijke CI en echte deployment voordat productieopties worden geactiveerd. Controleer een echte login en logboek, backupstatus, externe metadata en artwork. Cloudflare, resource-sizing, netwerksegmentatie, volledige read-only/rootless migratie en definitief afdwingende publieke CSP zijn niet door deze codewijziging opgelost.

Voor de fase-8 gate, CSP en definitieve acceptatie: [security-phase-8.md](security-phase-8.md).
