const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.env.RADIO_TEST_URL || 'http://127.0.0.1:8080';
const CATALOG = process.env.RADIO_CATALOG_TEST_URL;
const BRAND = process.env.RADIO_BRAND_TEST_URL;
const CSP = process.env.RADIO_CSP_TEST_URL;
const CARNIVAL = process.env.RADIO_CARNIVAL_TEST_URL;
const title = page => page.locator('#stationTitle');
const card = (page, id) => page.locator('.station[data-station-id="' + id + '"]');
const tab = (page, code) => page.locator('[data-radio-tab="' + (code==='LOCAL_NL'?'NL':code) + '"]');
const eq = (page, id) => card(page, id).locator('.station-equalizer');
const errors = new WeakMap();

// Keep external services, tracks and media deterministic. The application still
// receives its normal media events and executes its own playback/UI handlers.
// This is a UI regression test, not a real audio, AirPlay or Chromecast test.
test.beforeEach(async ({ page }) => {
  const pageErrors = [];
  errors.set(page, pageErrors);
  page.on('pageerror', error => pageErrors.push(error.message));
  // Existing browser contracts use the normal directory independently of the
  // wall-clock season. The dedicated overlap fixture exercises Carnaval.
  await page.addInitScript(({ carnivalOrigin }) => {
    if (location.origin !== carnivalOrigin && localStorage.getItem('radio-show-carnival-stations') === null)
      localStorage.setItem('radio-show-carnival-stations', 'false');
  }, { carnivalOrigin: CARNIVAL ? new URL(CARNIVAL).origin : '' });
  await page.addInitScript(() => {
    const state = new WeakMap();
    const isPaused = element => state.get(element) !== true;
    Object.defineProperty(HTMLMediaElement.prototype, 'paused', {
      configurable: true, get() { return isPaused(this); }
    });
    HTMLMediaElement.prototype.play = function () {
      if (!isPaused(this)) return Promise.resolve();
      state.set(this, true);
      queueMicrotask(() => {
        if (isPaused(this)) return;
        this.dispatchEvent(new Event('play'));
        this.dispatchEvent(new Event('playing'));
      });
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () {
      if (isPaused(this)) return;
      state.set(this, false);
      this.dispatchEvent(new Event('pause'));
    };
    HTMLMediaElement.prototype.load = function () { this.pause(); };
  });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const local = [ROOT, CATALOG, BRAND, CSP, CARNIVAL].filter(Boolean).some(root => new URL(root).origin === url.origin);
    if (!local) return route.abort();
    if (url.pathname === '/radio-provider.php') {
      return route.fulfill({ json: url.searchParams.get('station')==='arrow' ? {artist:'',title:''} : {program:''} });
    }
    if (url.pathname === '/be-nowplaying.php') {
      return route.fulfill({ json: { artist: 'Testartiest', title: 'Testnummer', program: 'Testprogramma' } });
    }
    if (url.pathname.startsWith('/radio-artwork') && url.pathname.endsWith('.php')) {
      return route.fulfill({ json: { image: null } });
    }
    return route.continue();
  });
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page) || [], 'Unhandled JavaScript errors').toEqual([]);
});

async function seed(page, values, url = ROOT) {
  // Runs again on reload, but does not overwrite choices made during the test.
  await page.addInitScript(({ origin, values }) => {
    if (location.origin !== origin || sessionStorage.getItem('radio-test-seeded')) return;
    for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
    sessionStorage.setItem('radio-test-seeded', '1');
  }, { origin: new URL(url).origin, values });
  await page.goto(new URL('/',url).href);
  await expect(page).toHaveURL(new URL('/',url).href);
  await expect(title(page)).not.toBeEmpty();
}
async function menu(page) {
  const button = page.locator('#displaySettingsButton');
  if (await button.getAttribute('aria-expanded') !== 'true') await button.click();
  await expect(page.locator('#displaySettingsPanel')).toBeVisible();
}
async function closeSettingsMenu(page) {
  const button = page.locator('#displaySettingsButton');
  if (await button.getAttribute('aria-expanded') === 'true') await button.click();
  await expect(button).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('#displaySettingsPanel')).toBeHidden();
}
async function openSearch(page) {
  const input = page.locator('#stationSearchInput');
  if (!(await input.isVisible())) await page.locator('#stationSearchToggle').click();
  await expect(input).toBeVisible();
  return input;
}
async function playing(page) {
  await expect(page.locator('body')).toHaveClass(/\bis-playing\b/);
  await expect(page.locator('#playButton')).toHaveAttribute('aria-label', 'Pauzeren');
}

for (const [id, code, name] of [
  ['stubru', 'BE', 'Studio Brussel'],
  ['538', 'NL', 'Radio 538'],
  ['l1radio', 'LOCAL_NL', 'L1 Radio']
]) {
  test('restores station and region: ' + code, async ({ page }) => {
    await seed(page, {'radio-station-id': id, 'radio-country-tab': code === 'NL' ? 'BE' : 'NL'});
    await expect(title(page)).toHaveText(name);
    await expect(tab(page, code)).toHaveAttribute('aria-selected', 'true');
    if(code==='LOCAL_NL') await expect(page.locator('#radioRegionalToggle')).toHaveAttribute('aria-expanded','true');
    await expect(card(page, id)).toBeVisible();
    await expect(card(page, id).locator('.station-select')).toHaveAttribute('aria-current', 'true');
    await tab(page, code === 'NL' ? 'BE' : 'NL').click();
    await expect(title(page)).toHaveText(name);
    await page.reload();
    await expect(tab(page, code)).toHaveAttribute('aria-selected', 'true');
    if(code==='LOCAL_NL') await expect(page.locator('#radioRegionalToggle')).toHaveAttribute('aria-expanded','true');
  });
}

test('fresh homepage welcomes listeners without selecting, loading or saving a station', async ({page},info) => {
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  const metadataRequests=[];
  page.on('request',req=>{
    if (/be-nowplaying\.php|radio-artwork\.php|api\/miniplayer\/info|np\.tritondigital\.com\/public\/nowplaying/.test(req.url())) metadataRequests.push(req.url());
  });
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{configurable:true,value:undefined});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('denied')}}});
  });
  await page.goto(new URL('/',BRAND).href);
  await expect(title(page)).toHaveText('RadioDirect');
  await expect(page.locator('#radioWelcomeHint')).toHaveText('Kies een zender om te luisteren.');
  await expect(page.locator('#radioWelcomeHint')).toBeVisible();
  await expect(page.locator('#mainStationLogo')).toHaveAttribute('src',/\/assets\/radio\/radiodirect-v1\/mark(?:-dark)?\.svg$/);
  await expect.poll(()=>page.locator('#mainStationLogo').evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
  await expect(page.locator('#playButton')).toBeDisabled();
  await expect(page.locator('#stations .station.active')).toHaveCount(0);
  await expect(page.locator('#stations [aria-current="true"]')).toHaveCount(0);
  await expect(page.locator('#trackInfo')).toBeHidden();
  await expect(page.locator('#programTitle')).toBeHidden();
  expect(await page.locator('#audio').getAttribute('src')).toBeNull();
  expect(await page.evaluate(()=>localStorage.getItem('radio-station-id'))).toBeNull();
  await page.evaluate(async()=>{await refreshMetadata();await refreshProgram();await play();nextStation();});
  expect(metadataRequests).toEqual([]);
  await expect(title(page)).toHaveText('RadioDirect');
  await menu(page);
  await expect(page.locator('#radioShareButton')).toHaveText('Deel RadioDirect');
  await expect(page.locator('#radioShareButton')).toHaveAttribute('aria-label','Deel RadioDirect');
  await page.locator('#radioShareButton').click();
  await expect(page.locator('#radioShareDialog')).toBeVisible();
  await expect(page.locator('#radioShareTitle')).toHaveText('Deel RadioDirect');
  const canonical=await page.locator('link[rel="canonical"]').getAttribute('href');
  await expect(page.locator('#radioShareUrl')).toHaveValue(canonical);
  await page.locator('#radioShareClose').click();
  await expect(page.locator('#radioShareButton')).toBeFocused();
  await closeSettingsMenu(page);
  for (const width of [320,375,390,430,768,1024,1440,1920]) {
    await page.setViewportSize({width,height:844});
    for (const theme of ['light','dark']) {
      await page.evaluate(theme=>applyTheme(theme,false),theme);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
      await expect(page.locator('#radioWelcomeHint')).toBeVisible();
      await expect(page.locator('#mainStationLogo')).toHaveAttribute('src','/assets/radio/radiodirect-v1/mark'+(theme==='dark'?'-dark':'')+'.svg');
      if (width <= 760) {
        const heading = await title(page).evaluate(el => {
          const range=document.createRange(); range.selectNodeContents(el);
          return {lines:range.getClientRects().length, content:range.getBoundingClientRect().width, box:el.getBoundingClientRect().width};
        });
        expect(heading.lines,'welcome wordmark stays together').toBe(1);
        expect(heading.content,'welcome heading fits').toBeLessThanOrEqual(heading.box+1);
      }
      await info.attach('welcome-'+width+'-'+theme,{body:await page.locator('.player').screenshot({animations:'disabled'}),contentType:'image/png'});
    }
  }
  await page.reload();
  await expect(title(page)).toHaveText('RadioDirect');
  await tab(page,'BE').click();
  await card(page,'stubru').locator('.station-select').click();
  await playing(page);
  await expect(title(page)).toHaveText('Studio Brussel');
  await expect(page.locator('#radioWelcomeHint')).toBeHidden();
  await expect(page.locator('#playButton')).toBeEnabled();
  await expect(card(page,'stubru').locator('.station-select')).toHaveAttribute('aria-current','true');
  await expect(page.locator('#audio')).toHaveAttribute('src','https://icecast.vrtcdn.be/stubru-high.mp3');
  expect(await page.evaluate(()=>localStorage.getItem('radio-station-id'))).toBe('stubru');
  await page.goBack();
  await expect(page).toHaveURL(new URL('/',BRAND).href);
  await expect(title(page)).toHaveText('Studio Brussel');
  await playing(page);
  await page.reload();
  await expect(title(page)).toHaveText('Studio Brussel');
  await expect(page.locator('#radioWelcomeHint')).toBeHidden();
  await expect(page.locator('#playButton')).toHaveAttribute('aria-label','Afspelen');
});

test('direct station URL overrides random preview with empty storage', async ({page}) => {
  await page.goto(new URL('/radio/538',ROOT).href);
  await expect(title(page)).toHaveText('Radio 538');
  await expect(page.locator('#playButton')).toHaveAttribute('aria-label','Afspelen');
  expect(await page.evaluate(()=>localStorage.getItem('radio-station-id'))).toBeNull();
});

test('home link preserves playback and public information links exist', async ({page}) => {
  await seed(page, {'radio-station-id':'538'});
  await page.goto(new URL('/radio/538',ROOT).href);
  await page.locator('#playButton').click();
  await playing(page);
  await page.locator('.radio-home-link').click();
  await expect(page).toHaveURL(new URL('/',ROOT).href);
  await expect(title(page)).toHaveText('Radio 538');
  await playing(page);
  const infoNav=page.getByRole('navigation',{name:'Informatie en ondersteuning'});
  for (const route of ['/over','/contact','/help','/privacy','/rechten'])
    await expect(infoNav.locator('a[href="'+route+'"]')).toBeVisible();
  await expect(page.locator('#radioReportLink')).toBeVisible();
  await expect(page.locator('#radioReportLink')).toHaveAttribute('href','/contact');
});
test('fresh welcome respects hidden theme channels without choosing a station', async ({page}) => {
  await seed(page, {'radio-show-theme-stations':'false'});
  await expect(page.locator('#radioWelcomeHint')).toBeVisible();
  await expect(page.locator('#stations .station.active')).toHaveCount(0);
  expect(await page.locator('#audio').getAttribute('src')).toBeNull();
  await expect(page.locator('#playButton')).toBeDisabled();
});
test('share fallback exposes the canonical station link without stopping playback', async ({page}) => {
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{configurable:true,value:undefined});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('denied')}}});
  });
  await seed(page, {'radio-station-id':'538'});
  await page.locator('#playButton').click();
  await playing(page);
  await menu(page);
  await expect(page.locator('#radioShareButton')).toHaveText('Deel zender');
  await expect(page.locator('#radioShareButton')).toHaveAttribute('aria-label','Deel zender');
  await page.locator('#radioShareButton').click();
  await expect(page.locator('#radioShareDialog')).toBeVisible();
  await expect(page.locator('#radioShareTitle')).toHaveText('Deel zender');
  await expect(page.locator('#radioShareUrl')).toHaveValue('https://radio.holox.nl/radio/538');
  await page.locator('#radioShareClose').click();
  await expect(page.locator('#radioShareButton')).toBeFocused();
  await closeSettingsMenu(page);
  await expect(page.locator('#radioShareDialog')).toBeHidden();
  await playing(page);
});
test('playback and sharing hover styles are scoped to hover-capable pointers', async ({page}) => {
  await seed(page, {'radio-station-id':'538'});
  const rules=await page.evaluate(()=>{
    const selectors=['.play-button:hover','.icon-button:hover','.route-option:hover','.sleep-option:hover','.sleep-custom-submit:hover','.display-settings-panel .radio-share-button:hover',':root[data-radio-brand="radiodirect"] .music-services-button:hover'];
    const results=Object.fromEntries(selectors.map(selector=>[selector,[]]));
    function walk(items,conditions=[]){
      for(const rule of items){
        if(Object.hasOwn(results,rule.selectorText)) results[rule.selectorText].push(conditions.some(condition=>/hover:\s*hover/.test(condition)));
        if(rule.cssRules) walk(rule.cssRules,rule.conditionText?[...conditions,rule.conditionText]:conditions);
      }
    }
    for(const sheet of document.styleSheets) walk(sheet.cssRules);
    return results;
  });
  for(const [selector,scoped] of Object.entries(rules)){
    expect(scoped.length,selector).toBeGreaterThan(0);
    expect(scoped.every(Boolean),selector).toBe(true);
  }
});

test('standalone information pages have no player and fit a narrow screen', async ({page}) => {
  await page.setViewportSize({width:320,height:844});
  for (const route of ['/over','/contact','/help','/privacy','/rechten']) {
    await page.goto(new URL(route,ROOT).href);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('#audio')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
  await expect(page.locator('main')).toContainText('Rechten en bronvermelding');
});

test('legacy radio URL redirects to root without losing stored station or query', async ({page}) => {
  await seed(page, {'radio-station-id':'stubru'});
  await page.goto(new URL('/radio.html?legacy=1#player',ROOT).href);
  await expect(page).toHaveURL(new URL('/?legacy=1#player',ROOT).href);
  await expect(title(page)).toHaveText('Studio Brussel');
  await expect(tab(page,'BE')).toHaveAttribute('aria-selected','true');
});

test('station landing page selects the linked station without autoplay', async ({page}) => {
  await seed(page, {'radio-station-id':'npo1'});
  await page.goto(new URL('/radio/538',ROOT).href);
  await expect(title(page)).toHaveText('Radio 538');
  await expect(tab(page,'NL')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#playButton')).toHaveAttribute('aria-label','Afspelen');
  await expect(page.locator('body')).not.toHaveClass(/\bis-playing\b/);
  await page.locator('#playButton').click();
  await playing(page);
  await tab(page,'BE').click();
  await expect(title(page)).toHaveText('Radio 538');
  await playing(page);
});
test('Station cards update crawlable URL, exact SEO view and browser history without reloading', async ({page}) => {
  await seed(page, {'radio-station-id':'npo1'});
  const rootCanonical=await page.locator('link[rel="canonical"]').getAttribute('href');
  await page.evaluate(()=>{
    window.__radioHistoryProbe='same document';
    window.__radioHistoryNodes={
      audio:document.getElementById('audio'),
      title:document.head.querySelector('title'),
      canonical:document.querySelector('link[rel="canonical"]'),
      section:document.querySelector('.radio-seo')
    };
  });
  const expectedViews=new Map();
  const expectRoute=async(id)=>{
    await expect(page).toHaveURL(new URL('/radio/'+id,ROOT).href);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',new URL('/radio/'+id,rootCanonical).href);
    await expect(page.locator('meta[name="radio-entry-station"]')).toHaveAttribute('content',id);
    await expect.poll(()=>page.evaluate(()=>{
      const node=document.querySelector('script[type="application/ld+json"]');
      return node && JSON.parse(node.textContent)['@graph'][2]['@id'];
    })).toBe(new URL('/radio/'+id,rootCanonical).href+'#station');
    if (!expectedViews.has(id)) {
      const response=await page.request.get(new URL('/radio/'+id+'?radio-view=1',ROOT).href);
      expect(response.ok()).toBe(true);
      expectedViews.set(id,await response.json());
      await response.dispose();
    }
    const matches=await page.evaluate(view=>{
      const head=document.createElement('template');
      head.innerHTML=view.head;
      const body=document.createElement('template');
      body.innerHTML=view.content;
      return document.querySelector('meta[name="description"]').content===head.content.querySelector('meta[name="description"]').content &&
        document.querySelector('meta[property="og:title"]').content===head.content.querySelector('meta[property="og:title"]').content &&
        document.querySelector('.radio-seo').outerHTML===body.content.querySelector('.radio-seo').outerHTML;
    },expectedViews.get(id));
    expect(matches).toBe(true);
    const crumbs=page.locator('[data-seo-breadcrumbs]');
    await expect(crumbs.locator('a')).toHaveCount(2);
    await expect(crumbs.locator('a').first()).toHaveAttribute('href','/');
    await expect(crumbs.locator('[aria-current="page"]')).toHaveCount(0);
    await expect(crumbs.locator('.seo-breadcrumb-separator')).toHaveText('›');
    await expect(crumbs).toHaveCSS('align-items','center');
    const schemaCrumbs=await page.evaluate(()=>JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph'].find(node=>node['@type']==='BreadcrumbList').itemListElement);
    expect(schemaCrumbs).toHaveLength(3);
    expect(schemaCrumbs[2].item).toBe(new URL('/radio/'+id,rootCanonical).href);
    expect(await page.evaluate(()=>window.__radioHistoryProbe==='same document' &&
      window.__radioHistoryNodes.audio===document.getElementById('audio') &&
      window.__radioHistoryNodes.title===document.head.querySelector('title') &&
      window.__radioHistoryNodes.canonical===document.querySelector('link[rel="canonical"]') &&
      window.__radioHistoryNodes.section===document.querySelector('.radio-seo'))).toBe(true);
  };
  const first=card(page,'538').locator('.station-select');
  await expect(first).toHaveAttribute('href','/radio/538');
  await first.click();
  await playing(page);
  await expectRoute('538');
  await card(page,'qmusic').locator('.station-select').click();
  await playing(page);
  await expectRoute('qmusic');
  await page.goBack();
  await expect(title(page)).toHaveText('Radio 538');
  await expectRoute('538');
  await playing(page);
  await page.locator('#playButton').click();
  await page.goBack();
  await expect(page).toHaveURL(new URL('/',ROOT).href);
  await expect(title(page)).toHaveText('NPO Radio 1');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',rootCanonical);
  await expect(page.locator('.radio-seo [data-seo-stations]')).toHaveCount(1);
  await expect(page.locator('#playButton')).toHaveAttribute('aria-label','Afspelen');
  await page.goForward();
  await expectRoute('538');
  await expect(page.locator('#playButton')).toHaveAttribute('aria-label','Afspelen');
  await page.goForward();
  await expectRoute('qmusic');
  await page.evaluate(()=>document.activeElement?.blur());
  await page.keyboard.press('ArrowRight');
  const next=await page.locator('.station.active[data-station-id]').getAttribute('data-station-id');
  expect(next).not.toBe('qmusic');
  await expectRoute(next);
  await page.keyboard.press('ArrowLeft');
  await expectRoute('qmusic');
  await page.reload();
  await expect(title(page)).toHaveText('Qmusic');
  await expect(page.locator('#playButton')).toHaveAttribute('aria-label','Afspelen');
});

test('Category history retains its URL and directory after switching stations', async ({page}) => {
  await seed(page, {'radio-station-id':'npo1'});
  await page.goto(new URL('/belgische-radio',ROOT).href);
  await expect(title(page)).toHaveText('NPO Radio 1');
  await expect(tab(page,'BE')).toHaveAttribute('aria-selected','true');
  const canonical=await page.locator('link[rel="canonical"]').getAttribute('href');
  await card(page,'stubru').locator('.station-select').click();
  await expect(page).toHaveURL(new URL('/radio/stubru',ROOT).href);
  await page.goBack();
  await expect(page).toHaveURL(new URL('/belgische-radio',ROOT).href);
  await expect(title(page)).toHaveText('NPO Radio 1');
  await expect(tab(page,'BE')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',canonical);
});


test('Evergreen Top 2000 page and listening CTA preserve playback while browsing',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await seed(page,{'radio-station-id':'npo1'});
  await page.locator('#playButton').click();
  await playing(page);
  await page.evaluate(()=>window.__hitlistAudio=document.getElementById('audio'));
  const rootBanner=page.locator('#radioHitlistBanner a[href="/top-2000"]');
  if(await rootBanner.isVisible()) await rootBanner.click();
  else await page.locator('.radio-seo nav[aria-label="Radio ontdekken"] a[href="/top-2000"]').click();
  await expect(page).toHaveURL(new URL('/top-2000',ROOT).href);
  await expect(page.locator('#radioSeoHeading')).toHaveText('Top 2000 luisteren');
  const action=page.locator('#radioHitlistBanner a[href="/radio/npo2"]');
  await expect(action).toBeVisible();
  await expect(action).toBeFocused();
  await expect(title(page)).toHaveText('NPO Radio 1');
  await playing(page);
  expect(await page.evaluate(()=>window.__hitlistAudio===document.getElementById('audio'))).toBe(true);
  await action.click();
  await expect(page).toHaveURL(new URL('/radio/npo2',ROOT).href);
  await expect(title(page)).toHaveText('NPO Radio 2');
  await expect(page.locator('#radioHitlistBanner')).toBeHidden();
  expect(await page.evaluate(()=>window.__hitlistAudio===document.getElementById('audio'))).toBe(true);
});

test('Mobile genre links reveal the selected station list without interrupting playback', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await seed(page, {'radio-station-id':'npo1'});
  await page.locator('#playButton').click();
  await playing(page);
  await page.evaluate(()=>window.__genreAudio=document.getElementById('audio'));
  const discover=page.locator('.radio-seo nav[aria-label="Radio ontdekken"]');
  for(const [path,name] of [['/rock-radio','Rockradio'],['/dance-radio','Dance radio']]){
    await discover.getByRole('link',{name,exact:true}).click();
    await expect(page).toHaveURL(new URL(path,ROOT).href);
    const list=page.locator('.radio-seo details[data-seo-stations]');
    await expect(list).toHaveAttribute('open','');
    await expect(list.locator('summary')).toBeFocused();
    await expect(list.locator('summary')).toBeInViewport();
    await expect(list.locator('li a').first()).toBeInViewport();
    expect(await page.evaluate(()=>window.scrollY)).toBeGreaterThan(0);
    expect(await page.evaluate(()=>window.__genreAudio===document.getElementById('audio'))).toBe(true);
    await expect(title(page)).toHaveText('NPO Radio 1');
    await playing(page);
  }
  await page.goBack();
  await expect(page).toHaveURL(new URL('/rock-radio',ROOT).href);
  await expect(page.locator('#radioSeoHeading')).toHaveText('Rockradio online luisteren');
  await playing(page);
});

test('All discovery and breadcrumb links preserve the audio session on desktop and mobile',async({page})=>{
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await seed(page,{'radio-station-id':'stubru'},BRAND);
  await card(page,'stubru').locator('.station-select').click();
  await playing(page);
  await expect(page).toHaveURL(new URL('/radio/stubru',BRAND).href);
  await expect.poll(()=>page.evaluate(()=>radioResolvedViewPath)).toBe('/radio/stubru');
  const discover=page.locator('.radio-seo nav[aria-label="Radio ontdekken"]');
  const paths=await discover.locator('a').evaluateAll(links=>links.map(a=>a.pathname));
  expect(paths).toContain('/');
  expect(paths).toContain('/nederlandse-radio');
  expect(paths).toContain('/belgische-radio');
  expect(paths).toContain('/rock-radio');
  const canonicalOrigin=await page.evaluate(()=>radioCanonicalOrigin);
  await page.evaluate(()=>{
    const audio=document.getElementById('audio');
    window.__browseProbe={audio,src:audio.src,interruptions:0};
    for(const event of ['pause','emptied','loadstart']) audio.addEventListener(event,()=>window.__browseProbe.interruptions++);
  });
  const intact=async()=>{
    expect(await page.evaluate(()=>window.__browseProbe.audio===document.getElementById('audio') &&
      window.__browseProbe.src===document.getElementById('audio').src && window.__browseProbe.interruptions===0)).toBe(true);
    await expect(title(page)).toHaveText('Studio Brussel');
    await playing(page);
  };
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:900});
    for(const path of paths){
      await discover.locator('a[href="'+path+'"]').click();
      await expect(page).toHaveURL(new URL(path,BRAND).href);
      await expect.poll(()=>page.evaluate(()=>radioResolvedViewPath)).toBe(path);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',new URL(path,canonicalOrigin).href);
      await intact();
    }
    await page.goBack();
    await expect.poll(()=>page.evaluate(()=>radioResolvedViewPath)).toBe(paths.at(-2));
    await intact();
    await page.goForward();
    await expect.poll(()=>page.evaluate(()=>radioResolvedViewPath)).toBe(paths.at(-1));
    await intact();
  }
  const root=page.locator('[data-seo-breadcrumbs] a[href="/"]');
  await root.click();
  await expect(page).toHaveURL(new URL('/',BRAND).href);
  await expect.poll(()=>page.evaluate(()=>radioResolvedViewPath)).toBe('/');
  await intact();
});

