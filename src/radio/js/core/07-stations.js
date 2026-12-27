/* =========================================================
   FAVORITES / COUNTRIES
   ========================================================= */

const RADIO_CARNIVAL_REGIONS=[
  {code:"",label:"Alle",path:"/carnavalsradio"},
  {code:"limburg",label:"Limburg",path:"/carnavalsradio-limburg"},
  {code:"brabant",label:"Brabant",path:"/carnavalsradio-brabant"},
  {code:"belgie",label:"België",path:"/carnavalsradio-belgie"}
];
function radioCarnivalRegion(station) {
  if (!station.carnival) return "";
  if (station.country==="BE") return "belgie";
  if (station.country!=="NL") return "";
  const province=String(station.province||"").trim().toLowerCase();
  return province==="limburg"?"limburg":["noord-brabant","brabant"].includes(province)?"brabant":"";
}
let radioCarnivalRegionFilter=RADIO_CARNIVAL_REGIONS.find(r=>r.path===location.pathname)?.code||"";

function getCountryDisplayOrder() {

  return [...COUNTRIES]
    .sort(
      (a, b) => {

        const af =
          favoriteCountries.has(
            a.code
          );


        const bf =
          favoriteCountries.has(
            b.code
          );


        if (
          af !== bf
        ) {

          return af
            ? -1
            : 1;

        }


        return (
          COUNTRIES.indexOf(a) -
          COUNTRIES.indexOf(b)
        );

      }
    );

}


function getCountryOrder(
  countryCode
) {

  const ids = ownOrderEnabled ? stationOrders[countryCode] || [] : [];
  const ranks = new Map(ids.map((id, rank) => [id, rank]));

  return stations
    .map(
      (station, index) => ({
        station,
        index
      })
    )
    .filter(
      item =>
        countryCode === "CARNIVAL"
          ? hasCarnivalTab() && item.station.carnival === true
          : item.station.country === countryCode && (!item.station.carnival ||
              (!hasCarnivalTab() && !item.station.carnivalSeasonal))
    )
    .sort(
      (a, b) => {

        const rankA = ranks.get(a.station.id) ?? Infinity;
        const rankB = ranks.get(b.station.id) ?? Infinity;
        if (rankA !== rankB) return rankA - rankB;

        const af =
          favoriteIds.has(
            a.station.id
          );


        const bf =
          favoriteIds.has(
            b.station.id
          );


        if (
          af !== bf
        ) {

          return af
            ? -1
            : 1;

        }


        return a.index - b.index;

      }
    );

}


// Kerst is a directory group, not a country. Preserve existing per-country
// order and station IDs; every station is listed exactly once.
function getSeasonalCountryOrder(countryCode) {
  if (countryCode === "CHRISTMAS") {
    if (!showChristmasStations) return [];
    return COUNTRIES.flatMap(country => getCountryOrder(country.code))
      .filter(({station}) => station.christmas === true);
  }
  if (countryCode === "CARNIVAL") return hasCarnivalTab() ? getCountryOrder(countryCode) : [];
  return getCountryOrder(countryCode).filter(({station}) => !station.christmas);
}

function getDisplayOrder() {

  return [
    ...getSeasonalCountryOrder("CHRISTMAS"),
    ...getSeasonalCountryOrder("CARNIVAL"),
    ...getCountryDisplayOrder().flatMap(country => getSeasonalCountryOrder(country.code))
  ];

}


function getVisibleDisplayOrder() {
  // Oude opgeslagen inklapkeuzes mogen geen zenders meer overslaan.
  // De bestaande volgende/vorige-zenderbediening behoudt alle stations.
  return getDisplayOrder();
}

function toggleFavorite(
  index
) {

  const id =
    stations[index].id;


  if (
    favoriteIds.has(id)
  ) {

    favoriteIds.delete(id);

  }

  else {

    favoriteIds.add(id);

  }


  saveRadioPreference("radio-favorites", JSON.stringify([...favoriteIds]));


  renderStations();

}


