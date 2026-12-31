const test=require('node:test');
const assert=require('node:assert/strict');
const {summarize,needsRetry,mergeObservations,safeCell}=require('../scripts/radio-quality.cjs');
const healthy={stream:'observed',track:'observed',program:'observed',logo:'observed'};
test('missing configuration and no current data are not confirmed failures',()=>{
  const row={...healthy,track:'not_configured',program:'no_data'};
  assert.equal(needsRetry(row),true);
  const merged=mergeObservations(row,row);
  assert.deepEqual(merged.alerts,[]);
  assert.deepEqual(merged.attention,['program']);
  assert.equal(summarize([merged]).alerts,0);
});
test('recoveries and repeat failures stay distinct',()=>{
  const merged=mergeObservations({...healthy,stream:'timeout',track:'error'},{...healthy,track:'error'});
  assert.deepEqual(merged.recovered,['stream']);
  assert.deepEqual(merged.alerts,['track']);
  assert.equal(summarize([merged]).alerts,1);
});
test('stream timeout twice is a diagnostic warning; healthy stations need no retry',()=>{
  const row={...healthy,stream:'timeout'};
  assert.equal(needsRetry(healthy),false);
  assert.deepEqual(mergeObservations(row,row).alerts,['stream']);
  assert.equal(needsRetry({...healthy,track:'not_configured'}),false);
  assert.equal(safeCell('a|<b>\nc'),'a/ b c');
});

test('an interrupted retry cannot confirm a station failure',()=>{
  const first={...healthy,stream:'timeout'};
  assert.deepEqual(mergeObservations(first).alerts,[]);
  assert.deepEqual(mergeObservations(first).attention,['stream']);
  const interrupted=mergeObservations(first,{...healthy,stream:'unverified'});
  assert.deepEqual(interrupted.alerts,[]);
  assert.deepEqual(interrupted.unverified,['stream']);
  assert.equal(summarize([interrupted]).incomplete,1);
});
test('artwork misses are not outages and an unsampled station is not a failure',()=>{
  const row={...healthy,artwork:'no_data'};
  assert.equal(needsRetry(row),false);
  assert.deepEqual(mergeObservations(row).alerts,[]);
  assert.deepEqual(mergeObservations(row).attention,['artwork']);
  const failed={...healthy,artwork:'error'};
  assert.equal(needsRetry(failed),true);
  assert.deepEqual(mergeObservations(failed,failed).alerts,['artwork']);
  assert.deepEqual(mergeObservations({...healthy,artwork:'not_sampled'}).attention,[]);
});
test('artwork sampling rotates and stays bounded without duplicate IDs',()=>{
  const {artworkSample}=require('../scripts/radio-quality.cjs');
  const ids=Array.from({length:25},(_,i)=>'station'+i);
  assert.equal(artworkSample(ids,0).size,12);
  assert.equal(artworkSample(ids,21600000).size,12);
  assert.equal(new Set([...artworkSample(ids,0),...artworkSample(ids,21600000)]).size,24);
  assert.equal(artworkSample(ids.slice(0,2),0).size,2);
  assert.equal(artworkSample([],0).size,0);
});

test('quality workflow follows successful main releases and keeps scheduled and manual runs',()=>{
  const workflow=require('node:fs').readFileSync(require('node:path').join(__dirname,'../.github/workflows/radio-quality.yml'),'utf8');
  assert.match(workflow,/\n  workflow_run:\n    workflows: \['Test and deploy radio'\]\n    branches: \[main\]\n    types: \[completed\]/);
  assert.match(workflow,/github\.event\.workflow_run\.conclusion == 'success'/);
  assert.match(workflow,/github\.event\.workflow_run\.event == 'push'/);
  assert.match(workflow,/github\.event\.workflow_run\.head_branch == 'main'/);
  assert.match(workflow,/github\.event\.workflow_run\.head_repository\.full_name == github\.repository/);
  assert.match(workflow,/needs\.observe\.result != 'skipped'/);
  assert.match(workflow,/\n  schedule:\n    - cron: '23 2,8,14,20 \* \* \*'/);
  assert.match(workflow,/\n  workflow_dispatch:\n/);
  assert.match(workflow,/\npermissions:\n  contents: read\n/);
  assert.match(workflow,/\n  cancel-in-progress: false\n/);
});

