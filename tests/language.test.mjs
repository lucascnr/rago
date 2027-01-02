import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const script = await readFile(new URL('../language.js', import.meta.url), 'utf8');
function navigate(path, languages, initial, storageAllowed = true) {
  const url = new URL(path, 'https://www.rago.pt');
  let preference = initial, redirected, clean;
  const links = [{dataset:{language:'pt'}},{dataset:{language:'en'}}];
  const internal = {href:'https://www.rago.pt/especialista/'};
  const doc = {addEventListener(event, fn) { if (event === 'DOMContentLoaded') fn(); },querySelectorAll(selector) { return selector === '[data-language]' ? links : [internal]; }};
  const context = vm.createContext({URL,location:{href:url.href,pathname:url.pathname,origin:url.origin,replace(value){redirected=value;}},navigator:{languages},localStorage:{getItem(){if(!storageAllowed) throw Error();return preference;},setItem(_,value){if(!storageAllowed)throw Error(); preference=value;}},history:{replaceState(_,x,value){clean=value;}},document:doc,window:{addEventListener(){}}});
  vm.runInContext(script,context);
  return {redirected, preference, clean, links, internal};
}
test('Portuguese browser remains on Portuguese site', () => assert.equal(navigate('/', ['pt-BR']).redirected,undefined));
test('a fresh English browser keeps the Portuguese URL and working switch', () => {
  const x = navigate('/?utm_source=ig#contacto',['en-US']);
  assert.equal(x.redirected,undefined);
  assert.equal(x.links[1].href,'https://www.rago.pt/en/?utm_source=ig&lang=en#contacto');
  assert.equal(navigate('/especialista/', ['en-US']).redirected,undefined);
});
test('browser language preferences do not change the default page or choice', () => {
  for (const languages of [['fr-FR','pt-PT','en'],['fr-FR','en-GB','pt'],['en-US'],['de-DE'],[]]) {
    const x = navigate('/', languages);
    assert.equal(x.redirected,undefined);
    assert.equal(x.preference,undefined);
    assert.equal(x.links[1].href,'https://www.rago.pt/en/?lang=en');
  }
});
test('no redundant language banner remains on any localized page', async () => {
  for (const file of ['index.html','consultoria-ia/index.html','en/ai-consulting/index.html','especialista/index.html','privacidade/index.html','en/index.html','en/specialist/index.html','en/privacy/index.html']) {
    const html = await readFile(new URL('../'+file,import.meta.url),'utf8');
    assert.doesNotMatch(html,/language-hint|View this page in English/);
    assert.match(html,/data-language="(?:pt|en)"/);
  }
  assert.doesNotMatch(script,/language-hint|browserPreference/);
});
test('saved Portuguese preference overrides English browser', () => assert.equal(navigate('/', ['en-US'],'pt').redirected,undefined));
test('saved English preference overrides Portuguese browser', () => assert.equal(navigate('/especialista/', ['pt-PT'],'en').redirected,'https://www.rago.pt/en/specialist/'));
test('an explicitly linked English page remains English even for Portuguese browsers', () => assert.equal(navigate('/en/specialist/', ['pt-PT'],'pt').redirected,undefined));
test('manual selection is remembered and cleans language query parameter', () => {
  const x = navigate('/?lang=pt&utm_source=linkedin#contacto',['en-GB'],'en');
  assert.equal(x.redirected,undefined);assert.equal(x.preference,'pt');assert.equal(x.clean,'https://www.rago.pt/?utm_source=linkedin#contacto');
});
test('switch links preserve their page, query and fragment', () => {
  const x=navigate('/en/specialist/?utm_source=ig#inicio',['pt-PT']);
  assert.equal(x.links[0].href,'https://www.rago.pt/especialista/?utm_source=ig&lang=pt#inicio');
  assert.equal(x.links[1].href,'https://www.rago.pt/en/specialist/?utm_source=ig&lang=en#inicio');
});
test('no storage: explicit choice still works; internal navigation retains it', () => {
  const x=navigate('/?lang=pt',['en-US'],undefined,false);
  assert.equal(x.redirected,undefined);assert.equal(x.clean,undefined);assert.equal(x.internal.href,'https://www.rago.pt/especialista/?lang=pt');
});
test('all locales contain working links, reciprocal alternates and contact routes', async () => {
  for(const [file,lang,path,other] of [['index.html','pt-PT','/','/en/'],['consultoria-ia/index.html','pt-PT','/consultoria-ia/','/en/ai-consulting/'],['en/ai-consulting/index.html','en-GB','/en/ai-consulting/','/consultoria-ia/'],['especialista/index.html','pt-PT','/especialista/','/en/specialist/'],['en/index.html','en-GB','/en/','/'],['en/specialist/index.html','en-GB','/en/specialist/','/especialista/']]) {
    const html = await readFile(new URL('../'+file,import.meta.url),'utf8');
    assert.ok(html.includes(`<html lang="${lang}">`));
    assert.ok(html.includes(`rel="canonical" href="https://www.rago.pt${path}"`));
    assert.ok(html.includes(`href="https://www.rago.pt${other}"`));
    assert.ok(html.includes(`href="${other}?lang=${lang==='pt-PT'?'en':'pt'}"`));
    assert.ok(html.includes('mailto:contacto@rago.pt'));assert.ok(html.includes('https://www.instagram.com/rago.pt/'));assert.ok(html.includes('https://www.linkedin.com/company/rago-pt/'));assert.equal(html.includes('<form id="contact-form"'), path === '/' || path === '/en/');
  }
});

test('consulting links retain the section and query in both directions', () => {
  const pt = navigate('/consultoria-ia/?utm_source=test#exemplos', ['pt-PT']);
  assert.equal(pt.links[1].href, 'https://www.rago.pt/en/ai-consulting/?utm_source=test&lang=en#exemplos');
  const en = navigate('/en/ai-consulting/?utm_source=test#perguntas', ['en']);
  assert.equal(en.links[0].href, 'https://www.rago.pt/consultoria-ia/?utm_source=test&lang=pt#perguntas');
  assert.equal(navigate('/consultoria-ia/', [], 'en').redirected, 'https://www.rago.pt/en/ai-consulting/');
});