test('Discovery history before the first station choice preserves the welcome state',async({page})=>{
  await seed(page,{},BRAND);
  for(const path of ['/rock-radio','/belgische-radio']){
    await page.locator('.radio-seo nav[aria-label="Radio ontdekken"] a[href="'+path+'"]').click();
    await expect.poll(()=>page.evaluate(()=>radioResolvedViewPath)).toBe(path);
  }
  await page.goBack();
  await expect(page).toHaveURL(new URL('/rock-radio',BRAND).href);
  await expect.poll(()=>page.evaluate(()=>radioResolvedViewPath)).toBe('/rock-radio');
  await expect(page.locator('#radioWelcomeHint')).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem('radio-station-id'))).toBeNull();
  await expect(page.locator('#audio')).not.toHaveAttribute('src',/.+/);
});

test('Information pages open separately without interrupting the existing player',async({page})=>{
  await seed(page,{'radio-station-id':'stubru'},BRAND);
  await page.locator('#playButton').click();
  await playing(page);
  const links=page.locator('.radio-footer nav a');
  await expect(links).toHaveCount(5);
  for(const link of await links.all()){
    await expect(link).toHaveAttribute('target','_blank');
    await expect(link).toHaveAttribute('rel','noopener noreferrer');
  }
  await expect(page.locator('#radioReportLink')).toHaveAttribute('target','_blank');
  await page.evaluate(()=>window.__infoAudio=document.getElementById('audio'));
  const [popup]=await Promise.all([
    page.context().waitForEvent('page'),
    links.filter({hasText:'Over ons'}).click()
  ]);
  await expect(popup).toHaveURL(new URL('/over',BRAND).href);
  await expect(popup.locator('main h1')).toBeVisible();
  await expect(popup.locator('#audio')).toHaveCount(0);
  await popup.close();
  expect(await page.evaluate(()=>window.__infoAudio===document.getElementById('audio'))).toBe(true);
  await playing(page);
});

test('Mobile genre request failure allows retry without reloading the player', async ({page}) => {
  await page.setViewportSize({width:320,height:844});
  await seed(page, {'radio-station-id':'npo1'});
  await page.locator('#playButton').click();
  await playing(page);
  await page.route('**/rock-radio?radio-view=1',route=>route.fulfill({status:503,body:'Unavailable'}));
  await page.locator('.radio-seo a[href="/rock-radio"]').click();
  const retry=page.getByRole('link',{name:'Selectie opnieuw laden'});
  await expect(retry).toBeVisible();
  await playing(page);
  await page.unroute('**/rock-radio?radio-view=1');
  await retry.click();
  await expect(page.locator('.radio-seo details[data-seo-stations] summary')).toBeInViewport();
  await expect(page.locator('#radioSeoHeading')).toHaveText('Rockradio online luisteren');
  await playing(page);
});

test('Failed SEO request leaves matching fallback and playback intact', async ({page}) => {
  await seed(page, {'radio-station-id':'npo1'});
  const rootCanonical=await page.locator('link[rel="canonical"]').getAttribute('href');
  const pattern='**/radio/538?radio-view=1';
  await page.route(pattern,route=>route.fulfill({status:503,body:'Unavailable'}));
  await card(page,'538').locator('.station-select').click();
  await expect(page).toHaveURL(new URL('/radio/538',ROOT).href);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',new URL('/radio/538',rootCanonical).href);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content',/Radio 538/);
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
  await expect(page.locator('#radioSeoHeading')).toHaveText('Radio 538 online luisteren');
  await playing(page);
  await page.unroute(pattern);
  await card(page,'538').locator('.station-select').click();
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  await playing(page);
});

test('SEO-list links use the same player and late metadata cannot overwrite a newer route', async ({page}) => {
  await seed(page, {'radio-station-id':'npo1'});
  let release, started;
  const gate=new Promise(resolve=>{release=resolve;});
  const intercepted=new Promise(resolve=>{started=resolve;});
  await page.route('**/radio/538?radio-view=1',async route=>{
    const response=await route.fetch();
    started();
    await gate;
    try { await route.fulfill({response}); } catch { /* browser aborted superseded request */ }
  });
  await page.evaluate(()=>window.__radioHistoryProbe='same document');
  await page.locator('.radio-seo [data-seo-stations] summary').click();
  await page.locator('.radio-seo [data-seo-stations] a[href="/radio/538"]').click();
  await expect(page).toHaveURL(new URL('/radio/538',ROOT).href);
  await intercepted;
  await card(page,'qmusic').locator('.station-select').click();
  await expect(page).toHaveURL(new URL('/radio/qmusic',ROOT).href);
  await expect.poll(()=>page.evaluate(()=>{
    const node=document.querySelector('script[type="application/ld+json"]');
    return node && JSON.parse(node.textContent)['@graph'][2]['name'];
  })).toBe('Qmusic');
  release();
  await expect(title(page)).toHaveText('Qmusic');
  await expect(page.locator('meta[name="radio-entry-station"]')).toHaveAttribute('content','qmusic');
  expect(await page.evaluate(()=>window.__radioHistoryProbe)).toBe('same document');
  await playing(page);
});

test('search across countries, playback state and pause', async ({ page }) => {
  await seed(page, {'radio-station-id': 'npo1'});
  const input = await openSearch(page);
  await input.fill('Studio Brussel');
  await card(page, 'stubru').locator('.station-select').click();
  await expect(title(page)).toHaveText('Studio Brussel');
  await expect(tab(page, 'BE')).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(new URL('/radio/stubru',ROOT).href);
  await playing(page);
  await expect(eq(page, 'stubru')).toBeVisible();
  await expect(page.locator('#trackTitle')).toHaveText('Testnummer');
  await page.locator('#playButton').click();
  await expect(eq(page, 'stubru')).toBeHidden();
  await expect(page.locator('#playButton')).toHaveAttribute('aria-label', 'Afspelen');
  await page.reload();
  await expect(title(page)).toHaveText('Studio Brussel');
  await expect(tab(page, 'BE')).toHaveAttribute('aria-selected', 'true');
});

test('equalizer sits next to name, respects animation preference and reduced motion', async ({ page }) => {
  await seed(page, {'radio-station-id': 'stubru', 'radio-animations-visible': 'true'});
  await page.locator('#playButton').click();
  await playing(page);
  const indicator = eq(page, 'stubru');
  await expect(indicator).toBeVisible();
  await expect(card(page, 'stubru').locator('.station-name-line .station-equalizer')).toHaveCount(1);
  await expect(card(page, 'stubru').locator('.station-logo-wrap .station-equalizer')).toHaveCount(0);
  const bar = indicator.locator('span').first();
  await expect(bar).toHaveCSS('animation-name', 'studio-on-air');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(bar).toHaveCSS('animation-name', 'none');
  await expect(indicator).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await menu(page);
  await page.locator('#settingsDisplayOptions summary').click();
  await page.locator('#animationsToggle').uncheck();
  await expect(bar).toHaveCSS('animation-name', 'none');
  await page.reload();
  await menu(page);
  await page.locator('#settingsDisplayOptions summary').click();
  await expect(page.locator('#animationsToggle')).not.toBeChecked();
});

test('station favorite and country favorite survive reload', async ({ page }) => {
  await seed(page, {'radio-station-id': 'stubru'});
  const favorite = card(page, 'stubru').locator('.favorite-button');
  const countryFavorite = page.locator('[data-country-favorite]');
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await countryFavorite.click();
  await expect(countryFavorite).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await expect(countryFavorite).toHaveAttribute('data-country-favorite', 'BE');
  await expect(countryFavorite).toHaveAttribute('aria-pressed', 'true');
});

test('keyboard favorite changes retain focus on the same station and preserve playback', async ({page}) => {
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await seed(page, {'radio-station-id':'stubru','radio-theme':'light'}, BRAND);
  await page.locator('#playButton').click();
  await playing(page);
  const favorite = card(page,'stubru').locator('.favorite-button');
  const currentUrl = page.url();
  await favorite.focus();
  const initiallyPressed = await favorite.getAttribute('aria-pressed');
  await page.keyboard.press('Space');
  await expect(favorite).toHaveAttribute('aria-pressed',String(initiallyPressed !== 'true'));
  await expect(favorite).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(favorite).toHaveAttribute('aria-pressed',initiallyPressed);
  await expect(favorite).toBeFocused();
  await expect(title(page)).toHaveText('Studio Brussel');
  await expect(page).toHaveURL(currentUrl);
  await playing(page);
});

test('settings Escape restores trigger focus on desktop and mobile', async ({page}) => {
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await seed(page, {'radio-station-id':'stubru','radio-theme':'light'}, BRAND);
  const trigger = page.locator('#displaySettingsButton');
  const panel = page.locator('#displaySettingsPanel');
  for (const width of [1440,390]) {
    await page.setViewportSize({width,height:900});
    for (const theme of ['light','dark']) {
      await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(trigger).toHaveAttribute('aria-expanded','true');
      await expect(panel).toBeVisible();
      await expect.poll(()=>panel.evaluate(el=>el.contains(document.activeElement))).toBe(true);
      await page.keyboard.press('Escape');
      await expect(trigger).toHaveAttribute('aria-expanded','false');
      await expect(panel).toBeHidden();
      await expect(trigger).toBeFocused();
    }
  }
});

test('custom station order can be changed and restored', async ({ page }) => {
  await seed(page, {'radio-station-id': 'stubru'});
  await menu(page);
  await expect(page.locator('#orderEdit')).toBeHidden();
  await page.locator('#orderEnabled').check();
  const pencil=page.getByRole('button',{name:'Volgorde aanpassen',exact:true});
  await expect(pencil).toBeVisible();
  await expect(pencil.locator('svg')).toHaveCount(1);
  await expect(pencil).toHaveText('');
  expect(await page.locator('.settings-order-row').evaluate(row=>{
    const rects=[...row.children].map(el=>el.getBoundingClientRect());
    return rects.every(r=>Math.abs((r.top+r.bottom)/2-(rects[0].top+rects[0].bottom)/2)<2);
  })).toBe(true);
  await pencil.click();
  await expect(page.locator('#orderDialog')).toBeVisible();
  await expect(page.locator('#orderGroup')).toHaveValue('BE');
  const rows = page.locator('#orderList .order-row');
  const name = await rows.first().locator('.order-name').textContent();
  await rows.first().getByRole('button', { name: /omlaag$/ }).click();
  await expect(rows.nth(1).locator('.order-name')).toHaveText(name);
  await page.locator('#orderDone').click();
  await page.reload();
  await menu(page);
  await expect(page.locator('#orderEnabled')).toBeChecked();
  await page.locator('#orderEdit').click();
  await expect(rows.nth(1).locator('.order-name')).toHaveText(name);
  await page.locator('#orderReset').click();
  await expect(rows.first().locator('.order-name')).toHaveText(name);
});

test('pointer drag updates the personal station order', async ({ page }) => {
  await seed(page, {'radio-station-id': 'stubru'});
  await menu(page);
  await page.locator('#orderEnabled').check();
  await page.locator('#orderEdit').click();
  const rows = page.locator('#orderList .order-row');
  const firstName = await rows.first().locator('.order-name').textContent();
  const grip = rows.first().locator('.order-grip');
  const target = rows.nth(1);
  const a = await grip.boundingBox();
  const b = await target.boundingBox();
  expect(a).not.toBeNull();
  expect(b).not.toBeNull();
  await page.mouse.move(a.x+a.width/2,a.y+a.height/2);
  await page.mouse.down();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:10});
  await page.mouse.up();
  await expect(rows.nth(1).locator('.order-name')).toHaveText(firstName);
});

test('dated version is displayed independently of the deployment fingerprint', async ({page}) => {
  await page.route('**/radio-version.json',route=>route.fulfill({
    json:{build:'build-0123456789ab',version:'20261216-103015'}
  }));
  await seed(page, {'radio-station-id':'stubru'});
  await menu(page);
  await expect(page.locator('#radioBuildVersion')).toHaveText('Versie 20261216-103015');
});

test('older deployment fingerprints remain readable after rollback', async ({page}) => {
  await page.route('**/radio-version.json',route=>route.fulfill({
    json:{build:'build-0123456789ab'}
  }));
  await seed(page, {'radio-station-id':'stubru'});
  await menu(page);
  await expect(page.locator('#radioBuildVersion')).toHaveText('Versie build-0123456789ab');
});

test('missing build identifier does not prevent use of radio', async ({ page }) => {
  await page.route('**/radio-version.json', route => route.fulfill({status:404,body:''}));
  await seed(page, {'radio-station-id':'stubru'});
  await menu(page);
  await expect(page.locator('#radioBuildVersion')).toHaveText('Versie onbekend');
  await page.locator('#displaySettingsButton').click();
  await page.locator('#playButton').click();
  await playing(page);
});

test('cover artwork loads and can be disabled independently of playback', async ({ page }) => {
  const id = '00000000-0000-0000-0000-000000000001';
  const image = ROOT + '/radio-artwork-image.php?id=' + '1'.repeat(64);
  // Test-only artwork, never added to or published with the actual application.
  await page.route(image, route => route.fulfill({
    contentType:'image/svg+xml',
    body:'<svg xmlns="http://www.w3.org/2000/svg" width="250" height="250"><rect width="250" height="250" fill="#24354c"/><circle cx="125" cy="125" r="85" fill="#d6b77a"/><circle cx="125" cy="125" r="15" fill="#24354c"/></svg>'
  }));
  await page.route('**/radio-artwork.php?*', route => route.fulfill({
    json:{image,kind:'album',creditUrl:'https://musicbrainz.org/release-group/'+id}
  }));
  await seed(page, {'radio-station-id':'stubru','radio-albumart-visible':'true'});
  await page.locator('#playButton').click();
  await playing(page);
  await expect(page.locator('#stationArtwork')).toHaveClass(/has-track-artwork/);
  await expect(page.locator('#playerAmbientArt')).toHaveAttribute('src', image);
  await expect(page.locator('#miniPlayerArtwork')).toHaveAttribute('src', image);
  await expect(page.locator('#miniPlayerArtwork')).not.toHaveAttribute('hidden', '');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('#trackArtworkBackground')).toHaveCSS('animation-name','none');
  await page.setViewportSize({width:1024,height:500});
  await page.evaluate(() => window.scrollTo(0,document.documentElement.scrollHeight));
  await expect(page.locator('#miniPlayer')).toHaveAttribute('aria-hidden','false');
  await expect(page.locator('#miniPlayerArtwork')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0,0));
  await menu(page);
  await page.locator('#settingsDisplayOptions summary').click();
  await page.locator('#albumArtToggle').uncheck();
  await expect(page.locator('#stationArtwork')).not.toHaveClass(/has-track-artwork/);
  await expect(page.locator('#playerAmbientArt')).not.toHaveAttribute('src', /.+/);
  await expect(page.locator('#miniPlayerArtwork')).toBeHidden();
  await expect(page.locator('#miniPlayerArtwork')).not.toHaveAttribute('src', /.+/);
  await playing(page);
});

