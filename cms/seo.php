<?php
declare(strict_types=1);
require_once __DIR__.'/branding.php';
require_once __DIR__.'/seo-editorial.php';
require_once __DIR__.'/season-schedule.php';
const SEO_PAGES = [
    '/over'=>['group'=>'','info'=>true,'label'=>'Over ons','title'=>'Over {brand}','description'=>'Ontdek {brand}, een onafhankelijk radio-overzicht voor Nederland en België, met directe luisterlinks en uitleg over de herkomst van de streams.','heading'=>'Over {brand}','text'=>"{brand} is een onafhankelijk radio-overzicht dat Nederlandse en Belgische internetradio samenbrengt in één speler. Het is geen omroep en maakt zelf geen radioprogramma’s. Je luistert naar de openbare streams van de omroepen of hun streamingproviders. De omroepen bepalen de uitzendingen, reclame en beschikbaarheid. Favorieten en luistervoorkeuren worden lokaal op je apparaat bewaard. Je hebt geen account nodig.\n\nHet zenderoverzicht onderscheidt landelijke en regionale stations, hoofd- en themakanalen en seizoensaanbod zoals carnavalsradio en kerstradio wanneer beschikbaar. Bij zenders die deze gegevens aanbieden, kun je zien welk nummer of programma er speelt. We vermelden waar beschikbaar de bijbehorende omroepbronnen bij de zenderinformatie.\n\nWil je een luistertip delen in een artikel, nieuwsbrief of met iemand anders? Een beschikbare zender heeft een eigen luisterlink die je kunt delen. Verwijs naar die pagina als je een specifiek radiostation bedoelt, of naar het overzicht voor de keuze uit meerdere zenders. Vermeldingen van stations betekenen niet dat er een samenwerking met de omroep bestaat."],
    '/contact'=>['group'=>'','info'=>true,'label'=>'Contact','title'=>'Contact en zenderproblemen | {brand}','description'=>'Meld een probleem met een radiostream, vraag een zender aan of geef als luisteraar, redactie of omroep een correctie door.','heading'=>'Contact en ondersteuning','text'=>'Werkt een zender niet, ontbreekt er een radiostation of klopt de muziekinformatie niet? Vermeld de zendernaam, de luisterlink, het tijdstip, je browser en een korte beschrijving. Stuur geen wachtwoorden of onnodige persoonsgegevens mee. Ook redacties en omroepen kunnen hier een correctie doorgeven of vragen stellen over een vermelding. Vermeld zo mogelijk een officiële bron en de betreffende luisterpagina. Gebruik hetzelfde contactpunt voor vragen over rechten of privacy.'],
    '/help'=>['group'=>'','info'=>true,'label'=>'Hulp en installeren','title'=>'Hulp bij luisteren en installeren | {brand}','description'=>'Lees hoe je radio afspeelt, favorieten gebruikt en de webapp installeert op je telefoon of computer.','heading'=>'Hulp bij luisteren','text'=>"Druk op afspelen om de gekozen zender te starten. Wissel van station via het overzicht of zoek op naam. Met het sterretje bewaar je een favoriet. Wil je de webapp installeren? Open op iPhone of iPad de site in Safari en kies Deel, Zet op beginscherm. Op Android of desktop kun je de installatieoptie van je browser gebruiken als die beschikbaar is.\n\nHoor je niets? Controleer het volume, je internetverbinding en of een andere zender wel werkt. Een omroep kan een stream tijdelijk onderbreken of geografisch beperken. Meld aanhoudende problemen via Contact. De interface kan offline openen, maar live radio vereist internet."],
    '/privacy'=>['group'=>'','info'=>true,'label'=>'Privacy','title'=>'Privacy en opslag | {brand}','description'=>'Informatie over lokale instellingen, externe verbindingen, persoonsgegevens en privacyrechten.','heading'=>'Privacy en opslag','text'=>'Lees hier hoe de radio-app lokale voorkeuren bewaart en welke externe verbindingen de app gebruikt.'],
    '/rechten'=>['group'=>'','info'=>true,'label'=>'Rechten','title'=>'Rechten en bronvermelding | {brand}','description'=>'Informatie over de herkomst van uitzendingen, zenderlogo’s, albumhoezen en artiestenfoto’s.','heading'=>'Rechten en bronvermelding','text'=>"De uitzendingen worden geleverd door de betreffende omroepen en streamingproviders. {brand} produceert de uitzendingen niet en is geen onderdeel van de aangeboden radiostations. Zendernamen, logo’s, albumhoezen en artiestenfoto’s kunnen beschermd zijn; waar beschikbaar wordt bij artiestenfoto’s een bronvermelding getoond.\n\nBen je rechthebbende en heb je een vraag over een stream of afbeelding? Neem contact op met de betreffende luisterlink en een toelichting, zodat het gebruik kan worden beoordeeld. Een vermelding op deze website houdt geen toestemming of samenwerking in."],
    '/' => [
        'group'=>'','label'=>'Alle radiozenders',
        'title'=>'Online radio luisteren – NL en België | {brand}',
        'description'=>'Luister live naar Nederlandse, Belgische en regionale radiozenders zonder app. Kies een zender of themakanaal en start de radio direct in je browser.',
        'heading'=>'Online radio luisteren',
        'text'=>'Met {brand} luister je online naar live radio uit Nederland en België. Kies een station in het zenderoverzicht en druk op afspelen. Zoek op zendernaam, bewaar favorieten en stel je eigen zendervolgorde in wanneer deze optie beschikbaar is. Naast landelijke stations vind je regionale radio en themakanalen met verschillende muziekstijlen. Voor zenders die deze informatie aanbieden zie je ook het actuele nummer, de artiest en het programma. Internetradio werkt rechtstreeks in je browser op je telefoon, tablet of computer; je hoeft geen aparte app te installeren en hebt geen FM-ontvanger nodig. Je hebt bij {brand} geen abonnement nodig om de aangeboden streams te beluisteren. De omroep kan zelf reclame uitzenden en je internetprovider kan datakosten rekenen. Als je een zender kiest, krijgt die een eigen luisteradres dat je kunt bewaren of delen. Een zender wisselen herlaadt de speler niet.'
    ],
    '/top-2000'=>[
        'group'=>'','label'=>'Top 2000','hitlist'=>['npo2'=>'NPO Radio 2'],
        'source'=>'https://www.nporadio2.nl/top2000',
        'title'=>'Top 2000 luisteren | {brand}',
        'description'=>'Luister naar de Top 2000 op NPO Radio 2. Volg de jaarlijkse aftelling live tijdens de uitzending; daarbuiten hoor je de gewone programmering.',
        'heading'=>'Top 2000 luisteren',
        'text'=>'De Top 2000 is de jaarlijkse muzieklijst van NPO Radio 2, samengesteld uit stemmen van luisteraars. De aftelling brengt pop, rock en andere muziek uit verschillende decennia samen. De editie van 2026 loopt van 25 tot en met 31 december; de omroep verzorgt de doorlopende uitzending vanuit het Top 2000 Café. Op {brand} kies je de livestream van NPO Radio 2. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/kink-1500'=>[
        'group'=>'','label'=>'KINK 1500','hitlist'=>['kink'=>'KINK'],
        'source'=>'https://kink.nl/muziek',
        'title'=>'KINK 1500 luisteren | {brand}',
        'description'=>'Luister naar de KINK 1500 op KINK. Volg de alternatieve rock- en indielijst tijdens de uitzending, of luister naar de reguliere zender.',
        'heading'=>'KINK 1500 luisteren',
        'text'=>'De KINK 1500 is een door luisteraars gekozen lijst van alternatieve muziek. Rock, indie en gitaren uit meerdere decennia komen samen in de aftelling. KINK bepaalt de uitzenddagen en de uiteindelijke volgorde. Op {brand} kies je de livestream van KINK. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/kink-album-top-1000'=>[
        'group'=>'','label'=>'KINK Album Top 1000','hitlist'=>['kink'=>'KINK'],
        'source'=>'https://kink.nl/muziek',
        'title'=>'KINK Album Top 1000 luisteren | {brand}',
        'description'=>'Volg de KINK Album Top 1000 tijdens de uitzending op KINK. Luister buiten de lijst naar de reguliere alternatieve muziekradio.',
        'heading'=>'KINK Album Top 1000 luisteren',
        'text'=>'Bij de Album Top 1000 van KINK staat het album centraal in plaats van alleen de losse hit. De lijst is onderdeel van de muzikale jaarlijsten van KINK en richt zich op albums uit de alternatieve muziek. Op {brand} kies je de livestream van KINK. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/veronica-top-3000'=>[
        'group'=>'','label'=>'Veronica Top 3000','hitlist'=>['veronica'=>'Radio Veronica'],
        'source'=>'https://www.radioveronica.nl/artikelen/bekijk-hier-de-hele-top-3000',
        'title'=>'Veronica Top 3000 luisteren | {brand}',
        'description'=>'Luister naar de Veronica Top 3000 op Radio Veronica tijdens de uitzending. Buiten de aftelling hoor je de reguliere programmering.',
        'heading'=>'Veronica Top 3000 luisteren',
        'text'=>'Radio Veronica bracht de Top 3000 in 2025 als opvolger van de Top 1000 Allertijden. De lijst draait om favoriete nummers en muzikale herinneringen uit verschillende perioden. De omroep maakt per editie bekend wanneer de aftelling te horen is. Op {brand} kies je de livestream van Radio Veronica. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/veronica-top-v-1000'=>[
        'group'=>'','label'=>'Veronica Top V-1000','hitlist'=>['veronica'=>'Radio Veronica'],
        'source'=>'https://www.radioveronica.nl/artikelen/dit-is-de-top-v-1000',
        'title'=>'Veronica Top V-1000 luisteren | {brand}',
        'description'=>'Volg de Veronica Top V-1000 op Radio Veronica tijdens de uitzending. Luister buiten de eindejaarslijst naar de reguliere zender.',
        'heading'=>'Veronica Top V-1000 luisteren',
        'text'=>'De Top V-1000 is een andere lijst dan de Top 3000 van Radio Veronica. De eindejaarslijst zet herkenbare nummers in de schijnwerpers die een andere bekende muzieklijst niet haalden. Bekijk de eigen programmering van Veronica voor de actuele editie. Op {brand} kies je de livestream van Radio Veronica. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/veronica-top-1000-80s'=>[
        'group'=>'','label'=>'Veronica Top 1000 van de 80s','hitlist'=>['veronica'=>'Radio Veronica'],
        'source'=>'https://www.radioveronica.nl/ontdek?category=Lijsten',
        'title'=>'Veronica Top 1000 van de 80s luisteren | {brand}',
        'description'=>'Luister naar de Veronica Top 1000 van de jaren 80 tijdens de speciale uitzending op Radio Veronica. Buiten de lijst hoor je de gewone radio.',
        'heading'=>'Veronica Top 1000 van de 80s luisteren',
        'text'=>'Deze decenniumlijst van Veronica brengt muziek uit de jaren tachtig samen. Het gaat om de speciale aftelling op de hoofdzender, niet om de afzonderlijke dagelijkse 80s-themastream. Op {brand} kies je de livestream van Radio Veronica. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/veronica-top-1000-90s'=>[
        'group'=>'','label'=>'Veronica Top 1000 van de 90s','hitlist'=>['veronica'=>'Radio Veronica'],
        'source'=>'https://www.radioveronica.nl/ontdek?category=Lijsten',
        'title'=>'Veronica Top 1000 van de 90s luisteren | {brand}',
        'description'=>'Volg de Veronica Top 1000 van de jaren 90 tijdens de uitzending op Radio Veronica. Buiten de lijst hoor je de gewone programmering.',
        'heading'=>'Veronica Top 1000 van de 90s luisteren',
        'text'=>'De Top 1000 van de 90s is de Radio Veronica-aftelling met muziek uit de jaren negentig. Gitaarmuziek, pop en andere herkenbare hits uit dat decennium komen tijdens de lijst voorbij. Op {brand} kies je de livestream van Radio Veronica. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/radio-10-top-4000'=>[
        'group'=>'','label'=>'Radio 10 Top 4000','hitlist'=>['radio10'=>'Radio 10'],
        'source'=>'https://www.radio10.nl/hitlijsten/top-4000',
        'title'=>'Radio 10 Top 4000 luisteren | {brand}',
        'description'=>'Luister naar de Radio 10 Top 4000 tijdens de jaarlijkse aftelling. Buiten de uitzending van de hitlijst hoor je de gewone Radio 10.',
        'heading'=>'Radio 10 Top 4000 luisteren',
        'text'=>'De Top 4000 van Radio 10 bestaat sinds 2005 en brengt duizenden nummers uit uiteenlopende muziekperiodes samen. De jaarlijkse aftelling vindt doorgaans tegen het einde van het jaar plaats. De speciale editie van 2026 liep van 27 november tot en met 24 december. Op {brand} kies je de livestream van Radio 10. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/538-party-top-1000'=>[
        'group'=>'','label'=>'538 Party Top 1000','hitlist'=>['538'=>'Radio 538'],
        'source'=>'https://www.538.nl/muziek/hitlijsten/artikelen/luister-naar-de-party-top-1000-op-radio-538',
        'title'=>'538 Party Top 1000 luisteren | {brand}',
        'description'=>'Volg de 538 Party Top 1000 tijdens de feestelijke eindejaarsuitzending op Radio 538. Buiten de lijst luister je naar de reguliere zender.',
        'heading'=>'538 Party Top 1000 luisteren',
        'text'=>'De Party Top 1000 van Radio 538 is een feestelijke aftelling richting de jaarwisseling. In 2026 programmeert de zender de lijst van 27 tot en met 31 december. De omroep bepaalt op welke uren de nummers worden uitgezonden. Op {brand} kies je de livestream van Radio 538. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/538-00s-top-1000'=>[
        'group'=>'','label'=>'538 00s Top 1000','hitlist'=>['538'=>'Radio 538'],
        'source'=>'https://www.538.nl/muziek/hitlijsten/artikelen/00s-top-1000-op-radio-538-2026',
        'title'=>'538 00s Top 1000 luisteren | {brand}',
        'description'=>'Luister naar de 538 00s Top 1000 tijdens de speciale uitzending met hits uit de jaren nul. Buiten de lijst hoor je de gewone Radio 538.',
        'heading'=>'538 00s Top 1000 luisteren',
        'text'=>'In de 00s Top 1000 zet Radio 538 de hits uit 2000 tot en met 2009 bij elkaar. De lijst is een speciale programmering naast de reguliere hits en is geen continu beschikbaar on-demand archief. Op {brand} kies je de livestream van Radio 538. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/q-top-1500'=>[
        'group'=>'','label'=>'Q-top 1500','hitlist'=>['qmusic'=>'Qmusic'],
        'source'=>'https://qmusic.nl/q-top-1500',
        'title'=>'Q-top 1500 luisteren | {brand}',
        'description'=>'Volg de Q-top 1500 op Qmusic Nederland tijdens de uitzending. Buiten de jaarlijkse hitlijst hoor je de reguliere programmering.',
        'heading'=>'Q-top 1500 luisteren',
        'text'=>'De Q-top 1500 van de Nederlandse Qmusic draait om nummers waaraan luisteraars persoonlijke herinneringen verbinden. De editie van 2026 werd in november uitgezonden. Verwar deze lijst niet met de Belgische Q-Top 1000. Op {brand} kies je de livestream van Qmusic Nederland. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/foute-1500'=>[
        'group'=>'','label'=>'Qmusic Foute 1500','hitlist'=>['qmusic'=>'Qmusic'],
        'source'=>'https://qmusic.nl/foute-1500-2026',
        'title'=>'Qmusic Foute 1500 luisteren | {brand}',
        'description'=>'Luister naar de Foute 1500 op Qmusic Nederland tijdens de speciale hitlijst. Buiten de uitzending hoor je de reguliere zender.',
        'heading'=>'Qmusic Foute 1500 luisteren',
        'text'=>'De Foute 1500 is onderdeel van de foute muziekprogrammering van Qmusic. Het gaat om herkenbare meezingers en feestelijke hits, met een speciale lijst die de zender rond de Foute Maand bekendmaakt. Op {brand} kies je de livestream van Qmusic Nederland. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/evergreen-top-1000'=>[
        'group'=>'','label'=>'Evergreen Top 1000','hitlist'=>['npo5'=>'NPO Radio 5'],
        'source'=>'https://www.nporadio5.nl/evergreen-top1000',
        'title'=>'Evergreen Top 1000 luisteren | {brand}',
        'description'=>'Volg de Evergreen Top 1000 op NPO Radio 5 tijdens de jaarlijkse uitzending. Buiten de hitlijst hoor je de gewone programmering.',
        'heading'=>'Evergreen Top 1000 luisteren',
        'text'=>'De Evergreen Top 1000 van NPO Radio 5 brengt geliefde nummers uit het brede evergreenrepertoire bij elkaar. De luisteraars stemmen op hun favorieten. De aftelling van 2026 was in november op NPO Radio 5 te horen. Op {brand} kies je de livestream van NPO Radio 5. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/sky-radio-christmas-top-50'=>[
        'group'=>'','label'=>'Sky Radio Christmas Top 50','hitlist'=>['skyradio'=>'Sky Radio'],
        'source'=>'https://www.skyradio.nl/hitlijsten/christmas-top-50',
        'title'=>'Sky Radio Christmas Top 50 luisteren | {brand}',
        'description'=>'Luister naar de Christmas Top 50 van Sky Radio tijdens de speciale kerstuitzending. Buiten de lijst hoor je de reguliere Sky Radio.',
        'heading'=>'Sky Radio Christmas Top 50 luisteren',
        'text'=>'De Christmas Top 50 van Sky Radio telt favoriete kerstliedjes af, van bekende klassiekers tot recentere kersthits. Sky Radio programmeert deze lijst op specifieke dagen en uren tijdens de kerstperiode. Op {brand} kies je de livestream van Sky Radio. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/sky-radio-valentine-top-101'=>[
        'group'=>'','label'=>'Sky Radio Valentine Top 101','hitlist'=>['skyradio'=>'Sky Radio'],
        'source'=>'https://www.skyradio.nl/over-sky-radio',
        'title'=>'Sky Radio Valentine Top 101 luisteren | {brand}',
        'description'=>'Volg de Valentine Top 101 tijdens de Valentijnsuitzending op Sky Radio. Buiten de lijst hoor je de reguliere muziekprogrammering.',
        'heading'=>'Sky Radio Valentine Top 101 luisteren',
        'text'=>'De Valentine Top 101 van Sky Radio is een lijst rond Valentijnsdag met romantische muziek en lovesongs. De datum en het aantal uitzendingen worden door de zender vastgesteld. Op {brand} kies je de livestream van Sky Radio. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/joe-top-2000'=>[
        'group'=>'','label'=>'JOE Top 2000 België','hitlist'=>['joebe'=>'JOE België'],
        'source'=>'https://joe.be/top-2000',
        'title'=>'JOE Top 2000 België luisteren | {brand}',
        'description'=>'Luister naar de Vlaamse JOE Top 2000 tijdens de uitzending op JOE België. Buiten deze Belgische hitlijst hoor je de reguliere zender.',
        'heading'=>'JOE Top 2000 België luisteren',
        'text'=>'JOE heeft in Vlaanderen een eigen Top 2000 met de favoriete platen van zijn luisteraars. Dit is niet de Top 2000 van NPO Radio 2 in Nederland. Tijdens de officiële uitzending volg je de aftelling via de Belgische JOE-hoofdzender. Op {brand} kies je de livestream van JOE België. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/qmusic-belgie-top-1000'=>[
        'group'=>'','label'=>'Qmusic België Q-Top 1000','hitlist'=>['qmusicbe'=>'Qmusic België'],
        'source'=>'https://qmusic.be/volg-hier-de-q-top-1000',
        'title'=>'Qmusic België Q-Top 1000 luisteren | {brand}',
        'description'=>'Volg de Vlaamse Q-Top 1000 op Qmusic België tijdens de uitzending. Buiten de hitlijst hoor je de gewone Belgische Qmusic.',
        'heading'=>'Qmusic België Q-Top 1000 luisteren',
        'text'=>'De Vlaamse Q-Top 1000 verzamelt de favoriete hits aller tijden van de Belgische Qmusic-luisteraars. De lijst is apart van de Q-top 1500 van Qmusic Nederland. Bekijk de Belgische zender voor de uren waarop de aftelling wordt uitgezonden. Op {brand} kies je de livestream van Qmusic België. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/radio2-belgie-top-2000'=>[
        'group'=>'','label'=>'Radio2 Top 2000 België','hitlist'=>['radio2limburg'=>'Radio 2 Limburg'],
        'source'=>'https://communicatie.vrt.be/vrt-houdt-je-warm-tijdens-het-eindejaar',
        'title'=>'Radio2 Top 2000 België luisteren | {brand}',
        'description'=>'Luister naar de Belgische Radio2 Top 2000 tijdens de uitzending van VRT Radio2. Buiten de aftelling hoor je de reguliere zender.',
        'heading'=>'Radio2 Top 2000 België luisteren',
        'text'=>'Radio2 van de VRT verzorgt een eigen Vlaamse Top 2000 rond de jaarwisseling. Deze pagina verwijst naar de Belgische Radio2-uitzending voor Limburg. De lijst en presentatie staan los van de Nederlandse NPO Radio 2 Top 2000. Op {brand} kies je de livestream van VRT Radio2. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/de-tijdloze-100'=>[
        'group'=>'','label'=>'De Tijdloze 100','hitlist'=>['tijdloze'=>'De Tijdloze'],
        'source'=>'https://communicatie.vrt.be/vrt-houdt-je-warm-tijdens-het-eindejaar',
        'title'=>'De Tijdloze 100 luisteren | {brand}',
        'description'=>'Volg De Tijdloze 100 tijdens de finale via De Tijdloze van Studio Brussel. Buiten de hitlijst hoor je de reguliere programmering.',
        'heading'=>'De Tijdloze 100 luisteren',
        'text'=>'De Tijdloze 100 brengt de favoriete tijdloze nummers van Studio Brussel-luisteraars samen. De jaarlijkse finale wordt op oudejaarsdag uitgezonden. De Tijdloze Countdown in de voorafgaande dagen is een afzonderlijk onderdeel van de programmering. Op {brand} kies je de livestream van Studio Brussel en De Tijdloze. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/nederlandstalige-top-1000'=>[
        'group'=>'','label'=>'Nederlandstalige Top 1000','hitlist'=>['sterrennl'=>'NPO Sterren NL'],
        'source'=>'https://www.nporadio5.nl/sterrennl/programmas/nederlandstalige-top-1000',
        'title'=>'Nederlandstalige Top 1000 luisteren | {brand}',
        'description'=>'Luister naar de Nederlandstalige Top 1000 tijdens de uitzending op NPO Sterren NL. Buiten de lijst hoor je de gewone programmering.',
        'heading'=>'Nederlandstalige Top 1000 luisteren',
        'text'=>'NPO Sterren NL telt duizend Nederlandstalige nummers af in de Nederlandstalige Top 1000. De lijst biedt muziek van eigen bodem uit verschillende perioden. De omroep kan de aftelling op specifieke dagen ook opnieuw uitzenden. Op {brand} kies je de livestream van NPO Sterren NL. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/willy-new-wave-100'=>[
        'group'=>'','label'=>'Willy New Wave 100','hitlist'=>['willy'=>'Willy'],
        'source'=>'https://www.willy.radio/programmas/new-wave-100',
        'title'=>'Willy New Wave 100 luisteren | {brand}',
        'description'=>'Volg de New Wave 100 tijdens de uitzending op Willy. Buiten deze Vlaamse newwavelijst hoor je de reguliere rockprogrammering.',
        'heading'=>'Willy New Wave 100 luisteren',
        'text'=>'De New Wave 100 van de Vlaamse zender Willy is een thematische lijst rond new wave. Het is een speciale muzieklijst binnen het aanbod van Willy, los van de reguliere dagelijkse rockprogrammering. Op {brand} kies je de livestream van Willy. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/nostalgie-top-3000'=>[
        'group'=>'','label'=>'Nostalgie Top 3000','hitlist'=>['playnostalgie'=>'Play Nostalgie'],
        'source'=>'https://nl.nostalgie.be/top-lijsten',
        'title'=>'Nostalgie Top 3000 luisteren | {brand}',
        'description'=>'Luister naar de Vlaamse Nostalgie Top 3000 tijdens de uitzending op Play Nostalgie. Buiten de lijst hoor je de gewone zender.',
        'heading'=>'Nostalgie Top 3000 luisteren',
        'text'=>'De Top 3000 van het Vlaamse Nostalgie brengt geliefde nummers uit meerdere decennia samen. Het is een eigen Belgische hitlijst, geen onderdeel van de Nederlandse Top 3000 van Veronica. Op {brand} kies je de livestream van Play Nostalgie. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/nostalgie-80s-90s-top-2000'=>[
        'group'=>'','label'=>'Nostalgie 80s & 90s Top 2000','hitlist'=>['playnostalgie'=>'Play Nostalgie'],
        'source'=>'https://nl.nostalgie.be/top-lijsten',
        'title'=>'Nostalgie 80s & 90s Top 2000 luisteren | {brand}',
        'description'=>'Volg de Nostalgie 80s & 90s Top 2000 tijdens de uitzending op Play Nostalgie. Buiten de lijst hoor je de gewone programmering.',
        'heading'=>'Nostalgie 80s & 90s Top 2000 luisteren',
        'text'=>'De 80s & 90s Top 2000 van Nostalgie verzamelt muziek uit de jaren tachtig en negentig. Deze decenniumlijst is een andere uitzending dan de bredere Nostalgie Top 3000. Op {brand} kies je de livestream van Play Nostalgie. Buiten de uitzendperiode hoor je de gewone programmering; eerdere edities zijn hier niet op aanvraag beschikbaar.'
    ],
    '/carnavalsradio'=>[
        'group'=>'CARNIVAL','label'=>'Carnavalsradio','evergreen'=>true,
        'title'=>'Carnavalsradio luisteren – Vastelaovend | {brand}',
        'description'=>'Luister online naar carnavalsradio uit Limburg, Brabant en België. Ontdek Vastelaovesleedjes, carnavalskrakers en feestmuziek op {brand}.',
        'heading'=>'Carnavalsradio en vastelaovend',
        'text'=>"Carnavalsmuziek klinkt in Limburg, Noord-Brabant en België op verschillende manieren. In Limburg heet carnaval ook vastelaovend: naast de bekende carnavalskrakers spelen dialectliedjes en het Limburgs Vastelaovesleedjes Konkoer (LVK) een belangrijke rol. Brabant kent eigen optochten, dweilorkesten en feestmuziek. In het Belgische Aalst horen daar onder meer de Oilsjterse carnavalsliedjes bij.\n\nCarnaval valt in 2027 op 7 tot en met 9 februari. De data verschuiven ieder jaar. Sommige radiostations zenden het hele jaar carnavalsmuziek uit; andere zijn alleen in het seizoen actief. De omroep bepaalt de uitzending. Op deze pagina staat uitsluitend het carnavalsaanbod dat op dit moment in {brand} is gepubliceerd. Buiten het seizoen blijft dit overzicht beschikbaar."
    ],
    '/carnavalsradio-limburg'=>[
        'group'=>'CARNIVAL','carnivalRegion'=>'limburg','label'=>'Carnavalsradio Limburg','evergreen'=>true,
        'title'=>'Vastelaovend radio – Carnavalsradio Limburg | {brand}',
        'description'=>'Luister naar Limburgse carnavalsmuziek, vastelaovesleedjes en vastelaovend radio. Ontdek de Limburgse carnavalszenders op {brand}.',
        'heading'=>'Limburgse carnavalsradio en vastelaovesleedjes',
        'text'=>"In Nederlands Limburg heet carnaval vaak vastelaovend. Van Maastricht en Parkstad tot Roermond en Venlo zijn er lokale dialectliedjes, optochten en eigen muzikale tradities. Het Limburgs Vastelaovesleedjes Konkoer (LVK) is een belangrijke wedstrijd voor nieuwe vastelaovesleedjes. Wie thuis, onderweg of tijdens een feestje Limburgse carnavalsmuziek wil luisteren, kan hieronder de beschikbare online zenders kiezen.\n\nL11 Alaaf en Radio Vastelaovend richten zich op Limburgse vastelaovesmuziek. De 3-kes Radio en Radio Venlostedje brengen de Venlose traditie in beeld. De luisterlijst bevat alleen de stations die op dit moment in het openbare aanbod zijn opgenomen. Sommige zenders zijn ook buiten carnaval beschikbaar. Voor Brabantse of Belgische carnavalsmuziek kies je het betreffende regio-overzicht. De omroep bepaalt welke nummers er spelen en wanneer de uitzending beschikbaar is."
    ],
    '/carnavalsradio-brabant'=>[
        'group'=>'CARNIVAL','carnivalRegion'=>'brabant','label'=>'Carnavalsradio Brabant','evergreen'=>true,
        'title'=>'Carnavalsradio Brabant luisteren | {brand}',
        'description'=>'Ontdek Brabantse carnavalsradio, feestmuziek en carnavalsliedjes uit Noord-Brabant. Luister online naar beschikbare zenders op {brand}.',
        'heading'=>'Brabantse carnavalsmuziek en carnavalsradio',
        'text'=>"Carnaval in Noord-Brabant kent veel lokale feesttradities. Tijdens de feestdagen veranderen plaatsnamen, zoals Prinsenbeek in Boemeldonck en Den Bosch in Oeteldonk. Dweilorkesten, meezingers en lokale carnavalskrakers horen bij die cultuur. De muziek en de plaatselijke tradities verschillen per dorp en stad.\n\nDit overzicht verzamelt de gepubliceerde Brabantse carnavalszenders, zoals CV ZAK Carnaval Radio uit Boemeldonck en Carnaval Radio Schuimkoppen wanneer deze beschikbaar zijn. Kies een station om de live-uitzending te starten. Buiten de carnavalsperiode kan het aanbod kleiner of leeg zijn. De pagina blijft bereikbaar, zodat je het Brabantse aanbod later opnieuw kunt bekijken. Zoek je Limburgse vastelaovesleedjes of Belgische ambiancemuziek, gebruik dan de andere regio-overzichten."
    ],
    '/carnavalsradio-belgie'=>[
        'group'=>'CARNIVAL','carnivalRegion'=>'belgie','label'=>'Carnavalsradio België','evergreen'=>true,
        'title'=>'Carnavalsradio België – Aalst en Ninove | {brand}',
        'description'=>'Luister naar Belgische carnavalsradio en Vlaamse ambiancemuziek. Ontdek carnavalsliedjes uit Aalst (Oilsjt), Ninove en andere Belgische steden.',
        'heading'=>'Belgische carnavalsradio en Vlaamse carnavalsmuziek',
        'text'=>"In België hebben carnavalssteden hun eigen muzikale identiteit. In Aalst (Oilsjt) maken dialectliedjes deel uit van de feestcultuur, terwijl Ninove eveneens een eigen carnavalstraditie heeft. De Belgische radiozenders in dit overzicht onderscheiden zich van de Brabantse en Nederlands-Limburgse carnavalsradio.\n\nAjoinMusic, Oilsjt Mjoezik en Radio Kamiel zijn voorbeelden van Aalsterse carnavalsradio; ENKAAVEE is verbonden met Ninove. Kies hieronder uit de op dit moment gepubliceerde zenders om de live-uitzending te beluisteren. De beschikbare streams kunnen per seizoen veranderen. Ook Belgische zenders uit de provincie Limburg horen bij dit Belgische overzicht. De regionale links maken het mogelijk om andere carnavalsmuziek te ontdekken."
    ],
    '/kerstradio'=>[
        'group'=>'CHRISTMAS','label'=>'Kerstradio',
        'title'=>'Kerstradio luisteren – Live kerstmuziek | {brand}',
        'description'=>'Ontdek Nederlandse en Belgische kerstzenders op één plek. Luister online naar kerstmuziek, kerstklassiekers en feestelijke radio.',
        'heading'=>'Kerstradio en kerstzenders luisteren',
        'text'=>'Zin in kerstmuziek tijdens het werk, het versieren van de kerstboom of een gezellige avond thuis? In het tabblad Kerst van {brand} vind je de beschikbare Nederlandse en Belgische kerstzenders. Kies een zender voor kerstklassiekers en feestelijke muziek. De programmering en beschikbaarheid worden bepaald door de omroepen en kunnen per seizoen veranderen. Heb je het tabblad Kerst verborgen, dan kun je het in je persoonlijke instellingen weer inschakelen zolang kerstzenders beschikbaar zijn. De zenderlijst toont alleen de kerstkanalen die momenteel zijn gepubliceerd; gewone radio blijft bereikbaar via NL en BE.'
    ],
    '/nederlandse-radio'=>[
        'group'=>'NL','label'=>'Nederlandse radio',
        'title'=>'Nederlandse radio online luisteren | {brand}',
        'description'=>'Luister online naar landelijke Nederlandse radiozenders. Ontdek muziek, nieuws, sport en themaradio in één overzichtelijke speler.',
        'heading'=>'Nederlandse radiozenders online luisteren',
        'text'=>'In het tabblad NL van {brand} staan landelijke Nederlandse radiostations en hun beschikbare themakanalen. Wissel tussen muziek, nieuws, sport en talkradio zonder een aparte app voor elke omroep te openen. Zoek een station op naam of ontdek de muziekkanalen bij een zender. Je vindt regionale Nederlandse radio onder Regionale zenders in het tabblad NL. De uitzendingen komen rechtstreeks van de zenders of hun streamingproviders. Via de muziekstijl-overzichten kun je bovendien landgrenzen oversteken, bijvoorbeeld om rock- of dancekanalen te vergelijken.'
    ],
    '/belgische-radio'=>[
        'group'=>'BE','label'=>'Belgische radio',
        'title'=>'Belgische radio luisteren | Vlaamse radio live | {brand}',
        'description'=>'Luister naar Belgische en Vlaamse radiozenders via internet. Ontdek beschikbare muziekzenders, nieuws en themakanalen.',
        'heading'=>'Belgische en Vlaamse radio luisteren',
        'text'=>'Via het tabblad BE van {brand} luister je naar beschikbare Belgische radiozenders, waaronder Vlaamse stations met muziek, nieuws en actualiteit. Zoek op de naam van je favoriete zender en start de livestream in je browser. Zo kun je ook buiten België naar een station luisteren wanneer de omroep de stream op jouw locatie beschikbaar stelt. Gebruik favorieten om je vertrouwde stations snel terug te vinden. Nederlandse en Belgische versies van een station hebben elk een eigen luisterpagina, zodat je de juiste uitzending kunt kiezen.'
    ],
    '/regionale-radio'=>[
        'group'=>'LOCAL_NL','label'=>'Regionale radio',
        'title'=>'Regionale radio – Lokale zenders luisteren | {brand}',
        'description'=>'Ontdek regionale Nederlandse radiozenders. Luister online naar muziek, regionaal nieuws en programma’s uit verschillende provincies.',
        'heading'=>'Regionale Nederlandse radio luisteren',
        'text'=>'In het tabblad NL van {brand} kun je de groep Regionale zenders uitklappen om regionale Nederlandse radiozenders te ontdekken. Luister naar nieuws uit de regio, lokale programma’s en muziek, ook wanneer je buiten het normale FM-bereik bent. Zoek naar een omroep in het overzicht of bewaar een zender als favoriet. Voor landelijke zenders kun je terecht bij Nederlandse radio. Zoek ook op de provincienaam om de beschikbare regionale stations te vinden; in Zuid-Holland zijn bijvoorbeeld afzonderlijke regionale uitzendingen mogelijk.'
    ],
    '/jaren-80-radio'=>[
        'group'=>'','genre'=>'jaren-80-radio','label'=>'Jaren 80 radio',
        'title'=>'Jaren 80 muziek online luisteren | {brand}',
        'description'=>'Herbeleef de muziek van de jaren tachtig met radiozenders die dit decennium in hun aanbod hebben.',
        'heading'=>'Jaren 80 muziek online luisteren',
        'text'=>'Van de pophits en synthesizers uit de jaren tachtig tot rock uit die periode: {brand} brengt zenders met muziek uit dat decennium bij elkaar. Sommige kanalen combineren de jaren 80 met andere decennia. Vergelijk een algemeen jaren 80-kanaal met de rockselectie van KINK of de combinatie van Nederlandse muziek uit de jaren zeventig en tachtig. Het zijn afzonderlijke streams, geen afspeellijsten op aanvraag.'
    ],
    '/jaren-90-radio'=>[
        'group'=>'','genre'=>'jaren-90-radio','label'=>'Jaren 90 radio',
        'title'=>'Jaren 90 muziek online luisteren | {brand}',
        'description'=>'Luister naar radiozenders met muziek uit de jaren negentig, van pop tot rock en dance.',
        'heading'=>'Jaren 90 muziek online luisteren',
        'text'=>'Ontdek bij {brand} kanalen die zich richten op de jaren negentig of deze periode combineren met de jaren 2000. De zenders bepalen zelf welke nummers en muziekstijlen worden uitgezonden. Kies tussen een breed hitskanaal en een specifiek rockkanaal. Bij gemengde decenniumzenders hoor je ook muziek uit de jaren nul.'
    ],
    '/jaren-2000-radio'=>[
        'group'=>'','genre'=>'jaren-2000-radio','label'=>'Jaren 2000 radio',
        'title'=>'Muziek uit de jaren 2000 luisteren | {brand}',
        'description'=>'Ontdek online radio met muziek uit de jaren nul en gecombineerde 90s- en 00s-kanalen.',
        'heading'=>'Muziek uit de jaren 2000 luisteren',
        'text'=>'Voor liefhebbers van muziek uit 2000 tot en met 2009 staan bij {brand} zenders met de jaren nul in hun aanbod. Kies een kanaal voor de 00s of een combinatie met de jaren negentig. Vergelijk een kanaal dat alleen op de jaren nul is gericht met een kanaal dat ook de jaren negentig omvat. Bewaar je voorkeur als favoriet.'
    ],
    '/rock-radio'=>[
        'group'=>'','genre'=>'rock-radio','label'=>'Rockradio',
        'title'=>'Rockradio online luisteren | {brand}',
        'description'=>'Luister naar rockradio, classic rock, alternatieve rock en stevige rockmuziek.',
        'heading'=>'Rockradio online luisteren',
        'text'=>'Bij {brand} vind je rockgerichte zenders en themakanalen. Wissel tussen classic rock, alternatieve muziek en stevigere rock; het precieze aanbod verschilt per kanaal. Voor klassieke rock, alternatieve muziek of muziek uit een specifiek decennium kun je verschillende kanalen vergelijken. Kijk bij de zenderpagina voor verwante stations.'
    ],
    '/dance-radio'=>[
        'group'=>'','genre'=>'dance-radio','label'=>'Dance radio',
        'title'=>'Dance radio online luisteren | {brand}',
        'description'=>'Luister online naar dance, elektronische muziek en dj-mixen. Ontdek Nederlandse en Belgische dancezenders en themakanalen op {brand}.',
        'heading'=>'Dance radio online luisteren',
        'text'=>'Van elektronische muziek tot doorlopende dj-mixen: kies een dancekanaal uit het overzicht van {brand}. De zenders bieden verschillende stijlen en bepalen zelf hun programmering. Vergelijk de afzonderlijke themastreams en dj-mixkanalen met de landelijke dancezenders. Via favorieten wissel je later gemakkelijk terug.'
    ],
    '/klassieke-radio'=>[
        'group'=>'','genre'=>'klassieke-radio','label'=>'Klassieke muziek',
        'title'=>'Klassieke muziek via radio luisteren | {brand}',
        'description'=>'Luister naar klassieke muziek via Nederlandse en Belgische internetradio.',
        'heading'=>'Klassieke muziek via radio luisteren',
        'text'=>'Ontdek bij {brand} zenders met klassieke muziek in hun programmering, van orkestwerken tot kamermuziek. Welke componisten en uitvoeringen te horen zijn verschilt per uitzending. Vergelijk de beschikbare Nederlandse en Vlaamse zenders. Het programma en de uitvoeringen worden door de omroep gekozen.'
    ],
    '/nederlandstalige-radio'=>[
        'group'=>'','genre'=>'nederlandstalige-radio','label'=>'Nederlandstalige muziek',
        'title'=>'Nederlandstalige radio online luisteren | {brand}',
        'description'=>'Ontdek radiozenders met Nederlandstalige muziek en muziek van Nederlandse artiesten.',
        'heading'=>'Nederlandstalige radio online luisteren',
        'text'=>'Van Nederlandstalige hits tot muziek van eigen bodem: bij {brand} vind je zenders die hier aandacht aan besteden. Niet iedere uitzending bestaat uitsluitend uit Nederlandstalige nummers. Kies een algemeen kanaal of een specifieke feest- of non-stopstream. Muziek van eigen bodem is niet noodzakelijk altijd Nederlandstalig.'
    ],
    '/non-stop-radio'=>[
        'group'=>'','genre'=>'non-stop-radio','label'=>'Non-stop radio',
        'title'=>'Non-stop radio online luisteren | {brand}',
        'description'=>'Luister naar doorlopende muziek via non-stop themakanalen van verschillende radiozenders.',
        'heading'=>'Non-stop radio online luisteren',
        'text'=>'Kies bij {brand} een kanaal met non-stop muziek voor tijdens het werken, onderweg of thuis. Ook op non-stopkanalen kunnen jingles, reclame of andere onderbrekingen voorkomen. De afzonderlijke themastreams staan naast de reguliere radiozenders met dj-programma’s. Non-stop betekent niet automatisch reclamevrij.'
    ],
    '/jazz-soul-radio'=>[
        'group'=>'','genre'=>'jazz-soul-radio','label'=>'Jazz en soul',
        'title'=>'Jazz, soul en groove radio luisteren | {brand}',
        'description'=>'Luister online naar jazz, soul en groove. Ontdek Nederlandse en Belgische radiozenders en themakanalen met deze muziekstijlen.',
        'heading'=>'Jazz, soul en groove radio luisteren',
        'text'=>'Bij {brand} zijn er voor jazz, soul en groove gespecialiseerde zenders en themakanalen. Kies een station dat bij je smaak past; de muziekselectie varieert per kanaal. Vergelijk kanalen die soul, jazz of groove combineren. De precieze mix verschilt per zender.'
    ],
    '/feest-radio'=>[
        'group'=>'','genre'=>'feest-radio','label'=>'Feestradio',
        'title'=>'Feestmuziek online luisteren | {brand}',
        'description'=>'Luister naar feestmuziek, meezingers en vrolijke hits. Ontdek Nederlandse en Belgische feestzenders en themakanalen op {brand}.',
        'heading'=>'Feestmuziek online luisteren',
        'text'=>'Zet muziek aan voor een feestje of een gezellige avond. Bij {brand} vind je kanalen met feestmuziek en herkenbare hits; de zender bepaalt de afspeellijst. Kies een feestkanaal of een zender met meezingers; voor kerst zijn er afzonderlijke seizoenszenders wanneer die beschikbaar zijn.'
    ],
    '/relax-radio'=>[
        'group'=>'','genre'=>'relax-radio','label'=>'Ontspannende muziek',
        'title'=>'Relax radio online luisteren | {brand}',
        'description'=>'Luister naar radiozenders met rustige muziek, easy listening en love songs.',
        'heading'=>'Relax radio online luisteren',
        'text'=>'Ontdek bij {brand} kanalen met een ontspannen muziekkeuze, bijvoorbeeld voor thuis of tijdens rustige werkzaamheden. De uitzendingen variëren per zender. Vergelijk love songs, rustige muziek en easy listening. Het actuele nummer is zichtbaar wanneer de aanbieder trackinformatie levert.'
    ],
    '/nieuws-radio'=>[
        'group'=>'','genre'=>'nieuws-radio','label'=>'Nieuwsradio',
        'title'=>'Nieuwsradio live luisteren | {brand}',
        'description'=>'Luister online naar Nederlandse en Vlaamse radio met nieuws, actualiteit en gesprekken.',
        'heading'=>'Nieuwsradio live luisteren',
        'text'=>'Volg via {brand} nieuws, interviews en achtergrondinformatie van zenders met actualiteit in hun programmering. De redactionele inhoud en uitzendtijden worden bepaald door de omroepen. Vergelijk Nederlandse en Vlaamse nieuwsuitzendingen. De live-uitzending is geen podcast of terugluisterarchief.'
    ],
    '/kinder-radio'=>[
        'group'=>'','genre'=>'kinder-radio','label'=>'Kinderradio',
        'title'=>'Kinderradio online luisteren | {brand}',
        'description'=>'Luister online naar kinderradio met liedjes en muziek voor kinderen. Ontdek de beschikbare Nederlandse en Belgische kinderzenders.',
        'heading'=>'Kinderradio online luisteren',
        'text'=>'Kies bij {brand} een radiokanaal met kindermuziek of hits voor jonge luisteraars. Ouders kunnen samen met hun kinderen bepalen welke zender bij hen past. Start een beschikbare stream rechtstreeks in de speler. Ouders bepalen zelf welke muziek of uitzending geschikt is.'
    ]
];
// Reviewed defaults tied to the existing catalog ID and name; CMS overrides may be empty.
const SEO_GENRE_DEFAULTS = [
    '1007080'=>['100% NL 70s & 80s',['jaren-80-radio','nederlandstalige-radio']],
    '1009000'=>['100% NL 90s & 00s',['jaren-90-radio','jaren-2000-radio','nederlandstalige-radio']],
    'kink80s'=>['KINK 80\'s',['jaren-80-radio','rock-radio']],
    'radio1080s'=>['Radio 10 80\'s Hits',['jaren-80-radio']],
    'kink90s'=>['KINK 90\'s',['jaren-90-radio','rock-radio']],
    'radio1090s'=>['Radio 10 90\'s Hits',['jaren-90-radio']],
    '53890s'=>['538 90\'s',['jaren-90-radio']],
    'q90s00s'=>['Qmusic 90s & 00s',['jaren-90-radio','jaren-2000-radio']],
    'dejarennul'=>['De Jaren Nul',['jaren-2000-radio']],
    'slam00s'=>['SLAM! 00\'s',['jaren-2000-radio']],
    'arrow'=>['Arrow Classic Rock',['rock-radio']],
    'kink'=>['KINK',['rock-radio']],
    'kinkdistortion'=>['KINK Distortion',['rock-radio']],
    'willy'=>['Willy',['rock-radio']],
    'slam'=>['SLAM!',['dance-radio']],
    '538dance'=>['538 Dance Department',['dance-radio']],
    'slammix'=>['SLAM! MixMarathon',['dance-radio']],
    'slamboom'=>['SLAM! The Boom Room',['dance-radio']],
    '538ibiza'=>['538 Ibiza',['dance-radio']],
    'untz'=>['UNTZ',['dance-radio']],
    'npoklassiek'=>['NPO Klassiek',['klassieke-radio']],
    'klara'=>['Klara',['klassieke-radio']],
    'classicnl'=>['classicnl',['klassieke-radio']],
    '100nl'=>['100% NL',['nederlandstalige-radio']],
    'sterrennl'=>['NPO Sterren NL',['nederlandstalige-radio']],
    'radionl'=>['RADIONL',['nederlandstalige-radio']],
    'noordzee'=>['Radio Noordzee',['nederlandstalige-radio']],
    '100feest'=>['100% NL Feest',['nederlandstalige-radio','feest-radio']],
    '100nonstop'=>['100% NL Non-Stop',['nederlandstalige-radio','non-stop-radio']],
    'radio10nonstop'=>['Radio 10 Non-Stop',['non-stop-radio']],
    'qnonstop'=>['Qmusic Non-Stop',['non-stop-radio']],
    '538nonstop'=>['538 Non-Stop',['non-stop-radio']],
    'slamnonstop'=>['SLAM! Non Stop',['non-stop-radio']],
    'veronicanonstop'=>['Radio Veronica Non-Stop',['non-stop-radio']],
    'sublime'=>['Sublime',['jazz-soul-radio']],
    'radio10soul'=>['Radio 10 Soul & Jazz',['jazz-soul-radio']],
    'pinguingroove'=>['Pinguin Groove',['jazz-soul-radio']],
    '538party'=>['538 Party',['feest-radio']],
    'qfouteuur'=>['Qmusic Het Foute Uur',['feest-radio']],
    'radio2relax'=>['Radio 2 Relax',['relax-radio']],
    'qeasynl'=>['Qmusic Easy',['relax-radio']],
    'skylovesongs'=>['Sky Radio Love Songs',['relax-radio']],
    'npo1'=>['NPO Radio 1',['nieuws-radio']],
    'bnr'=>['BNR Nieuwsradio',['nieuws-radio']],
    'vrt1'=>['VRT Radio 1',['nieuws-radio']],
    'eftelingkids'=>['Efteling Kids Radio',['kinder-radio']],
    'ketnethits'=>['Ketnet Hits',['kinder-radio']]
];
function seoGenreLabels(): array {
    $labels=[];
    foreach (SEO_PAGES as $page) if (isset($page['genre'])) $labels[$page['genre']]=$page['label'];
    return $labels;
}
function seoStationGenres(array $station): array {
    if (isset($station['genres'])) return $station['genres'];
    $default=SEO_GENRE_DEFAULTS[$station['id']] ?? null;
    return $default && $default[0]===$station['name'] ? $default[1] : [];
}
const SEO_LIMITS = ['title'=>160,'description'=>400,'heading'=>160,'text'=>4000];
function seoEscape(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

const RADIO_HITLIST_DEFAULT_PROMOTIONS = [
    '/top-2000'=>['mode'=>'auto','start'=>'2026-12-25','end'=>'2026-12-31'],
    '/538-party-top-1000'=>['mode'=>'auto','start'=>'2026-12-27','end'=>'2026-12-31'],
    '/de-tijdloze-100'=>['mode'=>'auto','start'=>'2026-12-31','end'=>'2026-12-31']
];
function radioHitlistPromotion(array $settings,string $path): array {
    return $settings['hitlistPromotions'][$path] ?? RADIO_HITLIST_DEFAULT_PROMOTIONS[$path] ?? ['mode'=>'off','start'=>'','end'=>''];
}
function radioValidHitlistPromotion(mixed $value): bool {
    if (!is_array($value) || count($value)!==3 || !in_array($value['mode']??null,['off','on','auto'],true)) return false;
    $start=$value['start']??null; $end=$value['end']??null;
    return ($value['mode']!=='auto' && $start==='' && $end==='') ||
        radioValidChristmasSchedule(['start'=>$start,'end'=>$end]);
}
function radioHitlistPromotionActive(array $settings,string $path,?DateTimeImmutable $now=null): bool {
    $plan=radioHitlistPromotion($settings,$path);
    if (!radioValidHitlistPromotion($plan)) return false;
    if ($plan['mode']==='on') return true;
    if ($plan['mode']!=='auto') return false;
    $zone=new DateTimeZone('Europe/Amsterdam');
    $today=($now??new DateTimeImmutable('now',$zone))->setTimezone($zone)->format('Y-m-d');
    return $today>=$plan['start'] && $today<=$plan['end'];
}
// Public data contains only visible destinations and plain labels, never CMS settings.
function seoHitlistLinks(array $pages,string $path): array {
    $links=[];
    if ($path==='/') {
        foreach ($pages as $url=>$page) if (!empty($page['hitlistActive'])) {
            $links[]=['href'=>$url,'label'=>$page['label'].' luisteren? Klik hier!','directory'=>true];
        }
    } elseif (isset($pages[$path]['hitlist'])) {
        foreach ($pages[$path]['stations'] as $station) {
            $links[]=['href'=>seoStationPath($station),'label'=>'Luister live naar '.$station['name'],'directory'=>false];
        }
    }
    return $links;
}
function seoHitlistBanner(array $links): string {
    $html='<nav id="radioHitlistBanner" class="radio-hitlist-banner" aria-label="Hitlijsten luisteren"'.(!$links?' hidden':'').'>';
    foreach ($links as $link) $html.='<a href="'.seoEscape($link['href']).'"'.($link['directory']?' data-seo-directory=""':'').'>'.seoEscape($link['label']).'</a>';
    return $html.'</nav>';
}

function seoPages(array $catalog,?DateTimeImmutable $now=null): array {
    $brand=radioBrand($catalog);
    $pages = SEO_PAGES;
    $christmasAvailable=radioChristmasAvailable($catalog['settings'],$now);
    $stations = array_filter($catalog['stations'], fn($s)=>radioCarnivalStationAvailable($s,$catalog['settings'],$now) && (empty($s['christmas']) || $christmasAvailable));
    foreach ($pages as $path=>&$page) {
        $group=$page['group'];
        $page['stations']=array_values(array_filter($stations,fn($s)=>
            $group==='' || ($group==='CARNIVAL' ? !empty($s['carnival']) && radioCarnivalStationAvailable($s,$catalog['settings'],$now) :
                ($group==='CHRISTMAS' ? !empty($s['christmas']) : empty($s['christmas']) && empty($s['carnival']) && $s['country']===$group))));
        if (isset($page['carnivalRegion'])) $page['stations']=array_values(array_filter($page['stations'],fn($s)=>radioCarnivalRegion($s)===$page['carnivalRegion']));
        if (!empty($page['info'])) $page['stations']=[];
        if (isset($page['hitlist'])) {
            $page['stations']=array_values(array_filter($page['stations'],fn($s)=>($page['hitlist'][$s['id']]??null)===$s['name']));
            if (!$page['stations']) { unset($pages[$path]); continue; }
            $page['hitlistActive']=radioHitlistPromotionActive($catalog['settings'],$path,$now);
        }
        if (isset($page['genre'])) $page['stations']=array_values(array_filter($page['stations'],fn($s)=>empty($s['christmas']) && empty($s['carnival']) && in_array($page['genre'],seoStationGenres($s),true)));
        if (empty($page['evergreen']) && ($group!=='' || isset($page['genre'])) && !$page['stations']) { unset($pages[$path]); continue; }
        foreach (SEO_LIMITS as $field=>$limit) {
            $value=$catalog['settings']['seo'][$path][$field] ?? $page[$field];
            if ($field==='title' && !isset($catalog['settings']['seo'][$path][$field]) && $path==='/' && $brand['homeTitle']!=='') $value=$brand['homeTitle'];
            // Keep explicit editor copy; migrate only the former default title suffix.
            if ($field==='title' && str_ends_with($value,' | radio.')) $value=substr($value,0,-9).' | {brand}';
            $page[$field]=brandText($value,$brand);
        }
    }
    unset($page);
    return $pages;
}
// Editorial defaults tied to stable IDs AND original names; a repurposed
// station never inherits another broadcaster's editorial description.
// Sources: nporadio2.nl/over-npo-radio-2, 538.nl/over-538,
// qmusic.nl/top40, skyradio.nl/zenders/sky-radio.
const SEO_STATION_DEFAULTS = [
    'npo2'=>['NPO Radio 2','NPO Radio 2 combineert popmuziek uit verschillende perioden met aandacht voor Nederlandse muziek en actualiteit. De Top 2000 is een van de bekende muzieklijsten van deze publieke zender.'],
    '538'=>['Radio 538','Radio 538 richt zich op hits en dj-programma’s. De zender heeft een eigen hitlijst, de 538 TOP 50, en biedt daarnaast afzonderlijke themakanalen.'],
    'qmusic'=>['Qmusic','Qmusic brengt populaire muziek en programma’s van radio-dj’s. De Nederlandse zender is onder meer bekend van de Nederlandse Top 40 en het Foute Uur.'],
    'skyradio'=>['Sky Radio','Sky Radio draait doorlopend muziek. Het station heeft daarnaast afzonderlijke muziekkanalen voor verschillende luistermomenten.'],
    // vrt.be/nl/ons-aanbod/studio-brussel
    'stubru'=>['Studio Brussel','Studio Brussel is een Vlaamse muziekzender van VRT. Naast rock, hiphop, dance en alternatieve pop besteedt de zender aandacht aan festivals en nieuw Belgisch muziektalent, bijvoorbeeld met De Nieuwe Lichting.'],
    // Catalogusnamen, bestaande genregroepen en provincies; zie README voor broncontrole.
    'npo1'=>['NPO Radio 1','NPO Radio 1 legt de nadruk op journalistiek en actualiteit. Kies deze publieke zender voor nieuws, gesprekken en achtergronden.'],
    '3fm'=>['NPO 3FM','NPO 3FM geeft nieuwe popmuziek en opkomende artiesten een podium. De publieke popzender besteedt ook aandacht aan live muziek en festivals.'],
    'npo5'=>['NPO Radio 5','NPO Radio 5 richt zich op luisteraars die zijn opgegroeid met popmuziek uit de jaren zestig, zeventig en tachtig. Het is een van de landelijke publieke radiozenders.'],
    'funx'=>['NPO FunX','FunX richt zich op een jong en divers publiek en de muziekcultuur van de grote stad.'],
    'joenl'=>['JOE Nederland','JOE Nederland richt zich op herkenbare pophits uit de jaren zeventig, tachtig en negentig. Dit is de Nederlandse uitzending, niet de Belgische JOE.'],
    'bnr'=>['BNR Nieuwsradio','BNR Nieuwsradio is een keuze voor wie vooral nieuws en actualiteit wil volgen in plaats van een doorlopend muziekkanaal.'],
    'veronica'=>['Radio Veronica','Radio Veronica heeft een eigen landelijke livestream en afzonderlijke themakanalen. Voor een doorlopende muziekselectie staat ook Radio Veronica Non-Stop in het overzicht.'],
    'radio10'=>['Radio 10','Radio 10 kiest hits uit uiteenlopende muziekperiodes. De zender is bekend van muzieklijsten zoals de Top 4000.'],
    '100nl'=>['100% NL','100% NL biedt muziek van eigen bodem. In het overzicht staan ook de aparte feest-, non-stop- en decenniumkanalen van 100% NL.'],
    'kink'=>['KINK','KINK is een rockgerichte zender. Wie een specifieke periode zoekt, kan daarnaast kiezen uit KINK 80’s, KINK 90’s en KINK Distortion.'],
    'slam'=>['SLAM!','SLAM! is een dancegerichte radiozender met verschillende digitale muziekkanalen, waaronder MixMarathon en The Boom Room.'],
    'arrow'=>['Arrow Classic Rock','Arrow Classic Rock is gericht op classic rock. Vergelijk dit station met de andere rockkanalen in het overzicht.'],
    'tijdloze'=>['De Tijdloze','De Tijdloze is een digitale zender van Studio Brussel. Het is een afzonderlijke livestream naast de gewone Studio Brussel-uitzending.'],
    'mnm'=>['MNM','MNM is een Vlaamse radiozender van VRT met muziek en programma’s voor een jong publiek. MNM Hits staat als afzonderlijk kanaal in het aanbod.'],
    'qmusicbe'=>['Qmusic België','Dit is de Belgische uitzending van Qmusic. De Nederlandse Qmusic en haar themakanalen zijn afzonderlijk opgenomen in het overzicht.'],
    'willy'=>['Willy','Willy is opgenomen bij de Belgische rockzenders. Vergelijk het Vlaamse station met andere rockradio in de selectie.'],
    'klara'=>['Klara','Klara is de klassieke muziekzender van VRT. De zender biedt muziek van uiteenlopende componisten en uitvoerders.'],
    'vrt1'=>['VRT Radio 1','VRT Radio 1 is de Vlaamse publieke radiozender voor nieuws en actualiteit. Het station is niet hetzelfde als het Nederlandse NPO Radio 1.'],
    'radio2limburg'=>['Radio 2 Limburg','Radio 2 Limburg is de Limburgse regionale uitzending van de Vlaamse VRT Radio2. Het gaat om Belgisch Limburg, niet om de Nederlandse zender L1 Radio.'],
    'mnmhits'=>['MNM Hits','MNM Hits is het afzonderlijke digitale hitskanaal van MNM. Kies dit station wanneer je specifiek de muziekstream wilt beluisteren.'],
    'dejarennul'=>['De Jaren Nul','De Jaren Nul draait om muziek uit het eerste decennium van deze eeuw. Dit Vlaamse kanaal staat ook tussen de jaren 2000-zenders.'],
    'bruut'=>['Bruut','Bruut is een afzonderlijke digitale muziekstream van Studio Brussel. Je vindt de andere Studio Brussel-kanalen eveneens in het Belgische overzicht.'],
    'untz'=>['UNTZ','UNTZ is een digitale muziekstream van Studio Brussel, opgenomen in de selectie voor dance en elektronische muziek.'],
    'vuurland'=>['Vuurland','Vuurland is een digitale muziekstream die voortkomt uit het gelijknamige programma van Studio Brussel. Het kanaal is een aparte keuze naast De Tijdloze, Bruut en UNTZ.'],
    'radio2relax'=>['Radio 2 Relax','Radio 2 Relax is de Belgische keuze voor een rustiger luistermoment. Het kanaal staat bij de ontspannende muziek.'],
    'ketnethits'=>['Ketnet Hits','Ketnet Hits is een digitaal VRT-kanaal met hits voor jonge luisteraars. Het staat ook in het overzicht Kinderradio.'],
    'joebe'=>['JOE België','JOE België is de Vlaamse uitzending van JOE. De omroep biedt onder meer muzieklijsten rond de jaren zeventig, tachtig en negentig.'],
    'npoklassiek'=>['NPO Klassiek','NPO Klassiek is de landelijke klassieke muziekzender van de publieke omroep. Het is een keuze voor zowel beginnende als ervaren liefhebbers.'],
    'npoblend'=>['NPO BLEND','NPO BLEND combineert onder meer R&B, afro, soul en hiphop met muziek uit eerdere decennia.'],
    'sterrennl'=>['NPO Sterren NL','NPO Sterren NL is het Nederlandstalige muziekkanaal dat verbonden is aan NPO Radio 5. Het is opgenomen in de selectie Nederlandstalige radio.'],
    'noordzee'=>['Radio Noordzee','Radio Noordzee staat in het Nederlandse overzicht bij zenders met Nederlandstalige muziek. Verwar dit station niet met het Belgische Kerstradio Noordzee.'],
    'sublime'=>['Sublime','Sublime staat in de selectie jazz, soul en groove. Kies de zender voor een andere muziekstijl dan de algemene popkanalen.'],
    'gpradio'=>['GPR Sportradio','GPR Sportradio, voorheen Grand Prix Radio, biedt sportnieuws, analyses, muziek en verslaggeving. Formule 1 blijft onderdeel van de bredere sportprogrammering.'],
    'kink80s'=>['KINK 80\'s','KINK 80’s brengt de rockselectie van KINK samen rond de jaren tachtig. Ook KINK 90’s en andere decenniumkanalen zijn beschikbaar.'],
    'kink90s'=>['KINK 90\'s','KINK 90’s is het KINK-kanaal voor rock uit de jaren negentig. Vergelijk het met de algemene KINK-uitzending of KINK 80’s.'],
    'kinkdistortion'=>['KINK Distortion','KINK Distortion is een afzonderlijk themakanaal van KINK in het rockoverzicht.'],
    'radio1080s'=>['Radio 10 80\'s Hits','Radio 10 80’s Hits is de themastream voor de hits uit de jaren tachtig. Het algemene Radio 10-kanaal staat ernaast in het overzicht.'],
    'radio1090s'=>['Radio 10 90\'s Hits','Radio 10 90’s Hits richt zich op het muzikale decennium van de jaren negentig. Het is een aparte stream naast Radio 10 80’s Hits.'],
    'radio10nonstop'=>['Radio 10 Non-Stop','Radio 10 Non-Stop is het doorlopende muziekkanaal van Radio 10. Kies voor de gewone zender als je de reguliere programmering wilt volgen.'],
    'skyhits'=>['Sky Radio Hits','Sky Radio Hits is een afzonderlijk hitskanaal van Sky Radio, naast de algemene uitzending en Sky Radio Love Songs.'],
    'skylovesongs'=>['Sky Radio Love Songs','Sky Radio Love Songs richt zich op liefdesliedjes en past bij een rustig luistermoment.'],
    'qnonstop'=>['Qmusic Non-Stop','Qmusic Non-Stop is het doorlopende muziekkanaal van Qmusic. Het is een alternatief voor de reguliere Qmusic-uitzending.'],
    'qeasynl'=>['Qmusic Easy','Qmusic Easy is het ontspannende themakanaal van Qmusic. Kies Qmusic Energy voor een ander luistermoment.'],
    'qenergynl'=>['Qmusic Energy','Qmusic Energy is een themakanaal met een energiek muziekconcept. Het staat naast Qmusic Easy en de andere Qmusic-kanalen.'],
    'radionl'=>['RADIONL','RADIONL is opgenomen bij de Nederlandstalige muziekzenders. Het is een alternatief voor algemene Nederlandse popradio.'],
    'radiodecibel'=>['Radio Decibel','Radio Decibel heeft een eigen livestream in het landelijke Nederlandse zenderoverzicht.'],
    '538dance'=>['538 Dance Department','538 Dance Department is het dancegerichte themakanaal van Radio 538. Het is te onderscheiden van de algemene 538-uitzending.'],
    'slammix'=>['SLAM! MixMarathon','SLAM! MixMarathon is het digitale kanaal voor de MixMarathon van SLAM!, met de nadruk op dj-mixen.'],
    'eftelingkids'=>['Efteling Kids Radio','Efteling Kids Radio staat bij de kanalen voor kinderen. Ouders kunnen samen met hun kinderen de zender kiezen.'],
    'classicnl'=>['classicnl','classicnl staat in het Nederlandse overzicht voor liefhebbers van klassieke muziek, naast NPO Klassiek en het Vlaamse Klara.'],
    '538nonstop'=>['538 Non-Stop','538 Non-Stop is het doorlopende muziekkanaal van Radio 538. De reguliere dj-programmering is via de hoofdzender te beluisteren.'],
    '538greatest'=>['538 Greatest Hits','538 Greatest Hits is het themakanaal voor de grootste hits binnen het 538-aanbod. Het is een afzonderlijke keuze naast 538 Top 50.'],
    '53890s'=>['538 90\'s','538 90’s richt zich op hits uit de jaren negentig. Het staat ook in het overzicht met jaren 90-radio.'],
    '538ibiza'=>['538 Ibiza','538 Ibiza is een dancegericht 538-thema met Ibiza als uitgangspunt. Vergelijk het met 538 Dance Department.'],
    '538party'=>['538 Party','538 Party staat in het overzicht Feestradio. Het is een afzonderlijk muziekkanaal voor een feestelijk luistermoment.'],
    '538hitzone'=>['538 Hitzone','538 Hitzone is een apart hitskanaal van Radio 538. De zender is te kiezen naast 538 Greatest Hits en 538 Top 50.'],
    '538top50'=>['538 Top 50','538 Top 50 is het aparte kanaal rond de hitlijst van Radio 538. Het is niet de reguliere 538-uitzending.'],
    'qfouteuur'=>['Qmusic Het Foute Uur','Qmusic Het Foute Uur is het aparte kanaal rond het Foute Uur. Het staat ook tussen de feestzenders.'],
    'qtop40'=>['Qmusic Top 40','Qmusic Top 40 is een apart kanaal rond de Nederlandse Top 40. De gewone Qmusic-uitzending heeft een eigen zenderpagina.'],
    'q90s00s'=>['Qmusic 90s & 00s','Qmusic 90s & 00s combineert muziek uit de jaren negentig en het daaropvolgende decennium. Het kanaal staat in beide decenniumoverzichten.'],
    'q10s'=>['Qmusic 10s','Qmusic 10s is het themakanaal voor muziek uit de jaren 2010 tot en met 2019.'],
    'qsummer'=>['Qmusic Summer','Qmusic Summer is het zomerse themakanaal van Qmusic. Het vormt een andere muziekkeuze dan de decennium- en non-stopkanalen.'],
    'radio10disco'=>['Radio 10 Disco Classics','Radio 10 Disco Classics staat in het teken van discoklassiekers. Het is een alternatief voor de decenniumkanalen van Radio 10.'],
    'radio10soul'=>['Radio 10 Soul & Jazz','Radio 10 Soul & Jazz is het themakanaal rond soul en jazz. Vergelijk het met Sublime en Pinguin Groove.'],
    'slamnonstop'=>['SLAM! Non Stop','SLAM! Non Stop is een apart doorlopend muziekkanaal. De gewone SLAM!-uitzending blijft als afzonderlijk station beschikbaar.'],
    'slam00s'=>['SLAM! 00\'s','SLAM! 00’s richt zich op de jaren nul. Het kanaal staat in het overzicht van muziek uit 2000 tot en met 2009.'],
    'slam10s'=>['SLAM! 10\'s','SLAM! 10’s is het themakanaal voor muziek uit de jaren tien. Vergelijk het met SLAM! 00’s voor een eerder decennium.'],
    'slamboom'=>['SLAM! The Boom Room','The Boom Room is een digitaal kanaal van SLAM! in het danceoverzicht. Het staat naast de MixMarathon-stream.'],
    'slamjuize'=>['SLAM! Juize','Juize is een afzonderlijk digitaal station van SLAM!, te vinden bij de andere SLAM!-kanalen.'],
    '100feest'=>['100% NL Feest','100% NL Feest is het feestkanaal binnen het 100% NL-aanbod. Het is opgenomen bij Feestradio en Nederlandstalige muziek.'],
    '100nonstop'=>['100% NL Non-Stop','100% NL Non-Stop is het doorlopende muziekkanaal van 100% NL. Het staat ook bij de non-stopzenders.'],
    '1007080'=>['100% NL 70s & 80s','100% NL 70s & 80s combineert muziek uit de jaren zeventig en tachtig met de focus van 100% NL.'],
    '1009000'=>['100% NL 90s & 00s','100% NL 90s & 00s combineert muziek uit de jaren negentig en nul binnen het 100% NL-aanbod.'],
    'veronicanonstop'=>['Radio Veronica Non-Stop','Radio Veronica Non-Stop is het doorlopende muziekkanaal naast de landelijke Radio Veronica-uitzending.'],
    'pinguinpop'=>['Pinguin Pop','Pinguin Pop is het popkanaal van Pinguin Radio. Binnen de Pinguin-selectie kun je ook wisselen naar Classics, Groove of Blues.'],
    'pinguinclassics'=>['Pinguin Classics','Pinguin Classics richt zich op muziekklassiekers. Het is een apart kanaal naast Pinguin Pop.'],
    'pinguingroove'=>['Pinguin Groove','Pinguin Groove is het groovekanaal van Pinguin Radio, opgenomen in het jazz- en souloverzicht.'],
    'pinguinblues'=>['Pinguin Blues','Pinguin Blues is het blueskanaal van Pinguin Radio. Het is een afzonderlijke keuze naast Pinguin Groove.'],
    'l1radio'=>['L1 Radio','L1 Radio is de regionale radiozender voor Nederlands Limburg. Gebruik deze stream om de Limburgse uitzending te volgen, ook buiten de regio wanneer de stream beschikbaar is.'],
    'omroepbrabant'=>['Omroep Brabant','Omroep Brabant biedt regionale radio voor Noord-Brabant. De livestream staat los van de landelijke Nederlandse radiozenders.'],
    'rtvnoord'=>['RTV Noord','RTV Noord is de regionale radio voor Groningen. Kies dit station om de Groningse uitzending te volgen.'],
    'omropfryslan'=>['Omrop Fryslân','Omrop Fryslân is de regionale radio voor Friesland. De zender staat in het provinciale overzicht onder Fryslân.'],
    'rtvdrenthe'=>['RTV Drenthe','RTV Drenthe is de regionale radio voor Drenthe. Het is een keuze voor luisteraars die de Drentse uitzending willen volgen.'],
    'rtvoost'=>['Radio Oost','Radio Oost is de regionale radio voor Overijssel. Het station staat naast de andere provinciale radiozenders.'],
    'omroepflevoland'=>['Omroep Flevoland','Omroep Flevoland is de regionale radio voor Flevoland. De livestream brengt de provinciale uitzending naar de radiospeler.'],
    'omroepgelderland'=>['Radio Gelderland','Radio Gelderland is de regionale radio voor Gelderland. Je vindt de zender onder Regionale zenders in het NL-overzicht.'],
    'radiomutrecht'=>['Radio M Utrecht','Radio M Utrecht is de regionale radio voor de provincie Utrecht. Het station is afzonderlijk opgenomen bij de Nederlandse regionale zenders.'],
    'nhradio'=>['NH Radio','NH Radio is de regionale radio voor Noord-Holland. Kies dit station voor de regionale uitzending in plaats van landelijke radio.'],
    'omroepwest'=>['Radio West','Radio West is de regionale radio uit Zuid-Holland. Het station is afzonderlijk te kiezen naast Radio Rijnmond.'],
    'rtvrijnmond'=>['Radio Rijnmond','Radio Rijnmond is een regionale zender uit Zuid-Holland. De stream is apart opgenomen van Radio West.'],
    'omroepzeeland'=>['Omroep Zeeland','Omroep Zeeland is de regionale radio voor Zeeland. Kies deze livestream in het regionale overzicht.'],
    'skychristmas'=>['Sky Radio Christmas','Sky Radio Christmas is het kerstkanaal van Sky Radio, los van de gewone Sky Radio-uitzending.'],
    'qchristmas'=>['Qmusic Christmas','Qmusic Christmas is de kerststream bij het Nederlandse Qmusic-aanbod. De reguliere Qmusic blijft afzonderlijk beschikbaar.'],
    'joechristmas'=>['JOE Christmas','JOE Christmas is het Belgische kerstkanaal van JOE. Kies dit thema voor kerstmuziek in plaats van de reguliere JOE-uitzending.'],
    'nostalgiechristmas'=>['Nostalgie Christmas','Nostalgie Christmas is het Belgische kerstkanaal van Nostalgie. Je vindt het tussen de andere kerststreams uit België.'],
    'noordzeekerstbe'=>['Kerstradio Noordzee','Kerstradio Noordzee is opgenomen bij de Belgische kerstzenders. Het is een andere stream dan het Nederlandse Radio Noordzee.'],
    'beonexmas'=>['Be One Xmas','Be One Xmas is een Belgische kerststream naast de kerstkanalen van JOE en Nostalgie.']
];
function seoStationPath(array $station): string {
    return '/radio/'.$station['id'];
}
function seoStationText(array $station): string {
    $reviewed=seoReviewedStationField($station,'seoText');
    if ($reviewed!==null) return trim($reviewed);
    $default=SEO_STATION_DEFAULTS[$station['id']] ?? null;
    return $default && $default[0]===$station['name'] ? $default[1] : '';
}
function seoStationRegion(array $station): string {
    $region=['NL'=>'Nederland','BE'=>'België','LOCAL_NL'=>'Nederland, regionaal'][$station['country']];
    if ($station['country']==='LOCAL_NL' && !empty($station['province'])) $region.=' – '.$station['province'];
    return $region;
}
function seoStationQualifier(array $station): string {
    return seoStationRegion($station).(!empty($station['christmas'])?' – kerstradio':(!empty($station['carnival'])?' – carnavalsradio':''));
}
function seoStationPages(array $pages,array $brand,?string $onlyPath=null): array {
    // Use all visible stations even when rendering just one route. The CMS
    // permits identical names in different regions; preserve explicit SEO overrides.
    $qualifiersByName=[];
    foreach ($pages['/']['stations'] as $station) $qualifiersByName[$station['name']][seoStationQualifier($station)]=true;
    $result=[];
    foreach ($pages['/']['stations'] as $station) {
        if ($onlyPath!==null && seoStationPath($station)!==$onlyPath) continue;
        $name=$station['name'];
        $group=!empty($station['christmas'])?'CHRISTMAS':(!empty($station['carnival'])?'CARNIVAL':$station['country']);
        $region=seoStationRegion($station);
        $qualifiedName=$name.(count($qualifiersByName[$name])>1?' ('.seoStationQualifier($station).')':'');
        $editorial=seoStationText($station);
        $reviewedTitle=seoReviewedStationField($station,'seoTitle',count($qualifiersByName[$name])===1);
        $reviewedDescription=seoReviewedStationField($station,'seoDescription',count($qualifiersByName[$name])===1);
        $category=['NL'=>'Nederlandse radio','BE'=>'Belgische radio','LOCAL_NL'=>'Regionale radio','CHRISTMAS'=>'Kerstradio','CARNIVAL'=>'Carnavalsradio'][$group];
        $description='Luister live naar '.$name.' via '.rtrim($brand['name'],'.').'. '.$category;
        if ($station['country']==='LOCAL_NL' && !empty($station['province'])) $description.=' uit '.$station['province'];
        elseif (in_array($group,['CHRISTMAS','CARNIVAL'],true)) $description.=' uit '.$region;
        $description.='. ';
        $description.=!empty($station['metadata'])?'Bekijk ook beschikbare trackinformatie.':'Start de uitzending in de online speler.';
        if (!empty($station['program'])) $description.=' Met beschikbare programma-informatie.';
        $text=$editorial!==''?$editorial."\n\n":'';
        $text.='Luister naar '.$name.' in de online radiospeler van '.rtrim($brand['name'],'.').'. De zender staat in het overzicht '.$category.' ('.$region.'). Druk op afspelen om de uitzending te starten. ';
        if ($group==='CHRISTMAS') $text.='Deze seizoenszender is beschikbaar zolang de kerstzenders in het openbare aanbod zijn ingeschakeld. ';
        if ($group==='CARNIVAL') $text.=!empty($station['carnivalSeasonal'])?'Deze zender is beschikbaar binnen de gepubliceerde carnavalsperiode. ':'Deze carnavalszender is ook buiten de carnavalsperiode beschikbaar wanneer de beheerder hem heeft ingeschakeld. ';
        $labels=seoGenreLabels();
        $genres=empty($station['christmas']) && empty($station['carnival'])?seoStationGenres($station):[];
        if ($genres) $text.='In het zenderoverzicht vind je dit station ook onder '.implode(', ',array_map(fn($genre)=>$labels[$genre],$genres)).'. ';
        if (!empty($station['metadata'])) $text.='Als de bron trackinformatie levert, zie je het actuele nummer en de artiest. ';
        if (!empty($station['program'])) $text.='Wanneer beschikbaar toont de speler ook het actuele programma. ';
        $result[seoStationPath($station)]=[
            'group'=>$group,'label'=>$name,'title'=>!empty($reviewedTitle)?brandText($reviewedTitle,$brand):$qualifiedName.' live luisteren | '.$brand['name'],
            'description'=>!empty($reviewedDescription)?brandText($reviewedDescription,$brand):$description,'heading'=>$name.' online luisteren','text'=>$text,
            'stations'=>[$station],'station'=>$station,'socialName'=>$qualifiedName,'indexable'=>true
        ];
    }
    return $result;
}
function seoBreadcrumbs(array $pages,string $path): array {
    if ($path==='/') return [];
    $page=$pages[$path];
    $crumbs=[['path'=>'/','label'=>'Alle radiozenders']];
    if (isset($page['station'])) {
        $parent=['NL'=>'/nederlandse-radio','BE'=>'/belgische-radio','LOCAL_NL'=>'/regionale-radio','CHRISTMAS'=>'/kerstradio','CARNIVAL'=>'/carnavalsradio'][$page['group']];
        if (isset($pages[$parent])) $crumbs[]=['path'=>$parent,'label'=>$pages[$parent]['label']];
        if ($page['group']==='CARNIVAL') {
            $regional='/carnavalsradio-'.radioCarnivalRegion($page['station']);
            if (isset($pages[$regional])) $crumbs[]=['path'=>$regional,'label'=>$pages[$regional]['label']];
        }
    } elseif (isset($page['carnivalRegion'])) {
        $crumbs[]=['path'=>'/carnavalsradio','label'=>$pages['/carnavalsradio']['label']];
    }
    $crumbs[]=['path'=>$path,'label'=>$page['label']];
    return $crumbs;
}
// Related stations are selected from the actual published catalogue, never from inferred genres.
function seoRelatedStations(array $stations,array $station): array {
    $genres=seoStationGenres($station); $ranked=[];
    foreach ($stations as $candidate) {
        if ($candidate['id']===$station['id'] || (bool)($candidate['christmas'] ?? false)!==(bool)($station['christmas'] ?? false) || (bool)($candidate['carnival']??false)!==(bool)($station['carnival']??false)) continue;
        $sameCountry=$candidate['country']===$station['country'];
        $shared=count(array_intersect($genres,seoStationGenres($candidate)));
        $sameProvince=$sameCountry && !empty($station['province']) && $station['province']===($candidate['province'] ?? null);
        $priority=seoReviewedRelatedPriority($station,$candidate);
        $reversePriority=seoReviewedRelatedPriority($candidate,$station);
        // Reviewed outgoing links win; validated incoming links provide a
        // reciprocal relationship without a second editorial dataset.
        $carnivalRegion=radioCarnivalRegion($station);
        $sameCarnivalRegion=$carnivalRegion!=='' && $carnivalRegion===radioCarnivalRegion($candidate);
        if ($priority>0) $score=1000+$priority;
        elseif ($reversePriority>0) $score=500+$reversePriority;
        elseif (!empty($station['carnival'])) $score=50*(int)$sameCarnivalRegion+5*(int)$sameCountry+1;
        elseif (!empty($station['christmas'])) $score=10*$shared+3*(int)$sameProvince+(int)$sameCountry+1;
        elseif ($shared>0 || $sameProvince) $score=10*$shared+3*(int)$sameProvince+(int)$sameCountry;
        else continue; // Country alone does not establish a meaningful relation.
        $ranked[]=['score'=>$score,'station'=>$candidate];
    }
    usort($ranked,fn($a,$b)=>$b['score']<=>$a['score']);
    return array_map(fn($entry)=>$entry['station'],array_slice($ranked,0,6));
}
// The same editorial sources drive visible links and structured citations.
function seoPageSources(array $page): array {
    if (isset($page['station'])) return seoReviewedStationSources($page['station']);
    if (isset($page['hitlist'])) return ['Bekijk de hitlijst en programmering bij de omroep'=>$page['source']];
    return [];
}
function seoHead(array $page,string $path,array $brand,array $crumbs=[]): string {
    $url=$brand['publicOrigin'].$path; $title=seoEscape($page['title']); $description=seoEscape($page['description']);
    // Describe the same published, visible station names as the HTML directory.
    // Catalogue names describe the published streams, not a claim of ownership.
    $stationList=['@type'=>'ItemList','@id'=>$url.'#stations','name'=>'Beschikbare radiozenders',
        'numberOfItems'=>count($page['stations']),'itemListElement'=>[]];
    foreach ($page['stations'] as $position=>$station) {
        $stationList['itemListElement'][]=['@type'=>'ListItem','position'=>$position+1,'name'=>$station['name'],'url'=>$brand['publicOrigin'].seoStationPath($station)];
    }
    $station=$page['station'] ?? null;
    if ($station) $stationList=['@type'=>'BroadcastService','@id'=>$url.'#station','name'=>$station['name']];
    $graph=[
        ['@type'=>'WebSite','@id'=>$brand['publicOrigin'].'/#website','url'=>$brand['publicOrigin'].'/','name'=>$brand['name'],'inLanguage'=>'nl'],
        ['@type'=>$station?'WebPage':'CollectionPage','@id'=>$url.'#page','url'=>$url,'name'=>$page['title'],'description'=>$page['description'],
         'inLanguage'=>'nl','isPartOf'=>['@id'=>$brand['publicOrigin'].'/#website'],'mainEntity'=>['@id'=>$stationList['@id']]],
        $stationList
    ];
    if (!empty($page['info'])) {
        $graph[1]['@type']=$path==='/contact'?'ContactPage':($path==='/over'?'AboutPage':'WebPage');
        unset($graph[1]['mainEntity']);
        array_pop($graph);
    }
    if ($crumbs) {
        $items=[];
        foreach ($crumbs as $i=>$crumb) $items[]=['@type'=>'ListItem','position'=>$i+1,'name'=>$crumb['label'],'item'=>$brand['publicOrigin'].$crumb['path']];
        $graph[]=['@type'=>'BreadcrumbList','@id'=>$url.'#breadcrumbs','itemListElement'=>$items];
        $graph[1]['breadcrumb']=['@id'=>$url.'#breadcrumbs'];
    }
    // A citation belongs to the listening WebPage, never to the broadcaster
    // identity. Do not invent a publisher, a partnership or an official URL.
    $sources=seoPageSources($page);
    if ($sources) {
        $graph[1]['citation']=[];
        foreach ($sources as $label=>$source) $graph[1]['citation'][]=['@type'=>'WebPage','name'=>$label,'url'=>$source];
    }
    if ($path==='/over') $graph[1]['about']=['@id'=>$graph[0]['@id']];
    $schema=json_encode(['@context'=>'https://schema.org','@graph'=>$graph],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_THROW_ON_ERROR);
    $name=seoEscape($brand['name']);
    $social=seoEscape(brandAssetUrl($brand,'socialImage','/android-chrome-512x512.png'));
    // Social previews describe the listening destination, independently of SEO copy.
    $socialTitle=$title; $socialDescription=$description; $socialAlt=$name;
    // Only claim known dimensions/MIME for bundled PNGs; preserve custom branding.
    $knownSocial=$brand['socialImage']===RADIODIRECT_PRESET['socialImage'];
    if (radioDirectIdentity($brand)) {
        if ($station) {
            $socialName=$page['socialName'] ?? $station['name'];
            $socialTitle=seoEscape($socialName.' live | '.$brand['name']);
            $socialDescription=seoEscape('Luister live naar '.$socialName.' op '.$brand['name'].'.');
        } elseif ($path==='/') {
            $socialTitle=seoEscape($brand['name'].' – Luister live radio');
            $socialDescription=seoEscape('Je favoriete Nederlandse en Belgische radiozenders, op één plek.');
        } elseif ($path==='/kerstradio') {
            $socialTitle=seoEscape('Kerstradio | '.$brand['name']);
            $socialDescription=seoEscape('Luister live naar kerstzenders uit Nederland en België.');
        }
        if ($path==='/carnavalsradio') {
            $socialTitle=seoEscape('Carnavalsradio | '.$brand['name']);
            $socialDescription=seoEscape('Carnaval, vastelaovend en feestmuziek uit Nederland en België.');
        }
        if ($knownSocial) {
            $image=RADIODIRECT_ASSETS.'social-wordmark-1200x630.png';
            if ($page['group']==='CARNIVAL') $image=RADIODIRECT_ASSETS.'social-carnival-1200x630.png';
            if ($path==='/kerstradio') $image=RADIODIRECT_ASSETS.'social-christmas-1200x630.png';
            // Local catalogue logos only: never fetch arbitrary CMS URLs server-side.
            if ($station && preg_match('~^/assets/radio/logos/((?:themes/)?[a-zA-Z0-9_-]+)\\.(png|svg)$~D',$station['logo'] ?? '',$parts)) {
                $candidate=RADIODIRECT_ASSETS.'social-stations/'.$parts[1].'-'.$parts[2].'.png';
                if (is_file('/var/www/html'.$candidate)) {
                    $image=$candidate;
                    $socialAlt=seoEscape($station['name'].' · '.$brand['name']);
                }
            }
            if (is_file('/var/www/html'.$image)) $social=seoEscape($brand['publicOrigin'].$image);
        }
    }
    $socialMeta='<meta property="og:image:secure_url" content="'.$social.'">'.($knownSocial
        ? '<meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
        : '');
    $socialMeta.='<meta property="og:image:alt" content="'.$socialAlt.'">';
    $card=$knownSocial?'summary_large_image':'summary';
    $entryMeta=$station?'<meta name="radio-entry-station" content="'.seoEscape($station['id']).'">':'';
    return "<title>$title</title>\n<meta name=\"description\" content=\"$description\">\n".$entryMeta
        ."<link rel=\"canonical\" href=\"$url\">\n<meta name=\"radio-directory\" content=\"".seoEscape($page['group'])."\">\n"
        ."<meta name=\"robots\" content=\"max-image-preview:large\">\n"
        ."<meta property=\"og:type\" content=\"website\"><meta property=\"og:locale\" content=\"nl_NL\"><meta property=\"og:site_name\" content=\"$name\">\n"
        ."<meta property=\"og:title\" content=\"$socialTitle\"><meta property=\"og:description\" content=\"$socialDescription\"><meta property=\"og:url\" content=\"$url\">\n"
        ."<meta property=\"og:image\" content=\"{$social}\">".$socialMeta."\n"
        ."<meta name=\"twitter:card\" content=\"$card\"><meta name=\"twitter:title\" content=\"$socialTitle\"><meta name=\"twitter:description\" content=\"$socialDescription\">\n"
        ."<meta name=\"twitter:image\" content=\"{$social}\"><meta name=\"twitter:image:alt\" content=\"$socialAlt\">\n"
        ."<script type=\"application/ld+json\">$schema</script>";
}
// Independently sourced local broadcasting guide. These are broadcaster
// websites and programme pages, not additional published audio streams.
// Keep them outside the ItemList so the structured data remains accurate.
function seoCarnivalLocalGuide(string $region,array $stations): string {
    $guides=[
        'limburg'=>[
            ['nonnevot','Radio Nónnevot (Sittard)','https://radiononnevot.nl/','Zittesje vastelaovesradio; volgens de omroep seizoensgebonden.'],
            ['wieertfm','WieertFM (Weert en Nederweert)','https://weertfm.nl/wieertfm/','Het aparte carnavalskanaal van de lokale omroep.'],
            ['gaaas','GAAAS Radio (Urmond)','https://gaaas.nl/','Vastelaovesmuziek en een lokaal goed doel.'],
            ['carnavalradio','Carnaval Radio (Brunssum)','https://www.carnaval-radio.nl/','Limburgse en Duitse carnavalsmuziek.'],
        ],
        'brabant'=>[
            ['peejenland','Radio Peejenland (Hoeven)','https://www.radiopeejenland.nl/','Lokale leutzender tijdens het D’oevense carnaval.'],
            ['moesland','Carnavalsradio Moesland (Schaijk)','https://deoptocht.nl/carnavalsradio/','Feestmuziek van deoptocht.nl.'],
            ['','Sanseveria FM (Breda)','https://bredanu.nl/nieuws/beleef-carnaval-bij-sanseveria-o-bredanu/','Tijdelijke carnavalsprogrammering op BredaNu; geen aparte stream bevestigd.'],
            ['','Dweilradio (Omroep Brabant)','https://www.omroepbrabant.nl/radio/programma/9900772/dweilradio','Carnavalsprogramma vanuit de studio in Roeptoetgat; geen aparte stream bevestigd.'],
        ],
    ];
    $visible=array_column($stations,'id');
    $items=array_filter($guides[$region]??[],fn($entry)=>$entry[0]==='' || !in_array($entry[0],$visible,true));
    if (!$items) return '';
    $html='<div data-seo-carnival-guide=""><h3>Meer lokale carnavalsradio en programma’s</h3><p>Dit zijn verwijzingen naar websites van omroepen en carnavalsinitiatieven. Deze vermeldingen zijn geen extra afspeelbare zenders in de speler. Controleer bij de omroep of en wanneer er een uitzending is.</p><ul>';
    foreach ($items as $entry) $html.='<li><a href="'.seoEscape($entry[2]).'" target="_blank" rel="noopener noreferrer">'.seoEscape($entry[1]).'</a> – '.seoEscape($entry[3]).'</li>';
    return $html.'</ul></div>';
}
function seoContent(array $pages,string $path): string {
    $page=$pages[$path];
    $html='<section class="radio-seo" aria-labelledby="radioSeoHeading"><h2 id="radioSeoHeading">'.seoEscape($page['heading']).'</h2>';
    $crumbs=seoBreadcrumbs($pages,$path);
    if ($crumbs) {
        $html.='<nav aria-label="Broodkruimelpad" data-seo-breadcrumbs="">';
        if (isset($page['station'])) array_pop($crumbs); // The station is already named in the heading.
        foreach ($crumbs as $i=>$crumb) {
            if ($i>0) $html.='<span class="seo-breadcrumb-separator" aria-hidden="true">›</span>';
            $html.=$crumb['path']===$path?'<span aria-current="page">'.seoEscape($crumb['label']).'</span>':'<a href="'.seoEscape($crumb['path']).'">'.seoEscape($crumb['label']).'</a>';
        }
        $html.='</nav>';
    }
    foreach (preg_split('/\R\s*\R/u',$page['text']) as $paragraph) $html.='<p>'.seoEscape($paragraph).'</p>';
    if (isset($page['hitlist'])) {
        foreach (seoPageSources($page) as $label=>$source)
            $html.='<p><a data-seo-source="" href="'.seoEscape($source).'" target="_blank" rel="noopener noreferrer">'.seoEscape($label).'</a>.</p>';
    }
    if ($page['group']==='CARNIVAL' && !isset($page['station']) && !$page['stations']) $html.='<p>Er zijn momenteel geen carnavalszenders in het openbare aanbod. Bekijk de andere radiozenders via de onderstaande links.</p>';
    if (!isset($page['station']) && $page['stations']) {
        $html.='<details data-seo-stations=""'.(isset($page['genre']) || isset($page['hitlist']) || $page['group']==='CARNIVAL'?' open':'').'><summary>Beschikbare zenders ('.count($page['stations']).')</summary><ul>';
        foreach ($page['stations'] as $station) {
            $html.='<li><a href="'.seoEscape(seoStationPath($station)).'">'.seoEscape($station['name']).'</a></li>';
        }
        $html.='</ul></details>';
    }
    if (isset($page['station'])) {
        $sources=seoPageSources($page);
        if ($sources) {
            $links=[];
            foreach ($sources as $label=>$url) $links[]='<a data-seo-source="" href="'.seoEscape($url).'" target="_blank" rel="noopener noreferrer">'.seoEscape($label).'</a>';
            $html.='<p>Meer informatie bij de omroep: '.implode(' · ', $links).'.</p>';
        }
        $related=seoRelatedStations($pages['/']['stations'],$page['station']);
        if ($related) {
            $html.='<details open data-seo-related=""><summary>Ontdek ook deze zenders</summary><ul>';
            foreach ($related as $other) $html.='<li><a href="'.seoEscape(seoStationPath($other)).'">'.seoEscape($other['name']).'</a></li>';
            $html.='</ul></details>';
        }
    }
    if (isset($page['carnivalRegion'])) $html.=seoCarnivalLocalGuide($page['carnivalRegion'],$page['stations']);
    $html.='<nav aria-label="Radio ontdekken">';
    $matching=[]; $other=[];
    foreach ($pages as $url=>$entry) {
        if ($url===$path || isset($entry['station']) || !empty($entry['info'])) continue;
        $matches=false;
        if (isset($page['station']) && $url!=='/') {
            foreach ($entry['stations'] as $member) {
                if ($member['id']===$page['station']['id']) { $matches=true; break; }
            }
        }
        // Keep the entire existing discovery navigation, but put the actual
        // country, genre, regional and hitlist memberships first on station pages.
        $link='<a href="'.seoEscape($url).'"'.(isset($entry['genre'])?' data-seo-genre=""':'').'>'.seoEscape($entry['label']).'</a> ';
        if ($matches) $matching[]=$link;
        else $other[]=$link;
    }
    return $html.implode('', $matching).implode('', $other).'</nav></section>';
}
function seoSitemap(array $pages,array $brand,array $lastmods=[]): string {
    $xml='<?xml version="1.0" encoding="UTF-8"?>'."\n".'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    foreach ($pages as $path=>$page) {
        if (!($page['indexable']??true)) continue;
        $xml.='<url><loc>'.htmlspecialchars($brand['publicOrigin'].$path,ENT_XML1|ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8').'</loc>';
        $date=$lastmods[$path]??null;
        if (radioChristmasDate($date)) $xml.='<lastmod>'.$date.'</lastmod>';
        $xml.='</url>';
    }
    return $xml.'</urlset>';
}

// Shared published disclosures: one source for the dialog and privacy page.
function radioPrivacyDisclosure(array $brand): string {
    // Public privacy disclosures are plain text. Empty fields remain omitted.
    $privacy='';
    foreach (['privacyController'=>'Verantwoordelijke','privacyContact'=>'Contact','privacyLogs'=>'Serverlogs en doeleinden',
        'privacyRetention'=>'Bewaartermijnen','privacyDetails'=>'Aanvullende privacyinformatie'] as $key=>$label) {
        if (trim($brand[$key])==='') continue;
        $value=seoEscape($brand[$key]);
        $privacy.='<h3>'.seoEscape($label).'</h3><p>'.($key==='privacyContact'
            ? '<a href="mailto:'.$value.'">'.$value.'</a>' : nl2br($value,false)).'</p>';
    }
    $privacy.='<h3>Je privacyrechten</h3><p>Afhankelijk van de verwerking kun je onder meer inzage, correctie, verwijdering, beperking, bezwaar of overdracht vragen. Je kunt ook een klacht indienen bij de <a href="https://autoriteitpersoonsgegevens.nl/">Autoriteit Persoonsgegevens</a>.</p>';

    return $privacy;
}
function radioInfoDocument(array $brand,string $head,string $heading,string $content): string {
    $name=seoEscape($brand['name']);
    $icon=seoEscape($brand['favicon']!==''?$brand['favicon']:'/android-chrome-192x192.png');
    $wordmark=radioDirectIdentity($brand)?radioDirectWordmark('light').radioDirectWordmark('dark'):$name;
    $nav='';
    foreach (['/'=>'Luisteren','/over'=>'Over ons','/contact'=>'Contact','/help'=>'Hulp en installeren','/privacy'=>'Privacy','/rechten'=>'Rechten'] as $url=>$label) {
        $nav.='<a href="'.$url.'">'.seoEscape($label).'</a> ';
    }
    return '<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'.$head.'<link rel="icon" href="'.$icon.'"><style>
    :root{color-scheme:light dark;--bg:#F5F7FA;--panel:#fff;--text:#0B1F3B;--muted:#52647B;--border:#DCE3EB;--accent:#0069B5}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.65 "Avenir Next","Segoe UI Variable","Segoe UI",system-ui,sans-serif}.wrap{max-width:780px;padding:24px 16px;margin:auto}header{margin-bottom:20px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}a{color:var(--accent);overflow-wrap:anywhere}a:focus-visible{outline:2px solid var(--accent);outline-offset:3px}header a{text-decoration:none;display:inline-flex;align-items:center;min-height:44px;font-weight:700}.rd-wordmark{width:160px;height:auto;max-width:100%}.rd-wordmark-dark{display:none}main{background:var(--panel);border:1px solid var(--border);border-radius:16px;padding:clamp(16px,4vw,32px)}h1{font-size:clamp(24px,4vw,32px);line-height:1.2;margin:0 0 20px}h2,h3{line-height:1.4;margin:24px 0 8px}p{margin:0 0 16px;color:var(--muted)}code{overflow-wrap:anywhere}footer{margin-top:20px;color:var(--muted);font-size:13px}nav{display:flex;flex-wrap:wrap;gap:0 16px}nav a{min-height:44px;display:inline-flex;align-items:center}.radio-info-contact{overflow-wrap:anywhere}@media(prefers-color-scheme:dark){:root{--bg:#081525;--panel:#0B1F3B;--text:#F3F6FB;--muted:#A6B7CC;--border:#2D4159;--accent:#00B4FF}.rd-wordmark-light{display:none}.rd-wordmark-dark{display:inline}}
    </style></head><body><div class="wrap"><header><a href="/" aria-label="Alle radiozenders">'.$wordmark.'</a><a href="/">Naar de radiospeler</a></header><main><h1>'.seoEscape($heading).'</h1>'.$content.'</main><footer><nav aria-label="Informatie en ondersteuning">'.$nav.'</nav><p>© '.gmdate('Y').' '.$name.'</p></footer></div></body></html>';
}
function radioPublicInfo(array $page,string $path,array $brand,string $template): string {
    $content='';
    foreach (preg_split('/\\R\\s*\\R/u',$page['text']) as $paragraph) $content.='<p>'.seoEscape($paragraph).'</p>';
    if ($path==='/privacy') {
        // Extract the same technical privacy text used by the existing dialog.
        if (!preg_match('~<div class="radio-privacy-body">\s*(<p id="radioPrivacyIntro">.*?)\s*</div>\s*<div class="radio-privacy-actions">~s',$template,$m)) throw new RuntimeException('Privacy template');
        return $content.str_replace('<!-- radio:privacy-contact -->',radioPrivacyDisclosure($brand),$m[1]);
    }
    if ($path==='/over') {
        $content.='<p>Lees ook de <a href="/rechten">informatie over rechten en bronvermelding</a> of <a href="/contact">neem contact op</a> met een aanvulling of correctie.</p>';
    }
    if (in_array($path,['/contact','/rechten'],true)) {
        $email=$brand['privacyContact'];
        $content.=radioPrivacyEmail($email) && $email!==''?'<p class="radio-info-contact"><a href="mailto:'.seoEscape($email).'">'.seoEscape($email).'</a></p>':'<p>Er is momenteel geen openbaar contactadres ingesteld.</p>';
    }
    return $content;
}
