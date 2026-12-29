import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const script = await readFile(new URL("../site.js", import.meta.url), "utf8");
const contactSource = script.slice(script.indexOf("function setupContact"), script.indexOf("\nconst video ="));

function harness({ configured = true, status = 200, result = { ok: true }, language = "pt", withDetails = true, valid = true } = {}) {
  const values = {
    name: "Pessoa Teste",
    empresa: withDetails ? "Empresa Teste" : "",
    email: "teste@example.com",
    processo: withDetails ? "Reduzir tarefas repetitivas." : "",
  };
  const submit = { disabled: true };
  const email = { disabled: false, outline: true, classList: { toggle(_name, on) { email.outline = on; } }, addEventListener(name, fn) { this[name] = fn; } };
  const feedback = { textContent: "" };
  const manualField = { value: "" };
  const location = { href: "" };
  const manual = { hidden: true, contains: () => false, querySelector: () => manualField };
  const widget = {};
  const elements = Object.keys(values).map((name) => ({ name, readOnly: false }));
  const form = {
    hidden: true,
    eventHandlers: {},
    querySelector(selector) { return selector === ".email-request" ? email : submit; },
    querySelectorAll() { return elements; },
    setAttribute() {},
    addEventListener(name, fn) { this.eventHandlers[name] = fn; },
    reportValidity() { return valid; },
    reset() { for (const key of Object.keys(values)) values[key] = ""; },
  };
  const requests = [];
  let callbacks;
  let resets = 0;
  const context = vm.createContext({
    document: {
      getElementById(id) { return { feedback, manual, "diagnostic-turnstile": widget }[id]; },
    },
    window: { location, turnstile: {
      render(_widget, options) { callbacks = options; options.callback("token"); return "widget-id"; },
      reset() { resets++; },
    } },
    FormData: class { get(key) { return values[key]; } },
    fetch: async (url, init) => {
      requests.push({ url, init });
      return init?.method === "POST"
        ? Response.json(result, { status })
        : Response.json(configured ? { siteKey: "test" } : { error: "unavailable" }, { status: configured ? 200 : 503 });
    },
    crypto,
    AbortSignal,
    form,
  });
  vm.runInContext(contactSource + "\nsetupContact(form, " + JSON.stringify(language) + ");", context);
  return { form, values, submit, email, feedback, manual, manualField, location, requests,
    get callbacks() { return callbacks; },
    get resets() { return resets; } };
}

async function settle() { await new Promise(resolve => setImmediate(resolve)); }

test("client submits directly to API, confirms success, and clears inputs", async () => {
  const h = harness();
  await settle();
  assert.equal(h.submit.disabled, false);
  assert.equal(h.form.hidden, false);
  assert.equal(h.callbacks.action, "diagnostico");
  let prevented = false;
  await h.form.eventHandlers.submit({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(h.requests.length, 2);
  assert.equal(h.requests[1].url, "/api/diagnostico");
  const payload = JSON.parse(h.requests[1].init.body);
  assert.equal(payload.email, "teste@example.com");
  assert.equal(payload.token, "token");
  assert.match(payload.requestId, /^[0-9a-f-]{36}$/);
  assert.match(h.feedback.textContent, /Obrigado/);
  assert.equal(h.values.name, "");
  assert.equal(h.resets, 1);
});

test("client keeps entered data after delivery failure and reuses request ID on retry", async () => {
  const h = harness({ status: 502, result: { error: "delivery" } });
  await settle();
  await h.form.eventHandlers.submit({ preventDefault() {} });
  assert.equal(h.values.name, "Pessoa Teste");
  assert.match(h.feedback.textContent, /Não foi possível confirmar/);
  assert.equal(h.submit.disabled, true);
  h.callbacks.callback("fresh-token");
  await h.form.eventHandlers.submit({ preventDefault() {} });
  const first = JSON.parse(h.requests[1].init.body);
  const retry = JSON.parse(h.requests[2].init.body);
  assert.equal(first.requestId, retry.requestId);
  assert.equal(retry.token, "fresh-token");
});

function readMail(href) {
  const url = new URL(href);
  assert.equal(url.protocol + url.pathname, "mailto:contacto@rago.pt");
  assert.doesNotMatch(url.search, /\+/, "mail apps show + literally");
  return { subject: url.searchParams.get("subject"), body: url.searchParams.get("body") };
}

test("missing online configuration makes the prefilled email the main action", async () => {
  const h = harness({ configured: false });
  await settle();
  assert.equal(h.submit.disabled, true);
  assert.match(h.feedback.textContent, /indisponível/);
  assert.equal(h.submit.hidden, true);
  assert.equal(h.email.outline, false);
  h.email.click();
  const mail = readMail(h.location.href);
  assert.equal(mail.subject, "Pedido de reunião de diagnóstico");
  assert.match(mail.body, /Nome: Pessoa Teste\r\nEmpresa: Empresa Teste\r\nE-mail: teste@example\.com/);
  assert.match(mail.body, /Reduzir tarefas repetitivas\./);
  assert.equal(h.manual.hidden, false, "the text stays visible in case no mail app opens");
  assert.equal(h.manualField.value, mail.body);
  assert.equal(h.requests.length, 1);
});

test("special characters survive the email and an incomplete form does not open it", async () => {
  const h = harness({ configured: false });
  await settle();
  h.values.processo = "Vendas & stock + 20% #1?\nAção: ç";
  h.email.click();
  assert.ok(readMail(h.location.href.replaceAll("%2B", "PLUS")).body.includes("Vendas & stock PLUS 20% #1?\nAção: ç"));
  const incomplete = harness({ configured: false, valid: false });
  await settle();
  incomplete.email.click();
  assert.equal(incomplete.location.href, "");
});

test("English flow accepts only the required fields and localises feedback", async () => {
  const h = harness({ language: "en", withDetails: false });
  await settle();
  assert.equal(h.callbacks.language, "en");
  await h.form.eventHandlers.submit({ preventDefault() {} });
  const payload = JSON.parse(h.requests[1].init.body);
  assert.equal(payload.empresa, "");
  assert.equal(payload.processo, "");
  assert.match(h.feedback.textContent, /Thank you/);
});

test("English fallback prefills the email without optional fields", async () => {
  const h = harness({ language: "en", configured: false, withDetails: false });
  await settle();
  assert.match(h.feedback.textContent, /Direct delivery is unavailable/);
  h.email.click();
  const mail = readMail(h.location.href);
  assert.equal(mail.subject, "Discovery meeting request");
  assert.match(mail.body, /Company: Not provided/);
  assert.match(mail.body, /Email: teste@example.com/);
});

test("the email is offered only when direct delivery fails", async () => {
  const ready = harness();
  await settle();
  assert.equal(ready.email.hidden, true);
  const offline = harness({ configured: false });
  await settle();
  assert.equal(offline.email.hidden, false);
  const failed = harness({ status: 502, result: { error: "delivery" } });
  await settle();
  await failed.form.eventHandlers.submit({ preventDefault() {} });
  assert.equal(failed.email.hidden, false);
  assert.equal(failed.submit.hidden, false, "a failed delivery can be retried");
  assert.equal(failed.email.outline, true);
  const sent = harness();
  await settle();
  await sent.form.eventHandlers.submit({ preventDefault() {} });
  assert.equal(sent.email.hidden, true);
});
