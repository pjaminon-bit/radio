<?php
declare(strict_types=1);
require __DIR__.'/../cms/analytics.php';
function check(bool $ok): void {if (!$ok) throw new RuntimeException('Analytics check failed');}
putenv('RADIO_ANALYTICS_ENABLED=0');
check(radioAnalyticsConfig()===null);
check(radioAnalyticsStatus('7')===['state'=>'disabled']);
putenv('RADIO_ANALYTICS_ENABLED=1');
putenv('RADIO_ANALYTICS_HOST=radiodirect.nl');
putenv('RADIO_UMAMI_PUBLIC_ORIGIN=https://analytics.radiodirect.nl');
putenv('RADIO_UMAMI_WEBSITE_ID=00000000-0000-4000-8000-000000000000');
check(radioAnalyticsConfig()['website']==='00000000-0000-4000-8000-000000000000');
putenv('RADIO_UMAMI_PUBLIC_ORIGIN=https://analytics.radiodirect.nl@evil.invalid');
check(radioAnalyticsConfig()===null);
check(radioAnalyticsNumber(-1)===null);
check(radioAnalyticsNumber(['value'=>3])===3);
check(radioAnalyticsRows([['x'=>'/radio/kink','y'=>4]])===[['label'=>'/radio/kink','count'=>4]]);
check(radioAnalyticsRows([['x'=>'a','y'=>'4']])===null);
echo "Analytics config and data normalization OK\n";
