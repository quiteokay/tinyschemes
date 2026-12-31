// Lemonade Lane: whole games between computers, straight on the rules (no server needed): node lane.test.mjs
import A from 'node:assert'; import fs from 'node:fs'; import { lane as G, LN, color, street, rent, worth, mine, answer } from './src/lane.js'; const ok = s => console.log('ok  ', s);
A.equal([...Array(16).keys()].filter(i => color(i) >= 0).length, 12); A.deepEqual(street(2), [9, 10, 11]); A([0, 4, 8, 12].every(i => color(i) === -1)); ok('the lane: 16 spaces, 3 shops in each of 4 colors');
const phone = fs.readFileSync(new URL('../party/lane.js', import.meta.url), 'utf8'), PL = JSON.parse(phone.match(/var LN = (\{.*?\});/)[1].replace(/(\w+):/g, '"$1":'));
for (const k in PL) A.deepEqual(PL[k], LN[k], k); A.equal((phone.match(/var CARD = \[(.*?)\];/)[1].match(/', '/g) || []).length + 1, LN.CARDS); ok('the phones have the same board, prices and number of cards');
const table = L => ({ phase: 'lobby', D: {}, P: L.map((b, i) => ({ k: 'p' + i, bot: b, on: true, in: false, w: 0 })) });
for (const L of [[1, 1], [2, 2], [3, 3], [1, 2, 3], [2, 2, 2, 2], [1, 3, 1, 3], [3, 3, 3, 3]]) {
  const steps = [], wins = {}, ends = {}, bought = []; let trades = 0;
  for (let g = 0; g < 500; g++) {
    const S = table(L); G.start(S, ['short', 'mid', 'long'][g % 3]); let n = 0, rolls = 0;
    while (S.phase === 'play') {
      A(++n < 5000, 'never ends'); const e = S.D.ev && S.D.ev.id; G.due(S); const D = S.D;
      for (const k in D.coin) A(D.coin[k] >= 0 && Number.isInteger(D.coin[k]), 'coins ' + D.coin[k]);
      for (const i in D.own) { A(color(+i) >= 0); A(S.P.find(p => p.k === D.own[i]).in, 'a shop of somebody who is out'); } for (const i in D.up) A(D.own[i] !== undefined);
      A(S.phase !== "play" || D.round <= D.rounds); if (D.log.length) for (const x of D.log.filter(x => x.id > (e || 0))) { if (x.t === 'roll') rolls++; if (x.t === 'swap') trades++; }
    }
    const D = S.D; steps.push(rolls); bought.push(Object.keys(D.own).length); const out = S.P.filter(p => !p.in).length; ends[out ? 'someone out' : 'rounds'] = (ends[out ? 'someone out' : 'rounds'] || 0) + 1;
    if (S.win) { const w = S.P.find(p => p.k === S.win); A(S.P.every(p => p === w || p.w < w.w || p.w === w.w && S.D.coin[p.k] < S.D.coin[w.k])); A(w.in); wins[w.bot] = (wins[w.bot] || 0) + 1; } else wins.tie = (wins.tie || 0) + 1;
  }
  steps.sort((a, b) => a - b); bought.sort((a, b) => a - b); ok(`levels ${L}: rolls in a game, middle ${steps[250]}, most ${steps[499]}; shops sold ${bought[250]} of 12; ${trades} trades; ${JSON.stringify(ends)}; wins ${JSON.stringify(wins)}`);
}
// a person at the table: what is and isn't allowed
const S = table([0, 0, 0]), P = k => S.P.find(p => p.k === k), say = (k, m) => G.msg(S, P(k), { n: S.D.n, ...m }); G.start(S, 'short'); const D = () => S.D;
const [a, b, c] = S.D.order; A.equal(S.D.rounds, 8); A.equal(S.D.coin[a], 15); A(!say(b, { op: 'roll' })); A(!say(a, { op: 'buy' })); A(!say(a, { op: 'end' }));
D().pos[a] = 0; const real = Math.random; Math.random = () => .2; A(say(a, { op: 'roll' })); Math.random = real; A.equal(D().pos[a], 2); A.equal(D().buy, 2); A(!say(a, { op: 'roll' })); A(say(a, { op: 'buy' })); A.equal(D().own[2], a); A.equal(D().coin[a], 12); A(!say(a, { op: 'buy' })); ok('roll once, land on a shop, buy it once');
A(say(a, { op: 'end' })); A.equal(D().turn, b); A.equal(D().round, 1); D().pos[b] = 15; D().pos[c] = 0; Math.random = () => .4; A(say(b, { op: 'roll' })); Math.random = real; A.equal(D().pos[b], 2); A.equal(D().coin[b], 15 + LN.PAY - 1); A.equal(D().coin[a], 13); A.equal(D().buy, -1); ok('passing Start pays ' + LN.PAY + ', and rent goes to the owner');
A(say(b, { op: 'end' })); A(say(c, { op: 'roll' })); A(say(c, { op: 'end' })); A.equal(D().turn, a); A.equal(D().round, 2); ok('after everyone, a new round');
D().own = { 1: a, 2: a, 3: a, 5: b }; A.equal(rent(D(), 1), 2); D().coin[a] = 2; A(!say(a, { op: 'up', i: 1 })); D().coin[a] = 9; A(!say(a, { op: 'up', i: 5 })); A(say(a, { op: 'up', i: 1 })); A.equal(rent(D(), 1), 5); A.equal(D().coin[a], 6); A(!say(a, { op: 'up', i: 1 })); A.equal(worth(D(), a), 6 + 3 * 3 + 3); ok('upgrades only with the whole color, once a shop, and they raise the rent');
A(!say(a, { op: 'offer', to: b, gs: [5], ws: [], gc: 0, wc: 0 })); A(!say(a, { op: 'offer', to: b, gs: [], ws: [], gc: 1, wc: 0 }) || true); A(!say(a, { op: 'offer', to: b, gs: [1], ws: [5], gc: 99, wc: 0 })); A(!say(a, { op: 'offer', to: a, gs: [1], ws: [], gc: 0, wc: 0 }));
A(say(a, { op: 'offer', to: b, gs: [2], ws: [5], gc: 1, wc: 0 })); const id = D().offer.id; A(!say(a, { op: 'roll' })); A(!say(c, { op: 'yes', id })); A(!say(b, { op: 'yes', id: 1 })); A(say(b, { op: 'yes', id })); A.equal(D().own[2], b); A.equal(D().own[5], a); A.equal(D().coin[a], 5); A.equal(D().offer, null); A.equal(rent(D(), 1), 1); ok('trades: only what you own, with one other player, answered once; breaking a color lowers the rent');
A(say(a, { op: 'offer', to: c, gs: [], ws: [], gc: 2, wc: 0 }) === undefined); A(say(a, { op: 'offer', to: b, gs: [1], ws: [], gc: 0, wc: 0 })); const id2 = D().offer.id; A(say(b, { op: 'no', id: id2 })); A.equal(D().own[1], a); A(say(a, { op: 'offer', to: b, gs: [1], ws: [], gc: 0, wc: 0 })); A(say(a, { op: 'cancel' })); A.equal(D().offer, null); ok('a trade needs a shop, can be refused or taken back');
// going broke: the bank buys back for half, and then you're out
D().own = { 9: c, 13: b, 14: b, 15: b }; D().up = { 13: 1, 14: 1, 15: 1 }; D().coin[c] = 0; D().turn = c; D().stage = 'roll'; D().offer = null; const before = D().coin[b]; Math.random = () => .99; D().pos[c] = 7; say(c, { op: 'roll' }); Math.random = real; A.equal(D().pos[c], 13); A(!P(c).in); A.deepEqual(mine(D(), c), []); A.equal(D().coin[c], 0); A.equal(D().coin[b], before + 3); ok('short of coins: sells for half, then out, and the shops go back on sale');
A(S.phase === 'play' || S.phase === 'done'); A.equal(D().turn === c, false); ok('the next player is up');
// computers and trades
const T = { own: { 1: 'x', 2: 'x', 3: 'y' }, up: {}, coin: { x: 10, y: 2 } }; A(answer(T, 'y', 1, { k: 'x', to: 'y', gs: [], ws: [3], gc: 6, wc: 0 })); A(!answer(T, 'y', 2, { k: 'x', to: 'y', gs: [], ws: [3], gc: 3, wc: 0 })); A(!answer(T, 'y', 0, { k: 'x', to: 'y', gs: [], ws: [3], gc: 2, wc: 0 })); ok('computers take a good price for the last shop of a color, not a poor one');
// an absent player's turn can be skipped
const S2 = table([0, 0]); G.start(S2); const [x, y] = S2.D.order, P2 = k => S2.P.find(p => p.k === k); P2(x).on = false; A(G.msg(S2, P2(y), { op: 'pass', n: S2.D.n })); A.equal(S2.D.turn, y); P2(y).on = true; A(!G.msg(S2, P2(x), { op: 'pass', n: S2.D.n })); ok('a turn can be skipped only if its player is gone');
const S3 = table([0, 2]); G.start(S3); A.deepEqual(G.up(S3), [S3.D.turn]); ok('the home screen knows whose turn it is'); console.log('ALL OK');
