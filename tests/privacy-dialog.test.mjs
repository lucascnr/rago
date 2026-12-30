import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source = await readFile(new URL('../site.js', import.meta.url), 'utf8');
const functions = source.slice(source.indexOf('function privacyDestination('), source.indexOf('function setupPrivacyDialog('));
const sandbox = vm.createContext({ URL });
vm.runInContext(functions, sandbox);
const base = 'https://www.rago.pt/?lang=pt#contacto';
const link = (href, target='', download=false) => ({ href, target, hasAttribute: key => key === 'download' && download });

test('only same-origin privacy links open in the in-place dialog', () => {
  for (const href of ['/privacidade/', '/en/privacy/?lang=en']) assert.ok(sandbox.privacyDestination(link(href),base));
  for (const href of ['/especialista/', 'https://other.example/privacidade/', 'javascript:alert(1)']) assert.equal(sandbox.privacyDestination(link(href),base),null);
  assert.equal(sandbox.privacyDestination(link('/privacidade/','_blank'),base),null);
  assert.equal(sandbox.privacyDestination(link('/privacidade/','',true),base),null);
});

test('policy content links never execute JavaScript or data URLs', () => {
  assert.equal(sandbox.safePrivacyHref('https://www.cnpd.pt/',base),'https://www.cnpd.pt/');
  assert.equal(sandbox.safePrivacyHref('mailto:contacto@rago.pt',base),'mailto:contacto@rago.pt');
  assert.equal(sandbox.safePrivacyHref('javascript:alert(1)',base),null);
  assert.equal(sandbox.safePrivacyHref('data:text/html,test',base),null);
});

test('privacy notice remains reachable by ordinary links without JavaScript', async () => {
  for (const [file,route] of [['index.html','/privacidade/'],['en/index.html','/en/privacy/'],['especialista/index.html','/privacidade/'],['en/specialist/index.html','/en/privacy/']]) {
    const html = await readFile(new URL('../'+file,import.meta.url), 'utf8');
    assert.ok(html.includes('href="'+route+'"'));
    assert.ok(html.includes('site.js?v=11'));
  }
  assert.match(source,/dialog\.showModal\(\)/);
  assert.match(source,/opener\?\.focus\(\{ preventScroll: true \}\)/);
  const dialogCode = source.slice(source.indexOf('function privacyDestination('),source.indexOf('\nconst video ='));
  assert.doesNotMatch(dialogCode, /localStorage|sessionStorage|FormData|innerHTML|document\.cookie/);
});
