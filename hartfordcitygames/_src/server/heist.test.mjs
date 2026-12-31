// Picnic Heist: whole games between computers, straight on the rules (no server needed): node heist.test.mjs
import A from 'node:assert'; import fs from 'node:fs'; import { heist as G, HS, ants, dishes, need } from './src/heist.js'; const ok = s => console.log('ok  ', s);
const phone = fs.readFileSync(new URL('../party/heist.js', import.meta.url), 'utf8'), PH = JSON.parse(phone.match(/var HS = (\{.*?\});/)[1].replace(/(\w+):/g, '"$1":')); A.deepEqual(PH, HS); for (const n of [2, 3, 5]) A(phone.includes(dishes(n) + ': [[')); ok('the phones have the same numbers');
const table = L => ({ phase: 'lobby', D: {}, P: L.map((b, i) => ({ k: 'p' + i, bot: b, on: true, in: false, w: 0 })) });
for (const L of [[1, 1], [3, 3], [1, 2, 3], [2, 2, 2, 2], [1, 1, 2, 2, 3, 3]]) {
  const len = [], wins = {}; let woke = 0;
  for (let g = 0; g < 400; g++) {
    const S = table(L); G.start(S, ['short', 'mid', 'long'][g % 3]); let n = 0;
    while (S.phase === 'play') { A(++n < 300, 'never ends'); A(need(S).length); G.due(S); const D = S.D; if (D.ev.t === 'go' && D.ev.woke) woke++; for (const k of D.order) { A(D.home[k] >= 0 && D.carry[k] >= 0); A(new Set(D.rooms[k]).size === D.rooms[k].length); if (D.safe[k]) A.equal(D.carry[k], 0); } A(D.day <= D.days); for (const v of D.dish) A(v >= 2 && v <= 8); }
    len.push(n); if (S.win) { const w = S.P.find(p => p.k === S.win); A(S.P.every(p => p === w || p.w < w.w)); wins[w.bot] = (wins[w.bot] || 0) + 1; } else wins.tie = (wins.tie || 0) + 1;
  }
  len.sort((a, b) => a - b); ok(`levels ${L}: steps in a game, middle ${len[200]}, most ${len[399]}; the bear woke up ${woke} times; wins ${JSON.stringify(wins)}`); if (L.length === 3) A(wins[3] > wins[1], 'hard computers win more');
}
// people at the table
const S = table([0, 0, 0]), P = k => S.P.find(p => p.k === k), say = (k, m) => G.msg(S, P(k), { n: S.D.n, ...m }), real = Math.random; A.equal(G.start(table([0]), 'mid'), false); G.start(S, 'short'); const D = () => S.D, a = 'p0', b = 'p1', c = 'p2';
A.equal(D().dish.length, 4); D().dish = [5, 4, 3, 2]; A(!say(a, { op: 'home' })); for (const x of [[3, 0, 0], [4, 0, 0, 0], [1, 1, 0, 0], [-1, 4, 0, 0], [1.5, 1.5, 0, 0], 'x', null]) A(!say(a, { op: 'send', a: x })); A(!say(a, { op: 'buy', i: 'nest' })); ok('only whole crews, and nobody runs home with nothing');
A(say(a, { op: 'send', a: [2, 1, 0, 0] })); A(!say(a, { op: 'send', a: [3, 0, 0, 0] })); A.deepEqual(G.view(S, b).D.pick, { p0: 1 }); A.deepEqual(G.view(S, a).D.pick, { p0: [2, 1, 0, 0] }); A.deepEqual(G.up(S), [b, c]); ok('nobody sees what the others chose');
A(say(a, { op: 'undo' })); A.equal(D().pick[a], undefined); A(!say(a, { op: 'undo' })); say(a, { op: 'send', a: [2, 1, 0, 0] }); say(b, { op: 'send', a: [1, 1, 1, 0] }); A(!G.msg(S, P(c), { op: 'send', a: [0, 0, 0, 3], n: 99 })); say(c, { op: 'send', a: [0, 0, 0, 3] });
A.deepEqual(D().carry, { p0: 6, p1: 4, p2: 2 }); A.deepEqual(D().ev.won, [a, '=', b, c]); A.equal(D().dish[1], 4); A.equal(D().r, 1); ok('most ants take the treat, a tie gets 1 each and the treat stays');
D().r = 5; Math.random = () => 0; say(a, { op: 'home' }); D().rooms[c] = ['decoy']; D().carry[c] = 7; D().dish = [4, 4, 4, 4]; say(b, { op: 'send', a: [3, 0, 0, 0] }); say(c, { op: 'send', a: [0, 3, 0, 0] }); Math.random = real;
A(D().ev.woke); A.deepEqual(D().home, { p0: 6, p1: 0, p2: 6 }); A.deepEqual(D().ev.drop, { p1: 8, p2: 5 }); A.equal(D().stage, 'hill'); ok('running home is safe, even when the bear wakes up. The others drop it all, or half with a decoy');
A(!say(b, { op: 'buy', i: 'nest' })); A(!say(c, { op: 'buy', i: 'decoy' })); A(!say(a, { op: 'buy', i: 'toString' })); A(say(a, { op: 'buy', i: 'nest' })); A(say(b, { op: 'buy', i: 'save' })); A(say(c, { op: 'buy', i: 'ladder' })); A.equal(D().day, 2); A.deepEqual(D().home, { p0: 2, p1: 0, p2: 3 }); A.equal(ants(D(), a), 4); ok('rooms cost sugar, once each');
D().dish = [5, 5, 5, 5]; D().rooms[b] = ['pantry']; A(!say(a, { op: 'send', a: [3, 0, 0, 0] })); say(a, { op: 'send', a: [2, 0, 0, 2] }); say(b, { op: 'send', a: [0, 3, 0, 0] }); say(c, { op: 'send', a: [2, 0, 1, 0] }); A.deepEqual(D().carry, { p0: 5, p1: 6, p2: 10 }); ok('one more ant, one more sugar, and the ladder wins ties');
A(!say(a, { op: 'pass' })); say(a, { op: 'home' }); A(!say(a, { op: 'pass' })); P(b).on = false; A(!say(a, { op: 'pass' })); P(c).on = false; A(say(a, { op: 'pass' })); A.equal(S.phase, 'done'); A.equal(S.win, c); A.deepEqual(S.P.map(p => p.w), [7, 6, 13]); ok('whoever is away can be sent home, and the most sugar wins');
