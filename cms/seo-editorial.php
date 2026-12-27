<?php
declare(strict_types=1);

// Reviewed defaults for the existing catalogue identities. This is consumed
// by the same server renderer and CMS audit; no live catalogue writes.
// Old explicit bundled values can be upgraded without replacing custom copy.
const SEO_EDITORIAL_REVIEW = [
    // Official broadcaster sources checked 2026-12-27; no live stream claim.
    'qmusic'=>[
        'name'=>'Qmusic',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Qmusic live luisteren | {brand}',
            'seoDescription'=>'Qmusic live luisteren: de Nederlandse hoofdzender met hits, dj-programma’s, Het Foute Uur en de Top 40.',
            'seoText'=>'Qmusic is een Nederlandse radiozender met populaire muziek en programma’s van dj’s. Mattie & Marieke is een van de programma’s van de hoofdzender. Het Foute Uur en de Top 40 hebben ook eigen online muziekkanalen, zodat je gericht kunt kiezen tussen de reguliere uitzending en een thema. Bij de omroep vind je informatie over de verschillende luistermogelijkheden.',
        ],
        'sources'=>[
            'Luistermogelijkheden bij Qmusic'=>'https://qmusic.nl/online-radio-luisteren',
        ],
    ],
    '538top50'=>[
        'name'=>'538 Top 50',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'538 Top 50 themakanaal luisteren | {brand}',
            'seoDescription'=>'538 Top 50 online luisteren: de afzonderlijke themastream rond de hitlijst van Radio 538, niet de reguliere radio-uitzending.',
            'seoText'=>'538 Top 50 is het digitale themakanaal rond de hitlijst van Radio 538, met een selectie van vijftig actuele hits. De omroep beschrijft de lijst als samengesteld uit onder meer radio-airplay en streaminggegevens. Dit kanaal is niet hetzelfde als de reguliere uitzending van Radio 538. Radio 538 heeft aangekondigd dat de radioshow 538 TOP 50 per 1 januari 2027 uit de programmering verdwijnt; het bericht bevestigt niet dat het digitale themakanaal stopt.',
        ],
        'sources'=>[
            'Informatie over de 538 TOP 50'=>'https://www.538.nl/muziek/hitlijsten/538-top-50',
            'Wijzigingen in de programmering vanaf 2027'=>'https://www.538.nl/radio/538-nieuws/artikelen/radio-538-trapt-2027-af-met-vernieuwde-programmering',
        ],
    ],
    'stubru'=>[
        'name'=>'Studio Brussel',
        'country'=>'BE',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Studio Brussel live luisteren | {brand}',
            'seoDescription'=>'Studio Brussel live luisteren: nieuwe muziek, Belgische artiesten, concerten en festivalverslaggeving op de Vlaamse radiozender van VRT.',
            'seoText'=>'Studio Brussel is een Vlaamse radiozender van VRT die nieuwe muziek en verschillende muziekstijlen samenbrengt. De zender geeft aandacht aan Belgische artiesten en doet verslag van concerten en festivals. Wie vooral muziek uit eerdere decennia zoekt, kan daarnaast De Tijdloze ontdekken; dat is een afzonderlijk digitaal VRT-station.',
        ],
        'sources'=>[
            'Studio Brussel bij VRT'=>'https://www.vrt.be/nl/ons-aanbod/studio-brussel',
        ],
    ],
    'willy'=>[
        'name'=>'Willy',
        'country'=>'BE',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Willy live luisteren | {brand}',
            'seoDescription'=>'Willy live luisteren: Belgische rockradio met uiteenlopende rockstijlen en de Willy 1000.',
            'seoText'=>'Willy is een Belgische rockradiozender. De Willy 1000 bundelt rockmuziek in uiteenlopende stijlen, van stevige nummers tot rustigere platen, gekozen door luisteraars. Het aanbod is breder dan één rocksubgenre. Voor wie de uitzending buiten het normale digitale radiobereik wil volgen, biedt Willy ook online luistermogelijkheden.',
        ],
        'sources'=>[
            'Informatie over de Willy 1000'=>'https://www.willy.radio/programmas/het-beste-uit-de-willy-1000',
            'Luisteren naar Willy'=>'https://www.willy.radio/hoe-luisteren',
        ],
    ],
    'tijdloze'=>[
        'name'=>'De Tijdloze',
        'country'=>'BE',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'De Tijdloze live luisteren | {brand}',
            'seoDescription'=>'De Tijdloze live luisteren: digitale radio van VRT met muziek uit verschillende decennia en De Tijdloze 100.',
            'seoText'=>'De Tijdloze is sinds 1 november 2022 een digitaal radiostation van VRT, met muziek die verschillende generaties overspant. Het station heeft eigen muziekprogramma’s, waaronder De Tijdloze Dansant en De Tijdloze Jaren 90. De jaarlijkse De Tijdloze 100 is een bekende eindejaarslijst. De zender is afzonderlijk van Studio Brussel te beluisteren, onder meer online en via DAB+.',
        ],
        'sources'=>[
            'De Tijdloze bij VRT'=>'https://www.vrt.be/nl/ons-aanbod/de-tijdloze',
        ],
    ],
    'npo2'=>[
        'name'=>'NPO Radio 2',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'NPO Radio 2 live luisteren | {brand}',
            'seoDescription'=>'NPO Radio 2 live luisteren: popmuziek uit verschillende decennia, radioprogramma’s en de jaarlijkse Top 2000.',
            'seoText'=>'NPO Radio 2 combineert popmuziek uit verschillende perioden met radioprogramma’s. De jaarlijkse Top 2000 is een belangrijk onderdeel van het eindejaarsaanbod. Bij NPO Radio 2 kun je de lijst bekijken, inclusief de volgorde van nummers en uitzendinformatie. De stream op deze pagina is de reguliere NPO Radio 2-uitzending, dus geen doorlopend Top 2000-themanet buiten de uitzendperiode.',
        ],
        'sources'=>[
            'De officiële Top 2000'=>'https://www.nporadio2.nl/top2000',
        ],
    ],
    '538'=>[
        'name'=>'Radio 538',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Radio 538 live luisteren | {brand}',
            'seoDescription'=>'Luister live naar Radio 538, de reguliere uitzending met actuele hits en dj-programma’s. Bekijk beschikbare track- en programma-informatie.',
            'seoText'=>'Op deze pagina luister je live naar de reguliere Radio 538-uitzending, met actuele hits en programma’s van radio-dj’s. De hoofdzender is een andere stream dan het digitale themakanaal 538 Top 50. Wie vooral muziek wil horen, kan ook kiezen voor 538 Non-Stop; voor een dancegerichte selectie is 538 Dance Department een apart kanaal.',
        ],
    ],
    'tukkerfm'=>[
        'name'=>'Tukker FM',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Tukker FM live luisteren | {brand}',
            'seoDescription'=>'Luister naar Tukker FM. Piratenmuziek, Nederlandstalige nummers en muziek uit de streek.',
            'seoText'=>'Piratenmuziek, Nederlandstalige nummers en muziek uit de streek.',
        ],
        'new'=>[
            'seoTitle'=>'Tukker FM live luisteren | {brand}',
            'seoDescription'=>'Piratenmuziek, Nederlandstalige liedjes en muziek uit de streek: luister live naar Tukker FM.',
            'seoText'=>'Tukker FM is een muziekzender voor liefhebbers van het repertoire dat je ook bij de traditionele radiopiraten hoort. Nederlandstalige liedjes en muziek met een regionaal karakter staan centraal. Wie vooral Nederlandse artiesten wil horen, kan ook RADIONL of NPO Sterren NL kiezen; Tukker FM heeft een eigen muziekselectie.',
        ],
    ],
    'qmusiclimburg'=>[
        'name'=>'Qmusic Limburg',
        'country'=>'LOCAL_NL',
        'old'=>[
            'seoTitle'=>'Qmusic Limburg live luisteren | {brand}',
            'seoDescription'=>'Luister naar Qmusic Limburg. De Limburgse editie van Qmusic, met muziek en regionale aandacht.',
            'seoText'=>'De Limburgse editie van Qmusic, met muziek en regionale aandacht.',
        ],
        'new'=>[
            'seoTitle'=>'Qmusic Limburg live radio luisteren | {brand}',
            'seoDescription'=>'Luister live naar Qmusic Limburg, de Limburgse editie van Qmusic met muziek en regionale aandacht.',
            'seoText'=>'Qmusic Limburg is de regionale Nederlandse editie van Qmusic. De stream is bedoeld voor luisteraars die de Limburgse uitzending zoeken in plaats van de landelijke Qmusic. Voor nieuws en programma’s uit de provincie is L1 Radio een andere keuze; de Vlaamse Radio 2 Limburg richt zich op Belgisch Limburg.',
        ],
    ],
    'veronica80s'=>[
        'name'=>'Radio Veronica De Beste 80\'s',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Radio Veronica De Beste 80\'s live luisteren | {brand}',
            'seoDescription'=>'Luister naar Radio Veronica De Beste 80\'s. Muziek uit de jaren tachtig, van pop tot rock.',
            'seoText'=>'Muziek uit de jaren tachtig, van pop tot rock.',
        ],
        'new'=>[
            'seoTitle'=>'Radio Veronica De Beste 80\'s live luisteren | {brand}',
            'seoDescription'=>'Luister naar Radio Veronica De Beste 80\'s: pop en rock uit de jaren tachtig via het digitale themakanaal.',
            'seoText'=>'Op Radio Veronica De Beste 80\'s draait het om muziek uit de jaren tachtig, van herkenbare popnummers tot rockhits. Deze aparte stream biedt een gerichte decenniumkeuze naast Radio Veronica. Vergelijk ook Sky Radio 80\'s Hits voor popklassiekers of KINK 80\'s voor een meer rockgerichte selectie.',
        ],
    ],
    'radio106070'=>[
        'name'=>'Radio 10 60\'s & 70\'s Hits',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Radio 10 60\'s & 70\'s Hits live luisteren | {brand}',
            'seoDescription'=>'Luister naar Radio 10 60\'s & 70\'s Hits. Hits uit de jaren zestig en zeventig.',
            'seoText'=>'Hits uit de jaren zestig en zeventig.',
        ],
        'new'=>[
            'seoTitle'=>'Radio 10 60\'s & 70\'s Hits live luisteren | {brand}',
            'seoDescription'=>'Radio 10 60\'s & 70\'s Hits live: muziek uit de jaren zestig en zeventig, apart van de reguliere Radio 10-uitzending.',
            'seoText'=>'Radio 10 60\'s & 70\'s Hits is het themakanaal voor muziek uit twee vroege popdecennia. Het geeft nummers uit de jaren zestig en zeventig een eigen plek, terwijl de gewone Radio 10 een bredere tijdspanne bestrijkt. Liefhebbers van oudere popmuziek kunnen ook NPO Radio 5 en Radio 10 Top 4000 ontdekken.',
        ],
    ],
    'radio10top4000'=>[
        'name'=>'Radio 10 Top 4000',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Radio 10 Top 4000 live luisteren | {brand}',
            'seoDescription'=>'Luister naar Radio 10 Top 4000. Muziek uit de Top 4000 van Radio 10.',
            'seoText'=>'Muziek uit de Top 4000 van Radio 10.',
        ],
        'new'=>[
            'seoTitle'=>'Radio 10 Top 4000 live luisteren | {brand}',
            'seoDescription'=>'Luister online naar Radio 10 Top 4000, het aparte muziekkanaal rond de bekende hitlijst van Radio 10.',
            'seoText'=>'Radio 10 Top 4000 is verbonden met de jaarlijkse muzieklijst van Radio 10. De themastream put uit de muziekwereld van die lijst en is niet hetzelfde als de actuele aftelling op de hoofdzender. Wil je één bepaald decennium horen, dan zijn de 60\'s & 70\'s-, 80\'s- en 90\'s-kanalen afzonderlijke alternatieven.',
        ],
    ],
    'joenonstop'=>[
        'name'=>'JOE Non-Stop',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'JOE Non-Stop live luisteren | {brand}',
            'seoDescription'=>'Luister naar JOE Non-Stop. Een doorlopend muziekkanaal van JOE.',
            'seoText'=>'Een doorlopend muziekkanaal van JOE.',
        ],
        'new'=>[
            'seoTitle'=>'JOE Non-Stop live luisteren | {brand}',
            'seoDescription'=>'JOE Non-Stop live luisteren: de Nederlandse doorlopende muziekstream naast de reguliere uitzending van JOE.',
            'seoText'=>'JOE Non-Stop is de Nederlandse themastream voor wie vooral muziek wil horen. Het kanaal is een aparte keuze naast JOE Nederland, dat herkenbare hits uit verschillende decennia met radioprogramma’s combineert. Verwar deze Nederlandse stream niet met de Belgische JOE of de Vlaamse JOE-themakanalen.',
        ],
    ],
    'sky0010'=>[
        'name'=>'Sky Radio 00\'s & 10\'s',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Sky Radio 00\'s & 10\'s live luisteren | {brand}',
            'seoDescription'=>'Luister naar Sky Radio 00\'s & 10\'s. Popmuziek uit de jaren nul en tien.',
            'seoText'=>'Popmuziek uit de jaren nul en tien.',
        ],
        'new'=>[
            'seoTitle'=>'Sky Radio 00\'s & 10\'s live luisteren | {brand}',
            'seoDescription'=>'Sky Radio 00\'s & 10\'s live luisteren: pophits uit 2000 tot en met 2019 in een aparte muziekstream.',
            'seoText'=>'Sky Radio 00\'s & 10\'s brengt twee opeenvolgende muziekdecennia bij elkaar. De digitale stream richt zich op popmuziek uit de jaren nul en tien, in plaats van de brede muziekselectie van Sky Radio. Wie uitsluitend oudere nummers zoekt kan overstappen naar Sky Radio 80\'s Hits; voor jaren negentig en nul is Qmusic 90s & 00s een andere keuze.',
        ],
    ],
    'sky80s'=>[
        'name'=>'Sky Radio 80\'s Hits',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Sky Radio 80\'s Hits live luisteren | {brand}',
            'seoDescription'=>'Luister naar Sky Radio 80\'s Hits. Popklassiekers uit de jaren tachtig.',
            'seoText'=>'Popklassiekers uit de jaren tachtig.',
        ],
        'new'=>[
            'seoTitle'=>'Sky Radio 80\'s Hits live luisteren | {brand}',
            'seoDescription'=>'Sky Radio 80\'s Hits live: vertrouwde popklassiekers uit de jaren tachtig in de online themastream.',
            'seoText'=>'Sky Radio 80\'s Hits kiest voor popmuziek uit de jaren tachtig. Het is een afzonderlijk digitaal kanaal naast de algemene Sky Radio-uitzending en haar andere themakanalen. Voor een bredere jaren tachtig-selectie kun je Radio 10 80\'s Hits of Radio Veronica De Beste 80\'s vergelijken.',
        ],
    ],
    'skyhitswork'=>[
        'name'=>'Sky Radio Hits@Work',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Sky Radio Hits@Work live luisteren | {brand}',
            'seoDescription'=>'Luister naar Sky Radio Hits@Work. Muziek voor tijdens het werken.',
            'seoText'=>'Muziek voor tijdens het werken.',
        ],
        'new'=>[
            'seoTitle'=>'Sky Radio Hits@Work live luisteren | {brand}',
            'seoDescription'=>'Sky Radio Hits@Work live: een muzikale achtergrond tijdens het werken, via de aparte Sky Radio-stream.',
            'seoText'=>'Sky Radio Hits@Work is een themakanaal dat aansluit bij een werkdag of andere momenten waarop je muziek op de achtergrond wilt. Het is niet dezelfde stream als de hoofdzender Sky Radio. Zoek je iets rustigers, dan zijn Sky Radio Smooth Hits en Love Songs passende alternatieven; voor meer algemene pophits is er Sky Radio Hits.',
        ],
    ],
    'skytop1000'=>[
        'name'=>'Sky Radio Top 1000',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Sky Radio Top 1000 live luisteren | {brand}',
            'seoDescription'=>'Luister naar Sky Radio Top 1000. Hits uit de Top 1000 van Sky Radio.',
            'seoText'=>'Hits uit de Top 1000 van Sky Radio.',
        ],
        'new'=>[
            'seoTitle'=>'Sky Radio Top 1000 live luisteren | {brand}',
            'seoDescription'=>'Sky Radio Top 1000 live luisteren: een digitale muziekstream rond de Top 1000 van Sky Radio.',
            'seoText'=>'Sky Radio Top 1000 sluit aan bij de bekende hitlijst van Sky Radio. De selectie is gericht op herkenbare nummers uit de wereld van die lijst, niet op een gegarandeerde live aftelling. Je kunt daarnaast de reguliere Sky Radio-uitzending kiezen of Radio 10 Top 4000 ontdekken als je meer muzieklijstkanalen zoekt.',
        ],
    ],
    'skysmooth'=>[
        'name'=>'Sky Radio Smooth Hits',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Sky Radio Smooth Hits live luisteren | {brand}',
            'seoDescription'=>'Luister naar Sky Radio Smooth Hits. Rustige, melodieuze hits.',
            'seoText'=>'Rustige, melodieuze hits.',
        ],
        'new'=>[
            'seoTitle'=>'Sky Radio Smooth Hits live luisteren | {brand}',
            'seoDescription'=>'Sky Radio Smooth Hits live: rustige, melodieuze muziek voor ontspannen luistermomenten.',
            'seoText'=>'Sky Radio Smooth Hits biedt een rustigere muziekselectie dan een algemeen hitskanaal. De themastream past bij momenten waarop melodieuze popmuziek de achtergrond vormt. Sky Radio Love Songs legt meer nadruk op liefdesliedjes, terwijl Sublime Sunday Chill een andere ontspannen muzikale richting heeft.',
        ],
    ],
    'skysummer'=>[
        'name'=>'Sky Radio Summer Hits',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Sky Radio Summer Hits live luisteren | {brand}',
            'seoDescription'=>'Luister naar Sky Radio Summer Hits. Een themakanaal met zomerse hits.',
            'seoText'=>'Een themakanaal met zomerse hits.',
        ],
        'new'=>[
            'seoTitle'=>'Sky Radio Summer Hits live luisteren | {brand}',
            'seoDescription'=>'Sky Radio Summer Hits live luisteren: zomerse pophits via het aparte themakanaal van Sky Radio.',
            'seoText'=>'Sky Radio Summer Hits is een digitale zender rond het zomergevoel. De muziekselectie verschilt van de algemene Sky Radio-uitzending en de rustigere Smooth Hits-stream. Wie liever een ander zomers muziekprofiel hoort kan Qmusic Summer bekijken wanneer dat thema actief is. De omroep bepaalt de actuele invulling en beschikbaarheid.',
        ],
    ],
    'sublimejazz'=>[
        'name'=>'Sublime Jazz',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Sublime Jazz live luisteren | {brand}',
            'seoDescription'=>'Luister naar Sublime Jazz. Een muziekkanaal met jazz.',
            'seoText'=>'Een muziekkanaal met jazz.',
        ],
        'new'=>[
            'seoTitle'=>'Sublime Jazz live luisteren | {brand}',
            'seoDescription'=>'Sublime Jazz live luisteren: de aparte jazzstream binnen het muziekaanbod van Sublime.',
            'seoText'=>'Sublime Jazz geeft jazz een eigen plaats naast de bredere mix van jazz, soul en groove op Sublime. Dit digitale kanaal is bedoeld voor luisteraars die specifiek die muziekstijl zoeken. Wie jazz graag afwisselt met andere genres kan ook Concertzender of Radio 10 Soul & Jazz ontdekken.',
        ],
    ],
    'sublimesoul'=>[
        'name'=>'Sublime Soul Classics',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Sublime Soul Classics live luisteren | {brand}',
            'seoDescription'=>'Luister naar Sublime Soul Classics. Soulklassiekers van Sublime.',
            'seoText'=>'Soulklassiekers van Sublime.',
        ],
        'new'=>[
            'seoTitle'=>'Sublime Soul Classics live luisteren | {brand}',
            'seoDescription'=>'Sublime Soul Classics live: soulklassiekers in een afzonderlijk digitaal kanaal van Sublime.',
            'seoText'=>'Sublime Soul Classics richt zich op de klassieke soultraditie. Het themakanaal is te onderscheiden van Sublime Jazz en de stream Sublime R&B 90\'s & 00\'s, die een andere periode en stijl benadrukt. Kies Soul Classics als je vooral oudere soulnummers zoekt in plaats van een brede popselectie.',
        ],
    ],
    'sublimechill'=>[
        'name'=>'Sublime Sunday Chill',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Sublime Sunday Chill live luisteren | {brand}',
            'seoDescription'=>'Luister naar Sublime Sunday Chill. Ontspannen muziek van Sublime.',
            'seoText'=>'Ontspannen muziek van Sublime.',
        ],
        'new'=>[
            'seoTitle'=>'Sublime Sunday Chill live luisteren | {brand}',
            'seoDescription'=>'Sublime Sunday Chill live: ontspannen muziek uit het afzonderlijke digitale aanbod van Sublime.',
            'seoText'=>'Sublime Sunday Chill legt de nadruk op een ontspannen luisterervaring. Het kanaal biedt een rustigere keuze naast de jazz- en soulstreams van Sublime en is niet afhankelijk van het kiezen van een bepaald programma op de hoofdzender. Voor een andere rustige muzieksfeer zijn Pinguin Pluche en Sky Radio Smooth Hits ook te ontdekken.',
        ],
    ],
    'sublimerb'=>[
        'name'=>'Sublime R&B 90\'s & 00\'s',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Sublime R&B 90\'s & 00\'s live luisteren | {brand}',
            'seoDescription'=>'Luister naar Sublime R&B 90\'s & 00\'s. R&B uit de jaren negentig en nul.',
            'seoText'=>'R&B uit de jaren negentig en nul.',
        ],
        'new'=>[
            'seoTitle'=>'Sublime R&B 90\'s & 00\'s live luisteren | {brand}',
            'seoDescription'=>'Sublime R&B 90\'s & 00\'s live luisteren: rhythm-and-blues uit de jaren negentig en nul.',
            'seoText'=>'Sublime R&B 90\'s & 00\'s richt zich op rhythm-and-blues uit de periode 1990 tot en met 2009. De stream geeft die twee decennia een eigen plek naast Sublime Soul Classics, dat een ander muzikaal tijdvak benadrukt. Voor een breder genreaanbod met onder meer R&B kun je ook NPO BLEND beluisteren.',
        ],
    ],
    'radiobene'=>[
        'name'=>'Radio Bene',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'Radio Bene live luisteren | {brand}',
            'seoDescription'=>'Radio Bene live luisteren: Vlaamse en Nederlandstalige artiesten en vertrouwde evergreens bij VRT.',
            'seoText'=>'Radio Bene is een digitaal VRT-kanaal met aandacht voor vertrouwde liedjes en muziek van Vlaamse en Nederlandstalige artiesten. Het station vult het brede Radio 2-aanbod aan.',
        ],
        'new'=>[
            'seoTitle'=>'Radio Bene live luisteren | {brand}',
            'seoDescription'=>'Radio Bene live luisteren: Vlaamse en Nederlandstalige liedjes en vertrouwde muziek binnen het VRT-aanbod.',
            'seoText'=>'Radio Bene is een digitaal VRT-kanaal met aandacht voor Nederlandstalige en Vlaamse artiesten en muziek die bij verschillende generaties bekend is. Het is een aparte muziekkeuze naast de regionale Radio 2-uitzendingen. Wie vooral een rustige selectie zoekt kan Radio 2 Relax kiezen; voor muziek uit de Lage Landen is JOE Lage Landen een alternatief.',
        ],
    ],
    'klaracontinuo'=>[
        'name'=>'Klara Continuo',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'Klara Continuo live luisteren | {brand}',
            'seoDescription'=>'Klara Continuo live luisteren: Het digitale VRT-kanaal voor doorlopende klassieke muziek.',
            'seoText'=>'Klara Continuo biedt klassieke muziek als doorlopend luisteraanbod naast de reguliere Klara-programmering. Het kanaal is bedoeld voor wie vooral naar de muziek zelf wil luisteren.',
        ],
        'new'=>[
            'seoTitle'=>'Klara Continuo live luisteren | {brand}',
            'seoDescription'=>'Klara Continuo live: doorlopende klassieke muziek van VRT, naast de reguliere Klara-uitzending.',
            'seoText'=>'Klara Continuo is het digitale kanaal van VRT voor luisteraars die klassieke muziek als doorlopend programma willen horen. Klara zelf combineert klassieke muziek met een bredere radioprogrammering. Dit zijn afzonderlijke streams; NPO Klassiek en classicnl bieden vergelijkbare luisterkeuzes uit Nederland.',
        ],
    ],
    'radio2antwerpen'=>[
        'name'=>'Radio 2 Antwerpen',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'Radio 2 Antwerpen live luisteren | {brand}',
            'seoDescription'=>'Radio 2 Antwerpen live luisteren: De regionale VRT-editie voor Antwerpen.',
            'seoText'=>'Radio 2 Antwerpen combineert de gedeelde Vlaamse Radio 2-programmering met de regionale editie voor Antwerpen. Regionale momenten onderscheiden deze stream van de andere provinciale versies.',
        ],
        'new'=>[
            'seoTitle'=>'Radio 2 Antwerpen live luisteren | {brand}',
            'seoDescription'=>'Radio 2 Antwerpen live luisteren: de regionale Antwerpse editie van VRT Radio 2.',
            'seoText'=>'Radio 2 Antwerpen combineert de gezamenlijke Vlaamse Radio 2-uitzending met de regionale editie voor Antwerpen. Het onderscheid met de andere Radio 2-streams zit met name in regionale uitzendmomenten, niet in een volledig afzonderlijke muziekzender. Kies deze editie als je specifiek de Antwerpse uitzending zoekt.',
        ],
    ],
    'radio2oostvlaanderen'=>[
        'name'=>'Radio 2 Oost-Vlaanderen',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'Radio 2 Oost-Vlaanderen live luisteren | {brand}',
            'seoDescription'=>'Radio 2 Oost-Vlaanderen live luisteren: De VRT-editie voor Oost-Vlaanderen.',
            'seoText'=>'De Oost-Vlaamse versie van Radio 2 is bedoeld voor luisteraars die de regionale uitzendingen uit Oost-Vlaanderen willen volgen. Een groot deel van het overige programma wordt gedeeld met Radio 2 in andere provincies.',
        ],
        'new'=>[
            'seoTitle'=>'Radio 2 Oost-Vlaanderen live luisteren | {brand}',
            'seoDescription'=>'Radio 2 Oost-Vlaanderen live: luister naar de Oost-Vlaamse editie van de publieke VRT-zender.',
            'seoText'=>'Radio 2 Oost-Vlaanderen geeft luisteraars toegang tot de regionale uitzending voor Oost-Vlaanderen. De zender deelt een groot deel van zijn programmering met de andere provinciale Radio 2-edities. Voor een andere regio kun je rechtstreeks kiezen voor Radio 2 West-Vlaanderen, Antwerpen of Vlaams-Brabant.',
        ],
    ],
    'radio2westvlaanderen'=>[
        'name'=>'Radio 2 West-Vlaanderen',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'Radio 2 West-Vlaanderen live luisteren | {brand}',
            'seoDescription'=>'Radio 2 West-Vlaanderen live luisteren: VRT-radio met de West-Vlaamse regionale editie.',
            'seoText'=>'Deze Radio 2-stream volgt de regionale editie voor West-Vlaanderen. Naast de gezamenlijke Vlaamse programmering biedt de versie regionale uitzendingen voor West-Vlaanderen.',
        ],
        'new'=>[
            'seoTitle'=>'Radio 2 West-Vlaanderen live luisteren | {brand}',
            'seoDescription'=>'Radio 2 West-Vlaanderen live luisteren: de West-Vlaamse regionale Radio 2-stream van VRT.',
            'seoText'=>'Radio 2 West-Vlaanderen is de provinciale editie van het Vlaamse Radio 2-netwerk. Je kiest deze stream voor de regionale uitzendmomenten uit West-Vlaanderen; de gemeenschappelijke programma’s worden ook door andere Radio 2-edities uitgezonden. De Oost-Vlaamse en Antwerpse versies hebben afzonderlijke luisterpagina’s.',
        ],
    ],
    'radio2vlaamsbrabant'=>[
        'name'=>'Radio 2 Vlaams-Brabant',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'Radio 2 Vlaams-Brabant live luisteren | {brand}',
            'seoDescription'=>'Radio 2 Vlaams-Brabant live luisteren: De regionale VRT-stream voor Vlaams-Brabant.',
            'seoText'=>'Radio 2 Vlaams-Brabant geeft toegang tot de regionale editie voor Vlaams-Brabant. De uitzendingen zijn onderdeel van het Radio 2-netwerk, met provinciale en gezamenlijk uitgezonden programma\'s.',
        ],
        'new'=>[
            'seoTitle'=>'Radio 2 Vlaams-Brabant live luisteren | {brand}',
            'seoDescription'=>'Radio 2 Vlaams-Brabant live: de regionale VRT Radio 2-uitzending voor Vlaams-Brabant.',
            'seoText'=>'Radio 2 Vlaams-Brabant maakt deel uit van het Vlaamse Radio 2-netwerk en biedt de regionale editie voor Vlaams-Brabant. De stream combineert gezamenlijke uitzendingen met provinciale momenten. Voor nieuws en programma’s uit een andere provincie kies je de Radio 2-versie voor die regio, zoals Limburg of Antwerpen.',
        ],
    ],
    'qfouteradio'=>[
        'name'=>'Q-Foute Radio',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'Q-Foute Radio live luisteren | {brand}',
            'seoDescription'=>'Q-Foute Radio live luisteren: Vlaamse feesthits en herkenbare meezingers van Qmusic.',
            'seoText'=>'Q-Foute Radio is het Vlaamse themakanaal voor uitbundige hits en guilty pleasures. Het aanbod sluit aan bij de foute muziektraditie van Qmusic.',
        ],
        'new'=>[
            'seoTitle'=>'Q-Foute Radio live luisteren | {brand}',
            'seoDescription'=>'Q-Foute Radio live luisteren: Vlaamse feesthits en guilty pleasures uit het aanbod van Qmusic België.',
            'seoText'=>'Q-Foute Radio is de Vlaamse digitale muziekstream rond foute hits, meezingers en uitbundige muziek. Het kanaal vormt een afzonderlijke feestkeuze naast Qmusic België. In Nederland is Qmusic Het Foute Uur als eigen zender opgenomen; het gaat om een andere stream, niet om dezelfde Vlaamse uitzending.',
        ],
    ],
    'qallstars'=>[
        'name'=>'Q-Allstars',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'Q-Allstars live luisteren | {brand}',
            'seoDescription'=>'Q-Allstars live luisteren: Bekende Qmusic-hits uit eerdere jaren.',
            'seoText'=>'Q-Allstars brengt herkenbare muziek uit de geschiedenis van de hitradio bijeen. Het kanaal vormt een alternatief voor de actuele hitprogrammering op Qmusic België.',
        ],
        'new'=>[
            'seoTitle'=>'Q-Allstars live luisteren | {brand}',
            'seoDescription'=>'Q-Allstars live: herkenbare hits uit eerdere jaren, in het Vlaamse digitale Qmusic-aanbod.',
            'seoText'=>'Q-Allstars is een Vlaams themakanaal van Qmusic dat draait rond bekende hits uit het verleden. Daarmee biedt het een andere luisterkeuze dan de actuele hitprogrammering op Qmusic België. Wie meer feestmuziek wil horen kan Q-Foute Radio kiezen, terwijl JOE 80s & 90s zich op specifieke oudere decennia richt.',
        ],
    ],
    'joegold'=>[
        'name'=>'JOE Gold',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'JOE Gold live luisteren | {brand}',
            'seoDescription'=>'JOE Gold live luisteren: Klassieke pophits en muzikale herinneringen uit Vlaanderen.',
            'seoText'=>'JOE Gold is een themakanaal van JOE met een nadruk op oudere, herkenbare hits. Wie de muziek van eerdere generaties wil herontdekken, vindt hier een ander aanbod dan op de hoofdzender.',
        ],
        'new'=>[
            'seoTitle'=>'JOE Gold live luisteren | {brand}',
            'seoDescription'=>'JOE Gold live luisteren: oudere en herkenbare pophits via een apart Vlaams JOE-kanaal.',
            'seoText'=>'JOE Gold verzamelt oudere, vertrouwde hits in een eigen digitale muziekselectie. De stream behoort tot het Vlaamse JOE-aanbod en is bedoeld voor wie liever teruggrijpt naar muziek van eerdere generaties. JOE 80s & 90s heeft een specifieker decenniumprofiel, terwijl JOE Top 2000 aansluit bij de muzieklijst van JOE.',
        ],
    ],
    'joe80s90s'=>[
        'name'=>'JOE 80s & 90s',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'JOE 80s & 90s live luisteren | {brand}',
            'seoDescription'=>'JOE 80s & 90s live luisteren: Pop- en radiohits uit de jaren tachtig en negentig.',
            'seoText'=>'Op JOE 80s & 90s staan twee herkenbare muziekdecennia centraal. Het Vlaamse kanaal brengt de popmuziek uit de jaren tachtig en negentig samen in één luisteromgeving.',
        ],
        'new'=>[
            'seoTitle'=>'JOE 80s & 90s live luisteren | {brand}',
            'seoDescription'=>'JOE 80s & 90s live: Vlaamse radio met pophits uit de jaren tachtig en negentig.',
            'seoText'=>'JOE 80s & 90s combineert twee populaire popdecennia in één digitale stream. Het is een apart Vlaams JOE-kanaal naast de hoofdzender en JOE Gold. Wie een andere verdeling van oudere muziek zoekt kan ook De Tijdloze of JOE Top 2000 ontdekken; de verschillende zenders hebben hun eigen selectie.',
        ],
    ],
    'joetop2000'=>[
        'name'=>'JOE Top 2000',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'JOE Top 2000 live luisteren | {brand}',
            'seoDescription'=>'JOE Top 2000 live luisteren: Bekende nummers uit de Vlaamse JOE-hitlijstwereld.',
            'seoText'=>'JOE Top 2000 sluit aan bij de bekende muzieklijst van JOE. Het themakanaal is gericht op herkenbare liedjes die bij meerdere generaties luisteraars in het geheugen zitten.',
        ],
        'new'=>[
            'seoTitle'=>'JOE Top 2000 live luisteren | {brand}',
            'seoDescription'=>'JOE Top 2000 live luisteren: het Vlaamse muziekkanaal rond de bekende hitlijst van JOE.',
            'seoText'=>'JOE Top 2000 is het themakanaal rond de Top 2000 van het Vlaamse JOE. Het biedt vertrouwde nummers uit de muziekwereld van die lijst. Deze stream is niet de Nederlandse Top 2000 van NPO Radio 2 en staat ook los van Radio 10 Top 4000. Voor andere JOE-selecties zijn Gold en 80s & 90s beschikbaar.',
        ],
    ],
    'joeeasy'=>[
        'name'=>'JOE Easy',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'JOE Easy live luisteren | {brand}',
            'seoDescription'=>'JOE Easy live luisteren: Een rustiger muziekselectie binnen het Vlaamse JOE-aanbod.',
            'seoText'=>'JOE Easy biedt een kalmere selectie voor luistermomenten waarop een uitgesproken energieke radiozender minder passend is. Het is een afzonderlijk digitaal kanaal van JOE.',
        ],
        'new'=>[
            'seoTitle'=>'JOE Easy live luisteren | {brand}',
            'seoDescription'=>'JOE Easy live: een kalmere muzikale selectie binnen het Vlaamse digitale aanbod van JOE.',
            'seoText'=>'JOE Easy kiest voor een rustigere luisterrichting binnen de Vlaamse JOE-familie. Het is een eigen muziekstream, bedoeld voor momenten waarop je liever geen energieke hitselectie hoort. Radio 2 Relax en Sky Radio Smooth Hits bieden andere ontspannen muziekprofielen; JOE Gold is een alternatief voor oudere vertrouwde nummers.',
        ],
    ],
    'joelagelanden'=>[
        'name'=>'JOE Lage Landen',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'JOE Lage Landen live luisteren | {brand}',
            'seoDescription'=>'JOE Lage Landen live luisteren: Muziek uit Nederland en Vlaanderen bij JOE.',
            'seoText'=>'JOE Lage Landen geeft muziek uit de Lage Landen een eigen plek in het Vlaamse radioaanbod. Het themakanaal is interessant voor luisteraars die artiesten van dichter bij huis zoeken.',
        ],
        'new'=>[
            'seoTitle'=>'JOE Lage Landen live luisteren | {brand}',
            'seoDescription'=>'JOE Lage Landen live luisteren: muziek uit Nederland en Vlaanderen in een afzonderlijk JOE-kanaal.',
            'seoText'=>'JOE Lage Landen geeft muziek uit de Lage Landen een eigen plek binnen het Vlaamse JOE-aanbod. Kies deze stream als je artiesten en nummers van dichter bij huis wilt ontdekken. Radio Bene en 100% NL zijn andere radiozenders met aandacht voor muziek uit de Nederlandse taalregio, maar hebben elk hun eigen programmering.',
        ],
    ],
    'willyclassx'=>[
        'name'=>'Willy Class X',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'Willy Class X live luisteren | {brand}',
            'seoDescription'=>'Willy Class X live luisteren: Rockklassiekers en gitaarmuziek uit het Vlaamse Willy-aanbod.',
            'seoText'=>'Willy Class X is een digitaal rockkanaal van Willy. Het legt de nadruk op herkenbare muziek uit de rockgeschiedenis en vormt een aanvulling op het bredere Willy-programma.',
        ],
        'new'=>[
            'seoTitle'=>'Willy Class X live luisteren | {brand}',
            'seoDescription'=>'Willy Class X live luisteren: Vlaamse rockklassiekers en gitaarmuziek in het digitale Willy-aanbod.',
            'seoText'=>'Willy Class X richt zich op herkenbare rockmuziek uit eerdere perioden. De afzonderlijke stream is een aanvulling op de reguliere Vlaamse rockzender Willy. Voor andere rockselecties zijn De Tijdloze en Arrow Classic Rock interessant, terwijl Pinguin On The Rocks een steviger alternatief biedt.',
        ],
    ],
    'playnostalgie'=>[
        'name'=>'Play Nostalgie',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'Play Nostalgie live luisteren | {brand}',
            'seoDescription'=>'Play Nostalgie live luisteren: Herkenbare hits en muziekherinneringen uit Vlaanderen.',
            'seoText'=>'Play Nostalgie brengt vertrouwde popmuziek en hits uit verschillende decennia samen. Het Vlaamse station richt zich op luisteraars die graag bekende nummers terughoren.',
        ],
        'new'=>[
            'seoTitle'=>'Play Nostalgie live luisteren | {brand}',
            'seoDescription'=>'Play Nostalgie live: herkenbare Vlaamse radiohits en popmuziek uit verschillende generaties.',
            'seoText'=>'Play Nostalgie brengt vertrouwde popmuziek uit verschillende decennia samen in de Vlaamse radio-uitzending. Luister naar deze hoofdzender voor de bredere muziekselectie. Nostalgie Plus is een afzonderlijke keuze met meer nadruk op oudere klassiekers; JOE Gold biedt een ander Vlaams aanbod rond herkenbare oudere hits.',
        ],
    ],
    'nostalgieplus'=>[
        'name'=>'Nostalgie Plus',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'Nostalgie Plus live luisteren | {brand}',
            'seoDescription'=>'Nostalgie Plus live luisteren: Oudere muziekklassiekers van het Vlaamse Nostalgie-aanbod.',
            'seoText'=>'Nostalgie Plus is de aanvullende Vlaamse zender voor luisteraars die vooral oudere hits en evergreens waarderen. Het aanbod verschilt van de reguliere Play Nostalgie-uitzending.',
        ],
        'new'=>[
            'seoTitle'=>'Nostalgie Plus live luisteren | {brand}',
            'seoDescription'=>'Nostalgie Plus live luisteren: oudere muziekklassiekers uit het Vlaamse Nostalgie-aanbod.',
            'seoText'=>'Nostalgie Plus richt zich op luisteraars die oudere hits en evergreens willen horen. Het kanaal heeft een eigen digitale stream naast de bredere Play Nostalgie-uitzending. Vergelijk het met JOE Gold of Radio Bene als je graag vertrouwde muziek van eerdere generaties beluistert.',
        ],
    ],
    'topradio'=>[
        'name'=>'TOPradio',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'TOPradio live luisteren | {brand}',
            'seoDescription'=>'TOPradio live luisteren: Elektronische muziek en dancehits uit Vlaanderen.',
            'seoText'=>'TOPradio is een Vlaamse radiozender voor liefhebbers van dance en elektronische muziek. De combinatie van clubmuziek en radioprogramma\'s maakt het station een alternatief voor algemene hitradio.',
        ],
        'new'=>[
            'seoTitle'=>'TOPradio live luisteren | {brand}',
            'seoDescription'=>'TOPradio live luisteren: Vlaamse dance, elektronische muziek en clubgerichte radio.',
            'seoText'=>'TOPradio is een Vlaamse radiozender met een dancegericht muziekprofiel. Elektronische muziek en clubcultuur maken het aanbod anders dan algemene popradio. TOP2 biedt een afzonderlijke stream binnen dezelfde radiofamilie; Tomorrowland One World Radio en UNTZ zijn andere keuzes voor liefhebbers van elektronische muziek.',
        ],
    ],
    'oneworldradio'=>[
        'name'=>'Tomorrowland One World Radio',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'Tomorrowland One World Radio live luisteren | {brand}',
            'seoDescription'=>'Tomorrowland One World Radio live luisteren: Elektronische muziek uit de wereld van Tomorrowland.',
            'seoText'=>'One World Radio verbindt de muziekwereld van Tomorrowland met een doorlopende radio-uitzending. Luister naar elektronische muziek, dj-mixen en programma\'s rond de internationale dancecultuur.',
        ],
        'new'=>[
            'seoTitle'=>'Tomorrowland One World Radio live | {brand}',
            'seoDescription'=>'Tomorrowland One World Radio live: elektronische muziek, dj-mixen en radioshows van Tomorrowland.',
            'seoText'=>'One World Radio is de officiële radiozender van Tomorrowland. De muziekselectie omvat elektronische releases, dj-mixen en festivalsets, aangevuld met radioshows uit de internationale dancescene. Op deze pagina hoor je de internationale online stream; het is geen garantie dat een specifieke festivalset of regionale uitzending op dat moment te horen is.',
        ],
    ],
    'mentpopradio'=>[
        'name'=>'MENTpopradio',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'MENTpopradio live luisteren | {brand}',
            'seoDescription'=>'MENTpopradio live luisteren: De Vlaamse muziekzender uit het MENT-aanbod.',
            'seoText'=>'MENTpopradio is een Vlaamse muziekzender die aansluit bij het muziekmerk MENT. Het kanaal biedt een aanvullende luisterkeuze naast de grote landelijke Vlaamse hitzenders.',
        ],
        'new'=>[
            'seoTitle'=>'MENTpopradio live luisteren | {brand}',
            'seoDescription'=>'MENTpopradio live: Vlaamse popradio met actuele hits, Nederlandstalige muziek en muziek uit de 80s, 90s en 00s.',
            'seoText'=>'MENTpopradio is de radiozender uit het MENT-aanbod met een eigen popprofiel. De selectie combineert actuele Nederlandstalige pop en internationale hits uit onder meer de jaren tachtig, negentig en nul. De radiostream is te onderscheiden van de MENT-tv-kanalen. JOE België en Qmusic België bieden andere Vlaamse popselecties.',
        ],
    ],
    'top2'=>[
        'name'=>'TOP2',
        'country'=>'BE',
        'old'=>[
            'seoTitle'=>'TOP2 live luisteren | {brand}',
            'seoDescription'=>'TOP2 live luisteren: Een extra elektronisch muziekkanaal van TOPradio.',
            'seoText'=>'TOP2 is een afzonderlijk digitaal kanaal binnen het aanbod van TOPradio. Het is gericht op luisteraars die elektronische muziek willen ontdekken buiten de reguliere TOPradio-uitzending.',
        ],
        'new'=>[
            'seoTitle'=>'TOP2 live luisteren | {brand}',
            'seoDescription'=>'TOP2 live luisteren: het afzonderlijke elektronische muziekkanaal binnen het Vlaamse TOPradio-aanbod.',
            'seoText'=>'TOP2 biedt een aanvullende digitale muziekstream bij TOPradio. Kies dit kanaal wanneer je binnen elektronische muziek wilt wisselen van selectie zonder naar algemene hitradio over te stappen. De hoofdzender TOPradio, UNTZ en Tomorrowland One World Radio hebben ieder een eigen dancegericht aanbod.',
        ],
    ],
    'yoursaferadio'=>[
        'name'=>'Yoursafe Radio',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Yoursafe Radio live luisteren | {brand}',
            'seoDescription'=>'Yoursafe Radio live luisteren: Een Nederlandse muziekzender binnen het landelijke aanbod.',
            'seoText'=>'Yoursafe Radio is een Nederlandse radiozender met een eigen muziekprofiel. Het station biedt een alternatief voor de bekende grote Nederlandse hitzenders.',
        ],
        'new'=>[
            'seoTitle'=>'Yoursafe Radio live luisteren | {brand}',
            'seoDescription'=>'Yoursafe Radio live luisteren: de eigen Nederlandse radiostream naast andere landelijke muziekzenders.',
            'seoText'=>'Yoursafe Radio heeft een afzonderlijke Nederlandse livestream in het radio-overzicht. Dit is de eigen uitzending van Yoursafe, niet een themakanaal van de grotere Nederlandse hitstations. Vergelijk de muziekselectie tijdens het luisteren met andere Nederlandse zenders en wissel via de speler wanneer je een ander profiel zoekt.',
        ],
    ],
    'grootnieuwsradio'=>[
        'name'=>'Groot Nieuws Radio',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Groot Nieuws Radio live luisteren | {brand}',
            'seoDescription'=>'Groot Nieuws Radio live luisteren: Christelijke muziek, gesprekken en radioprogramma\'s.',
            'seoText'=>'Groot Nieuws Radio is een Nederlandse christelijke radiozender. Het programma combineert muziek met gesprekken en aandacht voor geloof en het dagelijks leven.',
        ],
        'new'=>[
            'seoTitle'=>'Groot Nieuws Radio live luisteren | {brand}',
            'seoDescription'=>'Groot Nieuws Radio live: christelijke muziek, gesprekken en programma’s over geloof en dagelijks leven.',
            'seoText'=>'Groot Nieuws Radio is een Nederlandse christelijke radiozender. Muziek wordt gecombineerd met gesprekken en onderwerpen rond geloof en het dagelijks leven. Het station onderscheidt zich zo van algemene muziek- en nieuwszenders. Radio Maria biedt eveneens geloofsgerichte radio, met een specifiek katholieke invalshoek.',
        ],
    ],
    'radiomaria'=>[
        'name'=>'Radio Maria',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Radio Maria live luisteren | {brand}',
            'seoDescription'=>'Radio Maria live luisteren: Katholieke radio met gebed, gesprekken en geloofsprogramma\'s.',
            'seoText'=>'Radio Maria Nederland richt zich op het katholieke geloof. De zender biedt onder meer gebed, bezinning en gesproken programma\'s en verschilt daarmee van reguliere muziekstations.',
        ],
        'new'=>[
            'seoTitle'=>'Radio Maria Nederland live luisteren | {brand}',
            'seoDescription'=>'Radio Maria Nederland live luisteren: katholieke radio met gebed, bezinning en gesproken programma’s.',
            'seoText'=>'Radio Maria Nederland is een katholieke radiozender met ruimte voor gebed, bezinning en gesprekken over geloof. De uitzendingen hebben daardoor een ander karakter dan de algemene muziekstreams. Groot Nieuws Radio is een andere Nederlandse christelijke zender, met een eigen mix van muziek en gesproken radio. Beide hebben een afzonderlijke luisterpagina.',
        ],
    ],
    'concertzender'=>[
        'name'=>'Concertzender',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Concertzender live luisteren | {brand}',
            'seoDescription'=>'Concertzender live luisteren: Klassieke muziek, jazz en avontuurlijke muziekprogramma\'s.',
            'seoText'=>'De Concertzender biedt samengestelde muziekprogramma\'s voor nieuwsgierige luisteraars. Naast klassieke muziek is er ruimte voor jazz, hedendaagse composities en andere muziek die minder vaak op algemene radio te horen is.',
        ],
        'new'=>[
            'seoTitle'=>'Concertzender live luisteren | {brand}',
            'seoDescription'=>'Concertzender live: klassieke muziek, jazz, hedendaagse composities en samengestelde muziekprogramma’s.',
            'seoText'=>'De Concertzender biedt samengestelde muziekprogramma’s voor luisteraars die graag verder kijken dan de gebruikelijke hitlijsten. Het aanbod omvat klassieke muziek, jazz en hedendaagse composities. Voor uitsluitend klassieke muziek kun je ook NPO Klassiek of Klara Continuo kiezen; Sublime Jazz heeft een gerichter jazzprofiel.',
        ],
    ],
    'pinguinindie'=>[
        'name'=>'Pinguin Indie',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Pinguin Indie live luisteren | {brand}',
            'seoDescription'=>'Pinguin Indie live luisteren: Onafhankelijke en alternatieve muziek van Pinguin Radio.',
            'seoText'=>'Pinguin Indie is het kanaal van Pinguin Radio voor alternatieve muziek en onafhankelijke artiesten. Het biedt luisteraars een gelegenheid om muziek buiten de gebruikelijke hitlijsten te ontdekken.',
        ],
        'new'=>[
            'seoTitle'=>'Pinguin Indie live luisteren | {brand}',
            'seoDescription'=>'Pinguin Indie live luisteren: alternatieve muziek en onafhankelijke artiesten binnen het Pinguin-netwerk.',
            'seoText'=>'Pinguin Indie is de muziekstream van Pinguin Radio voor alternatieve muziek en onafhankelijke artiesten. Het kanaal biedt ruimte om muziek te ontdekken buiten de gangbare hitlijsten. Pinguin Pop kiest een ander profiel, terwijl Pinguin On The Rocks en Pinguin Aardschok meer nadruk leggen op gitaarmuziek.',
        ],
    ],
    'pinguinontherocks'=>[
        'name'=>'Pinguin On The Rocks',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Pinguin On The Rocks live luisteren | {brand}',
            'seoDescription'=>'Pinguin On The Rocks live luisteren: Stevige gitaarmuziek uit het Pinguin Radio-aanbod.',
            'seoText'=>'Pinguin On The Rocks legt de nadruk op stevige rock en gitaarmuziek. Het kanaal bevindt zich tussen het brede alternatieve Pinguin-aanbod en het zwaardere Aardschok-profiel.',
        ],
        'new'=>[
            'seoTitle'=>'Pinguin On The Rocks live luisteren | {brand}',
            'seoDescription'=>'Pinguin On The Rocks live: stevige gitaarmuziek uit het Pinguin Radio-netwerk.',
            'seoText'=>'Pinguin On The Rocks is de rockgerichte keuze binnen het Pinguin-aanbod. Het kanaal onderscheidt zich van de indie- en popstreams door de nadruk op stevigere gitaarmuziek. Pinguin Aardschok biedt een zwaardere muziekselectie; KINK en Arrow Classic Rock zijn andere radiozenders met een eigen rockprofiel.',
        ],
    ],
    'pinguinaardschok'=>[
        'name'=>'Pinguin Aardschok',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Pinguin Aardschok live luisteren | {brand}',
            'seoDescription'=>'Pinguin Aardschok live luisteren: Metal en zware gitaarmuziek.',
            'seoText'=>'Pinguin Aardschok is gericht op het stevigste deel van de rockwereld, waaronder metal. Het onderscheidt zich van de toegankelijkere gitaarmuziek op Pinguin On The Rocks.',
        ],
        'new'=>[
            'seoTitle'=>'Pinguin Aardschok live luisteren | {brand}',
            'seoDescription'=>'Pinguin Aardschok live luisteren: metal en zware gitaarmuziek via het digitale Pinguin-kanaal.',
            'seoText'=>'Pinguin Aardschok richt zich op het zwaardere deel van de rockwereld, waaronder metal. Het is een andere luisterkeuze dan de meer algemene rockstream Pinguin On The Rocks of de alternatieve muziek op Pinguin Indie. Vergelijk ook KINK Distortion voor een afzonderlijke stevige rockselectie.',
        ],
    ],
    'pinguinpluche'=>[
        'name'=>'Pinguin Pluche',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Pinguin Pluche live luisteren | {brand}',
            'seoDescription'=>'Pinguin Pluche live luisteren: Rustige, toegankelijke muziek binnen het alternatieve radioaanbod.',
            'seoText'=>'Pinguin Pluche biedt een zachtere luisterrichting binnen de verschillende Pinguin-kanalen. Het is een keuze voor wie de muzikale eigenheid van Pinguin zoekt zonder een overheersend stevig rockgeluid.',
        ],
        'new'=>[
            'seoTitle'=>'Pinguin Pluche live luisteren | {brand}',
            'seoDescription'=>'Pinguin Pluche live: een zachtere, ontspannen muziekselectie uit het Pinguin Radio-aanbod.',
            'seoText'=>'Pinguin Pluche biedt een rustigere richting binnen het alternatieve muzieknetwerk. Wie de muzikale eigenheid van Pinguin zoekt maar liever geen stevige gitaarmuziek wil horen, kan hier een andere selectie ontdekken. Pinguin Groove en Sublime Sunday Chill zijn aanvullende keuzes voor een ontspannen luistermoment.',
        ],
    ],
    'pinguinworld'=>[
        'name'=>'Pinguin World',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Pinguin World live luisteren | {brand}',
            'seoDescription'=>'Pinguin World live luisteren: De wereldgerichte muziekselectie van Pinguin Radio.',
            'seoText'=>'Pinguin World is een apart muziekkanaal in het Pinguin-netwerk. Het biedt luisteraars de mogelijkheid om verder te kijken dan de reguliere indie- en rockselecties.',
        ],
        'new'=>[
            'seoTitle'=>'Pinguin World live luisteren | {brand}',
            'seoDescription'=>'Pinguin World live luisteren: een afzonderlijke wereldgerichte muziekstream binnen Pinguin Radio.',
            'seoText'=>'Pinguin World is de wereldgerichte luisterkeuze binnen het digitale Pinguin-aanbod. De stream geeft ruimte om buiten de gebruikelijke indie-, pop- en rockselecties te luisteren. Pinguin Showcase biedt een andere ontdekstream en Pinguin Groove legt een ander muzikaal accent. Het zijn afzonderlijke kanalen met elk een eigen uitzending.',
        ],
    ],
    'pinguinshowcase'=>[
        'name'=>'Pinguin Showcase',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Pinguin Showcase live luisteren | {brand}',
            'seoDescription'=>'Pinguin Showcase live luisteren: Een afzonderlijke muziekselectie uit het Pinguin Radio-netwerk.',
            'seoText'=>'Pinguin Showcase is een digitaal Pinguin-kanaal met een eigen muziekselectie. Het is bedoeld als aanvullende ontdekplek naast de vaste indie-, pop- en rockkanalen.',
        ],
        'new'=>[
            'seoTitle'=>'Pinguin Showcase live luisteren | {brand}',
            'seoDescription'=>'Pinguin Showcase live: ontdek de aparte muziekselectie binnen het alternatieve Pinguin Radio-netwerk.',
            'seoText'=>'Pinguin Showcase is een afzonderlijk digitaal muziekkanaal van Pinguin Radio. Het biedt een extra ontdekplek naast de vaste indie-, pop- en rockselecties, zonder dat je een andere algemene radiozender hoeft te zoeken. Wie een specifieker profiel wil, kan bijvoorbeeld Pinguin Indie of Pinguin Pop kiezen.',
        ],
    ],
    'pinguinvintage'=>[
        'name'=>'Pinguin Vintage',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Pinguin Vintage live luisteren | {brand}',
            'seoDescription'=>'Pinguin Vintage live luisteren: Muziekherinneringen uit het eigenzinnige Pinguin Radio-aanbod.',
            'seoText'=>'Pinguin Vintage biedt een aanvullende keuze voor liefhebbers van muziek met een terugblikkend karakter. Het kanaal heeft een eigen stream naast Pinguin Classics en de actuele indie-selectie.',
        ],
        'new'=>[
            'seoTitle'=>'Pinguin Vintage live luisteren | {brand}',
            'seoDescription'=>'Pinguin Vintage live: muziek met een terugblikkend karakter in het eigenzinnige Pinguin-aanbod.',
            'seoText'=>'Pinguin Vintage is de terugblikkende muziekkeuze binnen Pinguin Radio. De stream is een afzonderlijk kanaal naast Pinguin Classics en de actuele alternatieve selectie van Pinguin Indie. Wie het muzikale verleden op een andere manier wil ontdekken kan ook De Tijdloze of Pinguin Classics beluisteren.',
        ],
    ],
    'qmusicnl'=>[
        'name'=>'Qmusic Nederlandstalig',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'Qmusic Nederlandstalig live luisteren | {brand}',
            'seoDescription'=>'Qmusic Nederlandstalig live luisteren: Een Qmusic-kanaal voor muziek in de Nederlandse taal.',
            'seoText'=>'Qmusic Nederlandstalig richt zich op Nederlandstalige liedjes. Het digitale kanaal heeft een eigen muziekselectie naast de gewone Qmusic-uitzending en de andere Nederlandse Qmusic-themakanalen.',
        ],
        'new'=>[
            'seoTitle'=>'Qmusic Nederlandstalig live radio luisteren | {brand}',
            'seoDescription'=>'Qmusic Nederlandstalig live luisteren: muziek in de Nederlandse taal via een eigen Qmusic-themakanaal.',
            'seoText'=>'Qmusic Nederlandstalig is de digitale Qmusic-stream voor liedjes in het Nederlands. Het kanaal is een eigen keuze naast de reguliere Nederlandse Qmusic-uitzending en Qmusic Non-Stop. Voor een andere selectie van muziek van eigen bodem kun je ook 100% NL, RADIONL of NPO Sterren NL beluisteren.',
        ],
    ],
    'radiodecibel'=>[
        'name'=>'Radio Decibel',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Radio Decibel live radio luisteren | {brand}',
            'seoDescription'=>'Radio Decibel live luisteren: herkenbare hits met een energiek muziekprofiel en aandacht voor de jaren negentig.',
            'seoText'=>'Radio Decibel legt de nadruk op energieke, herkenbare muziek en profileert zich met de sound van de jaren negentig. Dit is de eigen online hoofdzender van Decibel. Voor andere muziek uit die periode kun je ook Qmusic 90s & 00s of Radio 10 90\'s Hits kiezen. Beschikbare trackinformatie wordt door de streambron geleverd.',
        ],
    ],
    'eftelingkids'=>[
        'name'=>'Efteling Kids Radio',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Efteling Kids Radio live luisteren | {brand}',
            'seoDescription'=>'Efteling Kids Radio live luisteren: kinderradio met muziek, Efteling-verhalen en aandacht voor het pretpark.',
            'seoText'=>'Efteling Kids Radio is de radiozender van de Efteling voor kinderen. Het luisteraanbod draait rond muziek en de wereld van het park, met onder meer Efteling-verhalen. De speler geeft toegang tot de live radio-uitzending, niet tot een zelf te kiezen sprookje of opname. Ketnet Hits is een andere digitale radiozender voor jonge luisteraars.',
        ],
    ],
    'gpradio'=>[
        'name'=>'GPR Sportradio',
        'country'=>'NL',
        'old'=>[
            'seoTitle'=>'GPR Sportradio live luisteren | {brand}',
            'seoDescription'=>'Luister live naar GPR Sportradio, voorheen Grand Prix Radio. Volg sportnieuws, Formule 1, analyses, verslaggeving en muziek.',
            'seoText'=>'GPR Sportradio is sinds 29 augustus 2026 de nieuwe naam van Grand Prix Radio. De Nederlandse zender combineert sportnieuws, interviews, analyses, muziek en verslaggeving over onder meer voetbal, wielrennen en autosport. Formule 1 blijft een belangrijk onderdeel van de programmering. De aanbieder bepaalt welke wedstrijden en uitzendingen live beschikbaar zijn.',
        ],
        'new'=>[
            'seoTitle'=>'GPR Sportradio live luisteren | {brand}',
            'seoDescription'=>'GPR Sportradio live luisteren, voorheen Grand Prix Radio: sportnieuws, interviews, analyses, muziek en Formule 1.',
            'seoText'=>'GPR Sportradio is sinds 29 augustus 2026 de nieuwe naam van Grand Prix Radio. De zender combineert sportnieuws, gesprekken, muziek en verslaggeving over onder meer autosport, voetbal en wielrennen. Formule 1 blijft onderdeel van het aanbod. De omroep bepaalt de programmering en eventuele beschikbaarheid van wedstrijdverslaggeving; een specifieke race wordt hier niet gegarandeerd.',
        ],
    ],
    'skyradio'=>[
        'name'=>'Sky Radio',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Sky Radio live luisteren | {brand}',
            'seoDescription'=>'Sky Radio live luisteren: doorlopende popmuziek en herkenbare hits, naast afzonderlijke Sky Radio-themakanalen.',
            'seoText'=>'Sky Radio is een Nederlandse radiozender met doorlopende muziek als uitgangspunt. De hoofdzender biedt een brede luisterkeuze, terwijl de digitale themakanalen een specifiekere selectie hebben. Kies bijvoorbeeld Sky Radio Hits@Work voor muziek tijdens het werken, Smooth Hits voor een rustigere sfeer of 00\'s & 10\'s voor twee popdecennia.',
        ],
    ],
    'radio10'=>[
        'name'=>'Radio 10',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Radio 10 live luisteren | {brand}',
            'seoDescription'=>'Radio 10 live luisteren: hits uit uiteenlopende muziekperiodes en programma’s rond bekende muzieklijsten.',
            'seoText'=>'Radio 10 brengt herkenbare hits uit verschillende muziekperiodes samen. De zender is onder meer bekend van de Top 4000. De hoofduitzending staat los van de digitale Radio 10 Top 4000-stream en de aparte decenniumkanalen. Wie zich op één tijdvak wil richten kan 60\'s & 70\'s Hits, 80\'s Hits of 90\'s Hits kiezen.',
        ],
    ],
    'veronica'=>[
        'name'=>'Radio Veronica',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Radio Veronica live luisteren | {brand}',
            'seoDescription'=>'Radio Veronica live luisteren: de landelijke uitzending, naast Veronica Non-Stop en De Beste 80\'s.',
            'seoText'=>'Radio Veronica biedt een landelijke muziekuitzending met een eigen programmering. Je luistert hier naar de hoofdzender. De afzonderlijke stream Radio Veronica Non-Stop is bedoeld voor een doorlopende muziekselectie; De Beste 80\'s richt zich op muziek uit de jaren tachtig. De twee themakanalen hebben elk een eigen luisterpagina.',
        ],
    ],
    '100nl'=>[
        'name'=>'100% NL',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'100% NL live luisteren | {brand}',
            'seoDescription'=>'100% NL live luisteren: muziek van Nederlandse bodem, radioprogramma’s en afzonderlijke themakanalen.',
            'seoText'=>'100% NL legt de nadruk op muziek van eigen bodem. De gewone radio-uitzending heeft een eigen programmering naast de digitale streams 100% NL Feest, Non-Stop en de decenniumkanalen. Zoek je specifiek liedjes in de Nederlandse taal, dan kun je ook Qmusic Nederlandstalig of NPO Sterren NL vergelijken.',
        ],
    ],
    'slam'=>[
        'name'=>'SLAM!',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'SLAM! live luisteren | {brand}',
            'seoDescription'=>'SLAM! live luisteren: dancegerichte radio, actuele muziek en dj-programma’s. Ontdek ook MixMarathon en The Boom Room.',
            'seoText'=>'SLAM! is een Nederlandse dancegerichte radiozender met muziek en radioprogramma’s. De reguliere uitzending is te onderscheiden van de digitale kanalen MixMarathon en The Boom Room, die eigen elektronische muziekselecties bieden. Voor een internationale dance-invalshoek kun je ook Tomorrowland One World Radio beluisteren.',
        ],
    ],
    'bnr'=>[
        'name'=>'BNR Nieuwsradio',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'BNR Nieuwsradio live nieuws luisteren | {brand}',
            'seoDescription'=>'BNR Nieuwsradio live luisteren: volg nieuws, actualiteit en gesprekken. Bekijk het actuele programma indien beschikbaar.',
            'seoText'=>'BNR Nieuwsradio is een Nederlandse nieuwszender voor luisteraars die ontwikkelingen en achtergronden willen volgen in plaats van een doorlopende muziekstream. Gesproken radio en actuele onderwerpen vormen de kern van het aanbod. NPO Radio 1 biedt een andere nieuwsgerichte uitzending, terwijl GPR Sportradio meer nadruk op sport legt.',
        ],
    ],
    'arrow'=>[
        'name'=>'Arrow Classic Rock',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Arrow Classic Rock live luisteren | {brand}',
            'seoDescription'=>'Arrow Classic Rock live luisteren: classic rock en gitaarmuziek. Bekijk het actuele nummer wanneer beschikbaar.',
            'seoText'=>'Arrow Classic Rock richt zich op classic rock en herkenbare gitaarmuziek uit de rockgeschiedenis. De zender biedt een ander profiel dan algemene popradio of uitsluitend actuele alternatieve muziek. Vergelijk ook KINK, Pinguin On The Rocks of het Vlaamse Willy Class X voor andere rockselecties.',
        ],
    ],
    'q10s'=>[
        'name'=>'Qmusic 10s',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Qmusic 10s live luisteren | {brand}',
            'seoDescription'=>'Qmusic 10s live: pophits uit 2010 tot en met 2019 via een afzonderlijke Nederlandse Qmusic-stream.',
            'seoText'=>'Qmusic 10s kiest muziek uit het decennium 2010–2019. De stream staat los van de reguliere Qmusic-uitzending en biedt een gerichter tijdvak dan de algemene Non-Stop-selectie. Sky Radio 00\'s & 10\'s en SLAM! 10\'s zijn andere keuzes voor luisteraars die muziek uit dezelfde periode willen vergelijken.',
        ],
    ],
    'qnonstop'=>[
        'name'=>'Qmusic Non-Stop',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Qmusic Non-Stop live luisteren | {brand}',
            'seoDescription'=>'Qmusic Non-Stop live luisteren: een doorlopende muziekselectie naast de reguliere Nederlandse Qmusic-uitzending.',
            'seoText'=>'Qmusic Non-Stop is een afzonderlijke muziekstream van Qmusic. Je kiest dit kanaal wanneer je vooral muziek wilt horen in plaats van de reguliere radioprogrammering. Qmusic 10s en Qmusic 90s & 00s richten zich op bepaalde decennia; Qmusic Nederlandstalig heeft juist de taal van de liedjes als uitgangspunt.',
        ],
    ],
    'qsummer'=>[
        'name'=>'Qmusic Summer',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Qmusic Summer live luisteren | {brand}',
            'seoDescription'=>'Qmusic Summer live luisteren: het zomerse thema van Qmusic, afhankelijk van de actuele seizoensstream.',
            'seoText'=>'Qmusic Summer is het zomerse thema binnen het Nederlandse Qmusic-aanbod. Qmusic gebruikt een wisselende themastream; rond andere seizoenen kan de muziekselectie veranderen, bijvoorbeeld naar kerstmuziek. Deze pagina garandeert daarom geen zomerprogramma buiten het betreffende seizoen. Sky Radio Summer Hits is een afzonderlijke zomerkeuze.',
        ],
    ],
    'qchristmas'=>[
        'name'=>'Qmusic Christmas',
        'country'=>'NL',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Qmusic Christmas live kerstradio | {brand}',
            'seoDescription'=>'Qmusic Christmas live: kerstmuziek via het Nederlandse Qmusic-thema wanneer de kerststream actief is.',
            'seoText'=>'Qmusic Christmas is het kerstthema van de Nederlandse Qmusic. Het sluit aan op de wisselende themastream van de omroep, die buiten het kerstseizoen een andere invulling kan krijgen. Wanneer de kerstzenders beschikbaar zijn, kun je ook Sky Radio Christmas of het Vlaamse JOE Christmas kiezen voor een andere kerstselectie.',
        ],
    ],
    'joechristmas'=>[
        'name'=>'JOE Christmas',
        'country'=>'BE',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'JOE Christmas live kerstradio | {brand}',
            'seoDescription'=>'JOE Christmas live luisteren: de Vlaamse kerststream van JOE, met een eigen seizoensgebonden muziekselectie.',
            'seoText'=>'JOE Christmas is het Vlaamse kerstkanaal van JOE. Het biedt een aparte luisterkeuze tijdens de feestdagen, naast de gewone JOE-uitzending. Vergelijk het met Nostalgie Christmas en Be One Xmas voor andere Vlaamse kerststreams. Beschikbaarheid en muziekkeuze blijven afhankelijk van het kerstaanbod van de omroep.',
        ],
    ],
    'beonexmas'=>[
        'name'=>'Be One Xmas',
        'country'=>'BE',
        'old'=>[],
        'new'=>[
            'seoTitle'=>'Be One Xmas live kerstradio | {brand}',
            'seoDescription'=>'Be One Xmas live luisteren: Belgische kerstradio via de aparte Be One-seizoensstream.',
            'seoText'=>'Be One Xmas is een Belgische kerststream voor een feestelijke muziekachtergrond tijdens het kerstseizoen. Het kanaal is een afzonderlijke keuze naast JOE Christmas, Nostalgie Christmas en Kerstradio Noordzee. De omroep bepaalt wanneer de kerstuitzending actief is en welke nummers in de selectie te horen zijn.',
        ],
    ],
];
const SEO_EDITORIAL_RELATED = [
    '538'=>[
        'name'=>'Radio 538',
        'country'=>'NL',
        'links'=>[
            '538top50'=>[
                'name'=>'538 Top 50',
                'country'=>'NL',
            ],
            '538nonstop'=>[
                'name'=>'538 Non-Stop',
                'country'=>'NL',
            ],
            '538dance'=>[
                'name'=>'538 Dance Department',
                'country'=>'NL',
            ],
            '538greatest'=>[
                'name'=>'538 Greatest Hits',
                'country'=>'NL',
            ],
        ],
    ],
    'tukkerfm'=>[
        'name'=>'Tukker FM',
        'country'=>'NL',
        'links'=>[
            'radionl'=>[
                'name'=>'RADIONL',
                'country'=>'NL',
            ],
            'sterrennl'=>[
                'name'=>'NPO Sterren NL',
                'country'=>'NL',
            ],
            '100nl'=>[
                'name'=>'100% NL',
                'country'=>'NL',
            ],
        ],
    ],
    'qmusiclimburg'=>[
        'name'=>'Qmusic Limburg',
        'country'=>'LOCAL_NL',
        'links'=>[
            'qmusic'=>[
                'name'=>'Qmusic',
                'country'=>'NL',
            ],
            'l1radio'=>[
                'name'=>'L1 Radio',
                'country'=>'LOCAL_NL',
            ],
            'radio2limburg'=>[
                'name'=>'Radio 2 Limburg',
                'country'=>'BE',
            ],
        ],
    ],
    'veronica80s'=>[
        'name'=>'Radio Veronica De Beste 80\'s',
        'country'=>'NL',
        'links'=>[
            'veronica'=>[
                'name'=>'Radio Veronica',
                'country'=>'NL',
            ],
            'sky80s'=>[
                'name'=>'Sky Radio 80\'s Hits',
                'country'=>'NL',
            ],
            'radio1080s'=>[
                'name'=>'Radio 10 80\'s Hits',
                'country'=>'NL',
            ],
            'kink80s'=>[
                'name'=>'KINK 80\'s',
                'country'=>'NL',
            ],
        ],
    ],
    'radio106070'=>[
        'name'=>'Radio 10 60\'s & 70\'s Hits',
        'country'=>'NL',
        'links'=>[
            'radio10'=>[
                'name'=>'Radio 10',
                'country'=>'NL',
            ],
            'radio10top4000'=>[
                'name'=>'Radio 10 Top 4000',
                'country'=>'NL',
            ],
            'npo5'=>[
                'name'=>'NPO Radio 5',
                'country'=>'NL',
            ],
        ],
    ],
    'radio10top4000'=>[
        'name'=>'Radio 10 Top 4000',
        'country'=>'NL',
        'links'=>[
            'radio10'=>[
                'name'=>'Radio 10',
                'country'=>'NL',
            ],
            'radio106070'=>[
                'name'=>'Radio 10 60\'s & 70\'s Hits',
                'country'=>'NL',
            ],
            'radio1080s'=>[
                'name'=>'Radio 10 80\'s Hits',
                'country'=>'NL',
            ],
            'radio1090s'=>[
                'name'=>'Radio 10 90\'s Hits',
                'country'=>'NL',
            ],
        ],
    ],
    'joenonstop'=>[
        'name'=>'JOE Non-Stop',
        'country'=>'NL',
        'links'=>[
            'joenl'=>[
                'name'=>'JOE Nederland',
                'country'=>'NL',
            ],
            'joebe'=>[
                'name'=>'JOE België',
                'country'=>'BE',
            ],
            'joegold'=>[
                'name'=>'JOE Gold',
                'country'=>'BE',
            ],
            'joe80s90s'=>[
                'name'=>'JOE 80s & 90s',
                'country'=>'BE',
            ],
        ],
    ],
    'sky0010'=>[
        'name'=>'Sky Radio 00\'s & 10\'s',
        'country'=>'NL',
        'links'=>[
            'skyradio'=>[
                'name'=>'Sky Radio',
                'country'=>'NL',
            ],
            'sky80s'=>[
                'name'=>'Sky Radio 80\'s Hits',
                'country'=>'NL',
            ],
            'q90s00s'=>[
                'name'=>'Qmusic 90s & 00s',
                'country'=>'NL',
            ],
            'q10s'=>[
                'name'=>'Qmusic 10s',
                'country'=>'NL',
            ],
        ],
    ],
    'sky80s'=>[
        'name'=>'Sky Radio 80\'s Hits',
        'country'=>'NL',
        'links'=>[
            'skyradio'=>[
                'name'=>'Sky Radio',
                'country'=>'NL',
            ],
            'radio1080s'=>[
                'name'=>'Radio 10 80\'s Hits',
                'country'=>'NL',
            ],
            'veronica80s'=>[
                'name'=>'Radio Veronica De Beste 80\'s',
                'country'=>'NL',
            ],
        ],
    ],
    'skyhitswork'=>[
        'name'=>'Sky Radio Hits@Work',
        'country'=>'NL',
        'links'=>[
            'skyradio'=>[
                'name'=>'Sky Radio',
                'country'=>'NL',
            ],
            'skysmooth'=>[
                'name'=>'Sky Radio Smooth Hits',
                'country'=>'NL',
            ],
            'skylovesongs'=>[
                'name'=>'Sky Radio Love Songs',
                'country'=>'NL',
            ],
            'skyhits'=>[
                'name'=>'Sky Radio Hits',
                'country'=>'NL',
            ],
        ],
    ],
    'skytop1000'=>[
        'name'=>'Sky Radio Top 1000',
        'country'=>'NL',
        'links'=>[
            'skyradio'=>[
                'name'=>'Sky Radio',
                'country'=>'NL',
            ],
            'radio10top4000'=>[
                'name'=>'Radio 10 Top 4000',
                'country'=>'NL',
            ],
            'skyhits'=>[
                'name'=>'Sky Radio Hits',
                'country'=>'NL',
            ],
        ],
    ],
    'skysmooth'=>[
        'name'=>'Sky Radio Smooth Hits',
        'country'=>'NL',
        'links'=>[
            'skyradio'=>[
                'name'=>'Sky Radio',
                'country'=>'NL',
            ],
            'skylovesongs'=>[
                'name'=>'Sky Radio Love Songs',
                'country'=>'NL',
            ],
            'sublimechill'=>[
                'name'=>'Sublime Sunday Chill',
                'country'=>'NL',
            ],
        ],
    ],
    'skysummer'=>[
        'name'=>'Sky Radio Summer Hits',
        'country'=>'NL',
        'links'=>[
            'skyradio'=>[
                'name'=>'Sky Radio',
                'country'=>'NL',
            ],
            'skyhits'=>[
                'name'=>'Sky Radio Hits',
                'country'=>'NL',
            ],
            'qsummer'=>[
                'name'=>'Qmusic Summer',
                'country'=>'NL',
            ],
        ],
    ],
    'sublimejazz'=>[
        'name'=>'Sublime Jazz',
        'country'=>'NL',
        'links'=>[
            'sublime'=>[
                'name'=>'Sublime',
                'country'=>'NL',
            ],
            'concertzender'=>[
                'name'=>'Concertzender',
                'country'=>'NL',
            ],
            'radio10soul'=>[
                'name'=>'Radio 10 Soul & Jazz',
                'country'=>'NL',
            ],
            'sublimesoul'=>[
                'name'=>'Sublime Soul Classics',
                'country'=>'NL',
            ],
        ],
    ],
    'sublimesoul'=>[
        'name'=>'Sublime Soul Classics',
        'country'=>'NL',
        'links'=>[
            'sublime'=>[
                'name'=>'Sublime',
                'country'=>'NL',
            ],
            'sublimerb'=>[
                'name'=>'Sublime R&B 90\'s & 00\'s',
                'country'=>'NL',
            ],
            'sublimejazz'=>[
                'name'=>'Sublime Jazz',
                'country'=>'NL',
            ],
            'radio10soul'=>[
                'name'=>'Radio 10 Soul & Jazz',
                'country'=>'NL',
            ],
        ],
    ],
    'sublimechill'=>[
        'name'=>'Sublime Sunday Chill',
        'country'=>'NL',
        'links'=>[
            'sublime'=>[
                'name'=>'Sublime',
                'country'=>'NL',
            ],
            'sublimejazz'=>[
                'name'=>'Sublime Jazz',
                'country'=>'NL',
            ],
            'pinguinpluche'=>[
                'name'=>'Pinguin Pluche',
                'country'=>'NL',
            ],
            'skysmooth'=>[
                'name'=>'Sky Radio Smooth Hits',
                'country'=>'NL',
            ],
        ],
    ],
    'sublimerb'=>[
        'name'=>'Sublime R&B 90\'s & 00\'s',
        'country'=>'NL',
        'links'=>[
            'sublime'=>[
                'name'=>'Sublime',
                'country'=>'NL',
            ],
            'sublimesoul'=>[
                'name'=>'Sublime Soul Classics',
                'country'=>'NL',
            ],
            'npoblend'=>[
                'name'=>'NPO BLEND',
                'country'=>'NL',
            ],
        ],
    ],
    'radiobene'=>[
        'name'=>'Radio Bene',
        'country'=>'BE',
        'links'=>[
            'radio2limburg'=>[
                'name'=>'Radio 2 Limburg',
                'country'=>'BE',
            ],
            'radio2relax'=>[
                'name'=>'Radio 2 Relax',
                'country'=>'BE',
            ],
            'joelagelanden'=>[
                'name'=>'JOE Lage Landen',
                'country'=>'BE',
            ],
        ],
    ],
    'klaracontinuo'=>[
        'name'=>'Klara Continuo',
        'country'=>'BE',
        'links'=>[
            'klara'=>[
                'name'=>'Klara',
                'country'=>'BE',
            ],
            'npoklassiek'=>[
                'name'=>'NPO Klassiek',
                'country'=>'NL',
            ],
            'classicnl'=>[
                'name'=>'classicnl',
                'country'=>'NL',
            ],
        ],
    ],
    'radio2antwerpen'=>[
        'name'=>'Radio 2 Antwerpen',
        'country'=>'BE',
        'links'=>[
            'radio2vlaamsbrabant'=>[
                'name'=>'Radio 2 Vlaams-Brabant',
                'country'=>'BE',
            ],
            'radio2oostvlaanderen'=>[
                'name'=>'Radio 2 Oost-Vlaanderen',
                'country'=>'BE',
            ],
            'radio2limburg'=>[
                'name'=>'Radio 2 Limburg',
                'country'=>'BE',
            ],
            'radio2westvlaanderen'=>[
                'name'=>'Radio 2 West-Vlaanderen',
                'country'=>'BE',
            ],
        ],
    ],
    'radio2oostvlaanderen'=>[
        'name'=>'Radio 2 Oost-Vlaanderen',
        'country'=>'BE',
        'links'=>[
            'radio2westvlaanderen'=>[
                'name'=>'Radio 2 West-Vlaanderen',
                'country'=>'BE',
            ],
            'radio2antwerpen'=>[
                'name'=>'Radio 2 Antwerpen',
                'country'=>'BE',
            ],
            'radio2vlaamsbrabant'=>[
                'name'=>'Radio 2 Vlaams-Brabant',
                'country'=>'BE',
            ],
            'radio2limburg'=>[
                'name'=>'Radio 2 Limburg',
                'country'=>'BE',
            ],
        ],
    ],
    'radio2westvlaanderen'=>[
        'name'=>'Radio 2 West-Vlaanderen',
        'country'=>'BE',
        'links'=>[
            'radio2oostvlaanderen'=>[
                'name'=>'Radio 2 Oost-Vlaanderen',
                'country'=>'BE',
            ],
            'radio2antwerpen'=>[
                'name'=>'Radio 2 Antwerpen',
                'country'=>'BE',
            ],
            'radio2vlaamsbrabant'=>[
                'name'=>'Radio 2 Vlaams-Brabant',
                'country'=>'BE',
            ],
            'radio2limburg'=>[
                'name'=>'Radio 2 Limburg',
                'country'=>'BE',
            ],
        ],
    ],
    'radio2vlaamsbrabant'=>[
        'name'=>'Radio 2 Vlaams-Brabant',
        'country'=>'BE',
        'links'=>[
            'radio2antwerpen'=>[
                'name'=>'Radio 2 Antwerpen',
                'country'=>'BE',
            ],
            'radio2limburg'=>[
                'name'=>'Radio 2 Limburg',
                'country'=>'BE',
            ],
            'radio2oostvlaanderen'=>[
                'name'=>'Radio 2 Oost-Vlaanderen',
                'country'=>'BE',
            ],
            'radio2westvlaanderen'=>[
                'name'=>'Radio 2 West-Vlaanderen',
                'country'=>'BE',
            ],
        ],
    ],
    'qfouteradio'=>[
        'name'=>'Q-Foute Radio',
        'country'=>'BE',
        'links'=>[
            'qmusicbe'=>[
                'name'=>'Qmusic België',
                'country'=>'BE',
            ],
            'qfouteuur'=>[
                'name'=>'Qmusic Het Foute Uur',
                'country'=>'NL',
            ],
            'qallstars'=>[
                'name'=>'Q-Allstars',
                'country'=>'BE',
            ],
        ],
    ],
    'qallstars'=>[
        'name'=>'Q-Allstars',
        'country'=>'BE',
        'links'=>[
            'qmusicbe'=>[
                'name'=>'Qmusic België',
                'country'=>'BE',
            ],
            'qfouteradio'=>[
                'name'=>'Q-Foute Radio',
                'country'=>'BE',
            ],
            'joe80s90s'=>[
                'name'=>'JOE 80s & 90s',
                'country'=>'BE',
            ],
        ],
    ],
    'joegold'=>[
        'name'=>'JOE Gold',
        'country'=>'BE',
        'links'=>[
            'joebe'=>[
                'name'=>'JOE België',
                'country'=>'BE',
            ],
            'joe80s90s'=>[
                'name'=>'JOE 80s & 90s',
                'country'=>'BE',
            ],
            'joetop2000'=>[
                'name'=>'JOE Top 2000',
                'country'=>'BE',
            ],
            'nostalgieplus'=>[
                'name'=>'Nostalgie Plus',
                'country'=>'BE',
            ],
        ],
    ],
    'joe80s90s'=>[
        'name'=>'JOE 80s & 90s',
        'country'=>'BE',
        'links'=>[
            'joebe'=>[
                'name'=>'JOE België',
                'country'=>'BE',
            ],
            'joegold'=>[
                'name'=>'JOE Gold',
                'country'=>'BE',
            ],
            'joetop2000'=>[
                'name'=>'JOE Top 2000',
                'country'=>'BE',
            ],
            'tijdloze'=>[
                'name'=>'De Tijdloze',
                'country'=>'BE',
            ],
        ],
    ],
    'joetop2000'=>[
        'name'=>'JOE Top 2000',
        'country'=>'BE',
        'links'=>[
            'joebe'=>[
                'name'=>'JOE België',
                'country'=>'BE',
            ],
            'joegold'=>[
                'name'=>'JOE Gold',
                'country'=>'BE',
            ],
            'joe80s90s'=>[
                'name'=>'JOE 80s & 90s',
                'country'=>'BE',
            ],
            'npo2'=>[
                'name'=>'NPO Radio 2',
                'country'=>'NL',
            ],
        ],
    ],
    'joeeasy'=>[
        'name'=>'JOE Easy',
        'country'=>'BE',
        'links'=>[
            'joebe'=>[
                'name'=>'JOE België',
                'country'=>'BE',
            ],
            'radio2relax'=>[
                'name'=>'Radio 2 Relax',
                'country'=>'BE',
            ],
            'skysmooth'=>[
                'name'=>'Sky Radio Smooth Hits',
                'country'=>'NL',
            ],
            'joegold'=>[
                'name'=>'JOE Gold',
                'country'=>'BE',
            ],
        ],
    ],
    'joelagelanden'=>[
        'name'=>'JOE Lage Landen',
        'country'=>'BE',
        'links'=>[
            'joebe'=>[
                'name'=>'JOE België',
                'country'=>'BE',
            ],
            'radiobene'=>[
                'name'=>'Radio Bene',
                'country'=>'BE',
            ],
            '100nl'=>[
                'name'=>'100% NL',
                'country'=>'NL',
            ],
            'qmusicnl'=>[
                'name'=>'Qmusic Nederlandstalig',
                'country'=>'NL',
            ],
        ],
    ],
    'willyclassx'=>[
        'name'=>'Willy Class X',
        'country'=>'BE',
        'links'=>[
            'willy'=>[
                'name'=>'Willy',
                'country'=>'BE',
            ],
            'tijdloze'=>[
                'name'=>'De Tijdloze',
                'country'=>'BE',
            ],
            'arrow'=>[
                'name'=>'Arrow Classic Rock',
                'country'=>'NL',
            ],
            'pinguinontherocks'=>[
                'name'=>'Pinguin On The Rocks',
                'country'=>'NL',
            ],
        ],
    ],
    'playnostalgie'=>[
        'name'=>'Play Nostalgie',
        'country'=>'BE',
        'links'=>[
            'nostalgieplus'=>[
                'name'=>'Nostalgie Plus',
                'country'=>'BE',
            ],
            'joebe'=>[
                'name'=>'JOE België',
                'country'=>'BE',
            ],
            'joegold'=>[
                'name'=>'JOE Gold',
                'country'=>'BE',
            ],
        ],
    ],
    'nostalgieplus'=>[
        'name'=>'Nostalgie Plus',
        'country'=>'BE',
        'links'=>[
            'playnostalgie'=>[
                'name'=>'Play Nostalgie',
                'country'=>'BE',
            ],
            'joegold'=>[
                'name'=>'JOE Gold',
                'country'=>'BE',
            ],
            'radiobene'=>[
                'name'=>'Radio Bene',
                'country'=>'BE',
            ],
        ],
    ],
    'topradio'=>[
        'name'=>'TOPradio',
        'country'=>'BE',
        'links'=>[
            'top2'=>[
                'name'=>'TOP2',
                'country'=>'BE',
            ],
            'oneworldradio'=>[
                'name'=>'Tomorrowland One World Radio',
                'country'=>'BE',
            ],
            'untz'=>[
                'name'=>'UNTZ',
                'country'=>'BE',
            ],
            'slam'=>[
                'name'=>'SLAM!',
                'country'=>'NL',
            ],
        ],
    ],
    'oneworldradio'=>[
        'name'=>'Tomorrowland One World Radio',
        'country'=>'BE',
        'links'=>[
            'topradio'=>[
                'name'=>'TOPradio',
                'country'=>'BE',
            ],
            'top2'=>[
                'name'=>'TOP2',
                'country'=>'BE',
            ],
            'untz'=>[
                'name'=>'UNTZ',
                'country'=>'BE',
            ],
            'slammix'=>[
                'name'=>'SLAM! MixMarathon',
                'country'=>'NL',
            ],
        ],
    ],
    'mentpopradio'=>[
        'name'=>'MENTpopradio',
        'country'=>'BE',
        'links'=>[
            'joebe'=>[
                'name'=>'JOE België',
                'country'=>'BE',
            ],
            'qmusicbe'=>[
                'name'=>'Qmusic België',
                'country'=>'BE',
            ],
            'joe80s90s'=>[
                'name'=>'JOE 80s & 90s',
                'country'=>'BE',
            ],
            'joelagelanden'=>[
                'name'=>'JOE Lage Landen',
                'country'=>'BE',
            ],
        ],
    ],
    'top2'=>[
        'name'=>'TOP2',
        'country'=>'BE',
        'links'=>[
            'topradio'=>[
                'name'=>'TOPradio',
                'country'=>'BE',
            ],
            'oneworldradio'=>[
                'name'=>'Tomorrowland One World Radio',
                'country'=>'BE',
            ],
            'untz'=>[
                'name'=>'UNTZ',
                'country'=>'BE',
            ],
        ],
    ],
    'yoursaferadio'=>[
        'name'=>'Yoursafe Radio',
        'country'=>'NL',
        'links'=>[
            '538'=>[
                'name'=>'Radio 538',
                'country'=>'NL',
            ],
            'qmusic'=>[
                'name'=>'Qmusic',
                'country'=>'NL',
            ],
            'slam'=>[
                'name'=>'SLAM!',
                'country'=>'NL',
            ],
        ],
    ],
    'grootnieuwsradio'=>[
        'name'=>'Groot Nieuws Radio',
        'country'=>'NL',
        'links'=>[
            'radiomaria'=>[
                'name'=>'Radio Maria',
                'country'=>'NL',
            ],
            'npo5'=>[
                'name'=>'NPO Radio 5',
                'country'=>'NL',
            ],
        ],
    ],
    'radiomaria'=>[
        'name'=>'Radio Maria',
        'country'=>'NL',
        'links'=>[
            'grootnieuwsradio'=>[
                'name'=>'Groot Nieuws Radio',
                'country'=>'NL',
            ],
            'npo5'=>[
                'name'=>'NPO Radio 5',
                'country'=>'NL',
            ],
        ],
    ],
    'concertzender'=>[
        'name'=>'Concertzender',
        'country'=>'NL',
        'links'=>[
            'npoklassiek'=>[
                'name'=>'NPO Klassiek',
                'country'=>'NL',
            ],
            'klaracontinuo'=>[
                'name'=>'Klara Continuo',
                'country'=>'BE',
            ],
            'sublimejazz'=>[
                'name'=>'Sublime Jazz',
                'country'=>'NL',
            ],
            'klara'=>[
                'name'=>'Klara',
                'country'=>'BE',
            ],
        ],
    ],
    'pinguinindie'=>[
        'name'=>'Pinguin Indie',
        'country'=>'NL',
        'links'=>[
            'pinguinpop'=>[
                'name'=>'Pinguin Pop',
                'country'=>'NL',
            ],
            'pinguinshowcase'=>[
                'name'=>'Pinguin Showcase',
                'country'=>'NL',
            ],
            'pinguinontherocks'=>[
                'name'=>'Pinguin On The Rocks',
                'country'=>'NL',
            ],
            'pinguinaardschok'=>[
                'name'=>'Pinguin Aardschok',
                'country'=>'NL',
            ],
        ],
    ],
    'pinguinontherocks'=>[
        'name'=>'Pinguin On The Rocks',
        'country'=>'NL',
        'links'=>[
            'pinguinaardschok'=>[
                'name'=>'Pinguin Aardschok',
                'country'=>'NL',
            ],
            'pinguinindie'=>[
                'name'=>'Pinguin Indie',
                'country'=>'NL',
            ],
            'kink'=>[
                'name'=>'KINK',
                'country'=>'NL',
            ],
            'arrow'=>[
                'name'=>'Arrow Classic Rock',
                'country'=>'NL',
            ],
        ],
    ],
    'pinguinaardschok'=>[
        'name'=>'Pinguin Aardschok',
        'country'=>'NL',
        'links'=>[
            'pinguinontherocks'=>[
                'name'=>'Pinguin On The Rocks',
                'country'=>'NL',
            ],
            'pinguinindie'=>[
                'name'=>'Pinguin Indie',
                'country'=>'NL',
            ],
            'kinkdistortion'=>[
                'name'=>'KINK Distortion',
                'country'=>'NL',
            ],
        ],
    ],
    'pinguinpluche'=>[
        'name'=>'Pinguin Pluche',
        'country'=>'NL',
        'links'=>[
            'pinguingroove'=>[
                'name'=>'Pinguin Groove',
                'country'=>'NL',
            ],
            'pinguinpop'=>[
                'name'=>'Pinguin Pop',
                'country'=>'NL',
            ],
            'sublimechill'=>[
                'name'=>'Sublime Sunday Chill',
                'country'=>'NL',
            ],
        ],
    ],
    'pinguinworld'=>[
        'name'=>'Pinguin World',
        'country'=>'NL',
        'links'=>[
            'pinguinshowcase'=>[
                'name'=>'Pinguin Showcase',
                'country'=>'NL',
            ],
            'pinguingroove'=>[
                'name'=>'Pinguin Groove',
                'country'=>'NL',
            ],
            'pinguinindie'=>[
                'name'=>'Pinguin Indie',
                'country'=>'NL',
            ],
        ],
    ],
    'pinguinshowcase'=>[
        'name'=>'Pinguin Showcase',
        'country'=>'NL',
        'links'=>[
            'pinguinindie'=>[
                'name'=>'Pinguin Indie',
                'country'=>'NL',
            ],
            'pinguinpop'=>[
                'name'=>'Pinguin Pop',
                'country'=>'NL',
            ],
            'pinguinworld'=>[
                'name'=>'Pinguin World',
                'country'=>'NL',
            ],
        ],
    ],
    'pinguinvintage'=>[
        'name'=>'Pinguin Vintage',
        'country'=>'NL',
        'links'=>[
            'pinguinclassics'=>[
                'name'=>'Pinguin Classics',
                'country'=>'NL',
            ],
            'pinguinindie'=>[
                'name'=>'Pinguin Indie',
                'country'=>'NL',
            ],
            'tijdloze'=>[
                'name'=>'De Tijdloze',
                'country'=>'BE',
            ],
        ],
    ],
    'qmusicnl'=>[
        'name'=>'Qmusic Nederlandstalig',
        'country'=>'NL',
        'links'=>[
            'qmusic'=>[
                'name'=>'Qmusic',
                'country'=>'NL',
            ],
            '100nl'=>[
                'name'=>'100% NL',
                'country'=>'NL',
            ],
            'radionl'=>[
                'name'=>'RADIONL',
                'country'=>'NL',
            ],
            'sterrennl'=>[
                'name'=>'NPO Sterren NL',
                'country'=>'NL',
            ],
        ],
    ],
    'radiodecibel'=>[
        'name'=>'Radio Decibel',
        'country'=>'NL',
        'links'=>[
            'q90s00s'=>[
                'name'=>'Qmusic 90s & 00s',
                'country'=>'NL',
            ],
            'radio1090s'=>[
                'name'=>'Radio 10 90\'s Hits',
                'country'=>'NL',
            ],
            '53890s'=>[
                'name'=>'538 90\'s',
                'country'=>'NL',
            ],
        ],
    ],
    'eftelingkids'=>[
        'name'=>'Efteling Kids Radio',
        'country'=>'NL',
        'links'=>[
            'ketnethits'=>[
                'name'=>'Ketnet Hits',
                'country'=>'BE',
            ],
        ],
    ],
    'gpradio'=>[
        'name'=>'GPR Sportradio',
        'country'=>'NL',
        'links'=>[
            'bnr'=>[
                'name'=>'BNR Nieuwsradio',
                'country'=>'NL',
            ],
            'npo1'=>[
                'name'=>'NPO Radio 1',
                'country'=>'NL',
            ],
        ],
    ],
    'skyradio'=>[
        'name'=>'Sky Radio',
        'country'=>'NL',
        'links'=>[
            'skyhitswork'=>[
                'name'=>'Sky Radio Hits@Work',
                'country'=>'NL',
            ],
            'skysmooth'=>[
                'name'=>'Sky Radio Smooth Hits',
                'country'=>'NL',
            ],
            'sky0010'=>[
                'name'=>'Sky Radio 00\'s & 10\'s',
                'country'=>'NL',
            ],
            'sky80s'=>[
                'name'=>'Sky Radio 80\'s Hits',
                'country'=>'NL',
            ],
            'skytop1000'=>[
                'name'=>'Sky Radio Top 1000',
                'country'=>'NL',
            ],
        ],
    ],
    'radio10'=>[
        'name'=>'Radio 10',
        'country'=>'NL',
        'links'=>[
            'radio10top4000'=>[
                'name'=>'Radio 10 Top 4000',
                'country'=>'NL',
            ],
            'radio106070'=>[
                'name'=>'Radio 10 60\'s & 70\'s Hits',
                'country'=>'NL',
            ],
            'radio1080s'=>[
                'name'=>'Radio 10 80\'s Hits',
                'country'=>'NL',
            ],
            'radio1090s'=>[
                'name'=>'Radio 10 90\'s Hits',
                'country'=>'NL',
            ],
        ],
    ],
    'veronica'=>[
        'name'=>'Radio Veronica',
        'country'=>'NL',
        'links'=>[
            'veronicanonstop'=>[
                'name'=>'Radio Veronica Non-Stop',
                'country'=>'NL',
            ],
            'veronica80s'=>[
                'name'=>'Radio Veronica De Beste 80\'s',
                'country'=>'NL',
            ],
            'arrow'=>[
                'name'=>'Arrow Classic Rock',
                'country'=>'NL',
            ],
        ],
    ],
    '100nl'=>[
        'name'=>'100% NL',
        'country'=>'NL',
        'links'=>[
            '100feest'=>[
                'name'=>'100% NL Feest',
                'country'=>'NL',
            ],
            '100nonstop'=>[
                'name'=>'100% NL Non-Stop',
                'country'=>'NL',
            ],
            'qmusicnl'=>[
                'name'=>'Qmusic Nederlandstalig',
                'country'=>'NL',
            ],
            'sterrennl'=>[
                'name'=>'NPO Sterren NL',
                'country'=>'NL',
            ],
        ],
    ],
    'slam'=>[
        'name'=>'SLAM!',
        'country'=>'NL',
        'links'=>[
            'slammix'=>[
                'name'=>'SLAM! MixMarathon',
                'country'=>'NL',
            ],
            'slamboom'=>[
                'name'=>'SLAM! The Boom Room',
                'country'=>'NL',
            ],
            'slamnonstop'=>[
                'name'=>'SLAM! Non Stop',
                'country'=>'NL',
            ],
            'oneworldradio'=>[
                'name'=>'Tomorrowland One World Radio',
                'country'=>'BE',
            ],
        ],
    ],
    'bnr'=>[
        'name'=>'BNR Nieuwsradio',
        'country'=>'NL',
        'links'=>[
            'npo1'=>[
                'name'=>'NPO Radio 1',
                'country'=>'NL',
            ],
            'gpradio'=>[
                'name'=>'GPR Sportradio',
                'country'=>'NL',
            ],
            'vrt1'=>[
                'name'=>'VRT Radio 1',
                'country'=>'BE',
            ],
        ],
    ],
    'arrow'=>[
        'name'=>'Arrow Classic Rock',
        'country'=>'NL',
        'links'=>[
            'kink'=>[
                'name'=>'KINK',
                'country'=>'NL',
            ],
            'pinguinontherocks'=>[
                'name'=>'Pinguin On The Rocks',
                'country'=>'NL',
            ],
            'willyclassx'=>[
                'name'=>'Willy Class X',
                'country'=>'BE',
            ],
            'pinguinclassics'=>[
                'name'=>'Pinguin Classics',
                'country'=>'NL',
            ],
        ],
    ],
    'q10s'=>[
        'name'=>'Qmusic 10s',
        'country'=>'NL',
        'links'=>[
            'qmusic'=>[
                'name'=>'Qmusic',
                'country'=>'NL',
            ],
            'qnonstop'=>[
                'name'=>'Qmusic Non-Stop',
                'country'=>'NL',
            ],
            'sky0010'=>[
                'name'=>'Sky Radio 00\'s & 10\'s',
                'country'=>'NL',
            ],
            'slam10s'=>[
                'name'=>'SLAM! 10\'s',
                'country'=>'NL',
            ],
        ],
    ],
    'qnonstop'=>[
        'name'=>'Qmusic Non-Stop',
        'country'=>'NL',
        'links'=>[
            'qmusic'=>[
                'name'=>'Qmusic',
                'country'=>'NL',
            ],
            'q10s'=>[
                'name'=>'Qmusic 10s',
                'country'=>'NL',
            ],
            'q90s00s'=>[
                'name'=>'Qmusic 90s & 00s',
                'country'=>'NL',
            ],
            'qmusicnl'=>[
                'name'=>'Qmusic Nederlandstalig',
                'country'=>'NL',
            ],
        ],
    ],
    'qsummer'=>[
        'name'=>'Qmusic Summer',
        'country'=>'NL',
        'links'=>[
            'qmusic'=>[
                'name'=>'Qmusic',
                'country'=>'NL',
            ],
            'skysummer'=>[
                'name'=>'Sky Radio Summer Hits',
                'country'=>'NL',
            ],
            'qnonstop'=>[
                'name'=>'Qmusic Non-Stop',
                'country'=>'NL',
            ],
        ],
    ],
    'qchristmas'=>[
        'name'=>'Qmusic Christmas',
        'country'=>'NL',
        'links'=>[
            'skychristmas'=>[
                'name'=>'Sky Radio Christmas',
                'country'=>'NL',
            ],
            'joechristmas'=>[
                'name'=>'JOE Christmas',
                'country'=>'BE',
            ],
            'nostalgiechristmas'=>[
                'name'=>'Nostalgie Christmas',
                'country'=>'BE',
            ],
        ],
    ],
    'joechristmas'=>[
        'name'=>'JOE Christmas',
        'country'=>'BE',
        'links'=>[
            'nostalgiechristmas'=>[
                'name'=>'Nostalgie Christmas',
                'country'=>'BE',
            ],
            'beonexmas'=>[
                'name'=>'Be One Xmas',
                'country'=>'BE',
            ],
            'noordzeekerstbe'=>[
                'name'=>'Kerstradio Noordzee',
                'country'=>'BE',
            ],
        ],
    ],
    'beonexmas'=>[
        'name'=>'Be One Xmas',
        'country'=>'BE',
        'links'=>[
            'joechristmas'=>[
                'name'=>'JOE Christmas',
                'country'=>'BE',
            ],
            'nostalgiechristmas'=>[
                'name'=>'Nostalgie Christmas',
                'country'=>'BE',
            ],
            'noordzeekerstbe'=>[
                'name'=>'Kerstradio Noordzee',
                'country'=>'BE',
            ],
        ],
    ],
    'qmusic'=>[
        'name'=>'Qmusic',
        'country'=>'NL',
        'links'=>[
            'qmusicnl'=>[
                'name'=>'Qmusic Nederlandstalig',
                'country'=>'NL',
            ],
            'qmusiclimburg'=>[
                'name'=>'Qmusic Limburg',
                'country'=>'LOCAL_NL',
            ],
            'q10s'=>[
                'name'=>'Qmusic 10s',
                'country'=>'NL',
            ],
            'qnonstop'=>[
                'name'=>'Qmusic Non-Stop',
                'country'=>'NL',
            ],
            'qtop40'=>[
                'name'=>'Qmusic Top 40',
                'country'=>'NL',
            ],
        ],
    ],
    'qmusicbe'=>[
        'name'=>'Qmusic België',
        'country'=>'BE',
        'links'=>[
            'qfouteradio'=>[
                'name'=>'Q-Foute Radio',
                'country'=>'BE',
            ],
            'qallstars'=>[
                'name'=>'Q-Allstars',
                'country'=>'BE',
            ],
            'joebe'=>[
                'name'=>'JOE België',
                'country'=>'BE',
            ],
        ],
    ],
    'joebe'=>[
        'name'=>'JOE België',
        'country'=>'BE',
        'links'=>[
            'joegold'=>[
                'name'=>'JOE Gold',
                'country'=>'BE',
            ],
            'joe80s90s'=>[
                'name'=>'JOE 80s & 90s',
                'country'=>'BE',
            ],
            'joetop2000'=>[
                'name'=>'JOE Top 2000',
                'country'=>'BE',
            ],
            'joeeasy'=>[
                'name'=>'JOE Easy',
                'country'=>'BE',
            ],
            'joelagelanden'=>[
                'name'=>'JOE Lage Landen',
                'country'=>'BE',
            ],
        ],
    ],
    'joenl'=>[
        'name'=>'JOE Nederland',
        'country'=>'NL',
        'links'=>[
            'joenonstop'=>[
                'name'=>'JOE Non-Stop',
                'country'=>'NL',
            ],
            'joe80s90s'=>[
                'name'=>'JOE 80s & 90s',
                'country'=>'BE',
            ],
        ],
    ],
    'sublime'=>[
        'name'=>'Sublime',
        'country'=>'NL',
        'links'=>[
            'sublimejazz'=>[
                'name'=>'Sublime Jazz',
                'country'=>'NL',
            ],
            'sublimesoul'=>[
                'name'=>'Sublime Soul Classics',
                'country'=>'NL',
            ],
            'sublimechill'=>[
                'name'=>'Sublime Sunday Chill',
                'country'=>'NL',
            ],
            'sublimerb'=>[
                'name'=>'Sublime R&B 90\'s & 00\'s',
                'country'=>'NL',
            ],
        ],
    ],
    'klara'=>[
        'name'=>'Klara',
        'country'=>'BE',
        'links'=>[
            'klaracontinuo'=>[
                'name'=>'Klara Continuo',
                'country'=>'BE',
            ],
            'concertzender'=>[
                'name'=>'Concertzender',
                'country'=>'NL',
            ],
            'npoklassiek'=>[
                'name'=>'NPO Klassiek',
                'country'=>'NL',
            ],
        ],
    ],
    'radio2limburg'=>[
        'name'=>'Radio 2 Limburg',
        'country'=>'BE',
        'links'=>[
            'radio2antwerpen'=>[
                'name'=>'Radio 2 Antwerpen',
                'country'=>'BE',
            ],
            'radio2oostvlaanderen'=>[
                'name'=>'Radio 2 Oost-Vlaanderen',
                'country'=>'BE',
            ],
            'radio2westvlaanderen'=>[
                'name'=>'Radio 2 West-Vlaanderen',
                'country'=>'BE',
            ],
            'radio2vlaamsbrabant'=>[
                'name'=>'Radio 2 Vlaams-Brabant',
                'country'=>'BE',
            ],
            'radiobene'=>[
                'name'=>'Radio Bene',
                'country'=>'BE',
            ],
        ],
    ],
    'willy'=>[
        'name'=>'Willy',
        'country'=>'BE',
        'links'=>[
            'willyclassx'=>[
                'name'=>'Willy Class X',
                'country'=>'BE',
            ],
            'tijdloze'=>[
                'name'=>'De Tijdloze',
                'country'=>'BE',
            ],
            'pinguinontherocks'=>[
                'name'=>'Pinguin On The Rocks',
                'country'=>'NL',
            ],
        ],
    ],
    'pinguinpop'=>[
        'name'=>'Pinguin Pop',
        'country'=>'NL',
        'links'=>[
            'pinguinindie'=>[
                'name'=>'Pinguin Indie',
                'country'=>'NL',
            ],
            'pinguinshowcase'=>[
                'name'=>'Pinguin Showcase',
                'country'=>'NL',
            ],
            'pinguinpluche'=>[
                'name'=>'Pinguin Pluche',
                'country'=>'NL',
            ],
            'pinguinvintage'=>[
                'name'=>'Pinguin Vintage',
                'country'=>'NL',
            ],
            'pinguinworld'=>[
                'name'=>'Pinguin World',
                'country'=>'NL',
            ],
        ],
    ],
    'pinguinclassics'=>[
        'name'=>'Pinguin Classics',
        'country'=>'NL',
        'links'=>[
            'pinguinvintage'=>[
                'name'=>'Pinguin Vintage',
                'country'=>'NL',
            ],
            'pinguinindie'=>[
                'name'=>'Pinguin Indie',
                'country'=>'NL',
            ],
            'pinguinpop'=>[
                'name'=>'Pinguin Pop',
                'country'=>'NL',
            ],
        ],
    ],
    'sterrennl'=>[
        'name'=>'NPO Sterren NL',
        'country'=>'NL',
        'links'=>[
            'qmusicnl'=>[
                'name'=>'Qmusic Nederlandstalig',
                'country'=>'NL',
            ],
            'tukkerfm'=>[
                'name'=>'Tukker FM',
                'country'=>'NL',
            ],
            '100nl'=>[
                'name'=>'100% NL',
                'country'=>'NL',
            ],
            'radionl'=>[
                'name'=>'RADIONL',
                'country'=>'NL',
            ],
        ],
    ],
    'l1radio'=>[
        'name'=>'L1 Radio',
        'country'=>'LOCAL_NL',
        'links'=>[
            'qmusiclimburg'=>[
                'name'=>'Qmusic Limburg',
                'country'=>'LOCAL_NL',
            ],
            'omroepbrabant'=>[
                'name'=>'Omroep Brabant',
                'country'=>'LOCAL_NL',
            ],
            'radio2limburg'=>[
                'name'=>'Radio 2 Limburg',
                'country'=>'BE',
            ],
        ],
    ],
];

