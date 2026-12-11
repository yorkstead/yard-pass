export const THEME_STORAGE_KEY = "yorkstead-theme";

/**
 * Light-first initialization script injected in <head> before paint.
 * Defaults to Light (#F7F6F0 Warm Alabaster Paper) unless the user has
 * explicitly saved "dark" in localStorage["yorkstead-theme"].
 */
export const themeInitScript = `(() => {
  try {
    const stored = window.localStorage.getItem("${THEME_STORAGE_KEY}");
    const isDark = stored === "dark";
    const root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.dataset.theme = isDark ? "dark" : "light";
    root.style.colorScheme = isDark ? "dark" : "light";
  } catch {}
})();`;
