/* =========================================================
   AIRPLAY / GOOGLE CAST
   ========================================================= */

function updateRouteUi() {

  const available =
    airPlayAvailable ||
    castAvailable;


  routeWrap.hidden =
    !available;


  airPlayRouteOption.hidden =
    !airPlayAvailable;


  castRouteOption.hidden =
    !castAvailable;


  airPlayRouteOption.classList.toggle(
    "active",
    airPlayActive
  );


  castRouteOption.classList.toggle(
    "active",
    isCasting()
  );


  routeButton.classList.toggle(
    "active",
    airPlayActive ||
    isCasting()
  );


  if (!available) {

    closeRouteMenu();

  }

}


function openRouteMenu() {

  if (
    routeWrap.hidden
  ) {

    return;

  }


  routeMenu.hidden =
    false;


  routeButton.setAttribute(
    "aria-expanded",
    "true"
  );

}


function closeRouteMenu() {

  routeMenu.hidden =
    true;


  routeButton.setAttribute(
    "aria-expanded",
    "false"
  );

}


routeButton.addEventListener(
  "click",
  () => {

    if (
      routeMenu.hidden
    ) {

      openRouteMenu();

    }

    else {

      closeRouteMenu();

    }

  }
);


document.addEventListener(
  "click",
  event => {

    if (
      !event.target.closest(
        ".route-wrap"
      )
    ) {

      closeRouteMenu();

    }

  }
);


function initialiseAirPlay() {

  if (
    typeof audio.webkitShowPlaybackTargetPicker !==
      "function"
  ) {

    airPlayAvailable =
      false;


    updateRouteUi();


    return;

  }


  airPlayAvailable =
    true;


  updateRouteUi();


  airPlayRouteOption.addEventListener(
    "click",
    () => {

      closeRouteMenu();


      try {

        audio.webkitShowPlaybackTargetPicker();

      }

      catch {}

    }
  );


  audio.addEventListener(
    "webkitcurrentplaybacktargetiswirelesschanged",
    () => {

      airPlayActive =
        Boolean(
          audio.webkitCurrentPlaybackTargetIsWireless
        );


      updateRouteUi();

    }
  );

}


function isCasting() {

  return Boolean(
    castApiReady &&
    castPlayer &&
    castPlayer.isConnected
  );

}


function isPlaybackActive() {

  if (
    isCasting()
  ) {

    return Boolean(
      castPlayer.isMediaLoaded &&
      !castPlayer.isPaused
    );

  }


  return !audio.paused;

}


function updatePlaybackUiFromCast() {

  if (
    !isCasting()
  ) {

    updateRouteUi();


    return;

  }


  const playing =
    Boolean(
      castPlayer.isMediaLoaded &&
      !castPlayer.isPaused
    );


  document.body
    .classList
    .toggle(
      "is-playing",
      playing
    );


  playButton.setAttribute(
    "aria-label",
    playing
      ? "Pauzeren"
      : "Afspelen"
  );


  status.textContent =
    playing
      ? "Cast · Live"
      : "Cast · Gepauzeerd";


  updateMuteUI();

  updateVolumeBar();

  updateBrowserIdentity();

  updateRouteUi();

}


function createCastMediaInfo() {

  const station =
    stations[currentIndex];


  const mediaInfo =
    new chrome.cast.media.MediaInfo(
      station.stream,
      "audio/mpeg"
    );


  mediaInfo.streamType =
    chrome.cast.media.StreamType.LIVE;


  const metadata =
    new chrome.cast.media.MusicTrackMediaMetadata();


  metadata.title =
    currentTrack.title ||
    station.name;


  metadata.songName =
    currentTrack.title ||
    station.name;


  metadata.artist =
    currentTrack.artist ||
    currentProgram ||
    "Live radio";


  metadata.albumName =
    station.name;


  const logo =
    getStationLogo(
      station
    );


  if (
    logo &&
    window.chrome?.cast?.Image
  ) {

    metadata.images = [
      new chrome.cast.Image(
        logo
      )
    ];

  }


  mediaInfo.metadata =
    metadata;


  return mediaInfo;

}


async function loadCurrentStationOnCast(
  autoplay = true
) {

  if (
    !isCasting()
  ) {

    return false;

  }


  const context =
    cast.framework.CastContext
      .getInstance();


  const session =
    context.getCurrentSession();


  if (!session) {

    return false;

  }


  const station =
    stations[currentIndex];


  const mediaInfo =
    createCastMediaInfo();


  const request =
    new chrome.cast.media.LoadRequest(
      mediaInfo
    );


  request.autoplay =
    Boolean(autoplay);


  status.textContent =
    "Cast · Verbinden…";


  try {

    await session.loadMedia(
      request
    );


    castLoadedStationId =
      station.id;


    playbackRequested =
      Boolean(autoplay);


    updatePlaybackUiFromCast();


    return true;

  }

  catch {

    status.textContent =
      "Cast kon stream niet starten";


    return false;

  }

}


