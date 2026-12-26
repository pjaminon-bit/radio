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

// Cancel only metadata/program requests; audio and casting have their own lifecycle.
function cancelStationRequests() {
  stationRequestController.abort();
  stationRequestController = new AbortController();
}
function invalidateWikipediaRequests() {
  wikipediaGeneration++;
  wikipediaRequestController.abort();
  wikipediaRequestController = new AbortController();
}

// Deduplicate simultaneous GETs within the same station/lookup lifetime.
// No completed response is cached here: providers keep their existing TTLs.
const radioRequestFlights = new WeakMap();
function shareRadioRequest(signal, key, start) {
  if (!signal) return start();
  if (signal.aborted) return Promise.reject(new DOMException("Request superseded", "AbortError"));
  let flights = radioRequestFlights.get(signal);
  if (!flights) {
    flights = new Map();
    radioRequestFlights.set(signal, flights);
  }
  if (flights.has(key)) return flights.get(key);
  const pending = start().finally(() => {
    if (flights.get(key) === pending) flights.delete(key);
  });
  flights.set(key, pending);
  return pending;
}

async function fetchTextWithTimeout(url, timeout = REQUEST_TIMEOUT, signal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  else signal?.addEventListener("abort", abort, { once: true });
  const timer = window.setTimeout(abort, timeout);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: "no-store" });
    if (!response.ok) {
      const error=new Error(`HTTP ${response.status}`);
      error.status=response.status;
      throw error;
    }
    const text = await response.text();
    if (controller.signal.aborted) throw new DOMException("Request cancelled", "AbortError");
    return text;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

function fetchTextDirect(url, signal) {
  return fetchTextWithTimeout(url, REQUEST_TIMEOUT, signal);
}

function fetchTextSmart(url, cacheBust = false, signal) {
  // Key the original URL before adding the 15-second cache buster, so
  // simultaneous callers also share a request across a clock boundary.
  return shareRadioRequest(signal, JSON.stringify([url, cacheBust]), () => {
    const target = cacheBust
      ? url + (url.includes("?") ? "&" : "?") + "_radio=" + Math.floor(Date.now() / 15000)
      : url;
    return fetchTextWithTimeout(target, REQUEST_TIMEOUT, signal);
  });
}

async function fetchJsonSmart(url, signal) {
  return JSON.parse(await fetchTextSmart(url, true, signal));
}


function radioProviderRetryDelay(signal) {
  return new Promise((resolve,reject)=>{
    if(signal?.aborted){reject(new DOMException("Request cancelled","AbortError"));return;}
    const abort=()=>{clearTimeout(timer);signal?.removeEventListener("abort",abort);reject(new DOMException("Request cancelled","AbortError"));};
    const timer=window.setTimeout(()=>{signal?.removeEventListener("abort",abort);resolve();},5000);
    signal?.addEventListener("abort",abort,{once:true});
  });
}

// Our own metadata adapters advertise Retry-After: 5 on admission saturation.
// Exactly one retry, only for this transient condition; never for access denial
// or external providers. Keep station cancellation active while waiting.
async function fetchLocalProviderJson(url,signal,wait=radioProviderRetryDelay) {
  try { return await fetchJsonSmart(url,signal); }
  catch(error) {
    if (error?.status!==503 || signal?.aborted ||
      !/^\/(?:radio-provider|be-nowplaying)\.php\?station=[a-z0-9_-]+$/.test(url)) throw error;
    await wait(signal);
    if(signal?.aborted) throw new DOMException("Request cancelled","AbortError");
    return await fetchJsonSmart(url,signal);
  }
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
  url,
  signal
) {

  const html =
    await fetchTextSmart(
      url,
      true,
      signal
    );


  return new DOMParser()
    .parseFromString(
      html,
      "text/html"
    );

}


