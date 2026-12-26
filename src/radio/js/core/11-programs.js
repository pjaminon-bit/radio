/* =========================================================
   PROGRAM PARSERS
   ========================================================= */

function cleanProgramValue(
  value,
  station
) {

  let text =
    cleanText(
      value
    );


  if (!text) {

    return "";

  }


  text =
    text.replace(
      /^nu live:\s*/i,
      ""
    );


  text =
    text.replace(
      /^nu live\s*/i,
      ""
    );


  text =
    text.replace(
      /^now on air[:\s]*/i,
      ""
    );


  if (
    isInvalidProgram(
      text
    )
  ) {

    return "";

  }


  if (
    station &&
    text.toLowerCase() ===
      station.name.toLowerCase()
  ) {

    return "";

  }


  return text;

}


async function getNpoLiveProgram(
  provider,
  station,
  signal
) {

  const doc =
    await fetchDocument(
      provider.url,
      signal
    );


  const lines =
    documentLines(
      doc
    );


  for (
    let i = 0;
    i < lines.length;
    i++
  ) {

    const line =
      lines[i];


    const inline =
      line.match(
        /^nu live:\s*(.+)$/i
      );


    if (
      inline?.[1]
    ) {

      const result =
        cleanProgramValue(
          inline[1],
          station
        );


      if (result) {

        return result;

      }

    }


    if (
      /^nu live:?$/i.test(
        line
      )
    ) {

      for (
        let j =
          i + 1;

        j <
          Math.min(
            lines.length,
            i + 8
          );

        j++
      ) {

        const candidate =
          cleanProgramValue(
            lines[j],
            station
          );


        if (
          candidate &&
          !/^(luister|kijk|playlist|volume)/i
            .test(candidate)
        ) {

          return candidate;

        }

      }

    }

  }


  return "";

}


async function getNpo5Program(
  provider,
  station,
  signal
) {

  const doc =
    await fetchDocument(
      provider.url,
      signal
    );


  const headings =
    documentHeadings(
      doc,
      "h2"
    );


  for (
    const heading
    of headings
  ) {

    const candidate =
      cleanProgramValue(
        heading,
        station
      );


    if (
      !candidate
    ) {

      continue;

    }


    if (
      /^(nieuws|artikelen|podcasts|muziek|playlist|gemist|meer van)/i
        .test(candidate)
    ) {

      continue;

    }


    return candidate;

  }


  return "";

}


async function getTalpaProgram(
  provider,
  station,
  signal
) {

  const doc =
    await fetchDocument(
      provider.url,
      signal
    );


  const lines =
    documentLines(
      doc
    );


  const start =
    lines.findIndex(
      line =>
        /^nu live$/i.test(
          line
        )
    );


  if (
    start < 0
  ) {

    return "";

  }


  const skip =
    /^(kijk live|luister live|stuur bericht|volume|playlist|programmering|radio|home)$/i;


  for (
    let i =
      start + 1;

    i <
      Math.min(
        lines.length,
        start + 20
      );

    i++
  ) {

    const line =
      lines[i];


    if (
      skip.test(line) ||
      /^\d{1,2}:\d{2}/
        .test(line) ||
      /^elke\s/i.test(line)
    ) {

      continue;

    }


    const candidate =
      cleanProgramValue(
        line,
        station
      );


    if (candidate) {

      return candidate;

    }

  }


  return "";

}


