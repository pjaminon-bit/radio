/* =========================================================
   LOGOS
   ========================================================= */

function getStationLogo(
  station
) {

  return station.logo || "";

}


function syncRadioWelcomePresentation() {
  const brand = document.querySelector('meta[name="radio-brand"]')?.content || "radio.";
  document.documentElement.dataset.radioAwaitingStation = String(radioAwaitingStation);
  // A station without a track provider cannot fill the reserved track lane.
  // Never toggle this flag on transient missing metadata or buffering.
  document.documentElement.dataset.radioTrackCapable =
    String(!radioAwaitingStation && Boolean(stations[currentIndex]?.metadata?.length));
  document.getElementById("radioWelcomeHint").hidden = !radioAwaitingStation;
  playButton.disabled = radioAwaitingStation;
  playButton.title = radioAwaitingStation ? "Kies eerst een zender" : "";
  const share = document.getElementById("radioShareButton");
  const label = radioAwaitingStation ? "Deel " + brand : "Deel zender";
  share.setAttribute("aria-label", label);
  share.title = label;
  share.querySelector("span").textContent = label;
  document.getElementById("radioShareTitle").textContent = label;
  updateRouteUi();
}

function welcomeBrandLogo() {
  return "/assets/radio/radiodirect-v1/" + (getResolvedTheme() === "dark" ? "mark-dark.svg" : "mark.svg");
}

function updateMainLogo() {

  const station =
    stations[currentIndex];


  stationMark.textContent =
    radioAwaitingStation
      ? (document.querySelector('meta[name="radio-brand"]')?.content || "radio.")
      : station.mark;


  mainStationLogo.style.display =
    "block";


  stationMark.style.display =
    "none";


  mainStationLogo.style.opacity =
    "0";


  mainStationLogo.style.transform =
    "scale(.94)";


  mainStationLogo.src =
    radioAwaitingStation
      ? (document.documentElement.dataset.radioBrand === "radiodirect"
          ? welcomeBrandLogo()
          : (document.querySelector(".brand-logo")?.getAttribute("src") || dynamicFavicon.getAttribute("href")))
      : getStationLogo(station);


  window.setTimeout(
    () => {

      mainStationLogo.style.opacity =
        "1";


      mainStationLogo.style.transform =
        "scale(1)";

    },
    80
  );

}


mainStationLogo.addEventListener(
  "error",
  () => {

    mainStationLogo.style.display =
      "none";


    stationMark.style.display =
      "block";

  }
);


/* =========================================================
   TAB
   ========================================================= */

// Keep the SEO title independent of the shorter social preview title.
let radioDocumentSeoTitle = document.title;

function updateBrowserIdentity() {

  const station =
    stations[currentIndex];


  const brandName = document.querySelector('meta[name="radio-brand"]')?.content || "radio.";
  const seoTitle = radioDocumentSeoTitle;
  if (radioAwaitingStation) {
    document.title = seoTitle || brandName;
    return;
  }
  const stationPage = location.pathname === radioStationPath(station);
  document.title = isPlaybackActive()
    ? `▶ ${stationPage && seoTitle ? seoTitle : station.name + " · " + brandName}`
    : (seoTitle || `${station.name} · ${brandName}`);


  const logo =
    getStationLogo(
      station
    );


  if (
    dynamicFavicon.dataset.brandFavicon !== 'fixed' &&
    logo &&
    !logo.startsWith("data:")
  ) {

    // Geen onnodige nieuwe fetch voor een gelijk gebleven extern SVG-logo.
    if (dynamicFavicon.getAttribute("href") !== logo) {
      dynamicFavicon.href = logo;
    }

  }

}


/* =========================================================
   THEME
   ========================================================= */

const THEME_KEY =
  "radio-theme";


const themeQuery =
  window.matchMedia(
    "(prefers-color-scheme: light)"
  );


let themePreference =
  document.documentElement
    .dataset
    .theme ||
  "system";


function getResolvedTheme() {

  if (
    themePreference ===
    "system"
  ) {

    return themeQuery.matches
      ? "light"
      : "dark";

  }


  return themePreference;

}


function updateThemeColor() {

  const light = getResolvedTheme() === "light";
  const branded = document.documentElement.dataset.radioBrand === "radiodirect";
  if (branded && radioAwaitingStation && mainStationLogo.getAttribute("src") !== welcomeBrandLogo()) {
    mainStationLogo.src = welcomeBrandLogo();
  }
  themeColor.content = branded
    ? (light ? "#F5F7FA" : "#081525")
    : (light ? "#f3f5f8" : "#080a0f");

}


/* Donkere modus gebruikt hetzelfde checkbox-ontwerp als de andere schakelaars.
   De bestaande systeemvolgstand en opgeslagen kleurvoorkeur blijven intact. */
function updateThemeControls() {
  const resolved = getResolvedTheme();
  if (darkModeToggle) {
    darkModeToggle.checked = resolved === "dark";
    darkModeToggle.title = themePreference === "system"
      ? "Volgt je apparaatinstelling totdat je zelf omschakelt"
      : "Donkere modus aan- of uitzetten";
  }
  updateThemeColor();
}


function applyTheme(
  choice,
  persist = true
) {

  if (
    ![
      "system",
      "light",
      "dark"
    ].includes(choice)
  ) {

    choice =
      "system";

  }


  themePreference =
    choice;


  document.documentElement
    .dataset
    .theme =
    choice;


  updateThemeControls();


  if (persist) {

    saveRadioPreference(THEME_KEY, choice);

  }


}


darkModeToggle.addEventListener("change", () => {
  applyTheme(darkModeToggle.checked ? "dark" : "light");
});


applyTheme(
  themePreference,
  false
);


/* Systeemwijzigingen volgen zolang er geen handmatige keuze is.
   Oudere Safari-versies ondersteunen nog addListener. */
const onSystemThemeChange = () => {
  if (themePreference === "system") updateThemeControls();
};

if (typeof themeQuery.addEventListener === "function") {
  themeQuery.addEventListener("change", onSystemThemeChange);
}
else {
  themeQuery.addListener?.(onSystemThemeChange);
}


