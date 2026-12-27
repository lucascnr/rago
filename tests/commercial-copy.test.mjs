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
