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
    content: content.outerHTML,
    hitlistLinks: [...document.querySelectorAll("#radioHitlistBanner a")].map(link=>({href:link.getAttribute("href"),label:link.textContent,directory:link.hasAttribute("data-seo-directory")}))
  };
})();
let radioInitialStationId;
let radioInitialDirectory;
let radioViewController = null;
let radioViewGeneration = 0;
let radioResolvedViewPath = radioInitialView?.path || null;
const radioViewCache = new Map();

// Keep the live document's title and existing metadata nodes stable across
// history entries. Do not import head nodes from temporary HTML documents.
function radioSeoNodeKey(node) {
  if (node.localName === "title") return "title";
  if (node.localName === "link" && node.rel === "canonical") return "canonical";
  if (node.localName === "script" && node.type === "application/ld+json") return "schema";
  if (node.localName === "meta") {
    const name = node.getAttribute("name");
    const property = node.getAttribute("property");
    if (name) return "name:"+name;
    if (property) return "property:"+property;
  }
  return null;
}
function syncRadioSeoHead(nodes) {
  const existing = new Map();
  for (const node of document.head.querySelectorAll(radioSeoHeadSelector)) {
    const key = radioSeoNodeKey(node);
    if (!key || existing.has(key)) node.remove();
    else existing.set(key,node);
  }
  for (const source of nodes) {
    const key = radioSeoNodeKey(source);
    if (!key) continue;
    if (key === "title") {
      radioDocumentSeoTitle = source.textContent;
      document.title = radioDocumentSeoTitle;
      existing.delete(key);
      continue;
    }
    let node = existing.get(key);
    if (!node) {
      node = document.createElement(source.localName);
      if (key === "schema") node.type = "application/ld+json";
      else if (key === "canonical") node.rel = "canonical";
      else if (key.startsWith("name:")) node.name = key.slice(5);
      else if (key.startsWith("property:")) node.setAttribute("property",key.slice(9));
      document.head.append(node);
    }
    if (key === "schema") {
      if (node.textContent !== source.textContent) node.textContent = source.textContent;
    } else if (key === "canonical") {
      const href = source.getAttribute("href");
      if (node.getAttribute("href") !== href) node.setAttribute("href",href);
    } else if (node.content !== source.content) node.content = source.content;
    existing.delete(key);
  }
  for (const [key,node] of existing) {
    if (key !== "title") node.remove();
  }
}
function renderRadioHitlistLinks(links) {
  const banner=document.getElementById("radioHitlistBanner");
  if (!banner) return;
  const nodes=[];
  if (Array.isArray(links)) for (const link of links) {
    if (!link || typeof link.href!=="string" || typeof link.label!=="string" || typeof link.directory!=="boolean") continue;
    const valid=link.directory?/^\/[a-z0-9][a-z0-9-]{0,79}$/.test(link.href):/^\/radio\/[a-z0-9][a-z0-9_-]{0,63}$/.test(link.href);
    if (!valid) continue;
    const node=document.createElement("a");
    node.href=link.href;
    node.textContent=link.label;
    if (link.directory) node.dataset.seoDirectory="";
    nodes.push(node);
  }
  banner.replaceChildren(...nodes);
  banner.hidden=nodes.length===0;
}
function applyRadioSeoView(view) {
  if (!view || view.path !== location.pathname || !radioCanonicalOrigin ||
      typeof view.head !== "string" || typeof view.content !== "string") return false;
  // Parse fragments in inert templates belonging to this document. This avoids
  // creating/importing whole detached HTML documents on each station switch.
  const head = document.createElement("template");
  head.innerHTML = view.head;
  const body = document.createElement("template");
  body.innerHTML = view.content;
  const section = body.content.querySelector("section.radio-seo");
  const current = document.querySelector(".radio-seo");
  if (!section || !current || !head.content.querySelector("title") ||
      !head.content.querySelector('meta[name="description"]') ||
      head.content.querySelector('link[rel="canonical"]')?.getAttribute("href") !== radioCanonicalOrigin+view.path) return false;
  // Only metadata from the escaped server renderer is accepted. JSON-LD is
  // data, not executable JavaScript. Keep the existing SEO section mounted.
  syncRadioSeoHead(head.content.querySelectorAll(radioSeoHeadSelector));
  current.replaceChildren(...section.childNodes);
  renderRadioHitlistLinks(view.hitlistLinks);
  radioResolvedViewPath = view.path;
  updateBrowserIdentity();
  return true;
}

