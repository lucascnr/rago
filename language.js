/* Browser language suggests a translation. Only a visitor choice can redirect. */
(() => {
  const preferenceKey = "rago-language";
  const routes = [
    { pt: "/", en: "/en/" },
    { pt: "/especialista/", en: "/en/specialist/" },
    { pt: "/privacidade/", en: "/en/privacy/" },
  ];
  const normalisePath = (path) => path.replace(/index\.html$/, "").replace(/\/?$/, "/");
  const path = normalisePath(location.pathname);
  const route = routes.find(({ pt, en }) => path === pt || path === en);
  if (!route) return;
  const current = path === route.en ? "en" : "pt";
  const isLanguage = (value) => value === "pt" || value === "en";
  function readPreference() {
    try {
      const value = localStorage.getItem(preferenceKey);
      if (isLanguage(value)) return value;
    } catch { /* Storage can be disabled. */ }
    return null;
  }
  function remember(language) {
    try { localStorage.setItem(preferenceKey, language); return true; }
    catch { return false; }
  }
  function browserPreference() {
    const languages = navigator.languages?.length ? navigator.languages : [navigator.language].filter(Boolean);
    for (const language of languages) {
      const base = language.toLowerCase().split(/[-_]/)[0];
      if (isLanguage(base)) return base;
    }
    return languages.length ? "en" : "pt";
  }
  const url = new URL(location.href);
  const selected = url.searchParams.get("lang");
  const explicitlySelected = isLanguage(selected);
  const saved = explicitlySelected ? remember(selected) : false;
  const preference = explicitlySelected ? selected : readPreference();
  // Respect explicit English URLs even when the browser defaults to Portuguese.
  const desired = explicitlySelected ? selected : current === "en" ? "en" : preference || current;
  if (desired !== current) {
    url.pathname = route[desired];
    if (explicitlySelected && saved) url.searchParams.delete("lang");
    location.replace(url.href);
    return;
  }
  if (explicitlySelected && saved) {
    url.searchParams.delete("lang");
    history.replaceState(history.state, "", url.href);
  }
  // Keep the equivalent page, query parameters and section when switching language.
  function updateLinks() {
    for (const link of document.querySelectorAll("[data-language]")) {
      const language = link.dataset.language;
      if (!isLanguage(language)) continue;
      const target = new URL(location.href);
      target.pathname = route[language];
      target.searchParams.set("lang", language);
      link.href = target.href;
    }
    // If the visitor chose a language but persistence is unavailable, retain the
    // explicit selection when following internal links to another page.
    if (explicitlySelected && !saved) {
      for (const link of document.querySelectorAll('a[href^="/"]:not([data-language])')) {
        const target = new URL(link.href, location.href);
        if (target.origin === location.origin && routes.some(r => r[current] === normalisePath(target.pathname))) {
          target.searchParams.set("lang", current);
          link.href = target.href;
        }
      }
    }
  }
  document.addEventListener("DOMContentLoaded", () => {
    updateLinks();
    if (current === "pt" && !preference && browserPreference() === "en") {
      const hint = document.querySelector(".language-hint");
      if (hint) hint.hidden = false;
    }
  });
  window.addEventListener("hashchange", updateLinks);
})();
