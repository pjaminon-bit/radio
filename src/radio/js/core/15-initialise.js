/* =========================================================
   NETWORK
   ========================================================= */

window.addEventListener(
  "offline",
  () => {

    cancelReconnect();

    setRadioStatus("Geen internetverbinding");

  }
);


window.addEventListener(
  "online",
  () => {


    setRadioStatus(audio.paused
        ? "Internetverbinding hersteld"
        : "Live");


    refreshMetadata();

    refreshProgram();


    if (
      playbackRequested &&
      audio.paused &&
      !isCasting()
    ) {

      reconnectAttempts =
        0;


      scheduleReconnect(
        "online",
        500
      );

    }

  }
);


/* =========================================================
   STATION URL AND SEO VIEW
   ========================================================= */

// The URL is the stable catalog ID, not a mutable display name.
// Only the canonical origin supplied by the server may be used for SEO.
function radioStationPath(station) {
  return "/radio/" + station.id;
}
function isRadioNavigationClick(event) {
  return !event.defaultPrevented && event.button === 0 &&
    !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
}
const radioSeoHeadSelector = [
  "title", 'link[rel="canonical"]', 'meta[name="description"]',
  'meta[name="radio-entry-station"]', 'meta[name="radio-directory"]',
  'meta[name="google-site-verification"]', 'meta[name="msvalidate.01"]',
  'meta[property^="og:"]', 'meta[name^="twitter:"]',
  'script[type="application/ld+json"]'
].join(",");
const radioInitialPath = location.pathname;
const radioCanonicalOrigin = (() => {
  try {
    const url = new URL(document.querySelector('link[rel="canonical"]')?.href);
    return url.protocol === "https:" ? url.origin : null;
  } catch { return null; }
})();
const radioInitialDirectoryMeta = document.querySelector('meta[name="radio-directory"]')?.content || "";
const radioInitialView = (() => {
  const canonical = document.querySelector('link[rel="canonical"]');
  const content = document.querySelector(".radio-seo");
  if (!canonical || !content || new URL(canonical.href).pathname !== radioInitialPath) return null;
  return {
    path: radioInitialPath,
    head: [...document.head.querySelectorAll(radioSeoHeadSelector)].map(node=>node.outerHTML).join(""),
    content: content.outerHTML
  };
})();
let radioInitialStationId;
let radioInitialDirectory;
let radioViewController = null;
let radioViewGeneration = 0;
let radioResolvedViewPath = radioInitialView?.path || null;
const radioViewCache = new Map();

function applyRadioSeoView(view) {
  if (!view || view.path !== location.pathname || !radioCanonicalOrigin ||
      typeof view.head !== "string" || typeof view.content !== "string") return false;
  const parser = new DOMParser();
  const head = parser.parseFromString("<!doctype html><html><head>"+view.head+"</head></html>", "text/html").head;
  const section = parser.parseFromString(view.content, "text/html").querySelector("section.radio-seo");
  if (!section || !head.querySelector("title") || !head.querySelector('meta[name="description"]') ||
      head.querySelector('link[rel="canonical"]')?.getAttribute("href") !== radioCanonicalOrigin+view.path) return false;
  // Server-rendered, escaped fragments; no arbitrary script execution.
  const nodes = [...head.querySelectorAll(radioSeoHeadSelector)];
  const current = document.querySelector(".radio-seo");
  if (!current) return false;
  document.head.querySelectorAll(radioSeoHeadSelector).forEach(node=>node.remove());
  for (const node of nodes) document.head.append(document.importNode(node,true));
  current.replaceWith(document.importNode(section,true));
  radioResolvedViewPath = view.path;
  updateBrowserIdentity();
  return true;
}

