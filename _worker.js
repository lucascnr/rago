// O tamanho de cada MP4 é necessário quando o binding ASSETS omite Content-Length.
// Atualizar os valores ao substituir os ficheiros; os testes confirmam os tamanhos.
const VIDEO_BYTES = new Map([
  ["/assets/rago-video.mp4", 17_579_733],
  ["/assets/rago-video-en.mp4", 16_751_986],
  ["/assets/rago-previa.mp4", 294_641],
  ["/assets/rago-previa-en.mp4", 290_443],
]);

// O Pages pode devolver o MP4 completo mesmo quando o leitor pede um intervalo.
// Enviar apenas os bytes pedidos permite avançar sem carregar o vídeo em memória.
async function sendRange(body, writable, start, end) {
  const reader = body.getReader();
  const writer = writable.getWriter();
  let offset = 0;
  try {
    while (offset <= end) {
      const { done, value } = await reader.read();
      if (done) throw new Error("O vídeo terminou antes do intervalo pedido.");
      const next = offset + value.byteLength;
      if (next > start) {
        await writer.write(value.subarray(Math.max(0, start - offset), end + 1 - offset));
      }
      offset = next;
    }
    await writer.close();
  } catch (error) {
    await writer.abort(error);
  } finally {
    await reader.cancel();
  }
}

const CONTACT_ADDRESS = "contacto@rago.pt";
const DIAGNOSTIC_HOST = "www.rago.pt";
// Preview and local tests must not use production delivery credentials.
const SAFE_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
};
const MAX_REQUEST_BYTES = 16 * 1024;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...SAFE_HEADERS,
      ...extraHeaders,
    },
  });
}

function isConfigured(env) {
  return Boolean(env.RESEND_API_KEY && env.RESEND_FROM &&
    env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY);
}

// Read a bounded body even if the client omitted Content-Length.
async function readJson(request) {
  const size = Number(request.headers.get("Content-Length"));
  if (size > MAX_REQUEST_BYTES) return { error: 413 };
  if (!request.body) return { error: 400 };
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_REQUEST_BYTES) {
        await reader.cancel();
        return { error: 413 };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return { data: JSON.parse(text) };
  } catch {
    return { error: 400 };
  } finally {
    reader.releaseLock();
  }
}

function getFields(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const limits = { name: 80, empresa: 100, email: 150, processo: 800 };
  const result = {};
  for (const [field, max] of Object.entries(limits)) {
    const required = field === "name" || field === "email";
    const raw = data[field] === undefined && !required ? "" : data[field];
    if (typeof raw !== "string" || raw.length > max) return null;
    const value = raw.trim();
    if (required && !value) return null;
    if (field !== "processo" && /[\x00-\x1f\x7f]/.test(value)) return null;
    if (field === "processo" && /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)) return null;
    result[field] = value;
  }
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(result.email)) return null;
  if (typeof data.token !== "string" || !data.token || data.token.length > 2048) return null;
  if (typeof data.requestId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.requestId)) return null;
  return { ...result, token: data.token, requestId: data.requestId };
}

async function diagnostic(request, env) {
  const url = new URL(request.url);
  if (url.protocol !== "https:" || url.hostname !== DIAGNOSTIC_HOST) {
    return json({ error: "origin" }, 403);
  }
  if (request.method === "GET") {
    return isConfigured(env) ?
      json({ siteKey: env.TURNSTILE_SITE_KEY }) :
      json({ error: "unavailable" }, 503);
  }
  if (request.method !== "POST") return json({ error: "method" }, 405, { Allow: "GET, POST" });
  if (!isConfigured(env)) return json({ error: "unavailable" }, 503);
  // No cross-origin submission; Turnstile is still mandatory for non-browser callers.
  if (request.headers.get("Origin") !== url.origin) return json({ error: "origin" }, 403);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("Content-Type") || "")) {
    return json({ error: "content_type" }, 415);
  }
  const parsed = await readJson(request);
  if (parsed.error) return json({ error: "invalid" }, parsed.error);
  const fields = getFields(parsed.data);
  if (!fields) return json({ error: "invalid" }, 400);

  try {
    const verification = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret: env.TURNSTILE_SECRET_KEY,
        response: fields.token,
        ...(request.headers.get("CF-Connecting-IP") ?
          { remoteip: request.headers.get("CF-Connecting-IP") } : {}),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!verification.ok) return json({ error: "unavailable" }, 502);
    const challenge = await verification.json();
    if (!challenge.success || challenge.hostname !== url.hostname || challenge.action !== "diagnostico") {
      return json({ error: "verification" }, 403);
    }
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": "rago-diagnostico/" + fields.requestId,
      },
      body: JSON.stringify({
        from: env.RESEND_FROM,
        to: [CONTACT_ADDRESS],
        reply_to: fields.email,
        subject: "Novo pedido de reunião de diagnóstico — RAGO",
        text: [
          "Novo pedido de diagnóstico recebido no website da RAGO.",
          "",
          "Nome: " + fields.name,
          "Empresa: " + (fields.empresa || "Não indicada"),
          "E-mail: " + fields.email,
          "",
          "Processo a melhorar:",
          fields.processo || "Não indicado",
        ].join("\n"),
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!result.ok) {
      // Do not log request content, tokens, API keys, or the provider's raw response.
      console.warn("diagnostic_email_failed", result.status);
      return json({ error: "delivery" }, 502);
    }
    const sent = await result.json();
    if (!sent.id) return json({ error: "delivery" }, 502);
    return json({ ok: true });
  } catch {
    return json({ error: "unavailable" }, 502);
  }
}

export default {
  async fetch(request, env, ctx) {
    const pathname = new URL(request.url).pathname;
    if (pathname === "/api/diagnostico") {
      const response = await diagnostic(request, env);
      const headers = new Headers(response.headers);
      headers.set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
      if (new URL(request.url).hostname === DIAGNOSTIC_HOST) {
        headers.set("Strict-Transport-Security", "max-age=86400");
      }
      return new Response(response.body, { status: response.status, headers });
    }
    if (!VIDEO_BYTES.has(pathname) || request.method !== "GET") {
      return env.ASSETS.fetch(request);
    }
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 200 || !asset.body) return asset;

    const length = Number(asset.headers.get("Content-Length"));
    const size = Number.isSafeInteger(length) && length > 0 ? length : VIDEO_BYTES.get(pathname);
    const headers = new Headers(asset.headers);
    headers.set("Accept-Ranges", "bytes");
    for (const [name, value] of Object.entries(SAFE_HEADERS)) headers.set(name, value);
    if (new URL(request.url).hostname === DIAGNOSTIC_HOST) {
      headers.set("Strict-Transport-Security", "max-age=86400");
    }
    const match = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get("Range") || "");
    const validator = request.headers.get("If-Range");
    if (!match || (!match[1] && !match[2]) || (validator && validator !== headers.get("ETag"))) {
      return new Response(asset.body, { headers });
    }

    const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
    if (start > end) {
      await asset.body.cancel();
      return new Response(null, {
        status: 416,
        headers: { ...SAFE_HEADERS, "Content-Range": `bytes */${size}`, "Accept-Ranges": "bytes" },
      });
    }

    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    const { readable, writable } = new FixedLengthStream(end - start + 1);
    ctx.waitUntil(sendRange(asset.body, writable, start, end));
    return new Response(readable, { status: 206, headers });
  },
};
