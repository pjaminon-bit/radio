'use strict';
const {chromium}=require('@playwright/test');
// Fixed public candidates only. No stream recording, proxying, or publishing.
const sources={
 de3kes:'https://radio1.de3kes.nl/listen/de3kesradio/stream1',
 nonnevot:'https://radiononnevot.nl/radio',
 nonnevotAlternate:'https://i1.cdn.jetstre.am:8000/sz=stichtingradiononnevot=radiostream',
 venlostedje:'https://venlostedje.stream.laut.fm/venlostedje',
 peejenland:'https://mediacp.audiostreamen.nl:8230/stream',
 peejenlandAlternate:'https://mediacp.audiostreamen.nl:8356/stream',
 carnavalradio:'https://secure1.reliastream.com/Carnaval-Radio/;',
 moeslandProxy:'https://server-51.stream-server.nl/proxy/deoptocht?mp=/stream'
};
async function main(){
 // The broadcaster's PLS file provides the Moesland stream. Only accept
 // an HTTPS URL on the exact named provider host, no arbitrary redirects.
 try{
  const r=await fetch('https://server-51.stream-server.nl/tunein/deoptocht.pls',{redirect:'error',signal:AbortSignal.timeout(10000)});
  if(r.ok){const t=await r.text();const m=/^File1=(https?:\/\/[^\r\n]+)$/mi.exec(t);
   if(m){let u=new URL(m[1].trim());if(u.hostname==='server-51.stream-server.nl'){u.protocol='https:';sources.moesland=u.href;console.log('MOESLAND_URL '+u.href);}}
  }
 }catch(e){console.log('MOESLAND_PLAYLIST '+e.name);}
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 try{
  const tasks=Object.entries(sources);
  await Promise.all(tasks.map(async ([id,url])=>{
   const page=await b.newPage();
   const attempts=[];
   for(let i=0;i<2;i++){
    const statuses=new Set();let insecure=false;let media=0;let icyName='';
    const listener=r=>{if(r.request().resourceType()==='media'){media++;statuses.add(r.status());if(!r.url().startsWith('https://'))insecure=true;const h=r.headers();if(h['icy-name'])icyName=h['icy-name'].slice(0,100);}};
    page.on('response',listener);
    const result=await page.evaluate(url=>new Promise(resolve=>{
      const a=new Audio();a.muted=true;
      let done=false;const finish=(status)=>{if(done)return;done=true;clearTimeout(t);a.onerror=null;a.ontimeupdate=null;a.pause();a.removeAttribute('src');a.load();resolve(status);};
      const t=setTimeout(()=>finish('timeout'),18000);a.onerror=()=>finish('media_error');a.ontimeupdate=()=>{if(a.currentTime>=.5)finish('observed');};a.src=url;a.play().catch(()=>finish('play_error'));
    }),url);
    page.off('response',listener);attempts.push({status:result,http:[...statuses],httpsOnly:media>0&&!insecure,icyName});
   }
   console.log('CANDIDATE '+JSON.stringify({id,url,attempts}));await page.close();
  }));
 }finally{await b.close();}
}
main().catch(e=>{console.error(e.name);process.exitCode=1;});
