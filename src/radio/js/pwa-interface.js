
/* Afzonderlijke PWA-interface: raakt audio, zenders en metadata niet aan. */
(() => {
  const installArea = document.getElementById("pwaInstallArea");
  const installButton = document.getElementById("pwaInstallButton");
  const help = document.getElementById("pwaInstallHelp");
  const offlineNotice = document.getElementById("radioOfflineNotice");
  if (!installArea || !installButton || !help || !offlineNotice) return;

  const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = () => window.matchMedia("(display-mode: standalone)").matches ||
    navigator.standalone === true;

  let pendingPrompt = null;
  const refreshInstall = () => {
    installArea.hidden = disabledMenu.has("install") || standalone() || (!isIOS && !pendingPrompt);
    const appName = document.querySelector('meta[name="radio-app-name"]')?.content || "radio.";
    installButton.textContent = isIOS ? `Zet ${appName} op beginscherm` : `Installeer ${appName}`;
    if (installArea.hidden) help.hidden = true;
  };

  const refreshOffline = () => {
    offlineNotice.hidden = navigator.onLine !== false;
  };
  refreshOffline();
  window.addEventListener("online", refreshOffline);
  window.addEventListener("offline", refreshOffline);

  window.addEventListener("beforeinstallprompt", (event) => {
    // Op desktop de installatieknop van de browser niet onderscheppen.
    if (!window.matchMedia("(max-width: 760px)").matches) return;
    event.preventDefault();
    pendingPrompt = event;
    refreshInstall();
  });
  window.addEventListener("appinstalled", () => {
    pendingPrompt = null;
    refreshInstall();
  });

  installButton.addEventListener("click", async () => {
    if (isIOS) {
      help.textContent = "Open de pagina in Safari. Kies Deel → Zet op beginscherm, schakel ‘Open als webapp’ in en tik op ‘Voeg toe’.";
      help.hidden = false;
      return;
    }
    if (!pendingPrompt) return;
    const prompt = pendingPrompt;
    pendingPrompt = null;
    refreshInstall();
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch (error) {
      console.warn("Installeren van radio. niet gestart:", error);
    }
  });

  refreshInstall();
})();