function updateCastAvailability(
  castState
) {

  if (
    !castApiReady
  ) {

    castAvailable =
      false;


    updateRouteUi();


    return;

  }


  const state =
    castState ||
    cast.framework.CastContext
      .getInstance()
      .getCastState();


  castAvailable =
    state !==
    cast.framework.CastState
      .NO_DEVICES_AVAILABLE;


  updateRouteUi();

}


async function requestCastSession() {

  if (
    !castApiReady ||
    !castAvailable
  ) {

    return;

  }


  closeRouteMenu();


  try {

    await cast.framework.CastContext
      .getInstance()
      .requestSession();

  }

  catch {}

}


castRouteOption.addEventListener(
  "click",
  requestCastSession
);


function handleCastSessionStateChange(
  event
) {

  const state =
    event.sessionState;


  if (
    state ===
      cast.framework.SessionState.SESSION_STARTED
  ) {

    const shouldPlay =
      playbackRequested ||
      !audio.paused;


    audio.pause();


    loadCurrentStationOnCast(
      shouldPlay
    );


    updateRouteUi();


    return;

  }


  if (
    state ===
      cast.framework.SessionState.SESSION_RESUMED
  ) {

    audio.pause();


    window.setTimeout(
      () => {

        const remoteStream =
          castPlayer
            ?.mediaInfo
            ?.contentId ||
          "";


        const remoteStation =
          stations.find(
            station =>
              station.stream ===
              remoteStream
          );


        if (remoteStation) {

          castLoadedStationId =
            remoteStation.id;

        }


        playbackRequested =
          Boolean(
            castPlayer
              ?.isMediaLoaded &&
            !castPlayer
              ?.isPaused
          );


        updatePlaybackUiFromCast();

      },
      0
    );


    return;

  }


  if (
    state ===
      cast.framework.SessionState.SESSION_ENDED
  ) {

    castLoadedStationId =
      "";


    playbackRequested =
      false;


    document.body
      .classList
      .remove(
        "is-playing"
      );


    playButton.setAttribute(
      "aria-label",
      "Afspelen"
    );


    status.textContent =
      "Cast verbroken";


    updateBrowserIdentity();

    updateRouteUi();

  }

}


function initialiseCastApi() {

  if (
    castApiReady ||
    !window.cast?.framework ||
    !window.chrome?.cast?.media
  ) {

    return;

  }


  const context =
    cast.framework.CastContext
      .getInstance();


  context.setOptions({
    receiverApplicationId:
      chrome.cast.media
        .DEFAULT_MEDIA_RECEIVER_APP_ID,

    autoJoinPolicy:
      chrome.cast.AutoJoinPolicy
        .ORIGIN_SCOPED
  });


  castPlayer =
    new cast.framework.RemotePlayer();


  castPlayerController =
    new cast.framework.RemotePlayerController(
      castPlayer
    );


  context.addEventListener(
    cast.framework.CastContextEventType
      .SESSION_STATE_CHANGED,
    handleCastSessionStateChange
  );


  context.addEventListener(
    cast.framework.CastContextEventType
      .CAST_STATE_CHANGED,
    event => {

      updateCastAvailability(
        event.castState
      );

    }
  );


  castPlayerController.addEventListener(
    cast.framework.RemotePlayerEventType
      .IS_CONNECTED_CHANGED,
    () => {

      if (
        castPlayer.isConnected
      ) {

        audio.pause();

      }


      updatePlaybackUiFromCast();

      updateRouteUi();

    }
  );


  castPlayerController.addEventListener(
    cast.framework.RemotePlayerEventType
      .PLAYER_STATE_CHANGED,
    updatePlaybackUiFromCast
  );


  castPlayerController.addEventListener(
    cast.framework.RemotePlayerEventType
      .IS_MEDIA_LOADED_CHANGED,
    updatePlaybackUiFromCast
  );


  castPlayerController.addEventListener(
    cast.framework.RemotePlayerEventType
      .VOLUME_LEVEL_CHANGED,
    updateVolumeBar
  );


  castPlayerController.addEventListener(
    cast.framework.RemotePlayerEventType
      .IS_MUTED_CHANGED,
    updateMuteUI
  );


  castApiReady =
    true;


  updateCastAvailability();

}


window.__radioInitCastApi =
  initialiseCastApi;


if (
  window.__radioCastApiAvailable
) {

  initialiseCastApi();

}


