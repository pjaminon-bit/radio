const {test, expect} = require('@playwright/test');

const ROOT = process.env.RADIO_TEST_URL || 'http://127.0.0.1:8080';
const ADMIN = 'https://radio-cms.test';
const station = (id,name,country,logo) => ({
  id,name,country,logo,mark:id.slice(0,2).toUpperCase(),accent:'#215849',
  rgb:'33,88,73',stream:'https://example.invalid/'+id+'.mp3'
});
const BASE = {
  stations:[
    station('npo1','NPO Radio 1','NL','/assets/radio/logos/npo1.png'),
    station('stubru','Studio Brussel','BE','/assets/radio/logos/stubru.png')
  ],
  settings:{defaultStation:'npo1',showThemes:true}
};

// Actual HTML/JS/CSS from the isolated container, with an in-browser API
// fixture per test/browser. Backend security is tested separately against
// the real PHP/SQLite HTTP endpoint; no production URL or credential is used.
async function fixture(page) {
  let authenticated=false, revision=1, csrf='fixture-csrf-1', expired=false;
  let catalog=structuredClone(BASE);
  catalog.stations[1].name='Studio Brussel nieuw';
  const snapshots=new Map([[0,structuredClone(BASE)],[1,structuredClone(catalog)]]);
  const actions=[];
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const history=()=>[...snapshots.entries()].reverse().map(([r,c])=>({
    revision:r,published_at:r===0?null:1700000000+r,kind:r===0?'baseline':'publish',
    restored_from:null,station_count:c.stations.length,
    visible_count:c.stations.filter(s=>!s.hidden).length
  }));
  const state=()=>({authenticated,csrf,...(authenticated?{catalog,revision}:{})});
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==ADMIN) return route.abort();
    if(url.pathname!=='/beheer/api.php'){
      // Load the real container assets with Node rather than rewriting the
      // intercepted HTTPS browser request to HTTP (unsupported by WebKit).
      const response=await fetch(new URL(url.pathname+url.search,ROOT),{redirect:'error'});
      const headers=Object.fromEntries(response.headers);
      // Node fetch may decompress the body; let Playwright set its length.
      for(const key of ['content-length','content-encoding','transfer-encoding','connection']) delete headers[key];
      return route.fulfill({status:response.status,headers,body:Buffer.from(await response.arrayBuffer())});
    }
    const reply=(json,status=200)=>route.fulfill({status,json,headers:{'cache-control':'no-store'}});
    if(route.request().method()==='GET') return reply(state());
    const req=route.request().postDataJSON();
    actions.push(req.action);
    if(route.request().headers()['x-csrf-token']!==csrf) return reply({error:'Vernieuw de pagina.'},403);
    if(req.action==='login'){
      authenticated=true; expired=false; csrf+='-new';
      return reply(state());
    }
    if(expired){authenticated=false; return reply({error:'Log opnieuw in.'},401);}
    if(!authenticated)return reply({error:'Log opnieuw in.'},401);
    if(req.action==='history')return reply({revision,history:history()});
    if(req.action==='publish'||req.action==='restore'){
      if(req.revision!==revision)return reply({error:'Een andere sessie heeft wijzigingen gepubliceerd. Herlaad voordat je opnieuw bewerkt.'},409);
      catalog=structuredClone(req.action==='restore'?snapshots.get(req.sourceRevision):req.catalog);
      snapshots.set(++revision,structuredClone(catalog));
      return reply({revision,catalog});
    }
    if(req.action==='logout'){authenticated=false; return reply({ok:true});}
    return reply({error:'Onbekende actie.'},400);
  });
  await page.goto(ADMIN+'/beheer/');
  await expect(page.locator('#login')).toBeVisible();
  await expect(page.locator('#workspace')).toBeHidden();
  await page.locator('#login input[name=password]').fill('fixture-only-password');
  await page.getByRole('button',{name:'Inloggen',exact:true}).click();
  await expect(page.locator('#workspace')).toBeVisible();
  return {actions,errors,expire:()=>{expired=true;},externalPublish:()=>{
    snapshots.set(++revision,structuredClone(catalog));
  }};
}

test('CMS history restores only after confirmation and preserves a cancelled draft',async({page},info)=>{
  const f=await fixture(page);
  await expect(page.locator('#listCount')).toHaveText('2 van 2 zenders');
  await expect(page.locator('#list .list-logo img').first()).toHaveAttribute('src','/assets/radio/logos/npo1.png');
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