test('audit navigation distinguishes access denial and transient origin errors without bypassing them',()=>{
  const {publicPageProblem}=require('../scripts/radio-quality.cjs');
  assert.equal(publicPageProblem(200,true),null);
  assert.deepEqual(publicPageProblem(403,true),{code:'http_status',status:403,retry:false});
  assert.deepEqual(publicPageProblem(503,true),{code:'http_status',status:503,retry:true});
  assert.deepEqual(publicPageProblem(200,false),{code:'unexpected_origin',status:200,retry:false});
  assert.deepEqual(publicPageProblem(null,true),{code:'missing_response',status:null,retry:false});
});
test('startup diagnostic does not disclose raw error text or URLs',()=>{
  const {startupDiagnostic}=require('../scripts/radio-quality.cjs');
  const error=new Error('https://example.invalid/?secret=private');
  assert.deepEqual(startupDiagnostic('catalog-read',error),{stage:'catalog-read',code:'error'});
  const timeout=new Error('private data');timeout.name='TimeoutError';
  assert.deepEqual(startupDiagnostic('player-ready',timeout),{stage:'player-ready',code:'timeout'});
  assert.deepEqual(startupDiagnostic('navigation',error,{code:'http_status',status:403,retry:false}),{stage:'navigation',code:'http_status',status:403});
});

test('monitoring separates blocked/incomplete measurements from confirmed technical deviations',()=>{
  const {buildSignal}=require('../scripts/radio-monitor.cjs');
  const first={...healthy,artwork:'not_sampled',stream:'timeout'};
  const latest={...first,track:'no_data'};
  const report={rows:[{id:'kink',first,latest,retried:true}]};
  const signal=buildSignal(report);
  assert.equal(signal.infrastructure,'ready');
  assert.deepEqual(signal.findings,['kink:stream']);
  assert.ok(!signal.observed.includes('kink:track'));
  const blocked=buildSignal(null,{stage:'navigation',code:'http_status',status:403});
  assert.equal(blocked.infrastructure,'blocked');
  assert.deepEqual(blocked.findings,[]);
  assert.equal(buildSignal(null).infrastructure,'incomplete');
  assert.equal(buildSignal({rows:[{id:'kink',first,latest:{...latest,logo:'unverified'},retried:true}]}).infrastructure,'incomplete');
  assert.equal(buildSignal({rows:[{id:'bad/path',first,latest,retried:true}]}).infrastructure,'incomplete');
});
test('incident lifecycle deduplicates repeats and only resolves previously observed failures on evidence',()=>{
  const {buildSignal,planIncident}=require('../scripts/radio-monitor.cjs');
  const first={...healthy,artwork:'not_sampled',stream:'timeout'};
  const report=(latest)=>buildSignal({rows:[{id:'kink',first,latest,retried:true}]});
  const failed=report(first),blocked=buildSignal(null,{stage:'navigation',code:'http_status',status:403});
  assert.deepEqual(planIncident('stations',[],failed),{action:'open',next:['kink:stream']});
  assert.equal(planIncident('stations',['kink:stream'],failed).action,'none');
  assert.equal(planIncident('stations',['kink:stream'],blocked).action,'none');
  assert.equal(planIncident('stations',['kink:stream'],report({...first,stream:'no_data'})).action,'none');
  assert.equal(planIncident('stations',['kink:stream'],report({...first,stream:'observed',logo:'unverified'})).action,'none');
  assert.deepEqual(planIncident('stations',['kink:stream'],report({...first,stream:'observed'})),{action:'close',next:[]});
  assert.equal(planIncident('infrastructure',[],blocked).action,'open');
  assert.equal(planIncident('infrastructure',['blocked'],blocked).action,'none');
  assert.equal(planIncident('infrastructure',['blocked'],buildSignal(null)).action,'update');
  assert.equal(planIncident('infrastructure',['blocked'],failed).action,'close');
});
test('monitor issue state rejects unrelated issues and non-allowlisted findings',()=>{
  const {incidentBody,readIncident}=require('../scripts/radio-monitor.cjs');
  const body=incidentBody('stations',['kink:stream'],'https://github.com/pjaminon-bit/radio/actions/runs/42');
  const issue={number:1,user:{login:'github-actions[bot]'},title:'RadioDirect monitoring: zenderafwijkingen',body};
  assert.deepEqual(readIncident('stations',issue),['kink:stream']);
  assert.throws(()=>readIncident('stations',{...issue,user:{login:'someone'}}));
  assert.throws(()=>readIncident('stations',{...issue,body:body.replace('["kink:stream"]','["https://private.invalid:stream"]')}));
});

