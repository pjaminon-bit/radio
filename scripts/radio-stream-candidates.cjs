'use strict';
// A separate read-only diagnostic, not the normal quality or release gate.
// Use the actual public catalog, plus fixed, source-reviewed candidate URLs.
// No credentials, recording, automatic catalog edits or regional bypass.
const {chromium}=require('@playwright/test');
const fs=require('node:fs/promises');
const ROOT='https://radiodirect.nl/';
const candidates={
  radiodecibel:[],
  qmusic:[],
  q10s:[{key:'same-channel-mp3',url:'https://audio-streaming.qmusic.nl/Qmusic_nl_10s.mp3'}],
  joenonstop:[{key:'official-mp3',url:'https://stream.joe.nl/nonstop/mp3'},{key:'official-aac',url:'https://stream.joe.nl/nonstop/aac'}],
  joechristmas:[],
  beonexmas:[],
  eftelingkids:[{key:'hostin-candidate',url:'https://media-edge3.hostin.live/efteling.mp3'}],
  qmusiclimburg:[{key:'previous-triple-it',url:'https://icecast-qmusicnl-cdp.triple-it.nl/Qmusic_qlmb.mp3'}],
  qfouteradio:[{key:'official-aac',url:'https://streams.radio.dpgmedia.cloud/redirect/foute_radio_be/aac'}],
  qallstars:[{key:'official-aac',url:'https://streams.radio.dpgmedia.cloud/redirect/qbe_allstars/aac'}],
  qmusicnl:[{key:'official-aac',url:'https://stream.qmusic.nl/nederlandstalig/aac'}],
  oneworldradio:[{key:'international-candidate',url:'https://playerservices.streamtheworld.com/api/livestream-redirect/OWR_INTERNATIONAL.mp3'}],
  yoursaferadio:[{key:'station-domain-candidate',url:'https://radiostream.yoursafe.nl/stream'}],
  mentpopradio:[],
  radiomaria:[{key:'direct-mp3',url:'https://stream.radiomaria.nl/mp3'}],
  qchristmas:[{key:'official-thema-aac',url:'https://stream.qmusic.nl/thema/aac'}],
  arrow:[{key:'same-station-alternate',url:'https://stream.player.arrow.nl/arrow'}],
  veronicarock:[{key:'same-mount-aac',url:'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR11AAC.aac'},{key:'same-mount-auto',url:'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR11'},{key:'directory-sc-mount',url:'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR11_SC'}]
};
// Playback advances after the browser actually decodes audio. Do not retain
// audio, arbitrary errors, track text, redirects, provider bodies or headers.
function tryStream(url){
  return new Promise(resolve=>{
    const audio=new Audio();
    let done=false;
    const finish=(status,code=null)=>{
      if(done)return;
      done=true;
      clearTimeout(timer);
      audio.onerror=null;audio.ontimeupdate=null;
      audio.pause();audio.removeAttribute('src');audio.load();
      resolve({status,code});
    };
    const timer=setTimeout(()=>finish('timeout'),18000);
    audio.muted=true;
    audio.preload='auto';
    audio.onerror=()=>finish('media_error',[1,2,3,4].includes(audio.error?.code)?audio.error.code:null);
    audio.ontimeupdate=()=>{if(audio.currentTime>=0.5)finish('observed');};
    audio.src=url;
    audio.play().catch(error=>finish(error?.name==='NotAllowedError'?'autoplay_denied':'play_error'));
  });
}

/* Read-only official-source evidence. Only inspect the exact named channel;
 * an observed URL is a candidate, not an automatically trusted catalog update.
 * No recording, access challenge handling, tokenized links or raw responses.
 */
function publicSourceCandidate(value,id) {
  try {
    const url=new URL(value);
    if(url.protocol!=='https:'||url.username||url.password||url.port||url.search||url.hash||url.pathname.length>220) return null;
    const host=url.hostname;
    const triton=host==='playerservices.streamtheworld.com'||/^[0-9]+\.live\.streamtheworld\.com$/.test(host);
    const own=id==='veronicarock'&&host==='stream.radioveronica.nl';
    if(!(triton||own)||!/^\/[A-Za-z0-9_./=-]+$/.test(url.pathname))return null;
    return url.href;
  }catch{return null;}
}
async function discoverOfficialSources(browser){
  const results=[];
  for(const [id,url,label] of [
    ['veronicarock','https://beta.radioveronica.nl/over/radio-veronica-themakanalen',/^(Radio Veroni(?:ca|a) )?Rock Radio$/i]
  ]){
    const context=await browser.newContext({serviceWorkers:'block'});
    try{
      const page=await context.newPage();
      const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});
      if(!response?.ok()||new URL(page.url()).origin!==new URL(url).origin){results.push({id,state:'unavailable',urls:[]});continue;}
      const target=page.getByText(label,{exact:true}).first();
      await target.waitFor({state:'visible',timeout:8000});
      const before=await page.locator('audio,video').evaluateAll(elements=>elements.map(e=>e.currentSrc||e.src).filter(Boolean));
      const seen=new Set();
      const capture=request=>{
        if(request.resourceType()!=='media')return;
        const candidate=publicSourceCandidate(request.url(),id);
        if(candidate&&!before.includes(candidate)&&seen.size<5)seen.add(candidate);
      };
      page.on('request',capture);
      try{
        await target.click({timeout:5000});
        await page.waitForTimeout(2500);
        const after=await page.locator('audio,video').evaluateAll(elements=>elements.map(e=>e.currentSrc||e.src).filter(Boolean));
        for(const value of after){const candidate=publicSourceCandidate(value,id);if(candidate&&!before.includes(candidate)&&seen.size<5)seen.add(candidate);}
      }finally{page.off('request',capture);}
      results.push({id,state:seen.size?'candidate':'not_observed',urls:[...seen]});
    }catch{results.push({id,state:'not_observed',urls:[]});}
    finally{await context.close();}
  }
  return results;
}

