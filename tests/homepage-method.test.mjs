import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('both homepages focus on the method without an illustrative savings calculator', async () => {
  for (const [file, description] of [
    ['index.html', 'Mapear um processo real, as ferramentas utilizadas e onde a equipa perde tempo.'],
    ['en/index.html', 'Map a real process, the tools in use and where your team loses time.'],
  ]) {
    const html = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(html, /Exemplo ilustrativo|Illustrative example|class="calculator"|id="pedidos"|id="minutos"/);
    assert.ok(html.includes(description));
    const method = html.indexOf('id="metodo"');
    const specialist = html.indexOf('class="section light tinted specialist"');
    const contact = html.indexOf('id="contacto"');
    assert.ok(method >= 0 && method < specialist && specialist < contact);
    assert.match(html.slice(method, specialist + 50), /<\/section>\s*<section class="section light tinted specialist"/);
  }
});

test('obsolete calculator script and styles are removed', async () => {
  const script = await readFile(new URL('../site.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../style.css', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /setupCalculator|\.calculator/);
  assert.doesNotMatch(css, /\.calculator\b|\.example\b|\.sliders\b|\.formula\b/);
  assert.match(css, /\.tinted\s*\{/);
});
