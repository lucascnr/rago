import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const origin = 'https://www.rago.pt';
const translations = [['/', '/en/'], ['/especialista/', '/en/specialist/'], ['/privacidade/', '/en/privacy/']];
const metadata = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

test('sitemap lists the six indexable canonical URLs and reciprocal translations', async () => {
  assert.ok((await read('robots.txt')).includes('Sitemap: ' + origin + '/sitemap.xml'));
  const sitemap = await read('sitemap.xml');
  const entries = sitemap.match(/<url>[\s\S]*?<\/url>/g);
  assert.equal(entries.length, translations.flat().length);
  for (const [pt, en] of translations) {
    for (const path of [pt, en]) {
      const html = await read(path.slice(1) + 'index.html');
      assert.doesNotMatch(html, /noindex/i);
      assert.ok(html.includes('rel="canonical" href="' + origin + path + '"'));
      const entry = entries.find(item => item.includes('<loc>' + origin + path + '</loc>'));
      assert.ok(entry, path);
      for (const [lang, target] of [['pt-PT',pt],['en',en],['x-default',pt]]) {
        const pair = 'hreflang="' + lang + '" href="' + origin + target + '"';
        assert.ok(entry.includes(pair) && html.includes(pair), pair);
      }
    }
  }
});

test('both homepages identify one RAGO website, publisher and service, and address every kind of business', async () => {
  for (const page of ['index.html', 'en/index.html']) {
    const html = await read(page);
    const graph = metadata(html)['@graph'];
    const websites = graph.filter(node => node['@type'] === 'WebSite');
    assert.equal(websites.length, 1);
    const site = websites[0];
    const org = graph.find(node => node['@type'] === 'Organization');
    const service = graph.find(node => node['@type'] === 'Service');
    assert.equal(site.name, 'RAGO');
    assert.equal(site.url, origin + '/');
    assert.equal(site.publisher['@id'], org['@id']);
    assert.equal(service.provider['@id'], org['@id']);
    assert.equal(service.areaServed.name, 'Portugal');
    assert.match(html, /<title>RAGO [^<]+Portugal<\/title>/);
    // O mercado é Portugal; o texto dirige-se a empresas de qualquer setor e dimensão.
    const lead = html.match(/<p class="lead">([\s\S]*?)<\/p>/)[1].replace(/<[^>]+>/g, '');
    assert.match(lead, /RAGO[^<]+(?:empresas de todos os setores e dimensões|businesses of every size and sector)/);
    for (const text of [lead, html.match(/name="description"\s+content="([^"]+)"/)[1], org.description]) assert.doesNotMatch(text, /Portugal/);
  }
});

test('Pages has a dedicated non-indexable 404 document', async () => {
  const html = await read('404.html');
  assert.match(html, /name="robots" content="noindex"/);
  assert.doesNotMatch(html, /rel="canonical"/);
});
