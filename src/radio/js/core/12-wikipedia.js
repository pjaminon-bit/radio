/* =========================================================
   WIKIPEDIA
   ========================================================= */

function normalizeWikiText(
  value
) {

  return String(
    value || ""
  )
  .normalize("NFD")
  .replace(
    /[\u0300-\u036f]/g,
    ""
  )
  .toLowerCase()
  .replace(
    /&/g,
    " and "
  )
  .replace(
    /[^a-z0-9]+/g,
    " "
  )
  .trim();

}


function stripParentheses(
  value
) {

  return cleanText(
    String(value || "")
      .replace(
        /\s*\([^)]*\)\s*$/,
        ""
      )
  );

}


function stripHtml(
  value
) {

  const template = document.createElement("template");
  template.innerHTML = value || "";
  return cleanText(template.content.textContent || "");

}


function wikipediaUrl(
  language,
  title
) {

  return (
    `https://${language}.wikipedia.org/wiki/` +
    encodeURIComponent(
      title.replace(
        / /g,
        "_"
      )
    )
  );

}


async function wikipediaSearch(
  language,
  query,
  signal
) {

  const url =
    `https://${language}.wikipedia.org/w/api.php` +
    "?action=query" +
    "&list=search" +
    "&srnamespace=0" +
    "&srlimit=5" +
    "&format=json" +
    "&origin=*" +
    "&srsearch=" +
    encodeURIComponent(
      query
    );


  const text =
    await fetchTextWithTimeout(
      url,
      REQUEST_TIMEOUT,
      signal
    );


  const data =
    JSON.parse(
      text
    );


  return (
    data
      ?.query
      ?.search ||
    []
  );

}


function scoreWikipediaArtist(
  result,
  artist
) {

  const wanted =
    normalizeWikiText(
      artist
    );


  const title =
    normalizeWikiText(
      result.title
    );


  const titleBase =
    normalizeWikiText(
      stripParentheses(
        result.title
      )
    );


  const snippet =
    normalizeWikiText(
      stripHtml(
        result.snippet
      )
    );


  let score = 0;


  if (
    title === wanted
  ) {
    score += 120;
  }


  if (
    titleBase === wanted
  ) {
    score += 110;
  }


  if (
    title.includes(wanted)
  ) {
    score += 55;
  }


  if (
    snippet.includes(wanted)
  ) {
    score += 20;
  }


  if (
    /(band|zanger|zangeres|rapper|dj|muzikant|musicus|singer|musician|record producer|musical group|rock band|pop group)/
      .test(
        snippet
      )
  ) {
    score += 25;
  }


  return score;

}


async function findWikipediaArtist(
  artist,
  signal
) {

  if (!artist) {
    return null;
  }


  const cacheKey =
    "artist:" +
    normalizeWikiText(
      artist
    );


  const cached =
    readWikiCache(
      cacheKey
    );


  if (
    cached !== undefined
  ) {
    return cached;
  }


  let best = null;


  for (
    const language
    of ["nl", "en"]
  ) {

    try {

      const results =
        await wikipediaSearch(
          language,
          `"${artist}"`,
          signal
        );


      for (
        const result
        of results
      ) {

        const score =
          scoreWikipediaArtist(
            result,
            artist
          );


        if (
          !best ||
          score > best.score
        ) {

          best = {
            language,
            title:
              result.title,
            score
          };

        }

      }


      if (
        best &&
        best.score >= 100
      ) {

        break;

      }

    }

    catch {
      if (signal.aborted) return null;
    }

  }

  // Cancellation is not a negative search result and must not poison the cache.
  if (signal.aborted) return null;

  const match =
    best &&
    best.score >= 80
      ? {
          title:
            best.title,

          url:
            wikipediaUrl(
              best.language,
              best.title
            )
        }
      : null;


  writeWikiCache(
    cacheKey,
    match
  );


  return match;

}


