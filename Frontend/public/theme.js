(function () {
  if (window.guitarDBTheme) return;

  const key = "guitardb-theme";
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  const listeners = new Set();
  let preference = null;
  let notice = null;
  let snapshot;

  function valid(value) {
    return value === "light" || value === "dark";
  }

  function diagnose(message, error) {
    notice = message;
    console.warn(message, error);
  }

  try {
    const saved = window.localStorage.getItem(key);
    if (valid(saved)) preference = saved;
    else if (saved !== null)
      diagnose("Saved theme preference is invalid. Using your system theme.");
  } catch (error) {
    diagnose(
      "Theme storage is unavailable. Changes apply in this tab only.",
      error,
    );
  }

  function update() {
    const theme = preference || (system.matches ? "dark" : "light");
    root.dataset.colorMode = theme;
    root.dataset.lightTheme = "light";
    root.dataset.darkTheme = "dark_dimmed";
    root.style.colorScheme = theme;
    snapshot = { theme, notice };
    listeners.forEach((listener) => listener());
  }

  window.guitarDBTheme = {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    toggle() {
      preference = snapshot.theme === "light" ? "dark" : "light";
      notice = null;
      try {
        window.localStorage.setItem(key, preference);
      } catch (error) {
        diagnose(
          "Theme could not be saved. Changes apply in this tab only.",
          error,
        );
      }
      update();
    },
  };
  system.addEventListener("change", () => {
    if (preference === null) update();
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== key && event.key !== null) return;
    notice = null;
    preference = valid(event.newValue) ? event.newValue : null;
    if (event.newValue !== null && !valid(event.newValue))
      diagnose("Saved theme preference is invalid. Using your system theme.");
    update();
  });
  update();
})();
