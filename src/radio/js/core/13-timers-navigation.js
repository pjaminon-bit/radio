/* =========================================================
   PERIODIC REFRESH
   ========================================================= */

window.setInterval(
  () =>
    refreshMetadata(),
  METADATA_REFRESH
);


window.setInterval(
  () =>
    refreshProgram(),
  PROGRAM_REFRESH
);


// Hervat na tabwissel of Windows-ontgrendeling, zonder een tweede polling-lus.
function refreshAfterForegroundResume() {
  if (document.visibilityState !== "visible") return;

  refreshMetadata();
  refreshProgram();
  updateSleepTimer();

  // Publiceer de reeds bekende track opnieuw als Windows de mediakaart verloor.
  if (isPlaybackActive() && !isCasting()) {
    updateMediaSession();
    setMediaSessionPlaybackState("playing");
  }
}

document.addEventListener("visibilitychange", refreshAfterForegroundResume);
window.addEventListener("focus", refreshAfterForegroundResume);


/* =========================================================
   SLEEP TIMER
   ========================================================= */

const sleepTimerToggle = document.getElementById("sleepTimerToggle");
const sleepWrap = sleepButton.closest(".sleep-wrap");
const sleepVisibilityPreference = readRadioPreference("radio-show-sleep-timer");
// New visitors start with the feature off; preserve an already-running
// timer from before this setting existed, unless globally disabled.
// No periodic wakeups when the countdown is inactive.
let sleepTimerInterval = null;
let sleepTimerVisible = !disabledMenu.has("sleep") &&
  (sleepVisibilityPreference === "true" ||
   (sleepVisibilityPreference === null && sleepUntil > Date.now()));

function applySleepTimerVisibility() {
  sleepTimerToggle.checked = sleepTimerVisible;
  sleepWrap.hidden = !sleepTimerVisible;
  if (!sleepTimerVisible) {
    closeSleepMenu();
    if (sleepUntil) setSleepTimer(0);
  }
}
sleepTimerToggle.addEventListener("change", () => {
  sleepTimerVisible = !disabledMenu.has("sleep") && sleepTimerToggle.checked;
  saveRadioPreference("radio-show-sleep-timer", sleepTimerVisible);
  applySleepTimerVisibility();
});
applySleepTimerVisibility();

function openSleepMenu() {
  if (!sleepTimerVisible) return;

  sleepMenu.hidden =
    false;


  sleepButton.setAttribute(
    "aria-expanded",
    "true"
  );

}


function closeSleepMenu() {

  sleepMenu.hidden =
    true;


  sleepCustomWrap.hidden =
    true;


  sleepCustomError.hidden =
    true;


  sleepButton.setAttribute(
    "aria-expanded",
    "false"
  );

}


sleepButton.addEventListener(
  "click",
  event => {

    event.stopPropagation();


    if (
      sleepMenu.hidden
    ) {

      openSleepMenu();

    }

    else {

      closeSleepMenu();

    }

  }
);


document
  .querySelectorAll(
    ".sleep-option"
  )
  .forEach(
    button => {

      button.addEventListener(
        "click",
        () => {

          if (
            button.dataset.custom ===
              "true"
          ) {

            sleepCustomWrap.hidden =
              !sleepCustomWrap.hidden;


            sleepCustomError.hidden =
              true;


            if (
              !sleepCustomWrap.hidden
            ) {

              sleepCustomInput
                .focus();


              sleepCustomInput
                .select();

            }


            return;

          }


          setSleepTimer(
            Number(
              button.dataset.minutes
            )
          );


          closeSleepMenu();

        }
      );

    }
  );


sleepCustomForm.addEventListener(
  "submit",
  event => {

    event.preventDefault();


    const minutes =
      Number(
        sleepCustomInput.value
      );


    const valid =
      Number.isInteger(
        minutes
      ) &&
      minutes >= 1 &&
      minutes <=
        MAX_SLEEP_MINUTES;


    sleepCustomError.hidden =
      valid;


    if (!valid) {

      sleepCustomInput.focus();

      return;

    }


    setSleepTimer(
      minutes
    );


    sleepCustomInput.value =
      "";


    closeSleepMenu();

  }
);


