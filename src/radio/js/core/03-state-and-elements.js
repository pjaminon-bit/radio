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

/* Voorkeuren: Safari/private-modus mag bij geblokkeerde opslag niet vastlopen. */
function readRadioPreference(key) {
  try { return localStorage.getItem(key); }
  catch { return null; }
}
function saveRadioPreference(key, value) {
  try { localStorage.setItem(key, String(value)); return true; }
  catch { return false; }
}

const disabledMenu = new Set(radioCatalog?.settings.disabledMenu || []);
let ownOrderEnabled = !disabledMenu.has("order") && readRadioPreference("radio-order-enabled") === "true";
let stationOrders;
try {
  const saved = JSON.parse(readRadioPreference("radio-station-orders"));
  stationOrders = Object.fromEntries(COUNTRIES.map(({code}) =>
    [code, Array.isArray(saved?.[code]) ? saved[code].filter(id => typeof id === "string") : []]));
} catch { stationOrders = {}; }

// Afbeeldingen optioneel; de keuze blijft ook na herstart van de browser staan.
let albumArtEnabled = readRadioPreference("radio-albumart-visible") !== "false";
albumArtToggle.checked = albumArtEnabled;

// Trackinfo is standaard zichtbaar. Deze instelling raakt de herkenning niet.
let trackInfoEnabled = readRadioPreference("radio-trackinfo-visible") !== "false";
trackInfoToggle.checked = trackInfoEnabled;
document.documentElement.dataset.trackInfoVisible = String(trackInfoEnabled);

trackInfoToggle.addEventListener("change", () => {
  trackInfoEnabled = trackInfoToggle.checked;
  document.documentElement.dataset.trackInfoVisible = String(trackInfoEnabled);
  saveRadioPreference("radio-trackinfo-visible", trackInfoEnabled);
});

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
      station.id ===
      storedStationId
  );


if (
  currentIndex < 0
) {
  currentIndex = Math.max(0, stations.findIndex(s => s.id === radioCatalog?.settings.defaultStation));
}


// Bij opstarten volgt de regio de herstelde (of standaard-)zender.
function initialRadioCountry(station) {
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
let savedVolume = null;
let savedMuted = null;

try {
  savedVolume = localStorage.getItem("radio-volume");
  savedMuted = localStorage.getItem("radio-muted");
}
catch {}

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


let favoriteIds =
  new Set();


try {

  favoriteIds =
    new Set(
      JSON.parse(
        localStorage.getItem(
          "radio-favorites"
        ) ||
        "[]"
      )
    );

}
catch {}

// Migreer de oude Classics-favoriet zonder andere favorieten te wijzigen.
if (favoriteIds.delete("kinkclassics")) {
  favoriteIds.add("kink80s");
  saveRadioPreference("radio-favorites", JSON.stringify([...favoriteIds]));
}


let favoriteCountries =
  new Set();


try {

  favoriteCountries =
    new Set(
      JSON.parse(
        localStorage.getItem(
          "radio-country-favorites"
        ) ||
        "[]"
      )
    );

}
catch {}


let collapsedCountries =
  new Set();


try {

  collapsedCountries =
    new Set(
      JSON.parse(
        localStorage.getItem(
          "radio-country-collapsed"
        ) ||
        "[]"
      )
    );

}
catch {}


const MAX_SLEEP_MINUTES =
  720;


let sleepUntil =
  Number(
    localStorage.getItem(
      "radio-sleep-until"
    )
  ) || 0;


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

  localStorage.removeItem(
    "radio-sleep-until"
  );
}


