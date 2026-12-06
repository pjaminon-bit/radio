
    (() => {
      const stored = readRadioPreference("radio-theme");
      document.documentElement.dataset.theme = ["light", "dark"].includes(stored)
        ? stored : "system";
    })();
  