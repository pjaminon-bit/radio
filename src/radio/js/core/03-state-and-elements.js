/* =========================================================
   ELEMENTS
   ========================================================= */

const audio =
  document.getElementById("audio");

const playButton =
  document.getElementById("playButton");

const muteButton =
  document.getElementById("muteButton");

const volume =
  document.getElementById("volume");

const stationTitle =
  document.getElementById("stationTitle");

const stationMark =
  document.getElementById("stationMark");

const stationCount =
  document.getElementById("stationCount");

const stationsContainer =
  document.getElementById("stations");

const status =
  document.getElementById("status");

/* Playback presentation is shared by the local audio element and Cast.
   The underlying player events remain the source of truth. */
function setRadioPlayingPresentation(playing) {
  document.body.classList.toggle("is-playing", playing);
  playButton.setAttribute("aria-label", playing ? "Pauzeren" : "Afspelen");
}
function setRadioStatus(message) {
  status.textContent = message;
}

/* Presentatie: LIVE wordt al op de hoes getoond; foutmeldingen blijven zichtbaar. */
const syncVisualLiveStatus = () => {
  const message = status.textContent.trim();
  status.classList.toggle("status-live-only", message === "Live");
  status.dataset.tone = /verbroken|geen internet|niet beschikbaar|mislukt|kon .* niet starten/i.test(message)
    ? "error"
    : /verbinden|buffer|opnieuw verbinden|herstel/i.test(message)
      ? "progress"
      : "normal";
  // Alleen presentatie: de audioplayer en Cast houden hun eigen statuslogica.
  document.body.dataset.radioTone = status.dataset.tone;
  document.body.dataset.radioLive = String(message === "Live" || message === "Cast · Live");
};
const visualStatusObserver = new MutationObserver(syncVisualLiveStatus);
visualStatusObserver.observe(status, { childList: true, characterData: true, subtree: true });
syncVisualLiveStatus();

const programTitle =
  document.getElementById("programTitle");

const trackInfo =
  document.getElementById("trackInfo");

const trackArtist =
  document.getElementById("trackArtist");

const trackTitle =
  document.getElementById("trackTitle");

const spotifyTrackLink =
  document.getElementById("spotifyTrackLink");

const musicServiceLinks =
  document.getElementById("musicServiceLinks");

const appleMusicTrackLink =
  document.getElementById("appleMusicTrackLink");

const deezerTrackLink =
  document.getElementById("deezerTrackLink");

const tidalTrackLink =
  document.getElementById("tidalTrackLink");

const stationArtwork =
  document.getElementById("stationArtwork");

const trackArtworkBackground =
  document.getElementById("trackArtworkBackground");

const artworkCredit =
  document.getElementById("artworkCredit");

const albumArtToggle =
  document.getElementById("albumArtToggle");

const trackInfoToggle =
  document.getElementById("trackInfoToggle");

const programInfoToggle =
  document.getElementById("programInfoToggle");

const musicServicesToggle =
  document.getElementById("musicServicesToggle");

const miniPlayerToggle =
  document.getElementById("miniPlayerToggle");

const artistPhotoToggle =
  document.getElementById("artistPhotoToggle");

const animationsToggle =
  document.getElementById("animationsToggle");

const mainStationLogo =
  document.getElementById("mainStationLogo");

const dynamicFavicon =
  document.getElementById("dynamicFavicon");

const themeColor =
  document.getElementById("themeColor");

const darkModeToggle =
  document.getElementById("darkModeToggle");

const routeWrap =
  document.getElementById("routeWrap");

const routeButton =
  document.getElementById("routeButton");

const routeMenu =
  document.getElementById("routeMenu");

const airPlayRouteOption =
  document.getElementById(
    "airPlayRouteOption"
  );

const castRouteOption =
  document.getElementById(
    "castRouteOption"
  );

const sleepButton =
  document.getElementById("sleepButton");

const sleepMenu =
  document.getElementById("sleepMenu");

const sleepText =
  document.getElementById("sleepText");

const sleepCustomWrap =
  document.getElementById(
    "sleepCustomWrap"
  );

const sleepCustomForm =
  document.getElementById(
    "sleepCustomForm"
  );

const sleepCustomInput =
  document.getElementById(
    "sleepCustomInput"
  );

const sleepCustomError =
  document.getElementById(
    "sleepCustomError"
  );


/* =========================================================
   STATE
   ========================================================= */

