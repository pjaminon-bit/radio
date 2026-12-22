# RadioDirect

RadioDirect is een webapp voor Nederlandse en Belgische internetradio. De technische host is radio.holox.nl; het beoogde publieke domein is radiodirect.nl. GitHub Actions controleert de broncode en de PHP/Apache-container. Na geslaagde controles op main activeert de workflow Coolify met de secrets COOLIFY_WEBHOOK en COOLIFY_TOKEN.

## Zenderbeheer in Coolify

De singlepage-beheerpagina staat op `/beheer/`. Gebruik HTTPS. Bij een nieuwe installatie blijft inloggen afgesloten totdat de beheerder een wachtwoord instelt.

1. Open de RADIO-app in Coolify en voeg onder **Persistent Storage** een **Volume** toe met als bestemming `/var/lib/radio`, bijvoorbeeld met de naam `radio-beheer-data`. Gebruik hetzelfde volume bij volgende deployments. Redeploy om het te koppelen.
2. Open **Terminal** van de draaiende RADIO-app en voer `php /opt/radio/password.php` uit. Voer het nieuwe wachtwoord twee keer in. Ditzelfde commando roteert het wachtwoord en maakt eerdere beheersessies ongeldig.
3. Log in op `/beheer/`. Bewerken, dupliceren, verplaatsen en verwijderen gebeurt eerst in een lokaal concept. **Publiceren** past de hele zenderlijst en de standaardinstellingen tegelijk toe. Een gelijktijdige publicatie uit een andere sessie wordt gemeld.
4. Neem het volume op in je back-up. Het bevat de SQLite-catalogus en de wachtwoordhash. Voor een consistente bestandskopie stop je de container eerst of gebruik je de SQLite-back-upfunctie.

Bestaande zender-ID’s koppelen favorieten, de laatst beluisterde zender en ingebouwde themafamilies aan de juiste zender. Bij nieuwe zenders is de ID instelbaar tot publicatie. Persoonlijke luistervoorkeuren gaan voor de standaardinstellingen uit beheer. Een streamtest speelt rechtstreeks in de browser van de beheerder. De server haalt geen ingevoerde stream- of logo-URL op.

## Automatische back-up en herstel in Coolify

De back-up is opt-in. Er wordt nooit ongemerkt naar de tijdelijke containerlaag geschreven.

1. Behoud het bestaande datavolume op `/var/lib/radio`. Voeg in Coolify een **afzonderlijk persistent volume** toe op `/var/backups/radio` (bijvoorbeeld `radio-backups`). Gebruik niet hetzelfde volume. Een tweede volume op dezelfde fysieke schijf beschermt niet tegen verlies van die schijf: kopieer de back-upbundels daarnaast versleuteld naar een afzonderlijke host of back-upbestemming.
2. Stel na het koppelen van het nieuwe volume vanuit een root-terminal van de container uitsluitend de nieuwe back-upmap in: `chown www-data:www-data /var/backups/radio && chmod 0700 /var/backups/radio`. Controleer dat het volume daadwerkelijk afzonderlijk gekoppeld is. Zet daarna `RADIO_BACKUP_ENABLED=1` in Coolify en redeploy. Het proces draait als www-data, niet als root.
3. Optioneel: `RADIO_BACKUP_INTERVAL_HOURS=6` (1–168 uur) en `RADIO_BACKUP_RETENTION_DAYS=14` (1–365 dagen). De scheduler controleert bij starten en elk uur of een nieuwe snapshot nodig is. Geen wijzigingen aan de bestaande zendercatalogus; de scheduler beïnvloedt niet of Apache start.
4. Forceer de eerste back-up en controleer de status in de containerterminal:

```sh
su -s /bin/sh www-data -c 'php /opt/radio/backup.php now'
su -s /bin/sh www-data -c 'php /opt/radio/backup.php status'
```

De opdracht geeft een niet-nul exitcode bij ontbreken van een mount, onjuiste permissies, ontbrekende bronbestanden, een corrupte/onbereikbare database, een achterstallige laatste geldige back-up (interval plus één uur) of een afgekeurde nieuwere kandidaat. Gebruik `php /opt/radio/backup.php status-json` als www-data voor machineleesbare status, leeftijd, revisie, aantal historische versies en (indien bekend) applicatiebuild. Monitor exitcode en containerlogs extern. Zonder ingestelde mount en opt-in is de automatische productieback-up niet geactiveerd. Zie [back-up en herstel](docs/BACKUP-RECOVERY.md) voor off-host kopie en acceptatie.

Elke bundel `radio-YYYYMMDDTHHMMSSZ-<id>` bevat een SQLite-snapshot (inclusief publicatiehistorie en instellingen), de Argon2id-beheerhash, het ingestelde cachebeleid en een manifest met SHA-256-checksums. SQLite VACUUM INTO maakt een consistente snapshot van gecommitteerde transacties, ook met WAL. Het beleid en de wachtwoordhash worden afzonderlijk gelezen; dit is geen atomaire transactie over drie databronnen. Bij wachtwoordwijziging tijdens het maken wordt de poging afgebroken. Er staan geen afbeeldingbytes, cachesessies of PHP-sessies in. De cachetellers beginnen na herstel opnieuw; afbeeldingen bouwen vanzelf weer op. Behoud de bijbehorende applicatieversie en Coolify-configuratie (DNS, secrets, environment en volumeconfiguratie) afzonderlijk. Bij een ongepubliceerde catalogus worden standaardzenders door dezelfde applicatieversie geleverd.

Een nieuwe bundel wordt pas zichtbaar na integriteits- en checksumcontrole. Verificatie opent de standalone snapshot alleen-lezen en weigert niet-gecontroleerde SQLite-journal/WAL/SHM-bestanden. Nieuwe bundels vermelden de applicatiebuild en -versie indien beschikbaar; bestaande formaat-1-bundels zonder die metadata blijven geldig. Herstel vergelijkt de gekopieerde bestanden met de eerder geverifieerde manifestchecksums. Alleen oudere herkenbare, geldige bundels buiten de bewaartermijn worden na een geslaagde nieuwe back-up verwijderd. Corrupte bundels blijven staan voor onderzoek. Back-ups bevatten gevoelige beheerdata: nooit publiek delen of in Git opslaan; beperk toegang en versleutel externe kopieën. Checksums signaleren beschadiging, niet manipulatie door iemand met toegang tot de gehele bundel.

### Herstelproef (geen productieoverschrijving)

Gebruik dezelfde geteste applicatieversie en een afzonderlijk leeg offline herstelvolume. Bijvoorbeeld gekoppeld op `/var/restore/radio`, met eigenaar www-data en rechten 0700. Mount de gekozen back-upbundel op een leesbaar pad in die herstelcontainer. Voer als www-data uit (vervang BUNDEL door de echte mapnaam):

```sh
php /opt/radio/backup.php verify /var/backups/radio/BUNDEL
php /opt/radio/backup.php restore /var/backups/radio/BUNDEL /var/restore/radio
```

De restore weigert een niet-lege doelmap, de live datamap of een alias daarvan. Gebruik bij een mislukte restore een nieuw leeg doel. De back-up wordt opnieuw geverifieerd voordat er bestanden worden gekopieerd. Start vervolgens een **afzonderlijke testcontainer** met het herstelvolume op `/var/lib/radio`, op een niet-publieke test-URL. Controleer login, zenders, publicatierevisie en historie, SEO/merk/privacy en cachebeleid. Verifieer dat het origineel ongewijzigd blijft. Voor werkelijk herstel: stop productie en de oude backup-job, bewaar het oude volume, wissel pas na acceptatie naar het herstelde volume en start met dezelfde compatibele image. Activeer vervolgens opnieuw de back-up en controleer de status. Draai bij problemen terug naar het oude volume. Geen automatische productie-restore.

