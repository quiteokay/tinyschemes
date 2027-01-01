// Crumb of Truth: the sentences in all languages, what counts as the real answer, many random games, and that nobody is told what is real or who wrote what too early. No server needed: node crumb.test.mjs
import A from 'node:assert'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { FACTS, LANGS } from './src/crumbfacts.js'; import { OTHER } from '../tests/on.mjs';
const f = path.join(os.tmpdir(), 'crumb-' + process.pid + '.mjs'), u = p => new URL(p, import.meta.url).href; fs.writeFileSync(f, fs.readFileSync(new URL('./src/crumb.js', import.meta.url), 'utf8').replace('./rude.js', u('./src/rude.js')).replace('./crumbfacts.js', u('./src/crumbfacts.js')));
const { crumb, CT, real, look, same, tidy, need } = await import(f); fs.unlinkSync(f); const { Names } = await import(u('./src/rude.js'));
const ok = s => console.log('ok   ' + s), R = n => Math.random() * n | 0, IDS = Object.keys(FACTS);
A(IDS.length >= 60); A.equal(new Set(IDS).size, IDS.length);
for (const id of IDS) {
  const x = FACTS[id]; A(/^https:\/\/\S+$/.test(x.src), id + ' names its source');
  for (const l of LANGS) {
    const e = x[l], n = id + ' ' + l; if (!e && l !== 'en' && !OTHER.includes(l)) continue; A(e, n); // one written while a language is paused has no line for it A.equal(e.q.split('___').length, 2, n + ': one gap'); A(e.q.length <= 135, n + ' is long'); A(e.more.length > 5 && e.more.length < 170, n + ' more'); A.equal(e.fake.length, 5, n);
    A(real(x, l, e.a), n + ': the truth itself'); const no = { ...x, [l]: { ...e, a: 'zzzzzzz' }, en: { ...x.en, a: 'zzzzzzz' } }; A(real(no, l, e.a), n + ': its key words');
    const L = [e.a, ...e.fake]; for (const t of L) { A(t.length <= CT.MAX, n + ' ' + t); A(!Names.rude(t) || /fagot|pedos$/.test(t), n + ' rude? ' + t); // two harmless Spanish ones
      A(look(t, l).length > 0); A(!/[<>|_"“”„«»]/.test(look(t, l)), n + ' ' + look(t, l)); } e.fake.forEach(t => A(!real(x, l, t), n + ': made up, but taken as real: ' + t)); L.forEach((a, i) => L.forEach((b, j) => i < j && A(!same(a, b, l), n + ': the same twice: ' + a + ' / ' + b)));
    A(!/[—–]/.test(e.q + e.more), n + ' has a dash');
  }
}
ok(IDS.length + ' sentences in ' + LANGS.length + ' languages, each with a source, a truth that is recognised and five made-up answers that are not');
for (const [l, a, b] of [['en', 'the Wheel.', 'WHEEL'], ['en', '“A big, scary dog!!”', 'BIG, SCARY DOG'], ['de', '„Ein Bär!“', 'BÄR'], ['es', 'El ratón…', 'RATON'], ['zh', '一只猫。', '猫'], ['en', '🐧 penguin ', 'PENGUIN'], ['en', 'a', 'A'], ['en', 'don’t know', "DON'T KNOW"]]) A.equal(look(a, l), b);
A(same('A cat', 'cats.', 'en')); A(same('Elefanten', 'ein Elefant', 'de') === false); A(same('strawbery', 'Strawberry', 'en')); A(!same('cat', 'cot', 'en')); ok('every answer is written the same way: capitals, no article, no quotes, no full stop');
const T = (n, b = 0) => ({ code: 'ABCD', g: 'crumb', phase: 'lobby', due: 0, D: {}, win: '', P: Array.from({ length: n }, (_, i) => ({ k: 'p' + i, name: 'P' + i, on: true, in: false, w: 0, ...(i >= n - b ? { bot: 1 + R(3) } : {}) })) });
const P = (S, k) => S.P.find(p => p.k === k); let told = []; const api = { say(o) { told.push(o); }, save() {}, tell() {} }, go = (S, k, m) => { told = []; return crumb.msg(S, P(S, k), { n: S.D.n, ...m }, api); };
const fact = S => FACTS[IDS[S.D.q.i]], txt = (l, i) => ({ en: 'invented thing ', de: 'erfundenes Ding ', es: 'cosa inventada ', zh: '编的东西', ar: 'شي مخترع ' })[l] + 'abcdefghijklmnop'[i % 16].repeat(3) + R(1e6);
function secret(S) { // what each phone gets
  for (const p of S.P) {
    const V = crumb.view(S, p.k); A(!('F' in V) && !('know' in V) && !('used' in V)); if (S.phase !== 'play') continue; A(!('B' in V.D)); const D = V.D, r = fact(S)[S.D.lang].a, now = JSON.stringify({ ...D, past: 0 });
    if (S.D.stage === 'write') A(!now.includes(r), 'the truth is not in what a phone gets while writing'); D.O.forEach((o, i) => { A(!('real' in o) && !('by' in o) && !('v' in o)); A.equal(!!o.my, S.D.O[i].by.includes(p.k)); });
    for (const q of S.P) if (q.k !== p.k) { A(D.W[q.k] === undefined || D.W[q.k] === 1, 'only that they are done'); A(D.V[q.k] === undefined || D.V[q.k] === 1); if (S.D.stage === 'write' && (S.D.W[q.k] || {}).t && S.D.W[q.k].t.toLowerCase() !== ((S.D.W[p.k] || {}).t || '').toLowerCase() && S.D.W[q.k].t !== (S.D.W[p.k] || {}).idea) A(!now.includes(JSON.stringify(S.D.W[q.k].t)), 'not what they wrote'); }
  }
}
let games = 0, solved = 0, fooled = 0, twins = 0, passes = 0;
for (let t = 0; t < 500; t++) {
  const n = 2 + R(7), b = R(n), S = T(n, b), lang = LANGS[R(5)], of = [3, 5, 8][R(3)]; for (const p of S.P) if (!p.bot) A.equal(crumb.msg(S, p, { op: 'me', l: lang, s: [1, 2, 3] }, api), true);
  A.equal(crumb.view(S, 'p0').tongue, lang); A.notEqual(crumb.start(S, of + ''), false); A.equal(S.D.lang, lang); A.equal(S.D.of, of); secret(S); let guard = 0;
  while (S.phase === 'play' && guard++ < 3000) {
    const N = need(S), hu = N.filter(k => !P(S, k).bot); A(N.length > 0, 'somebody is always up'); A.deepEqual(crumb.up(S), hu); const bo = N.filter(k => P(S, k).bot); A.equal(crumb.pending(S), bo.length > 0);
    if (bo.length && (!hu.length || R(3) === 0)) { S.D.B = Object.fromEntries(bo.map(k => [k, 0])); crumb.due(S, api); secret(S); continue; }
    const k = hu[R(hu.length)], D = S.D; if (!k) continue;
    if (R(40) === 0 && hu.length < n - b) { hu.forEach(q => P(S, q).on = false); const o = S.P.find(q => !q.bot && !N.includes(q.k)); if (o && !bo.length) { A.equal(go(S, o.k, { op: 'pass' }), true); passes++; } else if (o) A.equal(go(S, o.k, { op: 'pass' }), undefined); hu.forEach(q => P(S, q).on = true); secret(S); continue; }
    if (D.stage === 'write') {
      const x = R(8); if (x === 0) { A.equal(go(S, k, { op: 'write', t: fact(S)[lang].a }), undefined); A.equal(told[0].r, 'real'); } else if (x === 1) { go(S, k, { op: 'idea' }); const i = told[0].t; if (!i) continue; A(!real(fact(S), lang, i)); go(S, k, { op: 'idea' }); A.equal(told[0].t, i, 'one idea each'); go(S, k, { op: 'write', t: i }); } else if (x === 2 && Object.values(D.W).some(w => w.t)) { twins++; go(S, k, { op: 'write', t: Object.values(D.W).find(w => w.t).t.toLowerCase() + '.' }); } else { A.equal(go(S, k, { op: 'write', t: txt(lang, R(16)) }), told.length ? undefined : true, JSON.stringify(told)); if (R(6) === 0 && S.D === D && D.stage === 'write' && (D.W[k] || {}).t) { A.equal(go(S, k, { op: 'undo' }), true); A(need(S).includes(k)); } }
    } else {
      A(D.O.length >= CT.LEAST && D.O.length <= n + 1 || D.O.length === CT.LEAST); A.equal(D.O.filter(o => o.real).length, 1); A.equal(new Set(D.O.map(o => o.t)).size, D.O.length); D.O.forEach(o => A(o.real || !real(fact(S), lang, o.t), 'nothing beside the truth is the truth: ' + o.t));
      const i = R(D.O.length), my = D.O[i].by.includes(k), was = D.n, r = go(S, k, { op: 'pick', i }); A.equal(r, my ? undefined : true, 'not your own'); if (S.phase === 'play' && S.D.n === was && !my) A.equal(go(S, k, { op: 'pick', i: (i + 1) % D.O.length }), undefined, 'one pick');
    }
    if (S.phase === 'play') { A.equal(crumb.msg(S, P(S, k), { op: 'write', n: S.D.n - 1, t: 'late' }, api), undefined, 'nothing for an earlier sentence'); }
    secret(S);
  }
  A.equal(S.phase, 'done', 'every game ends'); games++; A.equal(S.D.past.length, of); A.equal(new Set(S.D.past.map(x => x.i)).size, of);
  const w = Object.fromEntries(S.P.map(p => [p.k, 0])); for (const x of S.D.past) for (const o of x.O) { if (o.real) { solved += o.v.length; o.v.forEach(k => w[k] += 2); } else { A(!o.v.some(k => o.by.includes(k))); fooled += o.v.length; o.by.forEach(k => w[k] += o.v.length); } }
  S.P.forEach(p => A.equal(p.w, w[p.k])); const best = Math.max(...S.P.map(p => p.w)), B = S.P.filter(p => p.w === best); A.equal(S.win, best && B.length === 1 ? B[0].k : ''); A.equal(crumb.msg(S, S.P[0], { op: 'saw' }, api), true); A.equal(crumb.msg(S, S.P[0], { op: 'saw' }, api), undefined); A.equal(crumb.view(S, 'p0').D.saw.p0, 1);
}
ok(games + ' random games of 2 to 8 with computers: ' + solved + ' right picks, ' + fooled + ' wrong ones, ' + twins + ' times the same idea, ' + passes + ' times on without somebody');
A.equal(crumb.start(T(1), '5'), false); { const S = T(3); S.know = { p0: { l: 'en', s: [] }, p1: { l: 'de', s: [] }, p2: { l: 'de', s: [] } }; A.deepEqual(crumb.view(S, 'p0').langs, { p0: 'en', p1: 'de', p2: 'de' }); crumb.start(S, '5.en'); A.equal(S.D.lang, 'en'); const Q = T(2); Q.know = { p0: { l: 'es', s: [] } }; crumb.start(Q, '3.de'); A.equal(Q.D.lang, 'es', 'a language nobody reads is not used'); }
{ const S = T(3), id = IDS[0], was = FACTS[id].de; S.know = { p0: { l: 'de', s: [], o: 1 }, p1: { l: 'de', s: [] }, p2: { l: 'de', s: [] } }; A.deepEqual(crumb.view(S, 'p1').langs, {}); crumb.start(S, '8.de'); A.equal(S.D.lang, 'en'); delete FACTS[id].de; for (let i = 0; i < 200; i++) { const Q = T(2); Q.know = { p0: { l: 'de', s: [] } }; crumb.start(Q, '8'); A(Q.D.lang === 'de' && ![Q.D.q.i, ...Q.F].includes(0)); } FACTS[id].de = was; ok('one phone that only speaks English is enough for English, and a sentence without a translation is only asked in English'); }
{ const S = T(2), all = IDS.map((_, i) => i), fresh = all.slice(-5); S.know = { p0: { l: 'en', s: all.slice(0, -5) }, p1: { l: 'en', s: [] } }; crumb.start(S, '5'); A.deepEqual([S.D.q.i, ...S.F].sort((a, b) => a - b), fresh); ok('two tables in one: the language most people read, and first the sentences nobody has seen'); }
{ const S = T(2); crumb.start(S, '3.en'); const w = Names.words()[0][0]; go(S, 'p0', { op: 'write', t: w }); A.equal(told[0].r, 'rude'); go(S, 'p0', { op: 'write', t: '  "…" 🐧' }); A.equal(told[0].r, 'empty'); for (let i = 0; i < CT.TRIES; i++) go(S, 'p0', { op: 'write', t: fact(S).en.a }); go(S, 'p0', { op: 'write', t: 'Something' }); A.equal(told[0].r, 'many'); go(S, 'p1', { op: 'write', t: '<b>x</b> ' + 'y'.repeat(300) }); A(S.D.W.p1.t.length <= CT.MAX && !/[<>]/.test(S.D.W.p1.t)); ok('rude, empty, far too many and far too long answers'); }
