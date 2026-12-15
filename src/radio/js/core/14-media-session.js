/* =========================================================
   MEDIA SESSION
   ========================================================= */

/*
 * Windows/Firefox synchronisatie voor wisselen van live streams.
 * Trackproviders en hun eigen caching/validatie blijven ongewijzigd.
 */
let mediaSessionRefreshTimer = null;

function setMediaSessionPlaybackState(state) {
  if (!("mediaSession" in navigator)) return;
  try {
    navigator.mediaSession.playbackState = state;
  } catch {
    // Sommige browsers accepteren deze optionele property niet.
  }
}

function resetMediaSessionForStationChange() {
  if (!("mediaSession" in navigator)) return;

  if (mediaSessionRefreshTimer !== null) {
    clearTimeout(mediaSessionRefreshTimer);
    mediaSessionRefreshTimer = null;
  }

  try {
    navigator.mediaSession.metadata = null;
  } catch {
    // Meta-data reset wordt niet overal ondersteund.
  }
  setMediaSessionPlaybackState("none");
}

function publishMediaSessionForPlayingAudio() {
  if (!("mediaSession" in navigator) || isCasting() || audio.paused) return;

  updateMediaSession();
  setMediaSessionPlaybackState("playing");

  if (mediaSessionRefreshTimer !== null) {
    clearTimeout(mediaSessionRefreshTimer);
  }

  // Firefox kan Windows SMTC ná het audio-'playing'-event activeren.
  // Werk eenmalig opnieuw bij; nooit met de gegevens van een vorig station.
  const stationId = stations[currentIndex].id;
  mediaSessionRefreshTimer = window.setTimeout(() => {
    mediaSessionRefreshTimer = null;
    if (
      stations[currentIndex].id !== stationId ||
      isCasting() ||
      audio.paused
    ) return;

    updateMediaSession();
    setMediaSessionPlaybackState("playing");
  }, 400);
}

function updateMediaSession() {
  if (radioAwaitingStation) return;

  if (
    !(
      "mediaSession"
      in navigator
    )
  ) {

    return;

  }


  const station =
    stations[
      currentIndex
    ];


  const metadata = {

    title:
      currentTrack.title ||
      station.name,

    artist:
      currentTrack.artist ||
      currentProgram ||
      "Live radio",

    album:
      station.name

  };


  const logo =
    getStationLogo(
      station
    );


  try {

    if (logo) {

      metadata.artwork = [
        {
          src:
            logo
        }
      ];

    }


    navigator
      .mediaSession
      .metadata =
      new MediaMetadata(
        metadata
      );

  }

  catch {

    delete metadata.artwork;


    navigator
      .mediaSession
      .metadata =
      new MediaMetadata(
        metadata
      );

  }

}


if (
  "mediaSession"
  in navigator
) {

  navigator
    .mediaSession
    .setActionHandler(
      "play",
      () =>
        play()
    );


  navigator
    .mediaSession
    .setActionHandler(
      "pause",
      () =>
        pause()
    );


  navigator
    .mediaSession
    .setActionHandler(
      "nexttrack",
      () =>
        nextStation()
    );


  navigator
    .mediaSession
    .setActionHandler(
      "previoustrack",
      () =>
        previousStation()
    );

}

// De oorspronkelijke update bij selectStation() gebeurt vóór audio afspeelt.
// Firefox/Windows heeft ook een publicatie na daadwerkelijke playback nodig.
audio.addEventListener("play", () => {
  if (!isCasting()) updateMediaSession();
});

audio.addEventListener("playing", publishMediaSessionForPlayingAudio);

audio.addEventListener("pause", () => {
  if (!isCasting() && audio.paused) {
    setMediaSessionPlaybackState("paused");
  }
});


/* iOS Safari na BFCache: visuele audio-UI synchroniseren zonder autoplay
   en zonder metadata opnieuw op te vragen. */
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  if (!isCasting()) {
    const playing = !audio.paused;
    document.body.classList.toggle("is-playing", playing);
    playButton.setAttribute("aria-label", playing ? "Pauzeren" : "Afspelen");
  }
  updateMuteUI();
  updateVolumeBar();
  updateBrowserIdentity();
});