function showRadioSeoFallback(path,station) {
  // While the new view loads (or offline), never leave the old station's
  // description, canonical, structured data or related links on the new URL.
  const brand = document.querySelector('meta[name="radio-brand"]')?.content || "radio.";
  const title = station ? station.name+" live luisteren | "+brand : "Online radio luisteren | "+brand;
  const description = station ? "Luister live naar "+station.name+" via "+brand+"." : "Luister online naar radiozenders via "+brand+".";
  document.head.querySelectorAll(radioSeoHeadSelector).forEach(node=>node.remove());
  const addMeta = (attribute,key,value) => {
    const node = document.createElement("meta");
    node.setAttribute(attribute,key);
    node.content = value;
    document.head.append(node);
  };
  document.title = title;
  addMeta("name","description",description);
  if (station) addMeta("name","radio-entry-station",station.id);
  addMeta("name","radio-directory",station ? initialRadioCountry(station) : "");
  addMeta("property","og:title",title);
  addMeta("property","og:description",description);
  addMeta("name","twitter:title",title);
  addMeta("name","twitter:description",description);
  if (radioCanonicalOrigin) {
    const url = radioCanonicalOrigin+path;
    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = url;
    document.head.append(canonical);
    addMeta("property","og:url",url);
  }
  const section = document.querySelector(".radio-seo");
  if (section) {
    const heading = document.createElement("h2");
    heading.id = "radioSeoHeading";
    heading.textContent = station ? station.name+" online luisteren" : "Online radio luisteren";
    const text = document.createElement("p");
    text.textContent = description;
    const link = document.createElement("a");
    link.href = "/";
    link.textContent = "Bekijk alle radiozenders";
    section.replaceChildren(heading,text);
    if (station) section.append(link);
  }
  radioResolvedViewPath = null;
  updateBrowserIdentity();
}

function cancelRadioSeoView() {
  radioViewGeneration++;
  radioViewController?.abort();
  radioViewController = null;
}
async function syncRadioView(path,station=null) {
  if (location.pathname !== path || radioResolvedViewPath === path) return;
  cancelRadioSeoView();
  if (radioInitialView?.path === path && applyRadioSeoView(radioInitialView)) return;
  const cached = radioViewCache.get(path);
  if (cached && applyRadioSeoView(cached)) return;
  showRadioSeoFallback(path,station);
  if (!radioCanonicalOrigin || navigator.onLine === false) return;
  const generation = radioViewGeneration;
  const controller = new AbortController();
  radioViewController = controller;
  try {
    const response = await fetch(path+"?radio-view=1", {
      cache:"no-store", credentials:"same-origin", redirect:"error",
      headers:{Accept:"application/json"}, signal:controller.signal
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) return;
    const view = await response.json();
    if (generation !== radioViewGeneration || path !== location.pathname || (station && stations[currentIndex].id !== station.id)) return;
    if (applyRadioSeoView(view)) {
      radioViewCache.set(path,view);
      if (radioViewCache.size > 12) radioViewCache.delete(radioViewCache.keys().next().value);
    }
  } catch {
    // Metadata requests are independent of playback. Offline fallback remains
    // usable; a cancelled or unsuccessful view must never change the stream.
  } finally {
    if (radioViewController === controller) radioViewController = null;
  }
}
function syncRadioStationView(station) {
  return syncRadioView(radioStationPath(station),station);
}
function defaultNonSeasonalStation() {
  return stations.find(s=>!s.christmas && s.id===radioCatalog?.settings.defaultStation) || stations.find(s=>!s.christmas);
}
function leaveHiddenSeasonalRoute() {
  const station = stations[currentIndex];
  if (!station.christmas || location.pathname !== radioStationPath(station)) return;
  const fallback = defaultNonSeasonalStation();
  if (!fallback) return;
  // Do not keep a direct seasonal URL after an explicit hide action: a
  // refresh should follow the saved preference, rather than reopen Christmas.
  try { history.replaceState({radioStationId:fallback.id},"","/"); }
  catch { return; }
  void syncRadioView("/");
}
function navigateRadioStation(station) {
  const path = radioStationPath(station);
  if (location.pathname !== path) {
    try {
      history.pushState({radioStationId:station.id,radioDirectory:initialRadioCountry(station)},"",path);
    } catch { return; } // Restricted history must not block listening.
  }
  void syncRadioStationView(station);
}

function initialiseRadioNavigation() {
  radioInitialStationId = stations[currentIndex].id;
  radioInitialDirectory = radioCountryTab;
  try {
    history.replaceState({radioStationId:radioInitialStationId,radioDirectory:radioInitialDirectory},"");
  } catch { /* Playback is independent of browser history. */ }

  // The initial HTML already contains the correct SEO view, except when an
  // offline station URL uses a cached root shell.
  if (location.pathname === radioStationPath(stations[currentIndex]) && radioResolvedViewPath !== location.pathname) {
    void syncRadioStationView(stations[currentIndex]);
  }

  window.addEventListener("popstate", event => {
    const path = location.pathname;
    const id = /^\/radio\/([a-z0-9][a-z0-9_-]{0,63})$/.exec(path)?.[1];
    // Older same-document history entries may outlive a page reload.
    // Only restore a category entry created by this player.
    if (!id && path !== radioInitialPath && path !== "/" &&
        (!event.state?.radioStationId || !/^\/[a-z0-9][a-z0-9-]{0,79}$/.test(path))) return;
    let target = id || event.state?.radioStationId || radioInitialStationId;
    if (!id && !showChristmasStations && stations.find(s=>s.id===target)?.christmas)
      target = defaultNonSeasonalStation()?.id;
    const index = stations.findIndex(s=>s.id===target);
    if (index < 0) return;
    if (stations[index].christmas && !showChristmasStations && christmasGloballyEnabled) {
      // Explicit historical station links follow the same session-only rule
      // as direct links; the stored seasonal preference remains unchanged.
      showChristmasStations = true;
      christmasToggle.checked = true;
      renderStations();
    }
    cancelRadioSeoView();
    selectStation(index,false,false);
    if (id) void syncRadioStationView(stations[index]);
    else {
      const directory = event.state?.radioDirectory || (path === radioInitialPath ? radioInitialDirectory : null);
      if (directory) window.selectRadioCountryTab?.(directory);
      if (path === radioInitialView?.path) applyRadioSeoView(radioInitialView);
      else void syncRadioView(path);
    }
  });
  document.addEventListener("click", event => {
    if (!isRadioNavigationClick(event)) return;
    const link = event.target?.closest?.(".radio-seo a[href]");
    if (!link || link.target || link.hasAttribute("download")) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.search || url.hash) return;
    const index = stations.findIndex(station=>radioStationPath(station)===url.pathname);
    if (index < 0) return;
    // Keep an explicit seasonal link navigable when the seasonal directory is
    // hidden by a personal preference.
    if (stations[index].christmas && !showChristmasStations && christmasGloballyEnabled) {
      showChristmasStations = true;
      christmasToggle.checked = true;
      renderStations();
    }
    event.preventDefault();
    selectStation(index,true);
  });
  window.addEventListener("online",()=>{
    if (radioResolvedViewPath === location.pathname) return;
    if (location.pathname === radioStationPath(stations[currentIndex])) void syncRadioStationView(stations[currentIndex]);
    else if (location.pathname === "/" || /^\/[a-z0-9][a-z0-9-]{0,79}$/.test(location.pathname))
      void syncRadioView(location.pathname);
  });
}

