// Página inicial. O scroll é o normal do browser: aqui só se dá movimento ao que já está na página.
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const bar = $(".topbar"), hero = $(".hero"), art = $(".hero-art"), screen = $(".tela"), film = $("#filme");

  // A espiral aproxima-se um pouco à medida que a abertura sai do ecrã.
  let waiting = false;
  function approach() {
    waiting = false;
    const gone = Math.min(1, Math.max(0, scrollY / hero.offsetHeight));
    art.style.transform = still.matches || !gone ? "" : `scale(${(1 + .3 * gone).toFixed(4)}) rotate(${(-7 * gone).toFixed(2)}deg)`;
  }
  addEventListener("scroll", () => {
    if (waiting || scrollY > hero.offsetHeight * 1.2) return;
    waiting = true;
    requestAnimationFrame(approach);
  }, { passive: true });
  approach();

  // Na abertura já há um botão de contacto; o da barra só aparece depois (style.css).
  function measure() {
    for (const [name, selector] of [["--botao", ".nav-actions > .button"], ["--idioma", ".language-switch"]])
      root.style.setProperty(name, $(selector).offsetWidth + "px");
  }
  measure();
  addEventListener("resize", measure);
  document.fonts?.ready.then(measure);
  new IntersectionObserver((entries) => root.toggleAttribute("data-passou", !entries.at(-1).isIntersecting), { rootMargin: `-${bar.offsetHeight}px 0px 0px` })
    .observe($(".hero-actions .button"));

  // Cada ilustração monta-se uma vez, quando chega ao ecrã. Os impulsos param quando sai.
  const watching = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      if (intersectionRatio >= .35) target.classList.add("vista");
      target.classList.toggle("viva", isIntersecting);
    }
  }, { threshold: [0, .35] });
  for (const drawing of $$(".ilustra")) watching.observe(drawing);

  // Ao começar, o filme (site.js) fica ao centro. Quando sai todo do ecrã, para.
  let started = -Infinity;
  screen.addEventListener("filme:inicio", () => {
    started = performance.now();
    const box = screen.getBoundingClientRect(), top = bar.offsetHeight;
    scrollTo({ top: scrollY + box.top - top - Math.max(12, (innerHeight - top - box.height) / 2), behavior: still.matches ? "auto" : "smooth" });
  });
  new IntersectionObserver((entries) => {
    const away = !entries.at(-1).isIntersecting && performance.now() - started > 1500;
    if (away && document.pictureInPictureElement !== film && !document.fullscreenElement) film.pause();
  }).observe(screen);

  // Pedir reunião leva sempre ao formulário, também a partir das outras páginas (/#contacto).
  const form = document.getElementById("contact-form");
  function toForm(behavior) {
    const box = (form.hidden ? form.parentElement : form).getBoundingClientRect();
    scrollTo({ top: box.top + scrollY - bar.offsetHeight - 16, behavior });
  }
  $$('a[href="#contacto"]').forEach((link) => link.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null, "", "#contacto");
    toForm(still.matches ? "auto" : "smooth");
    if (innerWidth > 760 && matchMedia("(hover: hover)").matches) document.getElementById("name").focus({ preventScroll: true });
  }));
  if (location.hash === "#contacto" && !root.dataset.languageScroll) {
    // As fontes e as imagens ainda podem mexer na altura: manter o alvo até a página assentar.
    const arrive = () => toForm("instant");
    const settle = new ResizeObserver(arrive);
    const stop = () => settle.disconnect();
    settle.observe(document.body);
    for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(type, stop, { once: true, passive: true });
    addEventListener("load", () => { arrive(); setTimeout(() => { arrive(); stop(); }, 600); }, { once: true });
  }

  root.dataset.inicio = "1"; // correu até ao fim: language.js mantém o estado inicial das animações
})();
