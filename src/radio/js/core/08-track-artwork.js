/* =========================================================
   TRACK UI
   ========================================================= */

function resetWikipediaLinks() {

  for (
    const element
    of [
      trackArtist,
      trackTitle
    ]
  ) {

    element.removeAttribute(
      "href"
    );

    element.removeAttribute(
      "target"
    );

    element.removeAttribute(
      "rel"
    );

    element.removeAttribute(
      "title"
    );

    element.classList.remove(
      "has-wiki"
    );

  }

}


/* Alleen een zoeklink voor de reeds herkende track.
   Geen Spotify-API, extra metadata-verzoek of wijziging aan de providers. */
function updateSpotifyLink(artist, title) {
  if (!title) {
    spotifyTrackLink.hidden = true;
    spotifyTrackLink.removeAttribute("href");
    spotifyTrackLink.removeAttribute("aria-label");
    spotifyTrackLink.removeAttribute("title");
    return;
  }

  const search = [artist, title].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  const label = artist ? `${artist} – ${title}` : title;

  spotifyTrackLink.href =
    "https://open.spotify.com/search/" + encodeURIComponent(search);
  spotifyTrackLink.setAttribute("aria-label", "Zoek " + label + " op Spotify");
  spotifyTrackLink.title = "Zoek op Spotify";
  spotifyTrackLink.hidden = false;
}

/* Gebruik uitsluitend al bestaande trackgegevens voor drie zoeklinks. */
function updateOtherMusicLinks(artist, title) {
  const links = [
    [appleMusicTrackLink, "Apple Music", "https://music.apple.com/nl/search?term="],
    [deezerTrackLink, "Deezer", "https://www.deezer.com/search/"],
    [tidalTrackLink, "TIDAL", "https://tidal.com/search/tracks?q="]
  ];

  if (!title) {
    musicServiceLinks.hidden = true;
    for (const [link] of links) {
      link.hidden = true;
      link.removeAttribute("href");
      link.removeAttribute("aria-label");
      link.removeAttribute("title");
    }
    return;
  }

  const search = [artist, title].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  const label = artist ? `${artist} – ${title}` : title;
  const encoded = encodeURIComponent(search);

  for (const [link, service, searchUrl] of links) {
    link.href = searchUrl + encoded;
    link.setAttribute("aria-label", "Zoek " + label + " op " + service);
    link.title = "Zoek op " + service;
    link.hidden = false;
  }

  musicServiceLinks.hidden = false;
}

/* Accessible mobile disclosure; desktop uses the same direct links.
   Keep the menu open on unchanged polling updates and close on a new track. */
const musicServicesButton = document.getElementById("musicServicesButton");
const musicServicesMedia = matchMedia("(max-width: 760px)");
const musicServicesDesktopParent = musicServiceLinks.parentElement;
const musicServicesUtilities = document.querySelector(".control-row .utility-group");
const musicServicesUtilityLabel = musicServicesUtilities.getAttribute("aria-label");

function placeMusicServices() {
  const mobile = musicServicesMedia.matches &&
    document.documentElement.dataset.radioBrand === "radiodirect";
  const target = mobile ? musicServicesUtilities : musicServicesDesktopParent;
  if (musicServiceLinks.parentElement !== target) {
    closeMusicServices();
    target.append(musicServiceLinks);
  }
  musicServicesUtilities.setAttribute("aria-label", mobile
    ? "Casten, slaaptimer en muziekdiensten" : musicServicesUtilityLabel);
}

function closeMusicServices(restoreFocus = false) {
  const wasOpen = musicServicesButton.getAttribute("aria-expanded") === "true";
  musicServicesButton.setAttribute("aria-expanded", "false");
  if (wasOpen && restoreFocus && musicServicesButton.getClientRects().length) {
    musicServicesButton.focus();
  }
}

musicServicesButton.addEventListener("click", () => {
  const open = musicServicesButton.getAttribute("aria-expanded") === "true";
  musicServicesButton.setAttribute("aria-expanded", String(!open));
});
document.addEventListener("pointerdown", event => {
  if (!musicServiceLinks.contains(event.target)) closeMusicServices();
});
musicServiceLinks.addEventListener("focusout", event => {
  // Safari may report null when a pointer activates a link without focusing it.
  // Outside pointer presses already close the disclosure independently.
  if (event.relatedTarget && !musicServiceLinks.contains(event.relatedTarget)) closeMusicServices();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && musicServicesButton.getAttribute("aria-expanded") === "true") {
    event.preventDefault();
    closeMusicServices(true);
  }
});
musicServiceLinks.addEventListener("click", event => {
  if (event.target.closest(".music-service-link")) closeMusicServices(true);
});
musicServicesMedia.addEventListener("change", placeMusicServices);
placeMusicServices();
for (const toggle of [musicServicesToggle, trackInfoToggle]) {
  toggle.addEventListener("change", () => closeMusicServices());
}

