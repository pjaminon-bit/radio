<?php
require_once '/opt/radio/admin-access.php';
radioRequireAccess(true);
require_once '/opt/radio/seo.php';
header("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; media-src https:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
header('Strict-Transport-Security: max-age=31536000');
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('X-Robots-Tag: noindex, nofollow');
// Render only the published public brand before authentication. Do not start
// a session, migrate the catalog, or expose catalog contents to this page.
$cmsBrand=radioBrand([]);
try {
    require_once '/opt/radio/storage.php';
    $published=json_decode(file_get_contents('/opt/radio/defaults.json'),true,64,JSON_THROW_ON_ERROR);
    if (is_file(CATALOG_DB)) {
        $db=new PDO('sqlite:'.CATALOG_DB,null,null,[
            PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,
            PDO::SQLITE_ATTR_OPEN_FLAGS=>PDO::SQLITE_OPEN_READONLY
        ]);
        $db->exec('PRAGMA busy_timeout=100');
        $published=json_decode(currentCatalogRow($db)['data'],true,64,JSON_THROW_ON_ERROR);
        unset($db);
    }
    $cmsBrand=radioBrand($published);
} catch (Throwable $e) {
    // A branding read failure must not block authentication.
}
$cmsIsRadioDirect=radioDirectIdentity($cmsBrand);
$cmsName=$cmsBrand['name']==='radio.'?'RADIO':$cmsBrand['name'];
?>
<!doctype html>
<html lang="nl"<?=$cmsIsRadioDirect?' data-radio-brand="radiodirect"':''?>><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title><?=seoEscape($cmsBrand['name'])?> · Beheer</title><link rel="stylesheet" href="beheer.css?v=<?=hash_file('sha256', __DIR__ . '/beheer.css')?>"><script src="beheer.js?v=<?=hash_file('sha256', __DIR__ . '/beheer.js')?>" defer></script></head>
<body><main>
<header><div><a href="/">← Naar de speler</a><h1><span id="cmsBrandMark"<?=$cmsIsRadioDirect?'':' hidden'?>><?=radioDirectWordmark('light',true).radioDirectWordmark('dark',true)?></span><span id="cmsBrandName"<?=$cmsIsRadioDirect?' hidden':''?>><?=seoEscape($cmsName)?></span> <span>Beheer</span></h1></div><button id="logout" hidden>Uitloggen</button></header>
<p id="status" role="status" aria-live="polite">Beheer laden…</p>
<form id="login" method="post" hidden><label>Beheerwachtwoord<input name="password" type="password" autocomplete="current-password" maxlength="256" required></label><label id="loginOtp" hidden>Authenticatiecode<input name="otp" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" disabled><small>Gebruik een nieuwe zescijferige code uit je authenticator.</small></label><button class="primary">Inloggen</button></form>
<div id="workspace" hidden>
<nav id="beheerMenu" aria-label="Beheermenu">
<a href="#zenders" aria-current="page">Zenders</a>
<a href="#speler">Spelerinstellingen</a>
<a href="#gebruikersmenu">Gebruikersmenu</a>
<a href="#analytics">Statistieken</a>
<a href="#zenderkwaliteit">Zenderkwaliteit</a>
<a href="#statistieken">Cachestatistieken</a>
<a href="#beveiliging">Beveiliging</a>
<a href="#merk">Merk en domein</a>
<a href="#seo">SEO</a>
<a href="#historie" id="historyToggle">Versiehistorie</a>
</nav>
<div class="publish" id="publicationPanel" data-state="published"><div class="publication-copy"><strong id="publication" role="status" aria-live="polite"></strong><small id="draftSummary"></small><small id="publicationHint"></small></div><div class="publish-actions"><button id="publish" class="primary" type="button" aria-describedby="publicationHint">Publiceren</button></div></div>
<section id="historyPanel" data-view="historie" hidden aria-labelledby="historyTitle">
<h2 id="historyTitle">Versiehistorie</h2>
<p class="muted">Herstel een eerdere publicatie inclusief zenders, volgorde en spelerinstellingen. Herstellen maakt een nieuwe publicatie. Maximaal 50 versies blijven beschikbaar.</p>
<div id="historyStatus" role="status" aria-live="polite"></div><div id="historyList"></div>
<button id="historyRefresh" type="button">Vernieuwen</button>
</section>
<div class="layout" data-view="zenders"><aside>
<h2>Zenders</h2><label>Zoek een zender<input id="filter" type="search" placeholder="Naam of ID"></label>
<label>Zendergroep<select id="group"><option value="">Alle zenders</option><option value="CARNIVAL">Carnaval</option><option value="NL">Nederland</option><option value="LOCAL_NL">NL Lokaal</option><option value="BE">België</option></select></label>
<button id="add" type="button">+ Zender toevoegen</button><p id="listCount" class="muted" aria-live="polite"></p><div id="list" aria-label="Zenderlijst" role="group"></div></aside>
<section id="stationEditor" aria-labelledby="editorTitle"><h2 id="editorTitle">Zender bewerken</h2>
<form id="editor"><fieldset id="fields"><fieldset class="editor-group"><legend>Zendergegevens</legend><div class="pair">
<label>Naam<input name="name" required maxlength="120"></label>
<label>Zender-ID<input name="id" required pattern="[a-z0-9][a-z0-9_\-]{0,63}" maxlength="64"></label>
<label>Groep<select name="country"><option value="NL">Nederland</option><option value="LOCAL_NL">NL Lokaal</option><option value="BE">België</option></select></label>
<label>Provincie<input name="province" maxlength="80"></label></div>
</fieldset>
<fieldset class="editor-group"><legend>Stream</legend>
<label>Stream-URL<input name="stream" type="url" required placeholder="https://…"></label>
<div class="actions stream-actions"><button type="button" id="preview">Test stream</button><audio id="audio" controls preload="none" hidden></audio></div>
<p id="streamFeedback" role="status" aria-live="polite"></p>
</fieldset>
<fieldset class="editor-group"><legend>Logo en kleuren</legend>
<label>Logo <small>HTTPS-URL of pad onder /assets/radio/logos/</small><input name="logo"></label>
<div class="pair"><label>Logotekst<input name="mark" required maxlength="12"></label><label>Accentkleur<input name="accent" type="color"></label><label>RGB-kleur<input name="rgb" placeholder="33,88,73" required></label></div>
</fieldset><fieldset class="editor-group"><legend>Zichtbaarheid</legend>
<label class="check"><input type="checkbox" name="hidden">Verberg in de speler</label>
<label class="check"><input type="checkbox" name="christmas">Kerstzender</label>
<label class="check"><input type="checkbox" name="carnival">Carnavalszender</label>
<label class="check"><input type="checkbox" name="carnivalSeasonal">Alleen tijdens de carnavalsperiode</label>
<small>Laat de tweede optie uit voor een carnavalszender die aantoonbaar het hele jaar uitzendt.</small>
</fieldset>
<details id="stationGenres" data-defaults="<?=seoEscape(json_encode(SEO_GENRE_DEFAULTS, JSON_THROW_ON_ERROR))?>"><summary>Genres en luistermomenten</summary>
<small>Selecteer de categorieën die bij deze zender passen. Meerdere keuzes zijn mogelijk. Zonder selectie blijft de gewone zenderpagina beschikbaar. Kerst- en carnavalszenders staan in hun eigen seizoensoverzicht.</small>
<?php foreach (seoGenreLabels() as $genre=>$label): ?>
<label class="check"><input type="checkbox" data-genre="<?=seoEscape($genre)?>"><?=seoEscape($label)?></label>
<?php endforeach; ?>
</details>
<details><summary>SEO-zenderpagina</summary>
<label>SEO-paginatitel <small>Optioneel; leeg gebruikt de automatische titel. {brand} wordt vervangen door de merknaam.</small><input name="seoTitle" maxlength="160" placeholder="Automatische paginatitel"></label>
<label>Meta-omschrijving <small>Optioneel; leeg gebruikt de automatische omschrijving.</small><textarea name="seoDescription" rows="3" maxlength="400" placeholder="Automatische omschrijving"></textarea></label>
<label>Unieke zenderbeschrijving<small>Optioneel: voeg feitelijke informatie over de programmering, muziek of regio toe. Elke zichtbare zender krijgt automatisch SEO-tekst, metadata en een sitemapvermelding.</small><textarea name="seoText" rows="5" maxlength="4000" data-defaults="<?=seoEscape(json_encode(SEO_STATION_DEFAULTS, JSON_THROW_ON_ERROR))?>"></textarea></label><small>Bij de oorspronkelijke 102 zenders is extra standaardtekst beschikbaar zolang ID en naam overeenkomen. Een leeg veld laat de automatisch gegenereerde zenderinformatie staan. Indexering volgt altijd de globale domeininstelling.</small></details>
<details><summary>Trackinformatie en programma</summary><label>Bronnen en filters (JSON)<small>Gebruik metadata, program, noise en preRollTrackGuardSeconds zoals bij een bestaande zender.</small><textarea name="advanced" rows="9" spellcheck="false"></textarea></label></details>
</fieldset></form>
<div class="editor-group editor-actions" role="group" aria-labelledby="editorActionsTitle"><h3 id="editorActionsTitle">Zenderacties</h3><div class="actions"><button id="up" type="button">↑ Omhoog</button><button id="down" type="button">↓ Omlaag</button><button id="duplicate" type="button">Dupliceren</button><button class="danger" id="remove" type="button">Verwijderen</button></div></div></section>
</div>
<section data-view="speler" hidden><h2>Spelerinstellingen</h2><label>Standaardzender<select id="defaultStation"></select></label>
<label class="check"><input type="checkbox" id="themes">Themakanalen standaard tonen</label>
<fieldset aria-labelledby="christmasSettingsTitle"><legend id="christmasSettingsTitle">Kerst</legend>
<label class="check"><input type="checkbox" id="christmasEnabled">Kerstzenders beschikbaar</label>
<small>Uit heeft altijd voorrang: kerstzenders, het tabblad en de persoonlijke kerstoptie verdwijnen uit het openbare aanbod. Aan: gebruik de planning of laat kerst handmatig beschikbaar.</small>
<label class="check"><input type="checkbox" id="christmasScheduleEnabled" aria-controls="christmasScheduleDates">Kerst plannen</label>
<div id="christmasScheduleDates" class="pair" hidden>
<label>Begindatum<input type="date" id="christmasScheduleStart" min="0001-01-01" max="9999-12-31" required disabled></label>
<label>Einddatum (inclusief)<input type="date" id="christmasScheduleEnd" min="0001-01-01" max="9999-12-31" required disabled></label>
</div>
<small>De gekozen dagen gelden van 00:00 tot en met het einde van de einddatum, Nederlandse tijd. Na publiceren wordt de planning automatisch toegepast bij opnieuw openen. De datums herhalen niet jaarlijks.</small>
<p id="christmasScheduleStatus" class="muted" role="status" aria-live="polite"></p></fieldset>
<fieldset aria-labelledby="carnivalSettingsTitle"><legend id="carnivalSettingsTitle">Carnaval</legend>
<label class="check"><input type="checkbox" id="carnivalEnabled">Carnavalszenders beschikbaar</label>
<small>Uit schakelt alle carnavalszenders uit. De openbare landingspagina blijft beschikbaar.</small>
<label>Planning en handmatige override<select id="carnivalMode"><option value="auto">Automatisch volgens planning</option><option value="on">Handmatig aan</option><option value="off">Handmatig uit (jaarrondzenders blijven beschikbaar)</option></select></label>
<div class="pair">
<label>Begindatum<input type="date" id="carnivalScheduleStart" min="0001-01-01" max="9999-12-31" required></label>
<label>Einddatum (inclusief)<input type="date" id="carnivalScheduleEnd" min="0001-01-01" max="9999-12-31" required></label>
</div>
<small>Europe/Amsterdam. Beide dagen zijn inclusief. De planning herhaalt niet jaarlijks en geldt bij opnieuw openen van de speler. Een bestaande uitzending stopt niet door de planning.</small>
<p id="carnivalScheduleStatus" class="muted" role="status" aria-live="polite"></p></fieldset>
<fieldset aria-labelledby="hitlistSettingsTitle"><legend id="hitlistSettingsTitle">Hitlijsten en homepagebanner</legend>
<small>SEO-luisterpagina's blijven beschikbaar zolang de gekoppelde zender gepubliceerd is. Kies per hitlijst wanneer de subtiele homepagebanner verschijnt. De datums gelden inclusief, in Europe/Amsterdam, en herhalen niet automatisch. Controleer ieder jaar de werkelijke uitzendperiode bij de omroep.</small>
<?php foreach (SEO_PAGES as $path=>$page): if (!isset($page['hitlist'])) continue; ?>
<div class="editor-group" data-hitlist-promotion="<?=seoEscape($path)?>" data-default="<?=seoEscape(json_encode(radioHitlistPromotion([],$path),JSON_THROW_ON_ERROR))?>">
<h3><?=seoEscape($page['label'])?></h3>
<label>Homepagebanner<select data-hitlist-mode><option value="off">Uit</option><option value="on">Handmatig aan</option><option value="auto">Automatisch volgens planning</option></select></label>
<div class="pair"><label>Begindatum<input type="date" data-hitlist-start min="0001-01-01" max="9999-12-31"></label>
<label>Einddatum (inclusief)<input type="date" data-hitlist-end min="0001-01-01" max="9999-12-31"></label></div>
<p class="muted" data-hitlist-status role="status" aria-live="polite"></p>
</div>
<?php endforeach; ?>
</fieldset>
<small>De standaardzender en thema-instelling gelden voor luisteraars die nog geen eigen voorkeur hebben opgeslagen.</small></section><section data-view="gebruikersmenu" hidden><h2>Gebruikersmenu</h2>
<p>Kies welke opties rechtsboven in de speler beschikbaar zijn. Zet je de eigen zendervolgorde uit, dan gebruikt iedereen de normale volgorde.</p>
<div id="menuOptions" class="menu-option-groups"></div></section>
<section data-view="analytics" hidden aria-labelledby="analyticsTitle">
<h2 id="analyticsTitle">RadioDirect-statistieken</h2>
<p class="muted">Bezoek en luistergedrag via zelf-gehoste Umami. Zendernamen en groepen komen uit de huidige gepubliceerde catalogus, niet uit je concept. Metingen zijn indicatief; geblokkeerde metingen en Cast worden niet volledig meegeteld.</p>
<div class="actions"><label>Periode<select id="analyticsPeriod"><option value="today">Vandaag</option><option value="7" selected>7 dagen</option><option value="30">30 dagen</option><option value="90">90 dagen</option></select></label><button type="button" id="analyticsRefresh">Vernieuwen</button></div>
<p id="analyticsFeedback" role="status" aria-live="polite"></p>
<div id="analyticsOriginTraffic" hidden>
<h3>Serververkeer · geselecteerde periode</h3>
<p id="analyticsOriginTrafficNote" class="muted"></p><dl class="analytics-metrics" id="analyticsOriginTrafficTotals"></dl>
<small>Openbare HTML-verzoeken aan de server, inclusief bots en herhaalde aanvragen; geen unieke bezoekers of luisterminuten. Cache/offline en mislukte tellingen kunnen ontbreken. Niet optellen bij Umami.</small>
</div>
<div id="analyticsResults" hidden>
<dl class="analytics-metrics" id="analyticsSummary"></dl>
<h3>Vorige vergelijkbare periode</h3><dl class="analytics-metrics" id="analyticsComparison"></dl>
<h3>Luistergedrag · geselecteerde periode</h3><dl class="analytics-metrics" id="analyticsListening"></dl>
<small>Een streamstart omvat ook hervatten na pauze. Een zenderwissel is een andere daadwerkelijk gestarte zender binnen dezelfde pagina. Volledige waargenomen minuten zijn geen totale luistertijd.</small>
<h3>Zenders · gestarte streams (top 50)</h3><p class="muted" id="analyticsStationsCoverage"></p><dl class="analytics-metrics" id="analyticsStations"></dl>
<h3>Zenders · gemeten luisterminuten (top 50)</h3><p class="muted" id="analyticsMinutesCoverage"></p><dl class="analytics-metrics" id="analyticsMinutes"></dl>
<h3>Luisterminuten per zendergroep</h3><dl class="analytics-metrics" id="analyticsRegions"></dl>
<h3>Luisterminuten per genre</h3><dl class="analytics-metrics" id="analyticsGenres"></dl>
<small>Indeling van de getoonde top 50 volgens de huidige gepubliceerde catalogus. Genres kunnen overlappen; tel ze niet op. Historische gebeurtenissen zonder zenderkenmerk ontbreken in deze indeling.</small>
<h3>Gebeurtenissen</h3><dl class="analytics-metrics" id="analyticsEvents"></dl>
<h3>Apparaten</h3><dl class="analytics-metrics" id="analyticsDevices"></dl>
<h3>Browsers</h3><dl class="analytics-metrics" id="analyticsBrowsers"></dl>
<h3>Besturingssystemen</h3><dl class="analytics-metrics" id="analyticsOperatingSystems"></dl>
<h3>Browsertaal</h3><dl class="analytics-metrics" id="analyticsLanguages"></dl>
<h3>Landen van bezoekers (schatting)</h3><dl class="analytics-metrics" id="analyticsCountries"></dl>
<h3>Populaire pagina's · bezoekers</h3><dl class="analytics-metrics" id="analyticsPages"></dl>
<h3>Externe herkomst</h3><dl class="analytics-metrics" id="analyticsSources"></dl>
<small>Recent actieve bezoekers en gemeten luisteraars in de laatste vijf minuten staan los van de gekozen periode. Het zijn schattingen, geen gelijktijdige verbindingen. Korte sessies, geblokkeerde metingen en Cast/AirPlay ontbreken geheel of gedeeltelijk.</small>
</div></section>
<section data-view="zenderkwaliteit" hidden aria-labelledby="qualityTitle">
<h2 id="qualityTitle">Zenderkwaliteit</h2>
<p class="muted">Viermaal per dag controleert een externe browser de openbare zendercatalogus: stream, trackinformatie, programma en logo, met een roulerende steekproef van artwork (maximaal 12 zenders). Technische afwijkingen worden opnieuw gemeten. Geen gegevens of een niet-volledige meting betekent niet automatisch een storing.</p>
<div class="actions"><button type="button" id="qualityRefresh">Vernieuwen</button><a href="https://github.com/pjaminon-bit/radio/actions/workflows/radio-quality.yml" target="_blank" rel="noopener noreferrer">Alle controlerapporten</a></div>
<p id="qualityFeedback" role="status" aria-live="polite"></p>
<dl class="analytics-metrics" id="qualityRuns" hidden></dl>
<small>Open een controlerapport voor de uitkomsten per zender. Een fout kan ook samenhangen met geografische beperkingen, de browser of de meetinfrastructuur. De meting wijzigt geen zenders of concepten.</small>
</section>
<section data-view="statistieken" hidden aria-labelledby="cacheTitle"><h2 id="cacheTitle">Cachestatistieken</h2>
<p class="muted">Servergebruik van albumhoezen en artiestenfoto’s. Afbeeldingen uit de browsercache tellen niet mee.</p>
<dl id="cacheStats" hidden>
<?php foreach (['files'=>'Opgeslagen afbeeldingen','used_bytes'=>'Opslag afbeeldingen','hits'=>'Uit cache geleverd',
    'hit_rate'=>'Aandeel uit cache','downloads'=>'Gedownload van de bron','failures'=>'Mislukte downloads','removed'=>'Opgeruimde afbeeldingen',
    'started'=>'Tellers sinds','last_cleanup'=>'Laatste opruimronde'] as $key=>$label): ?>
<div><dt><?=$label?></dt><dd data-cache-stat="<?=$key?>">—</dd></div>
<?php endforeach; ?>
</dl>
<h3>Cache-instellingen</h3>
<p class="muted local-save-note">Afzonderlijk opslaan. Publiceren bovenaan wijzigt deze instellingen niet. Niet-opgeslagen wijzigingen worden bij verlaten van beheer gemeld.</p>
<form id="cacheForm"><fieldset id="cacheFields" disabled>
<label>Bewaartermijn (dagen)<input id="cacheDays" type="number" min="1" max="3650" step="1" required></label>
<label>Opslaglimiet (MB)<input id="cacheLimit" type="number" min="0" max="1000000" step="1" required><small>0 = automatisch (1 GB). De server hanteert daarnaast een harde veiligheidslimiet en houdt minimaal 128 MiB schijfruimte vrij.</small></label>
<p class="muted">De opruimronde draait elk uur en verwijdert eerst verlopen afbeeldingen en daarna de langst ongebruikte totdat de cache binnen de ingestelde limiet past. Nieuwe downloads worden geweigerd zodra de effectieve limiet bereikt is. De opruimronde houdt 10% ruimte vrij.</p>
<button type="submit">Cache-instellingen opslaan</button>
</fieldset></form>
<button id="cacheRefresh" type="button">Gegevens vernieuwen</button>
<p id="cacheFeedback" role="status" aria-live="polite"></p>
</section>
<section data-view="beveiliging" hidden aria-labelledby="securityTitle">
<h2 id="securityTitle">Beveiliging</h2>
<p class="muted">Serverbeveiliging en limieten voor publieke API's. Instellingen gelden direct voor nieuwe verzoeken, los van zenderpublicaties.</p>
<h3>Beveiligingsstatus</h3>
<dl>
<div><dt>Publieke CSP</dt><dd id="securityCsp">—</dd></div>
<div><dt>Lokale tweestapsverificatie</dt><dd id="securityMfa">—</dd></div>
<div><dt>Cloudflare Access · origincontrole</dt><dd id="securityAccess">—</dd></div>
<div><dt>Home Assistant-beveiligingsmeldingen</dt><dd id="securityAlerts">—</dd></div>
<div><dt>CMS-beveiliging</dt><dd>Strikte CSP, HTTPS-cookies, CSRF, sessieverloop en loginlimiet</dd></div>
<div><dt>Externe verbindingen</dt><dd>HTTPS, toegestane hosts en publieke IP-adressen</dd></div>
<div><dt>HTTP-headers</dt><dd>HSTS, framebeveiliging en Permissions-Policy geconfigureerd</dd></div>
</dl>
<small>MFA wordt uitsluitend via de private containerterminal geactiveerd of hersteld. Cloudflare Access is een aparte, optionele toegangslaag.</small>
<small>Dit is de applicatieconfiguratie, geen onafhankelijke controle van Cloudflare-beleid of MFA, TLS of live HTTP-headers.</small>
<h3>Beheersessies</h3>
<p>Maak alle bestaande RadioDirect-beheersessies ongeldig, inclusief deze sessie. Cloudflare Access-sessies blijven afzonderlijk beheerd.</p>
<button id="revokeSessions" type="button" class="danger">Alle CMS-sessies intrekken</button>
<p id="revokeSessionsFeedback" role="status" aria-live="polite"></p>
<h3>Containerbeveiliging</h3>
<dl>
<?php foreach (['worker_nonroot'=>'Webproces zonder rootrechten','code_readonly'=>'Applicatiecode niet schrijfbaar voor webproces','php_version_hidden'=>'PHP-versieheader uitgeschakeld','display_errors_off'=>'Interne PHP-fouten niet zichtbaar','no_new_privileges'=>'No-new-privileges'] as $key=>$label): ?>
<div><dt><?=$label?></dt><dd data-security-runtime="<?=$key?>">—</dd></div>
<?php endforeach; ?>
</dl>
<small>Gemeten vanuit het CMS-proces. Containerrechten, netwerktoegang en resource-limieten op de host worden afzonderlijk in Coolify beheerd.</small>
<h3>API-bescherming</h3>
<p class="muted local-save-note">Afzonderlijk opslaan. Publiceren bovenaan wijzigt deze limieten niet. Niet-opgeslagen wijzigingen worden bij verlaten van beheer gemeld.</p>
<p class="muted">Maximum nieuwe externe opzoekingen per minuut per container. Cachetreffers tellen niet mee. De vaste gelijktijdigheidslimieten blijven actief.</p>
<form id="securityForm"><fieldset id="securityFields" disabled>
<?php foreach (['metadata'=>'Metadata','artwork'=>'Albumhoezen en artiesten','image'=>'Afbeeldingen'] as $key=>$label): ?>
<label><?=$label?><input type="number" step="1" required data-security-limit="<?=$key?>"><small data-security-bound="<?=$key?>">—</small></label>
<?php endforeach; ?>
<button type="submit">Beveiligingsinstellingen opslaan</button>
</fieldset></form>
<h3>Opslagbescherming</h3>
<dl>
<div><dt>Effectieve cachelimiet</dt><dd data-security-storage="effective_max_mb">—</dd></div>
<div><dt>Cachegebruik</dt><dd data-security-storage="used_bytes">—</dd></div>
<div><dt>Vrije schijfruimte</dt><dd data-security-storage="free_bytes">—</dd></div>
<div><dt>Minimale reserve</dt><dd data-security-storage="reserve_mib">—</dd></div>
<div><dt>Maximale afbeeldingsgrootte</dt><dd data-security-storage="image_max_mib">—</dd></div>
<div><dt>Maximale afbeeldingsresolutie</dt><dd data-security-storage="image_max_pixels">—</dd></div>
</dl>
<p><a href="#statistieken">Cache-instellingen aanpassen</a></p>
<h3>CSP-waarnemingen</h3>
<p class="muted">De basis-CSP blokkeert plugins, ongewenste frames, externe base-URL's en formulierbestemmingen. Het uitgebreide beleid is standaard Report-Only; activering gebeurt pas na praktijktests via Coolify.</p>
<dl>
<?php foreach (['csp_script'=>'Scripts','csp_style'=>'Stijlen','csp_connect'=>'Netwerkverbindingen','csp_media'=>'Media','csp_image'=>'Afbeeldingen','csp_frame'=>'Frames','csp_other'=>'Andere richtlijnen','csp_inline'=>'Inline bron','csp_eval'=>'Dynamische code-evaluatie','csp_google'=>'Google/Cast-bron','csp_https'=>'Andere HTTPS-bron','csp_http'=>'HTTP-bron','csp_data_blob'=>'Data/blob-bron','csp_unknown'=>'Onbekende bron'] as $key=>$label): ?>
<div><dt><?=$label?></dt><dd data-security-counter="<?=$key?>">—</dd></div>
<?php endforeach; ?>
</dl>
<small>Elke geaccepteerde melding telt in één richtlijngroep en één brongroep. Geen hostnamen, URL's, codefragmenten of bronadressen worden opgeslagen. Onbetrouwbare browsertelemetrie, begrensd en resetbaar bij herstart.</small>
<h3>Monitoring</h3>
<dl>
<?php foreach (['metadata_rejected'=>'Metadata geweigerd','artwork_rejected'=>'Artwork geweigerd','image_rejected'=>'Afbeeldingen geweigerd','upstream_blocked'=>'Externe bestemming geweigerd of DNS niet gevalideerd','storage_rejected'=>'Opslaglimiet bereikt','csp_reports'=>'Ontvangen CSP-meldingen'] as $key=>$label): ?>
<div><dt><?=$label?></dt><dd data-security-counter="<?=$key?>">—</dd></div>
<?php endforeach; ?>
</dl>
<small>Indicatieve tellers per container; kunnen bij herstart vervallen. CSP-meldingen komen van browsers, zijn begrensd en niet onafhankelijk geverifieerd. Geen ruwe meldingen, IP-adressen of URL's opgeslagen.</small>
<button id="securityRefresh" type="button">Gegevens vernieuwen</button>
<p id="securityFeedback" role="status" aria-live="polite"></p>
<h3>Beveiligingslogboek</h3>
<p class="muted">Gebeurtenissen worden per minuut gegroepeerd. Bij publieke blokkades en CSP-meldingen wordt maximaal één waarneming per type per minuut opgeslagen; de tellers hierboven geven aanvullende indicaties. Het logboek bevat geen IP-adressen, URL's of inloggegevens.</p>
<p class="muted local-save-note">De bewaartermijn wordt afzonderlijk opgeslagen.</p>
<form id="auditForm"><fieldset id="auditFields" disabled>
<label>Bewaartermijn (dagen)<input id="auditDays" type="number" min="7" max="90" step="1" required><small>7–90 dagen; standaard 30. Maximaal 10.000 logregels, oudste eerst verwijderd.</small></label>
<button type="submit">Bewaartermijn opslaan</button>
</fieldset></form>
<button id="auditRefresh" type="button">Logboek vernieuwen</button>
<p id="auditFeedback" role="status" aria-live="polite"></p>
<p id="auditSummary" class="muted"></p>
<div id="auditRows"></div>
<small>Indicatief logboek op het datavolume; geen fraudebestendige externe auditopslag. Bij opslagproblemen kunnen gebeurtenissen ontbreken.</small>
</section>
<section id="brandSettings" data-view="merk" hidden><h2>Merknaam en domein</h2>
<p class="muted">De publieke naam en het definitieve HTTPS-domein bepalen de website, zoekresultaten en app-identiteit. De technische host blijft werken. Zet indexering pas aan nadat het publieke domein met behoud van de Host-header is aangesloten.</p>
<div id="rdPreset" data-preset="<?=seoEscape(json_encode(RADIODIRECT_PRESET, JSON_THROW_ON_ERROR))?>">
<h3>RadioDirect-profiel</h3>
<div class="rd-previews" aria-label="Logo in light- en darkmodus">
<div class="rd-preview rd-light"><?=radioDirectWordmark('light',true)?></div>
<div class="rd-preview rd-dark"><?=radioDirectWordmark('dark',true)?></div>
</div>
<div class="rd-icon-preview"><img src="/beheer<?=RADIODIRECT_ASSETS?>icon-192.png" alt="RadioDirect appicoon" width="64" height="64"><div><strong>Favicon en appicoon</strong><small>Vijf balken op navy, met afzonderlijke Apple- en maskable iconen.</small></div></div>
<p class="muted">Dit profiel vult alleen de naam en merkassets in. Domein, indexering, privacy, zenders en bestaande voorkeuren blijven ongewijzigd. Controleer het concept en publiceer daarna zelf.</p>
<button type="button" id="rdPresetApply">RadioDirect-profiel overnemen</button>
<p id="rdPresetStatus" role="status" class="muted"></p>
</div>
<details><summary>Merk en publicatie</summary>
<label>Merknaam<input data-brand-field="name" maxlength="80" value="<?=seoEscape(BRAND_DEFAULTS['name'])?>"></label>
<label>Publieke URL <small>Alleen https://domein.nl, zonder pad of afsluitende slash.</small><input type="url" data-brand-field="publicOrigin" maxlength="261" value="<?=seoEscape(BRAND_DEFAULTS['publicOrigin'])?>"></label>
<label class="check"><input type="checkbox" data-brand-field="indexable">Indexering door zoekmachines toestaan</label>
<label>Standaard SEO-titel homepage <small>Optioneel; gebruik {brand} voor de merknaam. Een eigen titel bij de SEO-homepage heeft voorrang.</small><input data-brand-field="homeTitle" maxlength="160" placeholder="Online radio luisteren | {brand}"></label>
</details>
<details><summary>Verificatie zoekmachines</summary>
<label>Google verificatiecode<input data-brand-field="googleVerification" maxlength="256" autocomplete="off"></label>
<label>Bing verificatiecode<input data-brand-field="bingVerification" maxlength="256" autocomplete="off"></label>
<small>De codes worden alleen op de homepage van het ingestelde publieke domein opgenomen, ook als indexering nog uitstaat.</small>
</details>
<details><summary>Logo, favicon en social media</summary>
<p class="muted">Gebruik een bereikbare HTTPS-afbeeldings-URL of een bestaand lokaal afbeeldingspad onder /assets/radio/. Leeg betekent standaard. De server downloadt geen externe afbeeldingen.</p>
<?php foreach (['logo'=>'Logo naast merknaam','favicon'=>'Favicon (vast in browsertab)','socialImage'=>'Afbeelding bij delen (bij voorkeur 1200 × 630)'] as $key=>$label): ?>
<label><?=seoEscape($label)?><input data-brand-field="<?=$key?>" maxlength="2048" placeholder="https://…"></label>
<?php endforeach; ?>
</details>
<details><summary>Installeerbare webapp (PWA)</summary>
<label>Appnaam <small>Leeg: merknaam.</small><input data-brand-field="appName" maxlength="100"></label>
<label>Korte appnaam <small>Leeg: merknaam. Houd deze kort voor het beginscherm.</small><input data-brand-field="appShortName" maxlength="40"></label>
<label>App-icoon 192 × 192 (ook Apple-beginscherm)<input data-brand-field="icon192" maxlength="2048" placeholder="https://…"></label>
<label>App-icoon 512 × 512<input data-brand-field="icon512" maxlength="2048" placeholder="https://…"></label>
<p class="muted">Gebruik echte vierkante PNG-iconen in de opgegeven afmetingen; installatie en voorkeuren zijn per domein.</p>
</details>
<details id="privacySettings"><summary>Privacy en contact</summary>
<p class="muted">Deze gegevens verschijnen in de publieke privacyinformatie na publicatie. Gebruik alleen bevestigde gegevens; geen privégegevens die je niet openbaar wilt maken.</p>
<p id="privacyReadiness" role="status"></p>
<label>Verantwoordelijke organisatie of persoon<textarea data-brand-field="privacyController" maxlength="240" rows="2"></textarea></label>
<label>Openbaar contactadres<input type="email" data-brand-field="privacyContact" maxlength="254" autocomplete="off"></label>
<label>Serverlogs en doeleinden <small>Welke gegevens worden gelogd, waarom en op welke grondslag?</small><textarea data-brand-field="privacyLogs" maxlength="2000" rows="4"></textarea></label>
<label>Bewaartermijnen <small>Beschrijf de daadwerkelijke termijnen of criteria per verwerking.</small><textarea data-brand-field="privacyRetention" maxlength="1000" rows="3"></textarea></label>
<label>Aanvullende privacyinformatie <small>Bijvoorbeeld hosting, ontvangers, doorgifte, contactverzoeken en toepasselijke grondslagen. Gewone tekst, geen HTML.</small><textarea data-brand-field="privacyDetails" maxlength="6000" rows="6"></textarea></label>
<small>De technische informatie over lokale opslag, streams en externe diensten blijft automatisch staan. Volledige velden zijn geen juridische goedkeuring.</small>
</details>
</section>
<section id="seoSettings" data-view="seo" hidden><h2>Zoekmachineoptimalisatie (SEO)</h2>
<p class="muted">Bewerk de titel in zoekresultaten, de korte omschrijving en de zichtbare tekst per pagina. Gebruik gewone tekst, geen HTML. Met {brand} wordt de ingestelde merknaam automatisch ingevuld. Publiceren werkt zoals bij zenders.</p>
<details><summary>SEO-overzicht</summary><p id="seoOverview" aria-live="polite"></p><p id="seoWarnings" class="muted"></p>
<p><a href="/sitemap.xml" target="_blank" rel="noopener noreferrer">Gepubliceerde sitemap bekijken</a></p>
<small>Controleer je concept of de huidige gepubliceerde catalogus met dezelfde serverrenderer. De gepubliceerde controle leest de live catalogusversie uit de opslag, niet je concept. Beide controles zijn alleen-lezen en meten geen zoekmachine-indexering.</small>
<div class="actions"><button type="button" id="seoAuditRun">Uitgebreide SEO-controle</button><button type="button" id="seoAuditPublished">Publicatie controleren</button></div>
<p id="seoAuditStatus" role="status" aria-live="polite"></p>
<div id="seoAuditResult" hidden>
<label>Zoek een pagina<input id="seoAuditSearch" type="search" placeholder="Zender, categorie of URL"></label>
<label class="check"><input id="seoAuditIssues" type="checkbox" checked>Alleen aandachtspunten</label>
<p id="seoAuditInactive" class="muted"></p>
<div id="seoAuditList"></div>
<small>Lokale logobestanden worden gecontroleerd. Externe logo’s en streams worden niet door de server opgevraagd. In de conceptcontrole kun je een zender openen en Test stream gebruiken; de uitkomst geldt alleen voor dat streamadres op dit apparaat. De publicatiecontrole toont geen concept-streamtests. Geen van beide bewijst bereikbaarheid via de edge of indexering.</small>
</div></details>
<details><summary>Zoekmachines en lancering</summary>
<p>Verifieer het publieke domein in <a href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer">Google Search Console</a> en <a href="https://www.bing.com/webmasters/" target="_blank" rel="noopener noreferrer">Bing Webmaster Tools</a>. Een DNS-verificatie is ook mogelijk. Plak alleen de verificatiecode, niet de HTML-tag.</p>
<p class="muted">De velden staan onder Merk en domein. Indexering blijft uit totdat je die daar zelf inschakelt. Dien daarna /sitemap.xml in op het publieke domein.</p>
</details>
<?php foreach (SEO_PAGES as $path=>$page): ?>
<details><summary><?=seoEscape($page['label'])?> · <?=seoEscape($path)?></summary>
<?php foreach (['title'=>'Paginatitel','description'=>'Meta-omschrijving','heading'=>'Kop boven tekst','text'=>'Zichtbare tekst'] as $key=>$label): ?>
<label><?=seoEscape($label)?> <small>Maximaal <?=SEO_LIMITS[$key]?> UTF-8 bytes</small>
<?php if ($key==='text'): ?>
<textarea rows="6" data-seo-path="<?=seoEscape($path)?>" data-seo-field="<?=$key?>" maxlength="<?=SEO_LIMITS[$key]?>"><?=seoEscape($page[$key])?></textarea>
<?php else: ?>
<input type="text" data-seo-path="<?=seoEscape($path)?>" data-seo-field="<?=$key?>" maxlength="<?=SEO_LIMITS[$key]?>" value="<?=seoEscape($page[$key])?>">
<?php endif; ?>
</label>
<?php endforeach; ?>
</details>
<?php endforeach; ?>
</section></div>
</main></body></html>
