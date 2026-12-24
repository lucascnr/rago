import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const script = await readFile(new URL('../site.js', import.meta.url), 'utf8');
const code = script.slice(script.indexOf('function setupEmailCopy'), script.indexOf('\nconst video ='));
for (const language of ["pt", "en"]) for (const fails of [false, true]) {
  test(`${language}: ${fails ? 'copy gracefully falls back to selecting address' : 'copy writes the displayed email address'}`, async () => {
    let copied, selected;
    const address = {textContent:'contacto@rago.pt'};
    const feedback = {textContent:''};
    const button = {hidden:true, addEventListener(_name, fn) { this.click = fn; }};
    const range = {selectNodeContents(value) { selected = value; }};
    const context = vm.createContext({button,address,feedback,language, navigator:{clipboard:{writeText: async value => {if(fails) throw Error('unavailable'); copied=value;}}}, document:{createRange:()=>range}, window:{getSelection:()=>({removeAllRanges(){},addRange(){}})}});
    vm.runInContext(code+'\nsetupEmailCopy(button, address, feedback, language);',context);
    assert.equal(button.hidden,false);
    await button.click();
    if (fails) { assert.equal(selected,address); assert.match(feedback.textContent,language === "en" ? /Select/ : /Copie/); }
    else { assert.equal(copied,'contacto@rago.pt'); assert.match(feedback.textContent,language === "en" ? /copied/ : /copiado/); }
  });
}