function seoEditorialIdentity(array $station,array $reference): bool {
    return ($station['name']??null)===$reference['name'] && ($station['country']??null)===$reference['country'];
}
function seoReviewedStationField(array $station,string $field,bool $allowDefault=true): ?string {
    $existing=$station[$field]??null;
    $review=SEO_EDITORIAL_REVIEW[$station['id']]??null;
    if (!$allowDefault || !$review || !seoEditorialIdentity($station,$review)) return $existing;
    // In particular preserve explicitly empty editorial text and any custom
    // title/description. Only absent or exactly previous bundled values qualify.
    if ($existing!==null && $existing!==($review['old'][$field]??null)) return $existing;
    return $review['new'][$field]??$existing;
}
function seoReviewedRelatedPriority(array $station,array $candidate): int {
    $group=SEO_EDITORIAL_RELATED[$station['id']]??null;
    if (!$group || !seoEditorialIdentity($station,$group)) return 0;
    $links=$group['links'];
    $reference=$links[$candidate['id']]??null;
    if (!$reference || !seoEditorialIdentity($candidate,$reference)) return 0;
    return 100+count($links)-array_search($candidate['id'],array_keys($links),true);
}

function seoReviewedStationSources(array $station): array {
    $review=SEO_EDITORIAL_REVIEW[$station['id']]??null;
    if (!$review || !seoEditorialIdentity($station,$review) || empty($review['sources'])) return [];
    // Only attach evidence to the reviewed copy, never to an unrelated CMS override.
    if (seoReviewedStationField($station,'seoText')!==($review['new']['seoText']??null)) return [];
    return $review['sources'];
}