function toggleCountryFavorite(
  code
) {
  if (![...COUNTRIES,RADIO_CARNIVAL_GROUP].some(country => country.code === code)) return;

  if (
    favoriteCountries.has(
      code
    )
  ) {

    favoriteCountries.delete(
      code
    );

  }

  else {

    favoriteCountries.add(
      code
    );

  }


  saveRadioPreference("radio-country-favorites", JSON.stringify([...favoriteCountries]));


  renderStations();
  updateCountryFavoriteButtons();

}


// All favorite buttons share the same local SVG geometry from the static toolbar.
function appendRadioFavoriteIcon(button) {
  const icon = document.querySelector("[data-country-favorite] .radio-favorite-icon");
  if (icon && !button.querySelector(".radio-favorite-icon")) button.append(icon.cloneNode(true));
}

function updateCountryFavoriteButtons() {
  // The main star belongs to the main tab; the regional section has its own.
  const button = document.querySelector("[data-country-favorite]");
  if (!button) return;
  const code = radioCountryTab;
  const mainCode = code === "LOCAL_NL" ? "NL" : code;
  const country = [...COUNTRIES,RADIO_CARNIVAL_GROUP].find(item => item.code === mainCode);
  button.closest(".radio-country-favorite-wrap").hidden = !country;
  if (!country) return;
  const active = favoriteCountries.has(mainCode);

  button.dataset.countryFavorite = mainCode;
  button.classList.toggle("active", active);
  button.setAttribute("aria-pressed", String(active));
  appendRadioFavoriteIcon(button);
  button.setAttribute("aria-label", active
    ? `${country.name} uit favorieten`
    : `${country.name} toevoegen aan favorieten`);
}


/* =========================================================
   RENDER STATIONS
   ========================================================= */

/* Radiofamilies beïnvloeden alleen het overzicht, nooit de audiobronnen. */
const RADIO_FAMILIES = [
  { id:"538", name:"Radio 538", main:"538", prefix:"538 ", themes:[
    "538dance","538nonstop","538greatest","53890s","538ibiza","538party","538hitzone","538top50"
  ] },
  { id:"qmusic", name:"Qmusic", main:"qmusic", prefix:"Qmusic ", themes:[
    "qnonstop","qeasynl","qenergynl","qfouteuur","qtop40","q90s00s","q10s","qsummer","qmusicnl"
  ] },
  { id:"radio10", name:"Radio 10", main:"radio10", prefix:"Radio 10 ", themes:[
    "radio1080s","radio1090s","radio10nonstop","radio10disco","radio10soul","radio106070","radio10top4000"
  ] },
  { id:"slam", name:"SLAM!", main:"slam", prefix:"SLAM! ", themes:[
    "slammix","slamnonstop","slam00s","slam10s","slamboom","slamjuize"
  ] },
  { id:"100nl", name:"100% NL", main:"100nl", prefix:"100% NL ", themes:[
    "100feest","100nonstop","1007080","1009000"
  ] },
  { id:"veronica", name:"Radio Veronica", main:"veronica", prefix:"Radio Veronica ",
    themes:["veronicanonstop","veronica80s"] },
  { id:"pinguin", name:"Pinguin Radio", main:null, prefix:"Pinguin ",
    logo:"/assets/radio/logos/themes/pinguin.png",
    themes:["pinguinpop","pinguinclassics","pinguingroove","pinguinblues",
      "pinguinindie","pinguinontherocks","pinguinaardschok","pinguinpluche","pinguinworld","pinguinshowcase","pinguinvintage"] },
  { id:"kink", name:"KINK", main:"kink", prefix:"KINK ",
    themes:["kink80s","kink90s","kinkdistortion"] },
  { id:"skyradio", name:"Sky Radio", main:"skyradio", prefix:"Sky Radio ",
    themes:["skyhits","skylovesongs","sky0010","sky80s","skyhitswork","skytop1000","skysmooth","skysummer"] },
  { id:"joenl", name:"JOE", main:"joenl", prefix:"JOE ", themes:["joenonstop"] },
  { id:"sublime", name:"Sublime", main:"sublime", prefix:"Sublime ", themes:["sublimejazz","sublimesoul","sublimechill","sublimerb"] }
];
const radioFamilyForStation = new Map();
const radioFamilyById = new Map();
const visibleDutchStations = new Set(stations.filter(s => s.country === "NL").map(s => s.id));
for (const family of RADIO_FAMILIES) {
  family.themes = family.themes.filter(id => visibleDutchStations.has(id));
  if (!family.themes.length || (family.main && !visibleDutchStations.has(family.main))) continue;
  radioFamilyById.set(family.id, family);
  for (const id of [family.main,...family.themes]) {
    if (id) radioFamilyForStation.set(id,family);
  }
}
/* Toon of verberg themakanalen in de zenderlijst. Standaard aan zodat
   bestaande gebruikers dezelfde zenders blijven zien. Audio en metadata
   blijven onafhankelijk van deze puur visuele voorkeur. */
