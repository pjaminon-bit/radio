# Cloudflare Access voor het RadioDirect CMS

Deze wijziging is standaard uitgeschakeld (alle drie de variabelen afwezig), zodat bestaande installaties niet worden buitengesloten. De bestaande CMS-wachtwoordauthenticatie, MFA-optie, CSRF, sessies en database blijven intact. Er worden geen productiegegevens of Cloudflare-/Coolify-instellingen gewijzigd.

## Voorwaarden

- De Cloudflare Access-app beschermt zowel /beheer als /beheer/* op het beheerhost.
- De openbare speler blijft bereikbaar op het publieke domein. Een eventuele redirect van het beheerhost naar het publieke domein moet /beheer, /beheer/* en /cdn-cgi/* uitzonderen, inclusief de Access-loginflow.
- De proxy moet de oorspronkelijke Host behouden en Cf-Access-Jwt-Assertion doorgeven. Een header op zichzelf is geen bewijs; de origin verifieert de handtekening.
- Controleer de route via een privévenster vóór activering. Bewaar toegang tot de Coolify-terminal en maak een consistente backup volgens het bestaande backupdraaiboek.

## Activeren na groene CI en geverifieerde deployment

Stel in Coolify drie runtime-variabelen gelijktijdig in, zonder aanhalingstekens:

| Variabele | Voorbeeld |
| --- | --- |
| RADIO_ACCESS_HOST | admin.example.test |
| RADIO_ACCESS_TEAM | https://example.cloudflareaccess.com |
| RADIO_ACCESS_AUD | de 64 hexadecimale tekens van de Access-app |

Deze waarden zijn identificatoren, geen bearer-token of API-sleutel. Gebruik de waarden van de eigen app en deel nooit een JWT of CF_Authorization-cookie. Redeploy één keer. Als één of twee variabelen wel aanwezig zijn, maar de configuratie ongeldig/onvolledig is, geeft de CMS-gate 503. Verwijder bij rollback alle drie de variabelen en redeploy; de Cloudflare-policy blijft intact maar de aanvullende origincontrole is dan niet actief.

## Gedrag en controles

- De CMS-pagina op een andere host verwijst bij GET/HEAD met 302 naar het vaste beheerhost. De API en expliciet gerouteerde beheerassets weigeren toegang op andere hostnamen; POST wordt niet doorgestuurd. De CMS-zenderlogo’s en merkpreviews gebruiken eveneens een afgeschermde URL onder /beheer/assets/radio/; zo blijven ze op de beheerhost zonder uitzonderingen op de redirect of de CSP. De publieke speler, metadata en publieke artwork-API blijven ongemoeid.
- De origin vereist Cf-Access-Jwt-Assertion, verifieert RS256 met de juiste RSA-sleutel uit public_certs van het vooraf geconfigureerde HTTPS-endpoint, en vereist juiste issuer, audience, type app, tijdclaims en een gebruikersidentiteit. Geen service-token-login. Geen vertrouwen in X-Forwarded-Host, e-mailheaders of cookies als vervanging. Het bestaande CMS-wachtwoord blijft vereist.
- Sleutelcache: maximaal vijf minuten, uitsluitend publieke certificaten in het bestaande private datavolume, atomische vervanging en begrensde HTTPS-fetch zonder redirects. Sleutelrotatie wordt automatisch gevolgd; bij verlopen cache, onbereikbaar certificatenendpoint of onbekende sleutel wordt toegang geweigerd. Bij rotatie of gelijktijdige refresh kan kort 403 optreden: vernieuw de pagina. Geen JWT's of persoonsgegevens opslaan in deze cache.
- Verifieer na activatie met een privévenster: publieke speler en metadata werken; /beheer/ op publieke host verwijst naar beheerhost; directe publieke /beheer/api.php en assets geven 403; beheerhost vraagt Cloudflare OTP; na OTP verschijnt het bestaande CMS-wachtwoord; beheerlogin, assets, publiceren en uitloggen werken. Controleer daarnaast directe origin-toegang zonder geldig JWT. Gebruik geen destructieve productiefixture.
- CI simuleert een Access-app met eigen tijdelijke RSA-sleutel en private testcontainer, inclusief ongeldige/ontbrekende tokens, spoofed headers, alternatieve host, juiste token zonder CMS-login, assets en publieke routes. CI doet geen echte Cloudflare-login en controleert de productieproxy niet. De externe TLS-fetch en echte Cloudflare-sleutelrotatie moeten tijdens productieacceptatie worden gecontroleerd.

Officiële achtergrond: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
