const {test, expect} = require('@playwright/test');
const https = require('node:https');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

const ROOT = new URL(process.env.RADIO_TEST_URL || 'http://127.0.0.1:8080');
if (ROOT.protocol !== 'http:' || !['127.0.0.1','localhost','[::1]'].includes(ROOT.hostname)) {
  throw new Error('CMS browser fixtures require an isolated HTTP loopback container');
}
// A real, ephemeral HTTPS loopback server avoids cross-scheme interception
// bugs in WebKit. Only this test file trusts the generated test certificate.
test.use({ignoreHTTPSErrors:true});
const servers = new WeakMap();
function localCertificate() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'radio-cms-tls-'));
  try {
    const key = path.join(dir,'key.pem'), cert = path.join(dir,'cert.pem');
    execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes',
      '-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1',
      '-keyout',key,'-out',cert],{stdio:'ignore'});
    return {key:fs.readFileSync(key),cert:fs.readFileSync(cert)};
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
}
test.afterEach(async ({page})=>{
  const server=servers.get(page);
  if(server) await new Promise(resolve=>{
    server.close(resolve);
    server.closeAllConnections();
  });
});
const station = (id,name,country,logo) => ({
  id,name,country,logo,mark:id.slice(0,2).toUpperCase(),accent:'#215849',
  rgb:'33,88,73',stream:'https://example.invalid/'+id+'.mp3'
});
const BASE = {
  stations:[
    station('npo1','NPO Radio 1','NL','/assets/radio/logos/npo1.png'),
    station('stubru','Studio Brussel','BE','/assets/radio/logos/stubru.png')
  ],
  settings:{defaultStation:'npo1',showThemes:true,christmasEnabled:true}
};

