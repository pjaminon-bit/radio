const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

// Use a genuine service worker and Cache Storage in each browser engine.
// The isolated origin models a release and loss of connectivity. No production
// requests, media overrides, browser-global mocks or CMS writes.
test.use({serviceWorkers:'allow'});
test('native PWA worker retains the root shell, excludes live data and refreshes after connectivity returns',async({page},info)=>{
  const worker=fs.readFileSync(path.join(__dirname,'../../radio-sw.js'));
  let generation=1,disconnected=false;
  const startupRequests=[];
  const missingIcons=[
    '/apple-touch-icon.png','/android-chrome-192x192.png','/android-chrome-512x512.png',
    ...['favicon.svg','wordmark-light.svg','wordmark-dark.svg','icon-180.png','icon-192.png',
      'icon-512.png','maskable-192.png','maskable-512.png'].map(file=>'/assets/radio/radiodirect-v1/'+file)
  ];
  const livePaths=['/radio/kink?radio-view=1','/be-nowplaying.php','/radio-version.json','/beheer/api.php','/fixture-audio.mp3','/radio-artwork.php'];
  const shell=marker=>'<!doctype html><meta charset="utf-8"><main id="marker">'+marker+'</main>';
  const server=http.createServer((req,res)=>{
    if(disconnected){req.socket.destroy();return;}
    const url=new URL(req.url,'http://127.0.0.1');
    if(generation===1&&startupRequests.length<64)startupRequests.push(url.pathname);
    const json=data=>send(200,'application/json',JSON.stringify(data));
    function send(status,contentType,body){
      res.writeHead(status,{'Content-Type':contentType,'Cache-Control':'no-store','Content-Length':Buffer.byteLength(body),'Connection':'close'});
      res.end(body);
    }
    if(url.pathname==='/radio-sw.js')return send(200,'application/javascript',worker);
    if(url.pathname==='/radio-manifest.json')return json({name:'Fixture '+generation,id:'/radio.html',start_url:'/',scope:'/'});
    if(livePaths.includes(url.pathname+url.search))return json({fixture:generation});
    if(url.pathname==='/')return send(200,'text/html',shell('root-'+generation));
    if(url.pathname==='/radio/kink')return send(200,'text/html',shell('station-'+generation));
    if(url.pathname==='/radio.html'){
      res.writeHead(301,{'Location':'/','Cache-Control':'no-store','Content-Length':0,'Connection':'close'});res.end();return;
    }
    // Missing icon responses are intentionally empty. The Chromium trace
    // showed unfinished 404 bodies and subsequent queued icon requests.
    // Close fixture connections explicitly so discarded error bodies cannot
    // occupy its HTTP/1.1 connections. Keep the station 404 as real HTML.
    if(missingIcons.includes(url.pathname))return send(404,'text/plain','');
    send(404,'text/html',shell('not-found'));
  });
  await new Promise((resolve,reject)=>{
    server.once('error',reject);server.listen(0,'127.0.0.1',resolve);
  });
  const origin='http://127.0.0.1:'+server.address().port;
  async function navigate(route,marker,status=200){
    const response=await page.goto(origin+route,{waitUntil:'domcontentloaded'});
    expect(response.status(),route).toBe(status);
    await expect(page.locator('#marker')).toHaveText(marker);
  }
  const cachedRoot=()=>page.evaluate(async()=>{
    const response=await caches.match('/');
    return response?await response.text():null;
  });
  const get=route=>page.evaluate(async route=>{
    const response=await fetch(route,{cache:'no-store'});
    if(!response.ok)throw Error('Fixture HTTP '+response.status);
    return response.json();
  },route);
  try{
    await navigate('/','root-1');
    await page.evaluate(async()=>{
      await navigator.serviceWorker.register('/radio-sw.js',{scope:'/'});
    });
    // Registration resolves before install/activate finishes. Wait for the
    // actual lifecycle state (and report it if installation fails), then
    // perform an ordinary controlled navigation as a returning listener.
    // Do not infer activation from registration or skip offline assertions.
    await expect.poll(()=>page.evaluate(async()=>{
      const registration=await navigator.serviceWorker.getRegistration('/');
      return {
        scope:registration?.scope??null,
        installing:registration?.installing?.state??null,
        waiting:registration?.waiting?.state??null,
        active:registration?.active?.state??null
      };
    }),{timeout:20000,message:'Native worker must finish installation and activation'}).toMatchObject({
      scope:origin+'/',active:'activated'
    });
    expect(await cachedRoot()).toContain('root-1');
    for(const icon of missingIcons)expect(startupRequests,'Optional precache request: '+icon).toContain(icon);
    await navigate('/','root-1');
    await expect.poll(()=>page.evaluate(()=>{
      const controller=navigator.serviceWorker.controller;
      return {scriptURL:controller?.scriptURL??null,state:controller?.state??null};
    }),{message:'Returning page must be controlled by the active native worker'}).toEqual({
      scriptURL:origin+'/radio-sw.js',state:'activated'
    });
    generation=2;
    await navigate('/radio/kink','station-2');
    expect(await cachedRoot()).toContain('root-1');
    await navigate('/radio/missing','not-found',404);
    expect(await cachedRoot()).toContain('root-1');
    for(const route of livePaths)expect(await get(route),route).toEqual({fixture:2});
    expect(await get('/radio-manifest.json')).toMatchObject({name:'Fixture 2',id:'/radio.html',start_url:'/',scope:'/'});
    await navigate('/','root-2');
    expect(await cachedRoot()).toContain('root-2');
    const keys=await page.evaluate(async()=>{
      const keys=[];
      for(const name of await caches.keys()){
        const cache=await caches.open(name);
        for(const request of await cache.keys())keys.push(new URL(request.url).pathname+new URL(request.url).search);
      }
      return keys.sort();
    });
    expect(keys).toEqual(['/','/radio-manifest.json']);
    // Real network failure for every request to the isolated origin, including
    // worker fetches. Keep the server address and browser context unchanged.
    disconnected=true;
    server.closeAllConnections();
    await navigate('/','root-2');
    await navigate('/radio/kink','root-2');
    await navigate('/radio.html','root-2');
    expect(await get('/radio-manifest.json')).toMatchObject({name:'Fixture 2'});
    for(const route of livePaths){
      expect(await page.evaluate(async route=>{
        try{await fetch(route,{cache:'no-store'});return false;}catch{return true;}
      },route),route+' must not have an offline response').toBe(true);
    }
    generation=3;
    disconnected=false;
    await navigate('/','root-3');
    expect(await cachedRoot()).toContain('root-3');
    expect(await get('/radio-manifest.json')).toMatchObject({name:'Fixture 3',id:'/radio.html',start_url:'/',scope:'/'});
    await navigate('/radio.html','root-3');
    await expect(page).toHaveURL(origin+'/');
    await navigate('/radio/kink','station-3');
    expect(await cachedRoot()).toContain('root-3');
  }catch(error){
    await info.attach('pwa-startup-requests',{body:JSON.stringify(startupRequests),contentType:'application/json'});
    throw error;
  }finally{
    await page.close();
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
});
