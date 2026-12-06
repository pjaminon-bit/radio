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

