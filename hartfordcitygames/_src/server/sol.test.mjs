// Double Solitaire: the rules, and whole games between computers (no server needed): node sol.test.mjs
import A from 'node:assert'; import { sol as G, rank, suit, owner, onF, onT, deal, moves, stuck, play, draw, view } from './src/sol.js'; const ok = s => console.log('ok  ', s);
const d = deal(1), all = d.T.flatMap(P => P.c).concat(d.K); A.equal(all.length, 52); A.equal(new Set(all).size, 52); A(all.every(c => owner(c) === 1)); A.deepEqual(d.T.map(P => P.c.length), [1, 2, 3, 4, 5, 6, 7]); A.deepEqual(d.T.map(P => P.u), [0, 1, 2, 3, 4, 5, 6]); A.equal(d.K.length, 24); ok('a deal: 28 cards in 7 piles, 24 in the stock');
const c = (s, r, o = 0) => o * 52 + s * 13 + r; A(onF([], c(1, 0))); A(!onF([], c(1, 1))); A(onF([c(1, 0)], c(1, 1, 1))); A(!onF([c(1, 0)], c(2, 1))); A(onT({ c: [], u: 0 }, c(0, 12))); A(!onT({ c: [], u: 0 }, c(0, 11)));
A(onT({ c: [c(1, 8)], u: 0 }, c(0, 7))); A(!onT({ c: [c(1, 8)], u: 0 }, c(2, 7))); A(!onT({ c: [c(1, 8)], u: 0 }, c(0, 6))); A(!onT({ c: [c(1, 8)], u: 1 }, c(0, 7))); ok('Ace to King in one suit in the middle (any deck), down in alternating colors on your own, only a King in an empty space');
const table = L => ({ phase: 'lobby', D: {}, P: L.map((b, i) => ({ k: 'p' + i, bot: b, on: true, in: false, w: 0 })) });
const count = S => { const D = S.D; return D.order.map((k, o) => { const n = D.T[k].flatMap(P => P.c).length + D.K[k].length + D.W[k].length + D.F.flat().filter(x => owner(x) === o).length; return n; }); };
const legal = S => { for (const F of S.D.F) F.forEach((x, i) => A(i ? suit(x) === suit(F[i - 1]) && rank(x) === rank(F[i - 1]) + 1 : rank(x) === 0)); for (const k of S.D.order) for (const P of S.D.T[k]) { A(P.u <= Math.max(0, P.c.length - 1)); for (let j = P.u + 1; j < P.c.length; j++) A(onT({ c: [P.c[j - 1]], u: 0 }, P.c[j])); } };
// computers only, straight on the rules, with a clock that we move on ourselves
const real = Date.now; let now = real(); Date.now = () => now;
for (const L of [[1], [3], [1, 1], [3, 3], [1, 2, 3], [3, 3, 3, 3], [1, 3]]) {
  let ups = [], wins = {}, mins = [], full = 0;
  for (let g = 0; g < 150; g++) {
    const S = table(L); G.start(S); let n = 0; while (S.phase === 'play') { A(++n < 30000, 'never ends'); now = Math.max(now, S.due); G.due(S); A(count(S).every(x => x === 52)); }
    legal(S); A.equal(S.P.reduce((a, p) => a + p.w, 0), S.D.F.flat().length); A(S.D.took < 30 * 6e4 + 5000, 'took ' + S.D.took); mins.push(S.D.took / 6e4); full += S.P.some(p => p.w === 52);
    if (!S.P.some(p => p.w === 52)) A(S.P.every(p => stuck(S.D, p.k)), 'ended while someone could move'); ups.push(...S.P.map(p => p.w)); const w = S.win && S.P.find(p => p.k === S.win).bot; wins[w || '-'] = (wins[w || '-'] || 0) + 1;
  }
  ups.sort((a, b) => a - b); mins.sort((a, b) => a - b); ok(`levels ${L}: cards up, middle ${ups[ups.length >> 1]}; minutes, middle ${mins[75].toFixed(1)}, longest ${mins[149].toFixed(1)}; someone got all 52 in ${full} of 150; wins by level ${JSON.stringify(wins)}`);
}
// two people: what is and isn't allowed
const S = table([0, 0]), D = () => S.D, P = k => S.P.find(p => p.k === k), said = [], api = { say: o => said.push(o) }, say = (k, m) => G.msg(S, P(k), m, api); G.start(S);
A(!say('p0', { op: 'draw' })); A.deepEqual(said.map(o => o.op), ['no', 's']); now += 4000; const before = D().K.p0.length; A(say('p0', { op: 'draw' })); A.equal(D().K.p0.length, before - 1); A.equal(D().W.p0.length, 1);
A(!say('p0', { op: 'mv', c: D().T.p1[0].c[0], to: 't', i: 1 })); A(!say('p0', { op: 'mv', c: D().T.p0[6].c[0], to: 't', i: 0 })); ok('only your own cards, only face-up ones, only before the start nothing');
// a little table, set up by hand: p0 has the Ace of hearts on top of a pile, p1 has the other one; both go for the same spot
const Q = D(); Q.T.p0[0] = { c: [c(1, 0, 0)], u: 0 }; Q.T.p1[0] = { c: [c(1, 0, 1)], u: 0 }; Q.T.p0[1] = { c: [c(0, 5, 0), c(1, 1, 0)], u: 1 };
A(say('p0', { op: 'mv', c: c(1, 0, 0), to: 'f', i: 3 })); A.equal(Q.F[3].length, 1); A.equal(P('p0').w, 1); A(say('p1', { op: 'mv', c: c(1, 0, 1), to: 'f', i: 3 })); A.equal(Q.F[3].length, 1); A(Q.F.findIndex(F => F[0] === c(1, 0, 1)) >= 0);
A(say('p0', { op: 'mv', c: c(1, 1, 0), to: 'f', i: 3 })); A.equal(Q.T.p0[1].u, 0); A.equal(Q.T.p0[1].c.length, 1); ok('the first to a shared pile gets it, the second goes to another that fits; a card that is uncovered turns over');
Q.T.p0[2] = { c: [c(3, 9, 0)], u: 0 }; Q.T.p0[3] = { c: [c(0, 4, 0), c(2, 10, 0), c(0, 9, 0)], u: 1 }; A(!say('p0', { op: 'mv', c: c(0, 9, 0), to: 't', i: 2 })); Q.T.p0[2] = { c: [c(0, 11, 0)], u: 0 }; A(say('p0', { op: 'mv', c: c(2, 10, 0), to: 't', i: 2 })); A.equal(Q.T.p0[2].c.length, 3); A.equal(Q.T.p0[3].u, 0); A(!say('p0', { op: 'mv', c: c(2, 10, 0), to: 'f' })); ok('a run moves together, only whole');
const V = view(S), J = JSON.stringify(V.D); A(V.D.T.p0[6].c.slice(0, 6).every(x => x === -1)); A.equal(typeof V.D.K.p1, 'number'); A(!('B' in JSON.parse(J))); A(!JSON.stringify(V.D.T).includes(String(D().T.p1[6].c[0]) + ',')); ok('phones never see face-down cards or the stocks');
A(say('p1', { op: 'done' })); A.equal(S.phase, 'play'); A(!P('p1').in); A(say('p0', { op: 'done' })); A.equal(S.phase, 'done'); ok('“I’m done”: out, and when everybody is, it’s over');
const S2 = table([0, 3]); G.start(S2); S2.D.T.p0 = Array.from({ length: 7 }, () => ({ c: [], u: 0 })); S2.D.K.p0 = []; S2.D.W.p0 = [c(0, 5, 0)]; A(stuck(S2.D, 'p0')); S2.D.W.p0 = [c(0, 12, 0)]; A(!stuck(S2.D, 'p0')); ok('stuck: nothing that could move anywhere');
// the phones know the same rules (party/sol.js), for moving at once and for where a tap sends a card
import('node:fs').then(fs => {
  const src = fs.readFileSync(new URL('../party/sol.js', import.meta.url), 'utf8'), R = src.slice(src.indexOf('/*R*/'), src.indexOf('/*ER*/')), P = new Function(R + 'return { onF: onF, onT: onT };')();
  for (let n = 0; n < 20000; n++) { const x = Math.random() * 208 | 0, y = Math.random() * 208 | 0, F = Math.random() < .2 ? [] : [y], T = { c: Math.random() < .15 ? [] : [y], u: 0 }; A.equal(P.onF(F, x), onF(F, x)); A.equal(P.onT(T, x), onT(T, x)); }
  ok('the phones have the same rules'); Date.now = real; console.log('ALL OK');
});
