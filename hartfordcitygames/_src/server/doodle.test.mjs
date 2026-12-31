// Doodle Post: the rules, many random games, and that nobody is told a word before they're done guessing it. No server needed: node doodle.test.mjs
import A from 'node:assert'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const f = path.join(os.tmpdir(), 'doodle-' + process.pid + '.mjs'); fs.writeFileSync(f, fs.readFileSync(new URL('./src/doodle.js', import.meta.url), 'utf8').replace('./rude.js', new URL('./src/rude.js', import.meta.url).href)); const { doodle, WORDS, right, up, fin, STROKE, TRIES, INK } = await import(f); fs.unlinkSync(f);
const ok = s => console.log('ok   ' + s), R = n => Math.random() * n | 0;
A.equal(new Set(WORDS.map(w => w.toLowerCase())).size, WORDS.length); A(WORDS.every(w => /^[A-Z][a-z]{1,10}$/.test(w))); A(WORDS.length >= 200); ok(WORDS.length + ' words, no doubles');
// guesses
for (const [w, g, y] of [['Castle', 'castle', 1], ['Castle', ' CASTLE! ', 1], ['Castle', 'castles', 1], ['Castle', 'a big castle', 1], ['Castle', 'casle', 1], ['Castle', 'catsle', 1], ['Castle', 'house', 0], ['Box', 'boxes', 1], ['Bus', 'bus', 1], ['Cat', 'cart', 0], ['Cat', 'bat', 0], ['Glasses', 'glass', 1], ['Bus', 'buses', 1], ['Dress', 'dress', 1], ['Glasses', 'glasses', 1], ['Pear', 'peas', 0], ['Rose', 'roses', 1], ['Sun', '', 0], ['Mouse', 'mice', 0], ['Strawberry', 'strawbery', 1]]) A.equal(right(w, g), !!y, w + ' / ' + g);
ok('guesses: any case, plurals, one typo in a long word, the word among others');
const pt = (x, y) => { const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; return c[x >> 6] + c[x & 63] + c[y >> 6] + c[y & 63]; };
const stroke = (n = 5) => '' + R(10) + R(4) + Array.from({ length: n }, () => pt(R(1024), R(1024))).join('');
A(STROKE.test(stroke())); A(!STROKE.test('12AB')); A(!STROKE.test('4' + 'ABCD')); A(!STROKE.test('05ABCD')); A(!STROKE.test('00' + 'AB<D')); ok('strokes: only the expected letters');
const T = n => ({ code: 'ABCD', g: 'doodle', phase: 'lobby', due: 0, D: {}, win: '', P: Array.from({ length: n }, (_, i) => ({ k: 'p' + i, name: 'P' + i, on: true, in: false, w: 0 })) });
const P = (S, k) => S.P.find(p => p.k === k), told = [], api = { say(o) { told.push(o); }, save() {}, tell() {} }, go = (S, k, m) => doodle.msg(S, P(S, k), m, api);
{ const S = T(1); A.equal(doodle.start(S, '2'), false); }
// nobody sees what they mustn't
function secret(S) {
  for (const p of S.P) {
    const V = doodle.view(S, p.k); A(!('used' in V)); if (S.phase !== 'play') continue;
    for (const k in S.D.A) { const a = S.D.A[k], v = V.D.A[k]; if (k === p.k) { A.deepEqual(v.ch, a.ch); A.equal(v.w, a.w); continue; } A.deepEqual(v.ch, []); A.equal(v.w, fin(a, p.k) ? a.w : ''); A.equal(v.n, a.w.length); A.equal(v.L.length, a.L.length); }
    V.D.past.forEach(R2 => Object.values(R2).forEach(a => A.equal(a.L.length, 0)));
  }
}
// a game, with players who draw, guess (rightly or not), give up and sometimes undo
let games = 0, rounds = 0;
for (let t = 0; t < 400; t++) {
  const n = 2 + R(7), S = T(n), of = 1 + R(3); A.notEqual(doodle.start(S, String(of)), false); A.equal(S.phase, 'play'); A.equal(Object.keys(S.D.A).length, n); secret(S);
  const all = Object.values(S.D.A).flatMap(a => a.ch); A.equal(new Set(all).size, n * 3, 'no word twice in a round');
  let guard = 0, rd = 1;
  while (S.phase === 'play' && guard++ < 5000) {
    if (S.D.rd !== rd) { rd = S.D.rd; rounds++; A.equal(Object.keys(S.D.A).length, n); Object.values(S.D.A).forEach(a => { A.equal(a.w, ''); A.equal(a.L.length, 0); }); }
    const p = S.P[R(n)], a = S.D.A[p.k], x = R(10);
    if (!a.w) { A.equal(go(S, p.k, { op: 'ink', s: stroke() }), undefined); A.equal(S.D.A[p.k].L.length, 0); go(S, p.k, { op: 'pick', i: R(3) }); A(a.ch.includes(a.w)); }
    else if (!a.done && x < 4) { const s = stroke(1 + R(30)); go(S, p.k, { op: 'ink', s }); A.equal(a.L.at(-1), s); A.equal(go(S, p.k, { op: 'pick', i: 0 }), undefined, 'no other word once drawing'); }
    else if (!a.done && x === 4 && a.L.length) { const l = a.L.length; go(S, p.k, { op: 'undo' }); A.equal(a.L.length, l - 1); }
    else if (!a.done && x < 7 && a.L.length) { go(S, p.k, { op: 'post' }); }
    else {
      const k = Object.keys(S.D.A).filter(k => k !== p.k)[R(n - 1)], b = S.D.A[k]; if (!b) continue; const was = b.G[p.k] ? b.G[p.k].t.length : 0, done = fin(b, p.k);
      const g = R(3) ? 'nope' + Array.from({ length: 12 }, () => 'qxjvkz'[R(6)]).join('') : b.w; const r = go(S, p.k, R(8) ? { op: 'guess', k, w: g } : { op: 'pass', k });
      if (!b.w || !b.L.length) A.equal(r, undefined, 'nothing to guess yet'); else if (done) A.equal(r, undefined, 'finished with that one');
      else if (b.G[p.k] && !b.G[p.k].ok && !b.G[p.k].up && S.D.A[k] === b && g !== b.w) A.equal(b.G[p.k].t.length, was + 1, JSON.stringify([g, b.w, b.G[p.k], r]));
    }
    A.equal(go(S, p.k, { op: 'guess', k: p.k, w: (a.w || 'x') }), undefined, 'not your own'); secret(S);
    if (S.phase === 'play') { const U = up(S); A(U.length > 0, 'somebody is always up'); }
  }
  A.equal(S.phase, 'done', 'every game ends'); games++; A.equal(S.D.past.length, of); secret(S);
  // the points: 3, 2 or 1 for a right guess, 1 for the artist each time
  const w = Object.fromEntries(S.P.map(p => [p.k, 0])); for (const R2 of S.D.past) for (const k in R2) for (const g in R2[k].G) { const o = R2[k].G[g].ok; A(o >= 0 && o <= TRIES); if (o) { w[g] += 4 - o; w[k]++; } }
  S.P.forEach(p => A.equal(p.w, w[p.k])); const best = Math.max(...S.P.map(p => p.w)), B = S.P.filter(p => p.w === best); A.equal(S.win, best && B.length === 1 ? B[0].k : '');
}
ok(games + ' random games of 2 to 8 players, ' + rounds + ' rounds after the first');
// three wrong guesses and that one is over, and its word is shown
{ const S = T(3); doodle.start(S, '1'); const a = S.D.A.p1; go(S, 'p1', { op: 'pick', i: 0 }); go(S, 'p1', { op: 'ink', s: stroke() });
  A.equal(doodle.view(S, 'p0').D.A.p1.w, ''); for (let i = 0; i < TRIES; i++) go(S, 'p0', { op: 'guess', k: 'p1', w: 'zzz' + 'abc'[i] }); A(fin(a, 'p0')); A.equal(doodle.view(S, 'p0').D.A.p1.w, a.w); A.equal(doodle.view(S, 'p2').D.A.p1.w, '');
  A.equal(go(S, 'p0', { op: 'guess', k: 'p1', w: a.w }), undefined); A.equal(a.G.p0.ok, 0); go(S, 'p0', { op: 'guess', k: 'p1', w: 'zzzb' }); A.equal(a.G.p0.t.length, TRIES);
  go(S, 'p2', { op: 'guess', k: 'p1', w: 'zzza' }); go(S, 'p2', { op: 'guess', k: 'p1', w: 'ZZZA' }); A.equal(a.G.p2.t.length, 1, 'the same wrong guess twice counts once');
  // everybody has it before it is posted: nothing more to draw
  go(S, 'p2', { op: 'guess', k: 'p1', w: a.w.toLowerCase() }); A.equal(a.G.p2.ok, 2); A(a.done); A.deepEqual(up(S).sort(), ['p0', 'p2'], 'p1 has nothing left to do until the others draw');
  ok('three tries, the word shown when you’re done, a drawing everyone has got is finished'); }