test('temporary artwork error retries on the same track after cooldown', async ({page}) => {
  const image = ROOT + '/radio-artwork-image.php?id=' + '3'.repeat(64);
  let lookups = 0;
  await page.route(image, route => route.fulfill({
    contentType:'image/svg+xml',
    body:'<svg xmlns="http://www.w3.org/2000/svg" width="250" height="250"><rect width="250" height="250" fill="#43505c"/></svg>'
  }));
  await page.route('**/radio-artwork.php?*', route => {
    lookups++;
    return route.fulfill({json:lookups === 1
      ? {image:null,status:'temporary_error'}
      : {image,kind:'album',creditUrl:'https://musicbrainz.org/release-group/00000000-0000-0000-0000-000000000003'}});
  });
  await seed(page, {'radio-station-id':'stubru','radio-albumart-visible':'true'});
  await expect.poll(() => page.evaluate(() => artworkRetryAt > Date.now() && !artworkRequest)).toBe(true);
  await page.evaluate(() => setTrack(currentTrack.artist,currentTrack.title));
  expect(lookups).toBe(1);
  // Advance only the synchronous clock comparison; no artificial network wait.
  await page.evaluate(() => {
    const realNow = Date.now;
    try {
      const afterCooldown = artworkRetryAt + 1;
      Date.now = () => afterCooldown;
      setTrack(currentTrack.artist,currentTrack.title);
    } finally { Date.now = realNow; }
  });
  await expect(page.locator('#stationArtwork')).toHaveClass(/has-track-artwork/);
  expect(lookups).toBe(2);
  await page.evaluate(() => setTrack(currentTrack.artist,currentTrack.title));
  expect(lookups).toBe(2);
});

test('theme choice and build version are visible and persisted', async ({ page }) => {
  await seed(page, {'radio-station-id': 'stubru', 'radio-theme': 'light'});
  await menu(page);
  await expect(page.locator('#radioBuildVersion')).toHaveText(/^Versie \d{8}-\d{6}$/);
  await page.locator('#darkModeToggle').check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('Christmas has its own first tab with all six stations and leaves country ordering intact', async ({page}) => {
  const personal = {NL:['npo2','npo1'],BE:['stubru','mnm']};
  const seasonal=['skychristmas','qchristmas','joechristmas','nostalgiechristmas','noordzeekerstbe','beonexmas'];
  await seed(page, {'radio-station-id':'npo1','radio-order-enabled':'true',
    'radio-station-orders':JSON.stringify(personal),'radio-show-theme-stations':'false'});
  const ids = code => page.locator('#radioPanel-'+code+' .country-stations > .station').evaluateAll(nodes=>nodes.map(el=>el.dataset.stationId));
  const visibleTabs=()=>page.locator('[data-radio-tab]:not([hidden])').evaluateAll(nodes=>nodes.map(el=>el.dataset.radioTab));
  expect(await visibleTabs()).toEqual(['CHRISTMAS','NL','BE']);
  expect(await ids('CHRISTMAS')).toEqual(seasonal);
  expect((await ids('NL')).slice(0,2)).toEqual(['npo2','npo1']);
  expect((await ids('BE')).slice(0,2)).toEqual(['stubru','mnm']);
  for(const id of seasonal) await expect(card(page,id)).toHaveCount(1);
  await expect(card(page,'538dance')).toHaveCount(0);
  await tab(page,'CHRISTMAS').click();
  for(const id of seasonal) await expect(card(page,id)).toBeVisible();
  await expect(title(page)).toHaveText('NPO Radio 1');
  await expect(page.locator('.radio-country-favorite-wrap')).toBeHidden();
  await tab(page,'CHRISTMAS').press('ArrowRight');
  await expect(tab(page,'NL')).toHaveAttribute('aria-selected','true');
  await tab(page,'NL').press('Home');
  await expect(tab(page,'CHRISTMAS')).toHaveAttribute('aria-selected','true');
  await menu(page);
  await page.locator('#showChristmasStationsToggle').uncheck();
  await expect(tab(page,'CHRISTMAS')).toBeHidden();
  expect(await visibleTabs()).toEqual(['NL','BE']);
  await expect(tab(page,'NL')).toHaveAttribute('aria-selected','true');
  for(const id of seasonal) await expect(card(page,id)).toHaveCount(0);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('radio-station-orders')))).toEqual(personal);
  await page.reload();
  await menu(page);
  await expect(page.locator('#showChristmasStationsToggle')).not.toBeChecked();
  const search = await openSearch(page);
  await search.fill('Christmas');
  await expect(card(page,'skychristmas')).toHaveCount(0);
  await search.fill('');
  await menu(page);
  await page.locator('#showChristmasStationsToggle').check();
  await expect(tab(page,'CHRISTMAS')).toBeVisible();
  await tab(page,'CHRISTMAS').click();
  expect(await ids('CHRISTMAS')).toEqual(seasonal);
  await expect(card(page,'skychristmas')).toBeVisible();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('radio-station-orders')))).toEqual(personal);
  await expect(title(page)).toHaveText('NPO Radio 1');
});

test('Regional directory expands beneath Dutch stations without interrupting playback', async ({page},info) => {
  await page.setViewportSize({width:320,height:844});
  await seed(page, {'radio-station-id':'npo1','radio-show-christmas-stations':'true'});
  const regional=page.locator('#radioRegionalToggle');
  const mainFavorite=page.locator('[data-country-favorite]');
  const regionalFavorite=page.locator('#radioRegionalFavorite');
  await expect(regional).toBeVisible();
  await expect(regional).toHaveAttribute('aria-expanded','false');
  await expect(card(page,'l1radio')).toBeHidden();
  await page.locator('#playButton').click();
  await playing(page);
  await regional.click();
  await expect(tab(page,'NL')).toHaveAttribute('aria-selected','true');
  await expect(regional).toHaveAttribute('aria-expanded','true');
  await expect(card(page,'l1radio')).toBeVisible();
  await expect(card(page,'npo1')).toBeVisible();
  await expect(mainFavorite).toHaveAttribute('data-country-favorite','NL');
  await regionalFavorite.click();
  await expect(regionalFavorite).toHaveAttribute('aria-pressed','true');
  await expect(mainFavorite).toHaveAttribute('aria-pressed','false');
  await expect(title(page)).toHaveText('NPO Radio 1');
  await playing(page);
  await regional.press('Enter');
  await expect(regional).toHaveAttribute('aria-expanded','false');
  await expect(card(page,'l1radio')).toBeHidden();
  await regional.press('Space');
  await expect(regional).toHaveAttribute('aria-expanded','true');
  const layout=await page.evaluate(()=>{
    const rects=[...document.querySelectorAll('[data-radio-tab]:not([hidden])')].map(e=>e.getBoundingClientRect());
    const nav=document.getElementById('radioCountryTabs').getBoundingClientRect();
    const region=document.getElementById('radioRegionalToggle').getBoundingClientRect();
    return {singleRow:rects.length===3&&rects.every(r=>Math.abs(r.top-rects[0].top)<1&&r.height>=44&&r.right<=nav.right),
      targets:region.height>=44,
      overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};
  });
  expect(layout).toEqual({singleRow:true,targets:true,overflow:false});
  await info.attach('regional-directory-320',{body:await page.screenshot({fullPage:true,animations:'disabled'}),contentType:'image/png'});
  await tab(page,'BE').click();
  await expect(regional).toBeHidden();
  await expect(title(page)).toHaveText('NPO Radio 1');
  await playing(page);
  await tab(page,'NL').click();
  await expect(regional).toHaveAttribute('aria-expanded','false');
  await regional.click();
  await card(page,'l1radio').locator('.station-select').click();
  await expect(title(page)).toHaveText('L1 Radio');
  await page.reload();
  await expect(tab(page,'NL')).toHaveAttribute('aria-selected','true');
  await expect(regional).toHaveAttribute('aria-expanded','true');
  await expect(regionalFavorite).toHaveAttribute('aria-pressed','true');
  await expect(card(page,'l1radio')).toBeVisible();
  await menu(page);
  await page.locator('#orderEnabled').check();
  await page.locator('#orderEdit').click();
  await expect(page.locator('#orderGroup')).toHaveValue('LOCAL_NL');
  await page.locator('#orderDone').click();
});

for (const width of [320,1440]) {
  test('Search icon opens and closes on '+width+'px', async ({page},info) => {
    await page.setViewportSize({width,height:844});
    await seed(page, {'radio-station-id':'npo1'});
    const toggle=page.locator('#stationSearchToggle');
    const input=page.locator('#stationSearchInput');
    await expect(toggle).toBeVisible();
    await expect(input).toBeHidden();
    await page.locator('#playButton').click();
    await playing(page);
    await toggle.click();
    await expect(input).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-expanded','true');
    await input.fill('Limburg');
    await expect(card(page,'l1radio')).toBeVisible();
    await expect(page.locator('#radioRegionalToggle')).toHaveAttribute('aria-expanded','true');
    await expect(title(page)).toHaveText('NPO Radio 1');
    await playing(page);
    await info.attach('search-open-'+width,{body:await page.screenshot({fullPage:true,animations:'disabled'}),contentType:'image/png'});
    await input.press('Escape');
    await expect(input).toBeHidden();
    await expect(toggle).toBeFocused();
    await expect(input).toHaveValue('');
    await expect(card(page,'l1radio')).toBeHidden();
    await page.keyboard.press('/');
    await expect(input).toBeFocused();
    await toggle.click();
    await expect(input).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded','false');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
    await playing(page);
  });
}

test('Christmas search and selected station restore work at 320px', async ({page},info) => {
  await page.setViewportSize({width:320,height:844});
  await seed(page, {'radio-station-id':'stubru','radio-show-christmas-stations':'true'});
  const input=await openSearch(page);
  await input.fill('kerst');
  await expect(page.locator('#radioPanel-CHRISTMAS .station:not([hidden])')).toHaveCount(6);
  await card(page,'beonexmas').locator('.station-select').click();
  await playing(page);
  await expect(tab(page,'CHRISTMAS')).toHaveAttribute('aria-selected','true');
  await page.reload();
  await expect(title(page)).toHaveText('Be One Xmas');
  await expect(tab(page,'CHRISTMAS')).toHaveAttribute('aria-selected','true');
  await expect(card(page,'beonexmas')).toBeVisible();
  await expect(page.locator('#radioPanel-CHRISTMAS .station')).toHaveCount(6);
  const layout=await page.evaluate(()=>{
    const nav=document.getElementById('radioCountryTabs').getBoundingClientRect();
    const tabs=[...document.querySelectorAll('[data-radio-tab]:not([hidden])')].map(e=>e.getBoundingClientRect());
    return {fits:tabs.every(r=>r.left>=nav.left-1&&r.right<=nav.right+1&&r.bottom<=nav.bottom+1&&r.height>=44),
      overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};
  });
  expect(layout).toEqual({fits:true,overflow:false});
  await info.attach('christmas-tab-320',{body:await page.screenshot({fullPage:true,animations:'disabled'}),contentType:'image/png'});
});

test('each Christmas channel uses its own stream, track metadata and album art', async ({page}) => {
  test.setTimeout(90000);
  const seasonal=[
    ['skychristmas','Sky Radio Christmas','NL','https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR08.mp3'],
    ['qchristmas','Qmusic Christmas','NL','https://stream.qmusic.nl/thema/mp3'],
    ['joechristmas','JOE Christmas','BE','https://audio-streaming.joe.be/joe-christmas.aac'],
    ['nostalgiechristmas','Nostalgie Christmas','BE','https://stream.rcs.revma.com/hdv48cq4ehuvv'],
    ['noordzeekerstbe','Kerstradio Noordzee','BE','https://stream.noordzee105.be/krn'],
    ['beonexmas','Be One Xmas','BE','https://live.radiostudio.be/beonexmas']
  ];
  const imageBase=ROOT+'/radio-artwork-image.php?id=';
  const artist='Testartiest';
  // Each response has a unique track and cover so stale cross-station
  // metadata or artwork cannot satisfy the next assertion.
  await page.route('**/be-nowplaying.php?*',route=>{
    const station=new URL(route.request().url()).searchParams.get('station');
    return route.fulfill({json:{artist,title:'Kerst '+station}});
  });
  await page.route('https://np.tritondigital.com/public/nowplaying?*',route=>{
    const mount=new URL(route.request().url()).searchParams.get('mountName');
    if(mount!=='SRGSTR08') return route.abort();
    return route.fulfill({contentType:'application/xml',headers:{'access-control-allow-origin':'*'},
      body:'<root><nowplaying-info><property>240000</property><property>'+Date.now()+'</property><property>Kerst skychristmas</property><property>'+artist+'</property></nowplaying-info></root>'});
  });
  await page.route('**/radio-artwork.php?*',route=>{
    const url=new URL(route.request().url());
    const id=seasonal.findIndex(([id])=>url.searchParams.get('title')==='Kerst '+id);
    if(id<0||url.searchParams.get('artist')!==artist) return route.fulfill({json:{image:null}});
    const uuid='00000000-0000-0000-0000-'+String(id+1).padStart(12,'0');
    return route.fulfill({json:{image:imageBase+String(id+1).padStart(64,'0'),kind:'album',creditUrl:'https://musicbrainz.org/release-group/'+uuid}});
  });
  await page.route('**/radio-artwork-image.php?*',route=>route.fulfill({
    contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="250" height="250"><rect width="250" height="250" fill="#204839"/></svg>'
  }));
  await seed(page, {'radio-station-id':'npo1','radio-albumart-visible':'true','radio-show-christmas-stations':'true'});
  for(const [i,[id,name,country,stream]] of seasonal.entries()){
    if(await tab(page,'CHRISTMAS').getAttribute('aria-selected')!=='true')await tab(page,'CHRISTMAS').click();
    await card(page,id).locator('.station-select').click();
    await playing(page);
    await expect(title(page)).toHaveText(name);
    await expect(tab(page,'CHRISTMAS')).toHaveAttribute('aria-selected','true');
    await expect(page.locator('#audio')).toHaveAttribute('src',stream);
    await expect(page.locator('#trackArtist')).toHaveText(artist);
    await expect(page.locator('#trackTitle')).toHaveText('Kerst '+id);
    const image=imageBase+String(i+1).padStart(64,'0');
    await expect(page.locator('#stationArtwork')).toHaveClass(/has-track-artwork/);
    await expect(page.locator('#trackArtworkBackground')).toHaveAttribute('src',image);
    await expect(page.locator('#playerAmbientArt')).toHaveAttribute('src',image);
    await expect(page.locator('#miniPlayerArtwork')).toHaveAttribute('src',image);
  }
  await menu(page);
  await page.locator('#showChristmasStationsToggle').uncheck();
  await expect(card(page,'beonexmas')).toHaveCount(0);
  await expect(title(page)).toHaveText('Be One Xmas');
  await playing(page);
  await expect(page).toHaveURL(new URL('/',ROOT).href);
  await page.reload();
  await expect(title(page)).toHaveText('NPO Radio 1');
});

test('published catalog applies hidden stations, default and menu options', async ({ page }) => {
  test.skip(!CATALOG, 'Requires isolated published catalog container');
  // Invalid saved ID still falls back to the configured CMS default.
  await seed(page, {'radio-station-id':'missing-test-station','radio-show-christmas-stations':'true'}, CATALOG);
  await expect(title(page)).toHaveText('Studio Brussel');
  await expect(tab(page, 'BE')).toHaveAttribute('aria-selected', 'true');
  await expect(card(page, 'npo1')).toHaveCount(0);
  await menu(page);
  await expect(page.locator('[data-menu="order"]')).toBeHidden();
  await expect(page.locator('[data-menu="christmas"]')).toBeHidden();
  await expect(tab(page,'CHRISTMAS')).toBeHidden();
  await expect(card(page,'skychristmas')).toHaveCount(0);
  await expect(card(page,'joechristmas')).toHaveCount(0);
});

test('offline notice and miniplayer respond without changing selected station', async ({ page, context }) => {
  await page.setViewportSize({ width: 1024, height: 500 });
  await seed(page, {'radio-station-id': 'stubru'});
  await page.locator('#playButton').click();
  await playing(page);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('#miniPlayer')).toHaveAttribute('aria-hidden', 'false');
  await expect(page.locator('#miniPlayerStation')).toHaveText('Studio Brussel');
  await context.setOffline(true);
  await expect(page.locator('#radioOfflineNotice')).toBeVisible();
  await expect(title(page)).toHaveText('Studio Brussel');
  await context.setOffline(false);
  await expect(page.locator('#radioOfflineNotice')).toBeHidden();
});


for (const width of [320,1440]) {
  test('Minimal volume and centered seasonal tabs on '+width+'px', async ({page},info) => {
    await page.setViewportSize({width,height:844});
    await seed(page, {'radio-station-id':'npo1','radio-volume':'0.64','radio-show-christmas-stations':'true'});
    const volume=page.locator('#volume');
    const percent=page.locator('#volumePercent');
    await expect(volume).toBeVisible();
    await expect(percent).toHaveText('64%');
    await expect(volume).toHaveAttribute('aria-valuetext','64%');
    await expect(volume).toHaveCSS('height','44px');
    await volume.focus();
    await volume.press('End');
    await expect(percent).toHaveText('100%');
    await volume.press('Home');
    await expect(percent).toHaveText('0%');
    await volume.fill('0.64');
    await expect(percent).toHaveText('64%');
    await expect(volume).toHaveAttribute('aria-valuetext','64%');
    await expect(page.locator('#radioTab-CHRISTMAS')).toHaveCSS('align-items','center');
    await expect(page.locator('#radioTab-CHRISTMAS')).toHaveCSS('justify-content','center');
    const fits=await page.evaluate(()=>{
      const track=document.getElementById('volume').getBoundingClientRect();
      const percent=document.getElementById('volumePercent').getBoundingClientRect();
      const rects=[...document.querySelectorAll('[data-radio-tab]:not([hidden])')].map(e=>e.getBoundingClientRect());
      return track.width>0 && track.right<=percent.left+1 &&
        rects.every(r=>Math.abs(r.top-rects[0].top)<1&&Math.abs(r.height-rects[0].height)<1) &&
        document.documentElement.scrollWidth<=document.documentElement.clientWidth+1;
    });
    expect(fits).toBe(true);
    await info.attach('refined-controls-'+width,{body:await page.screenshot({fullPage:true,animations:'disabled'}),contentType:'image/png'});
    await page.reload();
    await expect(percent).toHaveText('64%');
  });
}

test('blocked localStorage leaves radio and sleep timer usable', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['getItem','setItem','removeItem']) {
      const original = Storage.prototype[name];
      Storage.prototype[name] = function (...args) {
        if (this === window.localStorage) throw new DOMException('Storage denied', 'SecurityError');
        return original.apply(this, args);
      };
    }
  });
  // Do not seed localStorage: the browser deliberately rejects reads and writes.
  await page.goto(new URL('/',ROOT).href);
  await expect(title(page)).not.toBeEmpty();
  await expect(page.locator('#volume')).toHaveValue('0.75');
  await tab(page, 'BE').click();
  await card(page, 'stubru').locator('.station-select').click();
  await playing(page);
  await expect(eq(page, 'stubru')).toBeVisible();
  const favorite = card(page, 'stubru').locator('.favorite-button');
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#sleepButton')).toBeHidden();
  await menu(page);
  await page.locator('#settingsDisplayOptions summary').click();
  await page.locator('#sleepTimerToggle').check();
  await closeSettingsMenu(page);
  await page.locator('#sleepButton').click();
  await page.locator('.sleep-option[data-minutes="15"]').click();
  await expect(page.locator('#sleepButton')).toHaveClass(/\bactive\b/);
  await expect(page.locator('#sleepText')).toHaveText(/^(?:14:\d{2}|15:00)$/);
  await page.locator('#sleepButton').click();
  await page.locator('.sleep-option[data-minutes="0"]').click();
  await expect(page.locator('#sleepButton')).not.toHaveClass(/\bactive\b/);
  await playing(page);
});

test('malformed stored preferences do not break startup or subsequent changes', async ({ page }) => {
  await seed(page, {
    'radio-station-id':'stubru',
    'radio-favorites':'"invalid"',
    'radio-country-favorites':'{"bad":true}',
    'radio-station-orders':'broken JSON',
    'radio-wikipedia-cache-v1':'null',
    'radio-sleep-until':'Infinity'
  });
  await expect(title(page)).toHaveText('Studio Brussel');
  const favorite = card(page, 'stubru').locator('.favorite-button');
  await expect(favorite).toHaveAttribute('aria-pressed','false');
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#sleepButton')).not.toHaveClass(/\bactive\b/);
  await page.locator('#playButton').click();
  await playing(page);
});