test('optional edge credential is host-only, secure and rejects malformed values',()=>{
  const {monitorCookie}=require('../scripts/radio-quality.cjs');
  assert.equal(monitorCookie(undefined),null);
  assert.equal(monitorCookie(''),null);
  const token='a'.repeat(64);
  assert.deepEqual(monitorCookie(token),{name:'__Host-rd-monitor',value:token,url:'https://radiodirect.nl/',httpOnly:true,secure:true,sameSite:'Strict'});
  assert.throws(()=>monitorCookie('invalid'),/Invalid monitoring credential/);
  assert.throws(()=>monitorCookie(token+';other=1'),/Invalid monitoring credential/);
});
test('edge evidence records only validated Ray ID and challenge flag',()=>{
  const {edgeDiagnostic,publicPageProblem,startupDiagnostic}=require('../scripts/radio-quality.cjs');
  const edge=edgeDiagnostic({'cf-ray':'1234567890abcdef-AMS','cf-mitigated':'challenge','set-cookie':'private','authorization':'private'});
  assert.deepEqual(edge,{cfRay:'1234567890abcdef-AMS',edgeChallenge:true});
  assert.deepEqual(edgeDiagnostic({'cf-ray':'secret text','cf-mitigated':'other','cookie':'private'}),{});
  const problem=publicPageProblem(403,true,true);
  assert.deepEqual(startupDiagnostic('navigation',null,problem,edge),{stage:'navigation',code:'http_status',status:403,...edge});
  assert.deepEqual(publicPageProblem(200,true,true),{code:'edge_challenge',status:200,retry:false});
  assert.equal(require('../scripts/radio-monitor.cjs').buildSignal(null,{stage:'navigation',code:'edge_challenge',status:200}).infrastructure,'blocked');
});
test('workflow scopes the edge secret to the measurement step and preserves failure diagnostics',()=>{
  const workflow=require('node:fs').readFileSync(require('node:path').join(__dirname,'../.github/workflows/radio-quality.yml'),'utf8');
  assert.match(workflow,/Observe live catalog \(read-only\)\n        env:\n          RADIO_QUALITY_EDGE_TOKEN: .*github\.ref == 'refs\/heads\/main'.*secrets\.RADIO_QUALITY_EDGE_TOKEN/);
  assert.equal((workflow.match(/secrets\.RADIO_QUALITY_EDGE_TOKEN/g)||[]).length,1);
  assert.match(workflow,/Save per-station report\n        if: always\(\) && !cancelled\(\) && hashFiles\('radio-quality\.json'\) != ''/);
  assert.match(workflow,/name: radio-quality-failure\n          path: radio-quality-failure\.json/);
});

test('edge diagnostic reports only fixed server categories, not arbitrary header values',()=>{
  const {edgeDiagnostic,startupDiagnostic}=require('../scripts/radio-quality.cjs');
  const edge=edgeDiagnostic({server:'cloudflare','cf-ray':'0123456789abcdef-AMS','cf-mitigated':'challenge','set-cookie':'secret'});
  assert.deepEqual(edge,{server:'cloudflare',cfRay:'0123456789abcdef-AMS',edgeChallenge:true});
  assert.deepEqual(edgeDiagnostic({server:'private-origin-secret','cf-ray':'secret'}),{server:'other'});
  assert.deepEqual(edgeDiagnostic({server:'Traefik'}),{server:'traefik'});
  assert.deepEqual(edgeDiagnostic({server:'Apache/2.4'}),{server:'apache'});
  assert.deepEqual(edgeDiagnostic({server:'nginx'}),{server:'nginx'});
  assert.deepEqual(edgeDiagnostic({}),{});
  assert.deepEqual(startupDiagnostic('navigation',null,{code:'http_status',status:403},edge),{stage:'navigation',code:'http_status',status:403,...edge});
});

test('fallback evidence never conceals a repeat primary failure',()=>{
  const row={...healthy,stream:'error',streamFallback:'observed'};
  const merged=mergeObservations(row,row);
  assert.deepEqual(merged.alerts,['stream']);
  assert.equal(merged.latest.streamFallback,'observed');
  assert.equal(summarize([merged]).alerts,1);
});