// rude guesses aren't shown to anybody
{ const S = T(2); doodle.start(S, '1'); go(S, 'p1', { op: 'pick', i: 0 }); go(S, 'p1', { op: 'ink', s: stroke() }); told.length = 0; const w = (await import(new URL('./src/rude.js', import.meta.url).href)).Names.words()[0][0]; A.equal(go(S, 'p0', { op: 'guess', k: 'p1', w }), undefined); A(told.some(o => o.op === 'bad')); A(!S.D.A.p1.G.p0); ok('rude guesses are turned away'); }
// too much ink
{ const S = T(2); doodle.start(S, '1'); go(S, 'p0', { op: 'pick', i: 1 }); told.length = 0; let n = 0; while (go(S, 'p0', { op: 'ink', s: '00' + 'AAAA'.repeat(400) }) === undefined && !told.length && n < 100) n++; A(told.some(o => o.op === 'full')); A(S.D.A.p0.ink <= INK); ok('a drawing can hold ' + S.D.A.p0.L.length + ' long strokes, then it is full'); }
// somebody is away: the others can go on without them, but not while they're here
{ const S = T(3); doodle.start(S, '2'); for (const k of ['p0', 'p1']) { go(S, k, { op: 'pick', i: 0 }); go(S, k, { op: 'ink', s: stroke() }); go(S, k, { op: 'post' }); }
  go(S, 'p0', { op: 'guess', k: 'p1', w: S.D.A.p1.w }); go(S, 'p1', { op: 'guess', k: 'p0', w: 'nah' }); go(S, 'p1', { op: 'pass', k: 'p0' }); A.deepEqual(up(S), ['p2']);
  A.equal(go(S, 'p0', { op: 'skip' }), undefined, 'not while p2 is here'); P(S, 'p2').on = false; A.equal(go(S, 'p2', { op: 'skip' }), undefined); A.equal(go(S, 'p0', { op: 'skip' }), true); A.equal(S.D.rd, 2); A.equal(Object.keys(S.D.past[0]).length, 2); A.equal(S.D.past[0].p0.G.p2.up, true); A.equal(P(S, 'p0').w, 3); A.equal(P(S, 'p1').w, 1);
  ok('away players can be skipped, their unposted drawing is left out'); }
console.log('all good');