CI test de snapshot en restore in een wegwerpcontainer; daadwerkelijk mounten, externe kopie, herstelproef en configuratie blijven operationele stappen.

## Browserkwaliteit (fase 1)

Elke pull request en iedere wijziging op main doorloopt nu, naast de bestaande Node/PHP-tests, Playwright in Chromium, Firefox en WebKit. De workflow start drie geïsoleerde containers: de standaardcatalogus, een gepubliceerde testcatalogus met een verborgen zender en een uitgezet gebruikersmenu-item, en een aparte CMS/API-testcontainer. De productieomgeving en de persistente catalogus worden niet gebruikt. Coolify wordt pas aangeroepen als de testjob slaagt.

Lokaal (Node 22 en Docker):

```sh
docker build -t radiodirect-local .
docker run --rm -d --name radio -p 127.0.0.1:8080:80 radiodirect-local
npm install --no-package-lock --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:browser
npx playwright show-report
docker rm -f radio
```

De browserfixture simuleert media-events en vaste trackinformatie; externe requests worden geblokkeerd. Dat test de echte UI, niet de beschikbaarheid van radiozenders, fysieke AirPlay/Chromecast, echte audiodecodering of de serviceworker-cache (die in deze suite bewust geblokkeerd wordt). De bestaande serviceworker-brontests blijven actief. De catalogustest wordt lokaal overgeslagen tenzij RADIO_CATALOG_TEST_URL naar een geïsoleerde gepubliceerde fixture verwijst.

De layouttests controleren horizontale overflow en overlap van de actieve equalizer met het logo, de naam of favoriet. Ze maken screenshots van de speler en instellingen in licht/donker op 1440, 1024, 820, 768, 390 en 320 pixels. GitHub Actions publiceert het rapport, screenshots en traces bij succes of mislukking.

### Visuele referenties

De RadioDirect-fixture gebruikt dezelfde vergelijkingsprocedure voor het merk op alle negen bestaande viewportbreedtes, de geïntegreerde mobiele speler, native volumebediening, buffering en ontbrekende trackinformatie. De namen van de PNG's beginnen met `radiodirect-`, `integrated-player-`, `native-compact-player-`, `native-buffering-`, `native-missing-track-` of `missing-track-player-restored`. De extra beelden van buffering en ontbrekende metadata worden op 320 en 390 pixels in beide thema's vastgelegd; de bestaande geometrie- en gedragstests blijven ongewijzigd. Bekijk het HTML-rapport in het artifact `radio-browser-report` per browserproject, inclusief de annotaties voor ontbrekende baselines. Na beoordeling kan ook deze reeks in dezelfde CI-omgeving worden opgenomen met `RADIO_RECORD_BASELINES=1 npm run test:browser -- --grep "RadioDirect wordmark|RadioDirect integrated mobile player|RadioDirect native mobile controls|RadioDirect mobile playback controls" --update-snapshots`. Gebruik de bestaande geïsoleerde BRAND-fixture en commit alleen expliciet beoordeelde PNG's; dit commando is geen automatische goedkeuring.

De browsermatrix controleert daarnaast dat de bestaande bufferanimatie pauzeert zodra het artwork geheel buiten beeld valt en hervat wanneer het terugkomt, ook bij uitgeschakelde miniplayer. De Chromium-run van `RadioDirect buffering ring pauses when artwork leaves the viewport` neemt op 390 px in licht thema diagnostische traces op van de zichtbare ring, de gepauzeerde ring buiten beeld en dezelfde buitenbeeldsituatie met de oude doorlopende animatie. Het JSON-artifact `buffer-profile` en de logregel `RadioDirect buffer profile:` geven aantallen en duur van Paint, RasterTask, Layout, UpdateLayoutTree en DrawFrame; een niet-beschikbare trace is expliciet gemarkeerd. Dit zijn geen vaste timing-asserties en geen claim van gemeten winst; browsers kunnen buiten beeld ook zelf paint overslaan. Voor een bredere optimalisatie van de zichtbare ring blijft de volgende handmatige vergelijking vereist.

Voor RD-05 (bufferanimatie) is een afzonderlijke prestatiemeting nodig: gebruik dezelfde browser, viewport (320/390 px en desktop), thema, artwork, reduced-motion-instelling en CPU-throttling voor beide versies. Leg met de Chromium Performance-tool een stabiele bufferperiode vast (fixture-media-event `waiting`, gevolgd door `playing`) en vergelijk Paint/Raster-tijd, framegedrag en layout. Gebruik de bestaande regressietests voor ongewijzigde geometrie en reduced motion. Wijzig de conic-gradient-ring niet op basis van uitsluitend een theoretische paint-kost; rapporteer de meting en beoordeel het uiterlijk voordat een alternatief wordt opgenomen.

De eerste screenshots zijn reviewkandidaten, geen automatisch goedgekeurde baselines. Na menselijke beoordeling kunnen referentiebeelden worden toegevoegd met `RADIO_RECORD_BASELINES=1 npm run test:browser -- --grep "layout and screenshot" --update-snapshots`. Gebruik hiervoor dezelfde Linux/Playwright-omgeving als CI. Commit uitsluitend beoordeelde PNG's uit `tests/browser/snapshots/`. Als een referentiebeeld aanwezig is, vergelijkt CI het actuele beeld daarmee (maximaal 0,5% afwijkende pixels); ontbrekende referenties worden gerapporteerd als reviewkandidaten. Versie-informatie wordt in de vergelijking gemaskeerd, zodat een nieuwe build geen vals verschil oplevert. Werk referenties uitsluitend bij bij een bewuste ontwerpwijziging.

De compacte radio-interface volgt de relevante principes van frontend-design en Taste Skill (hiërarchie, uitlijning, motion, contrast, responsive). Een volledig marketingwebsite-checker is niet rechtstreeks van toepassing. De nieuwe layoutchecks vervangen geen volledige toegankelijkheidsaudit.

### Buildversie

Onderaan het instellingenmenu staat de leesbare buildversie in het formaat `YYYYMMDD-HHMMSS`, bijvoorbeeld `20261216-103015`: de UTC-datum en -tijd waarop de Docker-buildlaag is gemaakt. Een hergebruikte buildlaag behoudt haar eerdere versie. `/radio-version.json` levert zowel deze `version` als de technische `build`-fingerprint (`build-` plus twaalf hexadecimale tekens). De fingerprint blijft gebaseerd op applicatie/configuratie en geïnstalleerde pakketversies; de tijdstempel maakt er geen deel van uit, zodat CI en Coolify onafhankelijk kunnen bouwen en vergelijken. De productiecatalogus en persoonlijke voorkeuren maken geen deel uit van de hash. Geen van beide waarden wordt via de PWA gecachet. Bij een oudere versie-API toont het menu de fingerprint; als beide ontbreken blijft radio werken en staat er “Versie onbekend”.

## Bronnen en technische opbouw (fase 2)

`radio.html` is de gegenereerde, zelfvoorzienende productiepagina. Bewerk voortaan de bestanden onder `src/radio/`, niet alleen de gegenereerde pagina:

| Bron | Verantwoordelijkheid |
| --- | --- |
| `template.html` | HTML, scriptvolgorde en include-markeringen |
| `css/01-foundation.css` | Basiskleuren, themavariabelen, gedeelde spacing, radii en motion-tokens |
| `css/02-header-player.css` en `03-controls.css` | Header, speler en bediening |
| `css/04-stations.css`, `05-miniplayer-responsive.css`, `06-search-region.css` | Zendertegels, themafamilies, miniplayer, zoek- en regiobediening |
| `css/07-design-system.css` | Gedeelde componentregels en responsive overrides |
| `css/08-settings-privacy.css`, `09-studio-refinements.css` | Instellingen, privacy en algemene ontwerpverfijningen |
| `css/10-playback-layout.css` | RadioDirect-speler: mobiele indeling, muziekservices, bufferfeedback en welkomstoestand |
| `js/core/01-*.js` t/m `15-*.js` | Configuratie, catalogus, status, playback, artwork, metadata, programma's, Cast, timers, Media Session en initialisatie |
| `js/*.js` | Afzonderlijke scripts voor bootstrap, miniplayer, zoeken, volgorde, PWA, instellingen en privacy |

