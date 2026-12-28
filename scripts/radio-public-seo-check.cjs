'use strict';
// A bounded, unauthenticated observation of the public edge only. Do not
// follow arbitrary redirect targets, print response bodies/keys or claim
// real crawler IP access. This diagnostic is not the deployment quality gate.
const fs=require('node:fs/promises');
const ROOT='https://radiodirect.nl';
const HOSTS=new Set(['radiodirect.nl','www.radiodirect.nl','radio.holox.nl']);
const query='?utm_source=redirect-check';
const checks=[
  {id:'home',url:ROOT+'/',expected:ROOT+'/',kind:'page'},
  {id:'main-station',url:ROOT+'/radio/538',expected:ROOT+'/radio/538',kind:'page'},
  {id:'robots',url:ROOT+'/robots.txt',expected:ROOT+'/robots.txt',kind:'robots'},
  {id:'sitemap',url:ROOT+'/sitemap.xml',expected:ROOT+'/sitemap.xml',kind:'sitemap'},
  {id:'indexnow-key',url:ROOT+'/indexnow-key.txt',expected:ROOT+'/indexnow-key.txt',kind:'key'},
  {id:'old-https-home',url:'https://radio.holox.nl/',expected:ROOT+'/',kind:'page'},
  {id:'old-http-home',url:'http://radio.holox.nl/',expected:ROOT+'/',kind:'page'},
  {id:'old-station-query',url:'https://radio.holox.nl/radio/538'+query,expected:ROOT+'/radio/538'+query,kind:'page'},
  {id:'www-https-station',url:'https://www.radiodirect.nl/radio/qmusic',expected:ROOT+'/radio/qmusic',kind:'page'},
  {id:'www-http-station',url:'http://www.radiodirect.nl/radio/538',expected:ROOT+'/radio/538',kind:'page'}
];
async function limitedText(response,limit){
  if(!response.body)return '';
  const reader=response.body.getReader(),decoder=new TextDecoder();
  let bytes=0,text='';
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)return text+decoder.decode();
      bytes+=value.byteLength;
      if(bytes>limit)throw new RangeError('Body limit');
      text+=decoder.decode(value,{stream:true});
    }
  }finally{await reader.cancel().catch(()=>{});}
}
async function probe(spec,fetcher=fetch){
  const statuses=[];
  const result=(state,extra={})=>({id:spec.id,state,statuses,...extra});
  // Only the predefined requests are allowed, even if a future caller supplies
  // a different object. Redirects must retain the exact path and query.
  const allowed=checks.find(check=>check.id===spec.id);
  if(!allowed||allowed.url!==spec.url||allowed.expected!==spec.expected||allowed.kind!==spec.kind)
    return result('invalid_check');
  let url=spec.url,permanent=true;
  const destination=new URL(spec.expected);
  try{
    for(let i=0;i<5;i++){
      const response=await fetcher(url,{redirect:'manual',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)});
      statuses.push(response.status);
      if(response.headers.get('cf-mitigated')==='challenge'){
        await response.body?.cancel().catch(()=>{});
        return result('edge_challenge');
      }
      if([301,302,303,307,308].includes(response.status)){
        const location=response.headers.get('location');
        await response.body?.cancel().catch(()=>{});
        if(!location)return result('unexpected_redirect');
        let next;
        try{next=new URL(location,url);}catch{return result('unexpected_redirect');}
        if(!HOSTS.has(next.hostname)||next.port||next.username||next.password||next.hash||
          !['http:','https:'].includes(next.protocol)||
          (new URL(url).protocol==='https:'&&next.protocol!=='https:')||
          next.pathname!==destination.pathname||next.search!==destination.search)
          return result('unexpected_redirect');
        if(![301,308].includes(response.status))permanent=false;
        url=next.href;
        continue;
      }
      if(url!==spec.expected){
        await response.body?.cancel().catch(()=>{});
        return result('wrong_destination');
      }
      if(spec.kind==='key'&&response.status===404){
        await response.body?.cancel().catch(()=>{});
        return result('key_unavailable');
      }
      if(response.status!==200){
        await response.body?.cancel().catch(()=>{});
        return result('http_status');
      }
      if(!permanent){
        await response.body?.cancel().catch(()=>{});
        return result('nonpermanent_redirect');
      }
      if(spec.kind!=='key'&&/\bnoindex\b/i.test(response.headers.get('x-robots-tag')||'')){
        await response.body?.cancel().catch(()=>{});
        return result('noindex');
      }
      const body=await limitedText(response,spec.kind==='key'?1024:2*1024*1024);
      if(spec.kind==='key')return result(/^[a-zA-Z0-9-]{8,128}$/.test(body.trim())?'key_present':'invalid_key');
      if(spec.kind==='robots')return result(body.split(/\r?\n/).some(line=>line.trim()==='Sitemap: '+ROOT+'/sitemap.xml')?'ok':'missing_sitemap');
      if(spec.kind==='sitemap'){
        const urls=[...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]);
        const lastmods=[...body.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].length;
        if(!/<urlset(?:\s|>)/.test(body)||!urls.length||new Set(urls).size!==urls.length||
           urls.some(url=>!url.startsWith(ROOT+'/')))return result('bad_sitemap');
        return result('ok',{urls:urls.length,lastmods});
      }
      // The public renderer emits one canonical link with the configured HTTPS
      // origin. Ignore campaign query in the canonical, but not in redirects.
      const canonical=[...body.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/gi)].map(m=>m[1]);
      return result(canonical.length===1&&canonical[0]===destination.origin+destination.pathname?'ok':'bad_canonical');
    }
    return result('redirect_limit');
  }catch(error){return result(error instanceof RangeError?'body_limit':error?.name==='TimeoutError'?'timeout':'network_error');}
}
async function main(){
  const rows=[];
  for(const spec of checks){
    const row=await probe(spec);
    rows.push(row);
    console.log('PUBLIC_SEO '+JSON.stringify(row));
  }
  await fs.writeFile('radio-public-seo.json',JSON.stringify({checkedAt:new Date().toISOString(),rows},null,2));
  if(process.env.GITHUB_STEP_SUMMARY)await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,
    '## Public edge observation\n\n| Check | HTTP chain | State |\n|---|---|---|\n'+rows.map(row=>'| '+row.id+' | '+row.statuses.join(' → ')+' | '+row.state+' |').join('\n')+
    '\n\nNo credentials or real verified-crawler IPs. Key presence does not prove IndexNow acceptance. Missing key remains an activation item.\n');
  if(rows.some(row=>!['ok','key_present','key_unavailable'].includes(row.state)))process.exitCode=1;
}
if(require.main===module)main().catch(()=>{console.error('Public SEO observation incomplete');process.exitCode=2;});
module.exports={checks,probe};
