<?php
declare(strict_types=1);
// Run only inside a fresh, disposable RADIO test container.
require '/opt/radio/storage.php';
require '/opt/radio/validate.php';
function expect(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}
expect(!is_file(CATALOG_DB), 'Use a fresh test volume.');
$seed = readCatalog();
$config = validateCatalog($seed['catalog']);
expect($config === $seed['catalog'], 'Seed fields must round-trip without changes.');
expect($seed['revision'] === 0 && count($config['stations']) === 152, 'Bundled catalog');
$seasonal = array_values(array_filter($config['stations'],fn($s)=>!empty($s['christmas'])));
expect(count($seasonal)===6,'Six Christmas channels');
expect(array_column($seasonal,'country')===['NL','NL','BE','BE','BE','BE'],'Country classification');
expect($config['settings']['christmasEnabled']===true,'Default global setting');
$invalid=$config;
$invalid['settings']['defaultStation']=$seasonal[0]['id'];
try { validateCatalog($invalid); throw new RuntimeException('Christmas default accepted'); }
catch (InvalidArgumentException $expected) {}
$invalid=$config;
$invalid['settings']['christmasEnabled']='false';
try { validateCatalog($invalid); throw new RuntimeException('Invalid Christmas flag accepted'); }
catch (InvalidArgumentException $expected) {}
$copy = $config['stations'][0];
$copy['id'] = 'test-zender';
$copy['country'] = 'BE';
array_unshift($config['stations'], $copy);
$config['stations'][1]['hidden'] = true;
$config['settings'] = ['defaultStation'=>'test-zender','showThemes'=>false,'christmasEnabled'=>true,'disabledMenu'=>['order','dark','sleep']];
expect(publish(validateCatalog($config),0), 'First publication');
expect(!publish($seed['catalog'],0), 'Stale revision must fail');
expect(readCatalog()['catalog'] === $config, 'Published order, settings and visibility');
$invalid = $config;
$invalid['settings']['defaultStation'] = $config['stations'][1]['id'];
try { validateCatalog($invalid); throw new RuntimeException('Hidden default accepted'); }
catch (InvalidArgumentException $expected) {}
ob_start();
require '/var/www/html/player.php';
$html = ob_get_clean();
expect(preg_match('/const radioCatalog = (\{[^\n]+\});/', $html, $matches) === 1, 'Published player');
$public = json_decode($matches[1],true,64,JSON_THROW_ON_ERROR);
expect($public['settings']['disabledMenu'] === ['order','dark','sleep'], 'Published menu settings');
expect($public['stations'][0]['id'] === 'test-zender', 'Published station');
expect(!in_array($invalid['settings']['defaultStation'],array_column($public['stations'],'id'),true), 'Hidden station');
array_shift($config['stations']);
$config['settings']['defaultStation']=$config['stations'][1]['id'];
expect(publish(validateCatalog($config),1), 'Delete a station');
echo "Catalog validation, publication, conflict handling and player rendering passed.\n";
