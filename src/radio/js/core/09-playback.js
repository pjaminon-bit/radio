/* =========================================================
   SELECT STATION
   ========================================================= */

/* Alleen actieve markering aanpassen; favorietwijzigingen mogen opnieuw sorteren. */
function updateActiveStationCards() {
  const activeId=radioAwaitingStation ? null : stations[currentIndex].id;
  for (const card of stationsContainer.querySelectorAll(".station")) {
    const active=card.dataset.stationId===activeId;
    card.classList.toggle("active",active);
    const button=card.querySelector(".station-select");
    if (button && card.dataset.stationId) {
      if (active) button.setAttribute("aria-current","true");
      else button.removeAttribute("aria-current");
    }
    if (card.dataset.radioFamily) {
      const family=radioFamilyById.get(card.dataset.radioFamily);
      const themePlaying=Boolean(family && family.themes.includes(activeId));
      card.classList.toggle("station-family-playing",themePlaying);
      // Geen tweede themaregel meer; de actieve familie blijft wel gemarkeerd.
    }
  }
}

function selectStation(
  index,
  autoPlay = false,
  updateRoute = true
) {

  if (
    !radioAwaitingStation && index === currentIndex &&
    audio.src
  ) {
    followStationCountry(stations[currentIndex]);
    if (updateRoute) navigateRadioStation(stations[currentIndex]);

    if (
      autoPlay &&
      !isPlaybackActive()
    ) {

      play();

    }


    return;

  }


  const wasPlaying =
    isPlaybackActive();


  cancelReconnect();
  playSequence++;   // Negeer late Promise-fouten van vorige zender.
  playInFlight = null;

  reconnectAttempts = 0;
  currentIndex = index;
  radioAwaitingStation = false;
  syncRadioWelcomePresentation();

  // Maak de oude OS-mediakaart leeg voordat het nieuwe station verschijnt.
  resetMediaSessionForStationChange();


  metadataGeneration++;

  programGeneration++;

  cancelStationRequests();
  invalidateWikipediaRequests();


  clearTimeout(
    preRollGuardTimer
  );


  preRollTrackGuardUntil =
    0;


  const station =
    stations[currentIndex];


  preRollGuardPending =
    Boolean(
      station.preRollTrackGuardSeconds
    );


  saveRadioPreference("radio-station-id", station.id);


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


  updateMainLogo();


  clearTrack();

  clearProgram();


  audio.pause();


  audio.src =
    station.stream;


  audio.load();


  setRadioStatus("Zender geselecteerd");


  updateActiveStationCards();
  followStationCountry(station);
  if (updateRoute) navigateRadioStation(station);

  updateBrowserIdentity();

  updateMediaSession();

  refreshMetadata();

  refreshProgram();


  if (
    wasPlaying ||
    autoPlay
  ) {

    play();

  }

  else {

    playbackRequested =
      false;

  }

}


/* =========================================================
   PRE-ROLL
   ========================================================= */

function beginPreRollGuard() {

  const station =
    stations[currentIndex];


  if (
    !preRollGuardPending ||
    !station.preRollTrackGuardSeconds
  ) {

    return;

  }


  preRollTrackGuardUntil =
    Infinity;


  clearTrack();

  clearProgram();

}


function activatePreRollTimer() {

  const station =
    stations[currentIndex];


  if (
    preRollTrackGuardUntil !==
      Infinity ||
    !station.preRollTrackGuardSeconds
  ) {

    return;

  }


  preRollGuardPending =
    false;


  preRollTrackGuardUntil =
    Date.now() +
    station.preRollTrackGuardSeconds *
    1000;


  clearTimeout(
    preRollGuardTimer
  );


  preRollGuardTimer =
    window.setTimeout(
      () => {

        preRollTrackGuardUntil =
          0;


        refreshMetadata();

        refreshProgram();

      },
      station.preRollTrackGuardSeconds *
      1000
    );

}


/* =========================================================
   STREAM RECOVERY
   ========================================================= */

function isContentSuppressed() {

  if (
    preRollTrackGuardUntil ===
    Infinity
  ) {

    return true;

  }


  return (
    preRollTrackGuardUntil >
    Date.now()
  );

}


