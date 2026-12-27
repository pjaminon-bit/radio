'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'radio.html'), 'utf8');
const start = html.indexOf('const stations = [');
const end = html.indexOf('/* =========================================================\n   ELEMENTS', start);
const stations = html.slice(start, end);
const logos = [...stations.matchAll(/\{\s*id:\s*"([^"]+)"(?:(?!\n  \}).)*?logo:\s*"([^"]+)"/gs)]
  .map(([,id,logo]) => ({id,logo}));

test('alle stations gebruiken uitsluitend zelf gehoste PNG- of SVG-logo-assets', () => {
  assert.ok(logos.length >= 96, 'ook de Nederlandse themazenders moeten bestaan');
  for (const {id,logo} of logos) {
    assert.match(logo, /^\/assets\/radio\/logos\/(?:themes\/)?[a-z0-9-]+\.(?:png|svg)$/, id);
    assert.doesNotMatch(logo, /^https?:\/\//, id);
  }
  assert.ok(new Set(logos.map(x => x.logo)).size >= 94);
});

test('alle gekoppelde lokale PNG- of SVG-bestanden bestaan en zijn geldig', () => {
  for (const logo of new Set(logos.map(x => x.logo))) {
    const file = path.join(root, logo.slice(1));
    const bytes = fs.readFileSync(file);
    assert.ok(bytes.length > 100, file);
    if (file.endsWith('.png')) {
    assert.equal(bytes.subarray(0,8).toString('hex'), '89504e470d0a1a0a', file);
    } else {
      const svg = bytes.toString('utf8');
      assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
      assert.ok(svg.includes('</svg>'));
      assert.ok(svg.includes('<title>'));
    }
  }
});

test('herkomst van alle logo’s is terug te vinden', () => {
  const manifest = JSON.parse(fs.readFileSync(
    path.join(root, 'assets/radio/logos/sources.json'), 'utf8'));
  assert.equal(manifest.assets.length, 51);
  for (const item of manifest.assets) {
    assert.match(item.source, /^https:\/\//);
    assert.ok(item.stations.length > 0);
    assert.ok(fs.existsSync(path.join(root, item.file)));
  }
});

test('trackinfo-configuratie en streams behouden hun oorspronkelijke referenties', () => {
  assert.match(html, /const METADATA_REFRESH = 15000;/);
  assert.match(html, /const PROGRAM_REFRESH = 60000;/);
  assert.match(html, /function refreshMetadata\(/);
  assert.match(html, /function refreshProgram\(/);
  assert.equal((stations.match(/\bstream:\s*"https:\/\//g)||[]).length, logos.length);
});


test('45 nieuwe station- en themalogo’s zijn lokaal aanwezig en traceerbaar', () => {
  const themeDir = path.join(root, 'assets/radio/logos/themes');
  const generated = JSON.parse(fs.readFileSync(
    path.join(themeDir, 'sources-generated.json'), 'utf8'));
  assert.equal(Object.keys(generated).length, 45);
  const sources = Object.entries(generated).filter(([,item]) => item.type === 'source');
  const fallbacks = Object.entries(generated).filter(([,item]) => item.type === 'shared-brand');
  assert.equal(sources.length, 39);
  assert.equal(fallbacks.length, 6);
  for (const [id,item] of Object.entries(generated)) {
    assert.equal(item.file, id + '.png');
    assert.ok(['source','shared-brand'].includes(item.type));
    const bytes = fs.readFileSync(path.join(themeDir,item.file));
    assert.equal(bytes.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
    assert.ok(bytes.length > 1000);
    const sha = require('node:crypto').createHash('sha256').update(bytes).digest('hex');
    if(item.type==='shared-brand') assert.deepEqual(bytes,fs.readFileSync(path.join(themeDir,item.sharedFrom)));
    else assert.equal(sha,item.sha256);
  }
  const themed = logos.filter(({logo}) => logo.includes('/themes/'));
  assert.equal(themed.length, 44);
  assert.ok(html.includes('logo:"/assets/radio/logos/themes/pinguin.png"'));
  // Both regular and theme cards now use the same logo primitive.
  // Browser tests also check the computed display and dimensions for both.
  assert.match(html, /^\s*\.station-logo-wrap\s*\{[^}]*\bdisplay:\s*grid\s*;/m);
});

test('theme panel motion settles, reverses safely and obeys motion preferences', () => {
  const vm = require('node:vm');
  const begin = html.indexOf('const radioThemePanelMotions = new WeakMap();');
  const end = html.indexOf('function refreshRadioFamilyVisibility(', begin);
  assert.ok(begin >= 0 && end > begin);
  const attributes = new Set();
  const animations = [];
  let focusRestored = false;
  const toggle = {focus(){focusRestored=true;}};
  const media = {matches:false, addEventListener(){}};
  const dataset = {animationsVisible:'true'};
  const doc = {documentElement:{dataset}, activeElement:null, querySelectorAll:()=>[panel]};
  const panel = {
    hidden:true, inert:true, isConnected:true,
    contains:element=>element===panel,
    setAttribute:name=>attributes.add(name),
    removeAttribute:name=>attributes.delete(name),
    getBoundingClientRect:()=>({height:240}),
    animate(frames, options) {
      const animation = {frames, options, cancelled:false, cancel(){this.cancelled=true;}};
      animations.push(animation);
      return animation;
    }
  };
  const ctx = {
    window:{matchMedia:()=>media}, document:doc,
    animationsToggle:{addEventListener(){}},
    getComputedStyle:()=>({paddingTop:'12px',paddingBottom:'12px',
      borderTopWidth:'1px',borderBottomWidth:'1px',opacity:'1'}),
    scheduleRadioThemePanelPosition(){}
  };
  const api = vm.runInNewContext(html.slice(begin,end) +
    '\n({setRadioThemePanelVisibility,stopRadioThemePanelMotionIfDisabled})', ctx);
  const set = (visible, animate=true)=>api.setRadioThemePanelVisibility(panel,visible,toggle,animate);
  set(true);
  assert.equal(panel.hidden,false);
  assert.equal(panel.inert,false);
  assert.equal(animations[0].frames[0].height,'0px');
  assert.equal(animations[0].frames[1].height,'240px');
  assert.equal(animations[0].options.duration,160);
  animations[0].onfinish();
  assert.equal(attributes.size,0);

  doc.activeElement=panel;
  set(false);
  assert.equal(focusRestored,true);
  assert.equal(panel.hidden,false);
  assert.equal(panel.inert,true);
  assert.equal(animations[1].frames[1].height,'0px');
  set(true);
  assert.equal(animations[1].cancelled,true);
  animations[1].onfinish(); // An obsolete completion must not hide the reopened panel.
  assert.equal(panel.hidden,false);
  assert.equal(panel.inert,false);
  animations[2].onfinish();
  assert.equal(attributes.size,0);

  set(false);
  media.matches=true;
  api.stopRadioThemePanelMotionIfDisabled();
  assert.equal(panel.hidden,true);
  assert.equal(attributes.size,0);
  const count=animations.length;
  set(true);
  assert.equal(panel.hidden,false);
  assert.equal(animations.length,count);
  media.matches=false;
  dataset.animationsVisible='false';
  set(false);
  assert.equal(panel.hidden,true);
  assert.equal(animations.length,count);
  dataset.animationsVisible='true';
  set(true,false); // Search and catalog refreshes never animate.
  assert.equal(panel.hidden,false);
  assert.equal(animations.length,count);
});

test('radio PWA gebruikt de root-URL zonder app-identiteit of offlinefunctie te verliezen', () => {
  const sw = fs.readFileSync(path.join(root, 'radio-sw.js'), 'utf8');
  const htaccess = fs.readFileSync(path.join(root, '.htaccess'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'radio-manifest.json'), 'utf8'));
  const registration = fs.readFileSync(path.join(root,'src/radio/js/pwa-register.js'),'utf8');
  assert.equal(manifest.id, '/radio.html', 'existing installed app identity');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.match(registration, /scope: "\/"/);
  assert.match(sw, /fetch\(request,\s*\{ cache: "no-store" \}\)/);
  assert.match(sw, /cache\.put\("\/", response\.clone\(\)\)/);
  assert.match(sw, /caches\.match\("\/"\)/);
  assert.match(sw, /radio-shell-v6/);
  assert.match(htaccess, /RewriteRule \^\$ player\.php \[END\]/);
  assert.doesNotMatch(htaccess, /RedirectMatch\s+302\s+\^\/\$\s+\/radio\.html/);
  assert.match(htaccess, /radio\\\.html\|radio-sw\\\.js\|radio-manifest\\\.json/);
  assert.match(htaccess, /private, no-cache, max-age=0, must-revalidate/);
});

test('root service worker preserves network-first shell, legacy redirect and offline fallback', async () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(root,'radio-sw.js'),'utf8');
  const handlers = {};
  const cached = {label:'offline shell'};
  const network = {ok:true,clone(){return this;}};
  const redirect = {ok:false,type:'opaqueredirect'};
  const puts = [], fetches = [], matches = [];
  let offline=false, response=network;
  const ctx=vm.createContext({
    URL, Response,
    self:{location:{origin:'https://radio.example'},addEventListener:(name,fn)=>handlers[name]=fn},
    caches:{
      open:async()=>({put:async(key,value)=>puts.push([key,value])}),
      match:async key=>{matches.push(key);return cached;}
    },
    fetch:async(request,options)=>{
      fetches.push(options);
      if(offline) throw Error('offline');
      return response;
    }
  });
  vm.runInContext(source,ctx);
  function navigation(path, mode='navigate', method='GET') {
    let promise;
    handlers.fetch({request:{url:new URL(path,'https://radio.example').href,mode,method},
      respondWith:value=>{promise=value;}});
    return promise;
  }
  assert.equal(await navigation('/'), network);
  assert.equal(puts.length,1);
  assert.equal(puts[0][0],'/');
  assert.equal(fetches[0].cache,'no-store');
  response=redirect;
  assert.equal(await navigation('/radio.html?legacy=1'),redirect);
  assert.equal(fetches[1].redirect,'manual');
  assert.equal(puts.length,1,'never cache a redirect as a shell');
  offline=true;
  assert.equal(await navigation('/'),cached);
  assert.equal(await navigation('/radio.html'),cached);
  assert.deepEqual(matches,['/','/']);
  assert.equal(await navigation('/radio/538'),cached);
  assert.equal(matches.at(-1),'/');
  assert.equal(navigation('/radio/538?radio-view=1','cors'),undefined);
  assert.equal(navigation('/?radio-view=1'),undefined);
  assert.equal(navigation('/radio/538?radio-view=1'),undefined);
  offline=false; response=network;
  assert.equal(await navigation('/radio/538'),network);
  assert.equal(puts.length,1,'station HTML never replaces cached root shell');
  const notFound={ok:false,status:404};
  response=notFound;
  assert.equal(await navigation('/radio/nonexistent-station'),notFound,'do not mask online 404');
  for (const url of ['/beheer/','/beheer/api.php','/radio-version.json','/be-nowplaying.php?station=stubru','/radio-artwork.php','https://other.example/']) {
    assert.equal(navigation(url),undefined,'must not intercept '+url);
  }
  assert.equal(navigation('/','cors'),undefined);
  assert.equal(navigation('/','navigate','POST'),undefined);
  offline=false; response=network;
  assert.equal(await navigation('/radio-manifest.json','cors'),network);
  assert.equal(fetches.at(-1).cache,'no-store');
  assert.equal(puts.at(-1)[0],'/radio-manifest.json');
  offline=true;
  assert.equal(await navigation('/radio-manifest.json','cors'),cached);
  assert.equal(matches.at(-1),'/radio-manifest.json');
});

test('herstelde zender bepaalt de regio; handmatig browsen verandert de zender niet', () => {
  const vm = require('node:vm');
  const begin = html.indexOf('function initialRadioCountry(station) {');
  const end = html.indexOf('/* Lees pas een opgeslagen waarde', begin);
  assert.ok(begin >= 0 && end > begin);
  const tabStart = html.indexOf('  function selectTab(code) {');
  const tabEnd = html.indexOf('  window.selectRadioCountryTab = selectTab;', tabStart);
  assert.ok(tabStart >= 0 && tabEnd > tabStart);
  for (const country of ['NL', 'LOCAL_NL', 'BE']) {
    const saved = new Map([['radio-country-tab', country === 'NL' ? 'BE' : 'NL']]);
    const context = vm.createContext({
      COUNTRIES: ['NL','LOCAL_NL','BE'].map(code => ({code})),
      stations: [{id:'restored',country}], currentIndex: 0, showChristmasStations:true,
      saveRadioPreference: (key,value) => saved.set(key,value),
      window: {}, validTabs: new Set(['NL','LOCAL_NL','BE']),
      input: {value:''}, setSearchExpanded() {}, renderStations() {},
      updateTabs() {}, updateCountryFavoriteButtons() {}, applyFilter() {}
    });
    vm.runInContext(html.slice(begin,end) + '\n' +
      html.slice(tabStart,tabEnd) + '\nwindow.selectRadioCountryTab = selectTab;', context);
    assert.equal(vm.runInContext('radioCountryTab',context), country);
    assert.equal(saved.get('radio-country-tab'), country);
    vm.runInContext('selectTab("NL")',context);
    assert.equal(vm.runInContext('radioCountryTab',context), 'NL');
    assert.equal(vm.runInContext('stations[currentIndex].country',context),country);
    vm.runInContext('followStationCountry({country:"BE"})',context);
    assert.equal(vm.runInContext('radioCountryTab',context),'BE');
    assert.equal(saved.get('radio-country-tab'),'BE');
    vm.runInContext('followStationCountry({country:"LOCAL_NL"})',context);
    assert.equal(vm.runInContext('radioCountryTab',context),'LOCAL_NL');
  }
  assert.match(html, /followStationCountry\(stations\[currentIndex\]\);/);
  assert.match(html, /updateActiveStationCards\(\);\s*followStationCountry\(station\);/);
  assert.match(html, /const selectedTab=radioCountryTab;/);
  assert.match(html, /group\.dataset\.country!==radioCountryTab/);
  assert.match(html, /const code = radioCountryTab;/);
});

test('browser preferences tolerate unavailable storage and malformed JSON', () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(root, 'src/radio/js/preferences.js'), 'utf8');
  const values = new Map();
  let denied = false;
  const guard = () => { if (denied) throw Error('Storage unavailable'); };
  const ctx = vm.createContext({localStorage: {
    getItem(key) { guard(); return values.get(key) ?? null; },
    setItem(key, value) { guard(); values.set(key, value); },
    removeItem(key) { guard(); values.delete(key); }
  }});
  vm.runInContext(source, ctx);
  const run = script => vm.runInContext(script, ctx);
  assert.equal(run('readRadioPreference("volume")'), null);
  assert.equal(run('saveRadioPreference("volume", 0.75)'), true);
  assert.equal(values.get('volume'), '0.75');
  assert.equal(run('removeRadioPreference("volume")'), true);
  for (const value of ['null', 'broken JSON', '"invalid"', '{"a":1}']) {
    values.set('favorites', value);
    assert.equal(run('readRadioStringSet("favorites").size'), 0);
  }
  values.set('favorites', '["stubru",42,"538","stubru"]');
  assert.equal(run('JSON.stringify([...readRadioStringSet("favorites")])'), '["stubru","538"]');
  denied = true;
  assert.equal(run('readRadioPreference("volume")'), null);
  assert.equal(run('saveRadioPreference("volume", 1)'), false);
  assert.equal(run('removeRadioPreference("volume")'), false);
  assert.equal(run('readRadioJson("favorites", 7)'), 7);
  assert.equal(run('readRadioStringSet("favorites").size'), 0);
});

test('the preference adapter is the only direct localStorage access in the player', () => {
  const source = fs.readFileSync(path.join(root, 'src/radio/js/preferences.js'), 'utf8');
  assert.ok(html.includes(source));
  assert.doesNotMatch(html.replace(source, ''), /\blocalStorage\.(?:getItem|setItem|removeItem)\(/);
});

test('scoped GET flights share work, expire on settlement and cancel independently', async () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(root, 'src/radio/js/core/04-fetch-and-text.js'), 'utf8');
  const start = source.indexOf('const radioRequestFlights =');
  const end = source.indexOf('async function fetchJsonPost(', start);
  assert.ok(start >= 0 && end > start);
  const calls = [];
  const ctx = vm.createContext({
    AbortController, DOMException, REQUEST_TIMEOUT: 6500,
    window: {setTimeout}, clearTimeout,
    fetch(url, options) {
      return new Promise((resolve, reject) => {
        const record = {
          url, signal: options.signal, cache: options.cache,
          finish: text => resolve({ok: true, text: async () => text})
        };
        calls.push(record);
        if (options.signal.aborted) reject(new DOMException('Aborted','AbortError'));
        else options.signal.addEventListener('abort', () =>
          reject(new DOMException('Aborted','AbortError')), {once:true});
      });
    }
  });
  vm.runInContext(source.slice(start,end),ctx);
  const old = new AbortController();
  const next = new AbortController();
  const url = 'https://example.invalid/metadata?channel=1';
  const fetchText = ctx.fetchTextSmart;
  const first = fetchText(url,true,old.signal);
  const shared = fetchText(url,true,old.signal);
  assert.equal(first,shared);
  assert.equal(calls.length,1);
  assert.equal(calls[0].cache,'no-store');
  assert.match(calls[0].url,/&_radio=\d+$/);
  const rejected = assert.rejects(first,{name:'AbortError'});
  const fresh = fetchText(url,true,next.signal);
  assert.equal(calls.length,2);
  old.abort();
  await rejected;
  assert.equal(calls[0].signal.aborted,true);
  assert.equal(calls[1].signal.aborted,false);
  calls[1].finish('new response');
  assert.equal(await fresh,'new response');
  const later = fetchText(url,true,next.signal);
  assert.equal(calls.length,3,'no completed response cached by shared flight');
  calls[2].finish('later response');
  assert.equal(await later,'later response');
  await assert.rejects(fetchText(url,true,old.signal),{name:'AbortError'});
  assert.equal(calls.length,3,'an already cancelled scope must not issue another request');
});

test('metadata GET timeouts remain active with a parent cancellation scope', async () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(root,'src/radio/js/core/04-fetch-and-text.js'),'utf8');
  const begin = source.indexOf('async function fetchTextWithTimeout(');
  const end = source.indexOf('function fetchTextDirect(',begin);
  const parent = new AbortController();
  let child;
  const ctx = vm.createContext({
    AbortController, DOMException, REQUEST_TIMEOUT:6500,
    window:{setTimeout},clearTimeout,
    fetch(url,{signal}) {
      child = signal;
      return new Promise((resolve,reject) => signal.addEventListener('abort',() =>
        reject(new DOMException('Timed out','AbortError')),{once:true}));
    }
  });
  vm.runInContext(source.slice(begin,end),ctx);
  await assert.rejects(ctx.fetchTextWithTimeout('https://example.invalid/',5,parent.signal),{name:'AbortError'});
  assert.equal(child.aborted,true);
  assert.equal(parent.signal.aborted,false);
});

test('Christmas directory separates countries without mutating personal ordering', () => {
  const vm=require('node:vm');
  const start=html.indexOf('function getSeasonalCountryOrder(');
  const end=html.indexOf('function getDisplayOrder(',start);
  assert.ok(start>=0&&end>start);
  const base={
    NL:[{station:{id:'ordinary-a'},index:0},{station:{id:'christmas-b',christmas:true},index:1},{station:{id:'ordinary-c'},index:2}],
    LOCAL_NL:[],
    BE:[{station:{id:'christmas-a',christmas:true},index:3},{station:{id:'ordinary-be'},index:4}]
  };
  const ctx=vm.createContext({
    COUNTRIES:['NL','LOCAL_NL','BE'].map(code=>({code})),
    getCountryOrder:code=>base[code],showChristmasStations:true,hasCarnivalTab:()=>true
  });
  vm.runInContext(html.slice(start,end),ctx);
  const ids=code=>Array.from(ctx.getSeasonalCountryOrder(code),x=>x.station.id);
  assert.deepEqual(ids('CHRISTMAS'),['christmas-b','christmas-a']);
  assert.deepEqual(ids('NL'),['ordinary-a','ordinary-c']);
  assert.deepEqual(ids('BE'),['ordinary-be']);
  ctx.showChristmasStations=false;
  assert.deepEqual(ids('CHRISTMAS'),[]);
  assert.deepEqual(ids('NL'),['ordinary-a','ordinary-c']);
  assert.deepEqual(ids('BE'),['ordinary-be']);
  assert.deepEqual(base.NL.map(x=>x.station.id),['ordinary-a','christmas-b','ordinary-c']);
});


test('published privacy disclosure uses one template marker and no old provider contact', () => {
  assert.equal(html.split('<!-- radio:privacy-contact -->').length,2);
  for (const file of ['radio-artwork.php','cms/artwork-cache.php','be-nowplaying.php']) {
    const source=fs.readFileSync(path.join(root,file),'utf8');
    assert.doesNotMatch(source,/webmaster@rc045\.nl|https:\/\/rc045\.nl\/radio\.html/i);
  }
  assert.match(fs.readFileSync(path.join(root,'radio-artwork.php'),'utf8'),/radioUpstreamUserAgent\(\)/);
});


test('NL-uitbreiding is daadwerkelijk gepubliceerd, met unieke routes, streams en lokale assets',()=>{
  const added=JSON.parse(fs.readFileSync(path.join(root,'cms/nl-expansion.json'),'utf8'));
  assert.equal(added.length,16);
  assert.equal(new Set(added.map(s=>s.id)).size,added.length);
  assert.equal(new Set(added.map(s=>s.stream)).size,added.length);
  assert.equal(new Set(added.map(s=>s.seoTitle)).size,added.length);
  assert.equal(new Set(added.map(s=>s.seoDescription)).size,added.length);
  const families=html.slice(html.indexOf('const RADIO_FAMILIES = ['),html.indexOf('const radioFamilyForStation'));
  const metadata=fs.readFileSync(path.join(root,'be-nowplaying.php'),'utf8');
  for(const s of added){
    assert.equal(s.hidden,false,s.id);
    assert.ok(s.stream.startsWith('https://'),s.id);
    assert.ok(logos.some(l=>l.id===s.id && l.logo===s.logo),s.id);
    assert.ok(fs.existsSync(path.join(root,s.logo.slice(1))),s.id);
    assert.ok(s.seoText && s.metadata.length,s.id);
    assert.ok(metadata.includes("'"+s.id+"' => array("),s.id);
    if(!['tukkerfm','qmusiclimburg'].includes(s.id)) assert.ok(families.includes('"'+s.id+'"'),s.id);
  }
  assert.equal(added.find(s=>s.id==='qmusiclimburg').province,'Limburg');
});

test('new artwork is traceable and matches local original assets',()=>{
 const dir=path.join(root,'assets/radio/logos');
 const manifest=JSON.parse(fs.readFileSync(path.join(dir,'nl-expansion-sources.json'),'utf8'));
 for(const [id,item] of Object.entries(manifest)){
  const bytes=fs.readFileSync(path.join(dir,item.file));
  if(item.type==='shared-brand') assert.deepEqual(bytes,fs.readFileSync(path.join(dir,item.sharedFrom)),id);
  else {assert.match(item.source,/^https:\/\//);assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),item.sha256,id);}
 }
});


test('sleep countdown only owns a periodic clock while active', () => {
  const start = html.indexOf('function setSleepTimer(');
  const end = html.indexOf('/* =========================================================\n   NEXT / PREVIOUS',start);
  assert.ok(start>=0&&end>start);
  const intervals = new Map(), classes = new Set(), saved = new Map();
  let now=1000000, next=0, pauses=0, writes=0, text='';
  const context = {
    window:{setInterval(fn,ms){assert.equal(ms,1000);intervals.set(++next,fn);return next;},
      clearInterval(id){intervals.delete(id);}},
    Date:{now:()=>now}, sleepUntil:0, sleepTimerInterval:null,
    sleepTimerVisible:true, MAX_SLEEP_MINUTES:720,
    sleepButton:{classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)}},
    sleepText:{get textContent(){return text;},set textContent(v){writes++;text=v;}},
    audio:{paused:false}, pause(){pauses++;},
    saveRadioPreference:(k,v)=>saved.set(k,v),removeRadioPreference:k=>saved.delete(k)
  };
  const names=Object.keys(context);
  const clock=new Function(...names,html.slice(start,end)+'\nreturn {setSleepTimer,updateSleepTimer,restore(value){sleepUntil=value;updateSleepTimer();}}')(...Object.values(context));
  assert.equal(intervals.size,0,'idle interval count');
  clock.updateSleepTimer();
  assert.equal(writes,0,'empty idle countdown is not rewritten');
  clock.setSleepTimer(15);
  assert.equal(intervals.size,1);
  assert.equal(text,'15:00');
  const before=writes;
  clock.updateSleepTimer();
  assert.equal(writes,before,'unchanged countdown is not rewritten');
  clock.setSleepTimer(30);
  assert.equal(intervals.size,1,'replacement does not create a second timer');
  now+=1000;
  [...intervals.values()][0]();
  assert.equal(text,'29:59');
  clock.setSleepTimer(0);
  assert.equal(intervals.size,0);
  assert.equal(classes.has('active'),false);
  assert.equal(saved.size,0);
  clock.restore(now+1000);
  assert.equal(intervals.size,1,'restored deadline starts clock');
  now+=1100;
  clock.updateSleepTimer(); // foreground resume after elapsed deadline
  assert.equal(intervals.size,0);
  assert.equal(pauses,1);
  assert.equal(text,'');
  clock.updateSleepTimer();
  assert.equal(pauses,1);
});

test('unchanged miniplayer source values do not produce DOM writes', () => {
  const start=html.indexOf('  function textOf(');
  const end=html.indexOf('  miniPlayerLogo.addEventListener(',start);
  assert.ok(start>=0&&end>start);
  let writes=0;
  function element(text='',hidden=false,attributes={}) {
    const attrs=new Map(Object.entries(attributes));
    return {
      get textContent(){return text;},set textContent(v){writes++;text=v;},
      get hidden(){return hidden;},set hidden(v){writes++;hidden=v;},
      getAttribute:n=>attrs.get(n)??null,hasAttribute:n=>attrs.has(n),
      setAttribute(n,v){writes++;attrs.set(n,v);},
      removeAttribute(n){writes++;attrs.delete(n);},
      set src(v){writes++;attrs.set('src',v);},
      complete:true,naturalWidth:42,style:{display:''},addEventListener(){}
    };
  }
  const cover=element('',false,{'src':'/cover.png'}), artwork=element();
  let hasCover=true,playing=true;
  artwork.classList={contains:()=>hasCover};
  const miniArtwork=element('',true),sourceCredit=element('',true);
  const miniPlayerStation=element(),miniPlayerMeta=element(),miniPlayerLogo=element('',true),
    miniPlayerMark=element(),miniPlay=element();
  const sourceStationTitle=element('Test station'),sourceTrackInfo=element(),
    sourceTrackArtist=element('Artist'),sourceTrackTitle=element('Track'),
    sourceProgramTitle=element('Program'),sourceMainLogo=element('',false,{'src':'/logo.png'}),
    sourceStationMark=element('TS');
  const dataset={trackInfoVisible:'true',programInfoVisible:'true'};
  const byId={miniPlayerArtwork:miniArtwork,stationArtwork:artwork,trackArtworkBackground:cover,artworkCredit:sourceCredit};
  const document={documentElement:{dataset},body:{classList:{contains:()=>playing}},getElementById:id=>byId[id]};
  const context={document,miniPlayerStation,miniPlayerMeta,miniPlayerLogo,miniPlayerMark,miniPlay,
    sourceStationTitle,sourceTrackInfo,sourceTrackArtist,sourceTrackTitle,sourceProgramTitle,sourceMainLogo,sourceStationMark};
  const sync=new Function(...Object.keys(context),html.slice(start,end)+'\nreturn syncMiniPlayer;')(...Object.values(context));
  sync();
  assert.equal(miniPlayerStation.textContent,'Test station');
  assert.equal(miniPlayerMeta.textContent,'Artist · Track');
  assert.equal(miniArtwork.getAttribute('src'),'/cover.png');
  assert.equal(miniArtwork.hidden,false);
  assert.equal(miniPlay.getAttribute('aria-label'),'Pauzeren');
  writes=0;
  for(let i=0;i<60;i++)sync();
  assert.equal(writes,0,'60 unchanged synchronizations');
  dataset.trackInfoVisible='false';playing=false;hasCover=false;
  sync();
  assert.equal(miniPlayerMeta.textContent,'Program');
  assert.equal(miniArtwork.hidden,true);
  assert.equal(miniArtwork.hasAttribute('src'),false);
  assert.equal(miniPlay.getAttribute('aria-label'),'Afspelen');
  sourceMainLogo.style.display='none';
  sync();
  assert.equal(miniPlayerLogo.hidden,true);
  assert.equal(miniPlayerMark.textContent,'TS');
  assert.equal(miniPlayerMark.hidden,false);
  writes=0;
  for(let i=0;i<60;i++)sync();
  assert.equal(writes,0,'60 unchanged fallback synchronizations');
});

// Exercise the actual standalone collector without contacting an analytics host.
test('analytics attributes measured playback and switches without personal identifiers', () => {
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(root,'assets/radio/analytics.js'),'utf8');
  function run(privacy={}) {
    const payloads=[], intervals=[], handlers={};
    const media={currentTime:0,paused:false,seeking:false,readyState:4,
      addEventListener:(name,fn)=>{handlers[name]=fn;}};
    const ctx={document:{currentScript:{dataset:{host:'radiodirect.nl',collector:'https://analytics.example.invalid/api/send',website:'fixture'}},
      referrer:'https://example.invalid/path?secret=1',
      getElementById:id=>id==='audio'?media:null,addEventListener:()=>{}},
      location:{hostname:'radiodirect.nl',pathname:'/radio/kink',search:'?secret=1'},
      navigator:{language:'nl-NL',...privacy},window:{addEventListener:()=>{}},
      localStorage:{getItem:()=>null},URL,fetch:(_url,options)=>{payloads.push(JSON.parse(options.body).payload);return Promise.resolve();},
      setInterval:fn=>{intervals.push(fn);},stations:[{id:'kink'},{id:'stubru'}],currentIndex:0,radioAwaitingStation:false};
    vm.createContext(ctx);vm.runInContext(source,ctx);
    handlers.playing();
    for(let i=0;i<12;i++){media.currentTime+=5;intervals[0]();}
    handlers.pause();ctx.currentIndex=1;media.currentTime=0;handlers.playing();
    return payloads;
  }
  const payloads=run();
  assert.deepEqual(payloads.filter(p=>p.name==='radio_play').map(p=>p.data.station),['kink','stubru']);
  assert.deepEqual(payloads.filter(p=>p.name==='radio_minute').map(p=>p.data.station),['kink']);
  assert.equal(payloads.filter(p=>p.name==='radio_switch').length,1);
  assert.ok(payloads.every(p=>p.referrer==='https://example.invalid' && !p.url.includes('?') && !('distinctId' in p)));
  assert.equal(run({globalPrivacyControl:true}).length,0);
  assert.equal(run({doNotTrack:'1'}).length,0);
});

