<?php
declare(strict_types=1);
require '/opt/radio/fixed-provider.php';
function providerCheck(bool $ok,string $message): void {if(!$ok) throw new RuntimeException($message);}
$sources=radioFixedProviderSources();
providerCheck(count($sources)===8,'Eight fixed sources');
foreach ($sources as $id=>$source) providerCheck(radioUpstreamHost($source['url'],'program')!==null,'Allowed source '.$id);
foreach (['https://evil.invalid/','https://www.538.nl.evil.invalid/','http://www.538.nl/','https://www.538.nl:8443/','https://user@www.538.nl/','https://127.0.0.1/'] as $url)
    providerCheck(radioUpstreamHost($url,'program')===null,'Unsafe source rejected');
providerCheck(radioUpstreamHost('https://www.538.nl/','metadata')===null,'Provider host groups remain separate');
$talpa='<html><body><script>Nu Live</script><nav>Home</nav><div>Nu Live</div><button>Kijk live</button><button>Playlist</button><h3>De ochtendshow</h3><h5>06:00 - 10:00</h5><h3>Acties</h3></body></html>';
providerCheck(radioExtractProviderPayload('talpa-home',$talpa)===['program'=>'De ochtendshow'],'Talpa actual live title');
providerCheck(radioExtractProviderPayload('talpa-home','<html><body><h3>Een nieuwsartikel</h3></body></html>')===null,'No arbitrary heading');
providerCheck(radioExtractProviderPayload('talpa-home','<body>Nu Live<h3>Speciaal voor jou</h3><h3>Nieuwsartikel</h3></body>')===null,'No article fallback');
$media='<html><body><h2>SLAM! MixMarathon</h2><h1>Eerder op SLAM!</h1><h1>SLAM! MixMarathon</h1><h2>Stations</h2></body></html>';
providerCheck(radioExtractProviderPayload('mediahuis-home',$media)===['program'=>'SLAM! MixMarathon'],'Mediahuis live area before playlist');
providerCheck(radioExtractProviderPayload('mediahuis-home','<body><h2>Actueel</h2><h2>Nieuwsartikel</h2></body>')===null,'No unrelated content');
providerCheck(radioExtractProviderPayload('bnr','<body>Nu op BNR<h3>BNR Nieuwsradio</h3></body>')===['program'=>'BNR Nieuwsradio'],'BNR recognized live block');
providerCheck(radioExtractProviderPayload('bnr','<body><h3>Nieuwsartikel</h3></body>')===null,'BNR no arbitrary programme');
providerCheck(radioExtractProviderPayload('arrow','{"artist":"David Bowie","title":"Heroes"}')===['artist'=>'David Bowie','title'=>'Heroes'],'Arrow actual JSON');
providerCheck(radioExtractProviderPayload('arrow','{"artist":"","title":null}')===['artist'=>'','title'=>''],'Explicit empty track');
providerCheck(radioExtractProviderPayload('arrow','{"error":"unavailable"}')===null,'Upstream failure is not no data');
providerCheck(radioExtractProviderPayload('arrow','<html>Challenge</html>')===null,'Challenge is not empty track');
providerCheck(radioExtractProviderPayload('bnr-mini','<body><a href="https://www.bnr.nl/podcast/test">De Grote Tech Show23:00 - 23:30 uur</a><a href="https://www.bnr.nl/">Kijk live</a></body>')===['program'=>'De Grote Tech Show'],'Official mini-player title and timeslot');
providerCheck(radioExtractProviderPayload('bnr-mini','<body><a href="https://evil.invalid/">Verkeerd programma 10:00 - 11:00 uur</a></body>')===null,'Unrelated source rejected');
providerCheck(radioExtractProviderPayload('bnr-mini','<body><a href="https://www.bnr.nl/">Een willekeurig artikel</a></body>')===null,'Requires current timeslot');
echo "Fixed provider parsing and exact host allowlist passed.\n";
