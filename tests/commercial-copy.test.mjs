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
    const lead = html.match(/<p class="lead">([\s\S]*?)<\/p>/)[1].replace(/<[^>]+>/g, '');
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
    const hero = html.match(/<section class="abertura">[\s\S]*?<\/section>/)[0];
    const contact = html.match(/<section class="section contact"[\s\S]*?<\/section>/)[0];
    assert.ok(hero.includes(cta) && hero.includes(first), home);
    assert.ok(contact.includes(explanation) && contact.includes(form), home);
    assert.ok(profile.includes(cta), specialist);
    assert.match(profile, /primeira reunião gratuita|free, no-obligation first meeting/);
    assert.match(html, /name="description"\s+content="[^"]*(?:Primeira reunião gratuita|Free first meeting)/);
  }
});

test('client data protection is stated in the opening and development block, and personal data next to the form', async () => {
  for (const [file, opening, development, text, policy] of [
    ['index.html', 'Atentos ao RGPD: protegemos os dados da sua empresa.', 'protegemos os dados da sua empresa, com atenção à segurança', 'Atentos ao RGPD: protegemos os seus dados.', '/privacidade/'],
    ['en/index.html', 'Mindful of GDPR: we protect your company’s data.', 'protect your company’s data, with security', 'Mindful of GDPR: we protect your data.', '/en/privacy/'],
  ]) {
    const html = await read(file);
    const hero = html.match(/<section class="abertura">[\s\S]*?<\/section>/)[0];
    const form = html.match(/<form id="contact-form"[\s\S]*?<\/form>/)[0];
    const scenes = html.match(/<section class="servicos"[\s\S]*?<\/section>/)[0].replace(/<\/?strong>/g, '');
    assert.ok(hero.includes('<a href="' + policy + '">' + opening + '</a>'), file);
    assert.ok(scenes.includes(development), file);
    assert.ok(form.includes(text) && form.includes('href="' + policy + '"'), file);
  }
});

test('the consulting tagline is not repeated in services outside the discovery link', async () => {
  for (const [file, term, label, discovery] of [
    ['index.html', /consultoria/i, 'O que fazemos', 'Oportunidades e prioridades'],
    ['en/index.html', /consulting/i, 'What we do', 'Opportunities and priorities'],
  ]) {
    const html = await read(file);
    const hero = html.match(/<section class="abertura">[\s\S]*?<\/section>/)[0];
    const scenes = html.match(/<section class="servicos"[\s\S]*?<\/section>/)[0].replace(/<\/?strong>/g, '');
    assert.match(hero, term, file);
    const links = scenes.match(/<a class="link" href="\/(?:consultoria-ia|en\/ai-consulting)\/">[\s\S]*?<\/a>/g);
    assert.equal(links?.length, 1, file);
    assert.match(links[0], term, file);
    assert.doesNotMatch(scenes.replace(links[0], ''), term, file);
    assert.ok(scenes.includes('<p class="eyebrow">' + label + '</p>'), file);
    assert.ok(scenes.includes('<h3>' + discovery + '</h3>'), file);
  }
});

