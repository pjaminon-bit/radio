
(() => {

  /*
   * =========================================================
   * COMPACTE STICKY MINIPLAYER
   * =========================================================
   *
   * Dit script haalt zelf GEEN metadata op.
   *
   * Het spiegelt uitsluitend informatie die
   * de bestaande hoofdplayer reeds in de DOM
   * heeft gezet.
   *
   * Daardoor hoeven refreshMetadata(),
   * refreshProgram(), setTrack(), providers,
   * stale checks en pre-roll-logica niet te
   * worden aangepast.
   */

  const largePlayer =
    document.querySelector(
      ".player"
    );


  const miniPlayer =
    document.getElementById(
      "miniPlayer"
    );


  const miniPlayerMain =
    document.getElementById(
      "miniPlayerMain"
    );


  const miniPlayerLogo =
    document.getElementById(
      "miniPlayerLogo"
    );


  const miniPlayerMark =
    document.getElementById(
      "miniPlayerMark"
    );


  const miniPlayerStation =
    document.getElementById(
      "miniPlayerStation"
    );


  const miniPlayerMeta =
    document.getElementById(
      "miniPlayerMeta"
    );


  const miniPrevious =
    document.getElementById(
      "miniPrevious"
    );


  const miniPlay =
    document.getElementById(
      "miniPlay"
    );


  const miniNext =
    document.getElementById(
      "miniNext"
    );


  const sourceStationTitle =
    document.getElementById(
      "stationTitle"
    );


  const sourceProgramTitle =
    document.getElementById(
      "programTitle"
    );


  const sourceTrackInfo =
    document.getElementById(
      "trackInfo"
    );


  const sourceTrackArtist =
    document.getElementById(
      "trackArtist"
    );


  const sourceTrackTitle =
    document.getElementById(
      "trackTitle"
    );


  const sourceMainLogo =
    document.getElementById(
      "mainStationLogo"
    );


  const sourceStationMark =
    document.getElementById(
      "stationMark"
    );


  if (
    !largePlayer ||
    !miniPlayer
  ) {

    return;

  }


  function textOf(
    element
  ) {

    return (
      element
        ?.textContent ||
      ""
    )
    .replace(
      /\s+/g,
      " "
    )
    .trim();

  }


  // Mirror the currently displayed album cover only. Artist photos keep
  // their existing visible attribution in the main player, not the miniplayer.
  const miniArtwork = document.getElementById("miniPlayerArtwork");
  const sourceArtwork = document.getElementById("stationArtwork");
  const sourceCover = document.getElementById("trackArtworkBackground");
  const sourceCredit = document.getElementById("artworkCredit");

  function currentAlbumCover() {
    return sourceArtwork.classList.contains("has-track-artwork") && sourceCredit.hidden
      ? sourceCover.getAttribute("src") : null;
  }

  function syncMiniArtwork() {
    const src = currentAlbumCover();
    if (!src) {
      miniArtwork.hidden = true;
      miniArtwork.removeAttribute("src");
      return;
    }
    if (miniArtwork.getAttribute("src") !== src) {
      miniArtwork.hidden = true;
      miniArtwork.src = src;
    }
    if (miniArtwork.complete && miniArtwork.naturalWidth > 0) {
      miniArtwork.hidden = false;
    }
  }

  miniArtwork.addEventListener("load", () => {
    miniArtwork.hidden = miniArtwork.getAttribute("src") !== currentAlbumCover() ||
      miniArtwork.naturalWidth === 0;
  });
  miniArtwork.addEventListener("error", () => {
    miniArtwork.hidden = true;
  });

  function syncMiniLogo() {

    const src =
      sourceMainLogo
        ?.getAttribute(
          "src"
        ) ||
      "";


    const sourceLogoVisible =
      Boolean(
        src &&
        sourceMainLogo
          ?.style
          ?.display !==
          "none"
      );


    if (
      sourceLogoVisible
    ) {

      miniPlayerLogo.hidden =
        false;


      miniPlayerMark.hidden =
        true;


      if (
        miniPlayerLogo
          .getAttribute(
            "src"
          ) !==
        src
      ) {

        miniPlayerLogo.src =
          src;

      }


      return;

    }


    miniPlayerLogo.hidden =
      true;


    miniPlayerMark.hidden =
      false;


    miniPlayerMark.textContent =
      textOf(
        sourceStationMark
      );

  }


  function syncMiniPlayer() {

    miniPlayerStation.textContent =
      textOf(
        sourceStationTitle
      ) ||
      "radio.";


    let meta =
      "";


    /*
     * Gebruik alleen trackinformatie
     * wanneer de bestaande track-UI
     * deze daadwerkelijk toont.
     */

    if (
      document.documentElement.dataset.trackInfoVisible !== "false" &&
      sourceTrackInfo &&
      !sourceTrackInfo.hidden
    ) {

      const artist =
        textOf(
          sourceTrackArtist
        );


      const title =
        textOf(
          sourceTrackTitle
        );


      if (title) {

        meta =
          artist
            ? `${artist} · ${title}`
            : title;

      }

    }


    /*
     * Als de hoofdplayer geen track
     * toont, spiegel dan eventueel het
     * bestaande programma.
     */

    if (
      !meta &&
      document.documentElement.dataset.programInfoVisible !== "false" &&
      sourceProgramTitle &&
      !sourceProgramTitle.hidden
    ) {

      meta =
        textOf(
          sourceProgramTitle
        );

    }


    miniPlayerMeta.textContent =
      meta ||
      "Live radio";


    syncMiniLogo();
    syncMiniArtwork();


    const playing =
      document.body
        .classList
        .contains(
          "is-playing"
        );


    miniPlay.setAttribute(
      "aria-label",
      playing
        ? "Pauzeren"
        : "Afspelen"
    );

  }


  miniPlayerLogo.addEventListener(
    "error",
    () => {

      miniPlayerLogo.hidden =
        true;


      miniPlayerMark.hidden =
        false;


      miniPlayerMark.textContent =
        textOf(
          sourceStationMark
        );

    }
  );


  /*
   * Klik op logo/tekst:
   * soepel terug naar de grote player.
   */

  miniPlayerMain.addEventListener(
    "click",
    () => {

      const reducedMotion =
        document.documentElement.dataset.animationsVisible === "false" ||
        window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        )
        .matches;


      largePlayer.scrollIntoView({
        behavior:
          reducedMotion
            ? "auto"
            : "smooth",

        block:
          "start"
      });

    }
  );


  /*
   * Hergebruik de bestaande bediening.
   */

  miniPlay.addEventListener(
    "click",
    () => {

      togglePlay();

    }
  );


  miniPrevious.addEventListener(
    "click",
    () => {

      previousStation();

    }
  );


  miniNext.addEventListener(
    "click",
    () => {

      nextStation();

    }
  );


  /*
   * De miniplayer verschijnt pas zodra de grote player uit beeld is,
   * en alleen als de opgeslagen gebruikersvoorkeur dat toestaat.
   */
  let largePlayerVisible = true;
  function applyMiniPlayerVisibility() {
    const visible = !radioAwaitingStation && !largePlayerVisible &&
      document.documentElement.dataset.miniPlayerVisible !== "false";

    document.body.classList.toggle("mini-player-visible", visible);
    miniPlayer.setAttribute("aria-hidden", String(!visible));
    miniPlayer.inert = !visible;
    if (visible) syncMiniPlayer();
  }

  const playerObserver =
    new IntersectionObserver(
      entries => {

        const entry =
          entries[0];


        if (!entry) {

          return;

        }


        largePlayerVisible = entry.isIntersecting;
        applyMiniPlayerVisibility();

      },
      {
        threshold:
          .01
      }
    );


  playerObserver.observe(
    largePlayer
  );

  // Presentation only: an offscreen artwork does not need to animate its
  // buffering ring. Do not tie this to the optional miniplayer preference.
  // Keep the flag on the root so artwork mutations don't resync the mini UI.
  const artworkObserver = new IntersectionObserver(([entry]) => {
    if (entry) document.documentElement.dataset.radioArtworkOffscreen =
      String(!entry.isIntersecting);
  }, {threshold: 0});
  artworkObserver.observe(sourceArtwork);


  /*
   * MutationObserver kijkt uitsluitend
   * naar de reeds bestaande zichtbare
   * player-UI.
   *
   * Er worden geen metadatafuncties
   * aangeroepen.
   */

  const contentObserver =
    new MutationObserver(
      syncMiniPlayer
    );


  [
    sourceStationTitle,
    sourceProgramTitle,
    sourceTrackInfo,
    sourceTrackArtist,
    sourceTrackTitle,
    sourceMainLogo,
    sourceStationMark,
    sourceArtwork,
    sourceCredit
  ]
  .filter(Boolean)
  .forEach(
    element => {

      contentObserver.observe(
        element,
        {
          attributes:
            true,

          childList:
            true,

          characterData:
            true,

          subtree:
            true
        }
      );

    }
  );


  /*
   * De bestaande player zet is-playing
   * op body. Door alleen die klasse te
   * observeren blijft play/pauze in de
   * miniplayer synchroon.
   */

  contentObserver.observe(
    document.body,
    {
      attributes:
        true,

      attributeFilter: [
        "class"
      ]
    }
  );

  // Instellingen direct spiegelen zonder de track- of programmabron te wijzigen.
  const settingsObserver = new MutationObserver(() => {
    applyMiniPlayerVisibility();
    syncMiniPlayer();
  });
  settingsObserver.observe(
    document.documentElement,
    {
      attributes: true,
      attributeFilter: [
        "data-track-info-visible",
        "data-program-info-visible",
        "data-mini-player-visible",
        "data-radio-awaiting-station"
      ]
    }
  );


  syncMiniPlayer();

})();