test('artwork monitor gives the bounded backend sufficient lookup time',()=>{
  const {ARTWORK_LOOKUP_TIMEOUT_MS}=require('../scripts/radio-quality.cjs');
  const php=require('node:fs').readFileSync(require('node:path').join(__dirname,'../radio-artwork.php'),'utf8');
  const deadline=Number(php.match(/\['artworkDeadline'\] = microtime\(true\) \+ (\d+);/)?.[1]);
  assert.ok(Number.isFinite(deadline),'read the actual lookup deadline');
  assert.ok(ARTWORK_LOOKUP_TIMEOUT_MS>=deadline*1000+1000 && ARTWORK_LOOKUP_TIMEOUT_MS<=25000);
});

test('artwork observations distinguish lookup failures, bad responses and image failures without changing alerts',async t=>{
  const {observeStation,ARTWORK_LOOKUP_TIMEOUT_MS}=require('../scripts/radio-quality.cjs');
  const saved=new Map();
  function install(name,value){
    saved.set(name,Object.getOwnPropertyDescriptor(globalThis,name));
    Object.defineProperty(globalThis,name,{value,writable:true,configurable:true});
  }
  t.after(()=>{for(const [name,descriptor] of saved) {
    if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];
  }});
  install('stations',[{id:'sample',stream:'https://example.test/stream',logo:'/logo.png',metadata:[{type:'test'}]}]);
  install('resolveMetadataProvider',async()=>({artist:'private artist',title:'private track'}));
  install('radioStationStreamUrls',station=>[station.stream]);
  install('safeArtworkResult',data=>data?.image?data:null);
  install('Audio',class {
    play(){queueMicrotask(()=>{this.currentTime=1;this.ontimeupdate?.();});return Promise.resolve();}
    pause(){}
    load(){}
    removeAttribute(){}
  });
  install('Image',class {
    set src(value){queueMicrotask(()=>{if(value==='/bad-image')this.onerror?.();else{this.naturalWidth=12;this.onload?.();}});}
    removeAttribute(){}
  });
  let response;
  install('fetch',async()=>response);
  async function check(next,expectedStatus,expectedDiagnostic){
    response=next;
    const row=await observeStation({id:'sample',checkArtwork:true,artworkLookupTimeoutMs:ARTWORK_LOOKUP_TIMEOUT_MS});
    assert.equal(row.artwork,expectedStatus);
    assert.deepEqual(row.artworkDiagnostic,expectedDiagnostic);
    assert.ok(!JSON.stringify(row).includes('private artist')&&!JSON.stringify(row).includes('private track'));
    if(expectedStatus==='error'||expectedStatus==='timeout')assert.deepEqual(mergeObservations(row,row).alerts,['artwork']);
  }
  await check(new Response('untrusted body',{status:503}),'error',{stage:'lookup',reason:'http',httpStatus:503});
  await check(new Response('blocked',{status:403,headers:{'cf-mitigated':'challenge'}}),'error',{stage:'lookup',reason:'edge_challenge',httpStatus:403});
  await check(new Response('invalid json'),'error',{stage:'decode',reason:'invalid_json'});
  await check(Response.json({status:'temporary_error'}),'error',{stage:'lookup',reason:'temporary_error'});
  await check(Response.json({status:'not_found'}),'no_data',{stage:'lookup',reason:'not_found'});
  await check(Response.json({status:'ok',image:null}),'error',{stage:'decode',reason:'invalid_result'});
  await check(Response.json({status:'ok',image:'/good-image'}),'observed',{stage:'image',reason:'observed'});
  await check(Response.json({status:'ok',image:'/bad-image'}),'error',{stage:'image',reason:'error'});
  await check(Response.json({status:'ok',image:'/bad-image',imageFallback:'/good-image'}),'observed',{stage:'fallback_image',reason:'observed'});
  await check(Response.json({status:'ok',image:'/bad-image',imageFallback:'/bad-image'}),'error',{stage:'fallback_image',reason:'error'});
  const unsampled=await observeStation({id:'sample',checkArtwork:false,artworkLookupTimeoutMs:ARTWORK_LOOKUP_TIMEOUT_MS});
  assert.equal(unsampled.artwork,'not_sampled');
  assert.equal(unsampled.artworkDiagnostic,undefined);
});


