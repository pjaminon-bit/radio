
(() => {
  if (disabledMenu.has("order")) return;
  const toggle = document.getElementById("orderEnabled");
  const edit = document.getElementById("orderEdit");
  const dialog = document.getElementById("orderDialog");
  const group = document.getElementById("orderGroup");
  const list = document.getElementById("orderList");
  const status = document.getElementById("orderStatus");
  const reset = document.getElementById("orderReset");
  toggle.checked = ownOrderEnabled;
  edit.hidden = !ownOrderEnabled;

  for (const country of COUNTRIES) group.add(new Option(country.name, country.code));
  for (const family of radioFamilyById.values()) {
    if (family.themes.length > 1) group.add(new Option(family.name + " · themazenders", "family:" + family.id));
  }
  let blocks = [];
  let rows = [];
  let countryCode;
  let familyId;
  let drag = null;

  function persist() {
    const saved = saveRadioPreference("radio-station-orders", JSON.stringify(stationOrders));
    renderStations();
    draw();
    return saved ? "" : " Alleen voor deze sessie bewaard.";
  }
  function move(from, to, keyboard = false) {
    if (from === to || to < 0 || to >= rows.length) return;
    const [item] = rows.splice(from, 1);
    rows.splice(to, 0, item);
    if (familyId) {
      const block = blocks.find(b => b.family?.id === familyId);
      block.ids = [block.family.main, ...rows.map(row => row.ids[0])].filter(Boolean);
    }
    stationOrders[countryCode] = blocks.flatMap(block => block.ids);
    const notice = persist();
    status.textContent = item.name + " staat op positie " + (to + 1) + "." + notice;
    if (keyboard) list.children[to]?.querySelector("button:not(:disabled)")?.focus();
  }
  function draw() {
    const isFamily = group.value.startsWith("family:");
    familyId = isFamily ? group.value.slice(7) : null;
    countryCode = isFamily ? "NL" : group.value;
    const ordered = getCountryOrder(countryCode);
    const families = new Map();
    blocks = [];
    for (const {station} of ordered) {
      const family = countryCode === "NL" && radioFamilyForStation.get(station.id);
      if (!family) {
        blocks.push({name:station.name, ids:[station.id]});
        continue;
      }
      if (!families.has(family.id)) {
        const block = {name:family.name, ids:[], family};
        blocks.push(block);
        families.set(family.id, block);
      }
      const block = families.get(family.id);
      if (station.id === family.main) block.ids.unshift(station.id);
      else block.ids.push(station.id);
    }
    rows = isFamily
      ? ordered.filter(({station}) => radioFamilyById.get(familyId).themes.includes(station.id))
          .map(({station}) => ({name:station.name, ids:[station.id]}))
      : blocks;
    const scroll = list.scrollTop;
    list.replaceChildren(...rows.map((entry, index) => {
      const row = document.createElement("li");
      row.className = "order-row";
      row.dataset.index = index;
      const grip = document.createElement("span");
      grip.className = "order-grip"; grip.textContent = "⠿"; grip.setAttribute("aria-hidden", "true");
      const name = document.createElement("span");
      name.className = "order-name"; name.textContent = entry.name;
      row.append(grip, name);
      for (const delta of [-1, 1]) {
        const arrow = document.createElement("button");
        arrow.type = "button";
        arrow.textContent = delta < 0 ? "↑" : "↓";
        arrow.setAttribute("aria-label", entry.name + (delta < 0 ? " omhoog" : " omlaag"));
        arrow.disabled = index + delta < 0 || index + delta >= rows.length;
        arrow.onclick = () => move(index, index + delta, true);
        row.append(arrow);
      }
      return row;
    }));
    list.scrollTop = scroll;
    reset.disabled = !stationOrders[countryCode]?.length;
    reset.textContent = "Herstel volgorde " + [...COUNTRIES,RADIO_CARNIVAL_GROUP].find(c => c.code === countryCode).name;
  }
  function updateTarget() {
    const rect = list.getBoundingClientRect();
    const y = Math.max(rect.top + 1, Math.min(rect.bottom - 1, drag.y));
    const row = document.elementFromPoint(rect.left + rect.width / 2, y)?.closest(".order-row");
    if (!row || !list.contains(row)) return;
    drag.target?.classList.remove("before", "after");
    drag.target = row;
    drag.to = Number(row.dataset.index);
    if (drag.from !== drag.to) row.classList.add(drag.to < drag.from ? "before" : "after");
  }
  function scrollAtEdge() {
    if (!drag) return;
    const rect = list.getBoundingClientRect();
    const speed = Math.min(0, drag.y - rect.top - 36) + Math.max(0, drag.y - rect.bottom + 36);
    if (speed) {
      list.scrollTop += Math.sign(speed) * Math.min(12, Math.ceil(Math.abs(speed) / 4));
      updateTarget();
    }
    drag.frame = requestAnimationFrame(scrollAtEdge);
  }
  function finish(commit) {
    if (!drag) return;
    const current = drag;
    drag = null;
    cancelAnimationFrame(current.frame);
    current.row.classList.remove("dragging");
    current.target?.classList.remove("before", "after");
    if (list.hasPointerCapture(current.id)) list.releasePointerCapture(current.id);
    if (commit) move(current.from, current.to);
  }
  list.onpointerdown = event => {
    if (drag || event.button !== 0 || !event.target.closest(".order-grip")) return;
    event.preventDefault();
    const row = event.target.closest("li");
    const from = Number(row.dataset.index);
    drag = {id:event.pointerId, row, from, to:from, y:event.clientY};
    list.setPointerCapture(event.pointerId);
    row.classList.add("dragging");
    scrollAtEdge();
  };
  list.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    drag.y = event.clientY;
    updateTarget();
  };
  list.onpointerup = event => {
    if (drag?.id !== event.pointerId) return;
    drag.y = event.clientY;
    updateTarget();
    finish(true);
  };
  list.onlostpointercapture = list.onpointercancel = event => {
    if (drag?.id === event.pointerId) finish(false);
  };
  toggle.onchange = () => {
    ownOrderEnabled = toggle.checked;
    saveRadioPreference("radio-order-enabled", ownOrderEnabled);
    edit.hidden = !ownOrderEnabled;
    renderStations();
  };
  edit.onclick = () => {
    const previousCarnival = [...group.options].find(option=>option.value==="CARNIVAL");
    if (hasCarnivalTab() && !previousCarnival) group.add(new Option(RADIO_CARNIVAL_GROUP.name,"CARNIVAL"));
    if (!hasCarnivalTab() && previousCarnival) previousCarnival.remove();
    group.value = [...COUNTRIES,RADIO_CARNIVAL_GROUP].some(country => country.code === radioCountryTab) ? radioCountryTab : "NL";
    status.textContent = "";
    draw();
    dialog.showModal();
  };
  group.onchange = () => { draw(); list.scrollTop = 0; status.textContent = ""; };
  reset.onclick = () => {
    delete stationOrders[countryCode];
    status.textContent = "Standaardvolgorde hersteld." + persist();
  };
  document.getElementById("orderDone").onclick = () => dialog.close();
  dialog.addEventListener("keydown", event => event.stopPropagation());
  dialog.addEventListener("close", () => {
    finish(false);
    (edit.getClientRects().length ? edit : document.getElementById("displaySettingsButton")).focus();
  });
})();