test('analytics respects opt-out changes during continuous playback without counting excluded time or inventing starts',()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(root,'assets/radio/analytics.js'),'utf8');
  const payloads=[], mediaHandlers={}, windowHandlers={}, checkboxHandlers={};
  let interval, preference=null;
  const media={currentTime:0,paused:false,seeking:false,readyState:4,
    addEventListener:(name,fn)=>{mediaHandlers[name]=fn;}};
  const checkbox={checked:false,disabled:false,addEventListener:(name,fn)=>{checkboxHandlers[name]=fn;}};
  const ctx={document:{currentScript:{dataset:{host:'radiodirect.nl',collector:'https://analytics.example.invalid/api/send',website:'fixture'}},
    referrer:'',getElementById:id=>id==='audio'?media:id==='radioAnalyticsOptOut'?checkbox:null,addEventListener:()=>{}},
    location:{hostname:'radiodirect.nl',pathname:'/radio/kink'},navigator:{language:'nl-NL',onLine:true},
    window:{addEventListener:(name,fn)=>{windowHandlers[name]=fn;}},
    localStorage:{getItem:()=>preference,setItem:(_key,value)=>{preference=value;}},
    URL,fetch:(_url,options)=>{payloads.push(JSON.parse(options.body).payload);return Promise.resolve();},
    setInterval:fn=>{interval=fn;},stations:[{id:'kink'}],currentIndex:0,radioAwaitingStation:false};
  vm.createContext(ctx);vm.runInContext(source,ctx);
  const tick=n=>{for(let i=0;i<n;i++){media.currentTime+=5;interval();}};
  const count=name=>payloads.filter(p=>p.name===name).length;
  mediaHandlers.playing();
  tick(11);
  checkbox.checked=true;checkboxHandlers.change();
  const before=payloads.length;
  tick(20);
  assert.equal(payloads.length,before);
  checkbox.checked=false;checkboxHandlers.change();
  tick(11);
  assert.equal(count('radio_minute'),0);
  tick(1);
  assert.equal(count('radio_minute'),1);
  assert.equal(count('radio_play'),1);
  // A different tab can opt out and back in without an audio restart.
  windowHandlers.storage({key:'radio-analytics-opt-out',newValue:'1'});
  tick(20);
  assert.equal(count('radio_minute'),1);
  windowHandlers.storage({key:'radio-analytics-opt-out',newValue:'0'});
  tick(12);
  assert.equal(count('radio_minute'),2);
  assert.equal(count('radio_play'),1);
  // A runtime loss of connectivity resets the partial minute.
  tick(11);
  ctx.navigator.onLine=false;tick(1);
  ctx.navigator.onLine=true;tick(1);
  tick(11);
  assert.equal(count('radio_minute'),2);
  tick(1);
  assert.equal(count('radio_minute'),3);
  assert.equal(count('radio_play'),1);
});