test('public SEO probe checks permanent redirects and preserves exact listening path and query',async()=>{
  const {probe,checks}=require('../scripts/radio-public-seo-check.cjs');
  const spec=checks.find(x=>x.id==='old-station-query');
  const visited=[];
  const redirect=(location,status=301)=>new Response(null,{status,headers:{location}});
  const canonical='<link rel="canonical" href="https://radiodirect.nl/radio/538">';
  const result=await probe(spec,async(url,options)=>{
    visited.push(url);
    assert.equal(options.redirect,'manual');
    assert.equal(options.credentials,'omit');
    return url===spec.url?redirect(spec.expected):new Response(canonical);
  });
  assert.equal(result.state,'ok');
  assert.deepEqual(result.statuses,[301,200]);
  assert.deepEqual(visited,[spec.url,spec.expected]);
  const temporary=await probe(spec,async(url)=>url===spec.url?redirect(spec.expected,302):new Response(canonical));
  assert.equal(temporary.state,'nonpermanent_redirect');
  const wrongPath=await probe(spec,async()=>redirect('https://radiodirect.nl/'));
  assert.equal(wrongPath.state,'unexpected_redirect');
  const external=await probe(spec,async()=>redirect('https://other.invalid/radio/538?utm_source=redirect-check'));
  assert.equal(external.state,'unexpected_redirect');
  const missingQuery=await probe(spec,async()=>redirect('https://radiodirect.nl/radio/538'));
  assert.equal(missingQuery.state,'unexpected_redirect');
});

test('public SEO probe distinguishes inaccessible key, valid public key, and challenge without printing bodies',async()=>{
  const {probe,checks}=require('../scripts/radio-public-seo-check.cjs');
  const spec=checks.find(x=>x.id==='indexnow-key');
  assert.equal((await probe(spec,async()=>new Response(null,{status:404}))).state,'key_unavailable');
  const key='b'.repeat(32);
  const present=await probe(spec,async()=>new Response(key));
  assert.equal(present.state,'key_present');
  assert.ok(!JSON.stringify(present).includes(key));
  assert.equal((await probe(spec,async()=>new Response('not a key'))).state,'invalid_key');
  assert.equal((await probe(spec,async()=>new Response('challenge',{status:200,headers:{'cf-mitigated':'challenge'}}))).state,'edge_challenge');
});

test('public SEO probe checks canonical and noindex, sitemap origin and robots announcement',async()=>{
  const {probe,checks}=require('../scripts/radio-public-seo-check.cjs');
  const home=checks.find(x=>x.id==='home');
  assert.equal((await probe(home,async()=>new Response('<link rel="canonical" href="https://radiodirect.nl/">'))).state,'ok');
  assert.equal((await probe(home,async()=>new Response('<link rel="canonical" href="https://radio.holox.nl/">'))).state,'bad_canonical');
  assert.equal((await probe(home,async()=>new Response('<link rel="canonical" href="https://radiodirect.nl/">',{headers:{'x-robots-tag':'noindex, follow'}}))).state,'noindex');
  const robots=checks.find(x=>x.id==='robots');
  assert.equal((await probe(robots,async()=>new Response('User-agent: *\nAllow: /\nSitemap: https://radiodirect.nl/sitemap.xml\n'))).state,'ok');
  assert.equal((await probe(robots,async()=>new Response('User-agent: *\nAllow: /\n'))).state,'missing_sitemap');
  const sitemap=checks.find(x=>x.id==='sitemap');
  const xml='<urlset><url><loc>https://radiodirect.nl/</loc><lastmod>2026-12-27</lastmod></url></urlset>';
  assert.deepEqual(await probe(sitemap,async()=>new Response(xml)),{id:'sitemap',state:'ok',statuses:[200],urls:1,lastmods:1});
  assert.equal((await probe(sitemap,async()=>new Response(xml.replace('radiodirect.nl','radio.holox.nl')))).state,'bad_sitemap');
  assert.equal((await probe(sitemap,async()=>new Response(xml.replace('</urlset>','<url><loc>https://radiodirect.nl/</loc></url></urlset>')))).state,'bad_sitemap');
  assert.equal((await probe(sitemap,async()=>{throw new Error('private upstream url');})).state,'network_error');
});