sleepCustomInput.addEventListener(
  "input",
  () => {

    sleepCustomError.hidden =
      true;

  }
);


document.addEventListener(
  "click",
  event => {

    if (
      !event.target.closest(
        ".sleep-wrap"
      )
    ) {

      closeSleepMenu();

    }

  }
);


function setSleepTimer(
  minutes
) {

  if (
    minutes === 0
  ) {

    sleepUntil =
      0;


    removeRadioPreference("radio-sleep-until");


    updateSleepTimer();


    return;

  }


  if (
    !sleepTimerVisible ||
    !Number.isInteger(
      minutes
    ) ||
    minutes < 1 ||
    minutes >
      MAX_SLEEP_MINUTES
  ) {

    return;

  }


  sleepUntil =
    Date.now() +
    minutes *
    60000;


  saveRadioPreference("radio-sleep-until", sleepUntil);


  updateSleepTimer();

}


function stopSleepTimerClock() {
  if (sleepTimerInterval !== null) {
    window.clearInterval(sleepTimerInterval);
    sleepTimerInterval = null;
  }
}

function updateSleepTimer() {
  if (!sleepUntil) {
    stopSleepTimerClock();
    sleepButton.classList.remove("active");
    if (sleepText.textContent !== "") sleepText.textContent = "";
    return;
  }

  const remaining = sleepUntil - Date.now();
  if (remaining <= 0) {
    sleepUntil = 0;
    stopSleepTimerClock();
    removeRadioPreference("radio-sleep-until");
    sleepButton.classList.remove("active");
    if (sleepText.textContent !== "") sleepText.textContent = "";
    if (!audio.paused) pause("Slaaptimer afgelopen");
    return;
  }

  const totalSeconds = Math.ceil(remaining / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const label = `${minutes}:${String(seconds).padStart(2, "0")}`;
  if (!sleepButton.classList.contains("active")) sleepButton.classList.add("active");
  if (sleepText.textContent !== label) sleepText.textContent = label;
  // Restored timers and foreground resumes use this same clock.
  // Expiry stays based on the absolute deadline, even after throttling.
  if (sleepTimerInterval === null) sleepTimerInterval = window.setInterval(updateSleepTimer, 1000);
}


/* =========================================================
   NEXT / PREVIOUS
   ========================================================= */

function moveStation(
  direction
) {
  if (radioAwaitingStation) return;

  const order =
    getVisibleDisplayOrder()
      .map(
        item =>
          item.index
      );


  if (
    !order.length
  ) {

    return;

  }


  const position =
    order.indexOf(
      currentIndex
    );


  let target;


  if (
    position < 0
  ) {

    target =
      direction > 0
        ? order[0]
        : order[
            order.length - 1
          ];

  }

  else {

    target =
      order[
        (
          position +
          direction +
          order.length
        ) %
        order.length
      ];

  }


  selectStation(
    target,
    isPlaybackActive()
  );

}


function nextStation() {

  moveStation(
    1
  );

}


function previousStation() {

  moveStation(
    -1
  );

}


/* =========================================================
   KEYBOARD
   ========================================================= */

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeSleepMenu();
    closeRouteMenu();
    return;
  }
  const target = event.target;
  const interactive = target?.closest?.(
    "button, input, textarea, select, a, [contenteditable], [role='slider'], [role='textbox']"
  );
  // Knoppen voeren op Space al een native click uit: voorkom een tweede toggle.
  if (
    event.repeat || event.isComposing ||
    event.altKey || event.ctrlKey || event.metaKey || interactive
  ) return;

  if (event.code === "Space") {
    event.preventDefault();
    togglePlay();
  }
  else if (event.key === "ArrowRight") {
    event.preventDefault();
    nextStation();
  }
  else if (event.key === "ArrowLeft") {
    event.preventDefault();
    previousStation();
  }
});