// Actual HTML/JS/CSS from the isolated container, served via an ephemeral
// HTTPS loopback server with a separate in-memory API fixture per test.
// Backend security is tested separately against the real PHP/SQLite HTTP
// endpoint; no production URL or credential is used.
async function fixture(page, {mfa=false,branded=false}={}) {
  const root=branded?new URL(process.env.RADIO_BRAND_TEST_URL || 'http://127.0.0.1:8083'):ROOT;
  if(root.protocol!=='http:' || !['127.0.0.1','localhost','[::1]'].includes(root.hostname)) throw new Error('CMS fixture must use loopback');
  let authenticated=false, revision=1, csrf='fixture-csrf-1', expired=false;
  let catalog=structuredClone(BASE);
  if(branded) catalog.settings.branding={name:'RadioDirect',logo:'/assets/radio/radiodirect-v1/mark.svg'};
  catalog.stations[1].name='Studio Brussel nieuw';
  const snapshots=new Map([[0,structuredClone(BASE)],[1,structuredClone(catalog)]]);
  const cache={revision:0,retention_days:30,max_mb:0,started:1700000000,last_cleanup:null,
    hits:7,downloads:3,failures:1,removed:0,files:3,used_bytes:1500000};
  const security={revision:0,limits:{metadata:180,artwork:60,image:120},
    bounds:{metadata:{min:30,max:180},artwork:{min:10,max:60},image:{min:20,max:120}},
    concurrency:{metadata:4,artwork:3,image:4},policy_mode:'report-only',access_active:true,alerts_configured:true,
    storage:{effective_max_mb:1000,used_bytes:1500000,free_bytes:900000000,reserve_mib:128,image_max_mib:4,image_max_pixels:16000000},
    counters:{metadata_rejected:2,artwork_rejected:1,image_rejected:0,upstream_blocked:1,storage_rejected:0,csp_reports:3,csp_script:2,csp_inline:1}};
  security.runtime={worker_nonroot:true,code_readonly:true,php_version_hidden:true,display_errors_off:true,no_new_privileges:false};
  const auditLog={days:30,revision:0,total:2,rows:[
    {time:1700000000,event:'login_ok',label:'Succesvolle aanmelding',hits:1,sampled:false},
    {time:1700000000,event:'upstream_blocked',label:'Externe verbinding geweigerd',hits:1,sampled:true}
  ]};
  const actions=[];
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const history=()=>[...snapshots.entries()].reverse().map(([r,c])=>({
    revision:r,published_at:r===0?null:1700000000+r,kind:r===0?'baseline':'publish',
    restored_from:null,station_count:c.stations.length,
    visible_count:c.stations.filter(s=>!s.hidden).length
  }));
  const state=()=>({authenticated,csrf,mfaRequired:mfa,...(authenticated?{catalog,revision}:{})});
  const handle = async (request,response) => {
    const url=new URL(request.url,'https://127.0.0.1');
    const reply=(json,status=200)=>{
      response.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
      response.end(JSON.stringify(json));
    };
    if(url.pathname!=='/beheer/api.php'){
      // Exact local paths only. Never fetch the browser's host, scheme or
      // arbitrary URL. Keep the actual PHP page headers, including its CSP.
      const allowed = ['/beheer/','/beheer/index.php','/beheer/beheer.css','/beheer/beheer.js'].includes(url.pathname)
        || /^\/beheer\/assets\/radio\/logos\/(?:themes\/)?[a-zA-Z0-9_-]+\.(?:png|svg)$/.test(url.pathname)
        || ['/beheer/assets/radio/radiodirect-v1/icon-192.png','/beheer/assets/radio/radiodirect-v1/wordmark-light.svg','/beheer/assets/radio/radiodirect-v1/wordmark-dark.svg'].includes(url.pathname);
      if(!allowed || request.method!=='GET') return reply({error:'Not found'},404);
      const target = new URL(root);
      target.pathname=url.pathname;
      target.search='';
      target.hash='';
      const upstream=await fetch(target,{redirect:'error'});
      const headers=Object.fromEntries(upstream.headers);
      for(const key of ['content-length','content-encoding','transfer-encoding','connection']) delete headers[key];
      const bytes=Buffer.from(await upstream.arrayBuffer());
      response.writeHead(upstream.status,headers);
      response.end(bytes);
      return;
    }
    if(request.method==='GET') return reply(state());
    if(request.method!=='POST') return reply({error:'Onbekende methode.'},405);
    const chunks=[];
    for await(const chunk of request) chunks.push(chunk);
    const req=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    actions.push(req.action);
    if(request.headers['x-csrf-token']!==csrf) return reply({error:'Vernieuw de pagina.'},403);
    if(req.action==='login'){
      if(mfa && req.otp!=='123456') return reply({error:'Inloggegevens onjuist.'},401);
      authenticated=true; expired=false; csrf+='-new';
      return reply(state());
    }
    if(expired){authenticated=false; return reply({error:'Log opnieuw in.'},401);}
    if(!authenticated)return reply({error:'Log opnieuw in.'},401);
    if(req.action==='analyticsStatus'){
      if(req.period==='today') return reply({state:'disabled'});
      if(req.period==='90') return reply({state:'unavailable',originTraffic:{state:'ready',requests:42,since:'2026-12-21'}});
      return reply({state:'ready',originTraffic:{state:'ready',requests:14,since:'2026-12-21'},summary:{visitors:7,pageviews:10,visits:8},
        comparison:{visitors:5,pageviews:9,visits:6},active:3,recentListeners:2,
        listening:{plays:5,minutes:12,switches:1,buffers:0,errors:null},
        stations:[{label:'/radio/npo1',name:'NPO Radio 1',count:2}],stationsAttribution:{attributed:2,total:5},
        minutes:[{label:'/radio/npo1',name:'NPO Radio 1',count:8}],minutesAttribution:{attributed:8,total:12},
        regions:[{label:'Nederland landelijk',count:8}],genres:[],events:[],devices:[],sources:[],
        browsers:null,countries:[],pages:[{label:'/radio/npo1',count:7}]});
    }
    if(req.action==='qualityStatus') return reply({state:'ready',runs:[
      {id:42,status:'completed',conclusion:'failure',createdAt:'2026-12-20T20:00:00Z'},
      {id:41,status:'completed',conclusion:'success',createdAt:'2026-12-20T14:00:00Z'}
    ]});
    if(req.action==='auditStatus') return reply(auditLog);
    if(req.action==='saveAudit'){
      if(req.revision!==auditLog.revision) return reply({error:'Versieconflict'},409);
      Object.assign(auditLog,{days:req.days,revision:auditLog.revision+1});
      return reply(auditLog);
    }
    if(req.action==='securityStatus') return reply(security);
    if(req.action==='saveSecurity'){
      if(req.revision!==security.revision) return reply({error:'Versieconflict'},409);
      Object.assign(security,{revision:security.revision+1,limits:req.limits});
      return reply(security);
    }
    if(req.action==='cacheStatus') return reply(cache);
    if(req.action==='saveCache'){
      if(req.revision!==cache.revision) return reply({error:'Versieconflict'},409);
      Object.assign(cache,{revision:cache.revision+1,retention_days:req.days,max_mb:req.maxMb});
      return reply(cache);
    }
    if(req.action==='history')return reply({revision,history:history()});
    if(req.action==='seoAudit'){
      const published=req.scope==='published';
      const draft=published?catalog:req.catalog;
      const origin=draft.settings.branding?.publicOrigin||'https://radio.holox.nl';
      const rows=draft.stations.filter(s=>!s.hidden).map(s=>({
        path:'/radio/'+s.id,label:s.name,stationId:s.id,title:s.seoTitle||s.name+' live luisteren | radio.',
        description:s.seoDescription||'Fixture description',canonical:origin+'/radio/'+s.id,
        issues:s.id==='stubru'?['Aanvullende zendertekst ontbreekt']:[],editorial:s.id!=='stubru',logo:'local',stream:'untested'
      }));
      rows.push({path:'/',label:'Alle radiozenders',stationId:null,title:'Home',description:'Fixture home',canonical:origin+'/',issues:[]});
      rows.push({path:'/carnavalsradio',label:'Carnavalsradio',stationId:null,title:'Carnavalsradio',description:'Fixture Carnaval',canonical:origin+'/carnavalsradio',stationCount:0,issues:[]});
      return reply({rows,inactive:[],stationCount:rows.length-2,categoryCount:2,scope:published?'published':'draft',...(published?{revision,indexable:!!draft.settings.branding?.indexable}:{})});
    }
    if(req.action==='publish'||req.action==='restore'){
      if(req.revision!==revision)return reply({error:'Een andere sessie heeft wijzigingen gepubliceerd. Herlaad voordat je opnieuw bewerkt.'},409);
      catalog=structuredClone(req.action==='restore'?snapshots.get(req.sourceRevision):req.catalog);
      snapshots.set(++revision,structuredClone(catalog));
      return reply({revision,catalog});
    }
    if(req.action==='logout'||req.action==='revokeSessions'){authenticated=false; return reply({ok:true});}
    return reply({error:'Onbekende actie.'},400);
  };
  const server=https.createServer(localCertificate(),(request,response)=>{
    handle(request,response).catch(error=>{
      errors.push('CMS fixture: '+error.message);
      if(!response.headersSent) response.writeHead(500);
      response.end();
    });
  });
  servers.set(page,server);
  await new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(0,'127.0.0.1',resolve);
  });
  const origin='https://127.0.0.1:'+server.address().port;
  const response=await page.goto(origin+'/beheer/');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-security-policy']).toContain("default-src 'none'");
  expect(new URL(page.url()).origin).toBe(origin);
  // The new markup must never reuse the unversioned assets from an older deployment.
  await expect(page.locator('script[src^="beheer.js"]')).toHaveAttribute('src', /^beheer\.js\?v=[a-f0-9]{64}$/);
  await expect(page.locator('link[href^="beheer.css"]')).toHaveAttribute('href', /^beheer\.css\?v=[a-f0-9]{64}$/);
  await expect(page.locator('#login')).toBeVisible();
  await expect(page.locator('#workspace')).toBeHidden();
  if(branded) {
    await expect(page.locator('html')).toHaveAttribute('data-radio-brand','radiodirect');
    await expect(page.locator('#cmsBrandMark')).toBeVisible();
    await expect(page.locator('#cmsBrandName')).toBeHidden();
    for(const [scheme,bg,button] of [['light','rgb(245, 247, 250)','rgb(0, 105, 181)'],['dark','rgb(8, 21, 37)','rgb(0, 180, 255)']]){
      await page.emulateMedia({colorScheme:scheme});
      await expect(page.locator('body')).toHaveCSS('background-color',bg);
      await expect(page.locator('#login button')).toHaveCSS('background-color',button);
      await expect(page.locator('#cmsBrandMark img:visible')).toHaveAttribute('src','/beheer/assets/radio/radiodirect-v1/wordmark-'+scheme+'.svg');
    }
  }
  await page.locator('#login input[name=password]').fill('fixture-only-password');
  if(mfa) {
    await expect(page.locator('#login input[name=otp]')).toBeVisible();
    await page.locator('#login input[name=otp]').fill('123456');
  }
  await page.getByRole('button',{name:'Inloggen',exact:true}).click();
  await expect(page.locator('#workspace')).toBeVisible();
  return {actions,errors,expire:()=>{expired=true;},externalPublish:()=>{
    snapshots.set(++revision,structuredClone(catalog));
  }};
}

