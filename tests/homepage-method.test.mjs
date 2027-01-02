import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const homes = [
  ['index.html', 'Cada etapa é discutida com o cliente. Só avançamos para a próxima quando existe valor e um plano claro.', 'Conheça a equipa da RAGO'],
  ['en/index.html', 'We discuss each stage with the client. We only move forward when there is clear value and a plan.', 'Meet the RAGO team'],
];

test('both homepages are plain sections that scroll normally, from the opening to the form', async () => {
  for (const [file] of homes) {
    const html = await read(file);
    const order = ['class="abertura"', 'id="video"', 'id="servicos"', 'class="section tools"', 'id="equipa"', 'id="contacto"', 'id="contact-form"'].map(part => html.indexOf(part));
    assert.ok(order.every(position => position >= 0), file);
    assert.deepEqual(order, [...order].sort((a, b) => a - b), file);
    // introdução e quatro serviços, cada um com o seu texto e a sua ilustração
    assert.equal(html.split('class="servico"').length - 1, 5);
    assert.equal(html.split('class="ilustra"').length - 1, 5);
    assert.doesNotMatch(html, /class="(?:viagem|palco|guia|saltar|proxima|dica|explore)"/, file + ': no pinned stage, steps or prompts');
  }
  const script = await read('inicio.js');
  assert.doesNotMatch(script, /touchmove|passive: false/, 'the scroll belongs to the browser');
  assert.doesNotMatch(await read('style.css'), /\.abertura \{[^}]*position: sticky/);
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
  for (const [file, home] of [['index.html', ''], ['especialista/index.html', '/'], ['consultoria-ia/index.html', '/'], ['privacidade/index.html', '/'], ['en/index.html', ''], ['en/specialist/index.html', '/en/'], ['en/ai-consulting/index.html', '/en/'], ['en/privacy/index.html', '/en/']]) {
    const header = (await read(file)).match(/<header class="topbar">[\s\S]*?<\/header>/)[0];
    assert.doesNotMatch(header, /menu-toggle|navlinks/);
    assert.equal(header.split('class="button"').length - 1, 1, file);
    assert.ok(header.includes('class="button" href="' + home + '#contacto"'), file);
    assert.match(header, /class="language-switch"/);
  }
});

test('everything is visible when the homepage script does not run or motion is reduced', async () => {
  const css = await read('style.css');
  const language = await read('language.js');
  const hidden = css.indexOf('.js .ilustra:not(.vista)');
  assert.ok(hidden > 0);
  assert.ok(css.lastIndexOf('@media (prefers-reduced-motion: no-preference)', hidden) > css.lastIndexOf('\n}\n@', hidden));
  assert.doesNotMatch(css.replaceAll('.js .ilustra:not(.vista)', ''), /\.ilustra:not\(\.vista\)/, 'nothing is hidden without the js class');
  assert.match(language, /classList\.add\("js"\)/);
  assert.match(language, /dataset\.inicio\) document\.documentElement\.classList\.remove\("js"\)/);
  assert.match(await read('inicio.js'), /dataset\.inicio = "1"/);
});

test('pages keep to external styles and scripts, as the content security policy expects', async () => {
  for (const file of ['index.html', 'consultoria-ia/index.html', 'en/ai-consulting/index.html', 'especialista/index.html', 'privacidade/index.html', 'en/index.html', 'en/specialist/index.html', 'en/privacy/index.html']) {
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

test('the film is centred when it starts and stops once it has left the screen', async () => {
  const script = await read('inicio.js');
  assert.match(script, /"filme:inicio"/);
  assert.match(script, /!entries\.at\(-1\)\.isIntersecting && performance\.now\(\) - started > 1500/);
});