test('local playback indicator follows buffering, recovery and pause', async ({ page }) => {
  await seed(page, {'radio-station-id':'stubru'});
  const indicator = page.locator('.playing-indicator');
  await expect(page.locator('.radio-selected-label')).toHaveCount(0);
  await expect(indicator).toBeHidden();
  await page.locator('#playButton').click();
  await playing(page);
  await expect(indicator).toBeVisible();
  await expect(indicator).toHaveText('Live');
  await expect(page.locator('body')).toHaveAttribute('data-radio-live','true');
  await expect(eq(page,'stubru')).toBeVisible();
  await page.locator('#audio').evaluate(audio => audio.dispatchEvent(new Event('waiting')));
  await expect(page.locator('body')).toHaveAttribute('data-radio-tone','progress');
  await expect(indicator).toBeHidden();
  await expect(eq(page,'stubru')).toBeHidden();
  await page.locator('#audio').evaluate(audio => audio.dispatchEvent(new Event('playing')));
  await expect(page.locator('body')).toHaveAttribute('data-radio-live','true');
  await expect(indicator).toBeVisible();
  await expect(eq(page,'stubru')).toBeVisible();
  await page.locator('#playButton').click();
  await expect(page.locator('#playButton')).toHaveAttribute('aria-label','Afspelen');
  await expect(indicator).toBeHidden();
  await expect(eq(page,'stubru')).toBeHidden();
});

// Diagnostic samples only: CI resource scheduling varies, and browsers may
// already cull offscreen paint. Never use these numbers as a timing threshold.
async function recordBufferTrace(page, label) {
  const session=await page.context().newCDPSession(page);
  const eventNames=['Paint','RasterTask','Layout','UpdateLayoutTree','DrawFrame'];
  const events=Object.fromEntries(eventNames.map(name=>[name,{count:0,durationMs:0}]));
  let timeout;
  try {
    session.on('Tracing.dataCollected',({value})=>{
      for(const event of value){
        if(!Object.hasOwn(events,event.name) || !['X','I','i'].includes(event.ph)) continue;
        events[event.name].count++;
        events[event.name].durationMs+=(event.dur||0)/1000;
      }
    });
    const completed=new Promise(resolve=>session.once('Tracing.tracingComplete',resolve));
    await session.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.frame',transferMode:'ReportEvents'});
    const started=Date.now();
    // A fixed observation interval covers one complete 1.4 s ring cycle.
    await page.waitForTimeout(1600);
    const intervalMs=Date.now()-started;
    await session.send('Tracing.end');
    await Promise.race([completed,new Promise((_,reject)=>{
      timeout=setTimeout(()=>reject(new Error('Chromium trace completion unavailable')),5000);
    })]);
    return {label,intervalMs,events};
  } finally {
    clearTimeout(timeout);
    await session.detach();
  }
}

test('RadioDirect buffering ring pauses when artwork leaves the viewport', async ({page,browserName},info)=>{
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await seed(page, {'radio-station-id':'stubru','radio-theme':'light','radio-albumart-visible':'false','radio-animations-visible':'true'},BRAND);
  await page.locator('#playButton').click();
  await playing(page);
  const artwork=page.locator('#stationArtwork');
  await artwork.scrollIntoViewIfNeeded();
  await expect(page.locator('html')).toHaveAttribute('data-radio-artwork-offscreen','false');
  await page.locator('#audio').evaluate(audio=>audio.dispatchEvent(new Event('waiting')));
  await expect(page.locator('body')).toHaveAttribute('data-radio-tone','progress');
  const ring=()=>artwork.evaluate(el=>{
    const css=getComputedStyle(el,'::after');
    return {name:css.animationName,state:css.animationPlayState,opacity:css.opacity};
  });
  const animated=await page.evaluate(()=>CSS.supports('mask-composite','exclude'));
  if(animated) expect(await ring()).toMatchObject({name:'rd-buffer-ring',state:'running',opacity:'1'});
  const samples=[];
  let profileError=null;
  const profile=async label=>{
    if(browserName!=='chromium'||!animated||profileError) return;
    // Each sample has its own fixture buffer interval; don't let the real
    // reconnect timer become due during a later diagnostic sample.
    await page.locator('#audio').evaluate(audio=>{
      audio.dispatchEvent(new Event('playing'));
      audio.dispatchEvent(new Event('waiting'));
    });
    await expect(page.locator('body')).toHaveAttribute('data-radio-tone','progress');
    try { samples.push(await recordBufferTrace(page,label)); }
    catch(error) {
      // The measurement is diagnostic, not a way to bypass behavior checks.
      profileError=error.message;
      info.annotations.push({type:'buffer trace unavailable',description:profileError});
    }
  };
  await profile('visible-running');
  // Also exercise the independent preference: no miniplayer is required to pause the ring.
  await page.evaluate(()=>{
    document.documentElement.dataset.miniPlayerVisible='false';
    window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});
  });
  await expect(page.locator('html')).toHaveAttribute('data-radio-artwork-offscreen','true');
  await expect(page.locator('body')).toHaveAttribute('data-radio-tone','progress');
  expect((await ring()).state).toBe('paused');
  // Compare the old running offscreen state against the new paused state
  // with the same viewport, scroll position, artwork and media fixture.
  await profile('offscreen-paused');
  if(browserName==='chromium' && animated && !profileError) {
    await page.evaluate(()=>document.documentElement.dataset.radioArtworkOffscreen='false');
    try {
      expect((await ring()).state).toBe('running');
      await profile('offscreen-running-reference');
    } finally {
      await page.evaluate(()=>document.documentElement.dataset.radioArtworkOffscreen='true');
    }
    expect((await ring()).state).toBe('paused');
  }
  if(browserName==='chromium'){
    const report={viewport:page.viewportSize(),theme:'light',samples,profileError,
      note:'Diagnostic Chromium timeline events; zero events may reflect browser culling. No cross-run performance threshold.'};
    console.log('RadioDirect buffer profile: '+JSON.stringify(report));
    await info.attach('buffer-profile',{body:JSON.stringify(report,null,2),contentType:'application/json'});
  }
  await artwork.scrollIntoViewIfNeeded();
  await expect(page.locator('html')).toHaveAttribute('data-radio-artwork-offscreen','false');
  if(animated) expect((await ring()).state).toBe('running');
  await page.emulateMedia({reducedMotion:'reduce'});
  expect((await ring()).name).toBe('none');
  await page.locator('#audio').evaluate(audio=>audio.dispatchEvent(new Event('playing')));
  await playing(page);
});

test('RadioDirect secondary controls share the existing control radius', async ({page})=>{
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await seed(page, {'radio-station-id':'stubru','radio-theme':'light'},BRAND);
  for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:844});
    for(const theme of ['light','dark']){
      await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
      const sizes=await page.evaluate(()=>{
        const css=selector=>getComputedStyle(document.querySelector(selector));
        return {
          token:css('html').getPropertyValue('--ui-radius-control').trim(),
          mini:css('.mini-control:not(.mini-play-button)').borderTopLeftRadius,
          service:css('.music-service-link').borderTopLeftRadius,
          primary:css('.mini-play-button').borderTopLeftRadius,
          gap:css('.mini-player-controls').gap
        };
      });
      expect(sizes.mini).toBe(sizes.token);
      expect(sizes.service).toBe(sizes.token);
      expect(sizes.primary).toBe('50%');
      expect(sizes.gap).toBe('4px');
    }
  }
});

test('consolidated theme tokens retain existing computed values', async ({ page }) => {
  await seed(page, {'radio-station-id':'stubru','radio-theme':'light'});
  const read = () => page.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    const token = key => css.getPropertyValue(key).trim().replace(/\s/g,'');
    return [token('--bg'), token('--muted'), token('--panel'), token('--border'),
      token('--studio-surface'), token('--ui-radius-control'), token('--ui-touch-target')];
  });
  expect(await read()).toEqual(['#f4f5f7','#566070','rgba(255,255,255,.78)','rgba(15,18,24,.13)','#fff','10px','44px']);
  await menu(page);
  await page.locator('#darkModeToggle').check();
  expect(await read()).toEqual(['#101216','#a4abb6','rgba(255,255,255,.055)','rgba(255,255,255,.09)','#191d23','10px','44px']);
  await page.evaluate(() => localStorage.removeItem('radio-theme'));
  await page.emulateMedia({colorScheme:'light'});
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme','system');
  expect(await read()).toEqual(['#f4f5f7','#566070','rgba(255,255,255,.78)','rgba(15,18,24,.13)','#fff','10px','44px']);
  await page.emulateMedia({colorScheme:'dark'});
  expect(await read()).toEqual(['#101216','#9297a2','rgba(255,255,255,.055)','rgba(255,255,255,.09)','#191d23','10px','44px']);
});

test('artist photo retains credit but is not copied into the miniplayer', async ({page}) => {
  const image = ROOT + '/radio-artwork-image.php?id=' + '2'.repeat(64);
  await page.route(image, route => route.fulfill({
    contentType:'image/svg+xml',
    body:'<svg xmlns="http://www.w3.org/2000/svg" width="250" height="250"><rect width="250" height="250" fill="#43505c"/></svg>'
  }));
  await page.route('**/radio-artwork.php?*', route => route.fulfill({
    json:{image,kind:'artist',creditUrl:'https://commons.wikimedia.org/wiki/File:Test-radio-artist.svg',creditLabel:'Foto: Test / CC BY-SA'}
  }));
  await seed(page, {'radio-station-id':'stubru','radio-albumart-visible':'true','radio-artist-photo-visible':'true'});
  await expect(page.locator('#stationArtwork')).toHaveClass(/has-track-artwork/);
  await expect(page.locator('#artworkCredit')).toBeVisible();
  await expect(page.locator('#playerAmbientArt')).toHaveAttribute('src',image);
  await expect(page.locator('#miniPlayerArtwork')).not.toHaveAttribute('src',/.+/);
  await expect(page.locator('#miniPlayerArtwork')).toBeHidden();
});

test('theme family on a narrow phone stays usable with clear controls', async ({page},info) => {
  await page.setViewportSize({width:320,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page, {'radio-station-id':'538','radio-show-theme-stations':'true'});
  const family = page.locator('.station[data-radio-family="538"]');
  await family.locator('.station-family-toggle').click();
  const panel = page.locator('#radioThemePanel-538');
  await expect(panel).toBeVisible();
  const close = panel.locator('.station-theme-close');
  await expect(close).toBeVisible();
  for (const theme of ['light','dark']) {
    await page.evaluate(theme => applyTheme(theme,false),theme);
    const surfaces = await panel.evaluate(el => {
      const tile = el.querySelector('.station:not(.active)');
      const heading = el.querySelector('.station-theme-heading');
      const style = getComputedStyle(el);
      const tileStyle = getComputedStyle(tile);
      return {
        separateSurface: style.backgroundColor !== tileStyle.backgroundColor,
        distinctBorder: style.borderTopColor !== tileStyle.borderTopColor,
        headingDivider: getComputedStyle(heading).borderBottomStyle === 'solid'
      };
    });
    expect(surfaces).toEqual({separateSurface:true,distinctBorder:true,headingDivider:true});
    await info.attach('theme-family-320-'+theme,{body:await panel.screenshot({animations:'disabled'}),contentType:'image/png'});
  }
  const geometry = await panel.evaluate(panel => {
    const rect = el => el.getBoundingClientRect();
    const rows = [...panel.querySelectorAll('.station')].filter(el=>el.getClientRects().length);
    const first = rows[0], second = rows[1];
    const overlap = (a,b) => Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 &&
      Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
    return { rows:rows.length, sameColumn: Math.abs(rect(first).left-rect(second).left)<1,
      closeHeight:rect(panel.querySelector('.station-theme-close')).height,
      colliding: rows.some(row=>overlap(rect(row.querySelector('.station-name-line')),
        rect(row.querySelector('.favorite-button')))),
      overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1 };
  });
  await info.attach('theme-family-320',{body:await page.screenshot({fullPage:true,animations:'disabled'}),contentType:'image/png'});
  expect(geometry.rows).toBeGreaterThan(1);
  expect(geometry.sameColumn).toBe(true);
  expect(geometry.closeHeight).toBeGreaterThanOrEqual(44);
  expect(geometry.colliding).toBe(false);
  expect(geometry.overflow).toBe(false);
  await close.click();
  await expect(panel).toBeHidden();
});


test('theme family slides both ways without interrupting playback and honors motion settings', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await seed(page, {'radio-station-id':'538','radio-show-theme-stations':'true',
    'radio-animations-visible':'true'}, BRAND);
  await page.locator('#playButton').click();
  await playing(page);
  await page.evaluate(()=>window.__themeMotionAudio=document.getElementById('audio'));
  const toggle = page.locator('.station[data-radio-family="538"] .station-family-toggle');
  const panel = page.locator('#radioThemePanel-538');

  // Capture a deterministic intermediate frame in the actual browser animation,
  // rather than racing a 160 ms transition against the CI machine's speed.
  const opening = await toggle.evaluate(button=>{
    button.click();
    const panel=document.getElementById(button.getAttribute('aria-controls'));
    const animation=panel.getAnimations()[0];
    animation.pause();
    animation.currentTime=80;
    const frame={height:panel.getBoundingClientRect().height,
      duration:animation.effect.getTiming().duration, inert:panel.inert};
    animation.finish();
    return frame;
  });
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(panel).not.toHaveAttribute('data-theme-panel-motion','true');
  const fullHeight=await panel.evaluate(el=>el.getBoundingClientRect().height);
  expect(opening.duration).toBe(160);
  expect(opening.height).toBeGreaterThan(0);
  expect(opening.height).toBeLessThan(fullHeight);
  expect(opening.inert).toBe(false);

  const closing=await panel.evaluate(el=>{
    const close=el.querySelector('.station-theme-close');
    close.focus();
    close.click();
    const animation=el.getAnimations()[0];
    animation.pause();
    animation.currentTime=80;
    const frame={height:el.getBoundingClientRect().height,hidden:el.hidden,inert:el.inert};
    animation.finish();
    return frame;
  });
  expect(closing.height).toBeGreaterThan(0);
  expect(closing.height).toBeLessThan(fullHeight);
  expect(closing.hidden).toBe(false);
  expect(closing.inert).toBe(true);
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(toggle).toBeFocused();
  await expect(panel).toBeHidden();

  // Immediate repeated toggles cannot leave a hidden or inert open panel.
  await toggle.evaluate(button=>{button.click();button.click();button.click();});
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(panel).toBeVisible();
  await expect(panel).not.toHaveAttribute('data-theme-panel-motion','true');
  expect(await panel.evaluate(el=>el.inert)).toBe(false);

  await page.emulateMedia({reducedMotion:'reduce'});
  await toggle.evaluate(button=>button.click());
  expect(await panel.evaluate(el=>el.hidden && el.getAnimations().length===0)).toBe(true);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>document.getElementById('animationsToggle').click());
  await expect(page.locator('html')).toHaveAttribute('data-animations-visible','false');
  await toggle.evaluate(button=>button.click());
  expect(await panel.evaluate(el=>!el.hidden && el.getAnimations().length===0)).toBe(true);
  await toggle.evaluate(button=>button.click());
  await expect(panel).toBeHidden();
  expect(await page.evaluate(()=>window.__themeMotionAudio===document.getElementById('audio'))).toBe(true);
  await playing(page);
});

test('RadioDirect tablet family names fit and two-column station heights stay consistent', async ({page})=>{
  await page.setViewportSize({width:768,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page,{'radio-station-id':'538','radio-show-theme-stations':'true'},BRAND);
  const joe=page.locator('.station[data-radio-family="joenl"]');
  for(const width of [761,768,820]){
    await page.setViewportSize({width,height:900});
    const result=await joe.evaluate(el=>{
      const name=el.querySelector('.station-name-text');
      const toggle=el.querySelector('.station-family-toggle').getBoundingClientRect();
      const favorite=el.querySelector('.favorite-button').getBoundingClientRect();
      return {text:name.textContent, fits:name.scrollHeight<=name.clientHeight+2&&name.scrollWidth<=name.clientWidth+2,
        controls:[toggle.width,toggle.height,favorite.width,favorite.height]};
    });
    expect(result.text).toBe('JOE Nederland');
    expect(result.fits,'name at '+width+'px').toBe(true);
    expect(result.controls.every(size=>size>=44)).toBe(true);
  }
  for(const width of [360,390,760]){
    await page.setViewportSize({width,height:900});
    const heights=await joe.evaluate(el=>[...el.parentElement.children]
      .filter(card=>card.classList.contains('station')&&!card.hidden)
      .map(card=>card.getBoundingClientRect().height));
    expect(heights.length).toBeGreaterThan(2);
    expect(Math.max(...heights)-Math.min(...heights),'card heights at '+width+'px').toBeLessThan(2);
  }
  await page.setViewportSize({width:320,height:844});
  await page.locator('.station[data-radio-family="538"] .station-family-toggle').click();
  const heading=page.locator('#radioThemePanel-538 .station-theme-heading > span');
  await expect(heading).toBeVisible();
  expect(await heading.textContent()).toBe('Radio 538\u00a0· themakanalen');
});

test('RadioDirect narrow single-column cards use their width and retain visible focus', async ({page})=>{
  await page.setViewportSize({width:320,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page,{'radio-station-id':'538','radio-show-theme-stations':'true'},BRAND);
  const family=page.locator('.station[data-radio-family="538"]');
  await family.locator('.station-family-toggle').click();
  const panel=page.locator('#radioThemePanel-538');
  await expect(panel).toBeVisible();
  for(const theme of ['light','dark']){
    await page.evaluate(theme=>applyTheme(theme,false),theme);
    for(const tile of [family,panel.locator('.station').first()]){
      const geometry=await tile.evaluate(el=>{
        const box=s=>el.querySelector(s).getBoundingClientRect();
        const logo=box('.station-logo-wrap'), name=box('.station-name-line');
        const star=box('.favorite-button');
        const toggle=el.querySelector('.station-family-toggle');
        const action=toggle?toggle.getBoundingClientRect():star;
        return {horizontal:logo.right<=name.left+1,
          nameFits:name.right<=action.left+1,
          aligned:Math.abs((logo.top+logo.bottom-star.top-star.bottom)/2)<=1,
          touch:star.width>=44&&star.height>=44&&action.width>=44&&action.height>=44,
          direction:getComputedStyle(el.querySelector('.station-select')).flexDirection};
      });
      expect(geometry).toEqual({horizontal:true,nameFits:true,aligned:true,touch:true,direction:'row'});
      const star=tile.locator('.favorite-button');
      await page.keyboard.press('Tab');
      await star.focus();
      // Keyboard modality ensures :focus-visible applies across browsers.
      await expect(star).toBeFocused();
      await expect(star).toHaveCSS('outline-offset','-3px');
    }
  }
  await panel.locator('.station-theme-close').click();
  await expect(panel).toBeHidden();
  await page.setViewportSize({width:390,height:844});
  await expect(family.locator('.station-select')).toHaveCSS('flex-direction','column');
});

test('visible miniplayer reserves scroll clearance as well as end-of-list padding', async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page,{'radio-station-id':'538','radio-mini-player-visible':'true'},BRAND);
  await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
  await expect(page.locator('#miniPlayer')).toHaveAttribute('aria-hidden','false');
  const metrics=await page.evaluate(async()=>{
    const root=document.documentElement;
    const directory=document.querySelector('.station-groups');
    const cards=[...document.querySelectorAll('.country-stations > .station')].filter(el=>el.getClientRects().length);
    const target=cards[Math.floor(cards.length/2)];
    target.scrollIntoView({block:'end',behavior:'instant'});
    // Wait for the browser to present the first scroll before issuing a
    // conflicting scroll-to-top. Firefox may process scrollIntoView and
    // scrollTo in different rendering turns under CI load.
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return {clearance:parseFloat(getComputedStyle(root).scrollPaddingBottom),
      endPadding:parseFloat(getComputedStyle(directory).paddingBottom),
      targetBottom:target.getBoundingClientRect().bottom,
      miniTop:document.getElementById('miniPlayer').getBoundingClientRect().top};
  });
  expect(metrics.clearance).toBeGreaterThanOrEqual(110);
  expect(metrics.clearance).toBe(metrics.endPadding);
  expect(metrics.targetBottom).toBeLessThanOrEqual(metrics.miniTop+1);
  await expect(page.locator('.player')).not.toBeInViewport();
  await page.evaluate(()=>window.scrollTo({top:0,left:0,behavior:'instant'}));
  await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
  await expect(page.locator('.player')).toBeInViewport();
  await expect(page.locator('#miniPlayer')).toHaveAttribute('aria-hidden','true');
  await expect(page.locator('html')).toHaveCSS('scroll-padding-bottom','auto');
});

