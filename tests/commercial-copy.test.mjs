import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
for (const [file, benefits, narrow, prompt] of [
  ['index.html', /reduzir custos operacionais.*aumentar a produtividade/, /triagem de e-mails à preparação de relatórios|copia dados de encomendas|Por exemplo, reduzir o tempo gasto a preparar relatórios/, 'Que desafios ou objetivos gostaria de discutir?'],
  ['en/index.html', /reduce operating costs.*increase productivity/, /sorting emails to preparing reports|copy order details from emails into a spreadsheet|For example, reduce the time spent preparing reports/, 'What challenges or goals would you like to discuss?'],
]) {
  test(file + ': broad, benefit-led positioning in lead and metadata', async () => {
    const html = await read(file);
    const lead = html.match(/<p class="lead">([\s\S]*?)<\/p>/)[1];
    const meta = html.match(/name="description"\s+content="([^"]+)"/)[1];
    const og = html.match(/property="og:description"\s+content="([^"]+)"/)[1];
    assert.match(lead, benefits);
    assert.match(meta, benefits);
    assert.equal(meta, og);
    assert.doesNotMatch(html, narrow);
    assert.ok(html.includes('placeholder="' + prompt + '"'));
    // Keep the original video transcript aligned with the actual audio.
    assert.match(html, /E-mails, relatórios, dados copiados|Emails, reports, data copied/);
  });
}

test('the first diagnostic meeting is explicitly free on both homepages and specialist pages', async () => {
  for (const [home, specialist, cta, first, explanation, form] of [
    ['index.html', 'especialista/index.html', 'Pedir reunião gratuita', 'Primeira reunião gratuita · 30–45 minutos', 'A primeira reunião de diagnóstico é gratuita e sem compromisso.', 'para combinar a sua primeira reunião gratuita.'],
    ['en/index.html', 'en/specialist/index.html', 'Request a free meeting', 'Free first meeting · 30–45 minutes', 'The first discovery meeting is free, with no obligation.', 'to arrange your free first meeting.'],
  ]) {
    const html = await read(home);
    const profile = await read(specialist);
    const hero = html.match(/<div class="hero"[\s\S]*?<a class="explore"/)[0];
    const contact = html.match(/<section class="section contact"[\s\S]*?<\/section>/)[0];
    assert.ok(hero.includes(cta) && hero.includes(first), home);
    assert.ok(contact.includes(explanation) && contact.includes(form), home);
    assert.ok(profile.includes(cta), specialist);
    assert.match(profile, /primeira reunião gratuita|free, no-obligation first meeting/);
    assert.match(html, /name="description"\s+content="[^"]*(?:Primeira reunião gratuita|Free first meeting)/);
  }
});

test('client data protection is stated in the opening and development scenes, and personal data next to the form', async () => {
  for (const [file, opening, development, text, policy] of [
    ['index.html', 'Atentos ao RGPD: protegemos os dados da sua empresa.', 'protegemos os dados da sua empresa, com atenção à segurança', 'Atentos ao RGPD: protegemos os seus dados.', '/privacidade/'],
    ['en/index.html', 'Mindful of GDPR: we protect your company’s data.', 'protect your company’s data, with security', 'Mindful of GDPR: we protect your data.', '/en/privacy/'],
  ]) {
    const html = await read(file);
    const hero = html.match(/<div class="hero"[\s\S]*?<a class="explore"/)[0];
    const form = html.match(/<form id="contact-form"[\s\S]*?<\/form>/)[0];
    const scenes = html.slice(html.indexOf('class="cena"'), html.indexOf('<nav class="guia"'));
    assert.ok(hero.includes('<a href="' + policy + '">' + opening + '</a>'), file);
    assert.ok(scenes.includes(development), file);
    assert.ok(form.includes(text) && form.includes('href="' + policy + '"'), file);
  }
});

test('the story does not repeat the consulting line: it stays in the opening scene only', async () => {
  for (const [file, term, label, discovery] of [
    ['index.html', /consultoria/i, 'O que fazemos', 'Oportunidades e prioridades'],
    ['en/index.html', /consulting/i, 'What we do', 'Opportunities and priorities'],
  ]) {
    const html = await read(file);
    const hero = html.match(/<div class="hero"[\s\S]*?<a class="explore"/)[0];
    const scenes = html.slice(html.indexOf('class="cena"'), html.indexOf('<nav class="guia"'));
    assert.match(hero, term, file);
    assert.doesNotMatch(scenes, term, file);
    assert.ok(scenes.includes('<p class="eyebrow">' + label + '</p>'), file);
    assert.ok(scenes.includes('<h3>' + discovery + '</h3>'), file);
  }
});

test('mobile hero meeting and privacy text has a high-contrast backing without changing desktop', async () => {
  const css = await read('style.css');
  const rule = css.match(/\/\* Keep the meeting details[\s\S]*?\.palco \.hero \.duration \{([^}]+)\}/);
  assert.ok(rule);
  assert.match(rule[1], /color: #f8fbff;/);
  assert.match(rule[1], /background-color: #0a172e;/);
  assert.match(rule[1], /box-shadow: 0 0 0 0\.28rem #0a172e;/);
  assert.match(css, /\.palco \.hero \.duration\.protecao a \{\s*text-decoration-color: #b7c8de;/);
  for (const file of ['index.html', 'en/index.html']) {
    assert.match(await read(file), /\/style\.css\?v=29/);
  }
  const luminance = hex => {
    const channels = hex.match(/../g).map(c => parseInt(c, 16) / 255)
      .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  assert.ok((luminance('f8fbff') + 0.05) / (luminance('0a172e') + 0.05) >= 7);
});

test('portrait hero notes share a full-width band while desktop retains its layout', async () => {
  const css = await read('style.css');
  assert.match(css, /\.palco \.hero-notes \{\s*display: contents;/);
  const band = css.match(/\/\* Single edge-to-edge backing[\s\S]*?\.palco \.hero-notes \{([^}]+)\}/);
  assert.ok(band);
  assert.match(band[1], /width: 100vw;/);
  assert.match(band[1], /margin-inline: calc\(\(100% - 100vw\) \/ 2\);/);
  assert.match(band[1], /background-color: #0a172e;/);
  for (const file of ['index.html', 'en/index.html']) {
    assert.match(await read(file), /<div class="hero-notes">[\s\S]*?<p class="duration">[\s\S]*?<p class="duration protecao">[\s\S]*?<\/div>/);
  }
});

test('short portrait viewports keep the free first meeting duration visible', async () => {
  const css = await read('style.css');
  const short = css.split('@media (max-width: 760px) and (max-height: 720px) {')[1].split('@media')[0];
  assert.doesNotMatch(short, /\.duration:not\(\.protecao\)/);
  assert.match(short, /\.palco \.hero \.duration \{\s*margin-top: 0\.55rem;/);
  for (const [file, text] of [['index.html','Primeira reunião gratuita · 30–45 minutos'],['en/index.html','Free first meeting · 30–45 minutes']]) {
    const hero = (await read(file)).split('<div class="lugar"')[0];
    assert.ok(hero.includes(text), file);
  }
});
