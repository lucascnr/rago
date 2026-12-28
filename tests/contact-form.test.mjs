import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const script = await readFile(new URL("../site.js", import.meta.url), "utf8");
const contactSource = script.slice(script.indexOf("function setupContact"), script.indexOf("\nconst video ="));

function harness({ configured = true, status = 200, result = { ok: true }, clipboard = true, language = "pt", withDetails = true } = {}) {
  const values = {
    name: "Pessoa Teste",
    empresa: withDetails ? "Empresa Teste" : "",
    email: "teste@example.com",
    processo: withDetails ? "Reduzir tarefas repetitivas." : "",
  };
  const submit = { disabled: true };
  const copy = { disabled: false, addEventListener(name, fn) { this[name] = fn; } };
  const feedback = { textContent: "" };
  const manualField = { value: "", focus() {}, select() {} };
  const manual = { hidden: true, contains: () => false, querySelector: () => manualField };
  const widget = {};
  const elements = Object.keys(values).map((name) => ({ name, readOnly: false }));
  const form = {
    hidden: true,
    eventHandlers: {},
    querySelector(selector) { return selector === ".copy" ? copy : submit; },
    querySelectorAll() { return elements; },
    setAttribute() {},
    addEventListener(name, fn) { this.eventHandlers[name] = fn; },
    reportValidity() { return true; },
    reset() { for (const key of Object.keys(values)) values[key] = ""; },
  };
  const requests = [];
  let callbacks;
  let resets = 0;
  let copied = "";
  const context = vm.createContext({
    document: {
      getElementById(id) { return { feedback, manual, "diagnostic-turnstile": widget }[id]; },
    },
    window: { turnstile: {
      render(_widget, options) { callbacks = options; options.callback("token"); return "widget-id"; },
      reset() { resets++; },
    } },
    navigator: { clipboard: { async writeText(text) {
      if (!clipboard) throw new Error("unavailable");
      copied = text;
    } } },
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
  return { form, values, submit, copy, feedback, manual, manualField, requests,
    get copied() { return copied; },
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

test("missing online configuration disables send and preserves explicit manual copy", async () => {
  const h = harness({ configured: false, clipboard: false });
  await settle();
  assert.equal(h.submit.disabled, true);
  assert.match(h.feedback.textContent, /indisponível/);
  await h.copy.click();
  assert.equal(h.manual.hidden, false);
  assert.match(h.manualField.value, /teste@example.com/);
  assert.equal(h.requests.length, 1);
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

test("English fallback keeps the request copyable without optional fields", async () => {
  const h = harness({ language: "en", configured: false, clipboard: false, withDetails: false });
  await settle();
  assert.match(h.feedback.textContent, /Direct delivery is unavailable/);
  await h.copy.click();
  assert.match(h.manualField.value, /Company: Not provided/);
  assert.match(h.manualField.value, /Email: teste@example.com/);
});

test("copying the request is offered only when direct delivery fails", async () => {
  const ready = harness();
  await settle();
  assert.equal(ready.copy.hidden, true);
  const offline = harness({ configured: false });
  await settle();
  assert.equal(offline.copy.hidden, false);
  const failed = harness({ status: 502, result: { error: "delivery" } });
  await settle();
  await failed.form.eventHandlers.submit({ preventDefault() {} });
  assert.equal(failed.copy.hidden, false);
  const sent = harness();
  await settle();
  await sent.form.eventHandlers.submit({ preventDefault() {} });
  assert.equal(sent.copy.hidden, true);
});
