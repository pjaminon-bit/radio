/* =========================================================
   TRACK SPLIT
   ========================================================= */

function splitTrack(
  value
) {

  const text =
    cleanText(
      value
    );


  if (!text) {

    return null;

  }


  const separators = [
    " - ",
    " – ",
    " — ",
    " | "
  ];


  for (
    const separator
    of separators
  ) {

    const position =
      text.indexOf(
        separator
      );


    if (
      position <= 0
    ) {

      continue;

    }


    const artist =
      cleanText(
        text.slice(
          0,
          position
        )
      );


    const title =
      cleanText(
        text.slice(
          position +
          separator.length
        )
      );


    if (
      artist &&
      title
    ) {

      return {
        artist,
        title
      };

    }

  }


  return null;

}


/* =========================================================
   STATION NOISE
   ========================================================= */

function isStationNoise(
  value,
  station
) {

  const text =
    cleanText(
      value
    )
    .toLowerCase();


  if (!text) {

    return true;

  }


  for (
    const noise
    of station.noise || []
  ) {

    const lowered =
      noise.toLowerCase();


    if (
      text === lowered ||
      text.startsWith(
        lowered +
        " - "
      )
    ) {

      return true;

    }

  }


  return false;

}


function isHardNoTrack(
  value
) {

  const text =
    cleanText(
      value
    );


  if (!text) {

    return true;

  }


  return (
    /^(ad break|ad start|commercial break|dynamic break)/i
      .test(text) ||

    /\breclame\b/i
      .test(text) ||

    /\bnieuws\b/i
      .test(text)
  );

}


/* =========================================================
   NPO MINIPLAYER
   ========================================================= */

const npoMiniCache =
  new Map();


async function getNpoMiniData(
  provider,
  signal
) {

  const channel =
    provider.channel;


  if (!channel) {

    return null;

  }


  const cached =
    npoMiniCache.get(
      channel
    );


  if (
    cached &&
    Date.now() -
      cached.at <
      10000
  ) {

    return cached.data;

  }


  const data =
    await fetchJsonSmart(
      "https://www.nporadio2.nl/api/miniplayer/info?channel=" +
      encodeURIComponent(
        channel
      ),
      signal
    );


  if (signal?.aborted) throw new DOMException("Request superseded", "AbortError");
  npoMiniCache.set(
    channel,
    {
      at:
        Date.now(),

      data
    }
  );


  return data;

}


function parseNpoLocalDate(
  value
) {

  const text =
    cleanText(
      value
    );


  if (!text) {

    return 0;

  }


  const parsed =
    Date.parse(
      text.replace(
        " ",
        "T"
      )
    );


  return Number.isFinite(parsed)
    ? parsed
    : 0;

}


async function getNpoMiniMetadata(
  provider,
  signal
) {

  const response =
    await getNpoMiniData(
      provider,
      signal
    );


  const track =
    response
      ?.data
      ?.radioTrackPlays
      ?.data
      ?.[0];


  if (!track) {

    return {
      noTrack: true
    };

  }


  const from =
    parseNpoLocalDate(
      track.from
    );


  const until =
    parseNpoLocalDate(
      track.until
    );


  const now =
    Date.now();


  if (
    from &&
    until &&
    (
      now < from - 5000 ||
      now > until + 7000
    )
  ) {

    return {
      noTrack: true
    };

  }


  const artist =
    cleanText(
      track.artist
    );


  const title =
    cleanText(
      track.song
    );


  if (
    !artist ||
    !title
  ) {

    return {
      noTrack: true
    };

  }


  return {
    artist,
    title
  };

}


async function getNpoMiniProgram(
  provider,
  station,
  signal
) {

  const response =
    await getNpoMiniData(
      provider,
      signal
    );


  const broadcast =
    response
      ?.data
      ?.radioBroadcasts
      ?.data
      ?.[0];


  return cleanProgramValue(
    broadcast?.name,
    station
  );

}


/* =========================================================
   DPG TRACKS
   ========================================================= */