test('phase 7F expands the bundled catalog without duplicates and provides individual SEO and sourced logos',()=>{
  const vm=require('node:vm');
  const rows=JSON.parse(fs.readFileSync(path.join(root,'cms/phase7f-expansion.json'),'utf8'));
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/radio/logos/phase7f-sources.json'),'utf8'));
  const literal=html.match(/const stations = (\[[\s\S]*?\n\]);/);
  assert.ok(literal,'Bundled station catalog must be present');
  const seed=vm.runInNewContext(literal[1],Object.create(null),{timeout:1000});
  assert.equal(rows.length,32);assert.equal(seed.length,150);
  assert.deepEqual(JSON.parse(JSON.stringify(seed.slice(-32))),rows);
  const old=seed.slice(0,-32);
  for(const key of ['id','name','stream','seoTitle','seoDescription','seoText','logo']) assert.equal(new Set(rows.map(s=>s[key])).size,32,key);
  for(const s of rows){
    assert.ok(!old.some(o=>o.id===s.id||o.name.toLowerCase()===s.name.toLowerCase()||o.stream===s.stream),s.id);
    assert.ok(s.stream.startsWith('https://')&&s.seoText.length>60&&s.seoTitle.includes(s.name)&&s.seoDescription.includes(s.name),s.id);
    assert.ok(fs.existsSync(path.join(root,s.logo.slice(1))),s.id);
    assert.ok(manifest.assets.some(a=>a.id===s.id&&'/'+a.file===s.logo&&a.source.includes(manifest.revision)&&a.streamSources.length>0),s.id);
  }
  assert.equal(manifest.assets.length,32);
});


