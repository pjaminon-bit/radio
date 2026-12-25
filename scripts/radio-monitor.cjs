'use strict';
// Separate operational signal from the technical measurement exit code.
// No network or credentials are needed to create the signal artifact.
const fs=require('node:fs/promises');
const FIELDS=['stream','track','program','logo','artwork'];
const STATUSES=new Set(['observed','not_configured','no_data','error','timeout','unverified','not_sampled']);
const FAILURES=new Set(['error','timeout']);
const ID=/^[a-z0-9][a-z0-9_-]{0,63}$/;
const KEY=/^[a-z0-9][a-z0-9_-]{0,63}:(?:stream|track|program|logo|artwork)$/;
const INFRA=new Set(['blocked','incomplete','ready']);
const TITLES={infrastructure:'RadioDirect monitoring: meetinfrastructuur',stations:'RadioDirect monitoring: zenderafwijkingen'};
const REPO='pjaminon-bit/radio';
const sorted=values=>[...new Set(values)].sort();
function buildSignal(report,diagnostic=null){
  const result={schema:1,infrastructure:'incomplete',stationCount:0,findings:[],observed:[]};
  if(diagnostic?.stage==='navigation'&&((diagnostic.code==='http_status'&&[401,403,429].includes(diagnostic.status))||diagnostic.code==='edge_challenge')){
    result.infrastructure='blocked';
    result.httpStatus=diagnostic.status;
  }
  if(!Array.isArray(report?.rows)||!report.rows.length||report.rows.length>1000)return result;
  const ids=new Set(),findings=[],observed=[];
  let incomplete=!!diagnostic;
  for(const row of report.rows){
    if(typeof row?.id!=='string'||!ID.test(row.id)||ids.has(row.id)||typeof row.retried!=='boolean'
      ||!FIELDS.every(field=>STATUSES.has(row.first?.[field])&&STATUSES.has(row.latest?.[field])))return result;
    ids.add(row.id);
    for(const field of FIELDS){
      const key=row.id+':'+field;
      if(row.latest[field]==='unverified')incomplete=true;
      if(row.latest[field]==='observed')observed.push(key);
      if(row.retried&&FAILURES.has(row.first[field])&&FAILURES.has(row.latest[field]))findings.push(key);
    }
  }
  return {...result,infrastructure:result.infrastructure==='blocked'?'blocked':incomplete?'incomplete':'ready',
    stationCount:ids.size,findings:sorted(findings),observed:sorted(observed)};
}
function validKeys(kind,keys){
  if(!Array.isArray(keys)||keys.length>5000||!keys.every(key=>typeof key==='string'&&
    (kind==='infrastructure'?['blocked','incomplete'].includes(key):KEY.test(key))))throw Error('Invalid incident state');
  return sorted(keys);
}
function validateSignal(signal){
  if(signal?.schema!==1||!INFRA.has(signal.infrastructure)||!Number.isInteger(signal.stationCount)||signal.stationCount<0||signal.stationCount>1000)throw Error('Invalid monitoring signal');
  const findings=validKeys('stations',signal.findings),observed=validKeys('stations',signal.observed);
  if(signal.infrastructure==='ready'&&signal.stationCount===0)throw Error('Missing complete measurement');
  if(findings.some(key=>observed.includes(key)))throw Error('Conflicting monitoring signal');
  return {...signal,findings,observed};
}
function planIncident(kind,previous,signal){
  if(!Object.hasOwn(TITLES,kind))throw Error('Invalid incident kind');
  signal=validateSignal(signal);
  const before=validKeys(kind,previous);
  let next;
  if(kind==='infrastructure')next=signal.infrastructure==='ready'?[]:[signal.infrastructure];
  // A partial/blocked round cannot clear or create station incidents.
  // Missing, removed and unsampled fields never prove recovery.
  else if(signal.infrastructure!=='ready')next=before;
  else next=sorted([...before.filter(key=>!signal.observed.includes(key)),...signal.findings]);
  const action=JSON.stringify(before)===JSON.stringify(next)?'none':!before.length?'open':!next.length?'close':'update';
  return {action,next};
}
function marker(kind){return '<!-- radiodirect-monitor-v1:'+kind+' -->';}
function incidentBody(kind,keys,runUrl){
  keys=validKeys(kind,keys);
  const description=kind==='infrastructure'
    ? 'De onafhankelijke meetronde is geblokkeerd of onvolledig. Dit bewijst geen website- of zenderstoring.'
    : 'Herhaalde technische afwijkingen vanaf de GitHub-runner. Geen garantie dat de zender voor alle luisteraars uitvalt. Niet-waargenomen herstel blijft open.';
  const body=marker(kind)+'\n'+description+'\n\nOpenstaande signalen: '+keys.length+'\n\nLaatste wijziging: '+runUrl+
    '\n\n'+keys.slice(0,30).map(key=>'- '+key).join('\n')+(keys.length>30?'\n- Meer signalen: zie de meetrapporten.':'')+
    '\n\n<!-- monitor-state\n'+JSON.stringify(keys)+'\n-->';
  if(body.length>60000)throw Error('Incident state too large');
  return body;
}
function readIncident(kind,issue){
  if(issue?.user?.login!=='github-actions[bot]'||issue.title!==TITLES[kind]||!Number.isSafeInteger(issue.number)||issue.number<1
      ||typeof issue.body!=='string'||!issue.body.startsWith(marker(kind)+'\n'))throw Error('Unrecognized monitoring issue');
  const match=issue.body.match(/<!-- monitor-state\n([^\n]+)\n-->$/);
  if(!match)throw Error('Invalid monitoring issue state');
  const keys=validKeys(kind,JSON.parse(match[1]));
  if(!keys.length)throw Error('Open monitoring issue has no state');
  return keys;
}
async function readJson(path,max){
  try{
    if((await fs.stat(path)).size>max)return null;
    return JSON.parse(await fs.readFile(path,'utf8'));
  }catch{return null;}
}
async function collect(){
  const report=await readJson('radio-quality.json',4*1024*1024);
  const diagnostic=await readJson('radio-quality-failure.json',4096);
  const signal=buildSignal(report,diagnostic);
  await fs.writeFile('radio-monitor.json',JSON.stringify(signal,null,2));
  const names={ready:'Meting voltooid',blocked:'Runner-toegang geblokkeerd',incomplete:'Meting onvolledig'};
  const summary='## Operationele signalering\n\n'+names[signal.infrastructure]+
    (signal.httpStatus?' (HTTP '+signal.httpStatus+')':'')+' · '+signal.stationCount+' zenders in geldig rapport · '+signal.findings.length+' herhaalde technische veldafwijkingen.\n\n'+
    (signal.infrastructure==='ready'?'Runnerresultaat, geen garantie van wereldwijde beschikbaarheid.':'Geen bevestigde algemene storing; geen automatisch zenderherstel afleiden.')+
    '\n\nGitHub-incidenten: '+(process.env.RADIO_MONITOR_ISSUES==='1'?'ingeschakeld':'niet geactiveerd; rapportage blijft beschikbaar')+'.\n';
  if(process.env.GITHUB_STEP_SUMMARY)await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,summary);
  console.log('MONITOR_SIGNAL '+JSON.stringify({infrastructure:signal.infrastructure,stationCount:signal.stationCount,findings:signal.findings.length}));
}
async function notify(){
  const token=process.env.GITHUB_TOKEN,runId=process.env.GITHUB_RUN_ID;
  if(process.env.GITHUB_REPOSITORY!==REPO||process.env.GITHUB_REF!=='refs/heads/main'||process.env.RADIO_MONITOR_ISSUES!=='1'||!token||!/^\d+$/.test(runId||''))throw Error('Monitoring notifications not authorized');
  const signal=validateSignal(await readJson('radio-monitor.json',1024*1024));
  const runUrl='https://github.com/'+REPO+'/actions/runs/'+runId;
  async function api(method,path,body){
    const response=await fetch('https://api.github.com/repos/'+REPO+path,{
      method,redirect:'error',signal:AbortSignal.timeout(10000),
      headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},
      ...(body?{body:JSON.stringify(body)}:{})
    });
    if(!response.ok)throw Error('GitHub incident API HTTP '+response.status);
    return response.json();
  }
  const issues=await api('GET','/issues?state=open&per_page=100&creator=github-actions%5Bbot%5D');
  if(!Array.isArray(issues)||issues.length>=100)throw Error('Cannot safely enumerate monitoring issues');
  for(const kind of Object.keys(TITLES)){
    const matches=issues.filter(issue=>!issue.pull_request&&issue.title===TITLES[kind]);
    if(matches.length>1)throw Error('Duplicate monitoring incidents require review');
    const issue=matches[0];
    const previous=issue?readIncident(kind,issue):[];
    const plan=planIncident(kind,previous,signal);
    console.log('MONITOR_INCIDENT '+kind+' '+plan.action);
    if(plan.action==='none')continue;
    const body=incidentBody(kind,plan.next,runUrl);
    if(plan.action==='open'){
      await api('POST','/issues',{title:TITLES[kind],body});
      continue;
    }
    const route='/issues/'+issue.number;
    if(plan.action==='close'){
      await api('PATCH',route,{body,state:'closed',state_reason:'completed'});
      await api('POST',route+'/comments',{body:'Herstel waargenomen in een volledige meetronde: '+runUrl+'. Dit is een runnerwaarneming, geen wereldwijde garantie.'});
    }else{
      await api('PATCH',route,{body});
      await api('POST',route+'/comments',{body:'Signaal gewijzigd ('+previous.length+' → '+plan.next.length+' openstaande signalen): '+runUrl+'. Zie de bijgewerkte omschrijving.'});
    }
  }
}
if(require.main===module){
  (process.argv[2]==='notify'?notify():collect()).catch(error=>{
    // Only our fixed diagnostics; never dump raw network exceptions or tokens.
    console.error('Operational monitoring could not complete.');
    process.exitCode=2;
  });
}
module.exports={buildSignal,validateSignal,planIncident,incidentBody,readIncident};
