import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import worker from '../_worker.js';

const root = new URL('../', import.meta.url);
const routes = JSON.parse(await readFile(new URL('_routes.json', root), 'utf8'));
const urls = [
  ['index.html', '/assets/rago-video.mp4', '/assets/partilha.jpg', 'pt-PT', '/assets/video-capa.jpg'],
  ['en/index.html', '/assets/rago-video-en.mp4', '/assets/partilha-en.jpg', 'en-GB', '/assets/video-capa-en.jpg'],
];

test('the selected language loads its own MP4, cover, sharing image and fallback links', async () => {
  for (const [file, video, share, lang, cover] of urls) {
    const html = await readFile(new URL(file, root), 'utf8');
    assert.ok(html.includes('<html lang="' + lang + '">'));
    assert.ok(html.includes('<source src="' + video + '" type="video/mp4"'));
    assert.equal(html.split('href="' + video + '"').length - 1, 2);
    assert.equal(html.split('<video').length - 1, 1, 'the film appears only once');
    assert.ok(html.includes('poster="' + cover + '"'));
    const player = html.match(/<video[\s\S]*?>/)[0];
    assert.doesNotMatch(player, /autoplay|muted|loop/, 'nothing plays, silently or not, before the visitor asks');
    assert.match(player, /preload="none"/);
    assert.match(html, /<button type="button" class="tocar"[\s\S]*?class="disco"[\s\S]*?<\/button>/);
    assert.ok(html.includes('content="https://www.rago.pt' + share + '"'));
    assert.ok(routes.include.includes(video));
    assert.ok((await stat(new URL(cover.slice(1), root))).size > 0);
    assert.ok((await stat(new URL(share.slice(1), root))).size > 0);
    if (lang === 'en-GB') assert.ok(!html.includes('Portuguese audio') && !html.includes('Original film in Portuguese'));
  }
  assert.ok(routes.include.includes('/api/diagnostico'));
});

for (const [, video] of urls) {
  test(video + ': byte ranges work even when ASSETS omits Content-Length', async t => {
    const bytes = await readFile(new URL(video.slice(1), root));
    const size = bytes.length;
    const pending = [];
    // Node's test double for the Workers FixedLengthStream, verifying exact length.
    const previous = globalThis.FixedLengthStream;
    t.after(() => { if (previous === undefined) delete globalThis.FixedLengthStream; else globalThis.FixedLengthStream = previous; });
    globalThis.FixedLengthStream = function (length) {
      let written = 0;
      return new TransformStream({
        transform(chunk, controller) { written += chunk.byteLength; controller.enqueue(chunk); },
        flush() { assert.equal(written, length); }
      });
    };
    const env = { ASSETS: { fetch: async () => new Response(new Blob([bytes]).stream(), {
      headers: { 'Content-Type': 'video/mp4', ETag: '"video"' }
    }) } };
    const ctx = { waitUntil: promise => pending.push(promise) };
    for (const [range, start, end] of [
      ['bytes=100-199', 100, 199],
      ['bytes=-20', size - 20, size - 1],
      ['bytes=0-', 0, size - 1]
    ]) {
      const res = await worker.fetch(new Request('https://rago.example' + video, { headers: { Range: range } }), env, ctx);
      assert.equal(res.status, 206);
      assert.equal(res.headers.get('Content-Range'), 'bytes ' + start + '-' + end + '/' + size);
      assert.equal(res.headers.get('Accept-Ranges'), 'bytes');
      assert.deepEqual(Buffer.from(await res.arrayBuffer()), bytes.subarray(start, end + 1));
      await Promise.all(pending.splice(0));
    }
    const invalid = await worker.fetch(new Request('https://rago.example' + video, { headers: { Range: 'bytes=' + size + '-' } }), env, ctx);
    assert.equal(invalid.status, 416);
    assert.equal(invalid.headers.get('Content-Range'), 'bytes */' + size);
  });
}

test('both presentations link directly to the examples before and after the video', async () => {
  for (const [file, route, label] of [
    ['index.html', '/consultoria-ia/', 'Ver exemplos de soluções'],
    ['en/index.html', '/en/ai-consulting/', 'See examples of solutions'],
  ]) {
    const html = await readFile(new URL(file, root), 'utf8');
    const presentation = html.match(/<section class="apresentacao">[\s\S]*?<\/section>/)[0];
    const link = presentation.match(/<a class="link consulting-link"[^>]*>[\s\S]*?<\/a>/)[0];
    assert.ok(link.includes('href="' + route + '"'));
    assert.ok(link.includes(label));
    assert.doesNotMatch(link.split('>')[0], /\s+hidden(?:\s|=|$)/);
    assert.ok(presentation.indexOf(link) > presentation.indexOf('</video>'));
    assert.match(presentation, /<a class="button next" href="#contacto" hidden/);
  }
  const script = await readFile(new URL('site.js', root), 'utf8');
  assert.doesNotMatch(script, /services-link|consulting-link[^\n]*hidden/);
  assert.match(script, /querySelector\("\.film-info \.next"\)\.hidden = false/);
});
