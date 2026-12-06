# RC045 Radio

De radio-app voor radio.holox.nl. GitHub Actions controleert de broncode en de PHP/Apache-container. Na geslaagde controles op main activeert de workflow Coolify met de secrets COOLIFY_WEBHOOK en COOLIFY_TOKEN.

## Zenderbeheer in Coolify

De singlepage-beheerpagina staat op `/beheer/`. Gebruik HTTPS. Bij een nieuwe installatie blijft inloggen afgesloten totdat de beheerder een wachtwoord instelt.

1. Open de RADIO-app in Coolify en voeg onder **Persistent Storage** een **Volume** toe met als bestemming `/var/lib/radio`, bijvoorbeeld met de naam `radio-beheer-data`. Gebruik hetzelfde volume bij volgende deployments. Redeploy om het te koppelen.
2. Open **Terminal** van de draaiende RADIO-app en voer `php /opt/radio/password.php` uit. Voer het nieuwe wachtwoord twee keer in. Ditzelfde commando roteert het wachtwoord en maakt eerdere beheersessies ongeldig.
3. Log in op `/beheer/`. Bewerken, dupliceren, verplaatsen en verwijderen gebeurt eerst in een lokaal concept. **Publiceren** past de hele zenderlijst en de standaardinstellingen tegelijk toe. Een gelijktijdige publicatie uit een andere sessie wordt gemeld.
4. Neem het volume op in je back-up. Het bevat de SQLite-catalogus en de wachtwoordhash. Voor een consistente bestandskopie stop je de container eerst of gebruik je de SQLite-back-upfunctie.

Bestaande zender-ID’s koppelen favorieten, de laatst beluisterde zender en ingebouwde themafamilies aan de juiste zender. Bij nieuwe zenders is de ID instelbaar tot publicatie. Persoonlijke luistervoorkeuren gaan voor de standaardinstellingen uit beheer. Een streamtest speelt rechtstreeks in de browser van de beheerder. De server haalt geen ingevoerde stream- of logo-URL op.

## Browserkwaliteit (fase 1)

Elke pull request en iedere wijziging op main doorloopt nu, naast de bestaande Node/PHP-tests, Playwright in Chromium, Firefox en WebKit. De workflow start twee geïsoleerde containers: de standaardcatalogus en een gepubliceerde testcatalogus met een verborgen zender en een uitgezet gebruikersmenu-item. De productieomgeving en de persistente catalogus worden niet gebruikt. Coolify wordt pas aangeroepen als de testjob slaagt.

Lokaal (Node 22 en Docker):

```sh
docker build -t rc045-radio .
docker run --rm -d --name radio -p 127.0.0.1:8080:80 rc045-radio
npm install --no-package-lock --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:browser
npx playwright show-report
docker rm -f radio
```

De browserfixture simuleert media-events en vaste trackinformatie; externe requests worden geblokkeerd. Dat test de echte UI, niet de beschikbaarheid van radiozenders, fysieke AirPlay/Chromecast, echte audiodecodering of de serviceworker-cache (die in deze suite bewust geblokkeerd wordt). De bestaande serviceworker-brontests blijven actief. De catalogustest wordt lokaal overgeslagen tenzij RADIO_CATALOG_TEST_URL naar een geïsoleerde gepubliceerde fixture verwijst.

De layouttests controleren horizontale overflow en overlap van de actieve equalizer met het logo, de naam of favoriet. Ze maken screenshots van de speler en instellingen in licht/donker op 1440, 1024, 768, 390 en 320 pixels. GitHub Actions publiceert het rapport, screenshots en traces bij succes of mislukking.

### Visuele referenties

De eerste screenshots zijn reviewkandidaten, geen automatisch goedgekeurde baselines. Na menselijke beoordeling kunnen referentiebeelden worden toegevoegd met `RADIO_RECORD_BASELINES=1 npm run test:browser -- --grep "layout and screenshot" --update-snapshots`. Gebruik hiervoor dezelfde Linux/Playwright-omgeving als CI. Commit uitsluitend beoordeelde PNG's uit `tests/browser/snapshots/`. Als een referentiebeeld aanwezig is, vergelijkt CI het actuele beeld daarmee (maximaal 0,5% afwijkende pixels); ontbrekende referenties worden gerapporteerd als reviewkandidaten. Versie-informatie wordt in de vergelijking gemaskeerd, zodat een nieuwe build geen vals verschil oplevert. Werk referenties uitsluitend bij bij een bewuste ontwerpwijziging.

De compacte radio-interface volgt de relevante principes van frontend-design en Taste Skill (hiërarchie, uitlijning, motion, contrast, responsive). Een volledig marketingwebsite-checker is niet rechtstreeks van toepassing. De nieuwe layoutchecks vervangen geen volledige toegankelijkheidsaudit.

### Buildversie

Onderaan het instellingenmenu staat een build-ID, afgeleid van de inhoud van de gebouwde applicatie. Dit is geen Git-commit-ID. Hij verandert bij een code- of assetwijziging en wordt niet gecachet. De productiecatalogus en persoonlijke voorkeuren maken geen deel uit van de hash. Bij een niet-beschikbare versie blijft de radio gewoon werken en staat er “Versie onbekend”.
