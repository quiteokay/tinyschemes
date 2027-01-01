// Your own ant: the short word it travels as, the drawings, the builder in the public app, and that the others see it. No browser needed, but jsdom, see learn.test.mjs.
// Run from _src after python3 build.py --dev:   NODE_PATH=…/node_modules node tests/ants.test.mjs
import { OTHER } from './on.mjs'; import A from 'node:assert'; import fs from 'node:fs'; import { createRequire } from 'node:module'; globalThis.Real = Response; const { table, phone } = await import('./learn.test.mjs'); // it puts a pretend Response in place
const { JSDOM, VirtualConsole } = createRequire(import.meta.url)('jsdom'), sleep = ms => new Promise(r => setTimeout(r, ms)), ok = s => console.log('ok   ' + s);
const Ants = (0, eval)('(function(){' + fs.readFileSync('src/ants.js', 'utf8') + ';return Ants})()');

{ // ---- the word and the drawing
  const src = ['index', 'party', 'race'].map(f => fs.readFileSync('server/src/' + f + '.js', 'utf8')).join('\n'), R = [...src.matchAll(/\/(\^\[a-z\]\{\d+,\d+\}\$)\/\.test\((?:m\.a|a|s\[2\]|b\.pet)[ )]/g)].map(m => new RegExp(m[1])); A(R.length >= 5, 'the server’s checks: ' + R.length);
  const all = Ants.READY.map(r => r[1]).concat(Array.from({ length: 2000 }, Ants.some)); Ants.PARTS.forEach((P, i) => { A(P.length <= 26); P.forEach((_, n) => { const q = [0, 0, 0, 0, 0]; q[i] = n; all.push(Ants.key(q)); q[0] = 11; all.push(Ants.key(q)); }); });
  const DP = new JSDOM('').window.DOMParser, xml = new DP(); for (const [i, a] of all.entries()) { A(Ants.is(a)); for (const r of R) A(r.test(a), a + ' ' + r); A.equal(Ants.key(Ants.parts(a)), a); if (i > 300) continue; const u = Ants.url(a); A(!/["<>#\s]\s*$|["<>#]/.test(u)); const d = xml.parseFromString(decodeURIComponent(u.slice(u.indexOf(',') + 1)), 'image/svg+xml'); A(!d.querySelector('parsererror'), a); A(!/NaN|undefined/.test(u), a); }
  A.equal(new Set(Ants.READY.map(r => r[1])).size, 16); for (const x of ['fox', 'tiny', 'anthony', 'ants', 'antsabcd', 'antsabcdef', 'antsABCDE', '"><b>', '', undefined]) A(!Ants.is(x)); A.deepEqual(Ants.parts('antszzzzz'), [0, 0, 0, 0, 0]); Ants.url('antszzzzz');
  ok(all.length + ' ants fit through the server and can be drawn, unknown parts too');
}
// ---- the app
async function app(store, { file = 'dist/index.html', path = '/', lang } = {}) {
  const E = [], vc = new VirtualConsole(); vc.on('jsdomError', e => { if (!/Not implemented|Could not load/.test(e.message)) E.push(e.message + (e.cause && e.cause.stack || '')); });
  const dom = new JSDOM(fs.readFileSync(file, 'utf8'), { url: 'https://tinyschemes.com' + path, runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, beforeParse(x) {
    for (const k in store) x.localStorage.setItem('golf.' + k, JSON.stringify(store[k])); if (lang) x.localStorage.setItem('golf.lang', JSON.stringify(lang)); x.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} }); x.scrollTo = () => {}; x.HTMLElement.prototype.scrollIntoView = () => {}; x.fetch = () => Promise.reject(new Error('offline')); x.WebSocket = class { constructor() { this.readyState = 0; } send() {} close() {} }; x.HTMLCanvasElement.prototype.getContext = () => null;
  } }), x = dom.window; await sleep(300); const $ = q => x.document.querySelector(q), $$ = q => [...x.document.querySelectorAll(q)];
  return { x, $, $$, E, tap: async q => { const e = typeof q === 'string' ? $(q) : q; A(e, 'not there: ' + q); e.dispatchEvent(new x.MouseEvent('click', { bubbles: true, cancelable: true })); await sleep(30); }, get: k => JSON.parse(x.localStorage.getItem('golf.' + k)), all: () => { const o = {}; for (let i = 0; i < x.localStorage.length; i++) { const k = x.localStorage.key(i); if (k.startsWith('golf.')) o[k.slice(5)] = JSON.parse(x.localStorage.getItem(k)); } return o; }, end() { A.deepEqual(E, []); x.close(); } };
}
const pic = a => Ants.url(a), open = async p => { await p.tap('#home [data-a=set]'); await p.tap('.prof'); A(p.$('#gname')); };
{ // somebody new
  let p = await app({}); const a = p.get('me').a; A(Ants.READY.some(r => r[1] === a), 'new people start as a ready-made ant: ' + a); A.match(p.get('me').k, /^g-[a-z]+-[a-z0-9]{4,8}$/); A.equal(p.$('#home .ic.me .av').getAttribute('src'), pic(a));
  await open(p); A.equal(p.$$('#antg button').length, 16); A(!p.$('#antg img[src*="av-"]'), 'no animals'); A.equal(p.$$('#antg .on').length, 1);
  await p.tap('#antg [data-k=' + Ants.READY[4][1] + ']'); A.equal(p.$('#antp').getAttribute('src'), pic(Ants.READY[4][1])); p.$('#gname').value = 'Ada'; const q = Ants.parts(Ants.READY[4][1]);
  for (let t = 1; t < 6; t++) { await p.tap('#antt [data-k="' + t + '"]'); const n = Ants.PARTS[t - 1].length; A.equal(p.$$('#antg button').length, n); q[t - 1] = n - 1; await p.tap('#antg [data-k="' + (n - 1) + '"]'); A.equal(p.$('#antp').getAttribute('src'), pic(Ants.key(q))); A.equal(p.$('#antg .on').dataset.k, String(n - 1)); }
  A.equal(p.$('#gname').value, 'Ada', 'the typed name stays'); await p.tap('[data-a=namego]'); A.equal(p.get('me').a, Ants.key(q)); A.equal(p.get('me').name, 'Ada'); A.equal(p.$('#home .ic.me .av').getAttribute('src'), pic(Ants.key(q)));
  const st = p.all(); p.end(); p = await app(st); A.equal(p.$('#home .ic.me .av').getAttribute('src'), pic(Ants.key(q)), 'after a reload'); await open(p); A.equal(p.$$('#antg button').length, 17); A.equal(p.$('#antg .on').dataset.k, Ants.key(q)); await p.tap('#sh-name [data-a=close]'); A(!p.$('#ask') && !p.$('#gname'), 'nothing changed, nothing asked');
  await open(p); await p.tap('[data-a=antrnd]'); const r = p.$('#antp').getAttribute('src'); A.notEqual(r, pic(Ants.key(q))); await p.tap('#sh-name [data-a=close]'); A(p.$('#ask') && p.$('#gname'), 'asks before a new ant is thrown away'); await p.tap('#ask'); A(!p.$('#ask')); A.equal(p.$('#antp').getAttribute('src'), r, 'back to the ant'); await p.tap('#ov'); await p.tap('#ask .n'); A(!p.$('#gname')); A.equal(p.get('me').a, Ants.key(q), 'not saved');
  await open(p); p.$('#gname').value = 'Bea'; await p.tap('#sh-name [data-a=close]'); await p.tap('#ask .y'); A(!p.$('#gname')); A.equal(p.get('me').name, 'Bea', 'saved'); A.equal(p.$$('#sh-name [data-a=namego]').length, 0);
  await p.tap('.tile[data-g=golf]'); await sleep(200); A(p.$('#seats img').getAttribute('src') === pic(Ants.key(q)), 'at the card table'); p.end();
  p = await app(st, { file: 'dist/hartfordcitygames/index.html', path: '/hartfordcitygames/' }); A(p.$('#hello img').getAttribute('src') === pic(Ants.key(q)), 'the family’s app shows it too'); p.end(); ok('a new ant: choose, change every part, save, reload, sit down');
}
{ // people who have an animal or one of the eight outfits
  for (const a of ['fox', 'tinychef']) {
    const me = { k: 'g-fox-abc123', name: 'Finn', a }; let p = await app({ me, picked: 1 }); A.equal(p.get('me').a, a); A.match(p.$('#home .ic.me .av').src, new RegExp('av-' + a + '\\.webp')); await open(p); A.match(p.$('#antp').src, new RegExp('av-' + a)); A.equal(p.$('#antg .on').dataset.k, a); await p.tap('#antt [data-k="3"]'); A.equal(p.$$('#antg .on').length, 0); await p.tap('[data-a=namego]'); A.equal(p.get('me').a, a, 'saving without a change keeps it');
    await open(p); await p.tap('#antt [data-k="4"]'); await p.tap('#antg [data-k="3"]'); const q = Ants.parts(a); q[3] = 3; await p.tap('[data-a=namego]'); A.equal(p.get('me').a, Ants.key(q)); p.end();
  }
  let p = await app({ me: { k: 'g-owl-abc123', name: 'Olive', a: 'owl' } }); A(Ants.is(p.get('me').a), 'an animal by chance becomes an ant'); A.equal(p.get('me').k, 'g-owl-abc123'); p.end();
  p = await app({ fam: 'anthony' }); await open(p); A.match(p.$('#antp').src, /av-bear/); A(!/av-(mom|anthony|heidi|satia|gma|gpa)/.test(p.$('#ov').innerHTML)); await p.tap('#antg [data-k=' + Ants.READY[2][1] + ']'); await p.tap('[data-a=namego]'); A.equal(p.get('pubme').a, Ants.READY[2][1]); p.end(); ok('animals and outfits stay until they are changed');
}
{ // the computer players: ants with names of their own, in every game. Their keys are the animals they used to be
  const B = Ants.BOTS, src = fs.readFileSync('server/src/bots.js', 'utf8'), keys = [...src.slice(src.indexOf('PETS = ['), src.indexOf(']];')).matchAll(/, '([a-z]+)'/g)].map(m => m[1]); A.equal(keys.length, 10); for (const k of keys) A(B[k], 'the server’s ' + k);
  const L = Object.keys(B).map(k => Ants.bot(k)); A.equal(new Set(L.map(a => Ants.parts(a)[0])).size, 12, 'every one in another color'); A.equal(new Set(Object.values(B).map(b => b[0])).size, 12); for (const a of L) A(Ants.is(a) && !Ants.READY.some(r => r[1] === a) && Ants.key(Ants.parts(a)) === a, a);
  for (const l of OTHER) { const J = JSON.parse(fs.readFileSync('src/lang/' + l + '.json', 'utf8')); for (const k in B) A(J[B[k][0]], l + ' ' + B[k][0]); } const names = /NAMES = \/\^\((.*?)\)/.exec(fs.readFileSync('src/i18n.js', 'utf8'))[1].split('|'); for (const k in B) A(names.includes(B[k][0]), k);
  const x = Ants.bot('fox'), y = Ants.bot('fox', [x]), P = [{ k: 'a', name: 'Rusty', a: x }, { k: 'b', name: 'Fox', a: 'fox' }, { k: 'cpu1', name: 'Fox', a: 'fox', bot: 2 }, { k: 'cpu2', name: 'Grandma', a: 'gma', bot: 1 }]; A(y !== x && Ants.is(y)); Ants.cast(P);
  A.deepEqual(P.map(p => [p.name, p.a]), [['Rusty', x], ['Fox', 'fox'], ['Rusty 2', y], ['Tiny', 'gma']], 'people stay who they are');
  A.match(fs.readFileSync('dist/app/party/index.html', 'utf8') , /SERVER = \{ gma: 'Tiny', gpa: 'Schemer' \}/, 'also in the built page');
  for (const a of ['fox', x]) { // in Golf, for somebody who is still the fox, and for somebody who made the very same ant
    const p = await app({ me: { k: 'g-fox-abc123', name: 'Finn', a }, picked: 1 }); await p.tap('.tile[data-g=golf]'); await sleep(200); A.match(p.$('#adda').textContent, /\+ Ant/); await p.tap('#adda'); A.equal(p.$$('.pets [data-a=addp]').length, 8); A(!p.$('.pets img[src*="av-"]'), 'no animals');
    A.equal(p.$('.pets [data-k=fox]').textContent, 'Rusty'); await p.tap('.pets [data-k=fox]'); await p.tap('#adda'); A(p.$('.pets [data-k=fox]').disabled, 'only once'); await p.tap('.pets [data-k=owl]'); const S = p.$$('#seats img').map(i => i.getAttribute('src')); A.match(p.$('#seats').textContent, /Rusty.*Prof/);
    a === 'fox' ? A.match(S[0], /av-fox\.webp/) : A.equal(S[0], pic(x)); A(S.includes(pic(a === 'fox' ? x : y)), 'the computer’s ant'); A(S.includes(pic(Ants.bot('owl')))); A.equal(new Set(S).size, S.length, 'nobody looks like anybody else'); await p.tap('#go'); await sleep(300); A(!/\b(Fox|Owl)\b/.test(p.$('#table').textContent));
    // a game from before: the seats still have the animals' names
    const st = p.all(), g = Object.keys(st).find(k => /^g\./.test(k)); p.end(); st[g].S.seats.forEach(s => { if (s.k === 'fox') s.name = 'Fox'; if (s.k === 'owl') s.name = 'Owl'; }); const o = await app(st); await o.tap('#cards [data-a=resume]'); await sleep(300); A.match(o.$('#table').textContent, /Rusty/); A(!/\b(Fox|Owl)\b/.test(o.$('#table').textContent)); A.deepEqual(o.E, []); o.end();
  }
  const p = await app({}, { file: 'dist/hartfordcitygames/index.html', path: '/hartfordcitygames/' }); await p.tap('.tile[data-g=golf]'); await sleep(200); await p.tap('#adda'); A.equal(p.$('.pets [data-k=fox]').textContent, 'Fox', 'the family keeps its animals'); A.match(p.$('.pets [data-k=fox] img').src, /av-fox/); p.end();
  for (const r of ['jack', 'queen', 'king']) for (const s of 'abcd') A(fs.existsSync('../img/av-' + r + s + '.webp')); ok('the computer players are twelve ants with names, and people keep their looks');
}
{ // every text, every language
  for (const lang of OTHER) { const p = await app({}, { lang }); await open(p); for (let t = 0; t < 6; t++) { await p.tap('#antt [data-k="' + t + '"]'); await sleep(40); } await p.tap('[data-a=antrnd]'); await p.tap('#sh-name [data-a=close]'); A(!/changes|save/i.test(p.$('#ask').textContent), lang); await p.tap('#ask'); const miss = Object.keys(p.x.eval('I18N.miss')).filter(k => !/^(TinySchemes|English)$/.test(k) && k !== p.get('me').name && [...Ants.PARTS.flat(), ...Ants.READY].map(r => r[0]).concat(['Ants', 'Color', 'Background', 'Hat', 'Face', 'In hand', 'Another name', 'Surprise me', 'The one you have', 'Save', 'Save your changes?', 'Don’t save']).includes(k)); A.deepEqual(miss, [], lang); A.notEqual(p.$('#antt button').textContent, 'Ants'); p.end(); } ok('all texts in ' + (OTHER.join(', ') || 'English only'));
}
{ // through the real table to the other phones
  await Promise.all(['heist', 'lane', 'cafe', 'moth'].map(async g => { const tb = table(g), P = await phone(g, tb), a = Ants.READY[11][1], c = await tb.join('p2', () => {}); c.send(JSON.stringify({ op: 'hi', n: 'Ben', a })); await sleep(120); A.equal(P.S().P[1].a, a); A([...P.x.document.querySelectorAll('#panel img')].some(i => i.getAttribute('src') === pic(a)), g + ': in the waiting room'); c.send('{"op":"start","o":"short"}'); await sleep(200); A.equal(P.S().phase, 'play'); P.errors(); P.close(); })); ok('seen in the waiting room and at the table of four games');
}
{ // a page from before v0.59 asks for somebody's ant as if it were a file: the new service worker gives it Tiny
  for (const f of ['dist/sw.js', 'dist/hartfordcitygames/sw.js']) {
    const on = {}, asked = [], none = { match: async () => undefined, put: async () => {}, keys: async () => [], delete: async () => {} }, Rq = class { constructor(u) { this.url = String(u); this.method = 'GET'; this.mode = 'no-cors'; } };
    new Function('self', 'caches', 'fetch', 'Request', 'location', fs.readFileSync(f, 'utf8'))({ addEventListener: (k, h) => { on[k] = h; }, skipWaiting() {}, clients: {} }, { open: async () => none, match: async () => undefined }, async q => { asked.push(q.url || q); return new globalThis.Real('x', { status: 200 }); }, Rq, { origin: 'https://tinyschemes.com' });
    for (const [a, b] of [['antsabcde', 'tiny'], ['fox', 'fox']]) { let r; asked.length = 0; on.fetch({ request: new Rq('https://tinyschemes.com/hartfordcitygames/img/av-' + a + '.webp?v=12'), respondWith: x => { r = x; }, waitUntil() {} }); A((await r).ok); A.deepEqual(asked, ['https://tinyschemes.com/hartfordcitygames/img/av-' + b + '.webp?v=12']); }
  } ok('older pages get Tiny');
}
process.exit(0);
