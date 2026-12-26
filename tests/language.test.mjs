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
  const hint = {hidden:true};
  const doc = {querySelector(selector) { return selector === ".language-hint" ? hint : null; },addEventListener(event, fn) { if (event === 'DOMContentLoaded') fn(); },querySelectorAll(selector) { return selector === '[data-language]' ? links : [internal]; }};
  const context = vm.createContext({URL,location:{href:url.href,pathname:url.pathname,origin:url.origin,replace(value){redirected=value;}},navigator:{languages},localStorage:{getItem(){if(!storageAllowed) throw Error();return preference;},setItem(_,value){if(!storageAllowed)throw Error(); preference=value;}},history:{replaceState(_,x,value){clean=value;}},document:doc,window:{addEventListener(){}}});
  vm.runInContext(script,context);
  return {redirected, preference, clean, links, internal, hint};
}
test('Portuguese browser remains on Portuguese site', () => assert.equal(navigate('/', ['pt-BR']).redirected,undefined));
test('a fresh English browser sees a link without losing the Portuguese URL', () => {
  const x = navigate('/?utm_source=ig#contacto',['en-US']);
  assert.equal(x.redirected,undefined);
  assert.equal(x.hint.hidden,false);
  assert.equal(x.links[1].href,'https://www.rago.pt/en/?utm_source=ig&lang=en#contacto');
  assert.equal(navigate('/especialista/', ['en-US']).redirected,undefined);
});
test('suggestion uses first supported language without overriding a choice', () => {
  assert.equal(navigate('/', ['fr-FR','pt-PT','en']).hint.hidden,true);
  assert.equal(navigate('/', ['fr-FR','en-GB','pt']).hint.hidden,false);
  assert.equal(navigate('/', ['en-US'],'pt').hint.hidden,true);
});
test('unsupported or missing languages never trigger an automatic redirect', () => {
  assert.equal(navigate('/', ['de-DE']).redirected,undefined);
  assert.equal(navigate('/', []).redirected,undefined);
  assert.equal(navigate('/', []).hint.hidden,true);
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
  for(const [file,lang,path,other] of [['index.html','pt-PT','/','/en/'],['especialista/index.html','pt-PT','/especialista/','/en/specialist/'],['en/index.html','en-GB','/en/','/'],['en/specialist/index.html','en-GB','/en/specialist/','/especialista/']]) {
    const html = await readFile(new URL('../'+file,import.meta.url),'utf8');
    assert.ok(html.includes(`<html lang="${lang}">`));
    assert.ok(html.includes(`rel="canonical" href="https://www.rago.pt${path}"`));
    assert.ok(html.includes(`href="https://www.rago.pt${other}"`));
    assert.ok(html.includes(`href="${other}?lang=${lang==='pt-PT'?'en':'pt'}"`));
    assert.ok(html.includes('mailto:contacto@rago.pt'));assert.ok(html.includes('https://www.instagram.com/rago.pt/'));assert.ok(html.includes('https://www.linkedin.com/company/mimo-media/'));assert.equal(html.includes('<form id="contact-form"'), path === '/' || path === '/en/');
  }
});
