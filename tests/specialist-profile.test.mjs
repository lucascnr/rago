import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const profile = 'https://www.linkedin.com/in/lucas-souza-455447134';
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

const banking = 'https://www.datahouse.ch/en/banking-dataplatform/';
for (const [home, specialist, country, distinction, cta] of [
  ['index.html', 'especialista/index.html', 'empresa tecnológica suíça', 'não projetos da RAGO', '/#contacto'],
  ['en/index.html', 'en/specialist/index.html', 'Swiss technology company', 'not RAGO projects', '/en/#contacto']
]) {
  test(specialist + ': portrait, public banking reference and CTA', async () => {
    const [page, homepage] = await Promise.all([read(specialist), read(home)]);
    assert.match(page, /<img src="\/assets\/lucas-carneiro\.webp" width="800" height="797" alt="Lucas Carneiro" fetchpriority="high"/);
    assert.match(homepage, /class="profile-portrait" src="\/assets\/lucas-carneiro\.webp"[^>]+loading="lazy"/);
    assert.ok(page.includes(country));
    assert.ok(page.includes(distinction));
    assert.ok(page.includes('href="' + banking + '" target="_blank" rel="noopener noreferrer"'));
    assert.ok(page.includes('class="button" href="' + cta + '"'));
    const data = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(data.mainEntity.image, 'https://www.rago.pt/assets/lucas-carneiro.webp');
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
