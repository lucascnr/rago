import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const script = await readFile(new URL('../language.js', import.meta.url), 'utf8');
const selector = 'main > section, .privacy-copy > header, .privacy-copy h2[id], footer';

function page(path, { y = 0, starts = [0, 5000, 6000, 7000], max = 8000, storage = true } = {}) {
  const url = new URL(path, 'https://www.rago.pt');
  const handlers = {}, windowHandlers = {}, assigned = [], positions = [];
  let clean;
  const links = ['pt', 'en'].map(language => ({ dataset: { language }, target: '' }));
  const root = { dataset: {}, scrollHeight: max + 900, classList: { add() {}, remove() {} } };
  const doc = {
    documentElement: root, fonts: { ready: Promise.resolve() },
    addEventListener(type, fn) { (handlers[type] ??= []).push(fn); },
    querySelector(s) { return s === '.topbar' ? { getBoundingClientRect: () => ({ height: 80 }) } : null; },
    querySelectorAll(s) {
      if (s === '[data-language]') return links;
      if (s === selector) return starts.map(start => ({ getBoundingClientRect: () => ({ top: start + 80 - win.scrollY }) }));
      return [];
    },
  };
  const win = {
    innerHeight: 900, scrollY: y,
    addEventListener(type, fn) { (windowHandlers[type] ??= []).push(fn); },
    removeEventListener(type, fn) { windowHandlers[type] = (windowHandlers[type] || []).filter(f => f !== fn); },
    requestAnimationFrame(fn) { fn(); },
    scrollTo({ top, behavior }) { assert.equal(behavior, 'instant'); positions.push(top); win.scrollY = top; },
  };
  vm.runInContext(script, vm.createContext({
    URL, document: doc, window: win,
    location: { href: url.href, pathname: url.pathname, origin: url.origin, assign: u => assigned.push(u), replace: u => assigned.push(u) },
    localStorage: { getItem() { if (!storage) throw Error(); return null; }, setItem() { if (!storage) throw Error(); } },
    history: { replaceState(_, __, value) { clean = value; } },
  }));
  function emit(type, target, detail = {}) { for (const fn of [...(target[type] || [])]) fn(detail); }
  emit('DOMContentLoaded', handlers);
  function click(language, detail = {}) {
    const link = links.find(l => l.dataset.language === language);
    let prevented = false;
    emit('click', handlers, { target: { closest: () => link }, button: 0, preventDefault() { prevented = true; }, ...detail });
    return prevented;
  }
  return { assigned, positions, root, win, click, links, cleaned: () => clean, load: async () => { emit('load', windowHandlers); await Promise.resolve(); await Promise.resolve(); }, input: () => emit('wheel', windowHandlers) };
}

test('click preserves scene progress and cleans temporary navigation state', async () => {
  const source = page('/?utm_source=ig#servicos', { y: 2100 });
  assert.equal(source.click('en'), true);
  const target = new URL(source.assigned[0]);
  assert.equal(target.pathname, '/en/');
  assert.equal(target.searchParams.get('utm_source'), 'ig');
  assert.equal(target.hash, '#servicos');
  assert.equal(target.searchParams.get('_rago_scroll'), '0:0.42000:0.26250');
  const destination = page(target.pathname + target.search + target.hash, { starts: [0, 5000, 5700, 6800], max: 7700 });
  assert.equal(destination.root.dataset.languageScroll, '1');
  await destination.load();
  assert.equal(destination.win.scrollY, 2100);
  assert.equal(destination.cleaned(), 'https://www.rago.pt/en/?utm_source=ig#servicos');
  assert.equal(destination.root.dataset.languageScroll, undefined);
});

test('same relative position within translated section, including contact hash', async () => {
  const source = page('/en/?utm_source=ig#contacto', { y: 7400 });
  source.click('pt');
  const target = new URL(source.assigned[0]);
  const destination = page(target.pathname + target.search + target.hash, { starts: [0, 5100, 6200, 7200], max: 8600 });
  await destination.load();
  assert.equal(destination.win.scrollY, 7760);
  assert.equal(destination.cleaned(), 'https://www.rago.pt/?utm_source=ig#contacto');
});

test('top and bottom stay top and bottom; storage disabled retains language query', async () => {
  for (const [y, expected, targetY] of [[0,'top',0],[8000,'bottom',9200]]) {
    const source = page('/especialista/', { y, storage: false });
    source.click('en');
    const target = new URL(source.assigned[0]);
    assert.equal(target.searchParams.get('_rago_scroll'), expected);
    const destination = page(target.pathname + target.search, { max: 9200, storage: false });
    await destination.load();
    assert.equal(destination.win.scrollY, targetY);
    assert.equal(destination.cleaned(), 'https://www.rago.pt/en/specialist/?lang=en');
  }
});

test('modified clicks, active language and normal deep links do not restore scroll', () => {
  const source = page('/#contacto', { y: 7000 });
  assert.equal(source.click('en', { ctrlKey: true }), false);
  assert.equal(source.click('en', { button: 1 }), false);
  assert.equal(source.click('pt'), false);
  assert.deepEqual(source.assigned, []);
  const direct = page('/en/#contacto');
  assert.equal(direct.positions.length, 0);
  assert.equal(direct.root.dataset.languageScroll, undefined);
});

test('invalid navigation state is ignored and user scroll cancels settling', async () => {
  const malformed = page('/en/?lang=en&_rago_scroll=0:9.9:0#contacto');
  assert.deepEqual(malformed.positions, []);
  assert.equal(malformed.cleaned(), 'https://www.rago.pt/en/#contacto');
  const destination = page('/en/?lang=en&_rago_scroll=1:0.50000:0.60000');
  const restored = destination.positions.length;
  destination.input();
  destination.win.scrollY = 321;
  await destination.load();
  assert.equal(destination.positions.length, restored);
  assert.equal(destination.win.scrollY, 321);
});
