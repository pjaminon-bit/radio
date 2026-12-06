/* =========================================================
   NETWORK
   ========================================================= */

window.addEventListener(
  "offline",
  () => {

    cancelReconnect();

    status.textContent =
      "Geen internetverbinding";

  }
);


window.addEventListener(
  "online",
  () => {


    status.textContent =
      audio.paused
        ? "Internetverbinding hersteld"
        : "Live";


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

