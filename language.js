/* Mark JavaScript before the first paint. If the homepage story does not start,
   its content goes back to the plain, sequential layout. */
document.documentElement?.classList.add("js");
window.addEventListener("load", () => {
  if (document.querySelector(".viagem") && !document.documentElement.dataset.historia) document.documentElement.classList.remove("js");
});

/* Language changes follow an explicit or saved visitor choice. */
(() => {
  const preferenceKey = "rago-language";
  // One-use navigation state, not a saved preference or form data.
  const scrollKey = "_rago_scroll";
  const scrollMarkers = "main > section, .privacy-copy > header, .privacy-copy h2[id], footer";
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  function scrollBounds() {
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const bar = document.querySelector(".topbar")?.getBoundingClientRect().height || 0;
    // Use corresponding section starts, so translated text of different lengths
    // does not move the reader into the wrong section. The sticky story is one
    // section: its relative progress corresponds to the same animated scene.
    const starts = Array.from(document.querySelectorAll(scrollMarkers), element =>
      Math.max(0, element.getBoundingClientRect().top + window.scrollY - bar));
    return { max, starts };
  }
  function captureScroll() {
    const { max, starts } = scrollBounds();
    const y = clamp(window.scrollY, 0, max);
    if (y <= 1) return "top";
    if (max - y <= 2) return "bottom";
    let index = -1;
    for (let i = 0; i < starts.length; i++) if (starts[i] <= y) index = i;
    const start = index < 0 ? 0 : starts[index];
    const end = Math.min(max, starts[index + 1] ?? max);
    const progress = end > start ? clamp((y - start) / (end - start), 0, 1) : 0;
    return [index, progress.toFixed(5), (max ? y / max : 0).toFixed(5)].join(":");
  }
  function parseScroll(value) {
    if (value === "top" || value === "bottom") return value;
    if (!value || !/^-?\d{1,2}:\d(?:\.\d{1,5})?:\d(?:\.\d{1,5})?$/.test(value)) return null;
    const [index, progress, fallback] = value.split(":").map(Number);
    return index >= -1 && progress >= 0 && progress <= 1 && fallback >= 0 && fallback <= 1
      ? { index, progress, fallback } : null;
  }
  function restoreScroll(position) {
    const { max, starts } = scrollBounds();
    let top = position === "bottom" ? max : 0;
    if (typeof position === "object") {
      const { index, progress, fallback } = position;
      if (index >= starts.length) top = max * fallback;
      else {
        const start = index < 0 ? 0 : starts[index];
        const end = Math.min(max, starts[index + 1] ?? max);
        top = start + Math.max(0, end - start) * progress;
      }
    }
    window.scrollTo({ top: clamp(top, 0, max), behavior: "instant" });
  }
  function restoreOnArrival(position) {
    // Suppress the homepage's normal #contacto arrival jump for a language
    // switch. It must not interfere with ordinary links directly to the form.
    document.documentElement.dataset.languageScroll = "1";
    let active = true;
    const stop = () => {
      active = false;
      for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) window.removeEventListener(type, stop);
      delete document.documentElement.dataset.languageScroll;
    };
    const apply = () => { if (active) restoreScroll(position); };
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) window.addEventListener(type, stop, { passive: true, once: true });
    document.addEventListener("DOMContentLoaded", () => { apply(); window.requestAnimationFrame(apply); }, { once: true });
    window.addEventListener("load", () => {
      apply();
      Promise.resolve(document.fonts?.ready).then(() => {
        if (!active) return;
        apply();
        window.requestAnimationFrame(() => { apply(); stop(); });
      });
    }, { once: true });
  }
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
  const scroll = explicitlySelected ? parseScroll(url.searchParams.get(scrollKey)) : null;
  if (scroll) restoreOnArrival(scroll);
  if (url.searchParams.has(scrollKey) || (explicitlySelected && saved)) {
    url.searchParams.delete(scrollKey);
    if (explicitlySelected && saved) url.searchParams.delete("lang");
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
  document.addEventListener("click", event => {
    const link = event.target.closest?.("[data-language]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === "_blank") return;
    const language = link.dataset.language;
    if (!isLanguage(language) || language === current) return;
    const target = new URL(link.href, location.href);
    if (target.origin !== location.origin || normalisePath(target.pathname) !== route[language]) return;
    // Only an ordinary click/keyboard activation of the switch carries the
    // current position. Copying a link or opening a new tab stays normal.
    event.preventDefault();
    target.searchParams.set(scrollKey, captureScroll());
    location.assign(target.href);
  });
  document.addEventListener("DOMContentLoaded", updateLinks);
  window.addEventListener("hashchange", updateLinks);
})();
