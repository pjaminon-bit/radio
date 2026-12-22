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
check(radioAnalyticsStatus('7')===['state'=>'unconfigured']);
putenv('RADIO_UMAMI_PUBLIC_ORIGIN=https://analytics.radiodirect.nl');
putenv('RADIO_UMAMI_API_KEY=');
check(radioAnalyticsStatus('7')===['state'=>'unconfigured']);
check(radioAnalyticsNumber(-1)===null);
check(radioAnalyticsNumber(['value'=>3])===3);
check(radioAnalyticsRows([['x'=>'/radio/kink','y'=>4]])===[['label'=>'/radio/kink','count'=>4]]);
check(radioAnalyticsRows([['x'=>'a','y'=>'4']])===null);
require_once __DIR__.'/../cms/seo.php';
check(radioAnalyticsRows([['x'=>null,'y'=>2]])===[['label'=>'','count'=>2]]);
check(radioAnalyticsStationRows([],0)===[]);
check(radioAnalyticsStationRows([],12)===null);
check(radioAnalyticsStationRows(null,0)===null);
check(radioAnalyticsStationRows([['value'=>'bad/path','total'=>9]],9)===null);
check(radioAnalyticsStationRows([['value'=>'kink','total'=>4]],4)===[['label'=>'/radio/kink','count'=>4]]);
check(radioAnalyticsAttribution([['count'=>4]],10)===['attributed'=>4,'total'=>10]);
check(radioAnalyticsAttribution([['count'=>11]],10)===null);
check(radioAnalyticsEventCount(null,'radio_play')===null);
check(radioAnalyticsEventCount([], 'radio_play')===0);
check(radioAnalyticsEventCount(array_fill(0,50,['label'=>'other','count'=>1]),'radio_play')===null);
$fixture=[
    'summary'=>['visitors'=>7,'pageviews'=>10,'visits'=>8,'comparison'=>['visitors'=>5,'pageviews'=>9,'visits'=>6]],
    'active'=>['visitors'=>3],
    'recentListeners'=>['data'=>['visitors'=>2,'events'=>8]],
    'events'=>[['x'=>'radio_play','y'=>5],['x'=>'radio_minute','y'=>12]],
    'stations'=>[['value'=>'kink','total'=>2]],
    'minutes'=>[['value'=>'kink','total'=>8],['value'=>'unknown','total'=>1]],
    'operatingSystems'=>[['x'=>'macOS','y'=>4]],
    'languages'=>[['x'=>'nl-NL','y'=>6]],
    'pages'=>[['x'=>'/radio/kink','y'=>3],['x'=>'/privacy?secret=x','y'=>1]]
];
$result=radioAnalyticsResult($fixture);
check($result['state']==='ready' && $result['active']===3 && $result['recentListeners']===2);
check($result['comparison']['visitors']===5 && $result['listening']['plays']===5 && $result['listening']['switches']===0);
check($result['minutesAttribution']===['attributed'=>9,'total'=>12]);
check($result['browsers']===null && count($result['pages'])===1);
check($result['operatingSystems']===[['label'=>'macOS','count'=>4]]);
check($result['languages']===[['label'=>'nl-NL','count'=>6]]);
check(radioAnalyticsResult(['summary'=>['visitors'=>0,'pageviews'=>0]])['languages']===null);
check(radioAnalyticsResult([])===['state'=>'unavailable']);
$groups=radioAnalyticsGroups($result['minutes'],[['id'=>'kink','country'=>'NL','name'=>'KINK','genres'=>['rock-radio']]]);
check($groups['regions']===[['label'=>'Nederland landelijk','count'=>8],['label'=>'Onbekende zendergroep','count'=>1]]);
check($groups['genres'][0]['count']===8 && $groups['genres'][1]['count']===1);
check(radioAnalyticsGroups(null,[])===['regions'=>null,'genres'=>null]);
echo "Analytics config, aggregation and partial data normalization OK\n";
