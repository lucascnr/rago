import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const profile = 'https://www.linkedin.com/in/lucas-c-souza-455447134';
const company = 'https://www.linkedin.com/company/mimo-media/';
const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');

for (const [home, specialist, experience, label] of [
  ['index.html', 'especialista/index.html', 'Mais de 10 anos', 'Ver perfil no LinkedIn'],
  ['en/index.html', 'en/specialist/index.html', 'More than 10 years', 'View LinkedIn profile']
]) {
  test(specialist + ': personal LinkedIn and experience are consistent', async () => {
    const [page, homepage] = await Promise.all([read(specialist), read(home)]);
    assert.ok(homepage.includes(experience));
    assert.ok(page.includes('<strong>' + experience + '</strong>'));
    assert.ok(page.includes('<h1>Lucas Carneiro</h1>'));
    const link = page.match(/<a class="button outline expert-linkedin"[^>]*>[\s\S]*?<\/a>/)?.[0];
    assert.ok(link);
    assert.ok(link.includes('href="' + profile + '"'));
    assert.ok(link.includes('target="_blank" rel="noopener noreferrer"'));
    assert.ok(link.includes(label));
    const data = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(data.mainEntity.name, 'Lucas Carneiro');
    assert.deepEqual(data.mainEntity.sameAs, [profile]);
    assert.ok(page.includes(company), 'company LinkedIn remains in footer');
    assert.ok(homepage.includes(company), 'company contact stays unchanged');
    assert.ok(!homepage.includes(profile), 'personal link is limited to specialist page');
  });
}

for (const [home, specialist, role, distinction, cta] of [
  ['index.html', 'especialista/index.html', 'Consultor de IA e automação', 'não implica qualquer parceria', '/#contacto'],
  ['en/index.html', 'en/specialist/index.html', 'AI and automation consultant', 'do not imply a partnership', '/en/#contacto']
]) {
  test(specialist + ': portrait, consulting role and contact link', async () => {
    const [page, homepage] = await Promise.all([read(specialist), read(home)]);
    assert.match(page, /<img src="\/assets\/lucas-carneiro\.webp" width="800" height="797" alt="Lucas Carneiro" fetchpriority="high"/);
    assert.match(homepage, /class="profile-portrait" src="\/assets\/lucas-carneiro\.webp"[^>]+loading="lazy"/);
    assert.ok(homepage.includes(role));
    assert.ok(page.includes('<p class="expert-role">' + role + '</p>'));
    const hero = page.match(/<section class="expert-hero">[\s\S]*?<\/section>/)[0];
    assert.ok(hero.includes('class="button" href="' + cta + '"'));
    assert.ok(homepage.includes('id="contacto"'));
    const data = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(data.mainEntity.jobTitle, role);
    assert.equal(data.mainEntity.image, 'https://www.rago.pt/assets/lucas-carneiro.webp');
  });

  test(specialist + ': employer appears only in the career history', async () => {
    const [page, homepage] = await Promise.all([read(specialist), read(home)]);
    const timeline = page.match(/<div class="timeline">[\s\S]*?<\/section>/)[0];
    assert.match(timeline, /<p class="place">Datahouse · /);
    assert.ok(page.includes(distinction));
    assert.doesNotMatch(homepage + page.replace(timeline, ''), /datahouse/i);
    assert.doesNotMatch(homepage + page, /banking-dataplatform|setor bancário|financial institutions|Expert Software Engineer/i);
  });
}

test('approved portrait is a lightweight WebP without private image metadata', async () => {
  const portrait = await readFile(new URL('../assets/lucas-carneiro.webp', import.meta.url));
  assert.equal(portrait.subarray(0, 4).toString(), 'RIFF');
  assert.equal(portrait.subarray(8, 12).toString(), 'WEBP');
  assert.ok(portrait.length < 80_000);
  for (let offset = 12; offset + 8 <= portrait.length;) {
    const chunk = portrait.subarray(offset, offset + 4).toString();
    const size = portrait.readUInt32LE(offset + 4);
    assert.ok(!['EXIF', 'XMP ', 'ICCP'].includes(chunk), 'publish only approved image pixels');
    offset += 8 + size + size % 2;
  }
  const {publicFiles} = await import('../scripts/public-files.mjs');
  assert.ok(publicFiles.includes('assets/lucas-carneiro.webp'));
});

