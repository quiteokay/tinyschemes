// Café Spies: the rules, thousands of random games, and that nobody is told what they mustn't know. No server needed: node spies.test.mjs
import A from 'node:assert'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const f = path.join(os.tmpdir(), 'spies-' + process.pid + '.mjs'); fs.writeFileSync(f, fs.readFileSync(new URL('./src/spies.js', import.meta.url), 'utf8').replace('./rude.js', new URL('./src/rude.js', import.meta.url).href)); const { cafe, LIST, wrong, found, team } = await import(f); fs.unlinkSync(f);
const all = [...LIST[0], ...LIST[1]]; A.equal(new Set(all.map(w => w.toLowerCase())).size, all.length); A(all.every(w => /^[A-Z][a-z]{1,7}$/.test(w))); console.log('ok   ' + all.length + ' words, no doubles');
const T = n => { const S = { code: 'ABCD', g: 'cafe', phase: 'lobby', due: 0, D: {}, win: '', P: Array.from({ length: n }, (_, i) => ({ k: 'p' + i, name: 'P' + i, on: true, in: false, w: 0 })) }; cafe.view(S, 'p0'); return S; }, P = (S, k) => S.P.find(p => p.k === k), api = { say() {} }, go = (S, k, m) => cafe.msg(S, P(S, k), m, api), R = n => Math.random() * n | 0;
{ const S = T(1); A.equal(cafe.start(S, ''), false); const S3 = T(4); S3.P.forEach((p, i) => p.t = i ? 1 : 0); A.equal(cafe.start(S3, ''), false); }
for (const n of [2, 3]) { const S = T(n); cafe.start(S, 'easy'); const K = Object.values(S.D.K), c = K.map(k => k.filter(x => x === 'c').length); A.deepEqual(c, n === 2 ? [9, 9] : [7, 7, 7]); A.equal([...Array(25).keys()].filter(i => K.some(k => k[i] === 'c')).length, 15); A.equal(S.D.left, 11); } console.log('ok   15 contacts, shared fairly');
let ends = {}, leak = 0;
for (let g = 0; g < 6000; g++) {
  const n = 2 + g % 7, S = T(n); A.notEqual(cafe.start(S, ['easy', 'mid', 'hard'][g % 3]), false); const good = Math.random(), D0 = S.D.mode; A.equal(D0, n > 3 ? 'vs' : 'co'); if (n > 3) for (const t of [0, 1]) A(team(S, t).length >= 2);
  let s = 0; while (S.phase === 'play') {
    A(++s < 900, 'never ends'); const D = S.D, U = cafe.up(S); A(U.length); for (const p of S.P) { // nobody is told a secret that isn't theirs
      const V = cafe.view(S, p.k), k = Object.keys(V.D.K); A.deepEqual(k, D0 === 'co' ? [p.k] : D.G.includes(p.k) ? ['all'] : []); if (V.gave || V.used) leak++; }
    A.deepEqual(cafe.view(S, 'stranger').D.K, {});
    const k = U[R(U.length)], other = S.P.find(p => !U.includes(p.k)); if (other) { const b = JSON.stringify(S.D); go(S, other.k, { op: 'clue', w: 'xylophone', c: 1, n: D.n }); go(S, other.k, { op: 'flip', i: R(25), n: D.n }); go(S, other.k, { op: 'stop', n: D.n }); go(S, other.k, { op: 'skip', n: D.n }); A.equal(JSON.stringify(S.D), b, 'somebody played out of turn'); }
    if (D.stage === 'clue') { A(!go(S, k, { op: 'flip', i: 1, n: D.n })); A(go(S, k, { op: 'clue', w: 'Qzxy', c: 1 + R(4), n: D.n })); continue; }
    const key = D0 === 'co' ? D.K[D.giver] : D.K.all, want = D0 === 'co' ? 'c' : D.team, free = [...Array(25).keys()].filter(i => !D.R[i] && !(D.no[i] || []).includes(D.giver)); let L = free.filter(i => key[i] === want); if (Math.random() > good) L = free; const i = L[R(L.length)], q = D.n;
    if (D.hits && Math.random() < .3) { A(go(S, k, { op: 'stop', n: D.n })); continue; } go(S, k, { op: 'pick', i }); A(go(S, k, { op: 'flip', i, n: q })); if (S.phase === 'play') A(!go(S, k, { op: 'flip', i: (i + 1) % 25, n: q }), 'two taps at once');
  }
  const r = S.D.res, e = D0 + (r.ok ? ' won' : r.why ? ' ' + r.why : ' found all'); ends[e] = (ends[e] || 0) + 1; if (r.ok) A.equal(found(S.D), 15); if (D0 === 'vs' && !r.why) A.equal(found(S.D, r.team), S.D.tot[r.team]); A(Object.keys(cafe.view(S, 'p0').D.K).length);
}
A.equal(leak, 0); console.log('ok   6000 games end properly, secrets kept, nobody plays out of turn', JSON.stringify(ends));
{ const S = T(2); cafe.start(S, ''); const D = S.D; D.W = D.W.map((w, i) => 'Filler' + 'abcdefghijklmnopqrstuvwxy'[i]); D.W[0] = 'Snow'; D.W[1] = 'Café'.normalize(); A(wrong(D, 'snow')); A(wrong(D, 'Snowman')); A(wrong(D, 'cafe')); A(wrong(D, 'two words')); A(wrong(D, 'a1')); A(wrong(D, '<b>')); A.equal(wrong(D, 'Weihnachtsmarkt'), ''); A.equal(wrong(D, 'Jack-o’-lantern'), ''); D.R[0] = { t: 'c' }; A.equal(wrong(D, 'snowman'), ''); console.log('ok   words on the table can’t be clues'); }
{ const S = T(5); cafe.start(S, ''); const D = S.D, g = D.G[D.team], mates = team(S, D.team).filter(p => p.k !== g); A(!go(S, mates[0].k, { op: 'take' })); P(S, g).on = false; const big = mates.length > 1; A.equal(!!go(S, mates[0].k, { op: 'take' }), big); const t = S.D.team, o = team(S, 1 - t)[0].k; for (const p of team(S, t)) p.on = false; A(go(S, o, { op: 'skip', n: D.n })); A.equal(S.D.team, 1 - t); console.log('ok   an absent player doesn’t stop the game'); }
{ let a = new Set(), S = T(2), rep = 0; for (let i = 0; i < 8; i++) { cafe.start(S, ''); for (const w of S.D.W) { if (a.has(w) && LIST[0].includes(w)) rep++; a.add(w); } } A.equal(rep, 0); console.log('ok   no word comes back for 8 games'); }
