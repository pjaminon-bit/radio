# RadioDirect – AI Search Visibility

Peildatum 27 december 2026. Technische en redactionele voorbereiding, geen gemeten AI-mention- of citatiepercentages.

## Bewijs en grenzen

- OpenSEO-projectcontext en AI-tracker read-only gecontroleerd: merk RadioDirect/radiodirect.nl klopt; tracker niet geconfigureerd, geen prompts en geen runs. Eerdere betaalde backlinkopvraging stopte bij 0 credits. Geen betaald onderzoek of periodieke tracker geactiveerd. Geen claims over hoe vaak een AI-engine RadioDirect vermeldt.
- Live webtool kon /robots.txt, /over, /radio/qmusic en /indexnow-key.txt niet ophalen. Dit is geen bewezen HTTP-status, noindex of Cloudflare-blokkade. Origin-code is controleerbaar en CI verifieert het productie-buildfingerprint afzonderlijk.
- Openbare zoeksteekproef (geen AI-antwoorden, geen posities of volumes): RadioOnline.FM en Radioflow hebben landelijke/Belgische overzichten; Radio Marble en Radiostreamen.nl leggen luisteren zonder account/app uit; Luisteren.be en Radio-Belgie.be hebben afzonderlijke carnavalszenderpagina's. Zie https://www.radioonline.fm/, https://radioflow.fm/nl/nl, https://radiomarble.com/nl/, https://www.radiostreamen.nl/, https://luisteren.be/lrl-alaaf, https://www.radio-belgie.be/radio-kamiel. Dit bevestigt relevante contentvormen, niet dat deze bronnen in AI-antwoorden domineren.
- [Google's AI-zoekrichtlijnen](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) en [bronvermelding en feitelijkheid](https://developers.google.com/search/docs/fundamentals/gen-ai-attribution-factuality): nuttige unieke tekst, zichtbare bronnen, toegang en normale SEO. Geen afzonderlijk AI-bestand of speciale AI-schema-eis. Geen llms.txt, prompt-injecties, geschaalde duplicaatpagina's of fictieve reviews toegevoegd.
- [OpenAI crawlers](https://developers.openai.com/api/docs/bots): OAI-SearchBot ondersteunt zoeken; GPTBot gaat over modeltraining. [Perplexity crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers): PerplexityBot ondersteunt zoeken. Toegang tot origin en CDN zijn afzonderlijke controles. Geen wijziging in bestaand trainingsbeleid of Cloudflare-beveiliging.

## Implementatie

Bestaande officiële omroepverwijzingen op zes geredigeerde zenderpagina's en 23 hitlijstdefinities gebruiken dezelfde bronfunctie voor zichtbare links en JSON-LD `WebPage.citation`. Alleen daadwerkelijk gepubliceerde routes tellen mee; de 23 definities zijn geen gegarandeerd aantal live pagina's. Geen bron toevoegen aan een andere CMS-tekst of hergebruikte zender-ID; hitlijstlink blijft een expliciete verwijzing naar de omroep. `/over` verwijst in JSON-LD naar de reeds bestaande WebSite-entiteit. Geen extra graph-node, omroep-eigendom, publisherclaim, rankings of FAQ-rich-resultbelofte. De speler, layout, routes, CMS en sitemapregie blijven intact. Zie [Schema.org citation](https://schema.org/citation).

## Controle vóór bredere AI-meting

1. Controleer op de productiehost robots.txt, sitemap, /over, /help en relevante zenderpagina's op 200, canonical, indexeerbare HTML en zichtbare bronlinks.
2. Bekijk Cloudflare Security Events voor echte, geverifieerde zoekbots: Googlebot, OAI-SearchBot en PerplexityBot. Vergelijk met de actuele officiële IP-lijsten, niet alleen User-Agent. Controleer of geen challenge, 403 of 429 de publieke luisterpagina's raakt. Laat CMS/Access en bestaande beveiliging intact. Geen WAF-bypass op basis van een vervalsbare User-Agent. Een geslaagde lokale bot-UA-test bewijst geen edge-toegang.
3. Beoordeel zichtbare broninformatie en de werkelijke beschikbaarheid van seizoenszenders. Publiceer geen uptime-/bitrateclaims zolang meetkwaliteit en betekenis niet zijn gevalideerd. Neem de outreach uit stap 6 als afzonderlijke handmatige actie.

## Voorgestelde neutrale promptset

Nog niet uitgevoerd; geen zoekvolumes voor AI-vragen bekend. Meet NL/nl en indien ondersteund afzonderlijk BE/nl. Gebruik dezelfde prompts, markt en engines per herhaling. Voorgestelde engines: ChatGPT, Gemini, Perplexity en Google AI Overview/AI Mode voor ondersteunde markten. Vraag vooraf toestemming voor eventuele kosten en planning; geen automatische activering.

| Thema | Vraag | Relevante bestaande doelpagina |
| --- | --- | --- |
| Algemeen | Waar kan ik online radio luisteren zonder een app te installeren? | / |
| Algemeen | Welke websites bieden Nederlandse en Belgische radiozenders in één overzicht? | / |
| Algemeen | Hoe kan ik live radio luisteren op mijn telefoon zonder een account? | /help |
| Algemeen | Waar vind ik online Nederlandse regionale radiozenders? | /regionale-radio |
| België | Waar kan ik live Vlaamse radio luisteren? | /belgische-radio |
| Zenders | Hoe kan ik Radio 538 live luisteren via internet? | /radio/538 |
| Zenders | Waar luister ik naar Qmusic live in Nederland? | /radio/qmusic |
| Zenders | Hoe luister ik naar Studio Brussel in mijn browser? | /radio/stubru |
| Muziek | Waar vind ik radiozenders met muziek uit de jaren 80 en 90? | /jaren-80-radio en /jaren-90-radio |
| Hitlijsten | Waar kan ik de Top 2000 live luisteren tijdens de uitzending? | /top-2000 |
| Carnaval | Waar vind ik Limburgse carnavalsradio en vastelaovesmuziek online? | /carnavalsradio-limburg |
| Carnaval | Waar kan ik Brabantse en Belgische carnavalsradio vinden? | /carnavalsradio-brabant en /carnavalsradio-belgie |

Aanvullende merkcontrole apart (niet in neutrale mention-rate): Wat is RadioDirect en hoe werkt het? Is RadioDirect zelf een radio-omroep? Waar kan ik een onjuiste zendervermelding melden?

Per echte run: datum/markt/engine, prompt, antwoordstatus, merk genoemd ja/nee, eigen site geciteerd ja/nee, exacte bron-URLs, genoemde concurrenten en feitelijke onjuistheden. Bereken percentages alleen over daadwerkelijk beantwoorde neutrale prompts, rapporteer ontbrekende antwoorden apart. Vergelijk pas bij identieke opzet; geen score of trend uit verzonnen antwoorden. Gebruik de eerste werkelijke meting als nulmeting. Voeg relevante citatiebronnen pas aan outreach toe na lezing. 