test('GPR branding changes without changing the existing station ID or stream, and Tomorrowland remains unique',()=>{
  const vm=require('node:vm');
  const literal=html.match(/const stations = (\[[\s\S]*?\n\]);/);
  assert.ok(literal,'Bundled catalog');
  const seed=vm.runInNewContext(literal[1],Object.create(null),{timeout:1000});
  assert.equal(seed.length,150);
  const gpr=seed.filter(s=>s.id==='gpradio');
  assert.equal(gpr.length,1);
  assert.equal(gpr[0].name,'GPR Sportradio');
  assert.equal(gpr[0].logo,'/assets/radio/logos/gprsportradio.svg');
  assert.equal(gpr[0].stream,'https://playerservices.streamtheworld.com/api/livestream-redirect/GRAND_PRIX_RADIO.mp3');
  assert.equal(gpr[0].metadata[0].mount,'GRAND_PRIX_RADIO');
  assert.match(gpr[0].seoDescription,/Grand Prix Radio/);
  assert.match(gpr[0].seoTitle,/GPR Sportradio/);
  assert.equal(seed.filter(s=>s.name==='Grand Prix Radio').length,0);
  assert.equal(seed.filter(s=>s.id==='oneworldradio'&&s.name==='Tomorrowland One World Radio'&&s.country==='BE').length,1);
  assert.equal(seed.filter(s=>s.id==='oneworldradio').length,1);
});