function scoreWikipediaTrack(
  result,
  artist,
  track
) {

  const wantedArtist =
    normalizeWikiText(
      artist
    );


  const wantedTrack =
    normalizeWikiText(
      track
    );


  const title =
    normalizeWikiText(
      result.title
    );


  const titleBase =
    normalizeWikiText(
      stripParentheses(
        result.title
      )
    );


  const snippet =
    normalizeWikiText(
      stripHtml(
        result.snippet
      )
    );


  let score = 0;


  if (
    titleBase === wantedTrack
  ) {
    score += 70;
  }


  if (
    title.startsWith(
      wantedTrack + " "
    )
  ) {
    score += 50;
  }


  if (
    title.includes(
      wantedTrack
    )
  ) {
    score += 20;
  }


  if (
    wantedArtist &&
    title.includes(
      wantedArtist
    )
  ) {
    score += 35;
  }


  if (
    wantedArtist &&
    snippet.includes(
      wantedArtist
    )
  ) {
    score += 35;
  }


  if (
    /(single|nummer|lied|song|track|recording|opgenomen|uitgebracht|released)/
      .test(
        snippet
      )
  ) {
    score += 15;
  }


  return score;

}


async function findWikipediaTrack(
  artist,
  title,
  signal
) {

  if (
    !artist ||
    !title
  ) {

    return null;

  }


  const cacheKey =
    "track:" +
    normalizeWikiText(
      artist
    ) +
    "|" +
    normalizeWikiText(
      title
    );


  const cached =
    readWikiCache(
      cacheKey
    );


  if (
    cached !== undefined
  ) {

    return cached;

  }


  let best = null;


  const searches = [

    {
      language: "nl",

      query:
        `"${title}" "${artist}" nummer`
    },

    {
      language: "en",

      query:
        `"${title}" "${artist}" song`
    }

  ];


  for (
    const search
    of searches
  ) {

    try {

      const results =
        await wikipediaSearch(
          search.language,
          search.query,
          signal
        );


      for (
        const result
        of results
      ) {

        const score =
          scoreWikipediaTrack(
            result,
            artist,
            title
          );


        if (
          !best ||
          score > best.score
        ) {

          best = {
            language:
              search.language,

            title:
              result.title,

            score
          };

        }

      }


      if (
        best &&
        best.score >= 110
      ) {

        break;

      }

    }

    catch {
      if (signal.aborted) return null;
    }

  }

  // Cancellation is not a negative search result and must not poison the cache.
  if (signal.aborted) return null;

  const match =
    best &&
    best.score >= 90
      ? {
          title:
            best.title,

          url:
            wikipediaUrl(
              best.language,
              best.title
            )
        }
      : null;


  writeWikiCache(
    cacheKey,
    match
  );


  return match;

}


function applyWikipediaLink(
  element,
  result,
  label
) {

  if (!result) {

    return;

  }


  element.href =
    result.url;


  element.target =
    "_blank";


  element.rel =
    "noopener noreferrer";


  element.title =
    `${label} op Wikipedia: ${result.title}`;


  element.classList.add(
    "has-wiki"
  );

}


async function updateWikipediaLinks(
  artist,
  title
) {

  invalidateWikipediaRequests();

  const signal = wikipediaRequestController.signal;
  const generation = wikipediaGeneration;


  if (
    !artist ||
    !title
  ) {

    return;

  }


  const expectedArtist =
    artist;


  const expectedTitle =
    title;


  const [
    artistResult,
    trackResult
  ] =
    await Promise.all([

      findWikipediaArtist(
        artist,
        signal
      ),

      findWikipediaTrack(
        artist,
        title,
        signal
      )

    ]);


  if (
    signal.aborted ||
    generation !==
      wikipediaGeneration ||
    currentTrack.artist !==
      expectedArtist ||
    currentTrack.title !==
      expectedTitle
  ) {

    return;

  }


  applyWikipediaLink(
    trackArtist,
    artistResult,
    artist
  );


  applyWikipediaLink(
    trackTitle,
    trackResult,
    `${artist} – ${title}`
  );

}


