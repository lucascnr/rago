// Um só vídeo: capa parada com um play grande. Nada toca até haver um clique, e o filme começa logo com som.
// O leitor nativo continua disponível sem JavaScript.
function setupFilm(video, language = "pt") {
  const screen = video.closest(".tela");
  const play = screen.querySelector(".tocar");
  const watch = document.querySelector(".watch");
  const error = document.querySelector(".video-error");

  function showCover(cover) {
    screen.classList.toggle("capa", cover);
    video.controls = !cover;
    video.tabIndex = cover ? -1 : 0;
    play.hidden = !cover;
  }

  function start() {
    showCover(false);
    error.hidden = true;
    screen.dispatchEvent(new Event("filme:inicio"));
    video.focus({ preventScroll: true });
    video.muted = false;
    video.play().catch(() => {
      if (video.paused && !video.ended && !screen.classList.contains("capa")) error.hidden = false;
    });
  }

  play.addEventListener("click", start);
  watch.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    start();
  });
  video.addEventListener("playing", () => { error.hidden = true; });
  video.addEventListener("ended", () => {
    const focused = document.activeElement === video;
    showCover(true);
    video.load(); // volta ao início e à capa
    play.querySelector(".film-title").textContent = language === "en" ? "Watch again" : "Ver novamente";
    play.setAttribute("aria-label", language === "en" ? "Watch again, 00:56, RAGO introduction" : "Ver novamente 00:56 — Apresentação da RAGO");
    document.querySelector(".film-info .services-link").hidden = true;
    document.querySelector(".film-info .next").hidden = false;
    if (focused) play.focus({ preventScroll: true });
  });
  function showError() {
    if (!screen.classList.contains("capa")) error.hidden = false;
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
    unavailable: "Direct delivery is unavailable. Please send your request by email to ",
    verification: "Security verification could not be completed. Try again or send your request by email.",
    expired: "Verification expired. Complete it again and try sending.",
    required: "Please fill in this field.",
    sending: "Sending your request…",
    success: "Thank you! We’ve received your request. We’ll be in touch to arrange a meeting.",
    failure: "We couldn’t confirm delivery. Your details are still here. Try again or send your request by email.",
    subject: "Discovery meeting request",
    emailed: "Check the email that opened and send it. If nothing opened, copy the text below and send it to ",
  } : {
    greeting: "Olá, equipa da RAGO,",
    request: "Gostaria de marcar uma reunião de diagnóstico.",
    name: "Nome", company: "Empresa", email: "E-mail", process: "O que gostaria de melhorar",
    unspecified: "Não indicado",
    pending: "A preparar o envio seguro…",
    unavailable: "O envio direto está indisponível. Envie o pedido por e-mail para ",
    verification: "Não foi possível verificar o envio. Tente novamente ou envie o pedido por e-mail.",
    expired: "A verificação expirou. Confirme-a novamente e tente enviar.",
    required: "Preencha este campo.",
    sending: "A enviar o pedido…",
    success: "Obrigado! O seu pedido foi recebido. Entraremos em contacto para combinar a reunião.",
    failure: "Não foi possível confirmar o envio. Os seus dados foram mantidos. Tente novamente ou envie o pedido por e-mail.",
    subject: "Pedido de reunião de diagnóstico",
    emailed: "Confirme e envie o e-mail que se abriu. Se nada abriu, copie o texto abaixo e envie-o para ",
  };
  const feedback = document.getElementById("feedback");
  const manual = document.getElementById("manual");
  const email = form.querySelector(".email-request");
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
    submit.hidden = unavailable; // sem envio direto, o e-mail passa a ser a ação principal
    email.disabled = sending;
    email.classList.toggle("outline", !unavailable);
    form.setAttribute("aria-busy", String(sending));
    for (const field of form.querySelectorAll("input[name], textarea[name]")) {
      if (["name", "empresa", "email", "processo"].includes(field.name)) field.readOnly = sending;
    }
  }

  function disableOnline() {
    unavailable = true;
    token = "";
    email.hidden = false;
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
          email.hidden = false;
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
      if (unavailable) manual.hidden = true; // o texto mostrado deixou de corresponder ao formulário
      else clearFeedback();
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
      email.hidden = true;
      feedback.textContent = ui.success;
    } catch (error) {
      email.hidden = false;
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

  email.addEventListener("click", () => {
    if (!form.reportValidity()) return;
    const text = message();
    // O browser não diz se há programa de e-mail: o texto fica também à vista, para nada se perder.
    manual.querySelector("textarea").value = text;
    manual.hidden = false;
    feedback.textContent = ui.emailed + address + ".";
    window.location.href = "mailto:" + address + "?subject=" + encodeURIComponent(ui.subject) + "&body=" + encodeURIComponent(text);
  });
  // O e-mail é uma alternativa: só aparece quando o envio direto falha.
  email.hidden = true;
  form.hidden = false;
  feedback.textContent = ui.pending;
  updateButton();
  // A verificação é pesada e só serve para enviar: carrega quando o formulário está a um ecrã de distância,
  // para não disputar o processador com a entrada da página.
  if (typeof IntersectionObserver === "function") {
    const approach = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      approach.disconnect();
      loadVerification();
    }, { rootMargin: "100% 0px" });
    approach.observe(form);
  } else loadVerification();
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

// Keep the full privacy notice at its stable URL, and read it in-place on the
// commercial pages. No form values are copied, persisted or transmitted.
function privacyDestination(link, base) {
  try {
    const url = new URL(link.href, base);
    if (url.origin === new URL(base).origin &&
        ["/privacidade/", "/en/privacy/"].includes(url.pathname) &&
        (!link.target || link.target === "_self") && !link.hasAttribute("download")) return url;
  } catch { /* Leave ordinary navigation intact. */ }
  return null;
}