test('analytics allows an explicit local choice with Firefox privacy signals, never an implicit override',()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(root,'assets/radio/analytics.js'),'utf8');
  function boot(saved=null, failWrite=false, failRead=false) {
    const payloads=[], mediaHandlers={}, windowHandlers={}, checkboxHandlers={};
    let interval, preference=saved;
    const media={currentTime:0,paused:false,seeking:false,readyState:4,
      addEventListener:(name,fn)=>{mediaHandlers[name]=fn;}};
    const checkbox={checked:false,disabled:false,addEventListener:(name,fn)=>{checkboxHandlers[name]=fn;}};
    const ctx={document:{currentScript:{dataset:{host:'radiodirect.nl',collector:'https://analytics.example.invalid/api/send',website:'fixture'}},
      referrer:'',getElementById:id=>id==='audio'?media:id==='radioAnalyticsOptOut'?checkbox:null,addEventListener:()=>{}},
      location:{hostname:'radiodirect.nl',pathname:'/radio/kink'},
      navigator:{language:'nl-NL',onLine:true,doNotTrack:'1',globalPrivacyControl:true},
      window:{addEventListener:(name,fn)=>{windowHandlers[name]=fn;}},
      localStorage:{getItem:()=>{if(failRead)throw Error('storage');return preference;},
        setItem:(_key,value)=>{if(failWrite)throw Error('storage');preference=value;}},
      URL,fetch:(_url,options)=>{payloads.push(JSON.parse(options.body).payload);return Promise.resolve();},
      setInterval:fn=>{interval=fn;},stations:[{id:'kink'}],currentIndex:0,radioAwaitingStation:false};
    vm.createContext(ctx);vm.runInContext(source,ctx);
    return {payloads,checkbox,mediaHandlers,windowHandlers,getPreference:()=>preference,
      choose:checked=>{checkbox.checked=checked;checkboxHandlers.change();},
      tick:n=>{for(let i=0;i<n;i++){media.currentTime+=5;interval();}},
      count:name=>payloads.filter(p=>p.name===name).length};
  }
  for(const oldValue of [null,'0','1']) {
    const browser=boot(oldValue);
    assert.equal(browser.checkbox.checked,true);
    assert.equal(browser.checkbox.disabled,false);
    browser.mediaHandlers.playing();browser.tick(12);
    assert.equal(browser.payloads.length,0);
  }
  const browser=boot();
  browser.mediaHandlers.playing();browser.tick(12);
  browser.choose(false);
  assert.equal(browser.getPreference(),'allow-with-signals');
  assert.equal(browser.checkbox.checked,false);
  assert.equal(browser.count(undefined),1,'explicit choice measures the current page');
  browser.tick(11);
  assert.equal(browser.count('radio_minute'),0);
  browser.tick(1);
  assert.equal(browser.count('radio_minute'),1);
  assert.equal(browser.count('radio_play'),0,'no invented start after opt-in');
  const reloaded=boot(browser.getPreference());
  assert.equal(reloaded.checkbox.checked,false);
  assert.equal(reloaded.count(undefined),1);
  reloaded.mediaHandlers.playing();reloaded.tick(12);
  assert.equal(reloaded.count('radio_play'),1);
  assert.equal(reloaded.count('radio_minute'),1);
  browser.choose(true);
  assert.equal(browser.getPreference(),'1');
  const before=browser.payloads.length;
  browser.tick(24);
  assert.equal(browser.payloads.length,before);
  reloaded.windowHandlers.storage({key:'radio-analytics-opt-out',newValue:'1'});
  const otherBefore=reloaded.payloads.length;
  reloaded.tick(24);
  assert.equal(reloaded.checkbox.checked,true);
  assert.equal(reloaded.payloads.length,otherBefore);
  reloaded.windowHandlers.storage({key:'radio-analytics-opt-out',newValue:'0'});
  reloaded.tick(24);
  assert.equal(reloaded.payloads.length,otherBefore,'legacy opt-in does not override signals');
  const blocked=boot(null,true);
  blocked.choose(false);blocked.mediaHandlers.playing();blocked.tick(12);
  assert.equal(blocked.checkbox.checked,true);
  assert.equal(blocked.payloads.length,0);
  const unreadable=boot(null,false,true);
  assert.equal(unreadable.checkbox.checked,true);
  assert.equal(unreadable.checkbox.disabled,true);
  unreadable.mediaHandlers.playing();unreadable.tick(12);
  assert.equal(unreadable.payloads.length,0);
});