function updateMusicServiceLinks(artist, title) {
  if (!title || currentTrack.artist !== artist || currentTrack.title !== title) closeMusicServices();
  updateSpotifyLink(artist, title);
  updateOtherMusicLinks(artist, title);
}


/* =========================================================
   OPTIONAL ALBUM / ARTIST BACKGROUND
   =========================================================
   Alleen een consument van reeds herkende artist/title; geen invloed
   op de bevroren metadataproviders, stale-checks of verversingscyclus.
*/
const playerAmbientArt = document.getElementById("playerAmbientArt");
const artworkCache = new Map();
let artworkGeneration = 0;
let artworkRequest = null;
let artworkPreload = null;
let artworkCurrentKey = null;
let artworkRetryAt = 0;

function rememberArtworkMiss(key, ttl) {
  const expires = Date.now() + ttl;
  artworkCache.set(key, {result: null, expires});
  artworkRetryAt = expires;
  if (artworkCache.size > 80) artworkCache.delete(artworkCache.keys().next().value);
}

function clearTrackArtwork() {
  artworkCurrentKey = null;
  artworkRetryAt = 0;
  artworkGeneration++;
  if (artworkRequest) {
    artworkRequest.abort();
    artworkRequest = null;
  }
  if (artworkPreload) {
    artworkPreload.onload = null;
    artworkPreload.onerror = null;
    artworkPreload = null;
  }
  stationArtwork.classList.remove("has-track-artwork");
  trackArtworkBackground.removeAttribute("src");
  playerAmbientArt.removeAttribute("src");
  artworkCredit.hidden = true;
  artworkCredit.removeAttribute("href");
  artworkCredit.textContent = "";
}

function localArtworkUrl(value) {
  if (typeof value !== "string") return null;
  const url = new URL(value, location.origin);
  return url.origin === location.origin && url.pathname === "/radio-artwork-image.php" &&
    /^\?id=[a-f0-9]{64}$/.test(url.search) && !url.hash ? url.href : null;
}

function safeArtworkResult(data) {
  if (!data || typeof data.image !== "string") return null;
  try {
    const image = localArtworkUrl(data.image);
    if (!image) return null;
    const creditUri = new URL(data.creditUrl);
    if (
      creditUri.protocol !== "https:" ||
      !["musicbrainz.org", "commons.wikimedia.org"].includes(creditUri.hostname)
    ) return null;
    return {
      image,
      imageFallback: localArtworkUrl(data.imageFallback),
      creditUrl: creditUri.href,
      kind: data.kind === "artist" ? "artist" : "album",
      creditLabel: data.kind === "artist" && typeof data.creditLabel === "string"
        ? data.creditLabel.slice(0, 180)
        : ""
    };
  } catch {
    return null;
  }
}

async function loadArtistPhotoAfterCoverFailure(generation, artist, title, key) {
  if (generation !== artworkGeneration || !albumArtEnabled || !artistPhotoEnabled || !artist || !title) return;
  const controller = new AbortController();
  artworkRequest = controller;
  try {
    // The cover was listed by CAA but cannot actually be displayed. Do not
    // repeat the MusicBrainz lookup; retrieve only the licensed artist photo.
    const url = "/radio-artwork.php?" +
      new URLSearchParams({artist, title, fallback: "artist"});
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {"Accept": "application/json"},
      cache: "no-store"
    });
    if (!response.ok) {
      if (generation === artworkGeneration) rememberArtworkMiss(key, 60000);
      return;
    }
    const data = await response.json();
    if (generation !== artworkGeneration || !albumArtEnabled || !artistPhotoEnabled) return;
    const photo = safeArtworkResult(data);
    if (!photo || photo.kind !== "artist" ||
        new URL(photo.creditUrl).hostname !== "commons.wikimedia.org" ||
        !photo.creditLabel.startsWith("Foto: ")) {
      rememberArtworkMiss(key, 60000);
      return;
    }
    artworkCache.set(key, {
      result: photo,
      expires: Date.now() + 30 * 60000
    });
    showTrackArtwork(photo, generation, artist, title, key);
  } catch {
    if (generation === artworkGeneration) {
      rememberArtworkMiss(key, 60000);
    }
  } finally {
    if (artworkRequest === controller) artworkRequest = null;
  }
}