// Exact station/primary pairs only. No CMS schema change and no fallback
// to other stations, insecure transport, proxy or geographic workaround.
const radioStreamAlternatives = {
  "q10s": [
    "https://stream.qmusic.nl/10s/aac",
    "https://audio-streaming.qmusic.nl/Qmusic_nl_10s.mp3"
  ],
  "joenonstop": [
    "https://audio-streaming.joe.nl/Joe_nl_nonstop_high.aac",
    "https://stream.joe.nl/nonstop/mp3"
  ],
  "qchristmas": [
    "https://stream.qmusic.nl/thema/mp3",
    "https://stream.qmusic.nl/thema/aac"
  ],
  "qsummer": [
    "https://stream.qmusic.nl/thema/mp3",
    "https://stream.qmusic.nl/thema/aac"
  ],
  "qmusiclimburg": [
    "https://audio-streaming.qmusic.nl/Qmusic_qlmb.mp3",
    "https://icecast-qmusicnl-cdp.triple-it.nl/Qmusic_qlmb.mp3"
  ],
  "qfouteradio": [
    "https://streams.radio.dpgmedia.cloud/redirect/foute_radio_be/mp3",
    "https://streams.radio.dpgmedia.cloud/redirect/foute_radio_be/aac"
  ],
  "qallstars": [
    "https://streams.radio.dpgmedia.cloud/redirect/qbe_allstars/mp3",
    "https://streams.radio.dpgmedia.cloud/redirect/qbe_allstars/aac"
  ],
  "qmusicnl": [
    "https://stream.qmusic.nl/nederlandstalig/mp3",
    "https://stream.qmusic.nl/nederlandstalig/aac"
  ],
  "arrow": [
    "https://stream.player.arrow.nl/arrowcr",
    "https://stream.player.arrow.nl/arrow"
  ],
  "veronicarock": [
    "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR11.mp3",
    "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR11"
  ],
  "pinguinfiesta": [
    "https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R2292843_SC.mp3",
    "https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R2292843_SC"
  ]
};
function radioStationStreamUrls(station) {
  const sources=Object.hasOwn(radioStreamAlternatives,station?.id)?radioStreamAlternatives[station.id]:null;
  return sources && station.stream===sources[0] ? [...sources] : [station.stream];
}
function radioNextStream(station,current) {
  const sources=radioStationStreamUrls(station);
  const index=sources.indexOf(current);
  return sources[(index+1)%sources.length];
}

const MAX_RECONNECT_ATTEMPTS =
  5;


function cancelReconnect() {

  clearTimeout(
    reconnectTimer
  );


  reconnectTimer =
    null;

}


function scheduleReconnect(reason, delay = 900) {
  if (
    !playbackRequested || isCasting() || navigator.onLine === false ||
    reconnectTimer !== null || reconnectInFlight
  ) return;

  if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
    setRadioStatus("Verbinding verbroken · probeer opnieuw");
    return;
  }

  const stationIndex = currentIndex;
  const nextDelay = Math.max(
    delay,
    Math.min(20000, 900 * Math.pow(2, reconnectAttempts))
  );


  reconnectTimer = window.setTimeout(async () => {
    reconnectTimer = null;

    if (
      stationIndex !== currentIndex || !playbackRequested ||
      isCasting() || navigator.onLine === false || reconnectInFlight
    ) return;

    if (
      (reason === "stalled" || reason === "waiting") &&
      !audio.paused &&
      audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA
    ) {
      reconnectAttempts = 0;
      return;
    }

    reconnectInFlight = true;
    reconnectAttempts++;
    const token = ++playSequence;
    setRadioStatus("Opnieuw verbinden…");

    try {
      // Zelfde audio-element, nooit een tweede lokale stream.
      const station=stations[stationIndex];
      const nextStream=reason==="online" && radioStationStreamUrls(station).includes(audio.src)
        ? audio.src : radioNextStream(station,audio.src);
      audio.pause();
      audio.src = nextStream;
      audio.load();
      await audio.play();
    }
    catch (error) {
      if (token !== playSequence || !playbackRequested) return;

      if (error?.name === "NotAllowedError") {
        playbackRequested = false;
        setRadioStatus("Tik op afspelen om verder te luisteren");
        return;
      }
      if (error?.name === "AbortError") {
        return;
      }
    }
    finally {
      reconnectInFlight = false;
      if (
        token === playSequence && playbackRequested && audio.paused &&
        navigator.onLine !== false
      ) {
        if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
          scheduleReconnect("retry", 900);
        }
        else {
          setRadioStatus("Verbinding verbroken · probeer opnieuw");
        }
      }
    }
  }, nextDelay);
}