test('known programme sources use same-origin adapter without overriding CMS custom sources', async()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(root,'src/radio/js/core/11-programs.js'),'utf8');
  const start=source.indexOf('const radioProgramSources =');
  const end=source.indexOf('/* =========================================================\n   REFRESH PROGRAM',start);
  assert.ok(start>=0&&end>start);
  const calls=[];
  const ctx=vm.createContext({
    fetchLocalProviderJson:async(url)=>{calls.push(url);return {program:'Testshow'};},
    cleanProgramValue:v=>v, getTalpaProgram:async()=> 'Custom show'
  });
  vm.runInContext(source.slice(start,end),ctx);
  const provider={type:'talpa-home',url:'https://www.538.nl/'};
  assert.equal(await ctx.resolveProgram(provider,{id:'538'}),'Testshow');
  assert.deepEqual(calls,['/radio-provider.php?station=538']);
  assert.equal(await ctx.resolveProgram({...provider,url:'https://example.invalid/'},{id:'538'}),'Custom show');
  assert.equal(ctx.radioProgramSourceId(provider,{id:'__proto__'}),null);
  ctx.fetchLocalProviderJson=async()=>({error:'upstream_unavailable'});
  await assert.rejects(ctx.resolveProgram(provider,{id:'538'}),/Program source unavailable/);
});