test('CMS editor links validation errors to the field and retains the draft',async({page})=>{
  const f=await fixture(page);
  const stream=page.locator('#editor [name=stream]');
  const original=await stream.inputValue();
  const advanced=page.locator('#editor [name=advanced]');
  const originalJson=await advanced.inputValue();
  await stream.fill('http://example.invalid/radio');
  await page.locator('#publish').click();
  await expect(stream).toBeFocused();
  await expect(stream).toHaveAttribute('aria-invalid','true');
  await expect(stream).toHaveAttribute('aria-describedby','editor-error-stream');
  await expect(page.locator('#editor-error-stream')).toHaveText('Gebruik een HTTPS-stream.');
  expect(f.actions).not.toContain('publish');
  await stream.fill(original);
  await expect(stream).not.toHaveAttribute('aria-invalid','true');
  const summary=advanced.locator('xpath=ancestor::details').locator('summary');
  await summary.click();
  await advanced.fill('{');
  await summary.click();
  await page.getByRole('link',{name:'Merk en domein',exact:true}).click();
  await page.locator('#publish').click();
  await expect(advanced).toBeVisible();
  await expect(advanced).toBeFocused();
  await expect(advanced).toHaveAttribute('aria-describedby','editor-error-advanced');
  await expect(page.locator('#editor-error-advanced')).toContainText('geldige JSON');
  await expect(advanced).toHaveValue('{');
  expect(f.actions).not.toContain('publish');
  await advanced.fill(originalJson);
  await expect(page.locator('#editor-error-advanced')).toHaveCount(0);
  await page.locator('#publish').click();
  await expect(page.locator('#publish')).toBeDisabled();
  expect(f.actions.filter(a=>a==='publish')).toHaveLength(1);
});

test('CMS field borders meet non-text contrast in both palettes and themes',async({page})=>{
  await fixture(page);
  for(const branded of [false,true]){
    await page.evaluate(branded=>{
      if(branded) document.documentElement.dataset.radioBrand='radiodirect';
      else delete document.documentElement.dataset.radioBrand;
    },branded);
    for(const colorScheme of ['light','dark']){
      await page.emulateMedia({colorScheme});
      const ratios=await page.locator('#editor [name=stream]').evaluate(input=>{
        const luminance=color=>{
          const rgb=color.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
          return rgb[0]*0.2126+rgb[1]*0.7152+rgb[2]*0.0722;
        };
        const style=getComputedStyle(input),line=luminance(style.borderTopColor);
        return [style.backgroundColor,getComputedStyle(input.closest('section')).backgroundColor].map(bg=>{
          const l=luminance(bg);return (Math.max(l,line)+0.05)/(Math.min(l,line)+0.05);
        });
      });
      for(const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(3);
    }
  }
});

test('CMS publication panel distinguishes public drafts from direct server settings',async({page},info)=>{
  const f=await fixture(page);
  const panel=page.locator('#publicationPanel');
  const publish=page.locator('#publish');
  const name=page.locator('#editor input[name=name]');
  await expect(panel).toHaveAttribute('data-state','published');
  await expect(publish).toBeDisabled();
  await name.fill('Mijn concept');
  await expect(panel).toHaveAttribute('data-state','draft');
  await expect(page.locator('#publicationHint')).toContainText('versie 1');
  for(const tab of ['Cachestatistieken','Beveiliging']){
    await page.getByRole('link',{name:tab,exact:true}).click();
    await expect(page.locator('#publicationHint')).toContainText('afzonderlijke opslaanknoppen');
    await expect(panel).toHaveAttribute('data-state','draft');
    await expect(publish).toBeEnabled();
  }
  await page.getByRole('link',{name:'Gebruikersmenu',exact:true}).click();
  await expect(page.locator('#menuOptions fieldset')).toHaveCount(3);
  await expect(page.locator('#menuOptions input')).toHaveCount(12);
  await expect(page.locator('#publicationHint')).toContainText('nog niet live');
  await page.getByRole('link',{name:'Zenders',exact:true}).click();
  await expect(name).toHaveValue('Mijn concept');
  for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:900});
    for(const colorScheme of ['light','dark']){
      await page.emulateMedia({colorScheme});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
      for(const field of await page.locator('#editor input:not([type=checkbox]):visible,#editor select:visible').all()){
        // Firefox can quantize a 44px CSS box to 43.9998779px.
        // Verify the exact CSS minimum as well as the rendered hit area.
        const minHeight=await field.evaluate(el=>parseFloat(getComputedStyle(el).minHeight));
        expect(minHeight).toBeGreaterThanOrEqual(44);
        expect((await field.boundingBox()).height).toBeGreaterThanOrEqual(44-0.01);
      }
      await info.attach('cms-editor-'+width+'-'+colorScheme,{body:await page.screenshot({fullPage:true,animations:'disabled'}),contentType:'image/png'});
    }
  }
  await publish.click();
  await expect(panel).toHaveAttribute('data-state','published');
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  await expect(publish).toBeDisabled();
  expect(f.actions.filter(a=>a==='publish')).toHaveLength(1);
  expect(f.errors).toEqual([]);
});

test('CMS stream test feedback is local and clears on station change',async({page})=>{
  const f=await fixture(page);
  const stream=page.locator('#editor [name=stream]');
  const original=await stream.inputValue();
  await stream.fill('http://example.invalid/radio');
  await page.locator('#preview').click();
  await expect(page.locator('#streamFeedback')).toContainText('Stream kon niet');
  await expect(page.locator('#streamFeedback')).toHaveAttribute('data-error','true');
  await expect(page.locator('#audio')).toBeHidden();
  await stream.fill(original);
  await page.locator('#filter').fill('Studio');
  await page.locator('#list button').click();
  await expect(page.locator('#streamFeedback')).toHaveText('');
  expect(f.actions).not.toContain('publish');
});