function showTrackArtwork(result, generation, artist, title, key) {
  if (generation !== artworkGeneration || !result) return;
  if (result.kind === "artist" && !artistPhotoEnabled) return;
  const preload = new Image();
  artworkPreload = preload;
  preload.referrerPolicy = "no-referrer";
  preload.onload = () => {
    if (generation !== artworkGeneration || artworkPreload !== preload) return;
    if (result.kind === "artist" && !artistPhotoEnabled) {
      artworkPreload = null;
      return;
    }
    artworkPreload = null;
    const displayedSource = preload.currentSrc || result.image;
    trackArtworkBackground.src = displayedSource;
    playerAmbientArt.src = displayedSource;
    if (result.kind === "artist") {
      // Vrij gelicentieerde artiestenfoto: herkomst en licentie blijven zichtbaar.
      artworkCredit.href = result.creditUrl;
      artworkCredit.textContent = result.creditLabel;
      artworkCredit.title = "Fotograaf, licentie en afbeeldingsbron bekijken";
      artworkCredit.hidden = false;
    } else {
      // Cover Art Archive is geen verplichte badge over de albumhoes.
      artworkCredit.hidden = true;
      artworkCredit.removeAttribute("href");
      artworkCredit.textContent = "";
    }
    stationArtwork.classList.add("has-track-artwork");
  };
  preload.onerror = () => {
    if (generation !== artworkGeneration || artworkPreload !== preload) return;
    if (result.imageFallback && !preload.datasetArtworkFallback) {
      preload.datasetArtworkFallback = true;
      preload.src = result.imageFallback;
      return;
    }
    artworkPreload = null;
    if (result.kind === "album" && artist && title && key && albumArtEnabled && artistPhotoEnabled) {
      void loadArtistPhotoAfterCoverFailure(generation, artist, title, key);
    } else if (key) {
      // The image endpoint itself can fail transiently (60s server cooldown).
      rememberArtworkMiss(key, 60000);
    }
    // Geen geldige artiestenfoto? Bewaar de bestaande stationsachtergrond.
  };
  preload.src = result.image;
}

async function updateTrackArtwork(artist, title) {
  clearTrackArtwork();
  if (!albumArtEnabled || !artist || !title) return;
  const generation = artworkGeneration;
  const key = [artist, title].join(" | ").toLocaleLowerCase();
  artworkCurrentKey = key;
  const existing = artworkCache.get(key);
  if (existing && existing.expires > Date.now()) {
    if (!existing.result) artworkRetryAt = existing.expires;
    showTrackArtwork(existing.result, generation, artist, title, key);
    return;
  }

  const controller = new AbortController();
  artworkRequest = controller;
  try {
    const url = "/radio-artwork.php?" + new URLSearchParams({artist, title});
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {"Accept": "application/json"},
      cache: "no-store"
    });
    if (!response.ok) {
      if (generation === artworkGeneration) rememberArtworkMiss(key, 30000);
      return;
    }
    const data = await response.json();
    if (generation !== artworkGeneration) return;
    const result = safeArtworkResult(data);
    if (!result) {
      rememberArtworkMiss(key, data.status === "not_found" ? 45 * 60000 : 30000);
      return;
    }
    artworkCache.set(key, {
      result,
      expires: Date.now() + (result.kind === "artist" ? 30 * 60000 : 24 * 3600000)
    });
    if (artworkCache.size > 80) {
      artworkCache.delete(artworkCache.keys().next().value);
    }
    showTrackArtwork(result, generation, artist, title, key);
  } catch {
    // Externe service niet bereikbaar: speler en huidige stationskleur blijven werken.
    if (generation === artworkGeneration) rememberArtworkMiss(key, 30000);
  } finally {
    if (artworkRequest === controller) artworkRequest = null;
  }
}

/* Alleen artiestenfoto's uitschakelen; albumhoezen en bestaande herkenning blijven werken. */
function setArtistPhotoEnabled(enabled) {
  artistPhotoEnabled = Boolean(enabled);
  artistPhotoToggle.checked = artistPhotoEnabled;
  saveRadioPreference("radio-artist-photo-visible", artistPhotoEnabled);

  if (!albumArtEnabled || isContentSuppressed() ||
      !currentTrack.artist || !currentTrack.title) {
    if (!artistPhotoEnabled && !artworkCredit.hidden) clearTrackArtwork();
    return;
  }
  // Een huidige albumhoes niet opnieuw laden; bij een artiestenfoto
  // of bij herinschakeling zonder afbeelding de bestaande cache hergebruiken.
  const showingArtistPhoto = !artworkCredit.hidden;
  const artworkVisible = stationArtwork.classList.contains("has-track-artwork");
  if ((!artistPhotoEnabled && showingArtistPhoto) ||
      (artistPhotoEnabled && !artworkVisible)) {
    void updateTrackArtwork(currentTrack.artist, currentTrack.title);
  }
}