async function main(){
  const browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  try{
    const context=await browser.newContext({serviceWorkers:'block'});
    await context.addInitScript(()=>{try{localStorage.setItem('radio-analytics-opt-out','1');}catch{}});
    const pages=[];
    for(let i=0;i<3;i++){
      const page=await context.newPage();
      const response=await page.goto(ROOT,{waitUntil:'domcontentloaded',timeout:30000});
      if(!response?.ok() || new URL(page.url()).origin!==new URL(ROOT).origin ||
        response.headers()['cf-mitigated']==='challenge')throw new Error('Public player inaccessible');
      await page.waitForFunction(()=>typeof stations!=='undefined'&&Array.isArray(stations),{},{timeout:20000});
      pages.push(page);
    }
    const officialSources=await discoverOfficialSources(browser);
    for(const source of officialSources)console.log('OFFICIAL_SOURCE '+JSON.stringify(source));
    const ids=Object.keys(candidates);
    const baseline=await pages[0].evaluate(ids=>Object.fromEntries(stations.filter(s=>ids.includes(s.id)).map(s=>[s.id,s.stream])),ids);
    const tasks=ids.flatMap(id=>[
      {id,key:'published',url:baseline[id]},
      ...candidates[id].map(c=>({id,...c})),
      ...(officialSources.find(s=>s.id===id)?.urls||[]).map((url,i)=>({id,key:'official-observed-'+(i+1),url}))
    ]);
    const results=[];
    let next=0;
    await Promise.all(pages.map(async page=>{
      while(next<tasks.length){
        const {id,key,url}=tasks[next++];
        if(!url){results.push({id,key,attempts:[{status:'not_published',code:null}]});continue;}
        if(!url.startsWith('https://')){results.push({id,key,attempts:[{status:'not_https',code:null}]});continue;}
        const attempts=[];
        for(let i=0;i<2;i++){
          // Distinguish provider HTTP refusal from a browser timeout/decoder
          // problem, without recording request URLs, headers or raw errors.
          const httpStatuses=new Set(),networkErrors=new Set();
          const response=r=>{
            if(r.request().resourceType()==='media'&&httpStatuses.size<12)httpStatuses.add(r.status());
          };
          const failed=r=>{
            if(r.resourceType()!=='media')return;
            const code=r.failure()?.errorText;
            if(code==='net::ERR_ABORTED')return; // our intentional cleanup
            const allowed=['net::ERR_TIMED_OUT','net::ERR_CONNECTION_RESET','net::ERR_CONNECTION_REFUSED','net::ERR_NAME_NOT_RESOLVED','net::ERR_CERT_AUTHORITY_INVALID','net::ERR_BLOCKED_BY_RESPONSE','net::ERR_FAILED','net::ERR_EMPTY_RESPONSE'];
            networkErrors.add(allowed.includes(code)?code:'other');
          };
          page.on('response',response);page.on('requestfailed',failed);
          let observation;
          try{observation=await page.evaluate(tryStream,url);}
          catch{observation={status:'unverified',code:null};}
          finally{page.off('response',response);page.off('requestfailed',failed);}
          attempts.push({...observation,httpStatuses:[...httpStatuses].sort((a,b)=>a-b),networkErrors:[...networkErrors].sort()});
        }
        const result={id,key,attempts};
        results.push(result);
        console.log('STREAM_CANDIDATE '+JSON.stringify(result));
      }
    }));
    results.sort((a,b)=>a.id.localeCompare(b.id)||a.key.localeCompare(b.key));
    await fs.writeFile('radio-stream-candidates.json',JSON.stringify({checkedAt:new Date().toISOString(),results,officialSources},null,2));
    const format=a=>a.status+(a.code?' ('+a.code+')':'');
    const summary='## Kandidaten – daadwerkelijke audiovoortgang\n\n| Zender | Bron | Poging 1 | Poging 2 |\n|---|---|---|---|\n'+
      results.map(r=>'| '+r.id+' | '+r.key+' | '+format(r.attempts[0])+' | '+(r.attempts[1]?format(r.attempts[1]):'—')+' |').join('\n')+
      '\n\nEen afspeelbare kandidaat is nog geen identiteits- of NL/BE-beschikbaarheidsbewijs. Geen automatische vervangingen. Deze diagnose verandert de normale kwaliteitsstatus niet.\n';
    if(process.env.GITHUB_STEP_SUMMARY)await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,summary);
  }finally{await browser.close();}
}
main().catch(error=>{console.error('Candidate diagnostic incomplete:',error.name);process.exitCode=2;});
