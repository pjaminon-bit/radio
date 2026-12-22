# RadioDirect — back-up en herstel (7E)

## Scope en doel

De bestaande back-upfunctie blijft opt-in en draait als www-data. Standaard een snapshot elke 6 uur (uurcontrole) en 14 dagen bewaartermijn. Dit zijn instellingen, geen gegarandeerde RPO: downtime, mislukte checks of volle opslag kunnen een langere periode betekenen.

| Onderdeel | In bundel |
| --- | --- |
| Gepubliceerde catalogus, instellingen, publicatiehistorie | Ja, consistente SQLite-snapshot |
| Beheerhash, MFA en beveiligingslimieten | Ja, gevoelige gegevens |
| Cachebeleid | Ja, apart JSON |
| Afbeeldingcache, PHP-sessies, beveiligingslogboek en logretentie | Nee, bestaande uitsluiting blijft behouden |
| Umami PostgreSQL, Coolify-/Cloudflare-configuratie, DNS, secrets, images | Nee, aparte back-up nodig |
| Ongepubliceerd browserconcept en lokale luistervoorkeuren | Nee |

Bij revisie 0 levert de bijbehorende image de standaardcatalogus. Nieuwe bundels vermelden indien beschikbaar de build/versie van de image; bewaar ook de compatibele image en de operatorconfiguratie veilig. Checksums zijn geen bescherming tegen manipulatie door iemand met toegang tot de gehele bundel.

## Activeren / controleren in Coolify

1. Controleer eerst of de bestaande resource al een data- en backupvolume heeft. Behoud /var/lib/radio. Alleen indien ontbrekend: voeg een afzonderlijk persistent volume toe op /var/backups/radio. Geen tweede mount van hetzelfde volume. Stel uitsluitend de backupmap in op www-data:www-data, 0700, volgens README. Niet de live datamap wijzigen.
2. Stel RADIO_BACKUP_ENABLED=1 in als automatische backups gewenst zijn. Behoud reeds gekozen interval/retentie; anders zijn de defaults 6 en 14. Redeploy en controleer de containerlogs.
3. Voer in de vertrouwde containerterminal uit als www-data:

```sh
php /opt/radio/backup.php status-json
php /opt/radio/backup.php now
php /opt/radio/backup.php status
```

Forceer alleen een eerste/extra snapshot als dat nodig is; een gezonde bestaande planning hoeft niet gereset te worden. De status-json-uitvoer bevat geen hashes, MFA-geheimen of catalogusinhoud. ready betekent een geldige, voldoende recente snapshot op deze bestemming; automaticEnabled toont de opt-in, geen bewijs dat de achtergrondtaak daadwerkelijk loopt. missing, overdue, degraded en unavailable zijn non-zero exitcodes. Degraded betekent dat een nieuwere kandidaat is afgekeurd en een oudere geldige bundel bestaat. Alleen kandidaten tot de eerste geldige snapshot worden bij status geverifieerd; dit is geen volledige historische audit. Controleer de automatische volgende snapshot na het ingestelde interval.

## Externe kopie

Een extra Docker-volume op dezelfde host is geen bescherming tegen host- of schijfverlies. Neem alleen volledig gepubliceerde, geverifieerde radio-* bundels mee naar een afzonderlijke versleutelde back-upbestemming; sluit .partial-* uit. Gebruik de bestaande host-back-upvoorziening indien beschikbaar, geen nieuwe cloudbestemming of sleutel zonder operatorbesluit. Kopieer hele bundels; controleer op de bestemming de checksums en daarna met dezelfde applicatieversie de verify-opdracht op een private lokale kopie. Bewaar rechten 0700 voor bundelmappen en 0600 voor bestanden. Gebruik onafhankelijke externe retentie en toegang; kopieer niet naar Git/GitHub Actions of openbare opslag. Plan ook onafhankelijke PostgreSQL-back-up als Umami wordt geactiveerd.

## Offline herstelproef

1. Kies een geverifieerde bundel en noteer datum, revisie, historie-aantal en build. Gebruik een aparte herstelcontainer met een compatibele image, een leesbare private bundel en een leeg offline doelvolume op /var/restore/radio (www-data, 0700). Koppel nooit het live volume als doel.
2. Vervang BUNDEL door de echte naam; als www-data:

```sh
php /opt/radio/backup.php verify /var/backups/radio/BUNDEL
php /opt/radio/backup.php restore /var/backups/radio/BUNDEL /var/restore/radio
```

3. Start een afzonderlijke niet-publieke testcontainer met het herstelde volume op /var/lib/radio, automatische backups uit, zonder productiehooks. Controleer zender-ID's, aantallen, instellingen, publicatierevisie en historie, SEO/merk, login en MFA, beveiligingslimieten en cachebeleid. Herstelde MFA kan ouder zijn; behoud de externe toegangslaag en gebruik zo nodig de vertrouwde terminalprocedure. Controleer dat bron/actieve productie onveranderd zijn. Leg herstelduur, datum en resultaat vast; geen claims over RTO zonder gemeten test.
4. Bij mislukking: laat productie intact, gebruik een nieuw leeg doel. Werkelijk herstel pas na expliciete operatorbeslissing en succesvolle proef: stop oude productie en backup-job, bewaar oud volume, wissel naar geaccepteerd herstelvolume, start compatibele image en controleer opnieuw. Bij problemen terug naar het oude volume. Geen automatische productieoverschrijving.

## Acceptatiestatus

CI verifieert alleen wegwerpdata. Live mount, achtergrondplanning, externe kopie, productie-inhoud en werkelijke herstelproef zijn nog niet geverifieerd. Meld een ontbrekende of afgekeurde backup als infrastructuurprobleem, niet als zenderstoring. Nooit geheime backupinhoud in publieke issues opnemen.