for (const familyId of ['538','veronica']) {
  for (const [width,columns] of [[1440,4],[820,3],[390,2],[320,1]]) {
    test('RadioDirect '+familyId+' theme cards match the directory at '+width+'px', async ({page},info) => {
      await page.setViewportSize({width,height:900});
      await page.emulateMedia({reducedMotion:'reduce'});
      await seed(page, {'radio-station-id':'538','radio-show-theme-stations':'true'}, BRAND);
      await expect(page.locator('html')).toHaveAttribute('data-radio-brand','radiodirect');
      const family = page.locator('.station[data-radio-family="'+familyId+'"]');
      await family.locator('.station-family-toggle').click();
      const panel = page.locator('#radioThemePanel-'+familyId);
      await expect(panel).toBeVisible();
      for (const theme of ['light','dark']) {
        await page.evaluate(theme => applyTheme(theme,false),theme);
        const metrics = await panel.evaluate(panel => {
          const directory = panel.closest('.country-stations');
          const normal = directory.querySelector(':scope > .station:not(.station-family):not([hidden])');
          const grid = panel.querySelector('.station-theme-grid');
          const rect = el => el.getBoundingClientRect();
          const style = el => getComputedStyle(el);
          const cardStyle = el => {
            const select = style(el.querySelector('.station-select'));
            const name = style(el.querySelector('.station-name'));
            const logo = style(el.querySelector('.station-logo-wrap'));
            const favorite = style(el.querySelector('.favorite-button'));
            return [select.minHeight,select.padding,select.flexDirection,select.gap,
              name.fontSize,name.fontWeight,logo.display,logo.width,logo.height,
              favorite.width,favorite.height,favorite.top,favorite.right,style(el).borderRadius];
          };
          const tiles = [...grid.querySelectorAll(':scope > .station:not([hidden])')];
          const sameStyle = tiles.every(tile=>JSON.stringify(cardStyle(tile))===JSON.stringify(cardStyle(normal)));
          const logosGrid = [normal,...tiles].every(tile=>style(tile.querySelector('.station-logo-wrap')).display==='grid');
          const inset = rect(directory).width-rect(grid).width;
          const trackCount = style(grid).gridTemplateColumns.split(/\s+/).length;
          const widthAligned = tiles.every(tile=>Math.abs(rect(normal).width-rect(tile).width-inset/trackCount)<2);
          const colliding = tiles.some(tile=>{
            const name = rect(tile.querySelector('.station-name-line'));
            const favorite = rect(tile.querySelector('.favorite-button'));
            return Math.min(name.right,favorite.right)-Math.max(name.left,favorite.left)>1 &&
              Math.min(name.bottom,favorite.bottom)-Math.max(name.top,favorite.top)>1;
          });
          const heading = style(panel.querySelector('.station-theme-heading'));
          return {count:tiles.length,trackCount,sameStyle,logosGrid,widthAligned,colliding,
            gapMatches:style(grid).gap===style(directory).gap,
            headingSize:heading.fontSize,headingWeight:heading.fontWeight,
            heightAligned:tiles.every(tile=>Math.abs(rect(tile).height-rect(normal).height)<2),
            overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};
        });
        expect(metrics.count).toBeGreaterThan(1);
        expect(metrics.trackCount).toBe(columns);
        expect(metrics.sameStyle).toBe(true);
        expect(metrics.logosGrid).toBe(true);
        expect(metrics.widthAligned).toBe(true);
        expect(metrics.gapMatches).toBe(true);
        expect(metrics.colliding).toBe(false);
        expect(metrics.overflow).toBe(false);
        expect(metrics.headingSize).toBe('16px');
        expect(metrics.headingWeight).toBe('600');
        if(width>=360) expect(metrics.heightAligned).toBe(true);
        await info.attach('theme-'+familyId+'-'+width+'-'+theme,{
          body:await panel.screenshot({animations:'disabled'}),contentType:'image/png'
        });
      }
      await panel.locator('.station-theme-close').click();
      await expect(panel).toBeHidden();
    });
  }
}


test('NPO track and program share one request and station change aborts it', async ({page}) => {
  await page.addInitScript(() => {
    const original = window.fetch.bind(window);
    window.__npoFixture = [];
    window.fetch = (input, options) => {
      const url = new URL(String(input),location.href);
      if (url.hostname !== 'www.nporadio2.nl' || url.pathname !== '/api/miniplayer/info') {
        return original(input,options);
      }
      const record = {channel:url.searchParams.get('channel'),aborted:false};
      window.__npoFixture.push(record);
      return new Promise((resolve,reject) => {
        const cancel = () => {
          record.aborted = true;
          reject(new DOMException('Superseded','AbortError'));
        };
        record.finish = data => resolve(new Response(JSON.stringify(data),{
          status:200,headers:{'Content-Type':'application/json'}
        }));
        if (options.signal.aborted) cancel();
        else options.signal.addEventListener('abort',cancel,{once:true});
      });
    };
  });
  await seed(page, {'radio-station-id':'npo1'});
  const records = () => page.evaluate(() => window.__npoFixture.map(({channel,aborted}) => ({channel,aborted})));
  await expect.poll(records).toEqual([{channel:'npo-radio-1',aborted:false}]);
  await card(page,'npo2').locator('.station-select').click();
  await expect(title(page)).toHaveText('NPO Radio 2');
  await expect.poll(records).toEqual([
    {channel:'npo-radio-1',aborted:true},
    {channel:'npo-radio-2',aborted:false}
  ]);
  await page.evaluate(() => {
    window.__npoFixture.find(item=>item.channel==='npo-radio-2').finish({
      data:{
        radioTrackPlays:{data:[{artist:'Testartiest',song:'Nieuw nummer'}]},
        radioBroadcasts:{data:[{name:'Testprogramma Radio 2'}]}
      }
    });
  });
  await expect(page.locator('#trackTitle')).toHaveText('Nieuw nummer');
  await expect(page.locator('#programTitle')).toHaveText('Testprogramma Radio 2');
  await page.evaluate(() => Promise.all([refreshMetadata(),refreshProgram()]));
  expect(await records()).toHaveLength(2); // existing ten-second NPO cache
  await playing(page);
});

test('RadioDirect track links keep their geometry and long program names stay compact', async ({page}) => {
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page, {'radio-station-id':'stubru','radio-albumart-visible':'false'},BRAND);
  await expect(page.locator('#trackTitle')).toHaveText('Testnummer');
  const artist=page.locator('#trackArtist');
  const song=page.locator('#trackTitle');
  const program=page.locator('#programTitle');
  const geometry=()=>page.evaluate(()=>['#trackArtist','#trackTitle','#playButton','.playback-band'].map(selector=>{
    const r=document.querySelector(selector).getBoundingClientRect();
    return [r.x,r.y,r.width,r.height];
  }));
  for (const width of [320,390,760,1024]) {
    await page.setViewportSize({width,height:844});
    for (const theme of ['light','dark']) {
      await page.evaluate(theme=>{
        applyTheme(theme,false);
        resetWikipediaLinks();
      },theme);
      for(const link of [artist,song]) {
        await expect(link).not.toHaveAttribute('href',/./);
        expect(await link.evaluate(el=>getComputedStyle(el,'::after').visibility)).toBe('hidden');
      }
      const before=await geometry();
      await page.evaluate(()=>{
        applyWikipediaLink(trackArtist,{url:'https://nl.wikipedia.org/wiki/Testartiest',title:'Testartiest'},'Testartiest');
        applyWikipediaLink(trackTitle,{url:'https://nl.wikipedia.org/wiki/Testnummer',title:'Testnummer'},'Testnummer');
      });
      const after=await geometry();
      for(let i=0;i<before.length;i++) for(let j=0;j<4;j++) expect(Math.abs(after[i][j]-before[i][j])).toBeLessThan(1);
      for(const link of [artist,song]) {
        await expect(link).toHaveAttribute('href',/^https:\/\/nl\.wikipedia\.org\//);
        await expect(link).toHaveCSS('text-decoration-line','none');
        expect(await link.evaluate(el=>getComputedStyle(el,'::after').visibility)).toBe('visible');
      }
      await artist.hover();
      await expect(artist).toHaveCSS('color',theme==='light'?'rgb(0, 105, 181)':'rgb(0, 180, 255)');
      await page.keyboard.press('Tab');
      await artist.focus();
      await expect(artist).toHaveCSS('outline-style','solid');
      await page.mouse.move(0,0);
      if(width<=760) {
        const long='Een bijzonder lange programmanaam met interviews, muziek, achtergrondverhalen en gasten gedurende de hele avond op Studio Brussel';
        await page.evaluate(long=>setProgram(long),long);
        await expect(program).toHaveText(long);
        const metrics=await program.evaluate(el=>{
          const s=getComputedStyle(el),r=el.getBoundingClientRect(),band=document.querySelector('.playback-band').getBoundingClientRect();
          return {height:r.height,lineHeight:parseFloat(s.lineHeight),clamp:s.webkitLineClamp,bottom:r.bottom,bandTop:band.top};
        });
        expect(metrics.clamp).toBe('2');
        expect(metrics.height).toBeGreaterThan(metrics.lineHeight);
        expect(metrics.height).toBeLessThanOrEqual(metrics.lineHeight*2+1);
        expect(metrics.bottom).toBeLessThanOrEqual(metrics.bandTop+1);
        await page.evaluate(()=>setProgram('Testprogramma'));
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
    }
  }
  await page.evaluate(()=>resetWikipediaLinks());
  await expect(artist).not.toHaveAttribute('href',/./);
  expect(await artist.evaluate(el=>getComputedStyle(el,'::after').visibility)).toBe('hidden');
});

test('superseded Wikipedia lookups are cancelled without caching a false miss', async ({page}) => {
  await page.addInitScript(() => {
    const original = window.fetch.bind(window);
    window.__wikiFixture = [];
    window.fetch = (input,options) => {
      const url = new URL(String(input),location.href);
      if (!url.hostname.endsWith('.wikipedia.org')) return original(input,options);
      const record = {query:url.searchParams.get('srsearch'),aborted:false};
      window.__wikiFixture.push(record);
      return new Promise((resolve,reject) => {
        const cancel = () => {
          record.aborted = true;
          reject(new DOMException('Superseded','AbortError'));
        };
        if (options.signal.aborted) cancel();
        else options.signal.addEventListener('abort',cancel,{once:true});
      });
    };
  });
  await seed(page, {'radio-station-id':'stubru','radio-albumart-visible':'false'});
  await expect(page.locator('#trackTitle')).toHaveText('Testnummer');
  const records = () => page.evaluate(() => window.__wikiFixture.map(({query,aborted}) => ({query,aborted})));
  await expect.poll(async () => (await records()).length).toBe(2);
  await page.evaluate(() => setTrack('Nieuwe artiest','Nieuw nummer'));
  await expect(page.locator('#trackTitle')).toHaveText('Nieuw nummer');
  await expect.poll(async () => (await records()).filter(x=>x.aborted).length).toBe(2);
  await expect.poll(async () => (await records()).length).toBe(4);
  await page.evaluate(() => clearTrack());
  await expect.poll(async () => (await records()).every(x=>x.aborted)).toBe(true);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('radio-wikipedia-cache-v1') || '{}'))).toEqual({});
});

test('typing reuses station cards even when theme channels are disabled', async ({page}) => {
  await seed(page, {'radio-station-id':'npo1','radio-show-theme-stations':'false'});
  const input = await openSearch(page);
  await expect(card(page,'538dance')).toHaveCount(0);
  await input.fill('538');
  await expect(card(page,'538dance')).toBeVisible();
  await page.evaluate(() => {
    window.__existingRadioCard = document.querySelector('.station[data-station-id="538dance"]');
  });
  await input.fill('538 dance');
  await expect(card(page,'538dance')).toBeVisible();
  expect(await page.evaluate(() => window.__existingRadioCard ===
    document.querySelector('.station[data-station-id="538dance"]'))).toBe(true);
  await input.fill('538');
  expect(await page.evaluate(() => window.__existingRadioCard ===
    document.querySelector('.station[data-station-id="538dance"]'))).toBe(true);
  await input.fill('');
  await expect(card(page,'538dance')).toHaveCount(0);
  await expect(title(page)).toHaveText('NPO Radio 1');
  await expect(tab(page,'NL')).toHaveAttribute('aria-selected','true');
});

async function compareReviewedSnapshot(page, info, filename, options) {
  const baseline = path.join(__dirname, 'snapshots', info.project.name, filename);
  if (fs.existsSync(baseline) || process.env.RADIO_RECORD_BASELINES === '1') {
    await expect(page).toHaveScreenshot(filename, {
      animations: 'disabled', maxDiffPixelRatio: 0.005, ...options
    });
  } else {
    info.annotations.push({type:'visual baseline pending', description:filename});
  }
}

// Brand-specific states use the same reviewed-baseline policy as the legacy matrix.
async function captureRadioDirectSnapshot(page, info, name) {
  await info.attach(name, {
    body: await page.screenshot({ animations: 'disabled' }),
    contentType: 'image/png'
  });
  await compareReviewedSnapshot(page, info, name + '.png', {});
}

for (const width of [1920, 1440, 1024, 820, 768, 430, 390, 375, 320]) {
  for (const theme of ['light', 'dark']) {
    test('layout and screenshot ' + width + ' ' + theme, async ({ page }, info) => {
      await page.setViewportSize({ width, height: width <= 390 ? 844 : width === 820 ? 1180 : width === 768 ? 1024 : width === 1024 ? 768 : 900 });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await seed(page, {'radio-station-id': 'stubru', 'radio-theme': theme});
      await page.locator('#playButton').click();
      await playing(page);
      await expect(eq(page, 'stubru')).toBeVisible();
      await expect(page.locator('#trackTitle')).toHaveText('Testnummer');
      await page.evaluate(() => document.fonts.ready);
      // Hard layout gate: no horizontal overflow, no overlap of equalizer with
      // logo/title or favorite. Record wider layout metrics for manual review.
      const layout = await page.evaluate(() => {
        const rect = el => {
          const r = el.getBoundingClientRect();
          return {left:r.left, top:r.top, right:r.right, bottom:r.bottom, width:r.width, height:r.height};
        };
        const active = document.querySelector('.station.active:not([hidden])');
        const parts = ['.station-logo-wrap','.station-name-text','.station-equalizer','.favorite-button'];
        const boxes = Object.fromEntries(parts.map(selector => [selector, rect(active.querySelector(selector))]));
        const overlap = (a,b) => Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 &&
          Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
        const collisions = parts.filter(selector => selector !== '.station-equalizer' &&
          overlap(boxes[selector],boxes['.station-equalizer']));
        return {viewport:document.documentElement.clientWidth, scrollWidth:document.documentElement.scrollWidth,
          boxes, collisions};
      });
      await info.attach('layout', {body:JSON.stringify(layout,null,2), contentType:'application/json'});
      await info.attach('radio-' + width + '-' + theme, {
        body: await page.screenshot({ animations:'disabled', fullPage:true }),
        contentType:'image/png'
      });
      await compareReviewedSnapshot(page, info, 'radio-' + width + '-' + theme + '.png', {fullPage:true});
      expect(layout.scrollWidth, 'horizontal overflow').toBeLessThanOrEqual(layout.viewport + 1);
      expect(layout.collisions, 'equalizer collision').toEqual([]);
      // The ambient layer is decorative and must not intercept any interaction.
      await expect(page.locator('.player-ambient')).toHaveCSS('pointer-events','none');
      await expect(card(page,'stubru').locator('.station-select')).toHaveAttribute('aria-current','true');
      const stripe = await card(page,'stubru').evaluate(el=>getComputedStyle(el,'::before').content);
      expect(['none','normal']).toContain(stripe);
      // Record the settings panel as a separate review image.
      await page.evaluate(() => window.scrollTo(0,0));
      await menu(page);
      await info.attach('settings-' + width + '-' + theme, {
        body: await page.screenshot({ animations:'disabled' }), contentType:'image/png'
      });
      await compareReviewedSnapshot(page, info, 'settings-' + width + '-' + theme + '.png',
        {mask:[page.locator('#radioBuildVersion')]});
    });
  }
}


test('RadioDirect wordmark and fixed favicon remain readable across themes and station selection',async({page},info)=>{
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page,{'radio-station-id':'538','radio-theme':'light'},BRAND);
  const mark=page.locator('.brand .rd-wordmark:visible');
  await expect(mark).toHaveCount(1);
  await expect(mark).toHaveAttribute('alt','RadioDirect');
  await expect(page.locator('.brand').getByRole('img',{name:'RadioDirect',exact:true})).toHaveCount(1);
  await expect(page.locator('#dynamicFavicon')).toHaveAttribute('href','/assets/radio/radiodirect-v1/favicon.svg');
  for(const width of [1920,1440,1024,820,768,430,390,375,320]){
    await page.setViewportSize({width,height:900});
    for(const theme of ['light','dark']){
      await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
      const accent=theme==='light'?'rgb(0, 105, 181)':'rgb(0, 180, 255)';
      await expect(mark).toHaveCount(1);
      await expect(mark).toHaveAttribute('src','/assets/radio/radiodirect-v1/wordmark-'+theme+'.svg');
      // WebKit can report rendered SVG dimensions rather than the authored viewport.
    // Check decoded artwork and its actual layout; the HTTP suite checks exact SVG dimensions.
    await expect.poll(()=>mark.evaluate(async img=>{
      if(!img.complete||!img.naturalWidth||!img.naturalHeight) return false;
      try { await img.decode(); } catch { return false; }
      const {width,height}=img.getBoundingClientRect();
      return width>0&&height>0&&Math.abs(height-width*40/190)<=1;
    })).toBe(true);
      await expect(page.locator('.brand').getByRole('img',{name:'RadioDirect',exact:true})).toHaveCount(1);
      await expect(page.locator('body')).toHaveCSS('background-color',theme==='light'?'rgb(245, 247, 250)':'rgb(8, 21, 37)');
      await expect(card(page,'538')).toHaveCSS('background-color',theme==='light'?'rgb(232, 245, 255)':'rgb(16, 47, 73)');
      await expect(card(page,'538')).toHaveCSS('border-top-color',accent);
      await expect(page.locator('#playButton')).toHaveCSS('background-color',accent);
      const boxes=await page.evaluate(()=>{
        const brand=document.querySelector('.brand').getBoundingClientRect();
        const tools=document.querySelector('.header-tools').getBoundingClientRect();
        return {brand:brand.right,tools:tools.left,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};
      });
      expect(boxes.overflow).toBe(false);
      expect(boxes.brand).toBeLessThanOrEqual(boxes.tools+1);
      await captureRadioDirectSnapshot(page, info, 'radiodirect-'+width+'-'+theme);
    }
  }
  await card(page,'npo2').locator('.station-select').click();
  await expect(title(page)).toHaveText('NPO Radio 2');
  await expect(page.locator('#dynamicFavicon')).toHaveAttribute('href','/assets/radio/radiodirect-v1/favicon.svg');
  await expect(mark).toHaveAttribute('alt','RadioDirect');
});


