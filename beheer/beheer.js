'use strict';
const byId = id => document.getElementById(id);
const form = byId('editor');
const field = name => form.elements.namedItem(name);
const advancedKeys = ['metadata','program','noise','preRollTrackGuardSeconds'];
const newStations = new WeakSet();
let catalog, revision, csrf, selected, dirty = false, busy = false;
let reauthPending = false, historyGeneration = 0;
let publishedBrand;
let allowUnload = false;
const streamChecks=new Map();
let streamCheckGeneration=0;
function streamCheckKey(id,url) {return id+'\n'+url;}
function streamCheckLabel(id,url) {
  const result=streamChecks.get(streamCheckKey(id,url));
  return result ? result.label+' · '+new Date(result.at).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'}) : 'Stream nog niet getest';
}
function message(text='', error=false) {
  byId('status').textContent = text;
  byId('status').dataset.error = String(error);
}
function amsterdamDate(now=new Date()) {
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');
}
function validChristmasDate(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith('0000-')) return false;
  const time=new Date(value+'T00:00:00Z');
  return Number.isFinite(time.getTime())&&time.toISOString().slice(0,10)===value;
}
function validChristmasSchedule(value) {
  return !!value&&validChristmasDate(value.start)&&validChristmasDate(value.end)&&value.start<=value.end;
}
function christmasAvailable(settings,today=amsterdamDate()) {
  if(settings.christmasEnabled!==true) return false;
  const plan=settings.christmasSchedule;
  return !Object.hasOwn(settings,'christmasSchedule')||
    (validChristmasSchedule(plan)&&today>=plan.start&&today<=plan.end);
}
function updateChristmasScheduleStatus() {
  const plan=catalog.settings.christmasSchedule;
  const status=byId('christmasScheduleStatus');
  const enabled=Object.hasOwn(catalog.settings,'christmasSchedule');
  byId('christmasScheduleDates').hidden=!enabled;
  for(const id of ['christmasScheduleStart','christmasScheduleEnd']) byId(id).disabled=!enabled;
  const start=byId('christmasScheduleStart'),end=byId('christmasScheduleEnd');
  end.setCustomValidity(enabled&&validChristmasDate(start.value)&&validChristmasDate(end.value)&&end.value<start.value?'De einddatum mag niet vóór de begindatum liggen.':'');
  if(enabled&&!validChristmasSchedule(plan)) status.textContent='Kies een geldige begin- en einddatum.';
  else if(catalog.settings.christmasEnabled!==true) status.textContent='Uitgeschakeld (handmatige schakelaar heeft voorrang).';
  else if(!enabled) status.textContent='Aan · handmatig, zonder datumplanning.';
  else status.textContent=(christmasAvailable(catalog.settings)?'Aan binnen de geplande periode.':'Uit buiten de geplande periode.')+' Planning: '+plan.start+' t/m '+plan.end+'.';
}
function readChristmasScheduleInputs() {
  if(byId('christmasScheduleEnabled').checked) catalog.settings.christmasSchedule={
    start:byId('christmasScheduleStart').value,end:byId('christmasScheduleEnd').value
  };
  else delete catalog.settings.christmasSchedule;
  updateChristmasScheduleStatus();
  updateSeoOverview();
  changed();
}