async function getDpgMetadata(
  provider,
  signal
) {

  const data =
    await fetchJsonSmart(
      provider.url,
      signal
    );


  const track =
    data
      ?.played_tracks
      ?.[0];


  if (!track) {

    return null;

  }


  const title =
    cleanText(
      track.title
    );


  const artist =
    cleanText(
      track.artist?.name
    );


  if (
    !title ||
    !artist
  ) {

    return {
      noTrack: true
    };

  }


  const start =
    Date.parse(
      track.played_at ||
      ""
    );


  const duration =
    Number(
      track.duration
    ) * 1000;


  if (
    Number.isFinite(start) &&
    Number.isFinite(duration) &&
    duration > 0
  ) {

    const now =
      Date.now();


    if (
      now <
        start - 5000 ||
      now >
        start +
        duration +
        15000
    ) {

      return {
        noTrack: true
      };

    }

  }


  return {
    artist,
    title
  };

}


/* =========================================================
   ARROW TRACKS
   ========================================================= */

async function getArrowMetadata(
  provider,
  signal
) {

  const source=provider.url==="https://player.arrow.nl/index.php?c=Arrow%20Classic%20Rock"
    ? "/radio-provider.php?station=arrow" : provider.url;
  let data,primaryError;
  const fixed=source!==provider.url;
  try {
    data=await (fixed?fetchLocalProviderJson(source,signal):fetchJsonSmart(source,signal));
    if (data?.error) throw new Error("Track source unavailable");
  } catch (error) {
    if (signal?.aborted || !fixed || [401,403,429].includes(error?.status)) throw error;
    primaryError=error;
  }
  if (fixed && (primaryError || !cleanText(data?.artist) || !cleanText(data?.title))) {
    try {
      data=await fetchLocalProviderJson("/be-nowplaying.php?station=arrow",signal);
      if (data?.error) throw new Error("Track source unavailable");
      if (data?.noTrack) return {noTrack:true};
    } catch (error) {
      if (signal?.aborted || primaryError || [401,403,429].includes(error?.status)) throw error;
      return null; // primary explicitly returned no current track, not fake recovery
    }
  }


  const artist =
    cleanText(
      data?.artist
    );


  const title =
    cleanText(
      data?.title
    );


  if (
    !artist ||
    !title
  ) {

    return null;

  }


  const generic =
    artist.toLowerCase() ===
      "arrow classic rock" &&
    /^(radio|live)$/i.test(
      title
    );


  if (generic) {

    return {
      noTrack: true
    };

  }


  return {
    artist,
    title
  };

}


/* =========================================================
   BELGIAN METADATA
   ========================================================= */

const BELGIAN_METADATA_ENDPOINT =
  "/be-nowplaying.php";


async function getBelgianMetadata(
  provider,
  signal
) {

  if (
    !provider?.station
  ) {

    return null;

  }


  const url =
    BELGIAN_METADATA_ENDPOINT +
    "?station=" +
    encodeURIComponent(
      provider.station
    );


  const data =
    await fetchLocalProviderJson(
      url,
      signal
    );


  if (
    !data ||
    data.error
  ) {

    return null;

  }


  const program =
    cleanText(
      data.program
    );


  const image =
    cleanText(
      data.image
    );


  if (
    data.noTrack
  ) {

    return {
      noTrack: true,
      program,
      image
    };

  }


  const artist =
    cleanText(
      data.artist
    );


  const title =
    cleanText(
      data.title
    );


  if (
    !artist ||
    !title
  ) {

    return {
      noTrack: true,
      program,
      image
    };

  }


  return {
    artist,
    title,
    program,
    image
  };

}


/* =========================================================
   TRITON HELPERS
   ========================================================= */

function parseEpochMilliseconds(
  value
) {

  const number =
    Number(
      String(value || "")
        .trim()
    );


  if (
    !Number.isFinite(number)
  ) {

    return 0;

  }


  return (
    number >
    100000000000
  )
    ? number
    : number * 1000;

}


function parseDurationMilliseconds(
  value
) {

  const number =
    Number(
      String(value || "")
        .trim()
    );


  if (
    !Number.isFinite(number) ||
    number <= 0
  ) {

    return 0;

  }


  return (
    number < 1000
  )
    ? number * 1000
    : number;

}


/* =========================================================
   538 TRITON
   ========================================================= */

