import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const origin = 'https://www.rago.pt';
const translations = [['/', '/en/'], ['/consultoria-ia/', '/en/ai-consulting/'], ['/especialista/', '/en/specialist/'], ['/privacidade/', '/en/privacy/']];
const metadata = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

test('sitemap lists the eight indexable canonical URLs and reciprocal translations', async () => {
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

test('consulting pages describe a localised service and connect discovery to the existing meeting form', async () => {
  for (const [home, path, specialist, link, title, heading] of [
    ['/', '/consultoria-ia/', '/especialista/', 'Consultoria de IA',
      'Consultoria de IA para empresas em Portugal', 'Consultoria em inteligência artificial para empresas'],
    ['/en/', '/en/ai-consulting/', '/en/specialist/', 'AI consulting',
      'AI consulting for businesses in Portugal', 'AI consulting for businesses in Portugal'],
  ]) {
    const homepage = await read(home.slice(1) + 'index.html');
    const page = await read(path.slice(1) + 'index.html');
    const discovery = homepage.split(/<p class="label">(?:Diagnóstico|Discovery)<\/p>/)[1].split('</div>')[0];
    const anchor = 'href="' + path + '">' + link;
    assert.ok(discovery.includes(anchor));
    assert.ok(homepage.split('<footer')[1].includes(anchor));
    assert.ok(page.includes('<title>' + title + ' | RAGO</title>'));
    const headings = [...page.matchAll(/<h1>([\s\S]*?)<\/h1>/g)];
    assert.deepEqual(headings.map(m => m[1].replace(/<[^>]+>/g, '')), [heading]);
    assert.ok(page.includes('property="og:url" content="' + origin + path + '"'));
    const service = metadata(page);
    const org = metadata(homepage)['@graph'].find(node => node['@type'] === 'Organization');
    assert.equal(service['@type'], 'Service');
    assert.equal(service.provider['@id'], org['@id']);
    assert.equal(service.url, origin + path);
    assert.equal(service.areaServed.name, 'Portugal');
    const closing = page.split('id="especialista"')[1].split('</main>')[0];
    assert.ok(closing.includes('href="' + specialist + '"'));
    assert.ok(closing.includes('href="' + home + '#contacto"'));
  }
});

test('consulting pages answer what an AI consultancy does in plain view, and name the country', async () => {
  for (const [file, question] of [
    ['consultoria-ia/index.html', 'O que faz uma consultoria de IA?'],
    ['en/ai-consulting/index.html', 'What does an AI consultancy do?'],
  ]) {
    const main = (await read(file)).split('<main')[1].split('</main>')[0];
    const definition = main.match(/<section class="light tinted definition"[\s\S]*?<\/section>/)[0];
    assert.ok(definition.includes('<h2>' + question + '</h2>'), file);
    assert.doesNotMatch(definition, /<details/, 'the answer is visible without a click');
    assert.match(definition, /Portugal/, file);
    assert.ok(main.indexOf(definition) < main.indexOf('id="exemplos"'), file);
  }
});

test('every footer links to the consulting page outside the tagline, which is hidden on phones', async () => {
  for (const [files, path, label, tagline] of [
    [['index.html', 'especialista/index.html', 'privacidade/index.html'], '/consultoria-ia/', 'Consultoria de IA', 'Consultoria em IA e automação · Portugal'],
    [['en/index.html', 'en/specialist/index.html', 'en/privacy/index.html'], '/en/ai-consulting/', 'AI consulting', 'AI and automation consulting · Portugal'],
  ]) {
    for (const file of files) {
      const footer = (await read(file)).split('<footer')[1];
      assert.ok(footer.includes('<p>' + tagline + '</p>'), file);
      assert.ok(footer.replace(/<p>[\s\S]*?<\/p>/g, '').includes('<a href="' + path + '">' + label + '</a>'), file);
    }
  }
});
