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