const RADIO_THEME_VISIBILITY_KEY = "radio-show-theme-stations";
let showThemeStations = (readRadioPreference(RADIO_THEME_VISIBILITY_KEY) ?? String(radioCatalog?.settings.showThemes ?? true)) !== "false";
const showThemeStationsToggle = document.getElementById("showThemeStationsToggle");
const BE_THEME_STATION_IDS = new Set([
  "mnmhits", "dejarennul", "bruut", "untz",
  "vuurland", "radio2relax", "ketnethits",
  "klaracontinuo", "qfouteradio", "qallstars", "joegold", "joe80s90s", "joetop2000",
  "joeeasy", "joelagelanden", "willyclassx", "nostalgieplus", "top2"
]);
function isRadioThemeStation(station) {
  const family=station.country==="NL" ? radioFamilyForStation.get(station.id) : null;
  return Boolean(family && family.main!==station.id) ||
    (station.country==="BE" && BE_THEME_STATION_IDS.has(station.id));
}
let expandedRadioFamily = null;
const searchCollapsedRadioFamilies = new Set();

if (showThemeStationsToggle) {
  showThemeStationsToggle.checked = showThemeStations;
  showThemeStationsToggle.addEventListener("change", () => {
    showThemeStations = showThemeStationsToggle.checked;
    saveRadioPreference(RADIO_THEME_VISIBILITY_KEY, showThemeStations);
    if (!showThemeStations) {
      expandedRadioFamily = null;
      searchCollapsedRadioFamilies.clear();
    }
    renderStations();
  });
}

function shortRadioThemeName(station,family) {
  return station.name.startsWith(family.prefix)
    ? station.name.slice(family.prefix.length) : station.name;
}

const radioThemePanelMotions = new WeakMap();
const radioThemePanelMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

function readRadioThemePanelFrame(panel) {
  const style = getComputedStyle(panel);
  return {
    height: panel.getBoundingClientRect().height + "px",
    paddingTop: style.paddingTop, paddingBottom: style.paddingBottom,
    borderTopWidth: style.borderTopWidth, borderBottomWidth: style.borderBottomWidth,
    opacity: style.opacity
  };
}

function settleRadioThemePanel(panel, visible) {
  const previous = radioThemePanelMotions.get(panel);
  radioThemePanelMotions.delete(panel);
  panel.hidden = !visible;
  panel.inert = !visible;
  panel.removeAttribute("data-theme-panel-motion");
  previous?.animation.cancel();
}

