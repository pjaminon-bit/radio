
if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/radio-sw.js", {
      scope: "/"
    }).then(async (registration) => {
      // Remove only the obsolete exact-path registration, after the new
      // root registration is active. Never unregister unrelated workers.
      const rootScope = new URL("/", location.href).href;
      if (registration.scope !== rootScope) return;
      const active = await navigator.serviceWorker.ready;
      if (active.scope !== rootScope) return;
      const legacy = await navigator.serviceWorker.getRegistration("/radio.html");
      if (legacy?.scope === new URL("/radio.html", location.href).href) {
        await legacy.unregister();
      }
    }).catch((error) => {
      console.warn("Radio PWA niet geactiveerd:", error);
    });
  }, { once: true });
}
