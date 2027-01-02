import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { publicFiles } from '../scripts/public-files.mjs';

test('only explicit public assets are in the direct upload manifest', () => {
  for (const file of ['404.html','privacidade/index.html','en/privacy/index.html','assets/rago-video-en.mp4']) assert.ok(publicFiles.includes(file));
  assert.equal(new Set(publicFiles).size, publicFiles.length);
  for (const path of publicFiles) assert.doesNotMatch(path, /^\.|^_|^(?:tests|scripts)\/|(?:README|SECURITY)\.md/);
});

test('static headers include a conservative HSTS and report-only CSP for the official widget', async () => {
  const headers = await readFile(new URL('../_headers', import.meta.url), 'utf8');
  assert.match(headers, /X-Frame-Options: DENY/);
  assert.match(headers, /Content-Security-Policy-Report-Only:.*https:\/\/challenges\.cloudflare\.com/);
  assert.match(headers, /https:\/\/www\.rago\.pt\/\*\s+Strict-Transport-Security: max-age=86400/);
  assert.doesNotMatch(headers, /includeSubDomains|preload|unsafe-eval|unsafe-inline/);
});

test('privacy pages are available in both locales, contact the controller and are linked from all commercial pages', async () => {
  for (const [file,route,other,period] of [
    ['privacidade/index.html','/privacidade/','/en/privacy/','12 meses'],
    ['en/privacy/index.html','/en/privacy/','/privacidade/','12 months'],
  ]) {
    const html = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    assert.ok(html.includes('Lucas Carneiro de Souza'));
    assert.ok(html.includes(period));
    assert.ok(html.includes('mailto:contacto@rago.pt'));
    assert.ok(html.includes('https://www.rago.pt'+route));
    assert.ok(html.includes('https://www.rago.pt'+other));
    assert.ok(html.includes('https://www.cnpd.pt/cidadaos/participacoes/'));
    assert.match(html, /WhatsApp/, 'every contact channel is covered by the policy');
    const titles = [...html.matchAll(/<h2 id="(ponto-\d)">([^<]+)</g)];
    assert.equal(titles.length, 7);
    for (const [, id, title] of titles) assert.ok(html.includes('<li><a href="#' + id + '">' + title + '</a></li>'));
  }
  for(const [file,route] of [['index.html','/privacidade/'],['especialista/index.html','/privacidade/'],['en/index.html','/en/privacy/'],['en/specialist/index.html','/en/privacy/']]){
    const html = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    assert.ok(html.slice(html.indexOf('<footer')).includes('href="'+route+'"'));
    if(file.endsWith('index.html') && !file.includes('specialist') && !file.includes('especialista')) assert.ok(html.match(/<form[\s\S]*?<\/form>/)[0].includes('href="'+route+'"'));
    assert.ok(!html.includes('Lucas Carneiro de Souza'));
  }
});

test('404 page is not indexable and sitemap includes both privacy pages', async () => {
  const html = await readFile(new URL('../404.html', import.meta.url), 'utf8');
  assert.match(html,/name="robots" content="noindex"/);
  const sitemap = await readFile(new URL('../sitemap.xml', import.meta.url), 'utf8');
  assert.match(sitemap, /<loc>https:\/\/www\.rago\.pt\/privacidade\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/www\.rago\.pt\/en\/privacy\/<\/loc>/);
});

test('only the deliberately invalid tax ID is used in the fictitious receipt, its photo and the static comparison', async () => {
  // Starts with zero and also fails the Portuguese control digit check.
  const sample = '000 123 456';
  for (const file of ['consultoria-ia/index.html', 'en/ai-consulting/index.html']) {
    assert.ok(publicFiles.includes(file));
    const page = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    const text = page.split('<main')[1].split('</main>')[0].replace(/<[^>]+>/g, '');
    const identifiers = text.match(/\d(?:[\s.\u00a0-]*\d){8,}/g);
    assert.deepEqual(identifiers, [sample, sample, sample], file);
    // Everything marked as personal is masked by faturas.js, in the photo and in the message.
    const fields = [...page.matchAll(/<(?:tspan|text) class="(?:shot )?personal"[^>]*>([^<]+)</g)];
    assert.deepEqual(fields.map(m => m[1]), ['Ana Exemplo', sample, 'Ana Exemplo', sample]);
    assert.equal(page.match(/Ana Exemplo/g).length, 3, 'message, photo and static comparison only');
    assert.match(page, /<g class="cover">/);
    assert.match(page, /(?:NIF|Tax ID) ••• ••• •••/);
    const privacy = file.startsWith('en/') ? '/en/privacy/' : '/privacidade/';
    assert.ok(page.split('<footer')[1].includes('href="' + privacy + '"'));
  }
  for (const file of ['consultoria.css', 'faturas.js']) assert.ok(publicFiles.includes(file));
});
