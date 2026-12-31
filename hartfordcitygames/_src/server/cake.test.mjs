// The rules of Cake Parade, without a server: can every blanket be won by every team, and never by somebody alone? Run: node cake.test.mjs (about a minute and a half), or only some levels: node cake.test.mjs 1,2,3, or everything but the levels: node cake.test.mjs rules
import A from 'node:assert'; import * as C from './src/cakewalk.js'; import { cake, STARTS, CAKES, enoughOf } from './src/cake.js'; import { plans, crew } from './cake.plan.mjs';
const ok = s => console.log('ok   ' + s), W = process.argv[2], ONLY = W && W !== 'rules' && W.split(',').map(Number), LV = ONLY || C.LEVELS.map((_, i) => i + 1); let T = 1.8e12; Date.now = () => T;
const said = [], api = { tell: o => said.push(o), save() {} }, who = (S, k) => S.P.find(p => p.k === k);
function table(n, lv, o = '1') { // n people at a table, everybody ready, at any level
  const S = { phase: 'lobby', D: {}, P: Array.from({ length: n }, (_, i) => ({ k: 'p' + i, name: 'P' + i, on: true, in: false })) }; cake.start(S, o); S.D.lv = lv; for (const p of S.P) cake.msg(S, p, { op: 'ok', n: S.D.n }, api); A.equal(S.D.stage, 'walk'); T = S.D.go; return S;
}
const say = (S, i, x, y, k = S.D.K[i]) => cake.msg(S, who(S, k), { op: 'go', i, x, y, n: S.D.n }, api);
function pass(S, ms, each) { for (const end = T + ms; T < end && S.D.stage === 'walk';) { T += 100; if (cake.busy(S)) cake.tick(S, api); if (each) each(); } }

// ---- the blankets
if (!ONLY) {
  A.equal(C.TOP, 12); for (const lv of STARTS) A(lv <= C.TOP);
  for (const lv of LV) for (let n = 2; n <= 8; n++) { const X = C.things(lv, n), P = C.lay(n, lv), H = C.LEVELS[lv - 1].H; A.equal(P.length, n); for (const p of P) A(p[0] > C.R && p[0] < C.W - C.R && p[1] < H); for (let i = 0; i < n - 1; i++) for (let q = 0; q < 700; q += 7) { A(C.room(X, q, ...P[i], ...P[i + 1])[0] > 12); A(C.room(X, q, ...P[i], ...P[i + 1], true)[0] > 12, 'nothing rolls into the start'); } for (const o of X) for (let q = 0; q < 700; q += 9) { const c = C.at(o, q); A(Math.min(c[1], c[3]) - o[5] > C.HOME + 8, 'the anthill is clear'); } }
  ok('12 blankets: room to start and room to arrive, for 2 to 8');
  for (let n = 2; n <= 8; n++) for (const lv of [1, 5, 9]) { const f = C.slices(n), e = enoughOf(n, lv); A(e >= f / 2 && e <= f * .7 && f - e >= 3, n + ': ' + e + ' of ' + f); } ok('enough cake: at least half, and always three bumps allowed');
}

// ---- a drilled team gets every cake home whole: every level, every team
for (const lv of W === 'rules' ? [] : LV) { let r = ''; for (let n = 2; n <= 8; n++) {
  let won = 0; for (const p of plans(n, lv)) {
    const S = table(n, lv), c = crew(n, lv, p), q0 = T; while (S.D.stage === 'walk' && T - q0 < 9e4 && !S.D.gone.length) { const D = S.D, to = c.next(D.q, D.P); to.forEach((t, i) => { if (!D.T[i] || D.T[i][0] !== t[0] || D.T[i][1] !== t[1]) say(S, i, ...t); }); for (let k = 0; k < 4; k++) { T += C.STEP; if (k % 3 === 2) cake.tick(S, api); } cake.tick(S, api); }
    if (S.D.stage === 'home' && !S.D.gone.length) { A.equal(S.D.got, S.D.full); won = (T - q0) / 1000; break; }
  } A(won, 'level ' + lv + ' has no way for ' + n); r += ' ' + won.toFixed(0) + 's';
} ok('level ' + lv + ' can be won by 2 to 8:' + r); }
if (ONLY) process.exit();