test('seasonal tab uses ordinary selected and unselected surfaces in both themes',async({page},info)=>{
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page,{'radio-station-id':'538','radio-theme':'light'},BRAND);
  const surface=code=>tab(page,code).evaluate(el=>{
    const css=getComputedStyle(el);
    return [css.backgroundColor,css.backgroundImage,css.borderTopColor,css.color,css.boxShadow];
  });
  for (const theme of ['light','dark']) {
    await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
    await tab(page,'NL').click();
    await page.mouse.move(0,0);
    await expect(tab(page,'CHRISTMAS')).toHaveAttribute('aria-selected','false');
    await expect.poll(async()=>JSON.stringify(await surface('CHRISTMAS'))===JSON.stringify(await surface('BE'))).toBe(true);
    const selected=await surface('NL');
    await info.attach('seasonal-idle-'+theme,{body:await page.screenshot({animations:'disabled'}),contentType:'image/png'});
    await tab(page,'CHRISTMAS').click();
    await page.mouse.move(0,0);
    await expect(tab(page,'CHRISTMAS')).toHaveAttribute('aria-selected','true');
    await expect.poll(async()=>JSON.stringify(await surface('CHRISTMAS'))).toBe(JSON.stringify(selected));
    await expect(page.locator('body')).not.toHaveCSS('background-image','none');
    await info.attach('seasonal-active-'+theme,{body:await page.screenshot({animations:'disabled'}),contentType:'image/png'});
  }
});
test('favorite stars remain fully opaque and visually secondary in explicit and system themes',async({page})=>{
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await seed(page,{'radio-station-id':'538','radio-theme':'light','radio-favorites':'[]','radio-country-favorites':'[]'},BRAND);
  const favorite=card(page,'538').locator('.favorite-button');
  const country=page.locator('[data-country-favorite]');
  const regional=page.locator('#radioRegionalFavorite');
  for (const [theme,scheme] of [['light','dark'],['dark','light'],['system','light'],['system','dark']]) {
    await page.emulateMedia({colorScheme:scheme,reducedMotion:'reduce'});
    await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
    await page.mouse.move(0,0);
    const light=theme==='light'||(theme==='system'&&scheme==='light');
    for (const button of [favorite,country,regional]) {
      await expect(button).toHaveCSS('opacity','1');
      await expect(button).toHaveAttribute('aria-pressed','false');
      await expect(button).toHaveCSS('color',light?'rgb(82, 100, 123)':'rgb(185, 200, 217)');
      const icon=button.locator('svg.radio-favorite-icon');
      await expect(icon).toHaveCount(1);
      await expect(icon).toHaveAttribute('aria-hidden','true');
      await expect(icon).toHaveAttribute('viewBox','0 0 24 24');
      await expect(icon).toHaveAttribute('stroke-width','1.8');
      await expect(icon).toHaveAttribute('stroke-linejoin','round');
      await expect(icon).toHaveCSS('width','18px');
      await expect(icon).toHaveCSS('height','18px');
      await expect(icon).toHaveCSS('fill','none');
      await expect(button).toHaveCSS('width','44px');
      await expect(button).toHaveCSS('height','44px');
    }
    for (const button of [favorite,country,regional]) {
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed','true');
      await expect(button).toHaveCSS('color',light?'rgb(0, 105, 181)':'rgb(0, 180, 255)');
      await expect(button.locator('svg.radio-favorite-icon')).toHaveCSS('fill',light?'rgb(0, 105, 181)':'rgb(0, 180, 255)');
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed','false');
      await expect(button.locator('svg.radio-favorite-icon')).toHaveCSS('fill','none');
    }
  }
});
test('header installation help and share action remain accessible during playback',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await seed(page,{'radio-station-id':'538'});
  await expect(page.locator('.brand-subtitle')).toBeVisible();
  await expect(page.locator('.brand-subtitle')).toHaveText('Gewoon radio.');
  await expect(page.locator('.player #radioShareButton')).toHaveCount(0);
  await expect(page.locator('#radioShareButton')).toBeHidden();
  await menu(page);
  const share=page.locator('#displaySettingsPanel #radioShareButton');
  await expect(share).toBeVisible();
  expect((await share.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await closeSettingsMenu(page);
  await page.locator('#playButton').click();
  await playing(page);
  await page.locator('#radioInstallShortcut').click();
  await expect(page.locator('#radioInstallDialog')).toBeVisible();
  await expect(page.locator('#radioInstallInstructions')).not.toBeEmpty();
  await page.locator('#radioInstallClose').click();
  await expect(page.locator('#radioInstallShortcut')).toBeFocused();
  await playing(page);
  await page.evaluate(()=>window.dispatchEvent(new Event('appinstalled')));
  await expect(page.locator('#radioInstallShortcut')).toBeHidden();
  await expect(page.locator('#pwaInstallArea')).toBeHidden();
});
test('installed app does not show redundant installation shortcut',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{configurable:true,value:true}));
  await seed(page,{'radio-station-id':'538'});
  await expect(page.locator('#radioInstallShortcut')).toBeHidden();
  await expect(page.locator('#pwaInstallArea')).toBeHidden();
});

test('RadioDirect system palette follows OS and retains audio state, favorites and the seasonal view',async({page})=>{
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
  await seed(page,{'radio-station-id':'538','radio-theme':'system'},BRAND);
  await expect(page.locator('html')).toHaveAttribute('data-radio-brand','radiodirect');
  await expect(page.locator('html')).toHaveAttribute('data-theme','system');
  await expect(page.locator('#themeColor')).toHaveAttribute('content','#F5F7FA');
  await expect(page.locator('.brand .rd-wordmark:visible')).toHaveAttribute('src','/assets/radio/radiodirect-v1/wordmark-light.svg');
  await page.locator('#playButton').click();
  await playing(page);
  await expect(eq(page,'538')).toBeVisible();
  await expect(eq(page,'538').locator('span').first()).toHaveCSS('animation-name','none');
  const favorite=card(page,'538').locator('.favorite-button');
  const before=await favorite.getAttribute('aria-pressed');
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed',before==='true'?'false':'true');
  await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
  await expect(page.locator('body')).toHaveCSS('background-color','rgb(8, 21, 37)');
  await expect(page.locator('#themeColor')).toHaveAttribute('content','#081525');
  await expect(page.locator('.brand .rd-wordmark:visible')).toHaveAttribute('src','/assets/radio/radiodirect-v1/wordmark-dark.svg');
  await expect(page.locator('html')).toHaveAttribute('data-theme','system');
  await playing(page);
  await expect(title(page)).toHaveText('Radio 538');
  await tab(page,'CHRISTMAS').click();
  await expect(tab(page,'CHRISTMAS')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('body')).not.toHaveCSS('background-image','none');
  await expect(title(page)).toHaveText('Radio 538');
  await playing(page);
  await tab(page,'NL').click();
  await expect(page.locator('body')).toHaveCSS('background-image','none');
  await expect(eq(page,'538')).toBeVisible();
});


for(const width of [320,390,1440]){
  test('Volume fills control row with optional sleep timer and cast at '+width+'px',async({page},info)=>{
    await page.setViewportSize({width,height:900});
    await seed(page,{'radio-station-id':'538','radio-volume':'0.75'});
    const volume=page.locator('#volume');
    const timer=page.locator('#sleepButton');
    const utility=page.locator('.utility-group');
    const toggle=page.locator('#sleepTimerToggle');
    // Simulate only route availability; the real cast transport is not invoked.
    const route=page.locator('#routeWrap');
    await route.evaluate(el=>el.hidden=true);
    await expect(timer).toBeHidden();
    await expect(utility).toBeHidden();
    const fit=async()=>{
      const result=await page.evaluate(()=>{
        const row=document.querySelector('.control-row');
        const group=row.querySelector('.volume-group');
        const slider=document.querySelector('#volumeSlider');
        const percent=document.querySelector('#volumePercent');
        const input=document.querySelector('#volume');
        const css=getComputedStyle(row);
        const box=el=>el.getBoundingClientRect();
        const edge=box(row).right-parseFloat(css.paddingRight)-parseFloat(css.borderRightWidth);
        const utility=row.querySelector('.utility-group');
        const utilVisible=getComputedStyle(utility).display!=='none';
        return {width:box(input).width, gap:box(group).right-box(percent).right,
          end:edge-(utilVisible?box(utility).right:box(group).right),
          overlap:box(input).right>box(percent).left+1 ||
            (utilVisible && box(percent).right>box(utility).left+1),
          overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,
          sliderRight:Math.abs(box(slider).right-box(percent).right)};
      });
      expect(result.width).toBeGreaterThan(20);
      expect(Math.abs(result.gap)).toBeLessThanOrEqual(1);
      expect(Math.abs(result.end)).toBeLessThanOrEqual(1);
      expect(result.sliderRight).toBeLessThanOrEqual(1);
      expect(result.overlap).toBe(false);
      expect(result.overflow).toBe(false);
      return result.width;
    };
    const full=await fit();
    const row=page.locator('.control-row');
    const defaultWidth=(await row.boundingBox()).width;
    expect(defaultWidth).toBeLessThanOrEqual(225.5);
    expect(defaultWidth).toBeGreaterThanOrEqual(220);
    await menu(page);
    await page.locator('#settingsDisplayOptions summary').click();
    await expect(toggle).not.toBeChecked();
    await toggle.check();
    await closeSettingsMenu(page);
    await expect(timer).toBeVisible();
    await expect(utility).toBeVisible();
    expect(await fit()).toBeLessThan(full);
    expect((await row.boundingBox()).width).toBeLessThanOrEqual(260.5);
    await timer.click();
    await page.locator('.sleep-option[data-minutes="15"]').click();
    await expect(timer).toHaveClass(/\bactive\b/);
    await route.evaluate(el=>el.hidden=false);
    await fit();
    expect((await row.boundingBox()).width).toBeLessThanOrEqual(340.5);
    await info.attach('volume-timer-cast-'+width,{body:await page.locator('.control-row').screenshot({animations:'disabled'}),contentType:'image/png'});
    await route.evaluate(el=>el.hidden=true);
    await page.reload();
    await expect(timer).toBeVisible();
    await expect(timer).toHaveClass(/\bactive\b/);
    await page.locator('#playButton').click();
    await playing(page);
    await menu(page);
    const details=page.locator('#settingsDisplayOptions');
    if(!(await details.evaluate(el=>el.open))) await details.locator('summary').click();
    await expect(toggle).toBeChecked();
    await toggle.uncheck();
    await closeSettingsMenu(page);
    await expect(timer).toBeHidden();
    await expect(timer).not.toHaveClass(/\bactive\b/);
    await expect(page.locator('#sleepMenu')).toBeHidden();
    await playing(page);
    await route.evaluate(el=>el.hidden=true);
    expect(await fit()).toBeGreaterThanOrEqual(full-1);
    expect(Math.abs((await row.boundingBox()).width-defaultWidth)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(()=>localStorage.getItem('radio-sleep-until'))).toBeNull();
    await page.reload();
    await expect(timer).toBeHidden();
  });
}

test('existing running sleep timer remains visible after upgrade',async({page})=>{
  await seed(page,{'radio-sleep-until':String(Date.now()+15*60000)});
  await expect(page.locator('#sleepButton')).toBeVisible();
  await expect(page.locator('#sleepButton')).toHaveClass(/\bactive\b/);
});

test('RadioDirect integrated mobile player preserves playback and fits both themes', async ({page},info) => {
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page, {'radio-station-id':'stubru','radio-theme':'dark','radio-albumart-visible':'false'},BRAND);
  await page.locator('#playButton').click();
  await playing(page);
  await expect(page.locator('#trackTitle')).toHaveText('Testnummer');
  for(const width of [320,390,760]){
    await page.setViewportSize({width,height:844});
    await page.mouse.move(0,0);
    await expect(page.locator('#playButton')).toHaveCSS('transform','none');
    for(const theme of ['light','dark']){
      await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
      const geometry=await page.evaluate(()=>{
        const rect=selector=>document.querySelector(selector).getBoundingClientRect();
        const player=rect('.player'), art=rect('#stationArtwork'), heading=rect('.radio-station-heading');
        const band=rect('.playback-band'), play=rect('#playButton');
        const toolbar=rect('.station-toolbar');
        const tiles=[...document.querySelectorAll('.country-stations > .station > .station-select')].filter(el=>el.getClientRects().length);
        const track=rect('#trackInfo'), artist=rect('#trackArtist'), song=rect('#trackTitle');
        const secondary=rect('.secondary-controls');
        const links=[...document.querySelectorAll('.music-services-button')].filter(el=>el.getClientRects().length).map(el=>el.getBoundingClientRect());
        const fits=r=>r.left>=player.left-1&&r.right<=player.right+1&&r.top>=player.top-1&&r.bottom<=player.bottom+1;
        return {sideBySide:art.right<=heading.left+1, artWidth:art.width,
          tileCount:tiles.length, minTileHeight:Math.min(...tiles.map(el=>el.getBoundingClientRect().height)),
          tileMinHeightCSS:getComputedStyle(tiles[0]).minHeight, playSize:document.querySelector('#playButton').offsetWidth,
          fullBand:Math.abs(band.left-art.left)<1&&Math.abs(band.right-heading.right)<1&&band.top>=art.bottom-1,
          artistAligned:Math.abs(artist.left-track.left)<1,
          trackBeforeUtilities:track.bottom<=secondary.top+1||track.right<=secondary.left+1,
          playAligned:Math.abs(play.left-art.left)<1&&play.right<=track.left+1&&Math.abs((play.top+play.bottom-track.top-track.bottom)/2)<=1,
          textGrouped:song.top>=artist.bottom-1&&song.top-artist.bottom<=4&&Math.abs(song.left-artist.left)<1,
          serviceAlignment:links.length===1&&document.querySelector('.control-row .utility-group').contains(document.querySelector('#musicServicesButton'))&&links.every(r=>r.top>=track.bottom-1||r.left>=track.right-1),
          below:band.top>=art.bottom-1&&band.top>=heading.bottom-1,
          aligned:Math.abs(toolbar.left-player.left)<1&&Math.abs(toolbar.right-player.right)<1,
          controlsFit:[play,...links].every(fits),
          headingUnobstructed:!document.querySelector('.player #radioShareButton')&&Math.abs(heading.height-rect('#stationTitle').height)<1,
          touch:links.every(r=>r.width>=44&&r.height>=44),
          overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};
      });
      expect(geometry.sideBySide).toBe(true);
      expect(geometry.fullBand).toBe(true);
      expect(geometry.artistAligned).toBe(true);
      expect(geometry.textGrouped).toBe(true);
      expect(geometry.serviceAlignment).toBe(true);
      expect(geometry.trackBeforeUtilities).toBe(true);
      expect(geometry.artWidth).toBeCloseTo(Math.min(168,Math.max(112,width*.37)),0);
      expect(geometry.tileCount).toBeGreaterThan(0);
      expect(geometry.minTileHeight).toBeGreaterThanOrEqual(78);
      expect(geometry.tileMinHeightCSS).toBe(width>=360?'98px':'78px');
      expect(geometry.playSize).toBe(56);
      expect(geometry.playAligned).toBe(true);
      expect(geometry.below).toBe(true);
      expect(geometry.aligned).toBe(true);
      expect(geometry.controlsFit).toBe(true);
      expect(geometry.headingUnobstructed).toBe(true);
      expect(geometry.touch).toBe(true);
      expect(geometry.overflow).toBe(false);
      await captureRadioDirectSnapshot(page, info, 'integrated-player-'+width+'-'+theme);
    }
  }
  await page.setViewportSize({width:320,height:844});
  await menu(page);
  await page.locator('#settingsDisplayOptions summary').click();
  await page.locator('#sleepTimerToggle').check();
  await closeSettingsMenu(page);
  await page.locator('#routeWrap').evaluate(el=>el.hidden=false);
  await page.locator('#sleepButton').click();
  await page.locator('.sleep-option[data-minutes="15"]').click();
  await expect(page.locator('#sleepButton')).toHaveClass(/\bactive\b/);
  const fit=await page.evaluate(()=>{
    const volume=document.querySelector('#volume').getBoundingClientRect();
    const row=document.querySelector('.control-row').getBoundingClientRect();
    const timer=document.querySelector('#sleepButton').getBoundingClientRect();
    return {slider:volume.width, fits:timer.right<=row.right&&timer.bottom<=row.bottom,
      overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};
  });
  expect(fit.slider).toBeGreaterThan(20);
  expect(fit.fits).toBe(true);
  expect(fit.overflow).toBe(false);
  await page.locator('#playButton').click();
  await expect(page.locator('#playButton')).toHaveAttribute('aria-label','Afspelen');
  await page.setViewportSize({width:761,height:844});
  await expect(page.locator('.player-info')).not.toHaveCSS('display','contents');
});

test('RadioDirect native mobile controls preserve full track width and grouped utilities', async ({page},info) => {
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page, {'radio-station-id':'stubru','radio-theme':'light','radio-albumart-visible':'false'},BRAND);
  await page.locator('#playButton').click();
  await playing(page);
  await expect(page.locator('#trackTitle')).toHaveText('Testnummer');
  // Simulate only the native-volume presentation and available route.
  // Hardware/transport behavior remains covered by separate manual checks.
  await page.evaluate(()=>{
    document.querySelector('.control-row').classList.add('native-volume-mode');
    document.querySelector('#volumeSlider').hidden=true;
    document.querySelector('#routeWrap').hidden=false;
  });
  for(const width of [320,360,390,430,520,521,760]){
    await page.setViewportSize({width,height:844});
    await page.mouse.move(0,0);
    await expect(page.locator('#playButton')).toHaveCSS('transform','none');
    for(const theme of ['light','dark']){
      await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
      const geometry=await page.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect();
        const p=rect('.player'), b=rect('#playButton'), v=rect('.control-row'), m=rect('#muteButton'), c=rect('#routeButton'), s=rect('#musicServicesButton');
        const track=rect('#trackInfo'), art=rect('#stationArtwork'), band=rect('.playback-band');
        const artist=rect('#trackArtist'), title=rect('#trackTitle');
        return {height:p.height, trackWidth:track.width, availableTrackWidth:band.width,
          trackLeftAligned:[track,artist,title].every(r=>Math.abs(r.left-art.left)<=1),
          trackFullWidth:Math.abs(track.left-band.left)<=1&&Math.abs(track.right-band.right)<=1, sameRow:Math.abs((b.top+b.bottom-v.top-v.bottom)/2)<=1,
          playLeftAligned:Math.abs(b.left-art.left)<=1,
          trackBesidePlay:b.right<=track.left+1&&Math.abs((b.top+b.bottom-track.top-track.bottom)/2)<=1,
          trackAboveControls:track.bottom<=Math.min(b.top,v.top)+1,
          controlsSeparated:b.right<=v.left+1,
          buttonsCentered:[m,c,s].every(r=>Math.abs((r.top+r.bottom-b.top-b.bottom)/2)<=1),
          utilitiesBeside:track.right<=v.left+1,
          ordered:m.right<=c.left+1&&c.right<=s.left+1&&Math.abs(m.top-s.top)<=1&&Math.abs(c.top-s.top)<=1,
          touch:[b,m,c,s].every(r=>r.width>=44&&r.height>=44),
          overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};
      });
      expect(geometry.playLeftAligned).toBe(true);
      expect(geometry.sameRow).toBe(true);
      expect(geometry.buttonsCentered).toBe(true);
      expect(geometry.controlsSeparated).toBe(true);
      if(width<=520) {
        expect(geometry.trackAboveControls).toBe(true);
        expect(geometry.trackLeftAligned).toBe(true);
        expect(geometry.trackFullWidth).toBe(true);
        expect(geometry.trackWidth).toBeCloseTo(geometry.availableTrackWidth,0);
      } else {
        expect(geometry.trackBesidePlay).toBe(true);
        expect(geometry.utilitiesBeside).toBe(true);
      }
      expect(geometry.ordered).toBe(true);
      expect(geometry.touch).toBe(true);
      expect(geometry.overflow).toBe(false);
      // The enlarged cover and intentional utility lane add height. Keep a
      // bounded player with short metadata instead of accepting empty space.
      expect(geometry.height,'prominent player with short metadata').toBeLessThanOrEqual(390);
      await captureRadioDirectSnapshot(page, info, 'native-compact-player-'+width+'-'+theme);
      // Buffering must not move any existing player or directory controls.
      // Resizing can put the pointer from the original Play click over the
      // button again in WebKit. Measure the settled, non-hover layout, not
      // the independent 1.025 hover transform; keep exact bounds assertions.
      await page.mouse.move(0,0);
      await expect(page.locator('#playButton')).toHaveCSS('transform','none');
      const bounds=()=>page.evaluate(()=>Object.fromEntries(
        ['.player','#stationArtwork','#playButton','#trackInfo','.control-row','.station-toolbar']
          .map(selector=>{
            const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect();
            return [selector,[x,y,width,height]];
          })));
      const before=await bounds();
      await page.locator('#audio').evaluate(audio=>audio.dispatchEvent(new Event('waiting')));
      await expect(page.locator('body')).toHaveAttribute('data-radio-tone','progress');
      await expect(page.locator('#status')).toContainText(/buffer/i);
      await expect(page.locator('#status')).toHaveCSS('position','absolute');
      await expect(page.locator('#status')).toHaveCSS('clip-path','inset(50%)');
      const ring=()=>page.locator('#stationArtwork').evaluate(el=>{
        const style=getComputedStyle(el,'::after');
        return {content:style.content,opacity:style.opacity,animation:style.animationName,pointerEvents:style.pointerEvents};
      });
      expect(await ring()).toMatchObject({content:'""',opacity:'1',animation:'none',pointerEvents:'none'});
      expect(await bounds()).toEqual(before);
      if (width === 320 || width === 390) {
        await captureRadioDirectSnapshot(page, info, 'native-buffering-'+width+'-'+theme);
      }
      await page.locator('#audio').evaluate(audio=>audio.dispatchEvent(new Event('playing')));
      await expect(page.locator('body')).toHaveAttribute('data-radio-live','true');
      expect(await bounds()).toEqual(before);
      expect((await ring()).content).toBe('none');
    }
  }
  await page.setViewportSize({width:430,height:844});
  // The same artwork element also receives album covers; keep the indicator
  // on its perimeter and respect both motion settings.
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{
    document.documentElement.dataset.animationsVisible='true';
    document.querySelector('#stationArtwork').classList.add('has-track-artwork');
  });
  await page.locator('#audio').evaluate(audio=>audio.dispatchEvent(new Event('stalled')));
  await expect(page.locator('body')).toHaveAttribute('data-radio-tone','progress');
  const animation=()=>page.locator('#stationArtwork').evaluate(el=>getComputedStyle(el,'::after').animationName);
  if(await page.evaluate(()=>CSS.supports('mask-composite','exclude'))) {
    expect(await animation()).toBe('rd-buffer-ring');
  }
  await page.evaluate(()=>document.documentElement.dataset.animationsVisible='false');
  expect(await animation()).toBe('none');
  await page.locator('#audio').evaluate(audio=>audio.dispatchEvent(new Event('playing')));
  await expect(page.locator('body')).toHaveAttribute('data-radio-live','true');
  await page.evaluate(()=>{
    document.documentElement.dataset.animationsVisible='true';
    document.querySelector('#stationArtwork').classList.remove('has-track-artwork');
  });
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{
    setTrack('A very long artist name with multiple collaborators','A very long song title with a subtitle and additional information');
  });
  const fits=await page.evaluate(()=>{
    const p=document.querySelector('.player').getBoundingClientRect();
    return [...document.querySelectorAll('#trackArtist,#trackTitle,.music-service-link:not([hidden])')]
      .filter(el=>el.getClientRects().length).every(el=>{const r=el.getBoundingClientRect();return r.left>=p.left&&r.right<=p.right;});
  });
  expect(fits).toBe(true);
  await page.evaluate(()=>document.documentElement.dataset.musicServicesVisible='false');
  await expect(page.locator('#musicServiceLinks')).toBeHidden();
  expect(await page.locator('#trackInfo').evaluate(el=>getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length)).toBe(1);
});

