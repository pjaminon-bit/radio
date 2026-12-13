
/* Afzonderlijke PWA-interface: raakt audio, zenders en metadata niet aan. */
(() => {
  const installArea = document.getElementById("pwaInstallArea");
  const installButton = document.getElementById("pwaInstallButton");
  const help = document.getElementById("pwaInstallHelp");
  const offlineNotice = document.getElementById("radioOfflineNotice");
  const shortcut = document.getElementById("radioInstallShortcut");
  const dialog = document.getElementById("radioInstallDialog");
  const instructions = document.getElementById("radioInstallInstructions");
  if (!installArea || !installButton || !help || !offlineNotice || !shortcut || !dialog || !instructions) return;

  const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = () => window.matchMedia("(display-mode: standalone)").matches ||
    navigator.standalone === true;

  let pendingPrompt = null;
  let justInstalled = false;
  const refreshInstall = () => {
    const unavailable = disabledMenu.has("install") || standalone() || justInstalled;
    installArea.hidden = unavailable;
    shortcut.hidden = unavailable;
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
  window.matchMedia("(display-mode: standalone)").addEventListener?.("change", refreshInstall);
  window.addEventListener("appinstalled", () => {
    justInstalled = true;
    pendingPrompt = null;
    refreshInstall();
  });

  const installationHelp = () => isIOS
    ? "Open de pagina in Safari. Kies Deel → Zet op beginscherm, schakel ‘Open als webapp’ in en tik op ‘Voeg toe’."
    : "Open het menu van je browser en kies, als die optie beschikbaar is, App installeren of Toevoegen aan beginscherm. Niet elke browser ondersteunt installatie.";
  const install = async (fromHeader) => {
    if (disabledMenu.has("install") || standalone() || justInstalled) return;
    if (!pendingPrompt || isIOS) {
      if (fromHeader) {
        instructions.textContent = installationHelp();
        dialog.showModal();
        document.getElementById("radioInstallClose").focus();
      } else {
        help.textContent = installationHelp();
        help.hidden = false;
      }
      return;
    }
    const prompt = pendingPrompt;
    pendingPrompt = null;
    refreshInstall();
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch (error) {
      console.warn("Installatie niet gestart:", error);
    }
  };
  installButton.addEventListener("click", () => void install(false));
  shortcut.addEventListener("click", () => void install(true));
  document.getElementById("radioInstallClose").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => { if (!shortcut.hidden) shortcut.focus(); });

  refreshInstall();
})();
