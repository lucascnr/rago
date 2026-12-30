// Tempo perdido: cada ponto é um dia de trabalho do ano. Quem arrasta vê quantos dias se vão.
// As contas usam só os números do visitante e ficam no navegador; nada segue sem ele enviar o formulário.
(() => {
  const section = document.querySelector(".conta");
  if (!section) return;
  const $ = (selector) => section.querySelector(selector);
  const WEEKS = 46, DAY = 8, DAYS = WEEKS * 5; // semanas de trabalho por ano, horas por dia, dias por ano
  const english = document.documentElement.lang.startsWith("en");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const slider = $("input[type=range]"), price = $(".conta-preco input"), number = $(".conta-dias"), detail = $(".conta-detalhe");
  const format = new Intl.NumberFormat(english ? "en-GB" : "pt-PT", { maximumFractionDigits: 0, useGrouping: "always" });
  const money = new Intl.NumberFormat(english ? "en-GB" : "pt-PT", { style: "currency", currency: "EUR", maximumFractionDigits: 0, useGrouping: "always" });

  const year = $(".conta-ano");
  const dots = Array.from({ length: DAYS }, () => document.createElement("i"));
  year.append(...dots);

  let shown = 0, target = 0, frame = 0, last = 0, lit = 0;
  function paint() {
    const days = Math.round(shown);
    number.textContent = format.format(days);
    for (; lit < days; lit += 1) dots[lit].className = "on";
    for (; lit > days; lit -= 1) dots[lit - 1].className = "";
  }
  function step(now) {
    const elapsed = Math.max(0, Math.min(50, now - last)); // o primeiro fotograma pode trazer uma hora anterior
    last = now;
    shown += (target - shown) * (1 - Math.exp(-elapsed / 90));
    if (Math.abs(target - shown) < .3) shown = target;
    paint();
    frame = shown === target ? 0 : requestAnimationFrame(step);
  }

  function update() {
    const hours = Number(slider.value), total = hours * WEEKS, rate = Number(price.value.replace(",", "."));
    target = Math.round(total / DAY);
    slider.style.setProperty("--cheio", (hours - slider.min) / (slider.max - slider.min));
    const priced = Number.isFinite(rate) && rate > 0 && rate < 1000;
    const cost = priced ? money.format(total * rate) : "";
    $(".conta-horas").textContent = `${hours} h`;
    detail.textContent = english
      ? `That is ${format.format(total)} hours a year${priced ? `, about ${cost}` : ""}.${target === DAYS ? " One person, full time." : ""}`
      : `São ${format.format(total)} horas por ano${priced ? `, cerca de ${cost}` : ""}.${target === DAYS ? " Uma pessoa a tempo inteiro." : ""}`;
    slider.setAttribute("aria-valuetext", english ? `${hours} hours a week, about ${target} working days a year` : `${hours} horas por semana, cerca de ${target} dias de trabalho por ano`);
    if (still.matches) { shown = target; paint(); return; }
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
  }

  let touched = false;
  slider.addEventListener("input", () => { touched = true; update(); });
  price.addEventListener("input", update);

  // Na primeira vez que se vê, os dias acendem-se até ao valor de partida.
  update();
  if (!still.matches) {
    cancelAnimationFrame(frame);
    frame = shown = 0;
    paint();
    const arrival = new IntersectionObserver((entries) => {
      if (!entries.at(-1).isIntersecting) return;
      arrival.disconnect();
      update();
    }, { threshold: .4 });
    arrival.observe(year);
  }

  // O botão leva a conta para o formulário, à vista e sem apagar o que lá estiver escrito.
  const message = document.getElementById("processo");
  let filled = "";
  $(".button").addEventListener("click", () => {
    if (!touched || (message.value.trim() && message.value !== filled)) return;
    filled = english
      ? `My team spends about ${slider.value} hours a week on repetitive tasks.`
      : `A minha equipa passa cerca de ${slider.value} horas por semana em tarefas repetitivas.`;
    message.value = filled;
    message.dispatchEvent(new Event("input", { bubbles: true }));
  });
})();