test('CMS narrow navigation keeps full labels and editor heading follows draft name',async({page},info)=>{
  const f=await fixture(page);
  await page.setViewportSize({width:320,height:844});
  const nav=page.locator('#beheerMenu');
  expect(await nav.evaluate(el=>getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length)).toBe(1);
  for(const link of await nav.locator('a').all()){
    expect(await link.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(43.99);
  }
  const name=page.locator('#editor input[name=name]');
  await name.fill('Mijn nieuwe zendernaam');
  await expect(page.locator('#editorTitle')).toHaveText('Mijn nieuwe zendernaam');
  await expect(name).toBeFocused();
  await expect(page.locator('#publication')).toHaveText('Ongepubliceerde wijzigingen');
  await name.fill('');
  await expect(page.locator('#editorTitle')).toHaveText('Nieuwe zender');
  await name.fill('Mijn nieuwe zendernaam');
  await page.getByRole('link',{name:'Gebruikersmenu',exact:true}).click();
  await page.getByRole('link',{name:'Zenders',exact:true}).click();
  await expect(page.locator('#editorTitle')).toHaveText('Mijn nieuwe zendernaam');
  await expect(name).toHaveValue('Mijn nieuwe zendernaam');
  for(const colorScheme of ['light','dark']){
    await page.emulateMedia({colorScheme});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
    await info.attach('cms-narrow-nav-'+colorScheme,{body:await page.screenshot({fullPage:true,animations:'disabled'}),contentType:'image/png'});
  }
  await page.setViewportSize({width:390,height:844});
  expect(await nav.evaluate(el=>getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length)).toBe(2);
  expect(f.actions).not.toContain('publish');
  expect(f.errors).toEqual([]);
});

test('CMS keyboard station selection retains focus after the list is rebuilt',async({page})=>{
  const f=await fixture(page);
  await page.locator('#filter').fill('  Studio  ');
  const station=page.locator('#list button');
  await expect(station).toHaveCount(1);
  await station.focus();
  await page.keyboard.press('Enter');
  await expect(station).toHaveAttribute('aria-current','true');
  await expect(station).toBeFocused();
  await expect(page.locator('#editorTitle')).toHaveText('Studio Brussel nieuw');
  expect(f.actions).not.toContain('publish');
});

test('CMS history restores only after confirmation and preserves a cancelled draft',async({page},info)=>{
  const f=await fixture(page);
  await expect(page.locator('#listCount')).toHaveText('2 van 2 zenders');
  await expect(page.locator('#list .list-logo img').first()).toHaveAttribute('src','/beheer/assets/radio/logos/npo1.png');
  await expect.poll(()=>page.locator('#list .list-logo img').first().evaluate(img=>img.complete && img.naturalWidth>0)).toBe(true);
  await page.locator('#filter').fill('Studio');
  await expect(page.locator('#listCount')).toHaveText('1 van 2 zenders');
  await page.locator('#list button').click();
  await expect(page.locator('#editorTitle')).toHaveText('Studio Brussel nieuw');
  await page.locator('#editor input[name=name]').fill('Mijn concept');
  await page.locator('#historyToggle').click();
  await expect(page.getByRole('button',{name:'Actuele versie 1'})).toBeDisabled();
  const restore=page.getByRole('button',{name:'Herstel versie 0',exact:true});
  await expect(restore).toBeVisible();
  page.once('dialog',async dialog=>{
    expect(dialog.message()).toContain('ongepubliceerde wijzigingen');
    await dialog.dismiss();
  });
  await restore.click();
  await expect(page.locator('#editor input[name=name]')).toHaveValue('Mijn concept');
  expect(f.actions.filter(a=>a==='restore')).toHaveLength(0);
  page.once('dialog',dialog=>dialog.accept());
  await restore.click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  await expect(page.locator('#editor input[name=name]')).toHaveValue('Studio Brussel');
  await expect(page.getByRole('button',{name:'Actuele versie 2'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Herstel versie 1',exact:true})).toBeEnabled();
  await expect(page.locator('#publish')).toBeDisabled();
  expect(f.actions.filter(a=>a==='restore')).toHaveLength(1);
  await page.setViewportSize({width:320,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await info.attach('cms-history-320',{body:await page.screenshot({fullPage:true,animations:'disabled'}),contentType:'image/png'});
  expect(f.errors).toEqual([]);
});

test('CMS login always uses published RadioDirect identity, even after a draft preview',async({page})=>{
  await page.setViewportSize({width:320,height:844});
  const f=await fixture(page,{branded:true,mfa:true});
  await expect(page.locator('html')).toHaveAttribute('data-radio-brand','radiodirect');
  await page.getByRole('link',{name:'Merk en domein',exact:true}).click();
  await page.getByText('Merk en publicatie',{exact:true}).click();
  const name=page.locator('[data-brand-field="name"]');
  await name.fill('Conceptmerk');
  await expect(page.locator('#cmsBrandName')).toHaveText('Conceptmerk');
  f.expire();
  await page.locator('#publish').click();
  await expect(page.locator('#login')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-radio-brand','radiodirect');
  await expect(page.locator('#cmsBrandMark')).toBeVisible();
  await expect(page.locator('#login input[name=otp]')).toBeVisible();
  await page.locator('#login input[name=password]').fill('fixture-only-password');
  await page.locator('#login input[name=otp]').fill('123456');
  await page.getByRole('button',{name:'Inloggen',exact:true}).click();
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(name).toHaveValue('Conceptmerk');
  await expect(page.locator('#cmsBrandName')).toHaveText('Conceptmerk');
  await expect(page.locator('#publication')).toHaveText('Ongepubliceerde wijzigingen');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  expect(f.errors).toEqual([]);
});

test('CMS session expiry and publication conflicts retain unpublished edits',async({page})=>{
  const f=await fixture(page);
  const name=page.locator('#editor input[name=name]');
  await name.fill('Onafhankelijk concept');
  f.expire();
  await page.locator('#publish').click();
  await expect(page.locator('#login')).toBeVisible();
  await expect(page.locator('#workspace')).toBeHidden();
  await page.locator('#login input[name=password]').fill('fixture-only-password');
  await page.getByRole('button',{name:'Inloggen',exact:true}).click();
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(name).toHaveValue('Onafhankelijk concept');
  f.externalPublish();
  await page.locator('#publish').click();
  await expect(page.locator('#status')).toContainText('Een andere sessie');
  await expect(name).toHaveValue('Onafhankelijk concept');
  await expect(page.locator('#publication')).toHaveText('Ongepubliceerde wijzigingen');
  await page.locator('#historyToggle').click();
  await expect(page.locator('#historyStatus')).toContainText('nieuwere publicatie');
  await expect(page.getByRole('button',{name:'Herstel versie 0',exact:true})).toBeDisabled();
  expect(f.errors).toEqual([]);
});

test('CMS global Christmas toggle publishes independently of theme preference',async({page})=>{
  const f=await fixture(page);
  await page.getByRole('link',{name:'Spelerinstellingen',exact:true}).click();
  await expect(page.locator('#christmasEnabled')).toBeChecked();
  await expect(page.locator('#themes')).toBeChecked();
  await page.locator('#christmasEnabled').uncheck();
  await expect(page.locator('#publication')).toHaveText('Ongepubliceerde wijzigingen');
  await expect(page.locator('#themes')).toBeChecked();
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  await expect(page.locator('#christmasEnabled')).not.toBeChecked();
  await expect(page.locator('#themes')).toBeChecked();
  expect(f.actions.filter(a=>a==='publish')).toHaveLength(1);
  expect(f.errors).toEqual([]);
});


test('CMS schedules Christmas, rejects reversed dates and retains manual override',async({page})=>{
  const f=await fixture(page);
  await page.getByRole('link',{name:'Spelerinstellingen',exact:true}).click();
  await expect(page.locator('#christmasScheduleEnabled')).not.toBeChecked();
  await expect(page.locator('#christmasScheduleDates')).toBeHidden();
  await page.locator('#christmasScheduleEnabled').check();
  await expect(page.locator('#christmasScheduleDates')).toBeVisible();
  await page.locator('#christmasScheduleStart').fill('2027-11-15');
  await page.locator('#christmasScheduleEnd').fill('2027-11-14');
  await page.locator('#publish').click();
  await expect(page.locator('#status')).toContainText('geldige begin- en einddatums');
  expect(f.actions.filter(a=>a==='publish')).toHaveLength(0);
  await page.locator('#christmasScheduleEnd').fill('2028-01-06');
  await page.locator('#christmasEnabled').uncheck();
  await expect(page.locator('#christmasScheduleStatus')).toContainText('Uitgeschakeld');
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  await expect(page.locator('#christmasScheduleStart')).toHaveValue('2027-11-15');
  await expect(page.locator('#christmasScheduleEnd')).toHaveValue('2028-01-06');
  await expect(page.locator('#christmasScheduleEnabled')).toBeChecked();
  await expect(page.locator('#christmasEnabled')).not.toBeChecked();
  await page.locator('#christmasScheduleEnabled').uncheck();
  await expect(page.locator('#christmasScheduleDates')).toBeHidden();
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 3');
  await expect(page.locator('#christmasEnabled')).not.toBeChecked();
  expect(f.errors).toEqual([]);
});

test('CMS SEO text is published and retained across station changes',async({page})=>{
  const f=await fixture(page);
  await page.getByRole('link',{name:'SEO',exact:true}).click();
  const title=page.locator('[data-seo-path="/"][data-seo-field="title"]');
  await title.locator('xpath=ancestor::details').locator('summary').click();
  await page.setViewportSize({width:320,height:844});
  await expect(title).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await title.fill('Online radio test');
  await expect(page.locator('#publication')).toHaveText('Ongepubliceerde wijzigingen');
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  await expect(title).toHaveValue('Online radio test');
  await expect(page.locator('#publish')).toBeDisabled();
  expect(f.errors).toEqual([]);
});

test('CMS station SEO description survives publication',async({page})=>{
  const f=await fixture(page);
  const input=page.locator('textarea[name="seoText"]');
  await input.locator('xpath=ancestor::details').locator('summary').click();
  await input.fill('Feitelijke beschrijving van de testzender.');
  await page.locator('[name="seoTitle"]').fill('Mijn zender | {brand}');
  await page.locator('[name="seoDescription"]').fill('Luister naar mijn zender.');
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  await expect(input).toHaveValue('Feitelijke beschrijving van de testzender.');
  await expect(page.locator('[name="seoTitle"]')).toHaveValue('Mijn zender | {brand}');
  await expect(page.locator('[name="seoDescription"]')).toHaveValue('Luister naar mijn zender.');
  await page.getByRole('link',{name:'SEO',exact:true}).click();
  await page.getByText('SEO-overzicht',{exact:true}).click();
  await expect(page.locator('#seoOverview')).toContainText('openbare zenderpagina’s met automatische SEO');
  await expect(page.locator('#seoWarnings')).not.toBeEmpty();
  expect(f.errors).toEqual([]);
});
test('CMS renderer audit filters draft rows and opens the correct station without publishing',async({page})=>{
  const f=await fixture(page);
  await page.setViewportSize({width:320,height:844});
  await page.getByRole('link',{name:'SEO',exact:true}).click();
  await page.getByText('SEO-overzicht',{exact:true}).click();
  await page.locator('#seoAuditRun').click();
  await expect(page.locator('#seoAuditStatus')).toContainText('2 zenderpagina’s, 2 categorieën');
  await expect(page.locator('#seoAuditList .seo-audit-row')).toHaveCount(1);
  await expect(page.locator('#seoAuditList')).toContainText('Studio Brussel nieuw');
  await expect(page.locator('#seoAuditList')).toContainText('Stream nog niet getest');
  await page.locator('#seoAuditIssues').uncheck();
  await expect(page.locator('#seoAuditList .seo-audit-row')).toHaveCount(4);
  await expect(page.locator('#seoAuditList')).toContainText('Carnavalsradio');
  await page.locator('#seoAuditSearch').fill('/radio/stubru');
  await expect(page.locator('#seoAuditList .seo-audit-row')).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await page.locator('#seoAuditList').getByRole('button',{name:'Bewerken'}).click();
  await expect(page.locator('#editorTitle')).toHaveText('Studio Brussel nieuw');
  await expect(page.locator('[name="seoText"]')).toBeVisible();
  expect(f.actions).toContain('seoAudit');
  expect(f.actions).not.toContain('publish');
  expect(f.errors).toEqual([]);
});

test('CMS genre assignments survive publication',async({page})=>{
  const f=await fixture(page);
  const section=page.locator('#stationGenres');
  await section.locator('summary').click();
  const rock=section.locator('[data-genre="rock-radio"]');
  const dance=section.locator('[data-genre="dance-radio"]');
  await rock.check();
  await dance.check();
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  await expect(rock).toBeChecked();
  await expect(dance).toBeChecked();
  expect(f.errors).toEqual([]);
});
test('CMS brand settings publish together and fit the mobile screen',async({page})=>{
  const f=await fixture(page);
  await page.setViewportSize({width:320,height:844});
  await page.getByRole('link',{name:'Merk en domein',exact:true}).click();
  const section=page.locator('#brandSettings');
  await section.locator('details').first().locator('summary').click();
  const name=section.locator('[data-brand-field="name"]');
  const domain=section.locator('[data-brand-field="publicOrigin"]');
  const indexable=section.locator('[data-brand-field="indexable"]');
  await expect(name).toHaveValue('radio.');
  await expect(indexable).not.toBeChecked();
  await name.fill('Mijn radio');
  await domain.fill('https://radio.example.test');
  await indexable.check();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  await expect(name).toHaveValue('Mijn radio');
  await expect(domain).toHaveValue('https://radio.example.test');
  await expect(indexable).toBeChecked();
  expect(f.errors).toEqual([]);
});

test('RadioDirect preset previews the mark and preserves domain and privacy settings until explicit publication',async({page})=>{
  const f=await fixture(page);
  await page.setViewportSize({width:320,height:844});
  await page.getByRole('link',{name:'Merk en domein',exact:true}).click();
  const section=page.locator('#brandSettings');
  await expect(section.locator('.rd-preview')).toHaveCount(2);
  for(const theme of ['light','dark']){
    const logo=section.locator('.rd-preview.rd-'+theme+' img');
    await expect(logo).toHaveAttribute('src','/beheer/assets/radio/radiodirect-v1/wordmark-'+theme+'.svg');
    await expect(logo).toHaveAttribute('alt','RadioDirect');
    // WebKit can report rendered SVG dimensions rather than the authored viewport.
    // Check decoded artwork and its actual layout; the HTTP suite checks exact SVG dimensions.
    await expect.poll(()=>logo.evaluate(async img=>{
      if(!img.complete||!img.naturalWidth||!img.naturalHeight) return false;
      try { await img.decode(); } catch { return false; }
      const {width,height}=img.getBoundingClientRect();
      return width>0&&height>0&&Math.abs(height-width*40/190)<=1;
    })).toBe(true);
  }
  await expect(section.locator('.rd-icon-preview img')).toBeVisible();
  await expect.poll(()=>section.locator('.rd-icon-preview img').evaluate(img=>img.naturalWidth)).toBe(192);
  const domain=section.locator('[data-brand-field="publicOrigin"]');
  const indexable=section.locator('[data-brand-field="indexable"]');
  await section.locator('details').first().locator('summary').click();
  await domain.fill('https://radio.example.test');
  await indexable.check();
  await section.locator('#privacySettings summary').click();
  const contact=section.locator('[data-brand-field="privacyContact"]');
  await contact.fill('contact@example.test');
  page.once('dialog',dialog=>dialog.dismiss());
  await page.locator('#rdPresetApply').click();
  await expect(section.locator('[data-brand-field="name"]')).toHaveValue('radio.');
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#rdPresetApply').click();
  await expect(section.locator('[data-brand-field="name"]')).toHaveValue('RadioDirect');
  await expect(domain).toHaveValue('https://radio.example.test');
  await expect(indexable).toBeChecked();
  await expect(contact).toHaveValue('contact@example.test');
  await expect(page.locator('#publication')).toHaveText('Ongepubliceerde wijzigingen');
  await expect(page.locator('#cmsBrandMark')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-radio-brand','radiodirect');
  for(const [scheme,bg,ink] of [['light','rgb(245, 247, 250)','rgb(255, 255, 255)'],['dark','rgb(8, 21, 37)','rgb(11, 31, 59)']]){
    await page.emulateMedia({colorScheme:scheme});
    await expect(page.locator('body')).toHaveCSS('background-color',bg);
    await expect(page.locator('#publish')).toHaveCSS('color',ink);
    const logo=page.locator('#cmsBrandMark img:visible');
    await expect(logo).toHaveCount(1);
    await expect(logo).toHaveAttribute('src','/beheer/assets/radio/radiodirect-v1/wordmark-'+scheme+'.svg');
    // WebKit can report rendered SVG dimensions rather than the authored viewport.
    // Check decoded artwork and its actual layout; the HTTP suite checks exact SVG dimensions.
    await expect.poll(()=>logo.evaluate(async img=>{
      if(!img.complete||!img.naturalWidth||!img.naturalHeight) return false;
      try { await img.decode(); } catch { return false; }
      const {width,height}=img.getBoundingClientRect();
      return width>0&&height>0&&Math.abs(height-width*40/190)<=1;
    })).toBe(true);
    await expect(page.locator('#cmsBrandName')).toBeHidden();
  }
  expect(f.actions).not.toContain('publish');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  await expect(section.locator('[data-brand-field="icon192"]')).toHaveValue('/assets/radio/radiodirect-v1/icon-192.png');
  await expect(page.locator('#rdPresetStatus')).toBeEmpty();
  expect(f.errors).toEqual([]);
});

test('CMS privacy details are optional, editable and persist with publication',async({page})=>{
  const f=await fixture(page);
  await page.setViewportSize({width:320,height:844});
  await page.getByRole('link',{name:'Merk en domein',exact:true}).click();
  const section=page.locator('#privacySettings');
  await section.locator('summary').click();
  await expect(page.locator('#privacyReadiness')).toHaveText('Nog 5 van de vijf velden invullen vóór livegang.');
  const fields={
    privacyController:'Testorganisatie',
    privacyContact:'privacy@example.test',
    privacyLogs:'Technische logs',
    privacyRetention:'14 dagen',
    privacyDetails:'Testinformatie'
  };
  for (const [key,value] of Object.entries(fields))
    await section.locator('[data-brand-field="'+key+'"]').fill(value);
  await expect(page.locator('#privacyReadiness')).toHaveText('Alle vijf velden ingevuld. Controleer de inhoud vóór livegang.');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  await section.locator('summary').evaluate(node=>{if(!node.parentElement.open)node.click();});
  for (const [key,value] of Object.entries(fields))
    await expect(section.locator('[data-brand-field="'+key+'"]')).toHaveValue(value);
  expect(f.errors).toEqual([]);
});

test('CMS shows cache use and saves policy independently of a station draft',async({page})=>{
  const f=await fixture(page);
  await page.locator('#editor input[name=name]').fill('Mijn zenderconcept');
  await page.getByRole('link',{name:'Cachestatistieken'}).click();
  await expect(page.locator('[data-cache-stat=hit_rate]')).toHaveText('70%');
  await expect(page.locator('[data-cache-stat=used_bytes]')).toHaveText('1,5 MB');
  await expect(page.locator('[data-cache-stat=hits]')).toHaveText('7');
  await page.locator('#cacheDays').fill('45');
  await page.locator('#cacheLimit').fill('512');
  await page.getByRole('button',{name:'Cache-instellingen opslaan'}).click();
  await expect(page.locator('#cacheFeedback')).toContainText('Opgeslagen');
  await page.locator('#cacheRefresh').click();
  await expect(page.locator('#cacheRefresh')).toBeEnabled();
  await expect(page.locator('#cacheDays')).toHaveValue('45');
  await expect(page.locator('#cacheLimit')).toHaveValue('512');
  await expect(page.locator('#publication')).toHaveText('Ongepubliceerde wijzigingen');
  await page.goBack();
  await expect(page.getByRole('link',{name:'Zenders',exact:true})).toHaveAttribute('aria-current','page');
  await expect(page.locator('#editor input[name=name]')).toBeVisible();
  await expect(page.locator('#editor input[name=name]')).toHaveValue('Mijn zenderconcept');
  expect(f.actions).not.toContain('publish');
  expect(f.errors).toEqual([]);
});

test('CMS all-session revocation requires confirmation and returns to login',async({page})=>{
  const f=await fixture(page);
  await page.getByRole('link',{name:'Beveiliging',exact:true}).click();
  await expect(page.locator('#securityAccess')).toContainText('Actief');
  await expect(page.locator('#securityAlerts')).toContainText('Geconfigureerd');
  page.once('dialog',dialog=>dialog.dismiss());
  await page.locator('#revokeSessions').click();
  expect(f.actions).not.toContain('revokeSessions');
  await expect(page.locator('#workspace')).toBeVisible();
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#revokeSessions').click();
  await expect(page.locator('#login')).toBeVisible();
  await expect(page.locator('#workspace')).toBeHidden();
  expect(f.actions.filter(a=>a==='revokeSessions')).toHaveLength(1);
  expect(f.errors).toEqual([]);
});

test('CMS security settings are independent of station publication',async({page})=>{
  const f=await fixture(page);
  await page.setViewportSize({width:320,height:844});
  await page.locator('#editor input[name=name]').fill('Mijn zenderconcept');
  await page.getByRole('link',{name:'Beveiliging',exact:true}).click();
  const field=page.locator('[data-security-limit=metadata]');
  await expect(field).toHaveValue('180');
  await expect(field).toHaveAttribute('min','30');
  await expect(field).toHaveAttribute('max','180');
  await expect(page.locator('#securityCsp')).toContainText('Report-Only');
  await expect(page.locator('[data-security-counter=csp_reports]')).toHaveText('3');
  await expect(page.locator('[data-security-counter=csp_script]')).toHaveText('2');
  await expect(page.locator('[data-security-counter=csp_inline]')).toHaveText('1');
  await field.fill('120');
  await page.getByRole('button',{name:'Beveiligingsinstellingen opslaan'}).click();
  await expect(page.locator('#securityFeedback')).toContainText('Opgeslagen');
  await page.locator('#securityRefresh').click();
  await expect(field).toBeEnabled();
  await expect(field).toHaveValue('120');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await page.getByRole('link',{name:'Zenders',exact:true}).click();
  await expect(page.locator('#editor input[name=name]')).toHaveValue('Mijn zenderconcept');
  expect(f.actions).not.toContain('publish');
  expect(f.errors).toEqual([]);
});

test('beheer menu opens only the selected section and restores deep links',async({page},info)=>{
  const f=await fixture(page);
  await page.setViewportSize({width:320,height:844});
  const nav=page.getByRole('navigation',{name:'Beheermenu'});
  for(const link of await nav.getByRole('link').all()){
    await link.click();
    await expect(link).toHaveAttribute('aria-current','page');
    await expect(page.locator('[data-view]:visible')).toHaveCount(1);
    const hash=await link.getAttribute('href');
    await expect(page.locator('[data-view="'+hash.slice(1)+'"]')).toBeVisible();
  }
  await nav.getByRole('link',{name:'Cachestatistieken'}).click();
  await page.reload();
  await expect(page.locator('[data-cache-stat=hits]')).toHaveText('7');
  await expect(page.locator('[data-view=statistieken]')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await info.attach('cms-cache-menu-320',{body:await page.screenshot({fullPage:true}),contentType:'image/png'});
  expect(f.errors).toEqual([]);
});


test('CMS MFA login displays and submits the authenticator code',async({page})=>{
  const f=await fixture(page,{mfa:true});
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(page.locator('#login')).toBeHidden();
  expect(f.errors).toEqual([]);
});


test('CMS displays runtime controls and saves log retention independently',async({page})=>{
  const f=await fixture(page);
  await page.setViewportSize({width:320,height:844});
  await page.locator('#editor input[name=name]').fill('Mijn zenderconcept');
  await page.getByRole('link',{name:'Beveiliging',exact:true}).click();
  await expect(page.locator('[data-security-runtime=worker_nonroot]')).toHaveText('Actief');
  await expect(page.locator('[data-security-runtime=no_new_privileges]')).toHaveText('Niet actief');
  await expect(page.locator('#auditRows')).toContainText('Succesvolle aanmelding');
  await expect(page.locator('#auditRows')).toContainText('Waargenomen');
  await expect(page.locator('#auditDays')).toHaveValue('30');
  await page.locator('#auditDays').fill('14');
  await page.getByRole('button',{name:'Bewaartermijn opslaan'}).click();
  await expect(page.locator('#auditFeedback')).toContainText('Bewaartermijn opgeslagen');
  await page.locator('#auditRefresh').click();
  await expect(page.locator('#auditDays')).toBeEnabled();
  await expect(page.locator('#auditDays')).toHaveValue('14');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await page.getByRole('link',{name:'Zenders',exact:true}).click();
  await expect(page.locator('#editor input[name=name]')).toHaveValue('Mijn zenderconcept');
  expect(f.actions).not.toContain('publish');
  expect(f.errors).toEqual([]);
});

test('CMS quality view links observations without changing the catalog',async({page})=>{
  const f=await fixture(page);
  await page.getByRole('link',{name:'Zenderkwaliteit',exact:true}).click();
  await expect(page.locator('#qualityRuns')).toBeVisible();
  await expect(page.locator('#qualityRuns')).toContainText('Afwijkingen of meetfout');
  await expect(page.locator('#qualityRuns a').first()).toHaveAttribute('href','https://github.com/pjaminon-bit/radio/actions/runs/42');
  await expect(page.locator('#qualityRuns')).toContainText('Geen herhaalde technische afwijking gemeld');
  await page.locator('#qualityRefresh').click();
  await expect(page.locator('#qualityRefresh')).toBeEnabled();
  expect(f.actions).not.toContain('publish');
  expect(f.errors).toEqual([]);
});

test('CMS analytics separates listening, partial attribution and unavailable statistics',async({page})=>{
  const f=await fixture(page);
  await page.setViewportSize({width:320,height:844});
  await page.locator('#editor input[name=name]').fill('Mijn zenderconcept');
  await page.getByRole('link',{name:'Statistieken',exact:true}).click();
  await expect(page.locator('#analyticsResults')).toBeVisible();
  await expect(page.locator('#analyticsOriginTraffic')).toBeVisible();
  await expect(page.locator('#analyticsOriginTrafficTotals dd')).toHaveText('14');
  await expect(page.locator('#analyticsSummary')).toContainText('Recent gemeten luisteraars (5 min)');
  await expect(page.locator('#analyticsSummary dd').last()).toHaveText('2');
  await expect(page.locator('#analyticsListening')).toContainText('Gemeten zenderwissels');
  await expect(page.locator('#analyticsStationsCoverage')).toContainText('2 van 5');
  await expect(page.locator('#analyticsStations dt')).toHaveText('NPO Radio 1');
  await expect(page.locator('#analyticsMinutes dt')).toHaveText('NPO Radio 1');
  await expect(page.locator('#publicationHint')).toContainText('alleen-lezen');
  await expect(page.locator('#analyticsMinutesCoverage')).toContainText('8 van 12');
  await expect(page.locator('#analyticsBrowsers')).toContainText('Niet beschikbaar');
  await expect(page.locator('#analyticsGenres')).toContainText('Geen gegevens');
  await expect(page.locator('#analyticsRegions')).toContainText('Nederland landelijk');
  await page.locator('#analyticsPeriod').selectOption('today');
  await expect(page.locator('#analyticsFeedback')).toContainText('nog niet geactiveerd');
  await expect(page.locator('#analyticsResults')).toBeHidden();
  await page.locator('#analyticsPeriod').selectOption('90');
  await expect(page.locator('#analyticsFeedback')).toContainText('niet bereikbaar');
  await expect(page.locator('#analyticsResults')).toBeHidden();
  await expect(page.locator('#analyticsOriginTraffic')).toBeVisible();
  await expect(page.locator('#analyticsOriginTrafficTotals dd')).toHaveText('42');
  await page.locator('#analyticsPeriod').selectOption('30');
  await expect(page.locator('#analyticsResults')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await page.getByRole('link',{name:'Zenders',exact:true}).click();
  await expect(page.locator('#editor input[name=name]')).toHaveValue('Mijn zenderconcept');
  expect(f.actions).not.toContain('publish');
  expect(f.errors).toEqual([]);
});

test('CMS protects independently edited server settings from logout and navigation',async({page})=>{
  const f=await fixture(page);
  await page.getByRole('link',{name:'Cachestatistieken',exact:true}).click();
  await expect(page.locator('#cacheDays')).toHaveValue('30');
  await page.locator('#cacheDays').fill('45');
  await page.getByRole('link',{name:'Beveiliging',exact:true}).click();
  await expect(page.locator('[data-security-limit=metadata]')).toHaveValue('180');
  await page.locator('[data-security-limit=metadata]').fill('120');
  await expect(page.locator('#auditDays')).toHaveValue('30');
  await page.locator('#auditDays').fill('14');
  await expect(page.locator('#publicationPanel')).toHaveAttribute('data-state','published');
  expect(await page.evaluate(()=>window.dispatchEvent(new Event('beforeunload',{cancelable:true})))).toBe(false);
  page.once('dialog',async dialog=>{
    expect(dialog.message()).toContain('niet-opgeslagen');
    await dialog.dismiss();
  });
  await page.locator('#logout').click();
  await expect(page.locator('#workspace')).toBeVisible();
  expect(f.actions).not.toContain('logout');
  await expect(page.locator('[data-security-limit=metadata]')).toHaveValue('120');
  await expect(page.locator('#auditDays')).toHaveValue('14');
  await page.getByRole('button',{name:'Beveiligingsinstellingen opslaan'}).click();
  await expect(page.locator('#securityFeedback')).toContainText('Opgeslagen');
  await page.getByRole('button',{name:'Bewaartermijn opslaan'}).click();
  await expect(page.locator('#auditFeedback')).toContainText('opgeslagen');
  await page.getByRole('link',{name:'Cachestatistieken',exact:true}).click();
  await expect(page.locator('#cacheDays')).toHaveValue('45');
  expect(await page.evaluate(()=>window.dispatchEvent(new Event('beforeunload',{cancelable:true})))).toBe(false);
  await page.getByRole('button',{name:'Cache-instellingen opslaan'}).click();
  await expect(page.locator('#cacheFeedback')).toContainText('Opgeslagen');
  expect(await page.evaluate(()=>window.dispatchEvent(new Event('beforeunload',{cancelable:true})))).toBe(true);
  expect(f.actions).not.toContain('publish');
  expect(f.errors).toEqual([]);
});

test('CMS opens the missing default station setting and preserves the draft',async({page})=>{
  const f=await fixture(page);
  await page.locator('#editor input[name=hidden]').check();
  await page.locator('#publish').click();
  await expect(page.locator('[data-view=speler]')).toBeVisible();
  await expect(page.locator('#defaultStation')).toBeFocused();
  await expect(page.locator('#status')).toContainText('zichtbare standaardzender');
  expect(f.actions).not.toContain('publish');
  await page.locator('#defaultStation').selectOption('stubru');
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  expect(f.actions.filter(a=>a==='publish')).toHaveLength(1);
  expect(f.errors).toEqual([]);
});

test('CMS invalid brand contact opens its own field rather than submitting a draft',async({page})=>{
  const f=await fixture(page);
  await page.getByRole('link',{name:'Merk en domein',exact:true}).click();
  await page.locator('#privacySettings summary').click();
  const contact=page.locator('[data-brand-field=privacyContact]');
  await contact.fill('geen-email');
  await page.getByRole('link',{name:'Zenders',exact:true}).click();
  await page.locator('#publish').click();
  await expect(page.locator('#brandSettings')).toBeVisible();
  await expect(contact).toBeFocused();
  await expect(contact).toHaveValue('geen-email');
  expect(f.actions).not.toContain('publish');
  await contact.fill('beheer@example.invalid');
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  expect(f.errors).toEqual([]);
});

test('CMS published SEO audit ignores the draft and keeps it editable without publishing',async({page})=>{
  const f=await fixture(page);
  await page.setViewportSize({width:320,height:844});
  await page.locator('[name="name"]').fill('NPO conceptnaam');
  await page.getByRole('link',{name:'SEO',exact:true}).click();
  await page.getByText('SEO-overzicht',{exact:true}).click();
  await page.locator('#seoAuditPublished').click();
  await expect(page.locator('#seoAuditStatus')).toContainText('Gepubliceerde versie 1');
  await expect(page.locator('#seoAuditStatus')).toContainText('Indexeringsinstelling uit');
  await page.locator('#seoAuditIssues').uncheck();
  await expect(page.locator('#seoAuditList')).toContainText('NPO Radio 1');
  await expect(page.locator('#seoAuditList')).not.toContainText('NPO conceptnaam');
  await expect(page.locator('#seoAuditList').getByRole('button',{name:'Bewerken'})).toHaveCount(0);
  await page.locator('#seoAuditRun').click();
  await expect(page.locator('#seoAuditStatus')).toContainText('Concept ·');
  await expect(page.locator('#seoAuditList')).toContainText('NPO conceptnaam');
  await expect(page.locator('#seoAuditList').getByRole('button',{name:'Bewerken'})).toHaveCount(4);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await expect(page.locator('#publication')).toHaveText('Ongepubliceerde wijzigingen');
  expect(f.actions).not.toContain('publish');
  expect(f.errors).toEqual([]);
});

test('CMS Carnaval plan and station classification are independent from Christmas',async({page})=>{
  const f=await fixture(page);
  await page.getByRole('link',{name:'Spelerinstellingen',exact:true}).click();
  await expect(page.locator('#carnivalEnabled')).not.toBeChecked();
  await page.locator('#carnivalEnabled').check();
  await page.locator('#carnivalMode').selectOption('on');
  await expect(page.locator('#carnivalScheduleStatus')).toContainText('Handmatig aan');
  await page.locator('#carnivalScheduleStart').fill('2027-01-07');
  await page.locator('#carnivalScheduleEnd').fill('2027-01-06');
  await page.locator('#publish').click();
  await expect(page.locator('#status')).toContainText('geldige begin- en einddatums voor Carnaval');
  await page.locator('#carnivalScheduleEnd').fill('2027-02-10');
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 2');
  await expect(page.locator('#christmasEnabled')).toBeChecked();
  await expect(page.locator('#carnivalMode')).toHaveValue('on');
  await page.getByRole('link',{name:'Zenders',exact:true}).click();
  await page.locator('#group').selectOption('CARNIVAL');
  await page.locator('#add').click();
  await expect(page.locator('[name="carnival"]')).toBeChecked();
  await expect(page.locator('[name="carnivalSeasonal"]')).toBeChecked();
  await page.locator('[name="name"]').fill('Carnaval test');
  await page.locator('[name="stream"]').fill('https://example.invalid/carnaval.mp3');
  await page.locator('#publish').click();
  await expect(page.locator('#publication')).toHaveText('Gepubliceerde versie 3');
  expect(f.errors).toEqual([]);
});