async function getTritonMetadata(
  provider,
  signal
) {

  const url =
    "https://np.tritondigital.com/public/nowplaying" +
    "?mountName=" +
    encodeURIComponent(
      provider.mount
    ) +
    "&numberToFetch=8";


  const xml =
    await fetchTextDirect(
      url +
      "&rnd=" +
      Date.now(),
      signal
    );


  const doc =
    new DOMParser()
      .parseFromString(
        xml,
        "application/xml"
      );


  if (
    doc.querySelector(
      "parsererror"
    )
  ) {

    return null;

  }


  const block =
    doc.querySelector(
      "nowplaying-info"
    );


  if (!block) {

    return null;

  }


  const props =
    [
      ...block.querySelectorAll(
        "property"
      )
    ]
    .map(
      property =>
        cleanText(
          property.textContent
        )
    );


  if (
    !props.length
  ) {

    return null;

  }


  const type =
    (
      props[0] ||
      ""
    )
    .toLowerCase();


  const duration =
    parseDurationMilliseconds(
      props[1]
    );


  const start =
    parseEpochMilliseconds(
      props[2]
    );


  const title =
    cleanText(
      props[3]
    );


  const artist =
    cleanText(
      props[4]
    );


  if (
    /break|advert|commercial|spot|promo/
      .test(type)
  ) {

    return {
      noTrack: true
    };

  }


  if (
    start &&
    duration
  ) {

    const now =
      Date.now();


    const end =
      start +
      duration;


    if (
      now <
        start - 5000 ||
      now >
        end + 5000
    ) {

      return {
        noTrack: true
      };

    }

  }


  if (
    !artist ||
    !title ||
    artist.toLowerCase() ===
      "null" ||
    title.toLowerCase() ===
      "null"
  ) {

    return {
      noTrack: true
    };

  }


  return {
    artist,
    title
  };

}


/* =========================================================
   SKY RADIO DIRECT TRITON
   ========================================================= */

async function getTritonTrackMetadata(
  provider,
  signal
) {

  /*
   * Rechtstreeks naar de publieke
   * Triton endpoint.
   */

  const url =
    "https://np.tritondigital.com/public/nowplaying" +
    "?mountName=" +
    encodeURIComponent(
      provider.mount
    ) +
    "&numberToFetch=2" +
    "&eventType=track" +
    "&rnd=" +
    Date.now();


  const xml =
    await fetchTextDirect(
      url,
      signal
    );


  const doc =
    new DOMParser()
      .parseFromString(
        xml,
        "application/xml"
      );


  if (
    doc.querySelector(
      "parsererror"
    )
  ) {

    return null;

  }


  const block =
    doc.querySelector(
      "nowplaying-info"
    );


  if (!block) {

    return {
      noTrack: true
    };

  }


  /*
   * SKYRADIO eventType=track:
   *
   * 0 = duur (ms)
   * 1 = starttijd epoch (ms)
   * 2 = titel
   * 3 = artiest
   * 4 = ISRC
   */

  const props =
    [
      ...block.querySelectorAll(
        "property"
      )
    ]
    .map(
      property =>
        cleanText(
          property.textContent
        )
    );


  if (
    props.length < 4
  ) {

    return {
      noTrack: true
    };

  }


  const duration =
    parseDurationMilliseconds(
      props[0]
    );


  const start =
    parseEpochMilliseconds(
      props[1]
    );


  const title =
    cleanText(
      props[2]
    );


  // Radio Decibel includes a provider track code before the artist.
  // Its fifth field is not an ISRC in this observed payload layout.
  const decibelCode = provider.mount === "RADIODECIBEL" &&
    /^[a-z]{0,3}\d{4,8}$/i.test(props[3]);
  const artist =
    cleanText(
      decibelCode ? props[4] : props[3]
    );

  const placeholder = value =>
    /^(?:\[?unknown\]?|null|undefined|\{[^{}]+\})$/i.test(value);

  // The track endpoint can emit ad templates (e.g. Grand Prix Radio)
  // or unknown fields (e.g. KINK). Never build artwork/music searches
  // from those values or from a track without a valid time window.
  if (
    !title ||
    !artist ||
    placeholder(title) ||
    placeholder(artist) ||
    !(start > 0) ||
    !(duration > 0) ||
    (decibelCode && /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/i.test(artist))
  ) {

    return {
      noTrack: true
    };

  }


  /*
   * eventType=track geeft de laatste
   * song terug, óók als er daarna
   * inmiddels reclame is gestart.
   *
   * Daarom is het tijdvenster leidend.
   */

  if (
    start &&
    duration
  ) {

    const now =
      Date.now();


    const end =
      start +
      duration;


    if (
      now <
        start - 4000 ||
      now >
        end + 7000
    ) {

      return {
        noTrack: true
      };

    }

  }


  return {
    artist,
    title
  };

}