function setRadioThemePanelVisibility(panel, visible, toggle, animate) {
  const previous = radioThemePanelMotions.get(panel);
  const mayAnimate = animate && !radioThemePanelMotionQuery.matches &&
    document.documentElement.dataset.animationsVisible !== "false" &&
    typeof panel.animate === "function";
  if (previous && mayAnimate && previous.visible === visible) return;

  // A closing panel remains in the grid until its short exit ends, but its
  // links and controls must cease to be interactive immediately.
  if (!visible && panel.contains(document.activeElement)) {
    toggle?.focus({preventScroll:true});
  }
  if (!mayAnimate || (!previous && panel.hidden === !visible)) {
    settleRadioThemePanel(panel, visible);
    return;
  }

  // On a rapid reversal, continue from the current visual frame. Measure only
  // at interaction boundaries; never poll layout while the animation runs.
  const interruptedFrame = previous ? readRadioThemePanelFrame(panel) : null;
  if (previous) {
    radioThemePanelMotions.delete(panel);
    previous.animation.cancel();
    panel.removeAttribute("data-theme-panel-motion");
  }
  panel.hidden = false;
  panel.inert = !visible;
  const expandedFrame = readRadioThemePanelFrame(panel);
  if (!parseFloat(expandedFrame.height)) {
    settleRadioThemePanel(panel, visible);
    return;
  }
  const collapsedFrame = {
    height:"0px", paddingTop:"0px", paddingBottom:"0px",
    borderTopWidth:"0px", borderBottomWidth:"0px", opacity:"0"
  };
  panel.setAttribute("data-theme-panel-motion", "true");
  // A real accordion needs its own height to change, so the following cards
  // move with it. Only this isolated panel is animated, for one short interval.
  const animation = panel.animate([
    interruptedFrame || (visible ? collapsedFrame : expandedFrame),
    visible ? expandedFrame : collapsedFrame
  ], {duration:160, easing:"ease", fill:"both"});
  const motion = {animation, visible};
  radioThemePanelMotions.set(panel, motion);
  const finish = () => {
    if (radioThemePanelMotions.get(panel) !== motion) return;
    settleRadioThemePanel(panel, visible);
    if (panel.isConnected) scheduleRadioThemePanelPosition();
  };
  animation.onfinish = finish;
  animation.oncancel = finish;
}

function stopRadioThemePanelMotionIfDisabled() {
  if (!radioThemePanelMotionQuery.matches &&
      document.documentElement.dataset.animationsVisible !== "false") return;
  for (const panel of document.querySelectorAll("[data-theme-panel-motion]")) {
    const motion = radioThemePanelMotions.get(panel);
    if (motion) settleRadioThemePanel(panel, motion.visible);
  }
  scheduleRadioThemePanelPosition();
}
radioThemePanelMotionQuery.addEventListener?.("change", stopRadioThemePanelMotionIfDisabled);
animationsToggle.addEventListener("change", stopRadioThemePanelMotionIfDisabled);

function refreshRadioFamilyVisibility(animate=false) {
  if (typeof window.refreshGroupedRadioSearch === "function")
    window.refreshGroupedRadioSearch(animate);
}

function toggleRadioFamily(id,forceClose=false) {
  const query = document.getElementById("stationSearchInput")?.value.trim();
  if (query) {
    const panel = document.getElementById("radioThemePanel-"+id);
    if (forceClose || (panel && !panel.hidden && !panel.inert)) searchCollapsedRadioFamilies.add(id);
    else searchCollapsedRadioFamilies.delete(id);
  } else {
    expandedRadioFamily = forceClose || expandedRadioFamily===id ? null : id;
  }
  refreshRadioFamilyVisibility(true);
}

function positionRadioThemePanels() {
  // Plaats paneel onder de betreffende volledige tegelrij, ook na resize.
  for (const grid of document.querySelectorAll(".country-stations")) {
    const panels = [...grid.children].filter(el =>
      el.classList.contains("station-theme-panel") && !el.hidden && !el.inert);
    for (const panel of panels) {
      const anchor = [...grid.children].find(el =>
        el.classList.contains("station") &&
        el.dataset.radioFamily===panel.dataset.themePanel);
      if (!anchor || anchor.hidden) continue;
      const top = anchor.getBoundingClientRect().top;
      const cards = [...grid.children].filter(el =>
        el.classList.contains("station") && !el.hidden);
      const row = cards.filter(el => Math.abs(el.getBoundingClientRect().top-top)<3);
      const last = row[row.length-1] || anchor;
      if (panel.previousElementSibling!==last) last.after(panel);
    }
  }
}
// Resize, filter changes and observers may all run in one frame.
let radioPanelFramePending = false;
function scheduleRadioThemePanelPosition() {
  if (radioPanelFramePending) return;
  radioPanelFramePending = true;
  window.requestAnimationFrame(() => {
    radioPanelFramePending = false;
    positionRadioThemePanels();
  });
}
window.addEventListener("resize", scheduleRadioThemePanelPosition);

function radioThemeCountLabel(count) {
  return count+" "+(count===1?"themazender":"themazenders");
}