for (const [specialist, heading, location, collaboration] of [
  ['especialista/index.html', 'Experiência em Portugal, na Suíça, no Brasil e em Itália', 'Datahouse · Zurique, Suíça / Lisboa, Portugal', 'A partir do escritório em Lisboa, trabalho diretamente com as equipas da sede em Zurique.'],
  ['en/specialist/index.html', 'Experience in Portugal, Switzerland, Brazil and Italy', 'Datahouse · Zurich, Switzerland / Lisbon, Portugal', 'Based in the Lisbon office, I work directly with the teams at the Zurich headquarters.']
]) {
  test(specialist + ': international experience distinguishes headquarters and work location', async () => {
    const page = await read(specialist);
    assert.ok(page.includes('<h2>' + heading + '</h2>'));
    const timeline = page.match(/<div class="timeline">[\s\S]*?<\/section>/)[0];
    assert.ok(timeline.includes('<p class="place">' + location + '</p>'));
    assert.ok(timeline.includes(collaboration));
  });
}

for (const [file, role, specialistLink] of [
  ['index.html', 'Diretor comercial', '/especialista/'],
  ['en/index.html', 'Commercial Director', '/en/specialist/']
]) {
  test(file + ': team profiles and role-specific links are present', async () => {
    const page = await read(file);
    const team = page.match(/<section class="section light tinted specialist" id="equipa">[\s\S]*?<\/section>/)[0];
    const cards = [...team.matchAll(/<article class="profile">([\s\S]*?)<\/article>/g)];
    assert.equal(cards.length, 2);
    assert.ok(cards[1][1].includes('<h3>Lucas Carneiro</h3>'));
    assert.ok(cards[1][1].includes('href="' + specialistLink + '"'));
    assert.ok(cards[0][1].includes('<h3>Ricardo Barceló</h3>'));
    assert.ok(cards[0][1].includes('<p class="team-role">' + role + '</p>'));
    assert.match(cards[0][1], /src="\/assets\/ricardo-barcelo\.webp" width="640" height="640" alt="Ricardo Barceló" loading="lazy"/);
    assert.ok(cards[0][1].includes('href="https://wa.me/351962492949" target="_blank" rel="noopener noreferrer"'));
    assert.ok(cards[0][1].includes(file === 'index.html' ? 'Contactar por WhatsApp' : 'Contact on WhatsApp'));
    assert.ok(page.includes('id="contacto"'));
  });
}

test('commercial director portrait is explicitly published without private image metadata', async () => {
  const file = 'assets/ricardo-barcelo.webp';
  const portrait = await readFile(new URL('../' + file, import.meta.url));
  assert.equal(portrait.subarray(0, 4).toString(), 'RIFF');
  assert.equal(portrait.subarray(8, 12).toString(), 'WEBP');
  assert.ok(portrait.length < 80_000);
  for (let offset = 12; offset + 8 <= portrait.length;) {
    const chunk = portrait.subarray(offset, offset + 4).toString();
    const size = portrait.readUInt32LE(offset + 4);
    assert.ok(!['EXIF', 'XMP ', 'ICCP'].includes(chunk));
    offset += 8 + size + size % 2;
  }
  const {publicFiles} = await import('../scripts/public-files.mjs');
  assert.ok(publicFiles.includes(file));
});