function showRadioSeoFallback(path,station) {
  renderRadioHitlistLinks([]);
  // While the new view loads (or offline), never leave the old station's
  // description, canonical, structured data or related links on the new URL.
  const brand = document.querySelector('meta[name="radio-brand"]')?.content || "radio.";
  const title = station ? station.name+" live luisteren | "+brand : "Online radio luisteren | "+brand;
  const description = station ? "Luister live naar "+station.name+" via "+brand+"." : "Luister online naar radiozenders via "+brand+".";
  const nodes = [];
  const titleNode = document.createElement("title");
  titleNode.textContent = title;
  nodes.push(titleNode);
  const addMeta = (attribute,key,value) => {
    const node = document.createElement("meta");
    node.setAttribute(attribute,key);
    node.content = value;
    nodes.push(node);
  };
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
    nodes.push(canonical);
    addMeta("property","og:url",url);
  }
  syncRadioSeoHead(nodes);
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
  if (location.pathname !== path) return;
  const carnivalRegion=RADIO_CARNIVAL_REGIONS.find(r=>r.path===path);
  if (carnivalRegion) {
    radioCarnivalRegionFilter=carnivalRegion.code;
    if (hasCarnivalTab()) window.selectRadioCountryTab?.("CARNIVAL");
    window.refreshGroupedRadioSearch?.();
  }
  if (radioResolvedViewPath === path) return;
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
  return stations.find(s=>!s.christmas && !s.carnival && s.id===radioCatalog?.settings.defaultStation) || stations.find(s=>!s.christmas && !s.carnival);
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
function leaveHiddenCarnivalRoute() {
  const station=stations[currentIndex];
  if (!station.carnivalSeasonal || location.pathname!==radioStationPath(station)) return;
  const fallback=defaultNonSeasonalStation();
  if (!fallback) return;
  try { history.replaceState({radioStationId:fallback.id,radioDirectory:initialRadioCountry(fallback)},"","/"); }
  catch { return; }
  void syncRadioView("/");
}
function revealCarnivalStation(station) {
  if (station.carnival && !showCarnivalStations && carnivalGloballyEnabled) {
    showCarnivalStations=true;
    carnivalToggle.checked=true;
    renderStations();
  }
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
  radioInitialStationId = radioAwaitingStation ? null : stations[currentIndex].id;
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
        ((!event.state?.radioStationId && !event.state?.radioBrowse) || !/^\/[a-z0-9][a-z0-9-]{0,79}$/.test(path))) return;
    // Returning to the original welcome URL must not interrupt a station
    // selected since that entry was created.
    let target = id || event.state?.radioStationId || radioInitialStationId ||
      (radioAwaitingStation ? null : stations[currentIndex].id);
    if (!target && !id && radioAwaitingStation) {
      cancelRadioSeoView();
      const directory = event.state?.radioDirectory || radioInitialDirectory;
      if (directory) window.selectRadioCountryTab?.(directory);
      void syncRadioView(path);
      return;
    }
    if (!id && ((!showChristmasStations && stations.find(s=>s.id===target)?.christmas) ||
        (!showCarnivalStations && stations.find(s=>s.id===target)?.carnivalSeasonal)))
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
    revealCarnivalStation(stations[index]);
    cancelRadioSeoView();
    selectStation(index,false,false);
    if (id) void syncRadioStationView(stations[index]);
    else {
      const directory = event.state?.radioDirectory || (path === radioInitialPath ? radioInitialDirectory : null);
      if (directory) window.selectRadioCountryTab?.(directory);
      void syncRadioView(path);
    }
  });
  document.querySelector(".radio-home-link")?.addEventListener("click",event=>{
    if (!isRadioNavigationClick(event)) return;
    if (location.pathname==="/") { event.preventDefault(); window.scrollTo(0,0); return; }
    try { history.pushState({radioStationId:radioAwaitingStation ? null : stations[currentIndex].id,radioDirectory:radioCountryTab},"","/"); }
    catch { return; }
    event.preventDefault();
    void syncRadioView("/");
    window.scrollTo(0,0);
  });
  document.addEventListener("click", event => {
    if (!isRadioNavigationClick(event)) return;
    const link = event.target?.closest?.(".radio-seo a[href], .radio-carnival-regions a[href], #radioHitlistBanner a[href]");
    if (!link || link.target || link.hasAttribute("download")) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.search || url.hash) return;
    // Every server-rendered directory/breadcrumb link uses the existing SEO
    // fragment renderer on mobile AND desktop. Do not reload the audio node.
    // Station links below remain explicit station selections.
    const regionControl = link.hasAttribute("data-carnival-region");
    const directoryLink = regionControl || link.hasAttribute("data-seo-genre") ||
      link.hasAttribute("data-seo-directory") ||
      link.closest('nav[aria-label="Radio ontdekken"], nav[data-seo-breadcrumbs]');
    if (directoryLink && (url.pathname === "/" || /^\/[a-z0-9][a-z0-9-]{0,79}$/.test(url.pathname))) {
      // If the server's canonical origin is unavailable, preserve the current
      // document and let the genuine page open separately instead.
      if (!radioCanonicalOrigin) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        return;
      }
      if (location.pathname !== url.pathname) {
        try {
          history.pushState({radioStationId:radioAwaitingStation ? null : stations[currentIndex].id,radioDirectory:radioCountryTab,radioBrowse:true},"",url.pathname);
        } catch { return; }
      }
      event.preventDefault();
      const request = syncRadioView(url.pathname);
      const generation = radioViewGeneration;
      void request.then(() => {
        if (location.pathname !== url.pathname || radioViewGeneration !== generation) return;
        if (regionControl) return; // Filter controls keep focus and the player in view.
        const section = document.querySelector(".radio-seo");
        if (!section) return;
        if (radioResolvedViewPath !== url.pathname) {
          // A failed fragment request must not stop audio. Offer a retry in
          // the same document, retaining the canonical link for normal navigation.
          if (!section.querySelector("[data-seo-directory]")) {
            const retry = document.createElement("a");
            retry.href = url.pathname;
            retry.dataset.seoDirectory = "";
            retry.textContent = "Selectie opnieuw laden";
            section.append(retry);
          }
          section.querySelector("[data-seo-directory]").focus({preventScroll:true});
          section.scrollIntoView({block:"start",behavior:"instant"});
          return;
        }
        const hitlistAction=document.querySelector("#radioHitlistBanner:not([hidden]) a:not([data-seo-directory])");
        if (hitlistAction) {
          hitlistAction.focus({preventScroll:true});
          hitlistAction.scrollIntoView({block:"start",behavior:"instant"});
          return;
        }
        const list = section.querySelector("details[data-seo-stations]");
        if (list) list.open = true;
        const target = list?.querySelector("summary") || section.querySelector("h2");
        if (!target) return;
        if (target.localName !== "summary") target.tabIndex = -1;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:"start",behavior:"instant"});
      });
      return;
    }
    const index = stations.findIndex(station=>radioStationPath(station)===url.pathname);
    if (index < 0) return;
    // Keep an explicit seasonal link navigable when the seasonal directory is
    // hidden by a personal preference.
    if (stations[index].christmas && !showChristmasStations && christmasGloballyEnabled) {
      showChristmasStations = true;
      christmasToggle.checked = true;
      renderStations();
    }
    revealCarnivalStation(stations[index]);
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
    radioAwaitingStation
      ? (document.querySelector('meta[name="radio-brand"]')?.content || "radio.")
      : station.name;


  stationMark.textContent =
    station.mark;


  document.documentElement
    .style
    .setProperty(
      "--accent",
      radioAwaitingStation ? "#0069B5" : station.accent
    );


  document.documentElement
    .style
    .setProperty(
      "--accent-rgb",
      radioAwaitingStation ? "0,105,181" : station.rgb
    );


  if (!radioAwaitingStation) audio.src = station.stream;
  syncRadioWelcomePresentation();


  preRollGuardPending =
    !radioAwaitingStation && Boolean(
      station.preRollTrackGuardSeconds
    );


  updateVolumeBar();

  updateMuteUI();

  updateMainLogo();

  // A direct category URL opens its directory without selecting a new station.
  const entryDirectory = document.querySelector('meta[name="radio-directory"]')?.content;
  if (entryDirectory === "CHRISTMAS" ? hasChristmasTab() : entryDirectory === "CARNIVAL" ? hasCarnivalTab() : COUNTRIES.some(c=>c.code===entryDirectory)) {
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