const disabledMenu = new Set(radioCatalog?.settings.disabledMenu || []);
const christmasGloballyEnabled = radioCatalog?.settings.christmasEnabled !== false;
if (!christmasGloballyEnabled) disabledMenu.add("christmas");
const christmasPreferenceKey = "radio-show-christmas-stations";
const carnivalGloballyEnabled = radioCatalog?.settings.carnivalTabEnabled === true;
if (!carnivalGloballyEnabled) disabledMenu.add("carnival");
const carnivalPreferenceKey = "radio-show-carnival-stations";
// The pathname also works when an offline station URL receives the cached root shell.
const directStationId = /^\/radio\/([a-z0-9][a-z0-9_-]{0,63})\/?$/.exec(location.pathname)?.[1]
  ?? document.querySelector('meta[name="radio-entry-station"]')?.content;
// Explicit seasonal links may be listened to for this session without
// changing the saved visibility preference.
const directStation = stations.find(station => station.id === directStationId);
let showChristmasStations = christmasGloballyEnabled && (readRadioPreference(christmasPreferenceKey) !== "false" || directStation?.christmas === true);
const christmasToggle = document.getElementById("showChristmasStationsToggle");
christmasToggle.checked = showChristmasStations;
christmasToggle.disabled = !christmasGloballyEnabled;
christmasToggle.addEventListener("change", () => {
  if (!christmasGloballyEnabled) return;
  showChristmasStations = christmasToggle.checked;
  saveRadioPreference(christmasPreferenceKey, showChristmasStations);
  if (!hasChristmasTab() && radioCountryTab === "CHRISTMAS") {
    radioCountryTab = initialRadioCountry(stations[currentIndex]);
    saveRadioPreference("radio-country-tab", radioCountryTab);
  }
  renderStations();
  updateCountryFavoriteButtons();
  if (!showChristmasStations) leaveHiddenSeasonalRoute();
});
let showCarnivalStations = carnivalGloballyEnabled &&
  (readRadioPreference(carnivalPreferenceKey) !== "false" || directStation?.carnival === true);
const carnivalToggle = document.getElementById("showCarnivalStationsToggle");
carnivalToggle.checked = showCarnivalStations;
carnivalToggle.disabled = !carnivalGloballyEnabled;
carnivalToggle.addEventListener("change", () => {
  if (!carnivalGloballyEnabled) return;
  showCarnivalStations = carnivalToggle.checked;
  saveRadioPreference(carnivalPreferenceKey,showCarnivalStations);
  if (!hasCarnivalTab() && radioCountryTab === "CARNIVAL") {
    radioCountryTab = initialRadioCountry(stations[currentIndex]);
    saveRadioPreference("radio-country-tab",radioCountryTab);
  }
  renderStations();
  updateCountryFavoriteButtons();
  if (!showCarnivalStations) leaveHiddenCarnivalRoute();
});
let ownOrderEnabled = !disabledMenu.has("order") && readRadioPreference("radio-order-enabled") === "true";
const savedStationOrders = readRadioJson("radio-station-orders", {});
let stationOrders = Object.fromEntries([...COUNTRIES,RADIO_CARNIVAL_GROUP].map(({code}) =>
  [code, Array.isArray(savedStationOrders?.[code]) ? savedStationOrders[code].filter(id => typeof id === "string") : []]));

// Afbeeldingen optioneel; de keuze blijft ook na herstart van de browser staan.
let albumArtEnabled = readRadioPreference("radio-albumart-visible") !== "false";
albumArtToggle.checked = albumArtEnabled;

// Presentatievoorkeuren: standaard aan, los van track- en programmaopvraging.
function bindVisibilityToggle(toggle, storageKey, dataName) {
  let enabled = readRadioPreference(storageKey) !== "false";
  toggle.checked = enabled;
  document.documentElement.dataset[dataName] = String(enabled);
  toggle.addEventListener("change", () => {
    enabled = toggle.checked;
    document.documentElement.dataset[dataName] = String(enabled);
    saveRadioPreference(storageKey, enabled);
  });
}
bindVisibilityToggle(trackInfoToggle, "radio-trackinfo-visible", "trackInfoVisible");
bindVisibilityToggle(programInfoToggle, "radio-program-info-visible", "programInfoVisible");
bindVisibilityToggle(musicServicesToggle, "radio-music-services-visible", "musicServicesVisible");
bindVisibilityToggle(miniPlayerToggle, "radio-mini-player-visible", "miniPlayerVisible");
bindVisibilityToggle(animationsToggle, "radio-animations-visible", "animationsVisible");

// Bij ontbreken van een albumhoes mag de bestaande artiestenfallback apart uit.
let artistPhotoEnabled = readRadioPreference("radio-artist-photo-visible") !== "false";
artistPhotoToggle.checked = artistPhotoEnabled;
artistPhotoToggle.addEventListener("change", () => {
  setArtistPhotoEnabled(artistPhotoToggle.checked);
});