Gebruik na een wijziging:

```sh
npm run build:radio
npm run check:radio
npm run test:unit
git diff -- radio.html src/radio/
```

De builder werkt met Node zonder externe pakketten, voegt de bronfragmenten letterlijk samen en controleert de syntaxis van alle inline scripts. Commit de bronwijziging én de gegenereerde pagina. CI en Docker weigeren een verouderde gegenereerde pagina; ongebruikte, ontbrekende of dubbele includes worden eveneens geweigerd. De bestaande PHP-catalogusinjectie en PWA-cache blijven werken met één HTML-document. Bronbestanden en builder komen niet in de publieke documentroot.

De genummerde core-bestanden zijn bronmodules die samen één klassiek script blijven; ze zijn nog geen afzonderlijke ES-modules. Ook de CSS-volgorde blijft bewust intact. Dit bewaart de bestaande cascade en gedeelde JavaScript-scope. Verwijder pas later specifieke overrides of verander tokens nadat browser- en visuele regressiecontroles het effect hebben vastgesteld. Voeg nieuwe componentregels bij voorkeur toe in het bijbehorende bronbestand, niet als een willekeurige override onderaan de pagina.

### Gerichte opschoning (fase 2B)

Gedeelde themakleuren, spacing, motion en studio-oppervlakken staan in `css/01-foundation.css`. Alleen aantoonbaar overschreven basisdeclaraties zijn verwijderd; de bestaande cascade, mediaqueries en animatie-instellingen blijven leidend. Het nieuwe `js/preferences.js` wordt vóór de thema-bootstrap geladen en verzorgt alle lokale opslagtoegang. Bij geblokkeerde opslag werkt de speler voor de huidige sessie; favorieten, slaaptimer en instellingen kunnen dan niet duurzaam worden bewaard. Ongeldige JSON valt terug op veilige defaults. De lokale speler en Cast gebruiken dezelfde presentatiefuncties voor de status en play/pauzeknop; de eigen audio- en Cast-events, reconnectpogingen, metadata-intervallen en mediabediening blijven de bron van waarheid.

Extra regressietests controleren opslagfouten, corrupte voorkeuren, herstel na buffering en behoud van de bestaande CSS-tokens in licht/donker/systeem. De bronbuilder en bestaande browser-, CMS- en PWA-controles blijven verplicht. Verdere isolatie van de playback-state en CSS-opschoning waarvoor visuele wijzigingen nodig zijn, gebeuren afzonderlijk; dit is geen frameworkmigratie.

### Studio-design (fase 3)

**Type:** compacte software-interface / radiotuner, geen marketingwebsite. Primaire actie: een zender kiezen en luisteren. Ontwerpplan op basis van `frontend-design` en de vastgelegde `design-taste-frontend` (Taste Skill 2.5.1):

- Palet: grafiet #101216, donkere oppervlakken #191d23, lichtgrijs #f4f5f7, wit #fff en gedempt grijs #a4abb6; stationaccent blijft dynamisch. Geen extra decoratieve accentkleur.
- Typografie: bestaande Avenir Next / Segoe UI / system-ui, stationnaam als compact hoofdanker, artiest duidelijk herkenbaar, tracktitel iets rustiger. Geen externe fontrequest.
- Layout: dezelfde speler- en zenderlijstbreedte; desktop `[albumhoes | zender, track en bediening]`, telefoon gestapeld. Regiokeuze en zoeken boven de zenderlijst; uitgeklapte themafamilies op smalle telefoons één kolom zodat titel, logo en bediening niet botsen.
- Motion: de bestaande functionele equalizer blijft; nieuwe hoes verschijnt kort vanuit de zenderfallback. De oude hoes wordt bewust meteen gewist bij zender-/trackwissel, zodat geen verouderde afbeelding of onjuiste fotocredit blijft hangen. Dit is een fade-in, geen echte overlapping van twee opeenvolgende hoezen.
- Albumhoes/artiestenfoto kan een zachte, lokaal begrensde kleurwaas achter de hoofdspeler geven. Geen canvas/pixeluitlezing, geen extra provider-API en geen nieuwe afbeeldingsbron. Dezelfde beeld-URL wordt in decoratieve elementen hergebruikt; browsercaching bepaalt of die opnieuw wordt opgehaald. De miniplayer toont alleen albumhoezen, nooit artiestenfoto's zonder zichtbare credit. De bestaande toggles en stationlogo-fallback blijven leidend.
- Actieve zender: één subtiel getint kader plus de equalizer in afspeelstand; geen extra verticale streep. Focus, favorieten, branding en actieve ARIA-status blijven intact. Aanwijzerreacties veranderen geen afmetingen.

De algemene Taste Skill-gate voor marketingpagina's (schermvullende secties, hero's en dealt moments) is niet geschikt voor deze compacte radio-app; we gebruiken de bestaande appgerichte Playwright-gate, uitgebreid met de 820px tabletmaat, albumart/attributie, reduced motion en themafamilies op 320px. Screenshots worden als CI-artifact geleverd voor handmatige beoordeling; nog niet goedgekeurde baselines worden niet automatisch overschreven.

### Performance (fase 4)

De bestaande pollingintervallen (15 s trackinfo, 60 s programma), stale-drempels, bronvolgorde, NPO-cache van 10 s, artworkcache en PWA blijven ongewijzigd.

