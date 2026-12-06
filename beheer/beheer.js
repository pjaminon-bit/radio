'use strict';
const byId = id => document.getElementById(id);
const form = byId('editor');
const field = name => form.elements.namedItem(name);
const advancedKeys = ['metadata','program','noise','preRollTrackGuardSeconds'];
const newStations = new WeakSet();
let catalog, revision, csrf, selected, dirty = false, busy = false;
function message(text='', error=false) {
  byId('status').textContent = text;
  byId('status').dataset.error = String(error);
}
function publication() {
  byId('publication').textContent = dirty ? 'Ongepubliceerde wijzigingen' : 'Gepubliceerde versie ' + revision;
  byId('publish').disabled = !dirty || busy;
}
function changed() { dirty = true; publication(); }
async function request(action, data={}) {
  const options = action ? {method:'POST', headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},
    body:JSON.stringify({action,...data})} : {};
  const response = await fetch('api.php',{...options, cache:'no-store', credentials:'same-origin'});
  const result = await response.json();
  if (!response.ok) {
    if ((response.status===401 || response.status===403) && action==='publish') {
      const session=await request();
      csrf=session.csrf;
      if (!session.authenticated) {
        byId('login').hidden=false;
        byId('login').elements.password.focus();
      }
    }
    throw new Error(result.error || 'Verzoek mislukt.');
  }
  return result;
}
function showState(state) {
  csrf = state.csrf;
  byId('login').hidden = state.authenticated;
  byId('workspace').hidden = byId('logout').hidden = !state.authenticated;
  if (state.authenticated) {
    catalog=state.catalog; revision=state.revision; dirty=false;
    load(catalog.stations[0]); publication();
  }
  message();
}
function stopPreview() {
  const audio=byId('audio');
  audio.pause(); audio.removeAttribute('src'); audio.load(); audio.hidden=true;
}
function list() {
  const term=byId('filter').value.toLocaleLowerCase('nl');
  const group=byId('group').value;
  const items=catalog.stations.filter(s=>(!group||s.country===group) && (s.name+' '+s.id).toLocaleLowerCase('nl').includes(term));
  const buttons=items.map(s=>{
    const button=document.createElement('button');
    button.textContent=s.name+(s.hidden?' · verborgen':'');
    button.setAttribute('aria-current',String(s===selected));
    button.onclick=()=>{ if (flush()) load(s); };
    return button;
  });
  byId('list').replaceChildren(...buttons);
  if (!items.length) byId('list').textContent='Geen zenders gevonden.';
}
const menuOptions = {
  order:'Eigen zendervolgorde', dark:'Donkere modus', themes:'Themazenders tonen',
  track:'Trackinfo tonen', program:'Programma-info tonen', services:'Muziekdiensten tonen',
  art:'Albumart tonen', artist:'Artiestenfoto tonen', mini:'Miniplayer tonen',
  animations:'Animaties tonen', install:'Installeren op apparaat'
};
for (const [key,name] of Object.entries(menuOptions)) {
  const label=document.createElement('label');
  label.className='check';
  const input=document.createElement('input');
  input.type='checkbox'; input.value=key;
  input.onchange=()=>{
    catalog.settings.disabledMenu=Array.from(byId('menuOptions').querySelectorAll('input:not(:checked)'), el=>el.value);
    changed();
  };
  label.append(input, name); byId('menuOptions').append(label);
}
function settings() {
  for (const input of byId('menuOptions').querySelectorAll('input')) {
    input.checked=!catalog.settings.disabledMenu?.includes(input.value);
  }
  const options=catalog.stations.filter(s=>!s.hidden).map(s=>new Option(s.name,s.id));
  const select=byId('defaultStation');
  select.replaceChildren(...options);
  if (!options.some(o=>o.value===catalog.settings.defaultStation)) {
    select.prepend(new Option('Kies een zichtbare zender',''));
    catalog.settings.defaultStation='';
  }
  select.value=catalog.settings.defaultStation;
  byId('themes').checked=catalog.settings.showThemes;
}
function moveButtons() {
  const group=catalog.stations.filter(s=>s.country===selected.country);
  byId('up').disabled=group[0]===selected;
  byId('down').disabled=group.at(-1)===selected;
}
function load(station) {
  selected=station;
  const isNew=newStations.has(station);
  stopPreview();
  for (const key of ['id','name','country','province','mark','logo','stream','accent','rgb']) field(key).value=station[key]??'';
  field('id').readOnly=!isNew;
  field('hidden').checked=!!station.hidden;
  const advanced=Object.fromEntries(advancedKeys.filter(k=>k in station).map(k=>[k,station[k]]));
  field('advanced').value=JSON.stringify(advanced,null,2);
  byId('editorTitle').textContent=isNew?'Nieuwe zender':station.name;
  list(); settings(); moveButtons();
}
function flush() {
  if (!form.reportValidity()) return false;
  try {
    const advanced=JSON.parse(field('advanced').value.trim()||'{}');
    if (!advanced || Array.isArray(advanced) || typeof advanced!=='object' || Object.keys(advanced).some(k=>!advancedKeys.includes(k))) throw Error('Controleer de geavanceerde zendervelden.');
    const next={};
    for (const key of ['id','name','country','province','mark','logo','stream','accent','rgb']) {
      const value=field(key).value.trim();
      if (value || key==='logo') next[key]=value;
    }
    if (!next.stream.startsWith('https://')) throw Error('Gebruik een HTTPS-stream.');
    if (catalog.stations.some(s=>s!==selected && s.id===next.id)) throw Error('Deze zender-ID bestaat al.');
    if (catalog.settings.defaultStation===selected.id) catalog.settings.defaultStation=next.id;
    for (const key of [...advancedKeys,'province']) delete selected[key];
    Object.assign(selected,next,advanced,{hidden:field('hidden').checked});
    settings(); moveButtons();
    return true;
  } catch(e) { message(e.message,true); return false; }
}
function create(copy) {
  if (!flush()) return;
  const fresh=copy?structuredClone(selected):{country:byId('group').value||selected.country,mark:'R',accent:'#215849',rgb:'33,88,73',logo:'',stream:''};
  fresh.id='zender-'+crypto.randomUUID().slice(0,8);
  fresh.name=copy?selected.name+' (kopie)':'Nieuwe zender';
  catalog.stations.splice(catalog.stations.indexOf(selected)+1,0,fresh);
  byId('filter').value=''; byId('group').value=fresh.country;
  newStations.add(fresh); changed(); load(fresh); field('name').focus(); field('name').select();
}
function move(delta) {
  if (!flush()) return;
  const group=catalog.stations.filter(s=>s.country===selected.country);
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
form.oninput=changed;
form.onsubmit=e=>e.preventDefault();
for (const key of ['id','name']) field(key).onchange=()=>{
  if (form.checkValidity() && flush()) list();
};
field('country').onchange=()=>{if(flush()){byId('group').value=selected.country;list();}};
field('hidden').onchange=()=>{if(flush()) list();};
byId('filter').oninput=list; byId('group').onchange=list;
byId('defaultStation').onchange=e=>{catalog.settings.defaultStation=e.target.value;changed();};
byId('themes').onchange=e=>{catalog.settings.showThemes=e.target.checked;changed();};
byId('preview').onclick=async()=>{
  const audio=byId('audio');
  try {
    const url=new URL(field('stream').value);
    if(url.protocol!=='https:' || url.username || url.password) throw Error();
    audio.src=url.href; audio.hidden=false; await audio.play(); message();
  } catch { message('Stream kon niet worden afgespeeld. Controleer het adres en het audioformaat.',true); }
};
byId('publish').onclick=async()=>{
  if(busy||!flush()) return;
  if(!catalog.settings.defaultStation) return message('Kies eerst een zichtbare standaardzender.',true);
  busy=true; publication();
  byId('workspace').inert=true;
  const id=selected.id;
  try {
    const result=await request('publish',{revision,catalog});
    revision=result.revision; catalog=result.catalog; dirty=false;
    load(catalog.stations.find(s=>s.id===id));
    message('Gepubliceerd. Luisteraars zien de wijzigingen zodra zij de speler opnieuw openen.');
  } catch(e) { message(e.message,true); }
  finally { busy=false; byId('workspace').inert=false; publication(); }
};
byId('login').onsubmit=async e=>{
  e.preventDefault();
  const pwd=e.target.elements.password;
  try { const state=await request('login',{password:pwd.value}); pwd.value='';
    if (dirty && catalog) {
      csrf=state.csrf; byId('login').hidden=true;
      message('Opnieuw ingelogd. Je concept staat klaar om te publiceren.');
    } else showState(state); }
  catch(err) { message(err.message,true); }
};
byId('logout').onclick=async()=>{
  if(busy || (dirty && !confirm('Uitloggen en ongepubliceerde wijzigingen verwerpen?'))) return;
  try { await request('logout'); dirty=false; location.reload(); } catch(e) { message(e.message,true); }
};
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
// The browser knows the public scheme even when TLS terminates before Apache.
if (location.protocol === 'https:') {
  request().then(showState).catch(e=>message(e.message,true));
} else {
  const secure = new URL(location.href);
  secure.protocol = 'https:';
  location.replace(secure.href);
}
