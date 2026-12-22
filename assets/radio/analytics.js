/* RadioDirect analytics: independent of playback, no external executable code. */
(() => {
  'use strict';
  const config = document.currentScript?.dataset;
  if (!config || location.hostname !== config.host || !/^https:\/\//.test(config.collector)) return;
  const preference = 'radio-analytics-opt-out';
  const checkbox = document.getElementById('radioAnalyticsOptOut');
  const privacySignal = () => navigator.globalPrivacyControl === true ||
    navigator.doNotTrack === '1' || window.doNotTrack === '1';
  // A legacy '0' is not permission to override a browser privacy signal.
  // Only an explicit choice on this site while a signal is active can do so.
  const explicitSignalChoice = 'allow-with-signals';
  let preferenceValue = null;
  let storageAvailable = true;
  let lastMeasuredStation = '';
  try { preferenceValue = localStorage.getItem(preference); }
  catch { storageAvailable = false; }
  const statisticsAllowed = () => storageAvailable && preferenceValue !== '1' &&
    (!privacySignal() || preferenceValue === explicitSignalChoice);
  const enabled = () => statisticsAllowed() && navigator.onLine !== false;
  function syncCheckbox() {
    if (checkbox) {
      checkbox.checked = !statisticsAllowed();
      checkbox.disabled = !storageAvailable;
    }
  }
  if (checkbox) {
    syncCheckbox();
    checkbox.addEventListener('change', () => {
      if (!storageAvailable) { syncCheckbox(); return; }
      const wasAllowed = statisticsAllowed();
      const signal = privacySignal();
      preferenceValue = checkbox.checked ? '1' : signal ? explicitSignalChoice : '0';
      try { localStorage.setItem(preference, preferenceValue); }
      catch { storageAvailable = false; preferenceValue = '1'; }
      syncCheckbox();
      resetMeasurement();
      // Record the current page only after an affirmative local choice.
      // No excluded history or already-started playback is backfilled.
      if (signal && !wasAllowed && enabled()) send(null);
    });
  }
  window.addEventListener('storage', e => {
    if (e.key === preference || e.key === null) {
      preferenceValue = e.newValue;
      syncCheckbox();
      resetMeasurement();
    }
  });
  const cleanPath = () => /^\/(?:radio\/[a-z0-9_-]{1,64}|[a-z0-9-]{1,80})?\/?$/.test(location.pathname) ? location.pathname : '/';
  let referrer = '';
  try { if (document.referrer) referrer = new URL(document.referrer).origin; } catch {}
  function send(name, path=cleanPath(), extra={}) {
    if (!enabled()) return;
    const payload = {
      website:config.website, hostname:config.host, url:path,
      referrer, language:navigator.language || '', title:'',
      ...(name ? {name,data:{...extra, ...(config.build ? {build:config.build} : {})}} : {})
    };
    // Never await analytics from playback; no cookies, query strings, media URLs or raw error text.
    try {
      void fetch(config.collector,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({type:'event',payload}),credentials:'omit',
        referrerPolicy:'no-referrer',redirect:'error',keepalive:true}).catch(()=>{});
    } catch {}
  }
  let lastPath = cleanPath();
  send(null,lastPath);
  const media = document.getElementById('audio');
  let playingId = '', observedTime = 0, seconds = 0, playing = false, started = false, buffered = false;
  let measurementEnabled = enabled();
  function stationId() {
    try {
      const id = !radioAwaitingStation && stations[currentIndex]?.id;
      return typeof id==='string' && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(id) ? id : '';
    } catch { return ''; }
  }
  const stationPath = id => '/radio/'+id;
  function resetPlayback() {
    playing=false; started=false; buffered=false; seconds=0; playingId=''; observedTime=0;
  }
  // Privacy choices reset only measurement, never playback bookkeeping or
  // the already observed start. A resumed measurement needs a fresh minute.
  function resetMeasurement() {
    lastMeasuredStation='';
    seconds=0;
    observedTime=media?.currentTime || 0;
    measurementEnabled=enabled();
  }
  if (media) {
    media.addEventListener('playing', () => {
      const id=stationId(); if (!id) return;
      if (playingId!==id) resetPlayback();
      playingId=id; observedTime=media.currentTime; playing=true; buffered=false;
      if (!started) {
        if (enabled()) {
          // The same station ID already exists in the event path.
          send('radio_play',stationPath(id),{station:id});
          if (lastMeasuredStation && lastMeasuredStation!==id) send('radio_switch',stationPath(id));
          lastMeasuredStation=id;
        } else lastMeasuredStation='';
        started=true;
      }
    });
    for (const event of ['waiting','stalled']) media.addEventListener(event, () => {
      if (playing && playingId && !buffered) { send('radio_buffer',stationPath(playingId)); buffered=true; }
      playing=false;
    });
    for (const event of ['pause','ended','emptied']) media.addEventListener(event,resetPlayback);
    media.addEventListener('error', () => {
      const id=stationId(); if (id) send('radio_stream_error',stationPath(id),{code:media.error?.code || 0});
      resetPlayback();
    });
  }
  // Count complete observed media minutes only. Long suspended intervals are not
  // credited; buffering/paused audio and Cast sessions are not listening minutes.
  setInterval(() => {
    const path=cleanPath();
    if (path!==lastPath) { lastPath=path; send(null,path); }
    const measuring=enabled();
    // Discard partially counted time when privacy/connectivity changes.
    // Rebase before accepting progress, rather than backfilling the gap.
    if (!measuring || measuring!==measurementEnabled) { syncCheckbox(); resetMeasurement(); return; }
    if (!media || !playing || media.paused || media.seeking || media.readyState<3 || stationId()!==playingId) return;
    const time=media.currentTime, delta=time-observedTime; observedTime=time;
    if (delta>0 && delta<=10) seconds+=delta;
    if (seconds>=60) { seconds-=60; send('radio_minute',stationPath(playingId),{station:playingId}); }
  },5000);
  // Fixed allowlist; never read search terms or destinations.
  const buttons = {
    stationSearchToggle:'feature_search', routeButton:'feature_audio_route',
    spotifyTrackLink:'feature_spotify', appleMusicTrackLink:'feature_apple_music',
    deezerTrackLink:'feature_deezer', tidalTrackLink:'feature_tidal',
    sleepButton:'feature_sleep_timer'
  };
  document.addEventListener('click', event => {
    const target=event.target instanceof Element ? event.target.closest('[id]') : null;
    if (target && Object.hasOwn(buttons,target.id)) send(buttons[target.id]);
  });
  const toggles = new Set(['albumArtToggle','trackInfoToggle','programInfoToggle','musicServicesToggle','miniPlayerToggle','artistPhotoToggle','animationsToggle','showChristmasStationsToggle']);
  document.addEventListener('change', event => {
    const target=event.target;
    if (target instanceof HTMLInputElement && toggles.has(target.id)) send('feature_setting',cleanPath(),{setting:target.id,enabled:target.checked});
  });
})();