test('mobile hero meeting and privacy text has a high-contrast backing without changing desktop', async () => {
  const css = await read('style.css');
  const rule = css.match(/\/\* Keep the meeting details[\s\S]*?\.abertura \.hero \.duration \{([^}]+)\}/);
  assert.ok(rule);
  assert.match(rule[1], /color: #f8fbff;/);
  assert.match(rule[1], /background-color: #0a172e;/);
  assert.match(rule[1], /box-shadow: 0 0 0 0\.28rem #0a172e;/);
  assert.match(css, /\.abertura \.hero \.duration\.protecao a \{\s*text-decoration-color: #b7c8de;/);
  for (const file of ['index.html', 'en/index.html']) {
    assert.match(await read(file), /\/style\.css\?v=37/);
  }
  const luminance = hex => {
    const channels = hex.match(/../g).map(c => parseInt(c, 16) / 255)
      .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  assert.ok((luminance('f8fbff') + 0.05) / (luminance('0a172e') + 0.05) >= 7);
});

test('the portrait phone opening keeps one message and one contact button', async () => {
  const css = await read('style.css');
  const opening = css.split('/* Abertura no telemóvel ao alto')[1];
  assert.match(opening, /:is\(\.eyebrow, \.extenso, \.watch, \.hero-notes\) \{\s*display: none;/);
  assert.match(opening, /:not\(\[data-passou\]\) \.nav-actions > \.button \{\s*opacity: 0;\s*visibility: hidden;/);
  assert.match(await read('inicio.js'), /toggleAttribute\("data-passou", !entries\.at\(-1\)\.isIntersecting\)/);
  // O que sai da abertura continua junto do formulário.
  for (const [file, short, meeting, privacy] of [
    ['index.html', 'A RAGO ajuda empresas a reduzir custos e aumentar a produtividade.', 'Primeira reunião gratuita · 30–45 minutos', 'Atentos ao RGPD: protegemos os seus dados.'],
    ['en/index.html', 'RAGO helps businesses reduce costs and increase productivity.', 'Free first meeting · 30–45 minutes', 'Mindful of GDPR: we protect your data.'],
  ]) {
    const html = await read(file);
    const lead = html.match(/<p class="lead">([\s\S]*?)<\/p>/)[1].replace(/<span class="extenso">[^<]*<\/span>|<\/?strong>/g, '').trim();
    assert.equal(lead, short, file);
    const contact = html.match(/<section class="section contact"[\s\S]*?<\/section>/)[0];
    assert.ok(contact.includes(meeting) && contact.includes(privacy), file);
  }
});

test('the living spiral is an enhancement over the still image', async () => {
  const script = await read('espiral.js');
  assert.match(script, /if \(!still\.matches\) \{[^}]*image\.decode\(\)/);
  assert.match(script, /if \(!gl\) return false;/);
  assert.match(script, /document\.hidden/);
  for (const file of ['index.html', 'en/index.html']) assert.match(await read(file), /<script defer src="\/espiral\.js\?v=5"><\/script>/);
});

test('every presentation text has its key phrases in bold, and never the whole text', async () => {
  for (const file of ['index.html', 'en/index.html']) {
    const html = await read(file);
    const opening = html.match(/<p class="lead">([\s\S]*?)<\/p>/)[1];
    const scenes = html.match(/<section class="servicos"[\s\S]*?<\/section>/)[0];
    const texts = [opening, ...[...scenes.matchAll(/<\/h[23]>\s*<p>([\s\S]*?)<\/p>/g)].map((match) => match[1])];
    assert.equal(texts.length, 6, file);
    const length = (text) => text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().length;
    for (const text of texts) {
      const bold = (text.match(/<strong>[\s\S]*?<\/strong>/g) || []).reduce((sum, part) => sum + length(part), 0);
      assert.ok(bold > 0 && bold < length(text) / 2, file + ': ' + text.trim());
    }
  }
});

test('the mouse only lights the spiral and never bends it', async () => {
  const mouse = (await read('espiral.js')).split('// Rato: só luz')[1].split('\n  }\n')[0];
  assert.doesNotMatch(mouse, /speed|twist|finger/);
  assert.match(mouse, /wave\(0\)/);
});

test('nothing heavy happens while the light enters the spiral', async () => {
  const script = await read('espiral.js');
  // A resolução escolhe-se antes da entrada; dentro do ciclo de desenho não se mexe no canvas.
  const loop = script.split('function frame(now) {')[1].split('\n    }\n')[0];
  assert.doesNotMatch(loop, /fit\(|quality|canvas\./);
  assert.ok(script.indexOf('await rehearse();') < script.indexOf('requestAnimationFrame(frame);\n\n'));
  // A verificação anti-spam só carrega perto do formulário.
  const site = await read('site.js');
  assert.match(site, /approach\.disconnect\(\);\s*loadVerification\(\);/);
  assert.match(site, /approach\.observe\(form\)/);
});