async function getMediahuisProgram(
  provider,
  station,
  signal
) {

  const doc =
    await fetchDocument(
      provider.url,
      signal
    );


  const headings =
    documentHeadings(
      doc,
      "h2"
    );


  for (
    const heading
    of headings
  ) {

    const candidate =
      cleanProgramValue(
        heading,
        station
      );


    if (
      !candidate
    ) {

      continue;

    }


    if (
      /^(eerder op|meer van|nieuws|acties|win|ontdek|playlist|programma's|programma’s)/i
        .test(candidate)
    ) {

      continue;

    }


    return candidate;

  }


  return "";

}


async function getBnrProgram(
  provider,
  station,
  signal
) {

  const doc =
    await fetchDocument(
      provider.url,
      signal
    );


  const headings =
    documentHeadings(
      doc,
      "h3"
    );


  for (
    const heading
    of headings
  ) {

    const candidate =
      cleanProgramValue(
        heading,
        station
      );


    if (
      !candidate
    ) {

      continue;

    }


    if (
      /^(luister live|kijk live|nieuws)/i
        .test(candidate)
    ) {

      continue;

    }


    return candidate;

  }


  return "";

}


/* =========================================================
   PROGRAM ROUTER
   ========================================================= */

// The seven original public website sources cannot reliably be read cross-origin.
// Only exact bundled provider definitions use the same-origin, bounded adapter.
// Custom CMS sources keep their existing direct resolver.
const radioProgramSources = {
  "538": {
    "type": "talpa-home",
    "url": "https://www.538.nl/"
  },
  "skyradio": {
    "type": "talpa-home",
    "url": "https://www.skyradio.nl/"
  },
  "radio10": {
    "type": "talpa-home",
    "url": "https://www.radio10.nl/"
  },
  "veronica": {
    "type": "mediahuis-home",
    "url": "https://www.radioveronica.nl/"
  },
  "100nl": {
    "type": "mediahuis-home",
    "url": "https://www.100p.nl/"
  },
  "slam": {
    "type": "mediahuis-home",
    "url": "https://www.slam.nl/"
  },
  "bnr": {
    "type": "bnr",
    "url": "https://www.bnr.nl/player/live"
  }
};
function radioProgramSourceId(provider,station) {
  const id=station?.id;
  const source=Object.hasOwn(radioProgramSources,id)?radioProgramSources[id]:null;
  return source && provider?.type===source.type && provider?.url===source.url ? id : null;
}

async function resolveProgram(
  provider,
  station,
  signal
) {

  const sourceId=radioProgramSourceId(provider,station);
  if (sourceId) {
    const data=await fetchLocalProviderJson("/radio-provider.php?station="+encodeURIComponent(sourceId),signal);
    if (typeof data?.program!=="string" || data.error) throw new Error("Program source unavailable");
    return cleanProgramValue(data.program,station);
  }

  switch (
    provider.type
  ) {

    case "npo-mini":

      return await getNpoMiniProgram(
        provider,
        station,
        signal
      );


    case "npo-live":

      return await getNpoLiveProgram(
        provider,
        station,
        signal
      );


    case "npo5-home":

      return await getNpo5Program(
        provider,
        station,
        signal
      );


    case "talpa-home":

      return await getTalpaProgram(
        provider,
        station,
        signal
      );


    case "mediahuis-home":

      return await getMediahuisProgram(
        provider,
        station,
        signal
      );


    case "bnr":

      return await getBnrProgram(
        provider,
        station,
        signal
      );


    default:

      return "";

  }

}


/* =========================================================
   REFRESH PROGRAM
   ========================================================= */

let programRefreshFlight = null;
function refreshProgram() {
  if (radioAwaitingStation || !shouldRefreshInBackground()) return Promise.resolve();

  const flight = programRefreshFlight;
  if (
    flight &&
    flight.generation === programGeneration &&
    flight.stationIndex === currentIndex
  ) return flight.promise;

  const next = {
    generation: programGeneration,
    stationIndex: currentIndex,
    promise: null
  };
  programRefreshFlight = next;
  next.promise = performProgramRefresh(stationRequestController.signal).finally(() => {
    if (programRefreshFlight === next) programRefreshFlight = null;
  });
  return next.promise;
}

async function performProgramRefresh(signal) {

  if (
    isContentSuppressed()
  ) {

    clearProgram();

    return;

  }


  const generation =
    programGeneration;


  const stationIndex =
    currentIndex;


  const station =
    stations[
      stationIndex
    ];


  if (
    !station.program
  ) {

    const hasEmbeddedProgram =
      station.metadata?.some(
        provider =>
          provider.type ===
          "be"
      );


    if (
      hasEmbeddedProgram
    ) {

      if (
        currentProgram &&
        Date.now() -
          currentProgramUpdatedAt >
          PROGRAM_STALE_MS
      ) {

        clearProgram();

      }


      return;

    }


    clearProgram();

    return;

  }


  try {

    const value =
      await resolveProgram(
        station.program,
        station,
        signal
      );


    if (
      generation !==
        programGeneration ||
      stationIndex !==
        currentIndex
    ) {

      return;

    }


    if (value) {

      setProgram(
        value
      );

      return;

    }


    if (
      currentProgram &&
      Date.now() -
        currentProgramUpdatedAt >
        PROGRAM_STALE_MS
    ) {

      clearProgram();

    }


    if (!currentProgram) {

      clearProgram();

    }

  }

  catch {

    if (
      !signal.aborted &&
      generation ===
        programGeneration &&
      stationIndex ===
        currentIndex &&
      currentProgram &&
      Date.now() -
        currentProgramUpdatedAt >
        PROGRAM_STALE_MS
    ) {

      clearProgram();

    }

  }

}


