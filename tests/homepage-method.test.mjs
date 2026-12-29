import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const homes = [
  ['index.html', 'Cada etapa é discutida com o cliente. Só avançamos para a próxima quando existe valor e um plano claro.', 'Conheça a equipa da RAGO'],
  ['en/index.html', 'We discuss each stage with the client. We only move forward when there is clear value and a plan.', 'Meet the RAGO team'],
];

test('both homepages lead from the story to the tools, the team and the contact form', async () => {
  for (const [file] of homes) {
    const html = await read(file);
    const order = ['class="viagem"', 'id="servicos"', 'class="section tools"', 'id="equipa"', 'id="contacto"', 'id="contact-form"'].map(part => html.indexOf(part));
    assert.ok(order.every(position => position >= 0), file);
    assert.deepEqual(order, [...order].sort((a, b) => a - b), file);
    // 0 abertura, 1 vídeo, 2 introdução e um serviço por cena
    assert.equal(html.split('class="cena"').length - 1, 5);
    assert.equal(html.split('data-ir="').length - 1, 6);
    const guide = html.match(/<nav class="guia"[\s\S]*?<\/nav>/)[0];
    assert.match(guide, /<a class="saltar" href="#ferramentas"/, 'the story can always be skipped');
    assert.match(html, /<section class="section tools" id="ferramentas">/);
    assert.doesNotMatch(html, /class="pausa"/, 'scenes never advance on their own');
    assert.match(guide, /<button type="button" class="dica" hidden>/);
  }
});

test('the approach is not repeated: only its commitment remains, next to the form', async () => {
  for (const [file, commitment, team] of homes) {
    const html = await read(file);
    assert.doesNotMatch(html, /id="metodo"|#metodo|class="steps"|class="principles"/);
    const contact = html.match(/<section class="section contact"[\s\S]*?<\/section>/)[0];
    assert.ok(contact.includes('<p class="garantia">' + commitment + '</p>'));
    const form = contact.match(/<form[\s\S]*?<\/form>/)[0];
    assert.match(form, /<a class="quem" href="#equipa">/);
    assert.ok(form.includes(team));
  }
});

test('contact is the only call to action in the navigation of every page', async () => {
  for (const [file, home] of [['index.html', ''], ['especialista/index.html', '/'], ['privacidade/index.html', '/'], ['en/index.html', ''], ['en/specialist/index.html', '/en/'], ['en/privacy/index.html', '/en/']]) {
    const header = (await read(file)).match(/<header class="topbar">[\s\S]*?<\/header>/)[0];
    assert.doesNotMatch(header, /menu-toggle|navlinks/);
    assert.equal(header.split('class="button"').length - 1, 1, file);
    assert.ok(header.includes('class="button" href="' + home + '#contacto"'), file);
    assert.match(header, /class="language-switch"/);
  }
});

test('the story falls back to plain content when its script does not run', async () => {
  const css = await read('style.css');
  const language = await read('language.js');
  const story = await read('historia.js');
  assert.match(css, /html:not\(\.js\) \.viagem/);
  assert.match(css, /html:not\(\.js\) \.palco/);
  assert.match(language, /classList\.add\("js"\)/);
  assert.match(language, /dataset\.historia\) document\.documentElement\.classList\.remove\("js"\)/);
  assert.match(story, /dataset\.historia = "1"/);
  assert.match(story, /prefers-reduced-motion: reduce/);
});

test('pages keep to external styles and scripts, as the content security policy expects', async () => {
  for (const file of ['index.html', 'especialista/index.html', 'privacidade/index.html', 'en/index.html', 'en/specialist/index.html', 'en/privacy/index.html']) {
    const html = await read(file);
    assert.doesNotMatch(html, /\sstyle="|<style|\son[a-z]+="|<script>/, file);
  }
});

test('obsolete calculator script and styles are removed', async () => {
  const script = await read('site.js');
  const css = await read('style.css');
  assert.doesNotMatch(script, /setupCalculator|\.calculator/);
  assert.doesNotMatch(css, /\.calculator\b|\.example\b|\.sliders\b|\.formula\b/);
  assert.match(css, /\.tinted\s*\{/);
});

test('on portrait phones the guide keeps its horizontal steps and names the scene below', async () => {
  const css = await read('style.css');
  const story = await read('historia.js');
  for (const [file, lead] of [['index.html', 'Desça para ver'], ['en/index.html', 'Scroll down for']]) {
    const html = await read(file);
    const [, names, first] = html.match(/<a class="proxima" href="#ferramentas" data-cenas="([^"]+)">[\s\S]*?<b>([^<]+)<\/b>/);
    assert.equal(names.split('|').length, 7, 'one destination for the opening and each of the six scenes');
    assert.equal(names.split('|')[0], first);
    assert.ok(html.includes('<span>' + lead + ' <b>'));
    assert.match(html, /historia\.js\?v=8/);
  }
  assert.match(css, /grid-template-columns: repeat\(6, 1fr\)/);
  assert.match(css, /\.proxima \{\s*display: none;/, 'only shown on portrait phones');
  assert.match(story, /if \(peeked \|\| still\.matches\) return 0;/, 'no preview movement with reduced motion');
});

test('starting the film from the opening does not pause it while it rises into view', async () => {
  assert.match(await read('historia.js'), /if \(shown < \.05 && \(s > 1 \|\| performance\.now\(\) - movedAt > 1500\)\) film\.pause\(\);/);
});