function decorateRadioFamilyCard(card,family) {
  card.classList.add("station-family");
  card.dataset.radioFamily=family.id;
  card.dataset.searchName=family.name;
  const toggle=document.createElement("button");
  toggle.type="button";
  toggle.className="station-family-toggle";
  toggle.setAttribute("aria-controls","radioThemePanel-"+family.id);
  toggle.setAttribute("aria-expanded","false");
  toggle.setAttribute("aria-label",
    "Toon "+radioThemeCountLabel(family.themes.length)+" van "+family.name);
  const chevron=document.createElement("span");
  chevron.className="station-family-chevron";
  chevron.setAttribute("aria-hidden","true");
  chevron.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  toggle.append(chevron);
  toggle.addEventListener("click",()=>toggleRadioFamily(family.id));
  // Knoppenvolgorde: zender afspelen, themazenders uitklappen, favoriet.
  card.insertBefore(toggle,card.querySelector(".favorite-button"));
  const active=radioAwaitingStation ? null : stations[currentIndex];
  if (family.themes.includes(active?.id)) {
    card.classList.add("station-family-playing");
  }
  return card;
}

function createStationEqualizer() {
  const indicator = document.createElement("span");
  indicator.className = "station-equalizer";
  indicator.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 3; i++) indicator.append(document.createElement("span"));
  return indicator;
}

function createStationNameLine(name) {
  const line = document.createElement("span");
  line.className = "station-name-line";
  const text = document.createElement("span");
  text.className = "station-name-text";
  text.textContent = name;
  line.append(text, createStationEqualizer());
  return line;
}

function createRadioFamilyDirectoryCard(family) {
  const card=document.createElement("div");
  card.className="station";
  const select=document.createElement("button");
  select.type="button";
  select.className="station-select";
  select.setAttribute("aria-label","Bekijk kanalen van "+family.name);
  const surface=document.createElement("span");
  surface.className="station-logo-wrap";
  const logo=document.createElement("img");
  logo.className="station-logo";
  logo.src=family.logo;
  logo.alt="";
  logo.width=42; logo.height=42; logo.loading="lazy";
  const fallback=document.createElement("span");
  fallback.className="station-logo-fallback";
  fallback.textContent="P";
  logo.addEventListener("error",()=>{
    logo.style.display="none"; fallback.style.display="flex";
  });
  surface.append(logo,fallback);
  const name=document.createElement("span");
  name.className="station-name";
  name.append(createStationNameLine(family.name));
  select.append(surface,name);
  select.addEventListener("click",()=>toggleRadioFamily(family.id));
  card.appendChild(select);
  return decorateRadioFamilyCard(card,family);
}

function createRadioThemePanel(family,orderedItems) {
  const panel=document.createElement("section");
  panel.className="station-theme-panel";
  panel.dataset.themePanel=family.id;
  panel.id="radioThemePanel-"+family.id;
  panel.setAttribute("aria-label","Themakanalen van "+family.name);
  panel.hidden=true;
  const heading=document.createElement("div");
  heading.className="station-theme-heading";
  const title=document.createElement("span");
  // Bind the separator to the preceding word; never start a line with it.
  title.textContent=family.name+"\u00a0· themakanalen";
  const close=document.createElement("button");
  close.className="station-theme-close";
  close.type="button";
  close.textContent="Sluiten ×";
  close.setAttribute("aria-label","Sluit themakanalen van "+family.name);
  close.addEventListener("click",()=>toggleRadioFamily(family.id,true));
  heading.append(title,close);
  const themeGrid=document.createElement("div");
  themeGrid.className="station-theme-grid";
  for (const item of orderedItems) {
    if (!family.themes.includes(item.station.id)) continue;
    themeGrid.appendChild(createStationCard(
      item.station,item.index,shortRadioThemeName(item.station,family)));
  }
  panel.append(heading,themeGrid);
  return panel;
}

