# RC045 Radio

De radio-app voor radio.holox.nl. GitHub Actions controleert de broncode en de PHP/Apache-container. Na geslaagde controles op main activeert de workflow Coolify met de secrets COOLIFY_WEBHOOK en COOLIFY_TOKEN.

## Zenderbeheer in Coolify

De singlepage-beheerpagina staat op `/beheer/`. Gebruik HTTPS. Bij een nieuwe installatie blijft inloggen afgesloten totdat de beheerder een wachtwoord instelt.

1. Open de RADIO-app in Coolify en voeg onder **Persistent Storage** een **Volume** toe met als bestemming `/var/lib/radio`, bijvoorbeeld met de naam `radio-beheer-data`. Gebruik hetzelfde volume bij volgende deployments. Redeploy om het te koppelen.
2. Open **Terminal** van de draaiende RADIO-app en voer `php /opt/radio/password.php` uit. Voer het nieuwe wachtwoord twee keer in. Ditzelfde commando roteert het wachtwoord en maakt eerdere beheersessies ongeldig.
3. Log in op `/beheer/`. Bewerken, dupliceren, verplaatsen en verwijderen gebeurt eerst in een lokaal concept. **Publiceren** past de hele zenderlijst en de standaardinstellingen tegelijk toe. Een gelijktijdige publicatie uit een andere sessie wordt gemeld.
4. Neem het volume op in je back-up. Het bevat de SQLite-catalogus en de wachtwoordhash. Voor een consistente bestandskopie stop je de container eerst of gebruik je de SQLite-back-upfunctie.

Bestaande zender-ID’s koppelen favorieten, de laatst beluisterde zender en ingebouwde themafamilies aan de juiste zender. Bij nieuwe zenders is de ID instelbaar tot publicatie. Persoonlijke luistervoorkeuren gaan voor de standaardinstellingen uit beheer. Een streamtest speelt rechtstreeks in de browser van de beheerder. De server haalt geen ingevoerde stream- of logo-URL op.
