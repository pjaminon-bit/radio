/* =========================================================
   WIKIPEDIA CACHE
   ========================================================= */

const storedWikiCache = readRadioJson(WIKI_CACHE_KEY, {});
const wikiCache = Object.assign(Object.create(null),
  storedWikiCache && typeof storedWikiCache === "object" && !Array.isArray(storedWikiCache)
    ? Object.fromEntries(Object.entries(storedWikiCache).filter(([, item]) =>
        item && typeof item === "object" && Number.isFinite(item.expires)))
    : {});

function readWikiCache(
  key
) {

  const item =
    wikiCache[key];


  if (!item) {
    return undefined;
  }


  if (
    item.expires <
    Date.now()
  ) {

    delete wikiCache[key];

    return undefined;
  }


  return item.result || null;

}


function writeWikiCache(
  key,
  result
) {

  wikiCache[key] = {

    expires:
      Date.now() +
      WIKI_CACHE_TTL,

    result:
      result || null

  };


  const entries =
    Object.entries(
      wikiCache
    );


  if (
    entries.length > 200
  ) {

    entries
      .sort(
        (a, b) =>
          a[1].expires -
          b[1].expires
      )
      .slice(
        0,
        entries.length - 200
      )
      .forEach(
        ([key]) =>
          delete wikiCache[key]
      );

  }


  saveRadioPreference(WIKI_CACHE_KEY, JSON.stringify(wikiCache));

}


/* =========================================================
   TEXT HELPERS
   ========================================================= */

function cleanText(
  value
) {

  if (
    value === null ||
    value === undefined
  ) {
    return "";
  }


  const text =
    String(value)
      .replace(
        /[\u0000-\u001f\u007f]/g,
        " "
      )
      .replace(
        /\s+/g,
        " "
      )
      .trim();


  if (
    !text ||
    text.length > 250
  ) {
    return "";
  }


  const invalid = [

    /^\[?unknown\]?$/i,
    /^undefined$/i,
    /^null$/i,

    /^no metadata/i,
    /^no information/i,

    /^metadata unavailable$/i,

    /^not available$/i,
    /^unavailable$/i,

    /^sin información$/i,
    /^sin informacion$/i,
    /^sin datos$/i,

    /^sem informação$/i,
    /^sem informacao$/i,

    /^offline$/i

  ];


  if (
    invalid.some(
      regex =>
        regex.test(text)
    )
  ) {
    return "";
  }


  return text;

}


function documentLines(
  doc
) {

  const raw =
    doc.body?.innerText ||
    doc.body?.textContent ||
    "";


  return raw
    .split(/\r?\n/)
    .map(cleanText)
    .filter(Boolean);

}


function documentHeadings(
  doc,
  selector =
    "h1,h2,h3,h4,h5,h6"
) {

  return [
    ...doc.querySelectorAll(
      selector
    )
  ]
  .map(
    element =>
      cleanText(
        element.textContent
      )
  )
  .filter(Boolean);

}


/* =========================================================
   FETCH
   ========================================================= */

async function fetchTextWithTimeout(
  url,
  timeout =
    REQUEST_TIMEOUT
) {

  const controller =
    new AbortController();


  const timer =
    window.setTimeout(
      () =>
        controller.abort(),
      timeout
    );


  try {

    const response =
      await fetch(
        url,
        {
          signal:
            controller.signal,

          cache:
            "no-store"
        }
      );


    if (
      !response.ok
    ) {

      throw new Error(
        `HTTP ${response.status}`
      );

    }


    return await response.text();

  }

  finally {

    clearTimeout(
      timer
    );

  }

}


async function fetchTextDirect(
  url
) {

  return await fetchTextWithTimeout(
    url,
    REQUEST_TIMEOUT
  );

}


async function fetchTextSmart(
  url,
  cacheBust = false
) {

  let target =
    url;


  if (
    cacheBust
  ) {

    target +=
      (
        target.includes("?")
          ? "&"
          : "?"
      ) +
      "_radio=" +
      Math.floor(
        Date.now() /
        15000
      );

  }


  return await fetchTextWithTimeout(
    target,
    REQUEST_TIMEOUT
  );

}


async function fetchJsonSmart(
  url
) {

  return JSON.parse(
    await fetchTextSmart(
      url,
      true
    )
  );

}


async function fetchJsonPost(
  url,
  payload,
  headers = {}
) {

  const controller =
    new AbortController();


  const timer =
    window.setTimeout(
      () =>
        controller.abort(),
      REQUEST_TIMEOUT
    );


  try {

    const response =
      await fetch(
        url,
        {
          method:
            "POST",

          signal:
            controller.signal,

          cache:
            "no-store",

          headers: {
            "Accept":
              "application/json",

            "Content-Type":
              "application/json",

            ...headers
          },

          body:
            JSON.stringify(
              payload
            )
        }
      );


    if (
      !response.ok
    ) {

      throw new Error(
        `HTTP ${response.status}`
      );

    }


    return await response.json();

  }

  finally {

    clearTimeout(
      timer
    );

  }

}


async function fetchDocument(
  url
) {

  const html =
    await fetchTextSmart(
      url,
      true
    );


  return new DOMParser()
    .parseFromString(
      html,
      "text/html"
    );

}