test('RadioDirect reduced-motion theme switches keep primary text readable in captured views',async({page},info)=>{
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page,{'radio-station-id':'538','radio-theme':'light'},BRAND);
  for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:900});
    for(const theme of ['light','dark']){
      await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
      const ink=theme==='dark'?'rgb(243, 246, 251)':'rgb(11, 31, 59)';
      const bg=theme==='dark'?'rgb(8, 21, 37)':'rgb(245, 247, 250)';
      const colors=()=>page.evaluate(()=>{
        const selectors=['body','#stationTitle','.station-name-text','.station-select'];
        return [...selectors.map(s=>getComputedStyle(document.querySelector(s)).color),getComputedStyle(document.body).backgroundColor];
      });
      expect(await colors()).toEqual([ink,ink,ink,ink,bg]);
      expect(await page.locator('body').evaluate(el=>getComputedStyle(el).transitionProperty)).toBe('none');
      await captureRadioDirectSnapshot(page,info,'reduced-motion-theme-'+width+'-'+theme);
      expect(await colors()).toEqual([ink,ink,ink,ink,bg]);
    }
  }
});

test('RadioDirect program and service preferences preserve the play button position and size',async({page},info)=>{
  test.setTimeout(90000);
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  const metadata={artist:'Testartiest met meerdere samenwerkende artiesten',title:'Een langere titel met aanvullende informatie',program:'Een langer radioprogramma met gasten en muziek'};
  await page.route('**/be-nowplaying.php?*',route=>route.fulfill({json:metadata}));
  await seed(page,{'radio-station-id':'stubru','radio-theme':'light','radio-albumart-visible':'false'},BRAND);
  const play=page.locator('#playButton');
  const program=page.locator('#programTitle');
  const services=page.locator('#musicServiceLinks');
  await play.click();
  await playing(page);
  await expect(page.locator('#trackTitle')).toHaveText(metadata.title);
  await expect(program).toBeVisible();
  await expect(services).toBeVisible();
  await page.evaluate(()=>{
    const audio=document.getElementById('audio');
    window.__preferenceAudio={node:audio,src:audio.src,interruptions:0};
    for(const event of ['pause','emptied','loadstart']) audio.addEventListener(event,()=>window.__preferenceAudio.interruptions++);
  });
  const position=()=>page.evaluate(()=>{
    const p=document.getElementById('playButton').getBoundingClientRect();
    const art=document.getElementById('stationArtwork').getBoundingClientRect();
    return {x:p.left+window.scrollX,y:p.top+window.scrollY,w:p.width,h:p.height,
      relativeX:p.left-art.left,relativeY:p.top-art.top};
  });
  const unchanged=async(before,label)=>{
    const after=await position();
    for(const key of Object.keys(before)) expect(Math.abs(after[key]-before[key]),label+' '+key).toBeLessThanOrEqual(1);
  };
  // Exercise the real checkboxes through the visible settings panel first.
  await page.mouse.move(0,0);
  await expect(play).toHaveCSS('transform','none');
  await menu(page);
  const details=page.locator('#settingsDisplayOptions');
  if(await details.getAttribute('open')===null) await details.locator('summary').click();
  const original=await position();
  for(const [id,content] of [['programInfoToggle',program],['musicServicesToggle',services]]){
    const toggle=page.locator('#'+id);
    await toggle.uncheck();
    await expect(content).toBeHidden();
    await unchanged(original,id+' real menu off');
    await toggle.check();
    await expect(content).toBeVisible();
    await unchanged(original,id+' real menu on');
  }
  await closeSettingsMenu(page);
  // Cover both mobile volume presentations and the desktop inline icons,
  // with and without route controls. Toggle one setting at a time, then both.
  for(const width of [320,390,520,521,760,761,820,1024,1440]){
    await page.setViewportSize({width,height:900});
    await page.mouse.move(0,0);
    await expect(play).toHaveCSS('transform','none');
    for(const native of (width<=760?[false,true]:[false])){
      for(const route of [false,true]){
        await page.evaluate(({native,route})=>{
          document.querySelector('.control-row').classList.toggle('native-volume-mode',native);
          document.querySelector('#volumeSlider').hidden=native;
          document.querySelector('#routeWrap').hidden=!route;
        },{native,route});
        for(const theme of ['light','dark']){
          await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
          const base=await position();
          const label=width+' '+theme+' native='+native+' route='+route;
          for(const [p,s] of [[false,true],[true,false],[false,false],[true,true]]){
            await page.evaluate(({p,s})=>{
              for(const [id,on] of [['programInfoToggle',p],['musicServicesToggle',s]]){
                const toggle=document.getElementById(id);
                if(toggle.checked!==on) toggle.click();
              }
            },{p,s});
            if(p) await expect(program).toBeVisible(); else await expect(program).toBeHidden();
            if(s) await expect(services).toBeVisible(); else await expect(services).toBeHidden();
            await unchanged(base,label+' program='+p+' services='+s);
            if(width<=760&&!s&&!route) {
              const emptyDivider=await page.locator('.utility-group').evaluate(el=>{
                const visible=[...el.children].filter(child=>!child.hidden&&child.id!=='musicServiceLinks');
                const style=getComputedStyle(el);
                return {empty:visible.length===0,
                  transparent:style.borderLeftColor==='rgba(0, 0, 0, 0)'&&style.borderTopColor==='rgba(0, 0, 0, 0)'};
              });
              if(emptyDivider.empty) expect(emptyDivider.transparent,label+' empty utility divider').toBe(true);
            }
            if(!p&&!s&&!route&&((native&&width===390)||(!native&&width===1440))){
              await captureRadioDirectSnapshot(page,info,'stable-play-hidden-'+width+'-'+theme);
            }
          }
        }
      }
    }
  }
  expect(await page.evaluate(()=>window.__preferenceAudio.node===document.getElementById('audio') &&
    window.__preferenceAudio.src===document.getElementById('audio').src &&
    window.__preferenceAudio.interruptions===0)).toBe(true);
  await playing(page);
});

test('RadioDirect station heading stays anchored when music information preferences change',async({page},info)=>{
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page,{'radio-station-id':'stubru','radio-theme':'light','radio-albumart-visible':'false'},BRAND);
  await page.locator('#playButton').click();
  await playing(page);
  await expect(page.locator('#trackTitle')).toHaveText('Testnummer');
  await expect(page.locator('#programTitle')).toBeVisible();
  const position=()=>page.evaluate(()=>{
    const title=document.querySelector('#stationTitle').getBoundingClientRect();
    const art=document.querySelector('#stationArtwork').getBoundingClientRect();
    return {x:title.left-art.left,y:title.top-art.top,w:title.width,h:title.height};
  });
  const assertStable=async(before)=>{
    const after=await position();
    for(const key of Object.keys(before)) expect(Math.abs(after[key]-before[key]),key).toBeLessThanOrEqual(1);
  };
  // Exercise the real settings menu once, then the same checkbox change
  // handlers across the responsive/theme matrix without scrolling noise.
  const before=await position();
  await menu(page);
  const details=page.locator('#settingsDisplayOptions');
  if(await details.getAttribute('open')===null) await details.locator('summary').click();
  await page.locator('#programInfoToggle').uncheck();
  await expect(page.locator('#programTitle')).toBeHidden();
  await assertStable(before);
  await page.locator('#programInfoToggle').check();
  await closeSettingsMenu(page);
  await assertStable(before);
  for(const width of [320,390,760,1024,1440]){
    await page.setViewportSize({width,height:900});
    for(const theme of ['light','dark']){
      await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
      const anchor=await position();
      if(width<=760){
        const geometry=await page.evaluate(()=>{
          const title=document.getElementById('stationTitle').getBoundingClientRect();
          const program=document.getElementById('programTitle').getBoundingClientRect();
          const art=document.getElementById('stationArtwork').getBoundingClientRect();
          const band=document.querySelector('.playback-band').getBoundingClientRect();
          return {gap:program.top-title.bottom,left:program.left-title.left,
            titleTop:title.top-art.top,programBottom:program.bottom,bandTop:band.top};
        });
        expect(geometry.gap,'program directly below station heading').toBeGreaterThanOrEqual(0);
        expect(geometry.gap,'no artwork-sized gap').toBeLessThanOrEqual(8);
        expect(Math.abs(geometry.left),'shared left edge').toBeLessThanOrEqual(1);
        expect(Math.abs(geometry.titleTop),'identity aligned to artwork').toBeLessThanOrEqual(1);
        expect(geometry.programBottom,'program stays above playback').toBeLessThanOrEqual(geometry.bandTop);
      }
      for(const id of ['trackInfoToggle','programInfoToggle','musicServicesToggle']){
        await page.evaluate(id=>document.getElementById(id).click(),id);
        await expect(page.locator('#'+id)).not.toBeChecked();
        await assertStable(anchor);
      }
      await playing(page);
      await captureRadioDirectSnapshot(page,info,'station-anchor-hidden-'+width+'-'+theme);
      for(const id of ['musicServicesToggle','programInfoToggle','trackInfoToggle']){
        await page.evaluate(id=>document.getElementById(id).click(),id);
        await expect(page.locator('#'+id)).toBeChecked();
        await assertStable(anchor);
      }
      await playing(page);
    }
  }
});

test('RadioDirect theme switches update inherited body text and background together',async({page},info)=>{
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await seed(page,{'radio-station-id':'538','radio-theme':'light','radio-animations-visible':'true'},BRAND);
  for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:900});
    for(const theme of ['dark','light']){
      const colors=await page.evaluate(theme=>{
        document.documentElement.dataset.theme=theme;
        return [getComputedStyle(document.body).color,getComputedStyle(document.body).backgroundColor,
          getComputedStyle(document.querySelector('#stationTitle')).color,
          getComputedStyle(document.querySelector('.station-name-text')).color];
      },theme);
      const ink=theme==='dark'?'rgb(243, 246, 251)':'rgb(11, 31, 59)';
      const bg=theme==='dark'?'rgb(8, 21, 37)':'rgb(245, 247, 250)';
      expect(colors).toEqual([ink,bg,ink,ink]);
      await captureRadioDirectSnapshot(page,info,'theme-switch-'+width+'-'+theme);
    }
  }
});

test('RadioDirect stations without a track provider use compact native playback controls',async({page},info)=>{
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page,{'radio-station-id':'l1radio','radio-theme':'light'},BRAND);
  await expect(page.locator('html')).toHaveAttribute('data-radio-track-capable','false');
  await page.locator('#playButton').click();
  await playing(page);
  await page.mouse.move(0,0);
  await page.evaluate(()=>{
    document.querySelector('.control-row').classList.add('native-volume-mode');
    document.querySelector('#volumeSlider').hidden=true;
    document.querySelector('#routeWrap').hidden=true;
  });
  const geometry=()=>page.evaluate(()=>{
    const band=document.querySelector('.playback-band').getBoundingClientRect();
    const play=document.querySelector('#playButton').getBoundingClientRect();
    const secondary=document.querySelector('.secondary-controls').getBoundingClientRect();
    return {height:band.height,y:play.top-band.top,width:play.width,center:Math.abs((play.top+play.bottom-secondary.top-secondary.bottom)/2)};
  });
  for(const width of [320,390,520]){
    await page.setViewportSize({width,height:844});
    await page.mouse.move(0,0);
    await expect(page.locator('#playButton')).toHaveCSS('transform','none');
    for(const theme of ['light','dark']){
      await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
      await expect(page.locator('#trackInfo')).toBeHidden();
      const before=await geometry();
      expect(before.width).toBeCloseTo(56,1);
      expect(before.center).toBeLessThanOrEqual(1);
      expect(before.height).toBeLessThan(90);
      await page.evaluate(()=>refreshMetadata());
      const after=await geometry();
      for(const key of Object.keys(before)) expect(Math.abs(after[key]-before[key]),key).toBeLessThanOrEqual(0.01);
      await captureRadioDirectSnapshot(page,info,'compact-no-provider-'+width+'-'+theme);
    }
  }
  // The compact slider arrangement is also available on wider phones.
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{
    document.querySelector('.control-row').classList.remove('native-volume-mode');
    document.querySelector('#volumeSlider').hidden=false;
  });
  const slider=await geometry();
  expect(slider.center).toBeLessThanOrEqual(1);
  expect(slider.height).toBeLessThan(90);
  expect(await page.locator('#volume').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(20);
  await page.evaluate(()=>selectStation(stations.findIndex(s=>s.id==='stubru')));
  await expect(page.locator('html')).toHaveAttribute('data-radio-track-capable','true');
  await expect(page.locator('#trackTitle')).toHaveText('Testnummer');
});

test('RadioDirect mobile playback controls remain aligned with missing or hidden track information', async ({page},info) => {
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  let metadataAvailable=false;
  await page.route('**/be-nowplaying.php?*',route=>route.fulfill({json:metadataAvailable
    ? {artist:'Testartiest',title:'Testnummer',program:'Testprogramma'}
    : {noTrack:true,program:'Testprogramma'}}));
  await seed(page, {'radio-station-id':'mnmhits','radio-theme':'dark','radio-albumart-visible':'false'},BRAND);
  await page.locator('#playButton').click();
  await playing(page);
  // Move off the button before measuring layout: its existing hover
  // transform scales 56px to 57.4px without changing the layout box.
  await page.mouse.move(0,0);
  await expect(page.locator('#playButton')).toHaveCSS('transform','none');
  await page.evaluate(()=>refreshMetadata());
  const track=page.locator('#trackInfo'), music=page.locator('#musicServicesButton');
  await expect(track).toBeHidden();
  await expect(music).toBeHidden();
  const geometry=()=>page.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect();
    const p=box('.player'), b=box('.playback-band'), a=box('#stationArtwork'), play=box('#playButton');
    const mute=box('#muteButton'), route=box('#routeButton'), row=box('.control-row');
    const border=getComputedStyle(document.querySelector('.playback-band'));
    const button=document.querySelector('#playButton');
    return {playWidth:button.offsetWidth,playHeight:button.offsetHeight,
      left:Math.abs(play.left-a.left)<=1,
      divider:border.borderTopStyle==='solid'&&parseFloat(border.borderTopWidth)>0,
      bandAligned:Math.abs(b.left-a.left)<=1&&b.top>=a.bottom-1,
      muteFits:mute.left>=p.left&&mute.right<=p.right&&mute.width>=43.99&&mute.height>=43.99,
      routeFits:route.left>=p.left&&route.right<=p.right&&route.width>=43.99&&route.height>=43.99,
      noOverlap:row.left>=play.right-1||row.top>=play.bottom-1,
      sameRow:Math.abs((row.top+row.bottom-play.top-play.bottom)/2)<=1,
      right:Math.abs(row.right-b.right)<=1,
      overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};
  });
  const stable=async(native)=>{
    expect(await geometry()).toMatchObject({playWidth:56,playHeight:56,left:true,divider:true,bandAligned:true,muteFits:true,routeFits:true,noOverlap:true,right:true,overflow:false});
    if(native) expect((await geometry()).sameRow).toBe(true);
    else expect(await page.locator('#volume').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(20);
  };
  for(const native of [true,false]){
    await page.evaluate(native=>{
      document.querySelector('.control-row').classList.toggle('native-volume-mode',native);
      document.querySelector('#volumeSlider').hidden=native;
      document.querySelector('#routeWrap').hidden=false;
    },native);
    for(const width of [320,360,390,430,760]){
      await page.setViewportSize({width,height:844});
      for(const theme of ['light','dark']){
        await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
        await stable(native);
        if (native && (width === 320 || width === 390)) {
          await captureRadioDirectSnapshot(page, info, 'native-missing-track-'+width+'-'+theme);
        }
      }
    }
  }
  // Without Cast/AirPlay or music links, the mute button still has its
  // own usable control and the empty utility group has no separator.
  await page.setViewportSize({width:320,height:844});
  await page.evaluate(()=>{
    document.querySelector('.control-row').classList.add('native-volume-mode');
    document.querySelector('#volumeSlider').hidden=true;
    document.querySelector('#routeWrap').hidden=true;
  });
  await expect(page.locator('.utility-group')).toBeHidden();
  expect(await geometry()).toMatchObject({playWidth:56,playHeight:56,left:true,divider:true,muteFits:true,sameRow:true,right:true,noOverlap:true,overflow:false});
  await page.evaluate(()=>{
    document.querySelector('.control-row').classList.remove('native-volume-mode');
    document.querySelector('#volumeSlider').hidden=false;
    document.querySelector('#routeWrap').hidden=false;
  });
  await page.setViewportSize({width:390,height:844});
  metadataAvailable=true;
  await page.evaluate(()=>refreshMetadata());
  await expect(track).toBeVisible();
  await expect(music).toBeVisible();
  await page.evaluate(()=>document.documentElement.dataset.musicServicesVisible='false');
  await expect(music).toBeHidden();
  await expect(track).toBeVisible();
  expect(await geometry()).toMatchObject({playWidth:56,playHeight:56,left:true,divider:true,noOverlap:true,overflow:false});
  await page.evaluate(()=>document.documentElement.dataset.trackInfoVisible='false');
  await expect(track).toBeHidden();
  await stable(false);
  await page.evaluate(()=>{
    document.documentElement.dataset.trackInfoVisible='true';
    document.documentElement.dataset.musicServicesVisible='true';
  });
  await expect(track).toBeVisible();
  await expect(music).toBeVisible();
  await playing(page);
  await captureRadioDirectSnapshot(page, info, 'missing-track-player-restored');
});

test('RadioDirect mobile play position survives transient short track metadata', async ({page},info) => {
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  let metadataAvailable=true;
  await page.route('**/be-nowplaying.php?*',route=>route.fulfill({json:metadataAvailable
    ? {artist:'Testartiest',title:'Testnummer',program:'Testprogramma'}
    : {noTrack:true,program:'Testprogramma'}}));
  await seed(page, {'radio-station-id':'mnmhits','radio-theme':'light','radio-albumart-visible':'false'},BRAND);
  await page.locator('#playButton').click();
  await playing(page);
  await page.mouse.move(0,0);
  const track=page.locator('#trackInfo'), music=page.locator('#musicServicesButton');
  const bounds=()=>page.evaluate(()=>{
    const band=document.querySelector('.playback-band').getBoundingClientRect();
    const play=document.querySelector('#playButton').getBoundingClientRect();
    const row=document.querySelector('.control-row').getBoundingClientRect();
    return {x:play.left-band.left,y:play.top-band.top,w:play.width,h:play.height,
      rowY:row.top-band.top, rowCenter:(row.top+row.bottom-play.top-play.bottom)/2,
      overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};
  });
  const same=(a,b,keys)=>{for(const key of keys) expect(Math.abs(a[key]-b[key]),key).toBeLessThanOrEqual(1);};
  for(const native of [true,false]){
    await page.evaluate(native=>{
      document.querySelector('.control-row').classList.toggle('native-volume-mode',native);
      document.querySelector('#volumeSlider').hidden=native;
      document.querySelector('#routeWrap').hidden=true;
    },native);
    for(const width of (native?[320,390,520]:[390,520,760])){
      await page.setViewportSize({width,height:844});
      await page.mouse.move(0,0);
      await expect(page.locator('#playButton')).toHaveCSS('transform','none');
      for(const theme of ['light','dark']){
        await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
        metadataAvailable=true;
        await page.evaluate(()=>refreshMetadata());
        await expect(track).toBeVisible();
        await expect(music).toBeVisible();
        const before=await bounds();
        expect(before.overflow).toBe(false);
        metadataAvailable=false;
        await page.evaluate(()=>refreshMetadata());
        await expect(track).toBeHidden();
        await expect(music).toBeHidden();
        const missing=await bounds();
        same(before,missing,['x','y','w','h','rowY']);
        expect(missing.overflow).toBe(false);
        if(native) {
          expect(Math.abs(before.rowCenter)).toBeLessThanOrEqual(1);
          expect(Math.abs(missing.rowCenter)).toBeLessThanOrEqual(1);
        }
        metadataAvailable=true;
        await page.evaluate(()=>refreshMetadata());
        await expect(track).toBeVisible();
        await expect(music).toBeVisible();
        same(before,await bounds(),['x','y','w','h','rowY']);
        await playing(page);
      }
    }
  }
  // An intentional preference change still collapses the native track lane.
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{
    document.querySelector('.control-row').classList.add('native-volume-mode');
    document.querySelector('#volumeSlider').hidden=true;
  });
  const expanded=await bounds();
  await page.evaluate(()=>document.documentElement.dataset.trackInfoVisible='false');
  await expect(track).toBeHidden();
  expect((await bounds()).y).toBeLessThan(expanded.y);
  await page.evaluate(()=>document.documentElement.dataset.trackInfoVisible='true');
  await expect(track).toBeVisible();
  same(expanded,await bounds(),['x','y','w','h','rowY']);
  await info.attach('stable-native-track-lane',{body:await page.screenshot({animations:'disabled'}),contentType:'image/png'});
});

