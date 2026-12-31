'use strict';
const fs=require('node:fs/promises');
const ROOT='https://radiodirect.nl/';
// The PHP lookup has a 14s provider budget, before response/registration overhead.
// This diagnostic deadline must not cut off a valid late backend response.
const ARTWORK_LOOKUP_TIMEOUT_MS=20000;
const FIELDS=['stream','track','program','logo','artwork'];
const FAILURE=new Set(['error','timeout']);
function needsRetry(row){return FIELDS.some(f=>FAILURE.has(row[f])||row[f]==='unverified'||(f!=='artwork'&&row[f]==='no_data'));}
function mergeObservations(first,second=null){
  const latest=second||first;
  const alerts=[],attention=[],recovered=[],unverified=[];
  for(const f of FIELDS){
    if(latest[f]==='unverified')unverified.push(f);
    else if(second&&FAILURE.has(first[f])&&FAILURE.has(latest[f]))alerts.push(f);
    else if(second&&(FAILURE.has(first[f])||first[f]==='no_data'||first[f]==='unverified')&&latest[f]==='observed')recovered.push(f);
    else if(latest[f]==='no_data'||FAILURE.has(latest[f]))attention.push(f);
  }
  return {first,latest,retried:second!==null,alerts,attention,recovered,unverified};
}
function summarize(rows){return {stations:rows.length,alerts:rows.filter(r=>r.alerts.length).length,attention:rows.filter(r=>r.attention.length).length,recovered:rows.filter(r=>r.recovered.length).length,incomplete:rows.filter(r=>r.unverified?.length).length,artworkSampled:rows.filter(r=>r.latest.artwork&&r.latest.artwork!=='not_sampled').length};}
function artworkSample(ids,now=Date.now()){
  const count=Math.min(ids.length,12);
  if(!count)return new Set();
  const offset=(Math.floor(now/21600000)*12)%ids.length;
  return new Set(Array.from({length:count},(_,i)=>ids[(offset+i)%ids.length]));
}
function safeCell(value){return String(value).replace(/\|/g,'/').replace(/[<>\r\n]+/g,' ').replace(/\s+/g,' ').trim().slice(0,160);}

function publicPageProblem(status,sameOrigin,edgeChallenge=false){
  if(!sameOrigin)return {code:'unexpected_origin',status,retry:false};
  if(status===null)return {code:'missing_response',status:null,retry:false};
  if(status<200||status>=300)return {code:'http_status',status,retry:[502,503,504].includes(status)};
  if(edgeChallenge)return {code:'edge_challenge',status,retry:false};
  return null;
}
// Allowlisted response metadata only; never retain headers, bodies or cookies.
function edgeDiagnostic(headers={}){
  const ray=headers['cf-ray'];
  const server=String(headers.server||'').toLowerCase();
  const serverCategory=/cloudflare/.test(server)?'cloudflare':/traefik/.test(server)?'traefik':/apache/.test(server)?'apache':/nginx/.test(server)?'nginx':server?'other':'unknown';
  return {...(server?{server:serverCategory}:{}),...(typeof ray==='string'&&/^[a-f0-9]{16,32}(?:-[A-Z]{3})?$/i.test(ray)?{cfRay:ray}:{}),
    ...(headers['cf-mitigated']==='challenge'?{edgeChallenge:true}:{})};
}
function monitorCookie(token){
  if(token===undefined||token==='')return null;
  if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))throw new Error('Invalid monitoring credential');
  // URL creates a host-only cookie. Never attach credentials to global headers.
  return {name:'__Host-rd-monitor',value:token,url:ROOT,httpOnly:true,secure:true,sameSite:'Strict'};
}
function startupDiagnostic(stage,error,problem=null,edge={}){
  return problem?{stage,code:problem.code,status:problem.status,...edge}:
    {stage,code:error?.name==='TimeoutError'?'timeout':'error'};
}
function auditPageReady(){
  return typeof stations!=='undefined'&&Array.isArray(stations)&&typeof resolveMetadataProvider==='function'&&typeof resolveProgram==='function'&&typeof safeArtworkResult==='function';
}
function readPublicCatalog(){
  const available=stations.filter(s=>!s.hidden&&(!s.christmas||radioCatalog?.settings?.christmasEnabled!==false));
  const streams=new Map();
  for(const s of available){const ids=streams.get(s.stream)||[];ids.push(s.id);streams.set(s.stream,ids);}
  return {rows:available.map(s=>({id:s.id,name:s.name,country:s.country})),duplicates:[...streams.values()].filter(ids=>ids.length>1)};
}