// ---- never alone, and never without one of the team
{ let far = 0; for (const lv of [1, 4, 7, 11]) for (const n of [2, 3, 5, 8]) for (let i = 0; i < n; i += Math.max(1, n - 1)) { const S = table(n, lv), was = JSON.parse(JSON.stringify(S.D.P)); S.D.full = 999; S.D.need = 0; for (let k = 0; k < 60; k++) { for (let j = 0; j < n; j++) say(S, j, Math.random() * 360, k % 3 ? 20 : Math.random() * 700, S.D.K[i]); pass(S, 700); } A.equal(S.D.stage, 'walk'); S.D.P.forEach((p, j) => { if (j !== i) A.deepEqual(p, was[j], 'only my own ants listen to me'); else far = Math.max(far, Math.hypot(p[0] - was[j][0], p[1] - was[j][1])); }); } A(far > 20); ok('one player alone moves one part of the cake, and only as far as it stretches'); }
{ const n = 4, S = table(n, 1); const [p] = plans(n, 1), c = crew(n, 1, p); for (let k = 0; k < 600 && S.D.stage === 'walk'; k++) { c.next(S.D.q, S.D.P).forEach((t, i) => { if (i !== 2) say(S, i, ...t); }); pass(S, 100); } A.equal(S.D.stage, 'walk'); A(S.D.P[2][1] > 600); ok('three of four can’t do it without the fourth'); }

// ---- bumps: a slice, a jump back, a moment of stars. Too many, and the cake is lost
{ const S = table(2, 1), D = S.D, full = D.full; A.equal(full, C.slices(2)); let was = D.P.map(p => p.slice()), hits = 0; const ram = () => { say(S, 0, 58, 470); say(S, 1, 58, 470); };
  while (S.D.stage === 'walk' && hits < 20) { ram(); pass(S, 100); if (D.gone.length > hits) { hits++; A.equal(D.gone.length, hits, 'one slice at a time'); A.deepEqual(D.T, [null, null]); if (D.stage !== 'walk') break; const P = JSON.stringify(D.P); A(C.room(C.things(1, 2), D.q, ...D.P[0], ...D.P[1])[0] > 0, 'it jumps back to where nothing is'); ram(); pass(S, 300); A.equal(JSON.stringify(D.P), P, 'stars: nobody walks'); } }
  A.equal(D.stage, 'lost'); A.equal(full - D.gone.length, D.need - 1); A.equal(D.cakes, CAKES - 1); A.equal(new Set(D.gone.map(g => g[0])).size, hits); T = S.due; cake.due(S); A.equal(D.stage, 'ready'); A.equal(D.why, 'lost'); A.equal(D.lv, 1); ok('bumps: ' + hits + ' slices gone, and the next cake starts at the same blanket');
  for (const c of [1, 0]) { for (const p of S.P) cake.msg(S, p, { op: 'ok', n: S.D.n }, api); T = D.go; for (let k = 0; k < 900 && D.stage === 'walk'; k++) { ram(); pass(S, 100); } A.equal(D.cakes, c); T = S.due; cake.due(S); } A.equal(S.phase, 'done'); A.deepEqual(D.res, { won: false, cakes: 0, slices: 0 }); A(cake.msg(S, S.P[0], { op: 'more' }, api)); A.equal(S.phase, 'play'); A.equal(S.D.cakes, 3); ok('three cakes gone: it’s over, and three more from the same blanket'); }
{ const lv = 6, S = table(2, lv), D = S.D; D.P = [[180, 380], [180, 470]]; D.P[0][1] = 430; D.P[1][1] = 520; T += 100; cake.tick(S, api); A.equal(D.gone.length, 1); const m = D.M; while (D.q < m - 3) { T += 34; cake.tick(S, api); } A.equal(D.gone.length, 1); T += 200; cake.tick(S, api); A.equal(D.gone.length, 2); ok('something that moves hits a cake that stands still, but not again right away'); }