test('fallback is exact station and primary, never changes station or custom streams',()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(root,'src/radio/js/core/09-playback.js'),'utf8');
  const a=source.indexOf('const radioStreamAlternatives =');
  const b=source.indexOf('const MAX_RECONNECT_ATTEMPTS',a);
  assert.ok(a>=0&&b>a);
  const ctx=vm.createContext({});
  vm.runInContext(source.slice(a,b),ctx);
  const q={id:'qchristmas',stream:'https://stream.qmusic.nl/thema/mp3'};
  const alt='https://stream.qmusic.nl/thema/aac';
  assert.deepEqual(Array.from(ctx.radioStationStreamUrls(q)),[q.stream,alt]);
  assert.equal(ctx.radioNextStream(q,q.stream),alt);
  assert.equal(ctx.radioNextStream(q,alt),q.stream);
  assert.equal(ctx.radioNextStream(q,'old-url'),q.stream);
  const custom={...q,stream:'https://example.invalid/custom.mp3'};
  assert.deepEqual(Array.from(ctx.radioStationStreamUrls(custom)),[custom.stream]);
  assert.equal(ctx.radioNextStream({...q,id:'__proto__'},q.stream),q.stream);
  assert.equal(ctx.radioNextStream({...q,id:'qmusic'},q.stream),q.stream);
  assert.equal(ctx.radioNextStream({id:'joenonstop',stream:'https://audio-streaming.joe.nl/Joe_nl_nonstop_high.aac'},'https://audio-streaming.joe.nl/Joe_nl_nonstop_high.aac'),'https://stream.joe.nl/nonstop/mp3');
  assert.equal(ctx.radioNextStream({id:'q10s',stream:'https://stream.qmusic.nl/10s/aac'},'https://stream.qmusic.nl/10s/aac'),'https://audio-streaming.qmusic.nl/Qmusic_nl_10s.mp3');
});

test('local provider only retries one 503 and respects cancellation',async()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(root,'src/radio/js/core/04-fetch-and-text.js'),'utf8');
  const a=source.indexOf('function radioProviderRetryDelay(');
  const b=source.indexOf('async function fetchJsonPost(',a);
  let calls=0,waits=0,status=503;
  const busy=()=>Object.assign(new Error('HTTP '+status),{status});
  const ctx=vm.createContext({DOMException,fetchJsonSmart:async()=>{if(++calls===1)throw busy();return {program:'Actual programme'};}});
  vm.runInContext(source.slice(a,b),ctx);
  const url='/radio-provider.php?station=538',wait=async()=>{waits++;};
  assert.equal((await ctx.fetchLocalProviderJson(url,undefined,wait)).program,'Actual programme');
  assert.equal(calls,2);assert.equal(waits,1);
  calls=waits=0;status=403;
  await assert.rejects(ctx.fetchLocalProviderJson(url,undefined,wait),/HTTP 403/);
  assert.equal(calls,1);assert.equal(waits,0);
  calls=waits=0;status=503;
  await assert.rejects(ctx.fetchLocalProviderJson('https://example.invalid/',undefined,wait),/HTTP 503/);
  assert.equal(calls,1);assert.equal(waits,0);
  calls=waits=0;const controller=new AbortController();
  await assert.rejects(ctx.fetchLocalProviderJson(url,controller.signal,async()=>controller.abort()),{name:'AbortError'});
  assert.equal(calls,1);
  calls=0;ctx.fetchJsonSmart=async()=>{calls++;throw busy();};
  await assert.rejects(ctx.fetchLocalProviderJson(url,undefined,wait),/HTTP 503/);
  assert.equal(calls,2,'no third request');
});