test('RadioDirect mobile music disclosure keeps original track search links and closes safely', async ({page},info) => {
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  await page.setViewportSize({width:320,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  // Own the simulated provider's track throughout this test. The normal
  // polling loop can run during the screenshot matrix or slower WebKit runs.
  let nowPlaying={artist:'Testartiest',title:'Testnummer',program:'Testprogramma'};
  await page.route('**/be-nowplaying.php?*',route=>route.fulfill({json:nowPlaying}));
  await seed(page, {'radio-station-id':'stubru','radio-theme':'light'},BRAND);
  await page.locator('#playButton').click();
  await playing(page);
  await expect(page.locator('#trackTitle')).toHaveText('Testnummer');
  const button=page.locator('#musicServicesButton');
  const panel=page.locator('#musicServicesPanel');
  const links=panel.locator('a');
  for(const width of [320,390,430,760]){
    await page.setViewportSize({width,height:844});
    for(const theme of ['light','dark']){
      await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
      await expect(button).toBeVisible();
      await expect(button).toHaveAccessibleName('Luister op');
      await expect(button).toHaveText('');
      await expect(page.locator('.utility-group #musicServicesButton')).toHaveCount(1);
      await expect(button).toHaveAttribute('aria-expanded','false');
      await expect(panel).toBeHidden();
      await button.click();
      await expect(button).toHaveAttribute('aria-expanded','true');
      await expect(panel).toBeVisible();
      await expect(links).toHaveCount(4);
      for(const [index,name,host] of [[0,'Spotify','open.spotify.com'],[1,'Apple Music','music.apple.com'],[2,'Deezer','www.deezer.com'],[3,'TIDAL','tidal.com']]){
        const link=links.nth(index);
        await expect(link).toBeVisible();
        await expect(link).toContainText(name);
        expect(new URL(await link.getAttribute('href')).hostname).toBe(host);
        // Firefox geometry can be a fraction of a thousandth of a CSS pixel below 44.
        // Verify the actual CSS minimum as well as the rendered hit area.
        expect(await link.evaluate(el=>parseFloat(getComputedStyle(el).minHeight))).toBeGreaterThanOrEqual(44);
        expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44-0.001);
      }
      const box=await panel.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x+box.width).toBeLessThanOrEqual(width+1);
      await info.attach('music-disclosure-'+width+'-'+theme,{body:await page.screenshot({animations:'disabled'}),contentType:'image/png'});
      await button.focus();
      await page.keyboard.press('Tab');
      await expect(links.first()).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
      await expect(button).toBeFocused();
      await playing(page);
    }
  }
  await button.click();
  await page.locator('#stationTitle').click();
  await expect(panel).toBeHidden();
  await button.click();
  // Change the fixture at its source instead of injecting a competing
  // track directly into application state. Drain an existing refresh,
  // then request the new provider result through the real metadata path.
  nowPlaying={artist:'New artist',title:'New title',program:'Testprogramma'};
  await page.evaluate(async()=>{
    await refreshMetadata();
    await refreshMetadata();
  });
  await expect(page.locator('#trackTitle')).toHaveText('New title');
  await expect(panel).toBeHidden();
  await button.click();
  await expect(links.first()).toHaveAttribute('href',/New%20artist%20New%20title/);
  await page.setViewportSize({width:1024,height:844});
  await expect(button).toBeHidden();
  await expect(links.first()).toBeVisible();
  await expect(page.locator('#trackInfo #musicServiceLinks')).toHaveCount(1);
  await page.setViewportSize({width:390,height:844});
  await expect(panel).toBeHidden();
  await page.evaluate(()=>document.documentElement.dataset.trackInfoVisible='false');
  await expect(button).toBeHidden();
  await page.evaluate(()=>document.documentElement.dataset.trackInfoVisible='true');
  await expect(button).toBeVisible();
  await page.evaluate(()=>document.documentElement.dataset.musicServicesVisible='false');
  await expect(button).toBeHidden();
  await expect(page.locator('#musicServiceLinks')).toBeHidden();
  await page.evaluate(()=>document.documentElement.dataset.musicServicesVisible='true');
  await expect(button).toBeVisible();
  nowPlaying={noTrack:true,program:'Testprogramma'};
  await page.evaluate(async()=>{
    await refreshMetadata();
    await refreshMetadata();
  });
  await expect(button).toBeHidden();
  await playing(page);
});


test('opt-in public CSP initializes the player and prevents unapproved inline scripts', async ({page}) => {
  test.skip(!CSP,'Requires isolated enforcement-mode container');
  const response=await page.goto(new URL('/radio/538',CSP).href);
  const headers=response.headers();
  expect(headers['content-security-policy']).toContain("script-src-attr 'none'");
  expect(headers['content-security-policy-report-only']).toBeUndefined();
  await expect(title(page)).toHaveText('Radio 538');
  const nonce=await page.locator('script[nonce]').first().evaluate(node=>node.nonce);
  expect(nonce).toMatch(/^[A-Za-z0-9+/]{32}$/);
  expect(headers['content-security-policy']).toContain("'nonce-"+nonce+"'");
  await page.evaluate(()=>{
    const unapproved=document.createElement('script');
    unapproved.textContent='window.radioFixtureUnapprovedScript = true;';
    document.body.append(unapproved);
    unapproved.remove();
  });
  expect(await page.evaluate(()=>window.radioFixtureUnapprovedScript)).toBeUndefined();
  await page.locator('#playButton').click();
  await playing(page);
  await page.reload();
  const next=await page.locator('script[nonce]').first().evaluate(node=>node.nonce);
  expect(next).not.toBe(nonce);
  await expect(title(page)).toHaveText('Radio 538');
});

test('Triton track metadata uses the real Decibel artist and rejects invalid ad and unknown payloads', async ({page}) => {
  let payload = [];
  let previous = [];
  await page.route('https://np.tritondigital.com/public/nowplaying?*', route => {
    const row = fields => '<nowplaying-info>' + fields.map(v => '<property><![CDATA[' + v + ']]></property>').join('') + '</nowplaying-info>';
    return route.fulfill({contentType:'application/xml',headers:{'access-control-allow-origin':'*'},
      body:'<nowplaying-info-list>'+row(payload)+row(previous)+'</nowplaying-info-list>'});
  });
  await seed(page, {'radio-station-id':'l1radio'});
  const resolve = async (mount, fields) => {
    payload = fields;
    previous = ['240000', String(Date.now()), 'Previous song', 'Previous artist'];
    return page.evaluate(mount => getTritonTrackMetadata({mount},new AbortController().signal),mount);
  };
  const now = String(Date.now());
  expect(await resolve('RADIODECIBEL',['225',now,'BABY BABY','RY04775','CORONA']))
    .toEqual({title:'BABY BABY',artist:'CORONA'});
  expect(await resolve('RADIODECIBEL',['282',now,'OUTSIDE','02585','GEORGE MICHAEL']))
    .toEqual({title:'OUTSIDE',artist:'GEORGE MICHAEL'});
  expect(await resolve('RADIODECIBEL',['225',now,'BABY BABY','RY04775']))
    .toEqual({noTrack:true});
  expect(await resolve('KINK',['6064',now,'[Unknown]','643080']))
    .toEqual({noTrack:true});
  expect(await resolve('GRAND_PRIX_RADIO',['{ad_id}','break','{ad_url}','19795',now,'The Sound of Sport']))
    .toEqual({noTrack:true});
  expect(await resolve('RADIO538',['0',now,'Song','Artist']))
    .toEqual({noTrack:true});
  expect(await resolve('RADIO538',['240000','invalid','Song','Artist']))
    .toEqual({noTrack:true});
  expect(await resolve('RADIO538',['240000',String(Date.now()-600000),'Old song','Artist']))
    .toEqual({noTrack:true});
  expect(await resolve('SLAM_MP3',['168581',now,'10:35','Tiesto & Tate McRae']))
    .toEqual({title:'10:35',artist:'Tiesto & Tate McRae'});
  expect(await resolve('WEB13_MP3',['3676844',now,'Claptone','MixMarathon']))
    .toEqual({title:'Claptone',artist:'MixMarathon'});
});


test('sleep countdown creates and releases exactly one active interval',async({page})=>{
  await page.addInitScript(()=>{
    const schedule=window.setInterval.bind(window),clear=window.clearInterval.bind(window);
    const clocks=new Set();
    window.setInterval=(callback,delay,...args)=>{
      const id=schedule(callback,delay,...args);
      if(callback?.name==='updateSleepTimer')clocks.add(id);
      return id;
    };
    window.clearInterval=id=>{clocks.delete(id);return clear(id);};
    window.radioTestSleepClocks=()=>clocks.size;
  });
  await seed(page,{'radio-station-id':'538','radio-show-sleep-timer':'true'});
  const count=()=>page.evaluate(()=>window.radioTestSleepClocks());
  expect(await count()).toBe(0);
  await page.evaluate(()=>setSleepTimer(15));
  expect(await count()).toBe(1);
  await expect(page.locator('#sleepButton')).toHaveClass(/\bactive\b/);
  await page.evaluate(()=>setSleepTimer(30));
  expect(await count()).toBe(1);
  await page.evaluate(()=>setSleepTimer(0));
  expect(await count()).toBe(0);
  await expect(page.locator('#sleepButton')).not.toHaveClass(/\bactive\b/);
  await page.evaluate(()=>{setSleepTimer(15);sleepTimerToggle.click();});
  expect(await count()).toBe(0);
  await expect(page.locator('#sleepButton')).toBeHidden();
});

// Exercise the real monitoring bootstrap against the isolated published player;
// this is not a production network or stream test.
test('quality monitor recognizes the published player and catalog',async({page})=>{
  const {auditPageReady,readPublicCatalog}=require('../../scripts/radio-quality.cjs');
  expect(BRAND,'isolated RadioDirect fixture').toBeTruthy();
  const response=await page.goto(new URL('/',BRAND).href);
  expect(response.ok()).toBe(true);
  await page.waitForFunction(auditPageReady);
  const catalog=await page.evaluate(readPublicCatalog);
  expect(catalog.rows.length).toBeGreaterThan(0);
  const ids=catalog.rows.map(row=>row.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).toContain('npo1');
  expect(ids).toContain('stubru');
  expect(catalog.rows.every(row=>Object.keys(row).sort().join(',')==='country,id,name')).toBe(true);
  expect(await page.locator('#audio').getAttribute('src')).toBeNull();
});

test('Carnaval and Christmas coexist; search, favourites and playback retain a single audio session',async({page})=>{
  expect(CARNIVAL,'isolated Carnaval fixture').toBeTruthy();
  await page.setViewportSize({width:320,height:844});
  await seed(page,{'radio-station-id':'npo1','radio-order-enabled':'true','radio-station-orders':JSON.stringify({NL:['npo2','npo1'],CARNIVAL:['ajoinmusic','cvzak']})},CARNIVAL);
  const tabs=()=>page.locator('[data-radio-tab]:not([hidden])').evaluateAll(nodes=>nodes.map(el=>el.dataset.radioTab));
  expect(await tabs()).toEqual(['CHRISTMAS','CARNIVAL','NL','BE']);
  await page.locator('#playButton').click();
  await playing(page);
  await page.evaluate(()=>{window.__carnivalAudio=document.getElementById('audio');window.__carnivalSrc=window.__carnivalAudio.src;});
  await tab(page,'CARNIVAL').click();
  await expect(tab(page,'CARNIVAL')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#radioPanel-CARNIVAL .station')).toHaveCount(10);
  expect(await page.locator('#radioPanel-CARNIVAL .station').evaluateAll(nodes=>nodes.map(el=>el.dataset.stationId))).toEqual(['ajoinmusic','cvzak','l11alaaf','vastelaovend','oilsjtmjoezik','enkaavee','radiokamiel','de3kes','venlostedje','schuimkoppen']);
  for(const id of ['cvzak','ajoinmusic','l11alaaf','vastelaovend','oilsjtmjoezik','enkaavee','radiokamiel','de3kes','venlostedje','schuimkoppen']) {
    await expect(card(page,id)).toHaveCount(1);
    await expect(card(page,id)).toBeVisible();
    const logo=card(page,id).locator('img.station-logo');
    await logo.scrollIntoViewIfNeeded();
    await expect(logo).toHaveAttribute('src','/assets/radio/logos/'+id+'.png');
    await expect.poll(()=>logo.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await expect(page.locator('body')).toHaveCSS('background-image',/data:image\/svg/);
  await card(page,'cvzak').locator('.favorite-button').click();
  await expect(card(page,'cvzak').locator('.favorite-button')).toHaveAttribute('aria-pressed','true');
  await menu(page);
  await page.locator('#showCarnivalStationsToggle').uncheck();
  await expect(tab(page,'CARNIVAL')).toBeHidden();
  await expect(tab(page,'CHRISTMAS')).toBeVisible();
  expect(await tabs()).toEqual(['CHRISTMAS','NL','BE']);
  await expect(card(page,'cvzak')).toHaveCount(0);
  expect(await page.evaluate(()=>window.__carnivalAudio===document.getElementById('audio')&&window.__carnivalSrc===document.getElementById('audio').src)).toBe(true);
  await playing(page);
  await page.locator('#showCarnivalStationsToggle').check();
  await closeSettingsMenu(page);
  await tab(page,'CARNIVAL').click();
  const search=await openSearch(page);
  await search.fill('vastelaovend');
  await expect(card(page,'cvzak')).toBeVisible();
  await expect(card(page,'ajoinmusic')).toBeVisible();
  await search.fill('AjoinMusic');
  await expect(card(page,'ajoinmusic')).toBeVisible();
  await expect(card(page,'cvzak')).toBeHidden();
  await search.fill('');
  await tab(page,'CARNIVAL').click();
  await card(page,'ajoinmusic').locator('.station-select').click();
  await playing(page);
  await expect(title(page)).toHaveText('AjoinMusic');
  await expect(page).toHaveURL(new URL('/radio/ajoinmusic',CARNIVAL).href);
  await page.reload();
  await expect(tab(page,'CARNIVAL')).toHaveAttribute('aria-selected','true');
  await expect(card(page,'cvzak').locator('.favorite-button')).toHaveAttribute('aria-pressed','true');
});
test('Direct Carnaval discovery keeps welcome state and enables keyboard tab navigation',async({page})=>{
  expect(CARNIVAL).toBeTruthy();
  await page.goto(new URL('/carnavalsradio',CARNIVAL).href);
  await expect(tab(page,'CARNIVAL')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#radioWelcomeHint')).toBeVisible();
  await expect(page.locator('#audio')).not.toHaveAttribute('src',/.+/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://radiodirect.nl/carnavalsradio');
  await tab(page,'CARNIVAL').press('ArrowRight');
  await expect(tab(page,'NL')).toHaveAttribute('aria-selected','true');
  await tab(page,'NL').press('ArrowLeft');
  await expect(tab(page,'CARNIVAL')).toHaveAttribute('aria-selected','true');
});

test('Carnaval regions have real URLs, distinct results and preserve audio',async({page})=>{
  expect(CARNIVAL).toBeTruthy();
  await page.setViewportSize({width:320,height:844});
  await page.goto(new URL('/carnavalsradio-limburg',CARNIVAL).href);
  const panel=page.locator('#radioPanel-CARNIVAL');
  const visible=()=>panel.locator('.station:not([hidden])').evaluateAll(nodes=>nodes.map(el=>el.dataset.stationId));
  const links=panel.getByRole('navigation',{name:'Carnavalsregio'});
  await expect(tab(page,'CARNIVAL')).toHaveAttribute('aria-selected','true');
  await expect.poll(visible).toEqual(['l11alaaf','vastelaovend','de3kes','venlostedje']);
  await expect(links.getByRole('link',{name:'Limburg'})).toHaveAttribute('aria-current','page');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://radiodirect.nl/carnavalsradio-limburg');
  await card(page,'l11alaaf').locator('.station-select').click();
  await playing(page);
  await page.evaluate(()=>{window.__regionAudio=document.getElementById('audio');window.__regionSrc=window.__regionAudio.src;});
  await links.getByRole('link',{name:'Brabant'}).click();
  await expect(page).toHaveURL(new URL('/carnavalsradio-brabant',CARNIVAL).href);
  await expect.poll(visible).toEqual(['cvzak','schuimkoppen']);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://radiodirect.nl/carnavalsradio-brabant');
  await links.getByRole('link',{name:'België'}).click();
  await expect.poll(visible).toEqual(['ajoinmusic','oilsjtmjoezik','enkaavee','radiokamiel']);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://radiodirect.nl/carnavalsradio-belgie');
  await page.goBack();
  await expect.poll(visible).toEqual(['cvzak','schuimkoppen']);
  await expect(await page.evaluate(()=>window.__regionAudio===document.getElementById('audio')&&window.__regionSrc===document.getElementById('audio').src)).toBe(true);
  await playing(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  await links.getByRole('link',{name:'Alle',exact:true}).click();
  await expect.poll(visible).toHaveLength(10);
});

// Preserve the frozen equal-height ordinary directory AND theme layout.
// Province labels remain searchable and appear in the dedicated Carnaval tab.
test('Year-round Carnaval province labels do not resize ordinary mobile cards',async({page})=>{
  expect(CARNIVAL).toBeTruthy();
  await page.setViewportSize({width:390,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  await seed(page,{'radio-station-id':'538','radio-show-theme-stations':'true','radio-show-carnival-stations':'false'},CARNIVAL);
  const normal=card(page,'npo1').locator('.station-select');
  const yearly=card(page,'venlostedje').locator('.station-select');
  await expect(normal).toBeVisible();
  await expect(yearly).toBeVisible();
  const province=card(page,'venlostedje').locator('.station-province');
  await expect(province).toHaveText('Limburg');
  await expect(province).toBeHidden();
  for(const width of [360,390,760]){
    await page.setViewportSize({width,height:900});
    await expect(yearly).toHaveCSS('min-height','98px');
    await expect(normal).toHaveCSS('min-height','98px');
    const heights=await page.locator('#radioPanel-NL .country-stations > .station:not([hidden])').evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().height));
    expect(heights.length).toBeGreaterThan(2);
    expect(Math.max(...heights)-Math.min(...heights),'ordinary grid heights at '+width+'px').toBeLessThan(2);
  }
  await page.setViewportSize({width:390,height:900});
  const search=await openSearch(page);
  await search.fill('Limburg');
  await expect(yearly).toBeVisible();
  await expect(normal).toBeHidden();
  await search.fill('');
  await tab(page,'NL').click();
  await page.locator('.station[data-radio-family="538"] .station-family-toggle').click();
  const panel=page.locator('#radioThemePanel-538');
  await expect(panel).toBeVisible();
  for(const tile of await panel.locator('.station-select').all()) await expect(tile).toHaveCSS('min-height','98px');
  await menu(page);
  await page.locator('#showCarnivalStationsToggle').check();
  await closeSettingsMenu(page);
  await tab(page,'CARNIVAL').click();
  await expect(yearly).toBeVisible();
  await expect(province).toBeVisible();
  await expect(yearly).toHaveCSS('min-height','116px');
  await tab(page,'NL').click();
  await expect(normal).toHaveCSS('min-height','98px');
});