/* Deze keuze beïnvloedt uitsluitend de achtergrond, nooit metadata of audio. */
function setAlbumArtEnabled(enabled) {
  albumArtEnabled = Boolean(enabled);
  albumArtToggle.checked = albumArtEnabled;
  saveRadioPreference("radio-albumart-visible", albumArtEnabled);
  if (!albumArtEnabled) {
    clearTrackArtwork();
  } else if (
    !trackInfo.hidden &&
    !isContentSuppressed() &&
    currentTrack.artist &&
    currentTrack.title
  ) {
    updateTrackArtwork(currentTrack.artist, currentTrack.title);
  }
}

albumArtToggle.addEventListener("change", () => {
  setAlbumArtEnabled(albumArtToggle.checked);
});

function setTrackLoading() {

  clearTrackArtwork();

  invalidateWikipediaRequests();

  resetWikipediaLinks();
  updateMusicServiceLinks("", "");



  trackInfo.hidden =
    true;


  trackArtist.textContent =
    "";


  trackTitle.textContent =
    "";

}


function clearTrack() {

  clearTrackArtwork();

  invalidateWikipediaRequests();

  resetWikipediaLinks();
  updateMusicServiceLinks("", "");



  currentTrack = {
    artist: "",
    title: ""
  };


  currentTrackUpdatedAt =
    0;


  trackArtist.textContent =
    "";


  trackTitle.textContent =
    "";


  trackInfo.hidden =
    true;


  updateMediaSession();

}


function setTrack(
  artist,
  title
) {

  if (
    isContentSuppressed()
  ) {

    clearTrack();

    return true;

  }


  artist =
    cleanText(
      artist
    );


  title =
    cleanText(
      title
    );


  if (!title) {

    return false;

  }


  currentTrackUpdatedAt =
    Date.now();

  updateMusicServiceLinks(artist, title);

  if (
    currentTrack.artist === artist &&
    currentTrack.title === title
  ) {

    // Na het wissen van de track-UI kan dezelfde track terugkomen.
    // Herstel dan de optionele hoes zonder de metadata opnieuw op te vragen.
    if (albumArtEnabled && artist && title && !artworkRequest && !artworkPreload &&
        (!artworkCurrentKey || (artworkRetryAt > 0 && Date.now() >= artworkRetryAt))) {
      updateTrackArtwork(artist, title);
    }

    trackInfo.hidden =
      false;


    return true;

  }


  currentTrack = {
    artist,
    title
  };

  updateTrackArtwork(artist, title);

  trackInfo.className =
    artist
      ? "track"
      : "track single";


  trackArtist.textContent =
    artist;


  trackTitle.textContent =
    title;


  trackInfo.hidden =
    false;


  resetWikipediaLinks();


  updateWikipediaLinks(
    artist,
    title
  );


  updateMediaSession();


  return true;

}


/* =========================================================
   PROGRAM UI
   ========================================================= */

function clearProgram() {

  currentProgram =
    "";


  currentProgramUpdatedAt =
    0;


  programTitle.textContent =
    "";


  programTitle.hidden =
    true;


  updateMediaSession();

}


function isInvalidProgram(
  value
) {

  const text =
    cleanText(
      value
    );


  if (!text) {
    return true;
  }


  return [

    /^pagina onbeschikbaar$/i,
    /^deze pagina kon niet geladen worden$/i,

    /^live$/i,
    /^nu live$/i,
    /^kijk live$/i,
    /^luister live$/i,

    /^playlist$/i,
    /^programmering$/i,
    /^programma's$/i,
    /^programma’s$/i,

    /^nieuws$/i,
    /^contact$/i,

    /^volume$/i,

    /^\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}/i

  ]
  .some(
    regex =>
      regex.test(
        text
      )
  );

}


function setProgram(
  value
) {

  const text =
    cleanText(
      value
    );


  if (
    !text ||
    isInvalidProgram(text) ||
    isContentSuppressed()
  ) {

    clearProgram();

    return false;

  }


  currentProgram =
    text;


  currentProgramUpdatedAt =
    Date.now();


  programTitle.textContent =
    text;


  programTitle.hidden =
    false;


  updateMediaSession();


  return true;

}


