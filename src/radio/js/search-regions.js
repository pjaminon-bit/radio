
(() => {
  const input = document.getElementById("stationSearchInput");
  const clear = document.getElementById("stationSearchClear");
  const summary = document.getElementById("stationSearchSummary");
  const stationsRoot = document.getElementById("stations");

  const tabs = [...document.querySelectorAll("[data-radio-tab]")];
  const countryFavoriteButtons = [...document.querySelectorAll("[data-country-favorite]")];
  const validTabs = new Set(RADIO_DIRECTORY_GROUPS.map(group => group.code));
  // Eén actuele regio voor tabs, favorietenster en het zenderoverzicht.

  if (!input || !clear || !summary || !stationsRoot
      || tabs.length !== 4 || countryFavoriteButtons.length !== 1) return;

  // Neem de gemeten buitenbreedte van een zenderkaart als bron voor de
  // zoekbalk. Geen schattingen op basis van de landkeuze of vaste pixels.
  const toolbar = document.querySelector(".station-toolbar");
  let stationCardWidth = 0;
  function syncSearchWidth() {
    // Zoekresultaten kunnen tijdelijk één heel brede gridkaart opleveren.
    // Houd tijdens typen de normale kaartbreedte aan, zodat de balk niet springt.
    if (!toolbar || (input.value.trim() && stationCardWidth)) return;
    const card = [...stationsRoot.querySelectorAll(".country-group")]
      .filter(group => !group.hidden)
      .map(group => [...group.querySelectorAll(".country-stations > .station")]
        .find(item => !item.hidden))
      .find(Boolean);
    const width = card?.getBoundingClientRect().width || 0;
    if (width > 0 && Math.abs(width - stationCardWidth) > .01) {
      stationCardWidth = width;
      toolbar.style.setProperty("--radio-station-card-width", width + "px");
    }
  }
  let searchWidthFramePending = false;
  const scheduleSearchWidth = () => {
    if (searchWidthFramePending) return;
    searchWidthFramePending = true;
    requestAnimationFrame(() => {
      searchWidthFramePending = false;
      syncSearchWidth();
    });
  };
  if (toolbar) {
    // De grid kan van kolomaantal wisselen door resize, zoom en tabwisseling.
    // Na opnieuw renderen van de zenders wordt de kaart opnieuw gemeten.
    syncSearchWidth();
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(scheduleSearchWidth).observe(stationsRoot);
    }
    new MutationObserver(scheduleSearchWidth).observe(stationsRoot,
      { childList: true, subtree: true });
    window.addEventListener("resize", scheduleSearchWidth);
    document.fonts?.ready.then(scheduleSearchWidth);
  }

  function updateTabs() {
    const isDutch = radioCountryTab === "NL" || radioCountryTab === "LOCAL_NL";
    const mainCode = isDutch ? "NL" : radioCountryTab;
    for (const tab of tabs) {
      tab.hidden = (tab.dataset.radioTab === "CHRISTMAS" && !hasChristmasTab()) ||
        (tab.dataset.radioTab === "CARNIVAL" && !hasCarnivalTab());
      const selected = !tab.hidden && tab.dataset.radioTab === mainCode;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
  }

  const searchToggle = document.getElementById("stationSearchToggle");
  const search = document.getElementById("stationSearch");
  function setSearchExpanded(expanded) {
    searchToggle.setAttribute("aria-expanded", String(expanded));
    search.hidden = !expanded;
    searchToggle.setAttribute("aria-label", expanded ? "Zoeken sluiten" : "Radiostations zoeken");
  }
  function closeSearch() {
    if (input.value) {
      input.value = "";
      input.dispatchEvent(new Event("input"));
    }
    setSearchExpanded(false);
    searchToggle.focus();
  }
  searchToggle.addEventListener("click", () => {
    if (searchToggle.getAttribute("aria-expanded") === "true") {
      closeSearch();
    } else {
      setSearchExpanded(true);
      input.focus();
    }
  });

  function selectTab(code) {
    if (!validTabs.has(code) || (code === "CHRISTMAS" && !hasChristmasTab()) || (code === "CARNIVAL" && !hasCarnivalTab())) return;
    setSearchExpanded(false);
    radioCountryTab = code;
    saveRadioPreference("radio-country-tab", code);

    // Het zoekresultaat toont alle landen. Bij handmatig tabwisselen
    // keren we terug naar het geselecteerde land.
    if (input.value) {
      input.value = "";
      syncSearchCatalog();
    }
    updateTabs();
    updateCountryFavoriteButtons();
    applyFilter();
  }

  window.selectRadioCountryTab = selectTab;

  function mainTabCode(tab) {
    return tab.dataset.radioTab === "NL" && radioCountryTab === "LOCAL_NL" ? "LOCAL_NL" : tab.dataset.radioTab;
  }
  function bindTabList(items, codeFor) {
  for (const tab of items) {
    tab.addEventListener("click", () => selectTab(codeFor(tab)));
    tab.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const availableTabs = items.filter(item => !item.hidden);
      const index = availableTabs.indexOf(tab);
      const next = event.key === "Home" ? 0
        : event.key === "End" ? availableTabs.length - 1
        : (index + (event.key === "ArrowRight" ? 1 : -1) + availableTabs.length) % availableTabs.length;
      availableTabs[next].focus();
      selectTab(codeFor(availableTabs[next]));
    });
  }
  }
  bindTabList(tabs, mainTabCode);
  for (const favorite of countryFavoriteButtons) {
    favorite.addEventListener("click", () =>
      toggleCountryFavorite(favorite.dataset.countryFavorite)
    );
  }
  updateCountryFavoriteButtons();
  updateTabs();

  const normalise = (value) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("nl-NL")
      .trim();

  function applyFilter(animateFamilies=false) {
    const query=normalise(input.value);
    updateTabs();
    let totalMatches=0;
    for (const group of stationsRoot.querySelectorAll(".country-group")) {
      const country=normalise(
        RADIO_DIRECTORY_GROUPS.find(item=>item.code===group.dataset.country)?.name);
      const christmas=group.dataset.country==="CHRISTMAS";
      const carnival=group.dataset.country==="CARNIVAL";
      const seasonal=christmas||carnival;
      const carnivalQuery=["carnaval","carnavalsradio","carnavalsmuziek","vastelaovend","vastelaovesleedjes","alaaf"].includes(query);
      const entireCountry=Boolean(query && (country.includes(query) ||
        (christmas && ["christmas","xmas"].includes(query)) || (carnival && carnivalQuery)));
      let visible=0;
      const grid=group.querySelector(".country-stations");
      if (!grid) continue;
      // Alleen hoofdtegels direct onder het grid; themategels zijn genest.
      for (const card of [...grid.children].filter(el =>
        el.classList.contains("station"))) {
        const familyId=card.dataset.radioFamily;
        const name=normalise(card.dataset.searchName ||
          card.querySelector(".station-name")?.textContent);
        const stationCountry=seasonal && normalise(
          COUNTRIES.find(item=>item.code===card.dataset.stationCountry)?.name);
        const province=normalise(card.querySelector(".station-province")?.textContent);
        const matchesMain=!query
          ? (!carnival || !radioCarnivalRegionFilter || card.dataset.stationCarnivalRegion===radioCarnivalRegionFilter)
          : entireCountry || (card.dataset.stationCarnival==="true"&&carnivalQuery) || name.includes(query) || Boolean(province.includes(query)) ||
            Boolean(seasonal && stationCountry && stationCountry.includes(query)) ||
            Boolean(card.dataset.stationCarnivalRegion && card.dataset.stationCarnivalRegion.includes(query));
        if (!familyId) {
          card.hidden=!matchesMain;
          if (matchesMain) visible++;
          continue;
        }
        const family=radioFamilyById.get(familyId);
        const panel=document.getElementById("radioThemePanel-"+familyId);
        const themes=panel
          ? [...panel.querySelectorAll(".station-theme-grid > .station")] : [];
        let matchedThemes=0;
        for (const theme of themes) {
          const themeName=normalise(theme.dataset.searchName ||
            theme.querySelector(".station-name")?.textContent);
          const match=!query || matchesMain || themeName.includes(query);
          theme.hidden=!match;
          if (match) matchedThemes++;
        }
        const visibleFamily=matchesMain || matchedThemes>0;
        card.hidden=!visibleFamily;
        if (visibleFamily) {
          visible+=(family?.main && matchesMain?1:0)+matchedThemes;
        }
        const expanded=query
          ? visibleFamily && !searchCollapsedRadioFamilies.has(familyId)
          : expandedRadioFamily===familyId;
        const toggle=card.querySelector(".station-family-toggle");
        if (panel) setRadioThemePanelVisibility(panel, expanded && visibleFamily, toggle, animateFamilies);
        if (toggle) {
          toggle.setAttribute("aria-expanded",String(expanded && visibleFamily));
          toggle.setAttribute("aria-label",
            (expanded?"Verberg ":"Toon ")+
            radioThemeCountLabel(family.themes.length)+" van "+family.name);
        }
      }
      if (carnival) {
        const nav=group.querySelector(".radio-carnival-regions");
        if (nav) {
          nav.hidden=Boolean(query);
          for (const link of nav.querySelectorAll("a[data-carnival-region]")) {
            if (link.dataset.carnivalRegion===radioCarnivalRegionFilter) link.setAttribute("aria-current","page");
            else link.removeAttribute("aria-current");
          }
        }
        const empty=group.querySelector("[data-carnival-empty]");
        if (empty) empty.hidden=Boolean(query)||visible>0;
      }
      const isDutch=radioCountryTab==="NL" || radioCountryTab==="LOCAL_NL";
      const regional=group.dataset.country==="LOCAL_NL";
      group.hidden=query?visible===0:group.dataset.country!==radioCountryTab && !(isDutch && (regional || group.dataset.country==="NL"));
      if (regional) {
        const expanded=Boolean(query) || radioCountryTab==="LOCAL_NL";
        grid.hidden=!expanded;
        group.querySelector("#radioRegionalToggle")?.setAttribute("aria-expanded",String(expanded));
        if (!query && !grid.children.length) group.hidden=true;
      }
      totalMatches+=visible;
    }
    clear.hidden=!input.value;
    summary.hidden=!query;
    summary.textContent=!query?"":totalMatches===0
      ?"Geen radiostations gevonden"
      :"Zoekresultaten uit alle zendergroepen";
    scheduleRadioThemePanelPosition();
    scheduleSearchWidth();
  }
  window.refreshGroupedRadioSearch=applyFilter;

  input.addEventListener("input", () => {
    searchCollapsedRadioFamilies.clear();
    // Rebuild only when entering/leaving the temporary all-themes catalog.
    // Successive keystrokes filter the existing cards in place.
    if (!syncSearchCatalog()) applyFilter();
  });

  clear.addEventListener("click", () => {
    searchCollapsedRadioFamilies.clear();
    input.value = "";
    if (!syncSearchCatalog()) applyFilter();
    input.focus();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeSearch();
    }
  });

  document.addEventListener("keydown", (event) => {
    const target = event.target;
    if (
      event.key === "/" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !target?.isContentEditable &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName)
    ) {
      event.preventDefault();
      setSearchExpanded(true);
      input.focus();
    }
  });

  // renderStations() already invokes refreshGroupedRadioSearch synchronously.
  // A second MutationObserver filter would repeat the work on every rebuild.
  applyFilter();
})();
