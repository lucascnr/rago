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

export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname !== "/assets/rago-video.mp4" || request.method !== "GET") {
      return env.ASSETS.fetch(request);
    }
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 200 || !asset.body) return asset;

    const size = Number(asset.headers.get("Content-Length"));
    if (!Number.isSafeInteger(size) || size <= 0) return asset;
    const headers = new Headers(asset.headers);
    headers.set("Accept-Ranges", "bytes");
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
        headers: { "Content-Range": `bytes */${size}`, "Accept-Ranges": "bytes" },
      });
    }

    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    if (start === 0 && end === size - 1) {
      return new Response(asset.body, { status: 206, headers });
    }
    const { readable, writable } = new FixedLengthStream(end - start + 1);
    ctx.waitUntil(sendRange(asset.body, writable, start, end));
    return new Response(readable, { status: 206, headers });
  },
};