/* =========================================================
   START
   ========================================================= */

function initialise() {

  document.body
    .classList
    .add(
      "awaiting-first-play"
    );


  const station =
    stations[
      currentIndex
    ];


  stationTitle.textContent =
    station.name;


  stationMark.textContent =
    station.mark;


  document.documentElement
    .style
    .setProperty(
      "--accent",
      station.accent
    );


  document.documentElement
    .style
    .setProperty(
      "--accent-rgb",
      station.rgb
    );


  audio.src =
    station.stream;


  preRollGuardPending =
    Boolean(
      station.preRollTrackGuardSeconds
    );


  updateVolumeBar();

  updateMuteUI();

  updateMainLogo();

  // A direct category URL opens its directory without selecting a new station.
  const entryDirectory = document.querySelector('meta[name="radio-directory"]')?.content;
  if (entryDirectory === "CHRISTMAS" ? hasChristmasTab() : COUNTRIES.some(c=>c.code===entryDirectory)) {
    radioCountryTab = entryDirectory;
  }
  renderStations();
  initialiseRadioNavigation();

  updateBrowserIdentity();

  updateMediaSession();

  updateSleepTimer();

  initialiseAirPlay();


  if (
    window.__radioCastApiAvailable
  ) {

    initialiseCastApi();

  }


  refreshMetadata();

  refreshProgram();

}


initialise();

