import test from "node:test";
import assert from "node:assert/strict";
import worker from "../_worker.js";

const host = "https://www.rago.pt";
const endpoint = host + "/api/diagnostico";
const env = {
  RESEND_API_KEY: "test-key-not-real",
  RESEND_FROM: "RAGO <diagnostico@notificacoes.example>",
  TURNSTILE_SITE_KEY: "public-site-key",
  TURNSTILE_SECRET_KEY: "secret-not-real",
  ASSETS: { fetch: async () => new Response("asset") },
};
const payload = {
  name: " Pessoa Teste ",
  empresa: "Empresa Teste",
  email: "teste@example.com",
  processo: "Reduzir tarefas repetitivas.",
  token: "test-token",
  requestId: "12345678-1234-4234-8234-123456789abc",
};
const calls = [];
const verifySuccess = { success: true, hostname: "www.rago.pt", action: "diagnostico" };

function apiRequest(data = payload, { headers = {}, method = "POST", raw } = {}) {
  return new Request(endpoint, {
    method,
    headers: { Origin: host, "Content-Type": "application/json", ...headers },
    ...(method === "POST" ? { body: raw ?? JSON.stringify(data) } : {}),
  });
}

function mockProviders(t, { verification = verifySuccess, resendStatus = 200, resendBody = { id: "email-id" }, verifyStatus = 200 } = {}) {
  calls.length = 0;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url, init, body });
    if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
      return Response.json(verification, { status: verifyStatus });
    }
    assert.equal(url, "https://api.resend.com/emails");
    return Response.json(resendBody, { status: resendStatus });
  });
}

test("GET returns only the public key, and missing config fails closed", async (t) => {
  mockProviders(t);
  const response = await worker.fetch(new Request(endpoint), env, {});
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { siteKey: env.TURNSTILE_SITE_KEY });
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  for (const key of ["RESEND_API_KEY", "RESEND_FROM", "TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY"]) {
    const incomplete = { ...env, [key]: "" };
    assert.equal((await worker.fetch(new Request(endpoint), incomplete, {})).status, 503);
    assert.equal((await worker.fetch(apiRequest(), incomplete, {})).status, 503);
  }
  assert.equal(calls.length, 0);
});

test("valid request is verified and sends only to the fixed recipient with reply-to", async (t) => {
  mockProviders(t);
  const response = await worker.fetch(apiRequest({ ...payload, to: "other@example.com" }), env, {});
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].body.secret, env.TURNSTILE_SECRET_KEY);
  assert.equal(calls[0].body.response, payload.token);
  const email = calls[1];
  assert.deepEqual(email.body.to, ["contacto@rago.pt"]);
  assert.equal(email.body.from, env.RESEND_FROM);
  assert.equal(email.body.reply_to, payload.email);
  assert.match(email.body.text, /Nome: Pessoa Teste/);
  assert.match(email.body.text, /Processo a melhorar:/);
  assert.equal(email.init.headers.Authorization, "Bearer " + env.RESEND_API_KEY);
  assert.equal(email.init.headers["Idempotency-Key"], "rago-diagnostico/" + payload.requestId);
});

test("invalid inputs, oversized body and unsupported method are rejected before provider calls", async (t) => {
  mockProviders(t);
  for (const data of [
    null, [], {}, { ...payload, name: "  " }, { ...payload, empresa: "X".repeat(101) },
    { ...payload, email: "a@example.com,b@example.com" },
    { ...payload, email: "a@example.com\r\nBcc: other@example.com" },
    { ...payload, processo: "x".repeat(801) }, { ...payload, token: "" },
    { ...payload, requestId: "not-a-uuid" },
  ]) assert.equal((await worker.fetch(apiRequest(data), env, {})).status, 400);
  assert.equal((await worker.fetch(apiRequest(payload, { raw: "{not json}" }), env, {})).status, 400);
  assert.equal((await worker.fetch(apiRequest(payload, { raw: "x".repeat(17000) }), env, {})).status, 413);
  assert.equal((await worker.fetch(apiRequest(payload, { headers: { Origin: "https://evil.example" } }), env, {})).status, 403);
  assert.equal((await worker.fetch(apiRequest(payload, { headers: { "Content-Type": "text/plain" } }), env, {})).status, 415);
  const method = await worker.fetch(apiRequest(payload, { method: "PUT" }), env, {});
  assert.equal(method.status, 405);
  assert.equal(method.headers.get("Allow"), "GET, POST");
  assert.equal(calls.length, 0);
});

test("invalid, expired, wrong-host and wrong-action challenges prevent email", async (t) => {
  for (const verification of [
    { success: false }, { ...verifySuccess, hostname: "other.example" },
    { ...verifySuccess, action: "other" },
  ]) {
    mockProviders(t, { verification });
    assert.equal((await worker.fetch(apiRequest(), env, {})).status, 403);
    assert.equal(calls.length, 1);
    t.mock.restoreAll();
  }
});

test("provider failures never return a false success", async (t) => {
  mockProviders(t, { resendStatus: 429, resendBody: { message: "rate limited" } });
  const result = await worker.fetch(apiRequest(), env, {});
  assert.equal(result.status, 502);
  assert.deepEqual(await result.json(), { error: "delivery" });
  t.mock.restoreAll();
  mockProviders(t, { resendBody: {} });
  assert.equal((await worker.fetch(apiRequest(), env, {})).status, 502);
  t.mock.restoreAll();
  mockProviders(t, { verifyStatus: 503 });
  assert.equal((await worker.fetch(apiRequest(), env, {})).status, 502);
  assert.equal(calls.length, 1);
});

test("static asset and video requests still reach the existing worker flow", async () => {
  const ordinary = await worker.fetch(new Request(host + "/"), env, {});
  assert.equal(await ordinary.text(), "asset");
  const video = await worker.fetch(new Request(host + "/assets/rago-video.mp4"), env, {});
  assert.equal(await video.text(), "asset");
});

test("name and email are sufficient, and omitted context is explicitly marked", async (t) => {
  mockProviders(t);
  const { empresa, processo, ...minimal } = payload;
  const response = await worker.fetch(apiRequest(minimal), env, {});
  assert.equal(response.status, 200);
  assert.match(calls[1].body.text, /Empresa: Não indicada/);
  assert.match(calls[1].body.text, /Não indicado/);
  assert.equal(calls[1].body.reply_to, minimal.email);
  const empty = await worker.fetch(apiRequest({ ...minimal, empresa: "  ", processo: "  " }), env, {});
  assert.equal(empty.status, 200);
});

test("diagnostic access is limited to the public HTTPS hostname before provider calls", async (t) => {
  mockProviders(t);
  for (const address of ["https://rago-9kn.pages.dev", "https://preview.rago-9kn.pages.dev", "http://www.rago.pt", "http://localhost"]) {
    const endpoint = address + "/api/diagnostico";
    for (const method of ["GET", "POST"]) {
      const result = await worker.fetch(new Request(endpoint, { method, headers: { Origin: address, "Content-Type": "application/json" }, ...(method === "POST" ? { body: JSON.stringify(payload) } : {}) }), env, {});
      assert.equal(result.status, 403);
    }
  }
  assert.equal(calls.length, 0);
});

test("production API returns security headers without exposing secrets", async () => {
  const response = await worker.fetch(new Request(endpoint), env, {});
  assert.equal(response.headers.get("X-Frame-Options"), "DENY");
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("Strict-Transport-Security"), "max-age=86400");
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.match(response.headers.get("Content-Security-Policy"), /default-src 'none'/);
});
