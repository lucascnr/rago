const menu = document.querySelector(".menu-toggle");
const links = document.getElementById("navlinks");

function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  links.classList.toggle("open", open);
}

menu.hidden = false;
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && links.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener("focusin", (event) => {
  if (!links.contains(event.target) && !menu.contains(event.target)) setMenu(false);
});
matchMedia("(max-width: 850px)").addEventListener("change", () => setMenu(false));

// O leitor nativo continua disponível sem JavaScript.
function setupFilm(video) {
  const screen = video.closest(".screen");
  const play = screen.querySelector(".video-play");
  const watch = document.querySelector(".watch");
  const error = document.querySelector(".video-error");

  function showCover(cover) {
    screen.classList.toggle("preview", cover);
    video.controls = !cover;
    video.tabIndex = cover ? -1 : 0;
    play.hidden = !cover;
  }

  function start() {
    showCover(false);
    error.hidden = true;
    screen.scrollIntoView({ block: "center" });
    video.focus({ preventScroll: true });
    video.play().catch(() => {
      if (video.paused && !video.ended) error.hidden = false;
    });
  }

  play.addEventListener("click", start);
  watch.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    start();
  });
  video.addEventListener("playing", () => {
    error.hidden = true;
    showCover(false);
  });
  video.addEventListener("ended", () => {
    const focused = document.activeElement === video;
    showCover(true);
    // Repor a capa em vez de sobrepor o botão ao texto do último fotograma.
    video.load();
    play.querySelector(".film-title").textContent = "Ver novamente";
    play.setAttribute("aria-label", "Ver novamente 00:56 — Apresentação da RAGO");
    document.querySelector(".film-info .services-link").hidden = true;
    document.querySelector(".film-info .next").hidden = false;
    if (focused) play.focus({ preventScroll: true });
  });
  function showError() {
    showCover(false);
    error.hidden = false;
  }
  video.addEventListener("error", showError);
  video.querySelector("source").addEventListener("error", showError);
  showCover(true);
}

function setupCalculator(calculator) {
  const requests = document.getElementById("pedidos");
  const minutes = document.getElementById("minutos");
  const reset = calculator.querySelector("button");
  const number = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 2 });
  function calculate() {
    const count = requests.valueAsNumber;
    const time = minutes.valueAsNumber;
    document.getElementById("quantity").textContent = count;
    document.getElementById("saved").textContent = time;
    document.getElementById("hours").textContent = number.format((count * time) / 60);
    document.getElementById("calculation").textContent =
      count + " pedidos × " + time + (time === 1 ? " minuto" : " minutos") + " ÷ 60";
  }
  calculator.addEventListener("input", calculate);
  reset.addEventListener("click", () => {
    requests.value = requests.defaultValue;
    minutes.value = minutes.defaultValue;
    calculate();
  });
  calculator.querySelector(".sliders").hidden = false;
  reset.hidden = false;
  calculate();
}

function setupContact(form) {
  const feedback = document.getElementById("feedback");
  const manual = document.getElementById("manual");
  const copy = form.querySelector(".copy");
  const address = "contacto@rago.pt";
  const subject = "Pedido de reunião de diagnóstico";

  function message() {
    const data = new FormData(form);
    return [
      "Olá, equipa da RAGO,",
      "",
      "Gostaria de marcar uma reunião de diagnóstico.",
      "Nome: " + data.get("name").trim(),
      "Empresa: " + data.get("empresa").trim(),
      "E-mail: " + data.get("email").trim(),
      "",
      "Processo a melhorar:",
      data.get("processo").trim(),
    ].join("\r\n");
  }

  function clearFeedback() {
    feedback.textContent = "";
    manual.hidden = true;
    manual.querySelector("textarea").value = "";
  }

  form.addEventListener("input", (event) => {
    if (manual.contains(event.target)) return;
    clearFeedback();
    const field = event.target;
    field.setCustomValidity(field.value && !field.value.trim() ? "Preencha este campo." : "");
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearFeedback();
    feedback.textContent =
      "Conclua o envio na aplicação de e-mail. Se não abrir, copie o pedido e envie-o para " + address + ".";
    window.location.href =
      "mailto:" +
      address +
      "?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(message());
  });
  copy.addEventListener("click", async () => {
    if (!form.reportValidity()) return;
    const text = message();
    clearFeedback();
    try {
      await navigator.clipboard.writeText(text);
      feedback.textContent = "Pedido copiado. Cole-o num e-mail e envie-o para " + address + ".";
    } catch {
      const field = manual.querySelector("textarea");
      field.value = text;
      manual.hidden = false;
      field.focus();
      field.select();
    }
  });
  form.hidden = false;
}

const video = document.getElementById("filme");
const calculator = document.querySelector(".calculator");
const form = document.getElementById("contact-form");
if (video) setupFilm(video);
if (calculator) setupCalculator(calculator);
if (form) setupContact(form);
