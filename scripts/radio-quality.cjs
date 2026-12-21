'use strict';
const fs=require('node:fs/promises');
const ROOT='https://radiodirect.nl/';
const FIELDS=['stream','track','program','logo'];
const FAILURE=new Set(['error','timeout']);
function needsRetry(row){return FIELDS.some(f=>FAILURE.has(row[f])||row[f]==='no_data');}
function mergeObservations(first,second=first){
  const alerts=[],attention=[],recovered=[];
  for(const f of FIELDS){
    if(FAILURE.has(first[f])&&FAILURE.has(second[f]))alerts.push(f);
    else if((FAILURE.has(first[f])||first[f]==='no_data')&&second[f]==='observed')recovered.push(f);
    else if(second[f]==='no_data'||FAILURE.has(second[f]))attention.push(f);
  }
  return {first,latest:second,alerts,attention,recovered};
}
function summarize(rows){return {stations:rows.length,alerts:rows.filter(r=>r.alerts.length).length,attention:rows.filter(r=>r.attention.length).length,recovered:rows.filter(r=>r.recovered.length).length};}
function safeCell(value){return String(value).replace(/\|/g,'/').replace(/[<>\r\n]+/g,' ').replace(/\s+/g,' ').trim().slice(0,160);}
// Use the public player's actual provider parsers; never select a station,
// record audio, or modify the catalog. Browser context has no credentials.
async function observeStation(id){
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
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),18000);
    try{
      for(const provider of providers){
        if(controller.signal.aborted){providerFailed=true;break;}
        try{
          const value=await resolveMetadataProvider(provider,station,controller.signal);
          if(value!==null&&value!==undefined)responded=true;else providerFailed=true;
          if(provider.type==='be'){
            if(value!==null&&value!==undefined)embeddedResponded=true;else embeddedFailed=true;
            if(value?.program)program='observed';
          }
          if(value?.title&&!value.noTrack)track='observed';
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
      return {track,program};
    }finally{clearTimeout(timer);}
  }
  const [stream,logo,meta]=await Promise.all([boundedMedia('stream',station.stream),boundedMedia('logo',station.logo),metadata()]);
  return {stream,logo,...meta};
}
async function main(){
  const {chromium}=require('@playwright/test');
  const browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  try{
    async function openPage(){
      const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
      await context.addInitScript(()=>{try{localStorage.setItem('radio-analytics-opt-out','1');}catch{}});
      const page=await context.newPage();
      const response=await page.goto(ROOT,{waitUntil:'domcontentloaded',timeout:30000});
      if(!response?.ok()||new URL(page.url()).origin!==new URL(ROOT).origin)throw new Error('Public player unavailable');
      await page.waitForFunction(()=>typeof stations!=='undefined'&&Array.isArray(stations)&&typeof resolveMetadataProvider==='function'&&typeof resolveProgram==='function',{}, {timeout:20000});
      return page;
    }
    const pages=[];
    for(let i=0;i<3;i++)pages.push(await openPage());
    const catalog=await pages[0].evaluate(()=>{
      const available=stations.filter(s=>!s.hidden&&(!s.christmas||radioCatalog?.settings?.christmasEnabled!==false));
      const streams=new Map();
      for(const s of available){const ids=streams.get(s.stream)||[];ids.push(s.id);streams.set(s.stream,ids);}
      return {rows:available.map(s=>({id:s.id,name:s.name,country:s.country})),duplicates:[...streams.values()].filter(ids=>ids.length>1)};
    });
    if(!catalog.rows.length||catalog.rows.length>1000||catalog.rows.some(s=>!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(s.id)))throw new Error('Invalid public catalog');
    const ids=catalog.rows.map(s=>s.id);
    if(new Set(ids).size!==ids.length)throw new Error('Duplicate station IDs');
    async function pass(targets){
      let next=0;const result=new Map();
      await Promise.all(pages.map(async page=>{
        while(next<targets.length){const id=targets[next++];result.set(id,await page.evaluate(observeStation,id));}
      }));
      return result;
    }
    const first=await pass(ids);
    const retry=ids.filter(id=>needsRetry(first.get(id)));
    if(retry.length)await new Promise(resolve=>setTimeout(resolve,30000));
    const second=await pass(retry);
    const rows=catalog.rows.map(s=>({...s,...mergeObservations(first.get(s.id),second.get(s.id)||first.get(s.id))}));
    const stats=summarize(rows);
    await fs.writeFile('radio-quality.json',JSON.stringify({checkedAt:new Date().toISOString(),origin:ROOT,stats,duplicateStreams:catalog.duplicates,rows},null,2));
    const labels={observed:'Waargenomen',not_configured:'Niet ingesteld',no_data:'Geen gegevens',error:'Fout',timeout:'Time-out'};
    let summary='## RadioDirect · zenderkwaliteit\n\nGecontroleerd: '+stats.stations+' · herhaalde technische afwijking: '+stats.alerts+' · aandacht: '+stats.attention+' · hersteld: '+stats.recovered+'\n\nChromium op een GitHub-runner. Audiovoortgang is geen garantie voor ieder apparaat of land. Geen gegevens is niet automatisch een storing. Actuele openbare catalogus, niet het concept.\n\n| Zender | Stream | Track | Programma | Logo | Hercontrole |\n|---|---|---|---|---|---|\n';
    for(const row of rows)summary+='| '+safeCell(row.name)+' ('+row.id+') | '+FIELDS.map(f=>labels[row.latest[f]]||'Onbekend').join(' | ')+' | '+safeCell([...row.alerts.map(f=>'Herhaald: '+f),...row.attention.map(f=>'Aandacht: '+f),...row.recovered.map(f=>'Hersteld: '+f)].join(', ')||'—')+' |\n';
    summary+='\nGedeelde streamadressen (onderzoek, geen automatische wijziging): '+(catalog.duplicates.map(group=>group.join(', ')).join('; ')||'geen')+'\n';
    if(process.env.GITHUB_STEP_SUMMARY)await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,summary);
    console.log(JSON.stringify(stats));
    if(stats.alerts)process.exitCode=1; // Only the independent diagnostics workflow.
  }finally{await browser.close();}
}
if(require.main===module)main().catch(error=>{console.error('Live audit could not complete:',error.name);process.exitCode=2;});
module.exports={summarize,needsRetry,mergeObservations,safeCell};