function safePrivacyHref(value, base) {
  try {
    const url = new URL(value, base);
    return ["https:", "mailto:"].includes(url.protocol) || url.origin === new URL(base).origin ? url.href : null;
  } catch { return null; }
}

function copyPrivacyContent(source, destination, base) {
  const allowed = new Set(["P", "H2", "H3", "UL", "OL", "LI", "STRONG", "EM", "B", "I", "A", "SPAN", "BR"]);
  // Layout wrappers are read through; navigation (index, back link) is left out.
  const wrappers = new Set(["DIV", "HEADER"]);
  function append(node, parent) {
    if (node.nodeType === 3) {
      parent.append(document.createTextNode(node.textContent));
      return;
    }
    if (node.nodeType !== 1) return;
    if (wrappers.has(node.tagName)) {
      for (const child of node.childNodes) append(child, parent);
      return;
    }
    if (!allowed.has(node.tagName)) return;
    const element = document.createElement(node.tagName.toLowerCase());
    if (node.tagName === "A") {
      const href = safePrivacyHref(node.getAttribute("href") || "", base);
      if (href) {
        element.href = href;
        // External help and email links cannot replace the in-progress form.
        element.target = "_blank";
        element.rel = "noopener noreferrer";
      }
    }
    if (node.classList.contains("privacy-date")) element.className = "privacy-date";
    for (const child of node.childNodes) append(child, element);
    parent.append(element);
  }
  // The dialog header supplies the accessible title; copy every substantive
  // block after the policy page's H1 without retaining executable markup.
  for (const child of source.childNodes) append(child, destination);
}

function setupPrivacyDialog(language) {
  if (!("HTMLDialogElement" in window) || typeof HTMLDialogElement.prototype.showModal !== "function") return;
  const links = [...document.querySelectorAll('a[href]')].filter(link => privacyDestination(link, location.href));
  if (!links.length) return;
  const ui = language === "en" ? {
    title: "Privacy policy", close: "Close", loading: "Loading the privacy policy…",
    failure: "The privacy policy could not be loaded here. You can open it in a new tab without losing your form.",
    open: "Open privacy policy in a new tab",
  } : {
    title: "Política de privacidade", close: "Fechar", loading: "A carregar a política de privacidade…",
    failure: "Não foi possível carregar a política aqui. Pode abri-la num novo separador sem perder o formulário.",
    open: "Abrir a política de privacidade num novo separador",
  };
  const dialog = document.createElement("dialog");
  dialog.className = "privacy-dialog";
  dialog.setAttribute("aria-labelledby", "privacy-dialog-title");
  const header = document.createElement("div");
  header.className = "privacy-dialog-header";
  const title = document.createElement("h2");
  title.id = "privacy-dialog-title";
  title.textContent = ui.title;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "privacy-dialog-close";
  close.textContent = ui.close;
  close.setAttribute("autofocus", "");
  header.append(title, close);
  const content = document.createElement("div");
  content.className = "privacy-dialog-content";
  content.tabIndex = 0;
  content.setAttribute("role", "region");
  content.setAttribute("aria-labelledby", title.id);
  dialog.append(header, content);
  document.body.append(dialog);

  let opener = null;
  let pageScroll = null;
  let generation = 0;
  const cached = new Map();
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    generation++;
    document.body.classList.remove("privacy-dialog-open");
    opener?.focus({ preventScroll: true });
    if (pageScroll) window.scrollTo({ left: pageScroll.x, top: pageScroll.y, behavior: "instant" });
    opener = null;
    pageScroll = null;
  });

  async function load(url, requestGeneration) {
    try {
      let policy = cached.get(url.pathname);
      if (!policy) {
        const response = await fetch(url.href, { credentials: "same-origin", redirect: "error", signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error("unavailable");
        const parsed = new DOMParser().parseFromString(await response.text(), "text/html");
        policy = parsed.querySelector(".privacy-copy");
        if (!policy || !policy.querySelector("h1")) throw new Error("missing policy");
        cached.set(url.pathname, policy);
      }
      if (!dialog.open || requestGeneration !== generation) return;
      content.replaceChildren();
      copyPrivacyContent(policy, content, url.href);
      content.scrollTop = 0;
    } catch {
      if (!dialog.open || requestGeneration !== generation) return;
      const message = document.createElement("p");
      message.setAttribute("role", "status");
      message.textContent = ui.failure;
      const fallback = document.createElement("a");
      fallback.href = url.href;
      fallback.target = "_blank";
      fallback.rel = "noopener noreferrer";
      fallback.textContent = ui.open;
      content.replaceChildren(message, fallback);
    }
  }

  for (const link of links) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const url = privacyDestination(link, location.href);
      if (!url || dialog.open) return;
      const loading = document.createElement("p");
      loading.setAttribute("role", "status");
      loading.textContent = ui.loading;
      content.replaceChildren(loading);
      opener = link;
      pageScroll = { x: window.scrollX, y: window.scrollY };
      try { dialog.showModal(); } catch { opener = null; pageScroll = null; return; }
      event.preventDefault();
      document.body.classList.add("privacy-dialog-open");
      close.focus({ preventScroll: true });
      load(url, ++generation);
    });
  }
}

const video = document.getElementById("filme");
const language = document.documentElement.lang.startsWith("en") ? "en" : "pt";
const form = document.getElementById("contact-form");
if (video) setupFilm(video, language);
if (form) setupContact(form, language);

const emailCopy = document.querySelector(".copy-email");
if (emailCopy) setupEmailCopy(emailCopy, document.getElementById("contact-email-address"), document.getElementById("copy-email-feedback"), language);

setupPrivacyDialog(language);