// Use the public player's actual provider parsers; never select a station,
// record audio, or modify the catalog. No CMS/provider credentials are used.
async function observeStation({id,checkArtwork,artworkLookupTimeoutMs}){
  const station=stations.find(s=>s.id===id);
  if(!station)throw new Error('Station disappeared');
  function boundedMedia(kind,url){
    if(!url)return Promise.resolve('not_configured');
    return new Promise(resolve=>{
      const element=kind==='stream'?new Audio():new Image();
      let done=false;
      const finish=value=>{
        if(done)return;
        done=true;clearTimeout(timer);element.onerror=null;
        if(kind==='stream'){
          element.ontimeupdate=null;element.pause();element.removeAttribute('src');element.load();
        }else{element.onload=null;element.removeAttribute('src');}
        resolve(value);
      };
      const timer=setTimeout(()=>finish('timeout'),12000);
      element.onerror=()=>finish('error');
      if(kind==='stream'){
        element.muted=true;element.preload='auto';
        element.ontimeupdate=()=>{if(element.currentTime>=0.25)finish('observed');};
        element.src=url;element.play().catch(()=>finish('error'));
      }else{
        element.onload=()=>finish(element.naturalWidth>0?'observed':'error');
        element.src=url;
      }
    });
  }
  async function metadata(){
    const providers=station.metadata||[];
    const embedded=providers.some(p=>p.type==='be');
    let track=providers.length?'no_data':'not_configured';
    let program=station.program||embedded?'no_data':'not_configured';
    let responded=false,providerFailed=false,embeddedResponded=false,embeddedFailed=false;
    let trackArtist='',trackTitle='';
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),18000);
    try{
      for(const provider of providers){
        if(controller.signal.aborted){providerFailed=true;break;}
        try{
          const value=await resolveMetadataProvider(provider,station,controller.signal);
          responded=true; // A resolved parser with no track is not proof of a transport error.
          if(provider.type==='be'){
            embeddedResponded=true;
            if(value?.program)program='observed';
          }
          if(value?.title&&!value.noTrack){track='observed';trackArtist=value.artist||'';trackTitle=value.title;}
          // Match the player's first usable or explicit no-track response.
          if(value?.title||value?.noTrack)break;
        }catch{
          providerFailed=true;if(provider.type==='be')embeddedFailed=true;
        }
      }
      if(providers.length&&track!=='observed'&&!responded&&providerFailed)track=controller.signal.aborted?'timeout':'error';
      if(station.program){
        try{
          const value=await resolveProgram(station.program,station,controller.signal);
          if(value)program='observed';else if(program!=='observed')program='no_data';
        }catch{if(program!=='observed')program=controller.signal.aborted?'timeout':'error';}
      }else if(embedded&&program!=='observed'&&!embeddedResponded&&embeddedFailed){
        program=controller.signal.aborted?'timeout':'error';
      }
      return {track,program,trackArtist,trackTitle};
    }finally{clearTimeout(timer);}
  }
  async function observeStream(){
    const primary=await boundedMedia('stream',station.stream);
    const urls=typeof radioStationStreamUrls==='function'?radioStationStreamUrls(station):[station.stream];
    const fallback=primary!=='observed'&&urls.length>1
      ? await boundedMedia('stream',urls[1]) : 'not_sampled';
    return {primary,fallback};
  }
  const [streamResult,logo,meta]=await Promise.all([observeStream(),boundedMedia('logo',station.logo),metadata()]);
  const stream=streamResult.primary;
  let artwork='not_sampled',artworkDiagnostic;
  if(checkArtwork){
    // Use the player's existing same-origin resolver and safe image contract.
    // Only fixed stage/reason enums and HTTP status are retained; no track
    // strings, image URLs, response bodies, credentials or raw errors.
    artwork='no_data';
    if(meta.track==='observed'&&meta.trackArtist&&meta.trackTitle){
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),artworkLookupTimeoutMs);
      let stage='lookup';
      try{
        const response=await fetch('/radio-artwork.php?'+new URLSearchParams({artist:meta.trackArtist,title:meta.trackTitle}),
          {signal:controller.signal,headers:{Accept:'application/json'},cache:'no-store'});
        if(response.headers.get('cf-mitigated')==='challenge'){
          artwork='error';artworkDiagnostic={stage,reason:'edge_challenge',httpStatus:response.status};
        }else if(!response.ok){
          artwork='error';artworkDiagnostic={stage,reason:'http',httpStatus:response.status};
        }else{
          stage='decode';
          const data=await response.json();
          if(data?.status==='temporary_error'){
            artwork='error';artworkDiagnostic={stage:'lookup',reason:'temporary_error'};
          }else{
            const result=safeArtworkResult(data);
            if(result){
              stage='image';
              artwork=await boundedMedia('image',result.image);
              if(artwork!=='observed'&&result.imageFallback){
                stage='fallback_image';
                artwork=await boundedMedia('image',result.imageFallback);
              }
              artworkDiagnostic={stage,reason:artwork};
            }else if(data?.status==='ok'||data?.image){
              artwork='error';artworkDiagnostic={stage,reason:'invalid_result'};
            }else artworkDiagnostic={stage:'lookup',reason:data?.status==='not_found'?'not_found':'no_data'};
          }
        }
      }catch{
        artwork=controller.signal.aborted?'timeout':'error';
        artworkDiagnostic={stage,reason:artwork==='timeout'?'timeout':stage==='decode'?'invalid_json':'network_error'};
      }finally{clearTimeout(timer);}
    }
  }
  return {stream,logo,track:meta.track,program:meta.program,artwork,streamFallback:streamResult.fallback,
    ...(artworkDiagnostic?{artworkDiagnostic}:{})};
}
async function main(){
  const {chromium}=require('@playwright/test');
  let browser,stage='monitor-config',problem=null,edge={};
  try{
    const token=process.env.RADIO_QUALITY_EDGE_TOKEN;
    delete process.env.RADIO_QUALITY_EDGE_TOKEN;
    const cookie=monitorCookie(token);
    stage='browser-launch';
    browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
    async function openPage(){
      stage='browser-context';
      const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
      if(cookie)await context.addCookies([cookie]);
      await context.addInitScript(()=>{try{localStorage.setItem('radio-analytics-opt-out','1');}catch{}});
      const page=await context.newPage();
      stage='navigation';
      for(let attempt=0;attempt<2;attempt++){
        const response=await page.goto(ROOT,{waitUntil:'domcontentloaded',timeout:30000});
        edge=edgeDiagnostic(response?.headers()||{});
        problem=publicPageProblem(response?.status()??null,new URL(page.url()).origin===new URL(ROOT).origin,edge.edgeChallenge===true);
        if(!problem){edge={};break;}
        if(!problem.retry||attempt===1)throw new Error('Public player unavailable');
        // A deployment may briefly return 502/503/504. Retry once, never
        // change host, disguise the browser, or retry access denials.
        console.log('AUDIT_STARTUP_RETRY '+JSON.stringify(startupDiagnostic(stage,null,problem,edge)));
        await new Promise(resolve=>setTimeout(resolve,15000));
        problem=null;edge={};
      }
      stage='player-ready';
      await page.waitForFunction(auditPageReady,{}, {timeout:20000});
      return page;
    }
    const pages=[];
    for(let i=0;i<3;i++)pages.push(await openPage());
    stage='catalog-read';
    const catalog=await pages[0].evaluate(readPublicCatalog);
    stage='catalog-validation';
    if(!catalog.rows.length||catalog.rows.length>1000||catalog.rows.some(s=>!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(s.id)))throw new Error('Invalid public catalog');
    const ids=catalog.rows.map(s=>s.id);
    if(new Set(ids).size!==ids.length)throw new Error('Duplicate station IDs');
    console.log('AUDIT_STARTUP '+JSON.stringify({stage:'ready',stations:ids.length}));
    stage='station-observations';
    const sampled=artworkSample(ids);
    async function pass(targets){
      let next=0;const result=new Map();
      await Promise.all(pages.map(async page=>{
        while(next<targets.length){
          const id=targets[next++], checkArtwork=sampled.has(id);
          try{result.set(id,await page.evaluate(observeStation,{id,checkArtwork,artworkLookupTimeoutMs:ARTWORK_LOOKUP_TIMEOUT_MS}));}
          catch{
            // A runner/context/script failure is not a provider failure.
            const row=Object.fromEntries(FIELDS.map(f=>[f,'unverified']));
            if(!checkArtwork)row.artwork='not_sampled';
            result.set(id,row);
          }
        }
      }));
      return result;
    }
    const first=await pass(ids);
    const retry=ids.filter(id=>needsRetry(first.get(id)));
    if(retry.length)await new Promise(resolve=>setTimeout(resolve,30000));
    const second=await pass(retry);
    const rows=catalog.rows.map(s=>({...s,...mergeObservations(first.get(s.id),second.get(s.id)||null)}));
    const stats=summarize(rows);
    const fallbackRows=rows.filter(row=>row.latest.streamFallback==='observed');
    stats.fallbackObserved=fallbackRows.length;
    await fs.writeFile('radio-quality.json',JSON.stringify({checkedAt:new Date().toISOString(),origin:ROOT,stats,duplicateStreams:catalog.duplicates,rows},null,2));
    const labels={observed:'Waargenomen',not_configured:'Niet ingesteld',no_data:'Geen gegevens',error:'Fout',timeout:'Time-out',unverified:'Niet geverifieerd',not_sampled:'Niet bemonsterd'};
    let summary='## RadioDirect · zenderkwaliteit\n\nGecontroleerd: '+stats.stations+' · herhaalde technische afwijking: '+stats.alerts+' · aandacht: '+stats.attention+' · hersteld: '+stats.recovered+' · niet volledig geverifieerd: '+stats.incomplete+' · artworksteekproef: '+stats.artworkSampled+'\n\nChromium op een GitHub-runner. Audiovoortgang is geen garantie voor ieder apparaat of land. Geen gegevens is niet automatisch een storing. Actuele openbare catalogus, niet het concept.\n\n| Zender | Stream | Track | Programma | Logo | Artwork | Hercontrole |\n|---|---|---|---|---|---|---|\n';
    for(const row of rows)summary+='| '+safeCell(row.name)+' ('+row.id+') | '+FIELDS.map(f=>labels[row.latest[f]]||'Onbekend').join(' | ')+' | '+safeCell([...row.alerts.map(f=>'Herhaald: '+f),...row.attention.map(f=>'Aandacht: '+f),...row.recovered.map(f=>'Hersteld: '+f),...row.unverified.map(f=>'Niet geverifieerd: '+f)].join(', ')||'—')+' |\n';
    summary+='\nTerugvalstream afgespeeld (primaire fout blijft zichtbaar): '+(fallbackRows.map(row=>safeCell(row.id)).join(', ')||'geen')+'\n';
    summary+='\nGedeelde streamadressen (onderzoek, geen automatische wijziging): '+(catalog.duplicates.map(group=>group.join(', ')).join('; ')||'geen')+'\n';
    if(process.env.GITHUB_STEP_SUMMARY)await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,summary);
    // The run log is a second read-only report channel if the ZIP or step
    // summary cannot be accessed. Rows contain only IDs and status enums.
    for(const row of rows)console.log('STATION '+JSON.stringify({
      id:row.id,first:row.first,latest:row.latest,retried:row.retried,
      alerts:row.alerts,attention:row.attention,recovered:row.recovered,unverified:row.unverified
    }));
    console.log('DUPLICATE_STREAMS '+JSON.stringify(catalog.duplicates));
    console.log(JSON.stringify(stats));
    if(stats.incomplete)process.exitCode=2; // Incomplete runner observation, not a station outage.
    else if(stats.alerts)process.exitCode=1; // Only the independent diagnostics workflow.
  }catch(error){
    const diagnostic=startupDiagnostic(stage,error,problem,edge);
    console.error('AUDIT_FAILURE '+JSON.stringify(diagnostic));
    await fs.writeFile('radio-quality-failure.json',JSON.stringify(diagnostic));
    if(process.env.GITHUB_STEP_SUMMARY)await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,
      '## Meetinfrastructuur: niet voltooid\n\n'+JSON.stringify(diagnostic)+'\n\nGeen bewijs van een zenderstoring.\n');
    process.exitCode=2;
  }finally{if(browser)await browser.close();}
}
if(require.main===module)main().catch(error=>{console.error('Live audit could not complete:',error.name);process.exitCode=2;});
module.exports={ARTWORK_LOOKUP_TIMEOUT_MS,observeStation,summarize,needsRetry,mergeObservations,safeCell,artworkSample,publicPageProblem,startupDiagnostic,edgeDiagnostic,monitorCookie,auditPageReady,readPublicCatalog};
