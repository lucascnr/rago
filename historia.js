// Página inicial: o scroll conduz o palco. A posição s vai de 0 a 6:
// 0 abertura, 1 vídeo em grande, 2 serviços, 3 a 6 cada um dos serviços.
// Tudo o que se vê é função de s, por isso funciona nos dois sentidos.
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const LAST = 6;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const low = matchMedia("(orientation: landscape) and (max-height: 599px)"); // telemóvel deitado, como em style.css
  const story = $(".viagem"), stage = $(".palco"), board = $(".quadro"), wires = $(".fios");
  const hero = $(".palco .hero"), art = $(".hero-art"), copy = $(".hero-copy"), explore = $(".explore"), slot = $(".lugar");
  const screen = $(".tela"), film = $("#filme"), filmInfo = $(".palco .film-info");
  const scenes = $$(".cena"), echoes = $$(".carta.eco"), steps = $$(".guia a");
  const piece = $(".peca"), chart = $(".grafico"), curve = $(".curva"), chartEnd = $(".fim"), chartArea = $(".area");
  const cards = Object.fromEntries($$(".carta[data-c]").map((card) => [card.dataset.c, card]));

  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const mix = (from, to, t) => from + (to - from) * t;
  const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };

  // Por cena: [x, y, rotação, escala, opacidade]. x e y são frações do quadro.
  const OFF = [.5, .5, 0, .2, 0];
  const WIDE = {
    dados:  [OFF, OFF, [.21, .25, -8, 1.02, 1], [.27, .23, 0, 1.08, 1], [.49, .5, 0, 1.02, 1], [.17, .2, 0, .8, 1], [.5, .5, 0, .5, 0]],
    emails: [OFF, OFF, [.74, .2, 7, .98, 1], [.73, .23, 0, 1.08, 1], [.13, .2, 0, .92, 1], [.83, .2, 0, .8, 1], [.5, .5, 0, .5, 0]],
    docs:   [OFF, OFF, [.8, .7, -6, 1.02, 1], [.73, .7, 0, 1.08, 1], [.13, .8, 0, .92, 1], [.83, .8, 0, .8, 1], [.5, .5, 0, .5, 0]],
    rel:    [OFF, OFF, [.3, .74, 5, 1.04, 1], [.27, .7, 0, 1.08, 1], [.87, .5, 0, .92, 1], [.17, .8, 0, .8, 1], [.5, .5, 0, .9, 0]],
  };
  const NARROW = {
    dados:  [OFF, OFF, [.2, .24, -8, 1, 1], [.24, .2, 0, 1.1, 1], [.5, .5, 0, 1, 1], [.16, .16, 0, .85, 1], [.5, .5, 0, .5, 0]],
    emails: [OFF, OFF, [.76, .18, 7, 1, 1], [.76, .2, 0, 1.1, 1], [.2, .14, 0, .95, 1], [.84, .16, 0, .85, 1], [.5, .5, 0, .5, 0]],
    docs:   [OFF, OFF, [.8, .68, -6, 1, 1], [.76, .7, 0, 1.1, 1], [.8, .14, 0, .95, 1], [.84, .84, 0, .85, 1], [.5, .5, 0, .5, 0]],
    rel:    [OFF, OFF, [.28, .78, 5, 1, 1], [.24, .7, 0, 1.1, 1], [.5, .87, 0, .95, 1], [.16, .84, 0, .85, 1], [.5, .5, 0, .9, 0]],
  };
  const ECHOES = [[.5, .02, 8], [.02, .5, -12], [.55, 1, -5], [1.02, .44, 10]];
  // [de, para, opacidade por cena, curvatura]
  const LINKS = [
    ["emails", "dados", [0, 0, .75, 0, 1, 0, 0], .5],
    ["docs", "dados", [0, 0, .75, 0, 1, 0, 0], -.45],
    ["dados", "rel", [0, 0, .75, 0, 1, 0, 0], .4],
    ["docs", "emails", [0, 0, .75, 0, 0, 0, 0], -.4],
    ["rel", "emails", [0, 0, .75, 0, 0, 0, 0], .35],
    ["dados", "peca", [0, 0, 0, 0, 0, 1, 0], 0],
    ["emails", "peca", [0, 0, 0, 0, 0, 1, 0], 0],
    ["docs", "peca", [0, 0, 0, 0, 0, 1, 0], 0],
    ["rel", "peca", [0, 0, 0, 0, 0, 1, 0], 0],
  ];
  const lines = LINKS.map(() => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const packet = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    path.setAttribute("fill", "none");
    for (const [name, value] of [["width", 26], ["height", 10], ["rx", 5], ["fill", "#51def8"]]) packet.setAttribute(name, value);
    wires.append(path, packet);
    return [path, packet];
  });

  let width = 1, height = 1, scale = 1, step = 1, bar = 0, narrow = false;
  let target = 0, current = 0, visible = true, last = 0;
  let inHero, large, retreat; // [x, y, largura, altura] do vídeo em cada momento

  function onScroll() {
    const box = story.getBoundingClientRect();
    target = clamp((bar - box.top) / step, 0, LAST);
    visible = box.bottom > 0;
  }

  function measure() {
    narrow = innerWidth <= 760;
    bar = parseFloat(getComputedStyle(stage).top) || 0;
    width = board.clientWidth;
    height = board.clientHeight;
    scale = clamp(Math.min(width / 700, height / 540), narrow || low.matches ? .4 : .62, 1.12);
    step = (story.offsetHeight - stage.offsetHeight) / LAST || 1;
    const origin = stage.getBoundingClientRect(), place = slot.getBoundingClientRect(), area = board.getBoundingClientRect();
    const strip = $(".faixa").offsetHeight || (narrow ? 56 : 66);
    // Em ecrãs pequenos o lugar pode ser mais baixo do que o vídeo pede: cabe o que couber, ao centro.
    const heroWidth = narrow || low.matches ? Math.min(place.width, (place.height - strip) * 16 / 9) : place.width;
    const heroHeight = heroWidth * 9 / 16 + strip;
    inHero = [place.left - origin.left + (place.width - heroWidth) / 2, place.top - origin.top + (place.height - heroHeight) / 2, heroWidth, heroHeight];
    // Deitado, a informação do filme fica ao lado dele e não por baixo.
    const below = low.matches ? 30 : filmInfo.offsetHeight + (narrow ? 34 : 30);
    const free = origin.height - below - (low.matches ? 14 : narrow ? 30 : 36);
    const largeWidth = Math.min(origin.width * (narrow ? 1 : .94), (free - strip) * 16 / 9), largeHeight = largeWidth * 9 / 16 + strip;
    large = [(origin.width - largeWidth) / 2, Math.max(low.matches ? 8 : 18, (origin.height - below - largeHeight) / 2), largeWidth, largeHeight];
    retreat = [area.left - origin.left + width * .3, area.top - origin.top + height * .38, width * .4, width * .4 * 9 / 16 + strip];
    onScroll();
  }

  const go = (scene, behavior = still.matches ? "auto" : "smooth") =>
    scrollTo({ top: story.getBoundingClientRect().top + scrollY - bar + scene * step, behavior });

  // Cada cena tem um patamar, para se poder ler sem nada a mexer. A primeira responde logo ao scroll.
  function stagePosition(raw) {
    if (still.matches) return Math.round(raw);
    const scene = Math.min(LAST - 1, Math.floor(raw)), t = raw - scene;
    return scene + (scene === 0 ? smooth(t / .8) : smooth((t - .24) / .62));
  }
  const curveAt = (from, to, control, t) => (1 - t) ** 2 * from + 2 * (1 - t) * t * control + t * t * to;

  function draw(now) {
    const s = stagePosition(current), scene = Math.min(LAST - 1, Math.floor(s)), f = s - scene, time = now / 1000;
    const weight = (n) => clamp(1 - Math.abs(s - n)), layout = narrow ? NARROW : WIDE, at = {};

    // Abertura: o texto sai e a espiral aproxima-se.
    const m = clamp(s);
    art.style.transform = still.matches ? "" : `scale(${(1 + .9 * m * m).toFixed(4)}) rotate(${(-9 * m).toFixed(2)}deg)`;
    art.style.opacity = clamp(1 - clamp((s - .5) / .9)) * (narrow ? .8 : 1);
    for (const element of [...copy.children, explore]) {
      element.style.opacity = clamp(1 - m * 2.6);
      if (element !== explore) element.style.transform = still.matches ? "" : `translateY(${(-90 * m).toFixed(1)}px)`;
    }
    hero.style.visibility = s > 1.45 ? "hidden" : "visible";
    copy.style.pointerEvents = explore.style.pointerEvents = m > .3 ? "none" : "auto";

    // O vídeo é um só: cresce da abertura até ao ecrã todo e recolhe para dar lugar aos cartões.
    const [from, to, t] = s <= 1 ? [inHero, large, m] : [large, retreat, clamp(s - 1)];
    ["left", "top", "width", "height"].forEach((side, i) => { screen.style[side] = mix(from[i], to[i], t).toFixed(1) + "px"; });
    const shown = clamp(1 - (s - 1.45) / .4);
    screen.style.opacity = shown;
    screen.style.visibility = shown > .01 ? "visible" : "hidden";
    if (shown < .05) film.pause();
    const info = clamp(1 - Math.abs(s - 1) * 4);
    filmInfo.style.opacity = info;
    filmInfo.style.visibility = info > .02 ? "visible" : "hidden";

    scenes.forEach((element, n) => {
      const distance = s - (n + 2), opacity = clamp(1 - Math.abs(distance) * 2.1);
      element.style.opacity = opacity;
      element.style.visibility = opacity > .01 ? "visible" : "hidden";
      element.firstElementChild.style.transform = still.matches ? "" : `translateY(${(-distance * 90).toFixed(1)}px)`;
    });

    const mess = weight(2);
    for (const [name, card] of Object.entries(cards)) {
      const a = layout[name][scene], b = layout[name][scene + 1], v = a.map((value, i) => mix(value, b[i], f));
      const drift = still.matches ? 0 : mess, phase = name.length * 1.7 + name.charCodeAt(0);
      const x = v[0] * width + Math.sin(time * .9 + phase) * 9 * drift, y = v[1] * height + Math.cos(time * .75 + phase) * 11 * drift;
      at[name] = [x, y];
      card.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(v[2] + Math.sin(time * .6 + phase) * 1.6 * drift).toFixed(2)}deg) scale(${(v[3] * scale).toFixed(3)})`;
      card.style.opacity = (s < 2 ? clamp((s - 1.4) / .35) : v[4]).toFixed(3);
      card.style.setProperty("--luz", (name === "rel" ? Math.max(weight(3), weight(4)) : weight(4) * (name === "dados" ? 1 : .35)).toFixed(2));
      const gauge = card.lastElementChild, level = clamp(weight(3) * 1.6 - .6);
      gauge.style.opacity = level;
      gauge.firstElementChild.style.transform = `scaleX(${level})`;
    }
    at.peca = [width / 2, height / 2];
    echoes.forEach((card, n) => {
      const [x, y, angle] = ECHOES[n];
      card.style.transform = `translate(${(mix(.5, x, mess) * width).toFixed(1)}px,${(mix(.5, y, mess) * height).toFixed(1)}px) rotate(${angle}deg) scale(${(.72 * scale * mix(.3, 1, mess)).toFixed(3)})`;
      card.style.opacity = (.26 * clamp(mess * 2 - 1)).toFixed(3);
    });

    wires.setAttribute("viewBox", `0 0 ${width} ${height}`);
    const connected = s > 3;
    LINKS.forEach(([start, end, opacities, bend], n) => {
      const [path, packet] = lines[n], [x1, y1] = at[start], [x2, y2] = at[end];
      const opacity = clamp(mix(opacities[scene], opacities[scene + 1], f) * 1.6 - (connected ? .6 : .45)).toFixed(3);
      const turn = bend * (connected ? 1 - weight(4) : 1);
      const cx = (x1 + x2) / 2 - (y2 - y1) * turn, cy = (y1 + y2) / 2 + (x2 - x1) * turn;
      path.setAttribute("d", `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
      path.setAttribute("stroke", connected ? "#51def8" : "#4768bd");
      path.setAttribute("stroke-width", connected ? 3 : 1.8);
      path.style.opacity = packet.style.opacity = opacity;
      let q = still.matches ? .5 : (time * (connected ? .42 : .3) + n * .37) % 1;
      if (!connected && Math.floor(time * .3 + n * .37) % 2) q = 1 - q;
      const angle = Math.atan2(2 * (1 - q) * (cy - y1) + 2 * q * (y2 - cy), 2 * (1 - q) * (cx - x1) + 2 * q * (x2 - cx)) * 180 / Math.PI;
      packet.setAttribute("transform", `translate(${curveAt(x1, x2, cx, q).toFixed(1)} ${curveAt(y1, y2, cy, q).toFixed(1)}) rotate(${angle.toFixed(1)}) translate(-13 -5)`);
    });

    const fitted = smooth(weight(5) * 1.3 - .3), measured = smooth(weight(6) * 1.3 - .3), progress = clamp((s - 5.35) / .6);
    piece.style.opacity = fitted;
    piece.style.transform = still.matches ? "" : `rotate(${((1 - fitted) * (s < 5 ? -70 : 40)).toFixed(1)}deg) scale(${(.3 + .7 * fitted).toFixed(3)})`;
    chart.style.opacity = measured;
    chart.style.transform = `translateY(-50%) scale(${(still.matches ? 1 : .55 + .45 * measured).toFixed(3)})`;
    curve.style.strokeDashoffset = (1 - progress).toFixed(3);
    chartEnd.style.opacity = clamp((progress - .9) * 10);
    chartArea.style.opacity = .13 * progress;

    steps.forEach((link, n) => {
      link.style.setProperty("--f", clamp(s - n).toFixed(3));
      if (Math.round(s) === n + 1) link.setAttribute("aria-current", "step"); else link.removeAttribute("aria-current");
    });
  }

  function loop(now) {
    const elapsed = Math.min(60, now - last);
    last = now;
    if (visible) {
      current = still.matches ? target : current + (target - current) * (1 - Math.exp(-elapsed / 110));
      if (Math.abs(target - current) < .0004) current = target;
      draw(now);
    } else film.pause();
    requestAnimationFrame(loop);
  }

  document.documentElement.dataset.historia = "1";
  addEventListener("scroll", onScroll, { passive: true });
  const sizes = new ResizeObserver(measure);
  for (const element of [board, stage, slot, filmInfo]) sizes.observe(element);
  document.fonts?.ready.then(measure);
  measure();
  current = target;
  draw(0);
  requestAnimationFrame(loop);

  const plain = (event) => event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
  // O filme completo (site.js) pede o ecrã grande quando começa.
  screen.addEventListener("filme:inicio", () => go(1));
  const follow = (selector, scene) => $$(selector).forEach((link) => link.addEventListener("click", (event) => {
    if (!plain(event)) return;
    event.preventDefault();
    go(scene ?? Number(link.dataset.ir));
  }));
  follow(".explore", 1);
  follow(".services-link", 2);
  follow(".guia a");
  scenes.forEach((element, n) => element.addEventListener("focusin", () => { if (Math.round(target) !== n + 2) go(n + 2, "instant"); }));

  // Pedir reunião leva sempre ao formulário, também a partir das outras páginas (/#contacto).
  const form = document.getElementById("contact-form");
  function toForm(behavior) {
    const box = (form.hidden ? form.parentElement : form).getBoundingClientRect();
    scrollTo({ top: box.top + scrollY - bar - 16, behavior });
  }
  $$('a[href="#contacto"]').forEach((link) => link.addEventListener("click", (event) => {
    if (!plain(event)) return;
    event.preventDefault();
    history.pushState(null, "", "#contacto");
    toForm(still.matches ? "auto" : "smooth");
    if (!narrow && matchMedia("(hover: hover)").matches) document.getElementById("name").focus({ preventScroll: true });
  }));
  if (location.hash === "#contacto" && !document.documentElement.dataset.languageScroll) {
    // As fontes e as imagens ainda podem mexer na altura: manter o alvo até a página assentar.
    const arrive = () => toForm("instant");
    const settle = new ResizeObserver(arrive);
    const stop = () => settle.disconnect();
    settle.observe(document.body);
    for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(type, stop, { once: true, passive: true });
    addEventListener("load", () => { arrive(); setTimeout(() => { arrive(); stop(); }, 600); }, { once: true });
  }
})();