test('the official Tech Visa purpose is prominent in both specialist pages', async () => {
  for (const [file, government, talent, purpose, source] of [
    ['especialista/index.html', 'Governo Português', 'atrair profissionais altamente qualificados', '«para o desenvolvimento do tecido empresarial português».', 'https://www.iapmei.pt/pt/saber-mais/empreendedorismo-e-inovacao/empreendedorismo/tech-visa/'],
    ['en/specialist/index.html', 'Portuguese Government', 'attract highly qualified professionals', '“to the development of the Portuguese business sector”.', 'https://www.iapmei.pt/pt/paginas/tech-visa-en/'],
  ]) {
    const page = await read(file);
    const highlight = page.match(/<aside class="tech-visa-highlight"[\s\S]*?<\/aside>/)?.[0];
    assert.ok(highlight, file);
    assert.ok(highlight.includes('<strong class="tech-visa-government">' + government + ' <span class="tech-visa-flag" aria-hidden="true">🇵🇹</span></strong>'));
    assert.ok(highlight.includes('<strong>' + talent + '</strong>'));
    assert.ok(highlight.includes('<strong class="tech-visa-quote">' + purpose + '</strong>'));
    assert.ok(highlight.includes('href="' + source + '" target="_blank" rel="noopener noreferrer"'));
    assert.match(highlight, /IAPMEI/);
    const participation = file.startsWith('en/') ? 'I am part of this programme as a highly qualified professional.' : 'Faço parte deste programa como profissional altamente qualificado.';
    assert.ok(highlight.includes('<p class="tech-visa-participation">' + participation + '</p>'));
    assert.ok(highlight.indexOf('tech-visa-participation') > highlight.indexOf('tech-visa-quote'));
    assert.doesNotMatch(highlight, /Obtive o meu visto|I obtained my Portuguese residence visa/);
    const timeline = page.match(/<div class="timeline">[\s\S]*?<\/section>/)?.[0];
    assert.ok(timeline);
    assert.ok(timeline.indexOf('<div class="career-note">') > timeline.lastIndexOf('</article>'));
    assert.match(timeline, /<div class="career-note">\s*<p class="expert-note">/);
    assert.doesNotMatch(page.slice(page.indexOf('class="section light percurso"'),page.indexOf('<div class="timeline">')), /expert-note/);
    assert.match(page, /style\.css\?v=36/);
  }
  const css = await read('style.css');
  assert.match(css, /\.tech-visa-highlight \{[\s\S]*?background: #0a172e/);
  assert.match(css, /\.tech-visa-highlight \.tech-visa-quote \{[\s\S]*?font-size: clamp\(/);
});

test('both specialist pages explain the way of working before the career history', async () => {
  for (const [file, heading, steps] of [
    ['especialista/index.html', 'Descomplicar o trabalho da sua empresa', ['Analisar', 'Escolher', 'Simplificar']],
    ['en/specialist/index.html', 'Making work simpler for your business', ['Analyse', 'Choose', 'Simplify']],
  ]) {
    const page = await read(file);
    const section = page.match(/<section class="section light tinted descomplicar">[\s\S]*?<\/section>/)?.[0];
    assert.ok(section, file);
    assert.ok(section.includes('<h2>' + heading + '</h2>'), file);
    const list = section.match(/<ol class="passos">[\s\S]*?<\/ol>/)[0];
    assert.deepEqual([...list.matchAll(/<h3>([^<]+)<\/h3>/g)].map((match) => match[1]), steps, file);
    assert.ok(page.indexOf('descomplicar">') < page.indexOf('percurso">'), file);
    // Fala do trabalho do cliente, sem lista de tecnologias.
    assert.doesNotMatch(page, /expert-tools|class="chip"|GraphQL|RabbitMQ/, file);
    // O essencial fica a negrito, nunca o texto todo.
    const texts = [
      page.match(/<p class="lead">([\s\S]*?)<\/p>/)[1],
      section.match(/<\/h2>\s*<p>([\s\S]*?)<\/p>/)[1],
    ];
    const length = (text) => text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().length;
    for (const text of texts) {
      const bold = (text.match(/<strong>[\s\S]*?<\/strong>/g) || []).reduce((sum, part) => sum + length(part), 0);
      assert.ok(bold > 0 && bold < length(text) / 2, file + ': ' + text.trim());
    }
    assert.equal(list.match(/<strong>/g).length, steps.length, file);
  }
});
