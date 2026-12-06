
if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/radio-sw.js", {
      scope: "/radio.html"
    }).catch((error) => {
      console.warn("Radio PWA niet geactiveerd:", error);
    });
  }, { once: true });
}