const CARNIVAL_DEFAULT_PLAN={start:'2027-01-07',end:'2027-02-10'};
function carnivalAvailable(settings,today=amsterdamDate()) {
  const plan=Object.hasOwn(settings,'carnivalSchedule')?settings.carnivalSchedule:CARNIVAL_DEFAULT_PLAN;
  const mode=Object.hasOwn(settings,'carnivalMode')?settings.carnivalMode:'auto';
  return settings.carnivalEnabled===true&&validChristmasSchedule(plan)&&
    (mode==='on'||(mode==='auto'&&today>=plan.start&&today<=plan.end));
}
function stationAvailable(station,settings) {
  if(station.hidden||(station.christmas&&!christmasAvailable(settings))) return false;
  if(!station.carnival) return true;
  return settings.carnivalEnabled===true&&validChristmasSchedule(settings.carnivalSchedule??CARNIVAL_DEFAULT_PLAN)&&
    ['auto','on','off'].includes(settings.carnivalMode??'auto')&&(!station.carnivalSeasonal||carnivalAvailable(settings));
}
function updateCarnivalScheduleStatus() {
  const plan=catalog.settings.carnivalSchedule??CARNIVAL_DEFAULT_PLAN;
  const status=byId('carnivalScheduleStatus');
  const end=byId('carnivalScheduleEnd');
  end.setCustomValidity(validChristmasDate(plan.start)&&validChristmasDate(plan.end)&&plan.end<plan.start?'De einddatum mag niet vóór de begindatum liggen.':'');
  if(!validChristmasSchedule(plan)) status.textContent='Kies een geldige begin- en einddatum.';
  else if(catalog.settings.carnivalEnabled!==true) status.textContent='Uitgeschakeld (hoofdschakelaar heeft voorrang).';
  else if(catalog.settings.carnivalMode==='on') status.textContent='Handmatig aan; planning wordt tijdelijk genegeerd.';
  else if(catalog.settings.carnivalMode==='off') status.textContent='Handmatig uit; alleen jaarrondzenders blijven beschikbaar.';
  else status.textContent=(carnivalAvailable(catalog.settings)?'Aan binnen de geplande periode.':'Uit buiten de geplande periode.')+' Planning: '+plan.start+' t/m '+plan.end+'.';
}
function readCarnivalInputs() {
  catalog.settings.carnivalEnabled=byId('carnivalEnabled').checked;
  catalog.settings.carnivalMode=byId('carnivalMode').value;
  catalog.settings.carnivalSchedule={start:byId('carnivalScheduleStart').value,end:byId('carnivalScheduleEnd').value};
  updateCarnivalScheduleStatus();updateSeoOverview();changed();
}
function publication() {
  byId('publicationPanel').dataset.state = busy ? 'busy' : dirty ? 'draft' : 'published';
  const label=busy ? 'Publicatie verwerken…' : dirty ? 'Ongepubliceerde wijzigingen' : 'Gepubliceerde versie ' + revision;
  if(byId('publication').textContent!==label) byId('publication').textContent=label;
  const localView=['#statistieken','#beveiliging'].includes(location.hash);
  const readOnlyView=['#analytics','#zenderkwaliteit'].includes(location.hash);
  byId('publicationHint').textContent=localView
    ? 'Alleen voor zenders en publieke spelerinstellingen; gebruik de afzonderlijke opslaanknoppen voor serverinstellingen.'
    : readOnlyView
      ? 'Dit overzicht is alleen-lezen. Publiceren betreft uitsluitend je zender- en spelerconcept.'
      : dirty ? 'Je concept is nog niet live. Huidige publicatie: versie '+revision+'.'
      : 'Alle wijzigingen zijn gepubliceerd.';
  byId('draftSummary').textContent = catalog
    ? catalog.stations.length+' zenders · '+catalog.stations.filter(s=>stationAvailable(s,catalog.settings)).length+' zichtbaar'
    : '';
  byId('publish').disabled = !dirty || busy;
  byId('publish').textContent = busy ? 'Bezig…' : 'Publiceren';
}
function changed() { dirty = true; invalidateSeoAudit(); publication(); }
async function request(action, data={}) {
  const options = action ? {method:'POST', headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},
    body:JSON.stringify({action,...data})} : {};
  const response = await fetch('api.php',{...options, cache:'no-store', credentials:'same-origin'});
  // Access/proxy error pages may be HTML or plain text rather than JSON.
  // Never show raw markup or diagnostics, and never retry a write automatically.
  let result;
  try { result=await response.json(); }
  catch {
    throw new Error(response.status===401 || response.status===403
      ? 'Toegang tot beheer verlopen of geweigerd. Controleer je toegang; herlaad niet zonder je concept te bewaren.'
      : 'Beheer gaf geen geldig antwoord. Controleer je verbinding en probeer opnieuw.');
  }
  if (!response.ok) {
    if ((response.status===401 || response.status===403) && ['publish','history','restore','cacheStatus','saveCache','seoAudit','securityStatus','saveSecurity','auditStatus','saveAudit','analyticsStatus','qualityStatus'].includes(action)) {
      const session=await request();
      csrf=session.csrf;
      configureLoginMfa(session);
      if (!session.authenticated) {
        reauthPending=true;
        if (publishedBrand) updateCmsBrand(publishedBrand);
        byId('workspace').hidden=byId('logout').hidden=true;
        byId('login').hidden=false;
        byId('login').elements.password.focus();
      }
    }
    throw new Error(result.error || 'Verzoek mislukt.');
  }
  return result;
}
function configureLoginMfa(state) {
  const otp=byId('login').elements.otp;
  const required=state.mfaRequired===true;
  byId('loginOtp').hidden=!required;
  otp.disabled=!required; otp.required=required; otp.value='';
}
function showState(state) {
  configureLoginMfa(state);
  invalidateSeoAudit();
  csrf = state.csrf;
  byId('login').hidden = state.authenticated;
  byId('workspace').hidden = byId('logout').hidden = !state.authenticated;
  if (state.authenticated) {
    catalog=state.catalog; revision=state.revision; dirty=false;
    publishedBrand={...catalog.settings.branding};
    load(catalog.stations[0]); publication();
    showManagementView();
  }
  message();
}
function stopPreview() {
  streamCheckGeneration++;
  const audio=byId('audio');
  audio.onerror=null;
  audio.pause(); audio.removeAttribute('src'); audio.load(); audio.hidden=true;
  const feedback=byId('streamFeedback');
  feedback.textContent='';
  delete feedback.dataset.error;
}
function list() {
  const term=byId('filter').value.trim().toLocaleLowerCase('nl');
  const group=byId('group').value;
  const items=catalog.stations.filter(s=>(!group||(group==='CARNIVAL'?s.carnival:s.country===group&&!s.carnival)) && (s.name+' '+s.id).toLocaleLowerCase('nl').includes(term));
  const listNode=byId('list');
  const focusedIndex=Array.from(listNode.querySelectorAll('button')).indexOf(document.activeElement);
  const buttons=items.map(s=>{
    const button=document.createElement('button');
    button.type='button';
    const logo=document.createElement('span');
    logo.className='list-logo';
    logo.setAttribute('aria-hidden','true');
    logo.textContent=s.mark || 'R';
    // Only local, known-format assets: no unsolicited external logo requests.
    if (/^\/assets\/radio\/logos\/(?:themes\/)?[a-zA-Z0-9_-]+\.(?:png|svg)$/.test(s.logo || '')) {
      const image=document.createElement('img');
      image.src='/beheer'+s.logo; image.alt=''; image.width=36; image.height=36;
      image.loading='lazy'; image.decoding='async';
      image.onerror=()=>image.remove();
      logo.append(image);
    }
    const name=document.createElement('span');
    name.className='list-name';
    const label=document.createElement('span');
    label.textContent=s.name;
    name.append(label);
    if(s.christmas){const seasonal=document.createElement('small');seasonal.textContent='Kerstzender';name.append(seasonal);}
    if(s.carnival){const seasonal=document.createElement('small');seasonal.textContent=s.carnivalSeasonal?'Carnaval · seizoenszender':'Carnaval · jaarrond';name.append(seasonal);}
    if(s.hidden){
      const hidden=document.createElement('small'); hidden.textContent='Verborgen';
      name.append(hidden);
    }
    button.append(logo,name);
    button.setAttribute('aria-current',String(s===selected));
    button.onclick=()=>{
      const hadFocus=document.activeElement===button;
      if (flush()) {
        load(s);
        if(hadFocus) {
          const current=listNode.querySelector('button[aria-current="true"]');
          current?.focus({preventScroll:true});
        }
      }
    };
    return button;
  });
  byId('listCount').textContent=items.length+' van '+catalog.stations.length+' zenders';
  byId('list').replaceChildren(...buttons);
  if (!items.length) byId('list').textContent='Geen zenders gevonden.';
  if(focusedIndex>=0 && buttons.length) buttons[Math.min(focusedIndex,buttons.length-1)].focus({preventScroll:true});
}
const menuOptions = {
  order:'Eigen zendervolgorde', dark:'Donkere modus', themes:'Themazenders tonen',
  track:'Trackinfo tonen', program:'Programma-info tonen', services:'Muziekdiensten tonen',
  art:'Albumart tonen', artist:'Artiestenfoto tonen', mini:'Miniplayer tonen',
  sleep:'Slaaptimer tonen', animations:'Animaties tonen', install:'Installeren op apparaat'
};
const optionGroups=[
  ['Weergave en volgorde',['order','dark','themes']],
  ['Trackinformatie en afbeeldingen',['track','program','services','art','artist']],
  ['Speler en apparaat',['mini','sleep','animations','install']]
];
for (const [title,keys] of optionGroups) {
  const group=document.createElement('fieldset');
  group.className='editor-group';
  const legend=document.createElement('legend');
  legend.textContent=title;
  group.append(legend);
  byId('menuOptions').append(group);
  for(const key of keys) {
  const name=menuOptions[key];
  const label=document.createElement('label');
  label.className='check';
  const input=document.createElement('input');
  input.type='checkbox'; input.value=key;
  input.onchange=()=>{
    catalog.settings.disabledMenu=Array.from(byId('menuOptions').querySelectorAll('input:not(:checked)'), el=>el.value);
    changed();
  };
  label.append(input, name); group.append(label);
  }
}

const hitlistRows=[...document.querySelectorAll('[data-hitlist-promotion]')];
function hitlistInputs(row) {
  return {mode:row.querySelector('[data-hitlist-mode]'),start:row.querySelector('[data-hitlist-start]'),end:row.querySelector('[data-hitlist-end]'),status:row.querySelector('[data-hitlist-status]')};
}
function hitlistPlan(row) {
  const {mode,start,end}=hitlistInputs(row);
  return {mode:mode.value,start:start.value,end:end.value};
}
function validHitlistPlan(plan) {
  return ['off','on','auto'].includes(plan.mode) &&
    ((plan.mode!=='auto'&&!plan.start&&!plan.end)||validChristmasSchedule({start:plan.start,end:plan.end}));
}
function updateHitlistStatus(row) {
  const {mode,start,end,status}=hitlistInputs(row);
  const plan=hitlistPlan(row);
  start.required=end.required=mode.value==='auto';
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  status.textContent=!validHitlistPlan(plan)?'Kies geldige begin- en einddatums.':
    plan.mode==='off'?'Banner uit.':plan.mode==='on'?'Banner handmatig aan.':
    today>=plan.start&&today<=plan.end?'Banner binnen de geplande periode.':'Banner buiten de geplande periode.';
}
function renderHitlistPromotions() {
  for(const row of hitlistRows) {
    const plan=catalog.settings.hitlistPromotions?.[row.dataset.hitlistPromotion]??JSON.parse(row.dataset.default);
    const {mode,start,end}=hitlistInputs(row);
    mode.value=plan.mode;start.value=plan.start;end.value=plan.end;
    updateHitlistStatus(row);
  }
}
for(const row of hitlistRows) {
  const {mode,start,end}=hitlistInputs(row);
  const read=()=>{
    catalog.settings.hitlistPromotions??={};
    catalog.settings.hitlistPromotions[row.dataset.hitlistPromotion]=hitlistPlan(row);
    updateHitlistStatus(row);
    changed();
  };
  mode.addEventListener('change',read);
  start.addEventListener('input',read);
  end.addEventListener('input',read);
}