test('actual reconnect switches same-station source, cancels after station switch or pause',async()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(root,'src/radio/js/core/09-playback.js'),'utf8');
  const a=source.indexOf('const radioStreamAlternatives =');
  const b=source.indexOf('async function play()',a);
  assert.ok(a>=0&&b>a);
  const primary='https://stream.qmusic.nl/thema/mp3';
  const fallback='https://stream.qmusic.nl/thema/aac';
  const station={id:'qchristmas',stream:primary};
  const media={src:primary,paused:true,readyState:0,pause(){this.paused=true;},load(){},async play(){this.paused=false;}};
  let timerFn;
  const ctx=vm.createContext({
    audio:media,stations:[station,{id:'other',stream:'https://example.invalid/other.mp3'}],
    currentIndex:0,playbackRequested:true,reconnectTimer:null,reconnectInFlight:false,reconnectAttempts:0,playSequence:0,
    navigator:{onLine:true},isCasting:()=>false,HTMLMediaElement:{HAVE_FUTURE_DATA:3},
    setRadioStatus(){},window:{setTimeout(fn){timerFn=fn;return 1;}},clearTimeout(){timerFn=null;}
  });
  vm.runInContext(source.slice(a,b),ctx);
  ctx.scheduleReconnect('error');
  await timerFn();
  assert.equal(media.src,fallback);
  assert.equal(media.paused,false);
  assert.equal(ctx.reconnectAttempts,1);
  ctx.scheduleReconnect('error');
  ctx.currentIndex=1;
  await timerFn();
  assert.equal(media.src,fallback,'stale station timer must not alter stream');
  ctx.currentIndex=0;
  ctx.scheduleReconnect('error');
  ctx.playbackRequested=false;
  await timerFn();
  assert.equal(media.src,fallback,'pause must prevent fallback');
  ctx.playbackRequested=true;
  ctx.reconnectAttempts=5;
  timerFn=null;
  ctx.scheduleReconnect('error');
  assert.equal(timerFn,null,'existing maximum retry limit remains');
});

test('retired Fiesta is absent from bundled catalog, family, failover and diagnostics',()=>{
  assert.doesNotMatch(html,/pinguinfiesta|SP_R2292843_SC/i);
  const expanded=JSON.parse(fs.readFileSync(path.join(root,'cms/phase7f-expansion.json'),'utf8'));
  assert.ok(!expanded.some(s=>s.id==='pinguinfiesta'));
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/radio/logos/phase7f-sources.json'),'utf8'));
  assert.ok(!manifest.assets.some(s=>s.id==='pinguinfiesta'));
  assert.doesNotMatch(fs.readFileSync(path.join(root,'scripts/radio-stream-candidates.cjs'),'utf8'),/pinguinfiesta|SP_R2292843_SC/i);
});

test('retired Veronica Rock is absent from bundled catalog, family, failover and diagnostics',()=>{
  assert.doesNotMatch(html,/veronicarock|SRGSTR11/i);
  const expanded=JSON.parse(fs.readFileSync(path.join(root,'cms/phase7f-expansion.json'),'utf8'));
  assert.ok(!expanded.some(s=>s.id==='veronicarock'));
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/radio/logos/phase7f-sources.json'),'utf8'));
  assert.ok(!manifest.assets.some(s=>s.id==='veronicarock'));
  assert.doesNotMatch(fs.readFileSync(path.join(root,'scripts/radio-stream-candidates.cjs'),'utf8'),/veronicarock|SRGSTR11/i);
  assert.doesNotMatch(fs.readFileSync(path.join(root,'be-nowplaying.php'),'utf8'),/veronicarock|SRGSTR11/i);
});

test('Carnaval directory remains independent from Christmas and country order',()=>{
  const vm=require('node:vm');
  const start=html.indexOf('function getCountryOrder('),end=html.indexOf('function getDisplayOrder(',start);
  const stations=[{id:'regular',country:'NL'},{id:'kerst',country:'BE',christmas:true},{id:'cvzak',country:'NL',carnival:true,carnivalSeasonal:true},{id:'year-round',country:'BE',carnival:true,carnivalSeasonal:false}];
  const ctx=vm.createContext({stations,COUNTRIES:['NL','LOCAL_NL','BE'].map(code=>({code})),ownOrderEnabled:true,stationOrders:{CARNIVAL:['year-round','cvzak']},favoriteIds:new Set(),showChristmasStations:true,hasCarnivalTab:()=>true});
  vm.runInContext(html.slice(start,end),ctx);
  const ids=code=>Array.from(ctx.getSeasonalCountryOrder(code),x=>x.station.id);
  assert.deepEqual(ids('CARNIVAL'),['year-round','cvzak']);
  assert.deepEqual(ids('CHRISTMAS'),['kerst']);
  assert.deepEqual(ids('NL'),['regular']);
  assert.deepEqual(ids('BE'),[]);
  ctx.hasCarnivalTab=()=>false;
  assert.deepEqual(ids('CARNIVAL'),[]);
  assert.deepEqual(ids('BE'),['year-round']);
  assert.deepEqual(ids('NL'),['regular']);
});

test('Carnaval logos are local, source-attributed original PNGs with fixed hashes',()=>{
  const rows=JSON.parse(fs.readFileSync(path.join(root,'cms/carnival-expansion.json'),'utf8'));
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/radio/logos/carnival-sources.json'),'utf8'));
  assert.equal(rows.length,10);
  assert.equal(manifest.assets.length,10);
  for(const s of rows){
    const asset=manifest.assets.find(a=>a.id===s.id);
    assert.ok(asset,s.id);
    assert.equal(s.logo,'/'+asset.file);
    assert.match(asset.source,/^https:\/\//);
    assert.match(asset.officialPage,/^https:\/\//);
    const bytes=fs.readFileSync(path.join(root,asset.file));
    assert.equal(bytes.length,asset.bytes);
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16),asset.width);
    assert.equal(bytes.readUInt32BE(20),asset.height);
    assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),asset.sha256);
    assert.ok(bytes.length<200000);
  }
});

test('Carnaval regional classification follows country before province',()=>{
  const vm=require('node:vm');
  const start=html.indexOf('const RADIO_CARNIVAL_REGIONS='),end=html.indexOf('function getCountryDisplayOrder()',start);
  const ctx=vm.createContext({location:{pathname:'/carnavalsradio-limburg'}});
  vm.runInContext(html.slice(start,end),ctx);
  const region=(country,province,carnival=true)=>ctx.radioCarnivalRegion({country,province,carnival});
  assert.equal(region('NL',' Limburg '),'limburg');
  assert.equal(region('NL','Noord-Brabant'),'brabant');
  assert.equal(region('BE','Limburg'),'belgie');
  assert.equal(region('NL','Utrecht'),'');
  assert.equal(region('NL','Limburg',false),'');
  assert.equal(vm.runInContext('radioCarnivalRegionFilter',ctx),'limburg');
});