/* =========================================================
   AUDIO
   ========================================================= */

async function play() {
  // No implicit fallback playback via keyboard or media-session actions.
  if (radioAwaitingStation) return;
  if (readRadioPreference("radio-station-id") === null) {
    saveRadioPreference("radio-station-id", stations[currentIndex].id);
  }
  document.body.classList.remove("awaiting-first-play");
  playbackRequested = true;

  // Bestaande pre-roll beveiliging wordt ongewijzigd gebruikt.
  beginPreRollGuard();

  if (isCasting()) {
    if (
      castLoadedStationId !== stations[currentIndex].id ||
      !castPlayer.isMediaLoaded
    ) {
      await loadCurrentStationOnCast(true);
      return;
    }
    if (castPlayer.isPaused) castPlayerController.playOrPause();
    setRadioStatus("Cast · Live");
    return;
  }

  if (playInFlight) return playInFlight;
  if (!audio.paused) return;

  if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) reconnectAttempts = 0;
  cancelReconnect();  // Handmatige Play vervangt een geplande herstelpoging.

  const token = ++playSequence;
  setRadioStatus("Verbinden…");
  let started;
  try { started = audio.play(); }
  catch (error) { started = Promise.reject(error); }

  playInFlight = Promise.resolve(started)
    .catch((error) => {
      if (token !== playSequence || !playbackRequested) return;
      if (error?.name === "NotAllowedError") {
        playbackRequested = false;
        setRadioStatus("Tik op afspelen om verder te luisteren");
        return;
      }
      if (error?.name === "AbortError") {
        return;
      }
      setRadioStatus("Stream tijdelijk niet beschikbaar");
      scheduleReconnect("error", 1100);
    })
    .finally(() => {
      if (token === playSequence) playInFlight = null;
    });

  return playInFlight;
}


function pause(
  message =
    "Gepauzeerd"
) {

  playbackRequested = false;
  playSequence++;
  playInFlight = null;
  cancelReconnect();


  reconnectAttempts =
    0;


  if (
    isCasting()
  ) {

    if (
      castPlayer.isMediaLoaded &&
      !castPlayer.isPaused
    ) {

      castPlayerController
        .playOrPause();

    }


    setRadioStatus(typeof message === "string"
        ? `Cast · ${message}`
        : "Cast · Gepauzeerd");


    return;

  }


  audio.pause();


  setRadioStatus(typeof message === "string"
      ? message
      : "Gepauzeerd");

}


function togglePlay() {

  if (
    isPlaybackActive() || (!isCasting() && playInFlight)
  ) {

    pause();

  }

  else {

    play();

  }

}


playButton.addEventListener(
  "click",
  togglePlay
);


audio.addEventListener(
  "playing",
  () => {

    cancelReconnect();


    reconnectAttempts =
      0;


    setRadioPlayingPresentation(true);


    setRadioStatus("Live");


    activatePreRollTimer();


    updateBrowserIdentity();

  }
);


audio.addEventListener(
  "pause",
  () => {

    if (
      isCasting()
    ) {

      updatePlaybackUiFromCast();

      return;

    }


    setRadioPlayingPresentation(false);


    updateBrowserIdentity();

  }
);


audio.addEventListener(
  "waiting",
  () => {

    if (
      isCasting()
    ) {

      return;

    }


    if (
      playbackRequested
    ) {

      setRadioStatus("Bufferen…");
      scheduleReconnect("waiting", 11000);

    }

  }
);


audio.addEventListener(
  "stalled",
  () => {

    if (
      isCasting()
    ) {

      return;

    }


    if (
      playbackRequested
    ) {

      setRadioStatus("Stream buffert…");


      scheduleReconnect("stalled", 7000);

    }

  }
);


audio.addEventListener(
  "ended",
  () => {

    if (
      isCasting()
    ) {

      return;

    }


    if (
      playbackRequested
    ) {

      scheduleReconnect(
        "ended",
        600
      );

    }

  }
);