const seoFields = [...byId('seoSettings').querySelectorAll('[data-seo-field]')];
for (const input of seoFields) {
  input.addEventListener('input',()=>{
    const {seoPath:path,seoField:key}=input.dataset;
    catalog.settings.seo ??= {};
    catalog.settings.seo[path] ??= {};
    catalog.settings.seo[path][key]=input.value;
    changed();
  });
}
const brandFields = [...byId('brandSettings').querySelectorAll('[data-brand-field]')];
for (const input of brandFields) {
  input.addEventListener('input',()=>{
    catalog.settings.branding ??= {};
    catalog.settings.branding[input.dataset.brandField]=input.type==='checkbox'?input.checked:input.value;
    updateCmsBrand(catalog.settings.branding);
    updatePrivacyReadiness();
    changed();
  });
}
const rdPreset=JSON.parse(byId('rdPreset').dataset.preset);
function updateCmsBrand(branding) {
  const name=branding?.name || 'radio.';
  const isRadioDirect=name===rdPreset.name && branding?.logo===rdPreset.logo;
  const nameNode=byId('cmsBrandName');
  nameNode.textContent=name==='radio.'?'RADIO':name;
  nameNode.hidden=isRadioDirect;
  byId('cmsBrandMark').hidden=!isRadioDirect;
  if (isRadioDirect) document.documentElement.dataset.radioBrand='radiodirect';
  else delete document.documentElement.dataset.radioBrand;
  document.title=name+' · Beheer';
}
byId('rdPresetApply').onclick=()=>{
  if (!confirm('RadioDirect-naam en merkassets in dit concept overnemen? De huidige waarden van deze merkvelden worden vervangen.')) return;
  catalog.settings.branding={...(catalog.settings.branding||{}),...rdPreset};
  settings(); changed();
  byId('rdPresetStatus').textContent='RadioDirect-profiel staat in je concept. Publiceer om het actief te maken.';
};
function updatePrivacyReadiness() {
  const keys=['privacyController','privacyContact','privacyLogs','privacyRetention','privacyDetails'];
  const brand=catalog.settings.branding || {};
  const filled=keys.filter(key=>typeof brand[key]==='string' && brand[key].trim()).length;
  byId('privacyReadiness').textContent=filled===keys.length
    ? 'Alle vijf velden ingevuld. Controleer de inhoud vóór livegang.'
    : 'Nog '+(keys.length-filled)+' van de vijf velden invullen vóór livegang.';
}
let seoAuditData=null, seoAuditGeneration=0;
function invalidateSeoAudit() {
  seoAuditGeneration++;
  seoAuditData=null;
  byId('seoAuditResult').hidden=true;
  byId('seoAuditStatus').textContent='';
}
function renderSeoAudit() {
  if (!seoAuditData) return;
  const query=byId('seoAuditSearch').value.trim().toLocaleLowerCase('nl');
  const onlyIssues=byId('seoAuditIssues').checked;
  const published=seoAuditData.scope==='published';
  const rows=seoAuditData.rows.filter(row=>{
    const station=published||row.stationId===null?null:catalog.stations.find(s=>s.id===row.stationId);
    const failed=station && streamChecks.get(streamCheckKey(station.id,station.stream))?.error;
    return (!onlyIssues || row.issues.length || failed) &&
      (row.label+' '+row.path+' '+row.title+' '+row.description).toLocaleLowerCase('nl').includes(query);
  });
  const list=byId('seoAuditList');
  list.replaceChildren();
  for (const row of rows) {
    const item=document.createElement('div'); item.className='seo-audit-row';
    const copy=document.createElement('div'); copy.className='history-copy';
    const title=document.createElement('strong'); title.textContent=row.label;
    const path=document.createElement('small'); path.textContent=row.canonical;
    const meta=document.createElement('span'); meta.textContent=row.title;
    const description=document.createElement('small'); description.textContent=row.description;
    const issue=document.createElement('small'); issue.textContent=row.issues.join(' · ') || 'Geen metadata-aandachtspunten';
    copy.append(title,path,meta,description,issue);
    if(row.stationId!==null && !published){
      const status=document.createElement('small');
      const station=catalog.stations.find(s=>s.id===row.stationId);
      status.textContent=station?streamCheckLabel(station.id,station.stream):'Stream nog niet getest';
      copy.append(status);
    }
    if(published){item.append(copy);list.append(item);continue;}
    const button=document.createElement('button'); button.type='button'; button.textContent='Bewerken';
    button.onclick=()=>{
      if (!flush()) {showStationEditor(); return;}
      if (row.stationId!==null) {
        const station=catalog.stations.find(s=>s.id===row.stationId);
        if (!station) return invalidateSeoAudit();
        byId('filter').value=''; byId('group').value='';
        load(station); showStationEditor();
        field('seoText').closest('details').open=true;
      } else {
        const input=seoFields.find(el=>el.dataset.seoPath===row.path && el.dataset.seoField==='title');
        if(input){input.closest('details').open=true;input.focus();}
      }
    };
    item.append(copy,button);list.append(item);
  }
  if(!rows.length) list.textContent='Geen pagina’s binnen dit filter.';
}
byId('seoAuditSearch').oninput=renderSeoAudit;
byId('seoAuditIssues').onchange=renderSeoAudit;
async function runSeoAudit(published=false){
  if (!published && !flush()) {showStationEditor();return;}
  invalidateSeoAudit();
  const generation=seoAuditGeneration;
  byId('seoAuditRun').disabled=byId('seoAuditPublished').disabled=true;
  byId('seoAuditStatus').textContent=published?'Publicatie controleren…':'Concept controleren…';
  try {
    const report=await request('seoAudit',published?{scope:'published'}:{catalog});
    if(generation!==seoAuditGeneration) return;
    seoAuditData=report;
    const affected=report.rows.filter(row=>row.issues.length).length;
    const source=published?'Gepubliceerde versie '+report.revision+' · '+(report.indexable?'Indexeringsinstelling aan':'Indexeringsinstelling uit')+' · ':'Concept · ';
    byId('seoAuditStatus').textContent=source+report.stationCount+' zenderpagina’s, '+report.categoryCount+' '+(report.categoryCount===1?'categorie':'categorieën')+(report.informationCount?', '+report.informationCount+' informatiepagina’s':'')+' · '+affected+' pagina’s met metadata- of logo-aandachtspunten.';
    byId('seoAuditInactive').textContent=report.inactive.length
      ? 'Niet openbare categorieën (geen beschikbare zenders): '+report.inactive.map(row=>row.label).join(', ')+'.'
      : 'Alle categorieën hebben beschikbare zenders.';
    byId('seoAuditResult').hidden=false;
    renderSeoAudit();
  } catch(e) {if(generation===seoAuditGeneration) byId('seoAuditStatus').textContent=e.message;}
  finally {byId('seoAuditRun').disabled=byId('seoAuditPublished').disabled=false;}
}
byId('seoAuditRun').onclick=()=>void runSeoAudit();
byId('seoAuditPublished').onclick=()=>void runSeoAudit(true);
function updateSeoOverview() {
  const brand=catalog.settings.branding || {};
  const name=brand.name || 'radio.';
  const origin=brand.publicOrigin || 'https://radio.holox.nl';
  const visible=catalog.stations.filter(s=>stationAvailable(s,catalog.settings));
  const editorialDefaults=JSON.parse(field('seoText').dataset.defaults || '{}');
  const editorial=visible.filter(s=>(s.seoText ?? (Object.hasOwn(editorialDefaults,s.id) && editorialDefaults[s.id][0]===s.name ? editorialDefaults[s.id][1] : '')).trim()).length;
  const titles=new Map();
  const customDescriptions=new Map();
  const duplicateTitles=new Set(), duplicateDescriptions=new Set();
  for (const s of visible) {
    const title=(s.seoTitle || s.name+' live luisteren | '+name).replaceAll('{brand}',()=>name).trim().toLocaleLowerCase('nl');
    if (titles.has(title)) {duplicateTitles.add(titles.get(title));duplicateTitles.add(s.name);}
    else titles.set(title,s.name);
    if (s.seoDescription?.trim()) {
      const description=s.seoDescription.replaceAll('{brand}',()=>name).trim().toLocaleLowerCase('nl');
      if (customDescriptions.has(description)) {duplicateDescriptions.add(customDescriptions.get(description));duplicateDescriptions.add(s.name);}
      else customDescriptions.set(description,s.name);
    }
  }
  byId('seoOverview').textContent=visible.length+' openbare zenderpagina’s met automatische SEO · '+editorial+' met aanvullende zendertekst. Indexeringsinstelling: '+(brand.indexable?'aan voor '+origin:'uit (prelaunch)')+'.';
  const warnings=[];
  if (duplicateTitles.size) warnings.push('Dubbele zendertitels: '+[...duplicateTitles].join(', ')+'.');
  if (duplicateDescriptions.size) warnings.push('Dubbele eigen meta-omschrijvingen: '+[...duplicateDescriptions].join(', ')+'.');
  byId('seoWarnings').textContent=warnings.join(' ') || 'Geen dubbele zendertitels of eigen zenderomschrijvingen gevonden in de geladen catalogus.';
}
function settings() {
  updateCmsBrand(catalog.settings.branding);
  byId('rdPresetStatus').textContent='';
  for (const input of brandFields) {
    const value=catalog.settings.branding?.[input.dataset.brandField];
    if (input.type==='checkbox') input.checked=value??input.defaultChecked;
    else input.value=value??input.defaultValue;
  }
  for (const input of seoFields) {
    input.value=catalog.settings.seo?.[input.dataset.seoPath]?.[input.dataset.seoField] ?? input.defaultValue;
  }
  for (const input of byId('menuOptions').querySelectorAll('input')) {
    input.checked=!catalog.settings.disabledMenu?.includes(input.value);
  }
  const options=catalog.stations.filter(s=>!s.hidden && !s.christmas && !s.carnival).map(s=>new Option(s.name,s.id));
  const select=byId('defaultStation');
  select.replaceChildren(...options);
  if (!options.some(o=>o.value===catalog.settings.defaultStation)) {
    select.prepend(new Option('Kies een zichtbare zender',''));
    catalog.settings.defaultStation='';
  }
  select.value=catalog.settings.defaultStation;
  byId('themes').checked=catalog.settings.showThemes;
  byId('christmasEnabled').checked=catalog.settings.christmasEnabled===true;
  byId('christmasScheduleEnabled').checked=Object.hasOwn(catalog.settings,'christmasSchedule');
  byId('christmasScheduleStart').value=catalog.settings.christmasSchedule?.start??'';
  byId('christmasScheduleEnd').value=catalog.settings.christmasSchedule?.end??'';
  updateChristmasScheduleStatus();
  byId('carnivalEnabled').checked=catalog.settings.carnivalEnabled===true;
  byId('carnivalMode').value=catalog.settings.carnivalMode??'auto';
  byId('carnivalScheduleStart').value=catalog.settings.carnivalSchedule?.start??CARNIVAL_DEFAULT_PLAN.start;
  byId('carnivalScheduleEnd').value=catalog.settings.carnivalSchedule?.end??CARNIVAL_DEFAULT_PLAN.end;
  updateCarnivalScheduleStatus();
  renderHitlistPromotions();
  updateSeoOverview();
  updatePrivacyReadiness();
}
function moveButtons() {
  const group=catalog.stations.filter(s=>selected.carnival?!!s.carnival:!s.carnival&&s.country===selected.country);
  byId('up').disabled=group[0]===selected;
  byId('down').disabled=group.at(-1)===selected;
}
const genreOptions=[...byId('stationGenres').querySelectorAll('[data-genre]')];
const genreDefaults=JSON.parse(byId('stationGenres').dataset.defaults || '{}');
let initialGenres='';
const editorErrors = new Map();
function clearEditorError(input) {
  const entry=editorErrors.get(input);
  if (!entry) return;
  entry.node.remove();
  input.removeAttribute('aria-invalid');
  if (entry.description) input.setAttribute('aria-describedby',entry.description);
  else input.removeAttribute('aria-describedby');
  editorErrors.delete(input);
  if (byId('status').dataset.error==='true' && byId('status').textContent===entry.text) message();
}
function clearEditorErrors() {
  for (const input of editorErrors.keys()) clearEditorError(input);
}
function showEditorError(input,text) {
  showStationEditor();
  for(let parent=input.parentElement;parent && parent!==form;parent=parent.parentElement) {
    if(parent.tagName==='DETAILS') parent.open=true;
  }
  clearEditorError(input);
  const node=document.createElement('small');
  node.className='editor-field-error';
  node.id='editor-error-'+input.name;
  node.textContent=text;
  const label=input.closest('label');
  if(label.classList.contains('check')) label.after(node);
  else label.append(node);
  const description=input.getAttribute('aria-describedby');
  input.setAttribute('aria-describedby',[description,node.id].filter(Boolean).join(' '));
  input.setAttribute('aria-invalid','true');
  editorErrors.set(input,{node,description,text});
  message(text,true);
  input.focus();
  return false;
}
function updateEditorTitle() {
  byId('editorTitle').textContent=field('name').value.trim() || 'Nieuwe zender';
}
function load(station) {
  clearEditorErrors();
  selected=station;
  const isNew=newStations.has(station);
  stopPreview();
  for (const key of ['id','name','country','province','mark','logo','stream','accent','rgb']) field(key).value=station[key]??'';
  field('id').readOnly=!isNew;
  const defaults=JSON.parse(field('seoText').dataset.defaults || '{}');
  const editorialDefault=Object.hasOwn(defaults,station.id) && defaults[station.id][0]===station.name ? defaults[station.id][1] : '';
  field('seoText').value=station.seoText ?? editorialDefault;
  field('seoText').dataset.initial=field('seoText').value;
  for (const key of ['seoTitle','seoDescription']) field(key).value=station[key]??'';
  const genreDefault=Object.hasOwn(genreDefaults,station.id) && genreDefaults[station.id][0]===station.name ? genreDefaults[station.id][1] : [];
  const genres=station.genres ?? genreDefault;
  for (const option of genreOptions) option.checked=genres.includes(option.dataset.genre);
  initialGenres=JSON.stringify(genreOptions.filter(option=>option.checked).map(option=>option.dataset.genre));
  field('hidden').checked=!!station.hidden;
  field('christmas').checked=!!station.christmas;
  field('carnival').checked=!!station.carnival;
  field('carnivalSeasonal').checked=!!station.carnivalSeasonal;
  field('carnivalSeasonal').disabled=!station.carnival;
  const advanced=Object.fromEntries(advancedKeys.filter(k=>k in station).map(k=>[k,station[k]]));
  field('advanced').value=JSON.stringify(advanced,null,2);
  updateEditorTitle();
  list(); settings(); moveButtons();
}
function flush() {
  clearEditorErrors();
  const invalid=Array.from(form.elements).find(input=>input.willValidate&&!input.validity.valid);
  if(invalid) return showEditorError(invalid,invalid.validationMessage);
  try {
    let advanced;
    try { advanced=JSON.parse(field('advanced').value.trim()||'{}'); }
    catch { return showEditorError(field('advanced'),'Gebruik geldige JSON voor de geavanceerde zendervelden.'); }
    if (!advanced || Array.isArray(advanced) || typeof advanced!=='object' || Object.keys(advanced).some(k=>!advancedKeys.includes(k))) return showEditorError(field('advanced'),'Controleer de geavanceerde zendervelden.');
    const next={};
    for (const key of ['id','name','country','province','mark','logo','stream','accent','rgb']) {
      const value=field(key).value.trim();
      if (value || key==='logo') next[key]=value;
    }
    const genres=genreOptions.filter(option=>option.checked).map(option=>option.dataset.genre);
    if (Object.hasOwn(selected,'genres') || JSON.stringify(genres)!==initialGenres) next.genres=genres;
    for (const key of ['seoTitle','seoDescription']) {
      const value=field(key).value.trim();
      if (value || Object.hasOwn(selected,key)) next[key]=value;
    }
    const editorial=field('seoText').value.trim();
    if (Object.hasOwn(selected,'seoText') || field('seoText').value!==field('seoText').dataset.initial) next.seoText=editorial;
    if (field('christmas').checked && !['NL','BE'].includes(next.country)) return showEditorError(field('christmas'),'Kerstzenders horen bij Nederland of België.');
    if (field('carnival').checked && (!['NL','BE'].includes(next.country)||field('christmas').checked)) return showEditorError(field('carnival'),'Carnavalszenders horen bij Nederland of België en niet bij Kerst.');
    if (!next.stream.startsWith('https://')) return showEditorError(field('stream'),'Gebruik een HTTPS-stream.');
    if (catalog.stations.some(s=>s!==selected && s.id===next.id)) return showEditorError(field('id'),'Deze zender-ID bestaat al.');
    if (catalog.settings.defaultStation===selected.id) catalog.settings.defaultStation=next.id;
    for (const key of [...advancedKeys,'province']) delete selected[key];
    Object.assign(selected,next,advanced,{hidden:field('hidden').checked});
    if(field('christmas').checked) selected.christmas=true;
    else delete selected.christmas;
    if(field('carnival').checked){selected.carnival=true;selected.carnivalSeasonal=field('carnivalSeasonal').checked;}
    else {delete selected.carnival;delete selected.carnivalSeasonal;}
    settings(); moveButtons();
    return true;
  } catch(e) { message(e.message,true); return false; }
}
function create(copy) {
  if (!flush()) return;
  const fresh=copy?structuredClone(selected):{country:byId('group').value==='CARNIVAL'?(selected.country==='BE'?'BE':'NL'):byId('group').value||selected.country,mark:'R',accent:'#215849',rgb:'33,88,73',logo:'',stream:''};
  if(!copy&&byId('group').value==='CARNIVAL'){fresh.carnival=true;fresh.carnivalSeasonal=true;}
  fresh.id='zender-'+crypto.randomUUID().slice(0,8);
  fresh.name=copy?selected.name+' (kopie)':'Nieuwe zender';
  delete fresh.seoText;
  delete fresh.seoTitle;
  delete fresh.seoDescription;
  if (copy && !Object.hasOwn(fresh,'genres')) fresh.genres=genreOptions.filter(option=>option.checked).map(option=>option.dataset.genre);
  catalog.stations.splice(catalog.stations.indexOf(selected)+1,0,fresh);
  byId('filter').value=''; byId('group').value=fresh.carnival?'CARNIVAL':fresh.country;
  newStations.add(fresh); changed(); load(fresh); field('name').focus(); field('name').select();
}
function move(delta) {
  if (!flush()) return;
  const group=catalog.stations.filter(s=>selected.carnival?!!s.carnival:!s.carnival&&s.country===selected.country);
  const target=group[group.indexOf(selected)+delta];
  if (!target) return;
  const rows=catalog.stations, a=rows.indexOf(selected), b=rows.indexOf(target);
  [rows[a],rows[b]]=[rows[b],rows[a]];
  changed(); list(); moveButtons();
}
byId('add').onclick=()=>create(false);
byId('duplicate').onclick=()=>create(true);
byId('up').onclick=()=>move(-1);
byId('down').onclick=()=>move(1);
byId('remove').onclick=()=>{
  if (catalog.stations.length===1) return message('Behoud ten minste één zender.',true);
  if (!confirm('“'+selected.name+'” verwijderen bij de volgende publicatie?')) return;
  const index=catalog.stations.indexOf(selected);
  catalog.stations.splice(index,1);
  changed(); load(catalog.stations[Math.min(index,catalog.stations.length-1)]);
};
field('accent').oninput=()=>{
  field('rgb').value=field('accent').value.slice(1).match(/../g).map(v=>parseInt(v,16)).join(',');
};
form.oninput=event=>{
  clearEditorError(event.target);
  if(event.target===field('name')) updateEditorTitle();
  if(event.target===field('stream') || event.target===field('id')) stopPreview();
  changed();
};
form.onsubmit=e=>e.preventDefault();
for (const key of ['id','name']) field(key).onchange=()=>{
  if (form.checkValidity() && flush()) list();
};
field('country').onchange=()=>{if(flush()){byId('group').value=selected.carnival?'CARNIVAL':selected.country;list();}};
field('hidden').onchange=()=>{if(flush()) list();};
field('christmas').onchange=()=>{if(flush()) list();};
field('carnival').onchange=()=>{
  field('carnivalSeasonal').disabled=!field('carnival').checked;
  field('carnivalSeasonal').checked=field('carnival').checked;
  if(flush()){byId('group').value=selected.carnival?'CARNIVAL':selected.country;list();}
};
field('carnivalSeasonal').onchange=()=>{if(flush()) list();};
byId('filter').oninput=list; byId('group').onchange=list;
byId('defaultStation').onchange=e=>{catalog.settings.defaultStation=e.target.value;changed();};
byId('themes').onchange=e=>{catalog.settings.showThemes=e.target.checked;changed();};
byId('christmasEnabled').onchange=e=>{catalog.settings.christmasEnabled=e.target.checked;updateChristmasScheduleStatus();updateSeoOverview();changed();};
byId('christmasScheduleEnabled').onchange=readChristmasScheduleInputs;
byId('christmasScheduleStart').oninput=readChristmasScheduleInputs;
byId('christmasScheduleEnd').oninput=readChristmasScheduleInputs;
byId('carnivalEnabled').onchange=readCarnivalInputs;
byId('carnivalMode').onchange=readCarnivalInputs;
byId('carnivalScheduleStart').oninput=readCarnivalInputs;
byId('carnivalScheduleEnd').oninput=readCarnivalInputs;
byId('preview').onclick=async()=>{
  stopPreview();
  const audio=byId('audio');
  const generation=streamCheckGeneration;
  const id=field('id').value.trim(), raw=field('stream').value.trim();
  const key=streamCheckKey(id,raw);
  const result=(label,error=false)=>{
    if(generation!==streamCheckGeneration) return;
    if(streamChecks.size>=1000 && !streamChecks.has(key)) streamChecks.delete(streamChecks.keys().next().value);
    streamChecks.set(key,{label,error,at:Date.now()});
    const feedback=byId('streamFeedback');
    feedback.textContent=label;
    feedback.dataset.error=String(error);
    renderSeoAudit();
  };
  let timer;
  try {
    const url=new URL(raw);
    if(url.protocol!=='https:' || url.username || url.password) throw Error();
    byId('streamFeedback').textContent='Stream testen…';
    audio.src=url.href; audio.hidden=false;
    audio.onerror=()=>result('Streamfout op dit apparaat. Controleer adres, verbinding en audioformaat.',true);
    await Promise.race([audio.play(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),12000);})]);
    result('Stream gestart op dit apparaat');
  } catch {
    if(generation===streamCheckGeneration) {
      result('Stream kon niet binnen 12 seconden starten op dit apparaat. Controleer adres, verbinding en audioformaat.',true);
      const feedback=byId('streamFeedback');
      const text=feedback.textContent;
      stopPreview();
      feedback.textContent=text;
      feedback.dataset.error='true';
    }
  } finally {clearTimeout(timer);}
};
byId('publish').onclick=async()=>{
  if(busy) return;
  if (!form.checkValidity()) showStationEditor();
  if (!flush()) { showStationEditor(); return; }
  if(!catalog.settings.defaultStation) {
    showView('speler');
    message('Kies eerst een zichtbare standaardzender die geen seizoenszender is.',true);
    byId('defaultStation').focus();
    return;
  }
  if(Object.hasOwn(catalog.settings,'christmasSchedule')&&!validChristmasSchedule(catalog.settings.christmasSchedule)) {
    showView('speler');
    message('Kies geldige begin- en einddatums voor kerst.',true);
    const input=validChristmasDate(byId('christmasScheduleStart').value)?byId('christmasScheduleEnd'):byId('christmasScheduleStart');
    input.focus();input.reportValidity();
    return;
  }
  if(Object.hasOwn(catalog.settings,'carnivalSchedule')&&!validChristmasSchedule(catalog.settings.carnivalSchedule)){
    showView('speler');message('Kies geldige begin- en einddatums voor Carnaval.',true);
    const input=validChristmasDate(byId('carnivalScheduleStart').value)?byId('carnivalScheduleEnd'):byId('carnivalScheduleStart');
    input.focus();input.reportValidity();return;
  }
  const invalidHitlist=hitlistRows.find(row=>!validHitlistPlan(hitlistPlan(row)));
  if(invalidHitlist) {
    showView('speler');
    message('Kies geldige begin- en einddatums voor de hitlijstbanner.',true);
    hitlistInputs(invalidHitlist).start.focus();
    return;
  }
  const invalidBrand=brandFields.find(input=>input.willValidate&&!input.validity.valid);
  if(invalidBrand) {
    showView('merk');
    const details=invalidBrand.closest('details');
    if(details) details.open=true;
    message(invalidBrand.validationMessage,true);
    invalidBrand.focus();
    invalidBrand.reportValidity();
    return;
  }
  busy=true; publication();
  byId('workspace').inert=true;
  const id=selected.id;
  try {
    const result=await request('publish',{revision,catalog});
    invalidateSeoAudit();
    revision=result.revision; catalog=result.catalog; dirty=false;
    publishedBrand={...catalog.settings.branding};
    load(catalog.stations.find(s=>s.id===id) || catalog.stations[0]);
    message('Gepubliceerd. Luisteraars zien de wijzigingen zodra zij de speler opnieuw openen.');
    if (!byId('historyPanel').hidden) void refreshHistory();
  } catch(e) { message(e.message,true); }
  finally { busy=false; byId('workspace').inert=false; publication(); }
};
function renderHistory(state) {
  const rows=state.history.map(item=>{
    const row=document.createElement('div'); row.className='history-row';
    const text=document.createElement('div'); text.className='history-copy';
    const title=document.createElement('strong');
    const current=item.revision===state.revision;
    title.textContent='Versie '+item.revision+(current?' · Actueel':'');
    const date=document.createElement('small');
    date.textContent=item.published_at===null?'Datum niet vastgelegd':
      new Intl.DateTimeFormat('nl-NL',{dateStyle:'medium',timeStyle:'short'}).format(new Date(item.published_at*1000));
    const details=document.createElement('small');
    const kind=item.kind==='restore'?'Herstel van versie '+item.restored_from:
      item.kind==='baseline'?'Beginsituatie':'Publicatie';
    details.textContent=kind+' · '+item.station_count+' zenders ('+item.visible_count+' zichtbaar)';
    text.append(title,date,details);
    const button=document.createElement('button'); button.type='button';
    button.textContent=current?'Actueel':'Herstellen';
    button.disabled=current;
    button.setAttribute('aria-label',current?'Actuele versie '+item.revision:'Herstel versie '+item.revision);
    button.onclick=()=>void restoreVersion(item.revision);
    row.append(text,button);
    return row;
  });
  byId('historyList').replaceChildren(...rows);
  byId('historyStatus').textContent=state.revision===revision?'':
    'Er is een nieuwere publicatie. Herlaad beheer voordat je een versie herstelt.';
  if(state.revision!==revision) for(const button of byId('historyList').querySelectorAll('button')) button.disabled=true;
}

