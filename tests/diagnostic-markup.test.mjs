import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('both homepages offer the short accessible form and manual alternatives', async () => {
  for (const [file, optional, heading] of [
    ['index.html', '(opcional)', 'Pedido de diagnóstico'],
    ['en/index.html', '(optional)', 'Request a discovery meeting'],
  ]) {
    const html = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    const form = html.match(/<form id="contact-form"[\s\S]*?<\/form>/)?.[0];
    assert.ok(form, file);
    assert.ok(form.includes(heading));
    for (const id of ['name','email','empresa','processo']) {
      assert.ok(form.includes('for="' + id + '"'));
      const field = form.match(new RegExp('<(?:input|textarea) id="' + id + '"[^>]*>'))?.[0];
      assert.ok(field, id);
      assert.equal(/\brequired\b/.test(field), id === 'name' || id === 'email');
    }
    assert.equal(form.split(optional).length - 1, 2);
    assert.match(form, /role="status"/);
    assert.match(form, /id="diagnostic-turnstile"/);
    assert.match(form, /type="submit" class="button" disabled/);
    assert.match(form, /<button type="button" class="button outline email-request" hidden>/);
    assert.doesNotMatch(form, /Resend|Turnstile\./, 'providers are explained in the privacy policy');
    const alternatives = html.slice(html.indexOf('</form>'));
    assert.match(alternatives, /mailto:contacto@rago\.pt/);
    assert.match(alternatives, /copy-email/);
    assert.match(alternatives, /<a class="button whatsapp" href="https:\/\/wa\.me\/351962492949" target="_blank" rel="noopener noreferrer"/);
    assert.match(alternatives, /instagram\.com\/rago\.pt/);
    assert.match(alternatives, /linkedin\.com\/company\/mimo-media/);
  }
});