- Metadata en programma delen één annuleringsscope per geselecteerde zender. Een echte zenderwissel annuleert oude GET-verzoeken en maakt een nieuwe scope. Generation guards blijven staan, ook in de fout-/fallbackroute. De audio, AirPlay en Chromecast staan buiten deze scope.
- Identieke gelijktijdige smart GET-verzoeken binnen dezelfde scope delen één in-flight promise; de sleutel gebruikt de URL vóór de cachebuster. Na voltooiing of fout wordt het verzoek verwijderd. Er is geen nieuwe responsecache of lagere verversingsfrequentie. Voor NPO betekent dit dat track en programma bij gelijktijdig ophalen één netwerkverzoek kunnen delen.
- Wikipedia-zoekopdrachten hebben een afzonderlijke scope per track. Afgebroken zoekopdrachten worden niet als ontbrekend resultaat opgeslagen; de bestaande geldige cache en bronkeuze blijven behouden.
- Zoeken filtert bestaande zendertegels. Alleen de overgang tussen de normale catalogus en de tijdelijke volledige themacatalogus (bij verborgen thema's) vereist een herbouw. Favorieten, eigen volgorde en themainstellingen blijven op de bestaande wijze renderen.
- De breedtemeting van het zoekveld en de positionering van uitgeklapte themapanelen worden elk maximaal één keer per animatieframe gepland. De dubbele filter-observer vervalt omdat renderStations het filter zelf al aanroept.

Aanvullende Node- en browsertests controleren requestaantallen, annulering, timeout, scope-isolatie, behoud van de NPO-cache, Wikipedia-cache en hergebruik van dezelfde DOM-kaart tijdens het zoeken. De testfixture bewijst het gedrag met gecontroleerde responses; een gemeten laadtijdverbetering in productie is nog niet vastgesteld. Geen wijzigingen aan live audiostreams, afbeeldingsbronnen, Cast-protocol, serviceworker-cache of CMS-opslag.

### CMS, historie en beveiliging (fase 5)

De bestaande SQLite-database in `/var/lib/radio` wordt additief uitgebreid. Er is geen handmatige migratie of wijziging aan het Coolify-volume nodig, mits dat volume al correct gekoppeld is. Maak vóór iedere deployment een consistente back-up van het volume. Historie vervangt geen back-up.

- Open `/beheer/` en kies **Versiehistorie**. De laatste 50 versies (inclusief de actuele publicatie) worden bewaard. Een oudere versie herstellen publiceert een nieuwe, oplopende revisie en maakt de herstelactie omkeerbaar zolang de benodigde versie bewaard blijft.
- Bestaande catalogi blijven intact. De huidige versie wordt als beginsituatie vastgelegd bij de eerstvolgende publicatie; vóór deze update overschreven catalogi kunnen niet worden teruggehaald. Bij een beginsituatie zonder bekende datum staat “Datum niet vastgelegd”.
- Elke snapshot bevat de volledige gepubliceerde catalogus (inclusief verborgen zenders, volgorde en globale menu-instellingen), niet de persoonlijke voorkeuren van luisteraars. Alleen een geauthenticeerde sessie met geldige Origin en CSRF-token kan geschiedenis opvragen of herstellen. De historielijst levert uitsluitend samenvattingen.
- Publicatie en geschiedenis worden in dezelfde SQLite-transactie geschreven. Herstellen valideert de oude catalogus opnieuw en controleert de actuele revisie. Bij een conflict, validatiefout of ontbrekende versie blijft de actieve catalogus intact. Een concept wordt pas na een succesvolle herstelactie vervangen, met expliciete bevestiging vooraf.
- De CMS-lijst toont lokale logo's, zichtbaarheid en aantallen. Externe logo's worden niet automatisch in beheer opgevraagd; de logotekst is dan de fallback. De bestaande streamtest blijft rechtstreeks vanuit de browser werken.
- Het CMS behoudt zijn strikte CSP, HTTPS, Secure/HttpOnly/SameSite-cookies, CSRF, sessieverloop en accountbrede inlogbegrenzing. De JSON-API heeft aanvullende no-referrer, frame- en contentbeperkingen. Onbekende catalogus-/instellingenvelden worden geweigerd in plaats van stilzwijgend genegeerd. Publicatie en herstel blijven beschermd tegen stale revisies.
- Publieke metadata: niet-string Belgische stationparameters worden geweigerd; HTTP(S)-redirects blijven mogelijk maar andere protocollen zijn uitgesloten. De bestaande debugmodus blijft beschikbaar zonder PHP-versienummer. Artwork heeft al vaste upstreams en werkbudgetten; beide endpoints blijven publiek en zijn niet als volledig bestand tegen volumetrische DoS geaudit.

**Historische CSP-keuze:** bij deze eerdere fase nog geen afdwingende Content Security Policy voor de publieke speler. Fase 8 introduceert een afdwingbare basispolicy; zie de actuele instructies hieronder. Die heeft samengestelde inline scripts/CSS, een externe Google Cast SDK, dynamische HTTPS-media/metadata en CMS-configureerbare logo's en streams. Een strikte CSP vereist een aparte origin-inventarisatie, report-only metingen en echte Chromecast/AirPlay-tests. De CMS-policy is wel afdwingend. Geen CORS- of streamwijzigingen in deze fase.

CI test de bestaande databasevorm, 50-versielimiet, validatie/rollback, conflicten en de echte HTTP/PHP/SQLite-API in een aparte wegwerpcontainer (loopback, gesimuleerde HTTPS-Origin, testwachtwoord en handmatig beheerde Secure-cookie). De CMS-browsertests laden de echte interfacebestanden in Chromium, Firefox en WebKit via een tijdelijke HTTPS-loopbackserver met een geïsoleerde API-fixture en een lokaal gegenereerd testcertificaat (OpenSSL vereist); ze toetsen bevestiging, behoud concept bij sessieverloop/conflict, lijstweergave en mobiele overflow. De live-CMS-database, echte TLS-proxy en fysieke Cast/AirPlay worden niet door deze fixtures getest.

### Eigen Radio Design Skill (fase 6)

De projectspecifieke skill staat in [.agents/skills/radio-design/SKILL.md](.agents/skills/radio-design/SKILL.md). AGENTS.md verwijst er verplicht naar bij iedere projectwijziging. De twee upstream designskills blijven geïnstalleerd en worden voor ontwerpwerk aanvullend geraadpleegd.

De skill legt de compacte radiotuner-identiteit, bestaande ontwerpvariabelen, componentregels, [functionele en technische contracten](.agents/skills/radio-design/references/functional-contract.md) en de [kwaliteits- en mergegate](.agents/skills/radio-design/references/quality-gate.md) vast. De pull-requesttemplate vraagt om controleerbare testresultaten en expliciete vermelding van nog niet geverifieerde onderdelen. Een checklist is geen technische branch protection: merges kunnen afhankelijk van GitHub-instellingen nog mogelijk zijn voordat CI gereed is. De bestaande workflow blijft deployment blokkeren bij falende tests. Deze fase wijzigt geen productiecode, catalogus, beveiligingsconfiguratie, testasserties of Coolify-instellingen.

Bij toekomstige wijzigingen: lees de skill, pas de eigenaar van de broncode aan, genereer radio.html indien van toepassing, draai de relevante tests, beoordeel visuele wijzigingen en merge pas na groene CI. Houd de skill bij wanneer een bewuste wijziging het projectcontract verandert.

### Publieke URL

De speler is beschikbaar op `/` (https://radio.holox.nl/). Apache routeert intern naar player.php; radio.html blijft het gegenereerde sjabloon. Oude links naar /radio.html verwijzen tijdelijk (302, met querystring) naar /. Het CMS blijft op /beheer/ en linkt terug naar de root. De manifest-start-URL en serviceworker-scope zijn /; de manifest-ID blijft /radio.html om de identiteit van bestaande installaties te behouden. De v4-shellcache gebruikt /, met netwerk-eerst en offlinefallback; legacy-navigaties volgen online de serverredirect. De ruimere serviceworker-scope onderschept uitsluitend de expliciet toegestane shellroutes en niet het CMS of live API's. Na activatie van de rootworker wordt alleen de oude exacte /radio.html-registratie opgeruimd. Bestaande installaties kunnen een online herlaad-/updatecyclus nodig hebben; fysiek geïnstalleerde PWA's zijn niet door deze fixtures geverifieerd.

### Kerstzenders

De optie **Kerstzenders tonen** staat standaard aan bij nieuwe gebruikers. Alle kerstzenders staan uitsluitend in het aparte tabblad **Kerst**, links vóór NL, NL Lokaal en BE. Het tabblad verschijnt alleen wanneer de globale en persoonlijke kerstopties aanstaan en er minimaal één beschikbare kerstzender is. De gewone landengroepen bevatten geen dubbele kerstkaarten. De bestaande zendervolgorde en de echte landen in het CMS blijven ongewijzigd; de Kerst-lijst volgt de opgeslagen rangschikking per land. De landenfavoriet is niet zichtbaar op Kerst omdat het tabblad altijd vooraan staat. Bij uitschakelen vanuit Kerst keert de weergave terug naar het land van de huidige zender zonder de audio te onderbreken. Op kleine schermen staan de vier tabs in twee rijen met dezelfde 44px bedieningshoogte. Uitzetten verwijdert ze ook uit zoeken en volgende/vorige; de huidige audiostream blijft spelen tot de luisteraar zelf wisselt. Herladen met een verborgen kerstzender valt terug op de normale standaardzender. De persoonlijke voorkeur en volgorde worden niet door de seizoensprojectie overschreven.

Beheer bevat een globale schakelaar **Kerstzenders beschikbaar** en een zenderkenmerk **Kerstzender**. Globaal uit sluit de kerstzenders uit de publieke catalogus en verbergt de gebruikersoptie, ook bij een opgeslagen aan-voorkeur. In beheer blijven de zenders bewerkbaar. Publicatie geldt bij de volgende navigatie/herlaadbeurt. De standaardzender moet een zichtbare niet-kerstzender zijn. Bij de eerste leesactie van een oude gepubliceerde catalogus zonder kerstinstelling voegt een atomaire migratie alleen ontbrekende kerst-ID's toe, legt de vorige revisie vast en zet de globale instelling aan. Geen bestaande zender-ID, volgorde of andere instellingen worden overschreven. Herstel van een pre-kerstversie zet de nieuwe instelling expliciet uit, zodat er geen automatische herimport plaatsvindt. Maak vooraf een consistente volumeback-up.

Bronnen, gecontroleerd 6 december 2026:
- Sky Radio Christmas: https://www.skyradio.nl/zenders/kerst ; stream SRGSTR08 volgens https://webradiostreams.nl/ . Triton trackmetadata zoals bij andere Sky-kanalen.
- Qmusic Christmas: https://qmusic.nl/luister-non-stop-naar-q-christmas ; https://qmusic.nl/hier-vind-je-alle-stream-urls-van-qmusic ; het actuele seizoenskanaal gebruikt de Thema-stream (kan buiten de kerstperiode een ander format hebben).
- JOE Christmas: https://joe.be/ho-ho-ho-luister-vanaf-nu-naar-joe-christmas ; https://www.freqtrail.com/stations/BE .
- Nostalgie Christmas (Franstalig België): officiële stream https://www.nostalgie.be/radio/comment-ecouter-nostalgie .
- Kerstradio Noordzee (België, niet de Nederlandse Radio Noordzee) en Be One Xmas: https://radiostation.live/blog/kerstradio/ (browsercontrole 3 december 2026), streams https://webradiostreams.nl/streaming1.html .
- Eerste drie hergebruiken bestaande lokale merklogo's; de andere drie hebben herkenbare lokale tekstfallbacks, geen geclaimde officiële logo's.

Alle nieuwe zenders gebruiken stationgebonden metadata (Sky Triton; vaste allowlisted ICY-adapters voor kerstkanalen). De reguliere albumartketen zoekt uitsluitend met echte artiest/titel; zonder betrouwbare metadata of match blijft het stationbeeld of de toegestane artiestenfallback staan. Geen statische kerstalbumhoes of gefingeerde tracks. Live-providerdiagnostiek rapporteert ontvangen audiobytes, echte metadata en beschikbare albumart per station afzonderlijk; externe beschikbaarheid, geografische blokkades, advertenties en albumdekking zijn niet deterministisch. De browserfixtures bewijzen de selectie, verwerking, afbeelding en schakelaars met gecontroleerde responses in alle drie browsers, niet daadwerkelijke live decodering of fysieke Cast/AirPlay.

Bij de live-meting van 6 december 2026 bleken de Qmusic Thema-metadata titel vóór artiest te plaatsen en sommige JOE-titels een dubbele beginfrase te bevatten. De stationgebonden normalisatie in `cms/christmas-metadata.php` corrigeert deze twee waargenomen vormen; de overige stations, versies en betekenisvolle subtitels blijven ongewijzigd. Regressietests draaien mee in de PHP-gate.

## Merknaam, publiek domein en lancering

Beheer via `/beheer/` → **Merknaam en domein**. De instellingen worden met de catalogus gepubliceerd en hersteld via dezelfde versiehistorie. Lege afbeeldingsvelden gebruiken de bestaande lokale assets; er is geen uploadfunctie of server-side URL-fetch. Gebruik een eigen bereikbare HTTPS-afbeelding, met de werkelijke vierkante PNG-afmetingen voor PWA-iconen. De merknaam is ook beschikbaar als `{brand}` in SEO-teksten; een expliciete homepage-SEO-titel heeft voorrang boven de algemene homepage-titel.

- Standaard blijft `https://radio.holox.nl` de canonical origin en staat indexering **uit** (X-Robots-Tag: noindex, follow). Robots.txt laat crawlers de noindex lezen.
- Configureer het publieke domein in Cloudflare/Coolify met HTTPS, dezelfde applicatie en hetzelfde volume. Laat de reverse proxy de originele publieke Host-header behouden; zet geen Host-override naar radio.holox.nl. Het CMS gebruikt de Host ook voor same-origin/CSRF. De applicatie vertrouwt geen X-Forwarded-Host.
- Vul in het CMS de kale publieke HTTPS-origin in (zonder slash, pad of poort). Controleer root, categorieën, canonical, robots.txt, sitemap.xml, manifest, CMS-login en audio op het publieke domein. Controleer dat de technische host noindex retourneert. Pas daarna indexering aan en dien de sitemap in bij Search Console.
- Een DNS CNAME of proxy is niet zelf een verhuisredirect. Technische host blijft bereikbaar met noindex; vermijd een redirectlus wanneer die host de backend van de proxy is. Zorg bij Cloudflare dat dynamische HTML, robots, sitemap en manifest niet geforceerd gecachet worden.
- Browservoorkeuren, serviceworker-cache en PWA-installaties zijn gebonden aan de origin. Bestaande installaties op het technische domein blijven werken; het nieuwe domein krijgt zijn eigen installatie en voorkeuren. Het manifest-id, start_url en scope blijven ongewijzigd.
- Voor publicatie van domein/merk eerst een consistente back-up van het persistente volume maken. Oude versies zonder branding gebruiken de veilige standaardwaarden. Bij terugdraaien van de code eerst de branding-instellingen verwijderen via een passende herstelpublicatie of de back-up terugzetten; oudere code kent het nieuwe veld niet.

## Privacy en contact vóór livegang

In Beheer → Merk en domein → Privacy en contact staan vijf optionele publicatievelden: verantwoordelijke, openbaar e-mailadres, serverlogs/doeleinden, bewaartermijnen en aanvullende informatie over verwerkingen. De bestaande technische uitleg en verwijzing naar privacyrechten blijven zichtbaar. Alleen ingevulde, gepubliceerde gegevens verschijnen in de publieke dialoog; HTML wordt als tekst weergegeven. De velden vallen onder dezelfde cataloguspublicatie en versiehistorie. Er wordt geen fictief contactadres of bewaartermijn ingevuld. Het overzicht geeft alleen aan of velden gevuld zijn, niet of de verklaring juridisch volledig is.

Controleer vóór publieke indexering de werkelijke Apache-, Cloudflare- en Coolify-logging, ontvangers en grondslagen, internationale doorgiften, de verwerking van contactverzoeken en eventuele externe cookies. Zie https://autoriteitpersoonsgegevens.nl/nl/zelf-doen/privacyrechten/recht-op-informatie. De beheerder moet de uiteindelijke gegevens zelf bevestigen. Controleer dat het opgegeven adres bereikbaar is. De artwork-aanvragen identificeren de app met de geconfigureerde publieke HTTPS-origin en, indien aanwezig, dit openbare contactadres. Zonder configuratie wordt de bestaande technische origin gebruikt, zonder fictieve mailbox. Interne cache- en Docker-namen zijn bewust behouden om bestaande deployments niet te verstoren.

Maak vooraf een consistente back-up; oudere versies van de validator kennen de nieuwe optionele merkvelden niet. Publiceer of herstel bij een rollback een versie zonder deze velden voordat een oudere applicatieversie wordt gestart.

## Afbeeldingencache

Albumhoezen en artiestenfoto’s worden bij de eerste beeldopvraag gedownload. De bestanden staan per hashprefix in `/var/lib/radio/artwork/files/`. De afzonderlijke `artwork/index.sqlite` bevat de bron, credit, grootte, het beeldtype en het laatste gebruik. De toegangstijd wordt maximaal eenmaal per uur geschreven. Een taak die elk uur draait in de webcontainer verwijdert verlopen bestanden en indexregels. Open **Beheer → Cachestatistieken** voor aantallen, bestandsgrootte, tellers en laatste opruimronde. De bewaartermijn volgt `RADIO_ARTWORK_RETENTION_DAYS` (standaard 30) totdat je de instellingen in het CMS opslaat. Kies 1–3650 dagen en optioneel een opslaglimiet in decimale MB (0 = onbeperkt). De limiet wordt bij elke opruimronde (elk uur) toegepast, na de leeftijdscontrole, op volgorde van laatste gebruik. Tussendoor kan het verbruik hoger zijn. Tellers starten bij installatie van het paneel en tellen serververzoeken. Een treffer uit de browsercache bereikt de server niet. Instellingen en tellers staan in de cache-index en worden apart van een zenderpublicatie opgeslagen. Het bestaande persistente volume op `/var/lib/radio` bewaart de cache tussen deployments. De cache is opnieuw op te bouwen en mag apart van de CMS-back-up worden uitgesloten.


### Bescherming tegen piekbelasting

Per container zijn maximaal vier gelijktijdige nieuwe Belgische/kerst-metadata-opvragingen, drie nieuwe artworkzoekopdrachten en vier nieuwe afbeeldingsdownloads toegestaan. Dit zijn afzonderlijke niet-blokkerende slots, geen limieten per IP-adres. Een bezette slot geeft HTTP 503 met Retry-After: 5; bestaande afspeelstreams worden niet geraakt. Belgische metadata deelt per allowlisted zender een korte servercache (8 seconden bij track, 3 seconden bij geen track); debug gebruikt dezelfde bescherming. Verlopen metadata wordt niet als actuele track aangeboden. Artwork blijft de bestaande TTL's en fallback gebruiken; de tijdelijke zoekcache gebruikt 2048 track- en 512 artiestbuckets met volledige sleutelcontrole en maximaal 128 KiB per JSON-bestand. Bots kunnen daardoor geen onbeperkt aantal lookup- of lockbestanden aanmaken. De rebuildbare tijdelijke lookupcache verandert van namespace; de persistente afbeeldingen en catalogus blijven intact.

De ingestelde afbeeldingslimiet blijft ongewijzigd (0 = onbeperkt). Kies vóór livegang een passende positieve limiet, bijvoorbeeld 512 MB, afhankelijk van vrije opslag. De uurtaak is geen harde real-time schijfquota; de SQLite-index en tijdelijke cache tellen niet mee in het CMS-cijfer. Voor harde schijfgrenzen, bescherming tegen volumetrische HTTP-aanvallen, gedeelde reverse-proxylasten of meerdere containers is ook infrastructuurbeveiliging nodig. Valideer de capaciteit met een gecontroleerde belastingstest op een geïsoleerde omgeving, niet op externe radioproviders.

## SEO: gecontroleerde lancering RadioDirect

De centrale SEO-registry genereert land-/genre-/zenderpagina's, canonicals, sitemap, breadcrumbs en gerelateerde zenderlinks. Nieuwe zichtbare zenders hebben automatisch metadata en een sitemap-URL; extra stationstitel, meta-omschrijving en beschrijving zijn optioneel via Beheer → Zenders → SEO-zenderpagina. Vul alleen verifieerbare feiten in; de automatische basis is geen vervanging voor redactioneel onderzoek. De CI crawlt alle URL's in de sitemap en controleert links, schema, status, canonical en standaardmetadata. Bij eigen teksten: controleer ook dubbele of onjuiste titels en beschrijvingen in de gepubliceerde catalogus.

### Redactionele zenderteksten en uitgebreide controle

De 102 zenders uit de huidige broncatalogus hebben afzonderlijke korte redactionele standaardteksten, gekoppeld aan ID én oorspronkelijke naam. Ze zijn gebaseerd op de bestaande catalogus (zendernamen, genre-indeling, regio en kanaalfamilies) en waar gecontroleerd op bronnen van de omroep. Een beheerder kan deze tekst per zender vervangen of expliciet leeg maken; een nieuwe of hernoemde zender krijgt automatisch de feitelijke basisinformatie en kan een eigen redactionele tekst krijgen. Er is geen automatische uitvinding van programma's of genres. Controleer bij redactionele publicatie ook de actuele programmering en eventuele gewijzigde zendernamen. Niet alle 102 zenders zijn afzonderlijk tegen een externe officiële bron gecontroleerd.

Bronnen voor aanvullende feiten: https://npo.nl/overnpo/wie-we-zijn ; https://www.radio10.nl/hitlijsten ; https://joe.nl/zo-luister-je-naar-joe-70s-80s ; https://joe.be/hitlijsten/overzicht ; https://www.vrt.be/nl/ons-aanbod/streamingslinks-radio ; https://www.vrt.be/nl/over-ons/nieuws-over-vrt/studio-brussel-versterkt-digitaal-aanbod-met-nieuwe-muziekstream-vuurland ; https://beta.slam.nl/artikelen/zo-luister-je-naar-de-digitale-stations-van-slam ; https://pinguinradio.com/penguin/about . Eerdere bronnen staan bij SEO_STATION_DEFAULTS. Voor overige themakanalen is de tekst beperkt tot het concept dat uit de huidige naam/catalogus blijkt.

Beheer → SEO → SEO-overzicht → Uitgebreide SEO-controle gebruikt de echte serverrenderer en de gevalideerde conceptcatalogus (geen publicatie). Alle openbare zender- en categoriepagina's worden gecontroleerd op ontbrekende aanvullende teksten, dubbele effectieve titels en meta-omschrijvingen over beide paginatypen, lokale logobestanden en niet-beschikbare categorieën. Canonical en effectieve metadata staan per pagina in het filterbare overzicht. Gebruik Bewerken voor de betreffende editor. Externe logo’s zijn niet automatisch gecontroleerd. Test stream werkt expliciet vanaf de browser van de beheerder, met een starttimeout van twaalf seconden. Resultaten worden per zender en streamadres tijdelijk in de beheersessie onthouden; een mislukte start is geen bewijs dat een zender overal onbereikbaar is. Er is bewust geen server-side URL-proxy, bulkstreamcrawler, automatische publicatie of wijziging van indexering.

### RadioDirect-profiel (eerste merkimplementatie)

Ontwerpbron: RadioDirect Merkidentiteit en UI Designhandboek v0.1, besluiten B03/B04/B08 (https://chatgpt.com/space/page_851dcb4fbd088191b76db119c988eb36). Deze PR is een eerste reviewbare implementatie, geen stilzwijgende goedkeuring van versie 1.0.

- Beheer → Merk en domein → RadioDirect-profiel toont de lichte/donkere woordmerken en het appicoon. **RadioDirect-profiel overnemen** vult alleen de acht bestaande merkvelden in het concept; publiceer expliciet. De publieke origin, indexering, SEO-overrides, verificatiecodes en privacyvelden blijven intact. Er is geen databasemigratie. Andere merken blijven ondersteund. Herstel een vorige catalogusversie om de oude identiteit terug te zetten; doe dit vóór een eventuele rollback naar een image zonder nieuwe assets.
- Vijf afgeronde balken volgens het 40×40-grid, navy #0B1F3B en blauw #00B4FF, light accent #0069B5. Het logo is statisch en staat los van de bestaande drie-balken afspeelstatus. Het volledige woordmerk is vast vectorartwork in `wordmark-light.svg` en `wordmark-dark.svg`, met lettercontouren uit Inter Display ExtraBold 4.001 (Copyright 2016 The Inter Project Authors; SIL OFL 1.1). Geen fontbestand of externe fontrequest nodig. Beide thema's gebruiken dezelfde geometrie; één variant is zichtbaar en heeft alt-tekst RadioDirect. De bestaande `mark.svg`-profielwaarde blijft ongewijzigd, zodat reeds gepubliceerde profielen direct de nieuwe vectorversie gebruiken.
- De Node-builder `node scripts/build-radiodirect-brand.cjs /tmp/rd-brand` genereert SVG-mark/dark/mono, de twee volledige SVG-woordmerken, SVG- en 16/32/48-ICO-favicon, PNG 180/192/512/1024, afzonderlijke 192/512-maskable exports en 1200×630 deelafbeelding (beeldmerk op navy). Docker genereert de assets in de seed-stage en kopieert naar `/assets/radio/radiodirect-v1/`. Geen nieuwe dependencies. De PWA-ID, scope en start-URL blijven gelijk, met de merkiconen in de shellcache.
- Fase 5b breidt hetzelfde opt-in profiel uit met de RadioDirect-themapalette en rustige kaartpresentatie volgens het handboek. Light: #F5F7FA/#FFFFFF, dark: #081525/#0B1F3B; actieve kaart #E8F5FF/#102F49; merkaccent #0069B5/#00B4FF. De primaire afspeelknop, favorieten, actieve kaart en focus volgen het merk. Zenderaccenten blijven beschikbaar voor artwork en bestaande contextbediening. De bestaande systeemfont-stack, drie-balken afspeelindicator, kerstweergave, voorkeuren en functionele DOM blijven behouden. De gewone RadioDirect-pagina is vlak, zonder achtergrondgradient of eerste-play-sweep. De hoofdgrid gebruikt 4/3/2/1 kolommen volgens de viewport; themapanelen behouden hun bestaande compacte layout. Beheer volgt dezelfde semantische kleuren zodra het profiel in het concept of de gepubliceerde catalogus staat.
- Het oude merk of een aangepast merk behoudt de oorspronkelijke presentatie. Er is geen migratie of wijziging van domein, indexeringsbeleid, zenders of opgeslagen voorkeuren. De browsermatrix test de geïsoleerde RadioDirect-fixture en produceert screenshots voor review; de visuele acceptatie, fysieke PWA, favicon op 16px, echte deelpreview en merk-/naamrechten blijven afzonderlijke controles. De interface buiten het woordmerk behoudt de bestaande systeemfont-stack; er is geen Inter-fontbestand toegevoegd.

### Voor publicatie (indexering uit)

1. Maak een consistente backup van /var/lib/radio. Controleer groene CI op main en de werkelijke Coolify-versie. Controleer radio.holox.nl op noindex, en gebruik geen zoekmachine-inschrijving van het technische domein.
2. Sluit radiodirect.nl pas aan na toestemming: correcte DNS, HTTPS-certificaat en proxy die de werkelijke Host-header behoudt. Geen automatisch DNS- of redirect-script. Controleer dat apex/www niet concurrerende indexeerbare URL's opleveren; kies één HTTPS-origin en configureer de eventuele www-redirect bij de proxy.
3. Zet in Beheer → Merk en domein het publieke HTTPS-domein, merknaam, logo, favicon, appiconen en share-afbeelding. Houd indexering UIT. Controleer homepage, een landpagina, een genrepagina, een zenderpagina en een ontbrekende URL. Alle canonicals en sitemap-URL's moeten exact het gekozen domein gebruiken; de technische host moet noindex blijven.
4. Verifieer eigendom in [Google Search Console](https://support.google.com/webmasters/answer/9008080?hl=nl) en [Bing Webmaster Tools](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b). DNS-verificatie kan voor het hele domein worden gebruikt; voor URL-prefixverificatie kan de CMS-code voor de HTML-meta-tag worden ingevuld (alleen de code, geen tag). De code verschijnt uitsluitend op de geconfigureerde publieke homepage, ook tijdens noindex. Geen tracking nodig.
5. Meet mobiele/desktopprestaties op de echte HTTPS-URL, bijvoorbeeld met [PageSpeed Insights](https://pagespeed.web.dev/), en bewaar de uitgangsmeting. Gebruik LCP, INP en CLS; labmetingen en veldmetingen verschillen. Controleer op echte iOS/Android-apparaten stream, artwork, PWA, miniplayer, toetsenbord en Cast/AirPlay. De CI-gziptest vergelijkt alleen transfergrootte en is geen bewijs van goede Core Web Vitals.

### Go-live (alleen op expliciet akkoord)

6. Schakel indexering in in het CMS. Controleer publiek: geen noindex, robots.txt met sitemapverwijzing, sitemap.xml met uitsluitend publieke canonicals, 200 voor beschikbare pagina's en 404 voor ontbrekende. Technische host en CMS blijven noindex. Geen redirect van de technische host zolang die voor bestaand gebruik behouden moet blijven.
7. Dien de publieke sitemap in beide webmasterportalen in, inspecteer representatieve URL's en valideer BreadcrumbList met de [Rich Results Test](https://search.google.com/test/rich-results). Controleer foutmeldingen, dekking en gekozen canonicals; indexering of rich results zijn niet gegarandeerd.
8. Monitor klikken, vertoningen, zoekopdrachten, indexdekking en Core Web Vitals in de portalen. Verbeter concrete pagina's op basis van werkelijke resultaten. Geen automatische zoekwoordspam of kunstmatige backlinks. Bij problemen met domein of indexering: zet indexering uit, behoud crawltoegang voor noindex en herstel domein-/merkinstellingen of deploy de vorige geteste versie. Verwijder nieuwe optionele catalogusvelden via een passende herstelpublicatie/back-up voordat je een oudere versie inzet die die velden niet ondersteunt.



## Publieke informatie en releasecontrole

De centrale SEO-registry bevat /over, /contact, /help, /privacy en /rechten. Deze pagina's gebruiken een afzonderlijke lichte HTML-weergave zonder radioplayer of externe Cast-bibliotheek. De privacytekst en publicatievelden blijven dezelfde als in de bestaande dialoog. De footer gebruikt het gepubliceerde merk en contactadres; geen fictieve gegevens. Delen gebruikt de canonieke zenderlink. De logo-link navigeert binnen de speler zonder playback te onderbreken. De healthcheck controleert uitsluitend de lokale homepage en catalogus, geen externe streams. De www-verhuisredirect hoort in de Cloudflare-zone; behoud pad en query en test eerst 302.

Vóór definitieve publieke acceptatie: verifieer daadwerkelijk Apache/Cloudflare/Coolify-logging, contactmailbox, rechten en bronvoorwaarden, echte streams en metadata per gepubliceerde zender, PWA-installatie/offline herstel, fysieke Cast/AirPlay, off-host back-up en geïsoleerde restore, en een gecontroleerde belastingtest op een aparte omgeving. Registreer resultaten per test en verander geen productieconfiguratie op basis van aannames. CSP eerst report-only na origin-inventarisatie. Geen automatische acceptatie op grond van fixturetests.


## Tweestapsverificatie en securityscans (fase 4–5)

MFA is na deployment nog niet actief, zodat een bestaande installatie niet onverwacht wordt buitengesloten. Maak eerst een consistente back-up en controleer dat je toegang tot de private Coolify-terminal behoudt. Open de terminal van de RADIO-container en voer als `www-data` uit:

```sh
su -s /bin/sh www-data -c 'php /opt/radio/admin-mfa.php setup'
```

Voeg de getoonde handmatige sleutel toe in een TOTP-authenticator (tijdgebaseerd, SHA-1, 6 cijfers, 30 seconden). Bevestig met de actuele code. Bewaar de sleutel veilig buiten de server; deel hem niet in chat, logs, screenshots of Git. Na bevestiging worden bestaande sessies ingetrokken; wacht op de volgende code en log in met wachtwoord én code. Dezelfde code kan maar eenmaal worden gebruikt. Beheer → Beveiliging toont de MFA-status. MFA kan niet vanuit het CMS worden uitgeschakeld. Bij verlies van je authenticator kun je vanuit de vertrouwde containerterminal opnieuw `setup` uitvoeren; `disable` is uitsluitend een noodhersteloptie met expliciete bevestiging. Beide acties trekken eerdere sessies in. Controleer de klok van de container.

De MFA-sleutel staat in de private SQLite-database en is noodzakelijkerwijs leesbaar voor de verifier. De bestaande consistente back-up bevat deze tabel; bescherm back-ups dus extra zorgvuldig, versleutel externe kopieën en herstel alleen offline. Een oudere back-up kan een oudere of ontbrekende MFA-configuratie terugbrengen. Controleer MFA na herstel en roteer de sleutel indien nodig. Een rollback naar code zonder MFA verliest de afdwinging: scherm het CMS eerst af met een externe toegangslaag of onderhoudsmaatregel.

Optionele aanvullende Cloudflare Access-laag: configureer een self-hosted application voor het beheerpad (/beheer en /beheer/*) op radiodirect.nl én alle andere bereikbare hostnamen, waaronder radio.holox.nl. Laat alleen expliciet toegestane identiteiten toe, met MFA bij de identiteitsprovider. Beperk directe toegang tot de origin. Controleer in een privévenster dat zowel de pagina als API achter Access vallen en dat de publieke speler bereikbaar blijft. De bestaande app-login blijft actief. Deze instellingen staan buiten de repository en worden niet automatisch uitgerold.

De bestaande GitHub Actions voert Gitleaks (redacted, blokkerend voor gevonden secrets in de geteste Git-tree), Trivy (HIGH/CRITICAL in de gebouwde image), Semgrep (statische security-analyse) en ZAP Baseline (passieve scan van een geïsoleerde wegwerpcontainer zonder toegang tot productie) uit. Vanaf fase 8 blokkeren ook kritieke Trivy-bevindingen met beschikbare patch, alle Semgrep-bevindingen, hoge ZAP-waarschuwingen en ontbrekende/onvolledige rapporten. Overige bevindingen blijven zichtbaar en vereisen beoordeling. De jobsummary en het artifact radio-security-report bevatten de resultaten. Beoordeel bevindingen vóór merge, voer daarna gecontroleerd een strengere gate in. Secrets uit oudere Git-geschiedenis vallen niet onder deze tree-scan. Wekelijks draait dezelfde test- en scanworkflow zonder deployment. Reguliere Dependabot-versieupdates zijn uitgeschakeld (open-pull-requests-limit: 0 voor npm, Docker en Actions). Beveiligingsupdates blijven mogelijk voor ondersteunde ecosystemen als de repository-instellingen daarvoor geactiveerd zijn; controleer die afzonderlijk. Voer reguliere upgrades gebundeld en bewust uit. CI-hergebruik blijft alleen toegestaan met de bestaande exacte tree/evidence-controle. Nieuwe commits op dezelfde PR stoppen achterhaalde PR-runs; main-runs worden geserialiseerd met maximaal één wachtende run, die door een nieuwere run kan worden vervangen. Een lopende deployment wordt niet automatisch afgebroken. Vóór de Coolify-webhook wordt gecontroleerd of de geteste commit nog de huidige main is. Wekelijkse scans blijven onafhankelijk en deployen niet. Geen scanners tegen productie.

Alle vier scannerimages en beide basisimages zijn vanaf fase 8 vastgelegd met de digests van de succesvolle main-run na PR #78. Actualiseer de digests bewust en test opnieuw; ook Semgrep-regels en kwetsbaarhedendatabases blijven externe, veranderlijke inputs. Geen productiegeheimen aan scanners meegeven.


## Afsluitende securityfase 8

Zie [deploy/security-phase-8.md](deploy/security-phase-8.md) voor de scanbaseline, resterende risico's, handmatige MFA/Cloudflare/Coolify-acties, CSP-activering en rollback. De standaard publieke policy handhaaft nu object-src, base-uri, form-action en frame-ancestors. Het uitgebreidere nonce-beleid staat bewust nog Report-Only. Nooit `RADIO_METADATA_DEBUG=1` in productie instellen. De deploymentcontrole verifieert de geteste code en geïnstalleerde pakketversies ook als Coolify via eigen auto-deploy werkt, zonder webhook. Bij afwijking de juiste image controleren en zo nodig zonder buildcache opnieuw bouwen; niet de controle overslaan.

## Zenderkwaliteit en layoutfreeze

De openbare layout is bevroren sinds PR #119. De afzonderlijke workflow [RadioDirect zenderkwaliteit](https://github.com/pjaminon-bit/radio/actions/workflows/radio-quality.yml) meet viermaal per dag (02:23, 08:23, 14:23, 20:23 UTC), of handmatig via Run workflow. Drie geïsoleerde Chromium-contexten lezen uitsluitend de actuele openbare speler op radiodirect.nl. Per zichtbare zender wordt kort gedecodeerde audiovoortgang, de bestaande track-/programmaparsers en een geladen logo gecontroleerd. De browser stuurt geen beheercredentials en neemt geen audio op. Afwijkingen worden na de eerste ronde opnieuw getest; ontbrekende configuratie en geen actuele track/programmagegevens worden apart gerapporteerd. De JSON-rapporten blijven 30 dagen als workflowartifact beschikbaar; een herhaalde technische afwijking maakt alleen deze diagnoseworkflow rood, nooit de releasegate. GitHub-notificaties hangen af van je GitHub-instellingen. Het overzicht in **Beheer → Zenderkwaliteit** toont de recente runs en verwijst naar de detailrapporten. Dit is een externe steekproef, geen garantie van beschikbaarheid op iedere locatie en geen automatische wijziging van de catalogus. Albumart en inhoudelijke juistheid van logo's, streamidentiteit en metadata vereisen aanvullende controles. Een gedeeld streamadres is een onderzoekspunt, geen bewezen verkeerde zender.

## Performance-audit en fase 2 (21 december 2026)

Uitgangspunt: layoutfreeze op #119, met #120 als technische basis. Geen nieuwe dependencies of wijzigingen aan streamadressen, metadata-intervallen, caches, CSS, templates, animaties of serverbeveiliging.

| Gebied | Bevinding / besluit |
|---|---|
| Opstart en streamstart | De bestaande verse homepage selecteert geen station en haalt geen metadata of audiostream op. Logo's worden lazy geladen; herstel van een opgeslagen zender en streamstart behouden hun bestaande gedrag. Live timings nog niet gemeten. |
| Netwerk en metadata | Bestaande gedeelde requests, time-outs en annulering bij zenderwissel, cache voor NPO en gating van verborgen gepauzeerde tabs behouden. Geen langere verversingstijden zonder bewijs. |
| Artwork en caches | Begrensde artwork- en Wikipedia-caches, negatieve cache en bestaande servercache behouden. PWA offlinegedrag en nonce/no-store beleid niet wijzigen. |
| Rendering | CI-run 50748552423: Chromium-trace op 390px/lichte modus met buffering had 196 Paint-events in 1653ms zichtbaar; buiten beeld gepauzeerd 0 in 1632ms; buiten beeld doorlopend als referentie 196 in 1625ms. Geen aanpassing aan goedgekeurde animaties. |
| Achtergrondwerk | Slaaptimer had permanent een 1s-interval, ook zonder actieve timer. Alleen tijdens een actieve deadline plannen; bij annulering/afloop direct stoppen. |
| Miniplayer | Ongewijzigde bronmutaties veroorzaakten opnieuw tekst- en attribuutwrites. Alleen gewijzigde waarden schrijven; bestaande albumcover/programma/fallbacks en mediabediening blijven gelijk. |
| Core Web Vitals en server | Compressie van publieke PHP-shell en kleine SEO-viewresponses bestaan al. Geen bewijs voor verdere serverwijzigingen zonder live TTFB/LCP/CLS/INP, CPU/geheugenprofiel en vergelijkbare meting. |

De nieuwe deterministische regressietests meten het aantal actieve timers en DOM-writepogingen voor identieke bronwaarden; geen milliseconden- of batterijwinst claimen zonder echte voor/na-metingen. De timer bespaart bij inactiviteit één geplande callback per seconde (theoretisch 3600 per uur, vóór browserthrottling). De miniplayer behoudt de zichtbare inhoud en voorkomt identieke DOM-writes. Uitvoering van de volledige CI/browser- en live metingen blijft afzonderlijk vereist.