async function refreshHistory() {
  const generation=++historyGeneration;
  byId('historyRefresh').disabled=true;
  byId('historyStatus').textContent='Versies laden…';
  byId('historyList').replaceChildren();
  try {
    const state=await request('history');
    if(generation===historyGeneration) renderHistory(state);
  } catch(e) {
    if(generation===historyGeneration) byId('historyStatus').textContent=e.message;
  } finally {
    if(generation===historyGeneration) byId('historyRefresh').disabled=false;
  }
}
async function restoreVersion(sourceRevision) {
  if(busy) return;
  const draftWarning=dirty?' Je ongepubliceerde wijzigingen worden bij succes verworpen.':'';
  if(!confirm('Versie '+sourceRevision+' herstellen en direct publiceren?'+draftWarning)) return;
  busy=true; publication(); byId('workspace').inert=true;
  try {
    const result=await request('restore',{revision,sourceRevision});
    const id=selected?.id;
    invalidateSeoAudit();
    revision=result.revision; catalog=result.catalog; dirty=false;
    publishedBrand={...catalog.settings.branding};
    load(catalog.stations.find(s=>s.id===id) || catalog.stations[0]);
    message('Versie '+sourceRevision+' hersteld als nieuwe publicatie '+revision+'.');
    void refreshHistory();
  } catch(e) {
    message(e.message,true);
  } finally {
    busy=false; byId('workspace').inert=false; publication();
  }
}
const managementLinks = Array.from(byId('beheerMenu').querySelectorAll('a'));
const managementViews = Array.from(byId('workspace').querySelectorAll('[data-view]'));
function showManagementView() {
  if (byId('workspace').hidden) return;
  const active = managementLinks.find(link => link.hash === location.hash) || managementLinks[0];
  const view = active.hash.slice(1);
  if(view!=='zenders') stopPreview();
  for (const link of managementLinks) {
    if (link === active) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  for (const panel of managementViews) panel.hidden = panel.dataset.view !== view;
  publication();
  if (view === 'seo') updateSeoOverview();
  if (view === 'historie') void refreshHistory();
  if (view === 'analytics') void updateAnalyticsPanel();
  if (view === 'zenderkwaliteit') void updateQualityPanel();
  if (view === 'statistieken' && !cacheSettings) void updateCachePanel();
  if (view === 'beveiliging') {
    if (!securityState) void updateSecurityPanel();
    if (!auditState) void updateAuditPanel();
  }
}
function showView(view) {
  if (location.hash === '#'+view) return;
  history.pushState(null,'','#'+view);
  showManagementView();
}
function showStationEditor() { showView('zenders'); }
window.addEventListener('hashchange', showManagementView);
byId('historyRefresh').onclick=()=>void refreshHistory();

let cacheSettings = null;
const cacheNumbers = new Intl.NumberFormat('nl-NL', {maximumFractionDigits:2});
const cacheDates = new Intl.DateTimeFormat('nl-NL', {dateStyle:'short',timeStyle:'short'});
function formatCacheBytes(bytes) {
  if (bytes < 1000) return bytes+' B';
  if (bytes < 1000000) return cacheNumbers.format(bytes/1000)+' kB';
  if (bytes < 1000000000) return cacheNumbers.format(bytes/1000000)+' MB';
  return cacheNumbers.format(bytes/1000000000)+' GB';
}

async function updateCachePanel(save = false) {
  const fields = byId('cacheFields');
  const refresh = byId('cacheRefresh');
  const feedback = byId('cacheFeedback');
  if (refresh.disabled) return;
  const days = byId('cacheDays');
  const limit = byId('cacheLimit');
  if (!save && cacheSettings && (days.value !== String(cacheSettings.retention_days) ||
      limit.value !== String(cacheSettings.max_mb)) &&
      !confirm('Je aangepaste cache-instellingen verwerpen en de gegevens vernieuwen?')) return;
  refresh.disabled = fields.disabled = true;
  feedback.textContent = save ? 'Opslaan…' : 'Gegevens laden…';
  try {
    const state = save ? await request('saveCache', {days:days.valueAsNumber,
      maxMb:limit.valueAsNumber, revision:cacheSettings.revision}) : await request('cacheStatus');
    cacheSettings = state;
    days.value = state.retention_days;
    limit.value = state.max_mb;
    for (const cell of byId('cacheStats').querySelectorAll('[data-cache-stat]')) {
      const key = cell.dataset.cacheStat;
      const value = state[key];
      if (key === 'used_bytes') cell.textContent = formatCacheBytes(value);
      else if (key === 'hit_rate') {
        const served = state.hits + state.downloads;
        cell.textContent = served ? cacheNumbers.format(100*state.hits/served)+'%' : '—';
      }
      else if (key === 'started' || key === 'last_cleanup') {
        cell.textContent = value ? cacheDates.format(new Date(value*1000)) : 'Nog niet uitgevoerd';
      } else cell.textContent = cacheNumbers.format(value);
    }
    byId('cacheStats').hidden = false;
    feedback.textContent = save ? 'Opgeslagen. De volgende opruimronde gebruikt deze instellingen.' : '';
  } catch (error) {
    feedback.textContent = error.message;
  } finally {
    refresh.disabled = false;
    fields.disabled = !cacheSettings;
  }
}
byId('cacheRefresh').onclick = () => void updateCachePanel();
byId('cacheForm').onsubmit = event => {
  event.preventDefault();
  if (cacheSettings) void updateCachePanel(true);
};

let securityState=null;
async function updateSecurityPanel(save=false) {
  const fields=byId('securityFields'), refresh=byId('securityRefresh'), feedback=byId('securityFeedback');
  const inputs=[...fields.querySelectorAll('[data-security-limit]')];
  if(refresh.disabled) return;
  if(!save && securityState && inputs.some(input=>input.valueAsNumber!==securityState.limits[input.dataset.securityLimit]) &&
      !confirm('Je aangepaste beveiligingsinstellingen verwerpen?')) return;
  refresh.disabled=fields.disabled=true;
  feedback.textContent=save?'Opslaan…':'Gegevens laden…';
  try {
    const limits=Object.fromEntries(inputs.map(input=>[input.dataset.securityLimit,input.valueAsNumber]));
    const state=save?await request('saveSecurity',{limits,revision:securityState.revision}):await request('securityStatus');
    securityState=state;
    for(const input of inputs) {
      const key=input.dataset.securityLimit, bound=state.bounds[key];
      input.min=bound.min; input.max=bound.max; input.value=state.limits[key];
      fields.querySelector('[data-security-bound="'+key+'"]').textContent=
        bound.min+'–'+bound.max+' per minuut · '+state.concurrency[key]+' gelijktijdige externe verzoeken';
    }
    byId('securityAccess').textContent=state.access_active===true?'Actief · geldig ondertekend token vereist':state.access_active===false?'Niet geconfigureerd':'Onbekend';
    byId('securityAlerts').textContent=state.alerts_configured===true?'Geconfigureerd · levering apart testen':state.alerts_configured===false?'Niet geconfigureerd':'Onbekend';
    byId('securityMfa').textContent=state.mfa_enabled===true?'Actief · authenticator vereist':state.mfa_enabled===false?'Niet geactiveerd':'Onbekend';
    byId('securityCsp').textContent=state.policy_mode==='enforce'?'Uitgebreid beleid actief':state.policy_mode==='report-only'?'Basis-CSP actief · uitgebreid beleid Report-Only':'Onbekend';
    for(const cell of document.querySelectorAll('[data-security-runtime]')) {
      const value=state.runtime?.[cell.dataset.securityRuntime];
      cell.textContent=value===true?'Actief':value===false?'Niet actief':'Onbekend';
    }
    for(const cell of document.querySelectorAll('[data-security-counter]'))
      cell.textContent=cacheNumbers.format(state.counters[cell.dataset.securityCounter]??0);
    for(const cell of document.querySelectorAll('[data-security-storage]')) {
      const key=cell.dataset.securityStorage, value=state.storage[key];
      cell.textContent=value===null?'Onbekend':key.endsWith('_bytes')?formatCacheBytes(value):
        key.endsWith('_mb')?cacheNumbers.format(value)+' MB':
        key.endsWith('_mib')?cacheNumbers.format(value)+' MiB':cacheNumbers.format(value/1000000)+' megapixel';
    }
    feedback.textContent=save?'Opgeslagen. De limieten zijn direct actief.':'';
  } catch(error) { feedback.textContent=error.message; }
  finally { refresh.disabled=false; fields.disabled=!securityState; }
}
byId('revokeSessions').onclick=async()=>{
  const button=byId('revokeSessions'), feedback=byId('revokeSessionsFeedback');
  if(busy || button.disabled || hasPendingLocalRequest()) return;
  if(!confirm('Alle RadioDirect-beheersessies intrekken, ook deze? Niet-opgeslagen wijzigingen gaan verloren. Cloudflare-sessies blijven actief.')) return;
  button.disabled=true;
  feedback.textContent='Sessies intrekken…';
  try {
    await request('revokeSessions');
    allowUnload=true; dirty=false; location.reload();
  } catch(error) {
    feedback.textContent=error.message;
    button.disabled=false;
  }
};
byId('securityRefresh').onclick=()=>void updateSecurityPanel();
byId('securityForm').onsubmit=event=>{
  event.preventDefault();
  if(securityState) void updateSecurityPanel(true);
};

let auditState=null;
async function updateAuditPanel(save=false) {
  const fields=byId('auditFields'), refresh=byId('auditRefresh'), feedback=byId('auditFeedback'), days=byId('auditDays');
  if (refresh.disabled) return;
  if (!save && auditState && days.valueAsNumber!==auditState.days &&
      !confirm('Je aangepaste bewaartermijn verwerpen?')) return;
  refresh.disabled=fields.disabled=true;
  feedback.textContent=save?'Opslaan…':'Logboek laden…';
  try {
    const state=save?await request('saveAudit',{days:days.valueAsNumber,revision:auditState.revision}):await request('auditStatus');
    auditState=state;
    days.value=state.days;
    const rows=state.rows.map(event=>{
      const row=document.createElement('div'); row.className='history-row audit-row';
      const copy=document.createElement('div'); copy.className='history-copy';
      const title=document.createElement('strong'); title.textContent=event.label;
      const date=document.createElement('small'); date.textContent=cacheDates.format(new Date(event.time*1000));
      const count=document.createElement('small');
      count.textContent=event.sampled?'Waargenomen':cacheNumbers.format(event.hits)+' ×';
      copy.append(title,date); row.append(copy,count);
      return row;
    });
    byId('auditRows').replaceChildren(...rows);
    byId('auditSummary').textContent=state.total?rows.length+' meest recente regels van '+cacheNumbers.format(state.total):'Nog geen gebeurtenissen vastgelegd.';
    feedback.textContent=save?'Bewaartermijn opgeslagen. Verlopen regels zijn opgeruimd.':'';
  } catch(error) { feedback.textContent=error.message; }
  finally { refresh.disabled=false; fields.disabled=!auditState; }
}
byId('auditRefresh').onclick=()=>void updateAuditPanel();
byId('auditForm').onsubmit=event=>{
  event.preventDefault();
  if (auditState) void updateAuditPanel(true);
};

byId('login').onsubmit=async e=>{
  e.preventDefault();
  const pwd=e.target.elements.password;
  const submit=e.target.querySelector('button');
  if (submit.disabled) return;
  submit.disabled=true;
  const otp=e.target.elements.otp;
  try { const state=await request('login',{password:pwd.value,...(otp.disabled?{}:{otp:otp.value})}); pwd.value=''; otp.value='';
    if (reauthPending && dirty && catalog) {
      publishedBrand={...state.catalog.settings.branding};
      updateCmsBrand(catalog.settings.branding);
      csrf=state.csrf; byId('login').hidden=true;
      byId('workspace').hidden=byId('logout').hidden=false;
      message('Opnieuw ingelogd. Je concept staat klaar om te publiceren.');
      showManagementView();
    } else showState(state);
    reauthPending=false; }
  catch(err) {
    pwd.value=''; otp.value='';
    try { const state=await request(); csrf=state.csrf; configureLoginMfa(state); } catch {}
    message(err.message,true);
  }
  finally { submit.disabled=false; }
};
// Server forms are deliberately independent of the catalog revision. Their
// unsaved edits still need the same navigation protection as a public draft.
function hasLocalChanges() {
  return Boolean(
    (cacheSettings && (byId('cacheDays').value!==String(cacheSettings.retention_days) ||
      byId('cacheLimit').value!==String(cacheSettings.max_mb))) ||
    (securityState && [...byId('securityFields').querySelectorAll('[data-security-limit]')].some(
      input=>input.valueAsNumber!==securityState.limits[input.dataset.securityLimit])) ||
    (auditState && byId('auditDays').valueAsNumber!==auditState.days)
  );
}
function hasPendingLocalRequest() {
  return ['cacheRefresh','securityRefresh','auditRefresh'].some(id=>byId(id).disabled);
}
byId('logout').onclick=async()=>{
  const logout=byId('logout');
  if(busy || logout.disabled || hasPendingLocalRequest()) return;
  if((dirty || hasLocalChanges()) && !confirm('Uitloggen en ongepubliceerde of niet-opgeslagen wijzigingen verwerpen?')) return;
  logout.disabled=true;
  try { await request('logout'); allowUnload=true; dirty=false; location.reload(); }
  catch(e) { message(e.message,true); logout.disabled=false; }
};
window.addEventListener('beforeunload',event=>{
  if(!allowUnload && (dirty || hasLocalChanges())){event.preventDefault();event.returnValue='';}
});
// The browser knows the public scheme even when TLS terminates before Apache.
if (location.protocol === 'https:') {
  request().then(showState).catch(e=>message(e.message,true));
} else {
  const secure = new URL(location.href);
  secure.protocol = 'https:';
  location.replace(secure.href);
}

const analyticsLabels = {radio_play:'Gestarte streams',radio_minute:'Gemeten luisterminuten',radio_switch:'Zenderwissels',
  radio_buffer:'Buffergebeurtenissen',radio_stream_error:'Streamfouten',
  feature_search:'Zoeken',feature_audio_route:'Audio-uitvoer',feature_spotify:'Spotify',
  feature_apple_music:'Apple Music',feature_deezer:'Deezer',feature_tidal:'Tidal',
  feature_sleep_timer:'Slaaptimer',feature_setting:'Instellingen gewijzigd'};
function analyticsRows(id, rows, station=false) {
  const panel=byId(id); panel.replaceChildren();
  if (!Array.isArray(rows) || !rows.length) {
    const note=document.createElement('div'), label=document.createElement('dt'), value=document.createElement('dd');
    label.textContent=!Array.isArray(rows)?'Niet beschikbaar':'Geen gegevens'; value.textContent='—';
    note.append(label,value); panel.append(note); return;
  }
  for (const row of rows) {
    const group=document.createElement('div'), label=document.createElement('dt'), value=document.createElement('dd');
    // Analytics belongs to the published catalog, not the editable draft.
    label.textContent=station?(row.name || row.label):
      (Object.hasOwn(analyticsLabels,row.label)?analyticsLabels[row.label]:row.label || 'Direct / onbekend');
    value.textContent=typeof row.count==='number'?cacheNumbers.format(row.count):'—';
    group.append(label,value); panel.append(group);
  }
}
function analyticsCoverage(id, coverage) {
  byId(id).textContent=coverage
    ? cacheNumbers.format(coverage.attributed)+' van '+cacheNumbers.format(coverage.total)+' gebeurtenissen in deze top 50.'
    : 'Dekking onbekend; oudere gebeurtenissen zonder zenderkenmerk zijn niet toegewezen.';
}
async function updateAnalyticsPanel() {
  const refresh=byId('analyticsRefresh'), period=byId('analyticsPeriod'), feedback=byId('analyticsFeedback');
  if (refresh.disabled) return;
  refresh.disabled=period.disabled=true; byId('analyticsResults').hidden=true;
  byId('analyticsOriginTraffic').hidden=true;
  feedback.textContent='Statistieken ophalen…';
  try {
    const data=await request('analyticsStatus',{period:period.value});
    const origin=data.originTraffic;
    if (origin && origin.state!=='disabled') {
      byId('analyticsOriginTraffic').hidden=false;
      analyticsRows('analyticsOriginTrafficTotals',origin.state==='ready'?[{label:'HTML-verzoeken aan de server',count:origin.requests}]:null);
      byId('analyticsOriginTrafficNote').textContent=origin.state==='ready'?'Eerste beschikbare meetdag: '+origin.since+'.':origin.state==='empty'?'Nog geen serververkeer geregistreerd.':'Serverstatistieken tijdelijk niet beschikbaar.';
    }
    if (data.state!=='ready') {
      feedback.textContent=({disabled:'Statistieken zijn nog niet geactiveerd.',unconfigured:'De Umami-koppeling is nog niet volledig ingesteld.',unavailable:'Umami is niet bereikbaar of de koppeling is ongeldig. Controleer de configuratie.'})[data.state] || 'Statistieken zijn niet beschikbaar.';
      return;
    }
    const s=data.summary;
    analyticsRows('analyticsSummary',[
      {label:'Unieke bezoekers (schatting)',count:s.visitors},{label:'Paginaweergaven',count:s.pageviews},
      {label:'Bezoeken',count:s.visits},{label:'Recent actieve bezoekers (5 min)',count:data.active},
      {label:'Recent gemeten luisteraars (5 min)',count:data.recentListeners}
    ]);
    analyticsRows('analyticsComparison',[
      {label:'Unieke bezoekers (schatting)',count:data.comparison?.visitors},
      {label:'Paginaweergaven',count:data.comparison?.pageviews},{label:'Bezoeken',count:data.comparison?.visits}
    ]);
    const listening=data.listening||{};
    analyticsRows('analyticsListening',[
      {label:'Gestarte streams',count:listening.plays},{label:'Gemeten luisterminuten',count:listening.minutes},
      {label:'Gemeten zenderwissels',count:listening.switches},{label:'Buffergebeurtenissen',count:listening.buffers},
      {label:'Streamfouten',count:listening.errors}
    ]);
    analyticsRows('analyticsStations',data.stations,true); analyticsRows('analyticsMinutes',data.minutes,true);
    analyticsCoverage('analyticsStationsCoverage',data.stationsAttribution);
    analyticsCoverage('analyticsMinutesCoverage',data.minutesAttribution);
    for (const [id,key] of [['Regions','regions'],['Genres','genres'],['Events','events'],['Devices','devices'],
      ['Browsers','browsers'],['OperatingSystems','operatingSystems'],['Languages','languages'],['Countries','countries'],['Pages','pages'],['Sources','sources']])
      analyticsRows('analytics'+id,data[key]);
    byId('analyticsResults').hidden=false; feedback.textContent='Bijgewerkt om '+new Intl.DateTimeFormat('nl-NL',{timeStyle:'short'}).format(new Date())+'.';
  } catch {feedback.textContent='Statistieken konden niet worden opgehaald. Probeer opnieuw.';}
  finally {refresh.disabled=period.disabled=false;}
}
byId('analyticsRefresh').addEventListener('click',()=>void updateAnalyticsPanel());
byId('analyticsPeriod').addEventListener('change',()=>void updateAnalyticsPanel());

async function updateQualityPanel() {
  const refresh=byId('qualityRefresh'), feedback=byId('qualityFeedback'), list=byId('qualityRuns');
  if(refresh.disabled)return;
  refresh.disabled=true;
  list.hidden=true;
  list.replaceChildren();
  feedback.textContent='Controlestatus ophalen…';
  try {
    const data=await request('qualityStatus');
    if(data.state!=='ready'){
      feedback.textContent=data.state==='empty'?'Er is nog geen controle uitgevoerd.':'Controlestatus niet beschikbaar. Open de rapporten rechtstreeks of probeer opnieuw.';
      return;
    }
    const labels={success:'Geen herhaalde technische afwijking gemeld',failure:'Afwijkingen of meetfout: bekijk rapport',cancelled:'Geannuleerd',timed_out:'Time-out van meetronde'};
    for(const run of data.runs){
      const group=document.createElement('div'), label=document.createElement('dt'), value=document.createElement('dd');
      const link=document.createElement('a');
      label.textContent=cacheDates.format(new Date(run.createdAt));
      link.href='https://github.com/pjaminon-bit/radio/actions/runs/'+run.id;
      link.target='_blank'; link.rel='noopener noreferrer';
      link.textContent=run.status==='completed'?(labels[run.conclusion]||'Bekijk resultaat'):'Controle in uitvoering of ingepland';
      value.append(link);group.append(label,value);list.append(group);
    }
    list.hidden=false;
    feedback.textContent='Recente meetrondes. Open een rapport voor de resultaten per zender.';
  } catch {feedback.textContent='Controlestatus kon niet worden opgehaald.';}
  finally {refresh.disabled=false;}
}
byId('qualityRefresh').addEventListener('click',()=>void updateQualityPanel());
