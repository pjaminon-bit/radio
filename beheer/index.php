<?php
require_once '/opt/radio/seo.php';
header("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; media-src https:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
header('Strict-Transport-Security: max-age=31536000');
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('X-Robots-Tag: noindex, nofollow');
?>
<!doctype html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>RADIO · Beheer</title><link rel="stylesheet" href="beheer.css"><script src="beheer.js" defer></script></head>
<body><main>
<header><div><a href="/">← Naar de speler</a><h1>RADIO <span>Beheer</span></h1></div><button id="logout" hidden>Uitloggen</button></header>
<p id="status" role="status" aria-live="polite">Beheer laden…</p>
<form id="login" method="post" hidden><label>Beheerwachtwoord<input name="password" type="password" autocomplete="current-password" maxlength="256" required></label><button class="primary">Inloggen</button></form>
<div id="workspace" hidden>
<div class="publish"><div><strong id="publication"></strong><small id="draftSummary"></small></div><div class="publish-actions"><button id="historyToggle" type="button" aria-expanded="false" aria-controls="historyPanel">Versiehistorie</button><button id="publish" class="primary" type="button">Publiceren</button></div></div>
<section id="historyPanel" hidden aria-labelledby="historyTitle">
<h2 id="historyTitle">Versiehistorie</h2>
<p class="muted">Herstel een eerdere publicatie inclusief zenders, volgorde en spelerinstellingen. Herstellen maakt een nieuwe publicatie. Maximaal 50 versies blijven beschikbaar.</p>
<div id="historyStatus" role="status" aria-live="polite"></div><div id="historyList"></div>
<button id="historyRefresh" type="button">Vernieuwen</button>
</section>
<div class="layout"><aside>
<h2>Zenders</h2><label>Zoek een zender<input id="filter" type="search" placeholder="Naam of ID"></label>
<label>Zendergroep<select id="group"><option value="">Alle zenders</option><option value="NL">Nederland</option><option value="LOCAL_NL">NL Lokaal</option><option value="BE">België</option></select></label>
<button id="add" type="button">+ Zender toevoegen</button><p id="listCount" class="muted" aria-live="polite"></p><div id="list"></div></aside>
<div><section><h2 id="editorTitle">Zender bewerken</h2>
<form id="editor"><fieldset id="fields"><div class="pair">
<label>Naam<input name="name" required maxlength="120"></label>
<label>Zender-ID<input name="id" required pattern="[a-z0-9][a-z0-9_\-]{0,63}" maxlength="64"></label>
<label>Groep<select name="country"><option value="NL">Nederland</option><option value="LOCAL_NL">NL Lokaal</option><option value="BE">België</option></select></label>
<label>Provincie<input name="province" maxlength="80"></label></div>
<label>Stream-URL<input name="stream" type="url" required placeholder="https://…"></label>
<div class="actions"><button type="button" id="preview">Test stream</button><audio id="audio" controls preload="none" hidden></audio></div>
<label>Logo <small>HTTPS-URL of pad onder /assets/radio/logos/</small><input name="logo"></label>
<div class="pair"><label>Logotekst<input name="mark" required maxlength="12"></label><label>Accentkleur<input name="accent" type="color"></label><label>RGB-kleur<input name="rgb" placeholder="33,88,73" required></label></div>
<label class="check"><input type="checkbox" name="hidden">Verberg in de speler</label>
<label class="check"><input type="checkbox" name="christmas">Kerstzender</label>
<details><summary>Trackinformatie en programma</summary><label>Bronnen en filters (JSON)<small>Gebruik metadata, program, noise en preRollTrackGuardSeconds zoals bij een bestaande zender.</small><textarea name="advanced" rows="9" spellcheck="false"></textarea></label></details>
</fieldset></form>
<div class="actions"><button id="up">↑ Omhoog</button><button id="down">↓ Omlaag</button><button id="duplicate">Dupliceren</button><button class="danger" id="remove">Verwijderen</button></div></section>
<section><h2>Spelerinstellingen</h2><label>Standaardzender<select id="defaultStation"></select></label>
<label class="check"><input type="checkbox" id="themes">Themakanalen standaard tonen</label>
<label class="check"><input type="checkbox" id="christmasEnabled">Kerstzenders beschikbaar</label><small>Uit: kerstzenders en de gebruikersoptie verdwijnen voor iedereen na publicatie en opnieuw openen. Aan: luisteraars bepalen zelf of ze kerstzenders bovenaan zien.</small><small>Deze instellingen gelden voor luisteraars die nog geen eigen voorkeur hebben opgeslagen.</small></section><section><h2>Gebruikersmenu</h2>
<p>Kies welke opties rechtsboven in de speler beschikbaar zijn. Zet je de eigen zendervolgorde uit, dan gebruikt iedereen de normale volgorde.</p>
<div id="menuOptions"></div></section>
<section id="seoSettings"><h2>Zoekmachineoptimalisatie (SEO)</h2>
<p class="muted">Bewerk de titel in zoekresultaten, de korte omschrijving en de zichtbare tekst per pagina. Gebruik gewone tekst, geen HTML. Publiceren werkt zoals bij zenders.</p>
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
</section></div></div></div>
</main></body></html>
