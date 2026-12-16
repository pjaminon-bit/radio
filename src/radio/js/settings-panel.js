
/* Mobiele weergave-instellingen: uitsluitend UI; thema- en artworkhandlers blijven bestaan. */
(() => {
  const button = document.getElementById("displaySettingsButton");
  const headerTools = button?.closest(".header-tools");
  const panel = document.getElementById("displaySettingsPanel");
  if (!button || !headerTools || !panel) return;

  for (const row of panel.querySelectorAll("[data-menu]")) row.hidden = disabledMenu.has(row.dataset.menu);
  const details = document.getElementById("settingsDisplayOptions");
  for (const title of details.querySelectorAll("h2")) {
    let row = title.nextElementSibling;
    while (row?.matches("label[hidden]")) row = row.nextElementSibling;
    title.hidden = !row?.matches("label");
  }
  details.hidden = !details.querySelector("label:not([hidden])");
  const install = document.getElementById("pwaInstallArea");
  function refreshMenuButton() {
    button.hidden = !panel.querySelector("[data-menu]:not([hidden]), #radioShareButton") && install.hidden;
  }
  new MutationObserver(refreshMenuButton).observe(install, {attributes:true, attributeFilter:["hidden"]});
  refreshMenuButton();

  // Only public build information; no device identifiers or catalog data.
  const version = document.getElementById("radioBuildVersion");
  if (version) {
    fetch("/radio-version.json", { cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (typeof data?.version === "string" && /^\d{8}-\d{6}$/.test(data.version)) {
          version.textContent = "Versie " + data.version;
        } else if (typeof data?.build === "string" && /^build-[a-f0-9]{12}$/.test(data.build)) {
          // Older deployments can still be identified during a rollback.
          version.textContent = "Versie " + data.build;
        }
      }).catch(() => {});
  }

  const mobile = window.matchMedia("(max-width: 760px)");
  const close = (restoreFocus = false) => {
    headerTools.classList.remove("settings-open");
    button.setAttribute("aria-expanded", "false");
    if (restoreFocus) button.focus({preventScroll:true});
  };

  button.addEventListener("click", () => {
    const next = !headerTools.classList.contains("settings-open");
    headerTools.classList.toggle("settings-open", next);
    button.setAttribute("aria-expanded", String(next));
    if (next) [...panel.querySelectorAll("input, button, summary")].find(el => el.getClientRects().length)?.focus();
  });

  document.addEventListener("pointerdown", event => {
    if (!document.getElementById("radioShareDialog")?.open && !headerTools.contains(event.target)) close();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && headerTools.classList.contains("settings-open") && !document.getElementById("radioShareDialog")?.open) {
      event.stopPropagation();
      close(true);
    }
  });
  mobile.addEventListener("change", () => close());
})();