audio.addEventListener(
  "error",
  () => {

    if (
      radioAwaitingStation || isCasting()
    ) {

      return;

    }


    if (
      playbackRequested
    ) {

      setRadioStatus("Stream tijdelijk niet beschikbaar");


      scheduleReconnect(
        "error",
        800
      );


      return;

    }


    setRadioStatus("Stream tijdelijk niet beschikbaar");

  }
);


/* =========================================================
   MUTE / VOLUME
   ========================================================= */

function clampRadioVolume(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(1, Math.max(0, number)) : .75;
}

function saveLocalVolumePreferences() {
  saveRadioPreference("radio-volume", localVolume);
  saveRadioPreference("radio-muted", audio.muted);
}

function isCastEffectivelyMuted() {
  return Boolean(
    castPlayer &&
    (castPlayer.isMuted || clampRadioVolume(castPlayer.volumeLevel) === 0)
  );
}

function updateMuteUI() {
  const muted = isCasting() && castPlayer
    ? isCastEffectivelyMuted()
    : audio.muted || localVolume === 0;

  muteButton.classList.toggle("muted", muted);
  muteButton.setAttribute("aria-label",
    muted ? "Geluid inschakelen" : "Geluid dempen");
  muteButton.setAttribute("aria-pressed", String(muted));
}

function updateVolumeBar() {
  const casting = isCasting() && castPlayer;
  const level = casting
    ? clampRadioVolume(castPlayer.volumeLevel)
    : localVolume;

  volume.value = String(level);
  volume.style.setProperty("--volume", `${level * 100}%`);
  volume.setAttribute("aria-valuetext", Math.round(level * 100) + "%");
  document.getElementById("volumePercent").textContent = Math.round(level * 100) + "%";

  /* iOS Safari blokkeert lokale volumewijzigingen via HTMLMediaElement.volume.
     Toon geen schuif die niets doet. Chromecast-volume blijft wél regelbaar. */
  const nativeVolumeMode = iosNativeVolume && !casting;
  volumeSlider.hidden = nativeVolumeMode;
  volumeControlRow.classList.toggle("native-volume-mode", nativeVolumeMode);
}

muteButton.addEventListener("click", () => {
  if (isCasting() && castPlayer && castPlayerController) {
    if (isCastEffectivelyMuted()) {
      if (clampRadioVolume(castPlayer.volumeLevel) === 0) {
        castPlayer.volumeLevel = lastCastAudibleVolume;
        castPlayerController.setVolumeLevel();
      }
      if (castPlayer.isMuted) castPlayerController.muteOrUnmute();
    }
    else {
      castPlayerController.muteOrUnmute();
    }
    updateMuteUI();
    updateVolumeBar();
    return;
  }

  if (audio.muted || localVolume === 0) {
    if (localVolume === 0) {
      localVolume = lastLocalAudibleVolume;
      audio.volume = localVolume;
    }
    audio.muted = false;
  }
  else {
    audio.muted = true;
  }

  saveLocalVolumePreferences();
  updateMuteUI();
  updateVolumeBar();
});

volume.addEventListener("input", () => {
  const level = clampRadioVolume(volume.value);

  if (isCasting() && castPlayer && castPlayerController) {
    if (level > 0) {
      lastCastAudibleVolume = level;
      if (castPlayer.isMuted) castPlayerController.muteOrUnmute();
    }
    castPlayer.volumeLevel = level;
    castPlayerController.setVolumeLevel();
    updateMuteUI();
    updateVolumeBar();
    return;
  }

  /* Desktop/Android: daadwerkelijke volumeregeling.
     Bij 0% wordt ook de mute-status actief en opgeslagen. */
  localVolume = level;
  if (level > 0) lastLocalAudibleVolume = level;
  audio.volume = level;
  audio.muted = level === 0;

  saveLocalVolumePreferences();
  updateMuteUI();
  updateVolumeBar();
});

/* Ook wijzigingen vanuit apparaat-/browserbediening synchroniseren. */
audio.addEventListener("volumechange", () => {
  if (!isCasting()) {
    updateMuteUI();
    updateVolumeBar();
  }
});

updateMuteUI();
updateVolumeBar();