function createStationCard(
  station,
  index,
  displayName = station.name
) {

  const card =
    document.createElement(
      "div"
    );


  card.className =
    "station";


  card.dataset.stationId =
    station.id;
  card.dataset.searchName = station.name;
  card.dataset.stationCountry = station.country;
  if (station.carnival) {
    card.dataset.stationCarnival = "true";
    card.dataset.stationCarnivalRegion=radioCarnivalRegion(station);
  }


  card.classList.toggle(
    "active",
    !radioAwaitingStation && index === currentIndex
  );


  const select = document.createElement("a");
  select.href = radioStationPath(station);


  select.className =
    "station-select";


  select.setAttribute("aria-label", `Luister naar ${station.name}`);
  if (!radioAwaitingStation && index === currentIndex) select.setAttribute("aria-current", "true");


  const surface = document.createElement("span");
  surface.className = "station-logo-wrap";
  const logo = document.createElement("img");
  logo.className = "station-logo";
  logo.alt = "";
  logo.width = logo.height = 42;
  logo.loading = "lazy";
  logo.decoding = "async";
  const fallback = document.createElement("span");
  fallback.className = "station-logo-fallback";
  fallback.textContent = station.mark;
  surface.append(logo, fallback);
  const label = document.createElement("span");
  label.className = "station-name";
  label.append(createStationNameLine(displayName));
  if (station.province) {
    const province = document.createElement("span");
    province.className = "station-province";
    province.textContent = station.province;
    label.append(province);
  }
  select.append(surface, label);

  logo.addEventListener(
    "error",
    () => {

      logo.style.display =
        "none";


      fallback.style.display =
        "flex";

    }
  );


  logo.src = getStationLogo(station);

  // Native link behavior for open-in-new-tab, copy-link and modified clicks.
  select.addEventListener("click", event => {
    if (!isRadioNavigationClick(event)) return;
    event.preventDefault();
    selectStation(index, true);
  });
  // Preserve the existing Space activation on focused station cards.
  select.addEventListener("keydown", event => {
    if (event.code !== "Space" || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    selectStation(index, true);
  });


  const favorite =
    document.createElement(
      "button"
    );


  const isFavorite =
    favoriteIds.has(
      station.id
    );


  favorite.type =
    "button";


  favorite.className =
    "favorite-button";


  favorite.classList.toggle("active", isFavorite);
  favorite.setAttribute("aria-pressed", String(isFavorite));


  appendRadioFavoriteIcon(favorite);


  favorite.setAttribute(
    "aria-label",

    isFavorite
      ? `${station.name} uit favorieten`
      : `${station.name} toevoegen aan favorieten`
  );


  favorite.addEventListener(
    "click",
    event => {

      event.stopPropagation();

      // Reordering favorites replaces the directory nodes. Keep keyboard
      // focus on the same station, not on its former position in the grid.
      const hadFocus = document.activeElement === favorite;
      toggleFavorite(index);
      if (hadFocus) {
        const replacement = stationsContainer.querySelector(
          '.station[data-station-id="' + CSS.escape(station.id) + '"] > .favorite-button'
        );
        replacement?.focus({preventScroll: event.detail !== 0});
      }

    }
  );


  card.appendChild(
    select
  );


  card.appendChild(
    favorite
  );


  return card;

}


let renderedIncludeThemeStations = null;
function shouldIncludeRadioThemes() {
  return showThemeStations ||
    Boolean(document.getElementById("stationSearchInput")?.value.trim());
}
function syncSearchCatalog() {
  if (renderedIncludeThemeStations === shouldIncludeRadioThemes()) return false;
  renderStations();
  return true;
}

function renderStations() {
  // Thema's verdwijnen alleen uit het overzicht; hun eigen station-ID blijft bestaan.
  const stationFragment=document.createDocumentFragment();
  const selectedTab=radioCountryTab;
  const includeThemeStations = shouldIncludeRadioThemes();
  renderedIncludeThemeStations = includeThemeStations;

  for (const country of RADIO_DIRECTORY_GROUPS) {
    const group=document.createElement("section");
    group.className="country-group";
    group.dataset.country=country.code;
    group.id="radioPanel-"+country.code;
    group.setAttribute("role",country.code==="LOCAL_NL"?"region":"tabpanel");
    group.setAttribute("aria-labelledby",country.code==="LOCAL_NL"?"radioRegionalToggle":"radioTab-"+country.code);
    group.hidden=country.code!==selectedTab;
    const grid=document.createElement("div");
    grid.className="country-stations";
    const ordered=getSeasonalCountryOrder(country.code);
    if (country.code==="LOCAL_NL") {
      const header=document.createElement("div");
      header.className="radio-regional-header";
      const disclosure=document.createElement("button");
      disclosure.type="button";
      disclosure.id="radioRegionalToggle";
      disclosure.className="radio-regional-toggle";
      disclosure.setAttribute("aria-controls","radioRegionalGrid");
      disclosure.setAttribute("aria-expanded",String(selectedTab==="LOCAL_NL"));
      const label=document.createElement("span");
      label.textContent="Regionale zenders";
      const count=document.createElement("span");
      count.className="radio-regional-count";
      count.textContent=ordered.length+" zenders";
      const chevron=document.createElement("span");
      chevron.className="radio-regional-chevron";
      chevron.setAttribute("aria-hidden","true");
      disclosure.append(label,count,chevron);
      disclosure.addEventListener("click",()=>window.selectRadioCountryTab?.(disclosure.getAttribute("aria-expanded")==="true"?"NL":"LOCAL_NL"));
      const favorite=document.createElement("button");
      favorite.type="button";
      favorite.className="radio-country-favorite";
      favorite.id="radioRegionalFavorite";
      const active=favoriteCountries.has("LOCAL_NL");
      favorite.classList.toggle("active",active);
      favorite.setAttribute("aria-pressed",String(active));
      favorite.setAttribute("aria-label",active?"Regionale zenders uit favorieten":"Regionale zenders toevoegen aan favorieten");
      appendRadioFavoriteIcon(favorite);
      favorite.addEventListener("click",()=>{
        toggleCountryFavorite("LOCAL_NL");
        document.getElementById("radioRegionalFavorite")?.focus({preventScroll:true});
      });
      header.append(disclosure,favorite);
      group.append(header);
      grid.id="radioRegionalGrid";
      grid.hidden=selectedTab!=="LOCAL_NL";
    }
    if (country.code==="CARNIVAL") {
      const nav=document.createElement("nav");
      nav.className="radio-carnival-regions";
      nav.setAttribute("aria-label","Carnavalsregio");
      for (const region of RADIO_CARNIVAL_REGIONS) {
        const link=document.createElement("a");
        link.href=region.path;
        link.dataset.carnivalRegion=region.code;
        link.textContent=region.label;
        if (region.code===radioCarnivalRegionFilter) link.setAttribute("aria-current","page");
        nav.append(link);
      }
      const empty=document.createElement("p");
      empty.dataset.carnivalEmpty="";
      empty.className="radio-carnival-empty";
      empty.textContent="Er zijn momenteel geen carnavalszenders in deze regio beschikbaar.";
      empty.hidden=true;
      group.append(nav,empty);
    }
    const alreadyShown=new Set();
    // De instelling geldt voor het normale overzicht, nooit voor de zoekfunctie.
    // Zodra iemand zoekt zijn alle themakanalen doorzoekbaar, ook als de
    // themakanalen in de standaardweergave uitgeschakeld zijn.
    for (const {station,index} of ordered) {
      const family=country.code==="NL"
        ? radioFamilyForStation.get(station.id) : null;

      if (!includeThemeStations) {
        // Alleen in het gewone overzicht: verberg alle thema's, behoud
        // de hoofdzenders. Zoekresultaten gebruiken wél de complete lijst.
        if (isRadioThemeStation(station)) continue;
        grid.appendChild(createStationCard(station,index));
        continue;
      }

      if (!family) {
        grid.appendChild(createStationCard(station,index));
        continue;
      }
      if (alreadyShown.has(family.id)) continue;
      alreadyShown.add(family.id);
      const main=family.main
        ? ordered.find(item=>item.station.id===family.main) : null;
      const card=main
        ? decorateRadioFamilyCard(createStationCard(main.station,main.index),family)
        : createRadioFamilyDirectoryCard(family);
      const panel=createRadioThemePanel(family,ordered);
      grid.append(card,panel);
    }
    group.appendChild(grid);
    stationFragment.appendChild(group);
  }
  stationsContainer.replaceChildren(stationFragment);
  const favs=favoriteIds.size;
  stationCount.textContent=
    favs ? `${favs} ${favs===1?"favoriet":"favorieten"}` : "";
  refreshRadioFamilyVisibility();
}