// KINK Classics werd in 2023 vervangen door KINK 80's.
const previousStationId = readRadioPreference("radio-station-id");
const storedStationId =
  previousStationId === "kinkclassics" ? "kink80s" : previousStationId;

if (previousStationId === "kinkclassics") {
  saveRadioPreference("radio-station-id", storedStationId);
}


let currentIndex =
  stations.findIndex(
    station =>
      station.id === (directStation?.id ?? storedStationId) && (!station.christmas || showChristmasStations) && (!station.carnivalSeasonal || showCarnivalStations)
  );


// Keep a valid internal fallback index for existing navigation helpers, but
// a first homepage visit has no selected station, stream or metadata.
let radioAwaitingStation = currentIndex < 0 && previousStationId === null && !directStationId && ["/","/carnavalsradio"].includes(location.pathname);

if (
  currentIndex < 0
) {
  currentIndex = Math.max(0, stations.findIndex(s => s.id === radioCatalog?.settings.defaultStation));
}


// Bij opstarten volgt de regio de herstelde (of standaard-)zender.
function hasChristmasTab() {
  return showChristmasStations && stations.some(station => station.christmas === true);
}
function hasCarnivalTab() {
  return showCarnivalStations && stations.some(station=>station.carnival===true);
}
function initialRadioCountry(station) {
  if (station?.carnival === true && hasCarnivalTab()) return "CARNIVAL";
  if (station?.christmas === true && showChristmasStations) return "CHRISTMAS";
  return COUNTRIES.some(country => country.code === station?.country)
    ? station.country : "NL";
}
let radioCountryTab = initialRadioCountry(stations[currentIndex]);
saveRadioPreference("radio-country-tab", radioCountryTab);

// Handmatig browsen blijft onafhankelijk tot de gebruiker een zender kiest.
function followStationCountry(station) {
  const code = initialRadioCountry(station);
  if (code !== radioCountryTab) window.selectRadioCountryTab?.(code);
}

/* Lees pas een opgeslagen waarde als deze bestaat:
   Number(null) werd 0 en zette het volume bij een eerste bezoek stil. */
const savedVolume = readRadioPreference("radio-volume");
const savedMuted = readRadioPreference("radio-muted");

const storedVolume =
  savedVolume === null
    ? .75
    : Number(savedVolume);

/* iOS Safari laat audio.volume ongemoeid: houd het gewenste niveau
   zelf bij. De standaard audiostream blijft zonder Web Audio/proxy werken. */
const iosNativeVolume =
  /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

let localVolume =
  Number.isFinite(storedVolume)
    ? Math.max(0, Math.min(1, storedVolume))
    : .75;

let lastLocalAudibleVolume = localVolume > 0 ? localVolume : .75;
let lastCastAudibleVolume = .75;

audio.volume = localVolume;
audio.muted = savedMuted === "true" || localVolume === 0;
volume.value = localVolume;

const volumeSlider = document.getElementById("volumeSlider");
const volumeControlRow = volumeSlider.closest(".control-row");


let metadataGeneration = 0;

let programGeneration = 0;

let wikipediaGeneration = 0;

// One cancellation scope per selected station and one per track lookup.
let stationRequestController = new AbortController();
let wikipediaRequestController = new AbortController();


let currentTrack = {
  artist: "",
  title: ""
};


let currentTrackUpdatedAt = 0;


let currentProgram = "";

let currentProgramUpdatedAt = 0;


let preRollGuardPending = false;

let preRollTrackGuardUntil = 0;

let preRollGuardTimer = null;


let playbackRequested = false;

let reconnectTimer = null;

let reconnectAttempts = 0;

/* Eén audio-element, maximaal één lokale Play- en herstelpoging. */
let playInFlight = null;
let playSequence = 0;
let reconnectInFlight = false;


let castApiReady = false;

let castPlayer = null;

let castPlayerController = null;

let castLoadedStationId = "";

let airPlayActive = false;

let airPlayAvailable = false;

let castAvailable = false;


const favoriteIds = readRadioStringSet("radio-favorites");

// Migreer de oude Classics-favoriet zonder andere favorieten te wijzigen.
if (favoriteIds.delete("kinkclassics")) {
  favoriteIds.add("kink80s");
  saveRadioPreference("radio-favorites", JSON.stringify([...favoriteIds]));
}


const favoriteCountries = readRadioStringSet("radio-country-favorites");

const MAX_SLEEP_MINUTES =
  720;


let sleepUntil = Number(readRadioPreference("radio-sleep-until")) || 0;


if (
  !Number.isFinite(
    sleepUntil
  ) ||
  sleepUntil < 0 ||
  sleepUntil - Date.now() >
    MAX_SLEEP_MINUTES *
    60000
) {

  sleepUntil =
    0;

  removeRadioPreference("radio-sleep-until");
}


