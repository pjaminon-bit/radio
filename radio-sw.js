/* Alleen de radio-shell cachen; externe streams en trackinfo blijven live. */
const CACHE_NAME = "radio-shell-v6";
const SHELL_FILES = [
  "/",
  "/radio-manifest.json",
  "/apple-touch-icon.png",
  "/android-chrome-192x192.png",
  "/android-chrome-512x512.png",
  "/assets/radio/radiodirect-v1/favicon.svg",
  "/assets/radio/radiodirect-v1/wordmark-light.svg",
  "/assets/radio/radiodirect-v1/wordmark-dark.svg",
  "/assets/radio/radiodirect-v1/icon-180.png",
  "/assets/radio/radiodirect-v1/icon-192.png",
  "/assets/radio/radiodirect-v1/icon-512.png",
  "/assets/radio/radiodirect-v1/maskable-192.png",
  "/assets/radio/radiodirect-v1/maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        // De offline radio-interface is essentieel, maar optionele iconen
        // mogen een update van de serviceworker niet blokkeren.
        await cache.add(new Request("/", { cache: "reload" }));
        await Promise.allSettled(
          SHELL_FILES.filter((path) => path !== "/")
            .map((path) => cache.add(path))
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then(async (names) => {
      await Promise.all(names
        .filter((name) => name.startsWith("radio-shell-") && name !== CACHE_NAME)
        .map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // SEO JSON must never be treated as an offline HTML shell, even when
  // someone opens the fragment URL directly in the address bar.
  if (url.searchParams.get("radio-view") === "1") return;

  // Alleen navigatie naar de radiopagina: netwerk eerst,
  // offline de laatst opgehaalde versie van de radio-shell.
  // A legacy launch URL must follow the actual server redirect online.
  // If offline, an installed app can still use the cached player shell.
  if (request.mode === "navigate" && url.pathname === "/radio.html") {
    event.respondWith(
      fetch(request, { cache: "no-store", redirect: "manual" })
        .catch(async () => (await caches.match("/")) || Response.error())
    );
    return;
  }
  if (request.mode === "navigate" && url.pathname === "/") {
    event.respondWith(
      // Sla de HTTP-cache over: na een merge nooit stilzwijgend een oude HTML-shell.
      // De Cache Storage-kopie blijft beschikbaar als offline-fallback.
      fetch(request, { cache: "no-store" })
        .then(async (response) => {
          if (response.ok) {
            try {
              const cache = await caches.open(CACHE_NAME);
              await cache.put("/", response.clone());
            } catch (error) {
              // Een opslagfout mag een geslaagde online navigatie niet
              // vervangen door de offline-versie.
              console.warn("Radio PWA-cache kon niet worden bijgewerkt:", error);
            }
          }
          return response;
        })
        .catch(async () =>
          (await caches.match("/")) || Response.error()
        )
    );
    return;
  }

  // Station deep links remain network-first. Never replace the cached
  // root shell with a station response, or mask an online 404.
  if (request.mode === "navigate" && (/^\/radio\/[a-z0-9][a-z0-9_-]{0,63}\/?$/.test(url.pathname) || /^\/carnavalsradio(?:-limburg|-brabant|-belgie)?\/?$/.test(url.pathname))) {
    event.respondWith(fetch(request, { cache: "no-store" })
      .catch(async () => (await caches.match("/")) || Response.error()));
    return;
  }

  // The manifest is CMS-controlled. Update it online even without a new
  // image build; retain its last valid response when offline.
  if (url.pathname === "/radio-manifest.json") {
    event.respondWith(fetch(request, { cache: "no-store" }).then(async response => {
      if (response.ok) {
        try {
          const cache = await caches.open(CACHE_NAME);
          await cache.put("/radio-manifest.json", response.clone());
        } catch { /* a cache error must not discard an online manifest */ }
      }
      return response;
    }).catch(async () => (await caches.match("/radio-manifest.json")) || Response.error()));
    return;
  }
  // Alleen statische PWA-bestanden: geen audio, API's of metadata.
  if (SHELL_FILES.includes(url.pathname) && url.pathname !== "/") {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request))
    );
  }
});
