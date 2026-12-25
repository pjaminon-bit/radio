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

test('quality workflow bootstraps on main diagnostics changes and keeps scheduled and manual runs',()=>{
  const workflow=require('node:fs').readFileSync(require('node:path').join(__dirname,'../.github/workflows/radio-quality.yml'),'utf8');
  assert.match(workflow,/\n  push:\n    branches: \[main\]\n    paths:\n      - '\.github\/workflows\/radio-quality\.yml'\n      - 'scripts\/radio-quality\.cjs'\n/);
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

test('blocked navigation logs only bounded proxy evidence, never arbitrary headers',()=>{
  const {responseEvidence,startupDiagnostic}=require('../scripts/radio-quality.cjs');
  const evidence=responseEvidence({'server':'cloudflare','cf-ray':'0123456789abcdef-AMS','cf-mitigated':'challenge','set-cookie':'secret'});
  assert.deepEqual(evidence,{server:'cloudflare',cloudflareRayPresent:true,cloudflareChallenge:true});
  assert.deepEqual(responseEvidence({server:'private-origin-secret','cf-ray':'secret'}),{server:'other',cloudflareRayPresent:false,cloudflareChallenge:false});
  assert.deepEqual(responseEvidence({}),{server:'unknown',cloudflareRayPresent:false,cloudflareChallenge:false});
  assert.deepEqual(startupDiagnostic('navigation',null,{code:'http_status',status:403,evidence}),{stage:'navigation',code:'http_status',status:403,evidence});
});