/* =========================================================
   TRACK ROUTER
   ========================================================= */

async function resolveMetadataProvider(
  provider,
  station,
  signal
) {

  switch (
    provider.type
  ) {

    case "npo-mini":

      return await getNpoMiniMetadata(
        provider,
        signal
      );


    case "triton":

      return await getTritonMetadata(
        provider,
        signal
      );


    case "triton-track":

      return await getTritonTrackMetadata(
        provider,
        signal
      );


    case "dpg":

      return await getDpgMetadata(
        provider,
        signal
      );


    case "arrow":

      return await getArrowMetadata(
        provider,
        signal
      );


    case "be":

      return await getBelgianMetadata(
        provider,
        signal
      );


    default:

      return null;

  }

}


/* =========================================================
   REFRESH TRACK
   ========================================================= */

// Houd de bestaande bronnen, validatie en intervallen intact.
// Alleen achtergrondverversing tijdens afspelen; geen polling bij verborgen pauze.
function shouldRefreshInBackground() {
  return document.visibilityState !== "hidden" || isPlaybackActive();
}

// Eén verzoek per zender/generatie; een zenderwissel mag meteen verversen.
let metadataRefreshFlight = null;
function refreshMetadata() {
  if (radioAwaitingStation || !shouldRefreshInBackground()) return Promise.resolve();

  const flight = metadataRefreshFlight;
  if (
    flight &&
    flight.generation === metadataGeneration &&
    flight.stationIndex === currentIndex
  ) return flight.promise;

  const next = {
    generation: metadataGeneration,
    stationIndex: currentIndex,
    promise: null
  };
  metadataRefreshFlight = next;
  next.promise = performMetadataRefresh(stationRequestController.signal).finally(() => {
    if (metadataRefreshFlight === next) metadataRefreshFlight = null;
  });
  return next.promise;
}

async function performMetadataRefresh(signal) {

  if (
    isContentSuppressed()
  ) {

    clearTrack();

    return;

  }


  const generation =
    metadataGeneration;


  const stationIndex =
    currentIndex;


  const station =
    stations[
      stationIndex
    ];


  if (
    !station.metadata?.length
  ) {

    clearTrack();

    return;

  }


  let resolved =
    false;


  for (
    const provider
    of station.metadata
  ) {

    if (
      generation !==
        metadataGeneration ||
      stationIndex !==
        currentIndex
    ) {

      return;

    }


    try {

      const result =
        await resolveMetadataProvider(
          provider,
          station,
          signal
        );


      if (
        generation !==
          metadataGeneration ||
        stationIndex !==
          currentIndex
      ) {

        return;

      }


      if (
        result &&
        Object.prototype.hasOwnProperty.call(
          result,
          "program"
        )
      ) {

        if (
          result.program
        ) {

          setProgram(
            result.program
          );

        }

        else {

          clearProgram();

        }

      }


      if (
        result?.noTrack
      ) {

        clearTrack();

        return;

      }


      if (
        result?.title
      ) {

        setTrack(
          result.artist || "",
          result.title
        );


        return;

      }


      if (result) {

        resolved =
          true;

      }

    }

    catch {
      if (signal.aborted) return;
    }


  }

  if (signal.aborted || generation !== metadataGeneration || stationIndex !== currentIndex) return;

  if (
    !resolved &&
    currentTrack.title &&
    Date.now() -
      currentTrackUpdatedAt >
      TRACK_STALE_MS
  ) {

    clearTrack();

  }


  if (
    !currentTrack.title
  ) {

    clearTrack();

  }

}


