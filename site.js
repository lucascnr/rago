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
function setupFilm(video, language = "pt") {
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
    play.querySelector(".film-title").textContent = language === "en" ? "Watch again" : "Ver novamente";
    play.setAttribute("aria-label", language === "en" ? "Watch again, 00:56, RAGO introduction" : "Ver novamente 00:56 — Apresentação da RAGO");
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

function setupContact(form, language = "pt") {
  const ui = language === "en" ? {
    greeting: "Hello RAGO team,",
    request: "I would like to arrange a discovery meeting.",
    name: "Name", company: "Company", email: "Email", process: "What I would like to improve",
    unspecified: "Not provided",
    pending: "Preparing secure delivery…",
    unavailable: "Direct delivery is unavailable. You can copy your request and email it to ",
    verification: "Security verification could not be completed. Try again or copy your request.",
    expired: "Verification expired. Complete it again and try sending.",
    required: "Please fill in this field.",
    sending: "Sending your request…",
    success: "Thank you! We’ve received your request. We’ll be in touch to arrange a meeting.",
    failure: "We couldn’t confirm delivery. Your details are still here. Try again or copy your request.",
    copied: "Request copied. Paste it into an email and send it to ",
  } : {
    greeting: "Olá, equipa da RAGO,",
    request: "Gostaria de marcar uma reunião de diagnóstico.",
    name: "Nome", company: "Empresa", email: "E-mail", process: "O que gostaria de melhorar",
    unspecified: "Não indicado",
    pending: "A preparar o envio seguro…",
    unavailable: "O envio direto está indisponível. Pode copiar o pedido e enviá-lo para ",
    verification: "Não foi possível verificar o envio. Tente novamente ou copie o pedido.",
    expired: "A verificação expirou. Confirme-a novamente e tente enviar.",
    required: "Preencha este campo.",
    sending: "A enviar o pedido…",
    success: "Obrigado! O seu pedido foi recebido. Entraremos em contacto para combinar a reunião.",
    failure: "Não foi possível confirmar o envio. Os seus dados foram mantidos. Tente novamente ou copie o pedido.",
    copied: "Pedido copiado. Cole-o num e-mail e envie-o para ",
  };
  const feedback = document.getElementById("feedback");
  const manual = document.getElementById("manual");
  const copy = form.querySelector(".copy");
  const submit = form.querySelector('button[type="submit"]');
  const widget = document.getElementById("diagnostic-turnstile");
  const address = "contacto@rago.pt";
  let token = "";
  let widgetId;
  let sending = false;
  let requestId = "";
  let lastPayload = "";
  let unavailable = false;

  function fields() {
    const data = new FormData(form);
    return Object.fromEntries(["name", "empresa", "email", "processo"]
      .map((key) => [key, String(data.get(key) || "").trim()]));
  }

  function message() {
    const data = fields();
    return [
      ui.greeting,
      "",
      ui.request,
      ui.name + ": " + data.name,
      ui.company + ": " + (data.empresa || ui.unspecified),
      ui.email + ": " + data.email,
      "",
      ui.process + ":",
      data.processo || ui.unspecified,
    ].join("\r\n");
  }

  function clearFeedback() {
    feedback.textContent = "";
    manual.hidden = true;
    manual.querySelector("textarea").value = "";
  }

  function updateButton() {
    submit.disabled = sending || unavailable || !token;
    copy.disabled = sending;
    form.setAttribute("aria-busy", String(sending));
    for (const field of form.querySelectorAll("input[name], textarea[name]")) {
      if (["name", "empresa", "email", "processo"].includes(field.name)) field.readOnly = sending;
    }
  }

  function disableOnline() {
    unavailable = true;
    token = "";
    updateButton();
    feedback.textContent = ui.unavailable + address + ".";
  }

  async function loadVerification() {
    try {
      const response = await fetch("/api/diagnostico", { cache: "no-store" });
      if (!response.ok) throw new Error("unavailable");
      const config = await response.json();
      if (typeof config.siteKey !== "string" || !config.siteKey) throw new Error("unavailable");
      if (!window.turnstile) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
          script.async = true;
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }
      widgetId = window.turnstile.render(widget, {
        sitekey: config.siteKey,
        action: "diagnostico",
        language,
        size: widget.clientWidth >= 300 ? "flexible" : "compact",
        appearance: "interaction-only",
        callback(value) {
          token = value;
          if (feedback.textContent === ui.pending || feedback.textContent === ui.verification) feedback.textContent = "";
          updateButton();
        },
        "expired-callback"() { token = ""; updateButton(); },
        "error-callback"() {
          token = "";
          updateButton();
          feedback.textContent = ui.verification;
        },
      });
    } catch {
      disableOnline();
    }
  }

  form.addEventListener("input", (event) => {
    if (manual.contains(event.target) || sending) return;
    if (event.target.name && ["name", "empresa", "email", "processo"].includes(event.target.name)) {
      if (!unavailable) clearFeedback();
      const field = event.target;
      field.setCustomValidity(field.required && !field.value.trim() ? ui.required : "");
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending || unavailable || !token || !form.reportValidity()) return;
    const data = fields();
    const fingerprint = JSON.stringify(data);
    if (!requestId || fingerprint !== lastPayload) {
      requestId = crypto.randomUUID();
      lastPayload = fingerprint;
    }
    clearFeedback();
    sending = true;
    updateButton();
    feedback.textContent = ui.sending;
    try {
      const response = await fetch("/api/diagnostico", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, token, requestId }),
        signal: AbortSignal.timeout(30000),
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) throw new Error(result.error || "delivery");
      form.reset();
      requestId = "";
      lastPayload = "";
      feedback.textContent = ui.success;
    } catch (error) {
      feedback.textContent = error.message === "verification"
        ? ui.expired
        : ui.failure;
    } finally {
      token = "";
      sending = false;
      if (widgetId !== undefined && window.turnstile) {
        try { window.turnstile.reset(widgetId); } catch { disableOnline(); }
      }
      updateButton();
    }
  });

  copy.addEventListener("click", async () => {
    if (!form.reportValidity()) return;
    const text = message();
    clearFeedback();
    try {
      await navigator.clipboard.writeText(text);
      feedback.textContent = ui.copied + address + ".";
    } catch {
      const field = manual.querySelector("textarea");
      field.value = text;
      manual.hidden = false;
      field.focus();
      field.select();
    }
  });
  form.hidden = false;
  feedback.textContent = ui.pending;
  updateButton();
  loadVerification();
}

function setupEmailCopy(button, address, feedback, language = "pt") {
  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      feedback.textContent = language === "en" ? "Email address copied." : "Endereço de e-mail copiado.";
    } catch {
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(address);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      feedback.textContent = language === "en" ? "Select the email address to copy it." : "Copie o endereço de e-mail selecionando o texto.";
    }
  });
}

const video = document.getElementById("filme");
const language = document.documentElement.lang.startsWith("en") ? "en" : "pt";
const form = document.getElementById("contact-form");
if (video) setupFilm(video, language);
if (form) setupContact(form, language);

const emailCopy = document.querySelector(".copy-email");
if (emailCopy) setupEmailCopy(emailCopy, document.getElementById("contact-email-address"), document.getElementById("copy-email-feedback"), language);