// ---- the whole parade: 12 levels, roles change, the count of slices
{ const S = table(2, 1); let front = new Set(), got = 0; for (let lv = 1; lv <= 12; lv++) { A.equal(S.D.lv, lv); front.add(S.D.K[0]); S.D.P = [[100, 60], [200, 60]]; say(S, 0, 110, 60); T += 100; cake.tick(S, api); A.equal(S.D.stage, 'home'); got += S.D.full; T = S.due; cake.due(S); if (lv < 12) { for (const p of S.P) cake.msg(S, p, { op: 'ok', n: S.D.n }, api); T = S.D.go; } } A.equal(front.size, 2); A.equal(S.phase, 'done'); A.deepEqual(S.D.res, { won: true, cakes: 12, slices: got }); A.equal(cake.msg(S, S.P[0], { op: 'more' }, api), undefined); ok('twelve cakes home, everybody walks in front once in a while'); }

// ---- people come and go
{ const S = table(3, 1), D = S.D, i = D.K.indexOf('p1'); who(S, 'p1').on = false; cake.enough(S); A(!D.hold); const y = D.P[i][1]; say(S, i, D.P[i][0], y - 30, 'p0'); pass(S, 1000); A(D.P[i][1] < y - 5, 'anybody can lead the ants of someone who is away'); who(S, 'p1').on = true; cake.back(S); const now = D.P[i].slice(); say(S, i, 300, 300, 'p0'); pass(S, 500); A.deepEqual(D.P[i], now, 'and not any more when they are back'); ok('a phone goes away and comes back');
  who(S, 'p1').on = false; who(S, 'p1').left = true; cake.enough(S); S.P.push({ k: 'new', name: 'New', on: true }); cake.back(S); A.equal(D.K[i], 'new'); ok('somebody new takes over from someone who left');
  who(S, 'new').on = false; cake.enough(S); who(S, 'p2').on = false; const q = D.q; cake.enough(S); A(D.hold); A(!cake.busy(S)); T += 6e4; say(S, D.K.indexOf('p0'), 100, 100); A.equal(D.q, q); who(S, 'p2').on = true; cake.back(S); A(!D.hold); A.equal(D.go, T + 3000); T += 2900; cake.tick(S, api); A.equal(D.q, q); T += 400; say(S, D.K.indexOf('p0'), 100, 100); A(D.q > q && D.q < q + 10); ok('fewer than two: everything waits, then goes on from there');
  who(S, 'p2').on = false; cake.enough(S); T = S.due; cake.due(S); A.equal(S.phase, 'done'); ok('and after ten minutes it’s over'); }
{ const S = table(2, 1); T = S.due; cake.due(S); A.equal(S.D.stage, 'ready'); A.equal(S.D.why, 'nap'); A.equal(S.D.cakes, 3); ok('nobody has moved for four minutes: a nap, at no cost'); }
{ const S = table(2, 1), D = S.D, was = JSON.stringify(D.P); for (const m of [{ op: 'go', i: 9, x: 1, y: 1 }, { op: 'go', i: .5, x: 1, y: 1 }, { op: 'go', i: '0', x: 1, y: 1 }, { op: 'go', i: -1 }, { op: 'go' }, { op: 'nonsense' }]) cake.msg(S, S.P[0], { ...m, n: D.n }, api); say(S, 0, NaN, 1e99); cake.msg(S, S.P[0], { op: 'go', i: D.K.indexOf('p0'), x: 5, y: 5, n: D.n - 1 }, api); pass(S, 500); A.equal(JSON.stringify(D.P), was); const S1 = { phase: 'lobby', D: {}, P: [{ k: 'a', on: true }] }; A.equal(cake.start(S1, '1'), false); ok('nonsense moves nothing, and nobody starts alone'); }
