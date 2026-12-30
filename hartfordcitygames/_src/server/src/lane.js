// Lemonade Lane, a short game of buying little shops and trading them. 16 spaces in a loop around the park, 12 shops in 4 colors, one die.
// A fixed number of rounds, so it never drags on: then whoever is worth the most wins. The table rolls, moves, charges and checks every buy and trade.
// The board and the prices are also in party/lane.js (LN): a test compares the two
const DAY = 864e5, rnd = n => Math.random() * n | 0, mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// spaces: 0 Sunrise (pass it for 3 coins), 4 Lucky Lemon (a card), 8 Picnic (a rest), 12 Block Party (everyone gives you a coin); the rest are shops, 3 of each color in a row
export const LN = { SPACES: 16, START: 15, PAY: 3, PRICE: [3, 4, 5, 6], RENT: [[1, 2, 5], [1, 3, 6], [2, 4, 8], [2, 5, 10]], ROUNDS: { short: 8, mid: 12, long: 16 }, WAIT: 9e4, CARDS: 10 };
export const color = i => i % 4 ? (i / 4 | 0) : -1, street = c => [c * 4 + 1, c * 4 + 2, c * 4 + 3], price = i => LN.PRICE[color(i)];
const who = (S, k) => S.P.find(p => p.k === k), inn = S => S.P.filter(p => p.in), human = p => p && !p.bot;
export const mine = (D, k) => Object.keys(D.own).filter(i => D.own[i] === k).map(Number), whole = (D, k, c) => street(c).every(i => D.own[i] === k);
export function rent(D, i) { const c = color(i), k = D.own[i], R = LN.RENT[c]; return !whole(D, k, c) ? R[0] : D.up[i] ? R[2] : R[1]; }
export const worth = (D, k) => D.coin[k] + mine(D, k).reduce((a, i) => a + price(i) * (D.up[i] ? 2 : 1), 0);
const note = (D, e) => { D.ev = { ...e, a: D.a, id: (D.ev ? D.ev.id : 0) + 1 }; D.log.push(D.ev); if (D.log.length > 12) D.log.shift(); };
function pending(S) { // a computer is about to do something
  if (S.phase !== 'play') return false; const o = S.D.offer; if (o) return !!(who(S, o.to) || {}).bot || !!(who(S, o.k) || {}).bot; return !!(who(S, S.D.turn) || {}).bot;
}
const touch = (S, ms) => { S.due = Date.now() + (pending(S) ? ms || 1100 : 3 * DAY); };

// ---- money. Short of coins: the bank buys back upgrades, then shops, for half. Still short: out of the game, and the shops go back on sale
function sell(S, k, need) {
  const D = S.D;
  while (D.coin[k] < need) {
    const M = mine(D, k).sort((a, b) => price(a) - price(b)), u = M.find(i => D.up[i]), i = u !== undefined ? u : M.filter(j => !whole(D, k, color(j))).concat(M)[0]; if (i === undefined) return;
    const c = Math.ceil(price(i) / 2); if (u !== undefined) delete D.up[i]; else delete D.own[i]; D.coin[k] += c; note(D, { t: 'sell', k, i, c, up: u !== undefined ? 1 : 0 });
  }
}
function charge(S, k, n, to) { // k pays n coins, to the bank or to player 'to'
  const D = S.D; if (n <= 0) return 0; sell(S, k, n); const paid = Math.min(n, D.coin[k]); D.coin[k] -= paid; if (to) D.coin[to] += paid;
  if (paid < n) { const p = who(S, k); p.in = false; for (const i of mine(D, k)) { delete D.own[i]; delete D.up[i]; } note(D, { t: 'out', k }); }
  return paid;
}
const others = (S, k) => inn(S).filter(p => p.k !== k).map(p => p.k);
function everyone(S, k) { let n = 0; for (const q of others(S, k)) n += charge(S, q, 1, k); return n; } // everyone gives k a coin
function move(S, k, n) { const D = S.D, from = D.pos[k], to = (from + n) % LN.SPACES; D.pos[k] = to; if (from + n >= LN.SPACES) { D.coin[k] += LN.PAY; return LN.PAY; } return 0; }
function land(S, k) {
  const D = S.D, i = D.pos[k], c = color(i);
  if (c >= 0) { const o = D.own[i]; if (o === undefined) D.buy = i; else if (o !== k) { const r = rent(D, i), paid = charge(S, k, r, o); note(D, { t: 'rent', k, to: o, i, c: paid }); } return; }
  if (i === 4) return card(S, k); if (i === 8) return note(D, { t: 'picnic', k }); if (i === 12) { const n = everyone(S, k); return note(D, { t: 'party', k, c: n }); }
}
// the Lucky Lemon cards; their words are in party/lane.js
function card(S, k) {
  const D = S.D, c = rnd(LN.CARDS); note(D, { t: 'card', k, c });
  if (c === 0) D.coin[k] += 3; else if (c === 1) charge(S, k, 2); else if (c === 2) D.coin[k] += 2; else if (c === 3) charge(S, k, 1); else if (c === 7) D.coin[k] += 1;
  else if (c === 6) everyone(S, k); else if (c === 8) charge(S, k, mine(D, k).length);
  else { const pay = c === 4 ? move(S, k, 3) : move(S, k, ((c === 5 ? 0 : 8) - D.pos[k] + LN.SPACES) % LN.SPACES || LN.SPACES); note(D, { t: 'hop', k, i: D.pos[k], pay }); land(S, k); }
}
function roll(S) {
  const D = S.D, k = D.turn, d = rnd(6) + 1; D.a++; D.n++; D.tried = false; const pay = move(S, k, d); note(D, { t: 'roll', k, d, i: D.pos[k], pay }); D.stage = 'act'; land(S, k);
  if (!over(S) && !who(S, k).in) return end(S); touch(S, 1900);
}
function over(S) { // one player left, or only computers: the end
  const A = inn(S); if (A.length > 1 && (A.some(human) || !S.P.some(human))) return false; finish(S); return true;
}
function finish(S) {
  const D = S.D, c = p => p.in ? D.coin[p.k] : -1; D.offer = null; for (const p of S.P) p.w = p.in ? worth(D, p.k) : 0; const P = S.P.slice().sort((a, b) => b.w - a.w || c(b) - c(a)); // the same worth: more coins wins
  S.win = P[0] && (!P[1] || P[0].w > P[1].w || c(P[0]) > c(P[1])) ? P[0].k : ''; S.phase = 'done'; S.due = Date.now() + 6e5;
}
function end(S) {
  const D = S.D, L = D.order, i = L.indexOf(D.turn); D.offer = null; D.buy = -1; D.a++; D.n++; D.stage = 'roll';
  for (let j = 1; j <= L.length; j++) { if (i + j === L.length) D.round++; const p = who(S, L[(i + j) % L.length]); if (p && p.in) { D.turn = p.k; break; } } // back at the first player: a new round
  if (D.round > D.rounds) return finish(S); touch(S);
}
function buy(S, k) { const D = S.D, i = D.buy; if (i < 0 || D.own[i] !== undefined || D.coin[k] < price(i)) return false; D.coin[k] -= price(i); D.own[i] = k; D.buy = -1; D.a++; note(D, { t: 'buy', k, i }); touch(S, 1300); return true; }
function upgrade(S, k, i) { const D = S.D; if (color(i) < 0 || D.own[i] !== k || D.up[i] || !whole(D, k, color(i)) || D.coin[k] < price(i)) return false; D.coin[k] -= price(i); D.up[i] = 1; D.a++; note(D, { t: 'up', k, i }); touch(S, 1300); return true; }
// a trade between whose turn it is (k) and one other player (to): shops and coins both ways
function fair(S, o) {
  const D = S.D, a = o.k, b = o.to, ok = (L, k) => Array.isArray(L) && L.length <= 12 && new Set(L).size === L.length && L.every(i => Number.isInteger(i) && D.own[i] === k);
  return ok(o.gs, a) && ok(o.ws, b) && Number.isInteger(o.gc) && Number.isInteger(o.wc) && o.gc >= 0 && o.wc >= 0 && o.gc <= D.coin[a] && o.wc <= D.coin[b] && o.gs.length + o.ws.length > 0;
}
function swap(S) {
  const D = S.D, o = D.offer; if (!fair(S, o)) { D.offer = null; touch(S); return true; }
  for (const i of o.gs) D.own[i] = o.to; for (const i of o.ws) D.own[i] = o.k; D.coin[o.k] += o.wc - o.gc; D.coin[o.to] += o.gc - o.wc; D.offer = null; D.a++; note(D, { t: 'swap', k: o.k, to: o.to, gs: o.gs, ws: o.ws, gc: o.gc, wc: o.wc }); touch(S); return true;
}
function refuse(S, back) { const D = S.D, o = D.offer; D.offer = null; D.a++; note(D, { t: back ? 'back' : 'no', k: o.k, to: o.to }); touch(S); return true; }

// ---- computer players: level 0 to 2
const KEEP = [0, 2, 1], owns = (D, k, c) => street(c).filter(i => D.own[i] === k).length;
function wants(D, k, lv, i) { // does computer k buy the shop at i?
  const c = color(i), left = D.coin[k] - price(i); if (left < 0) return false; if (!lv) return Math.random() < .7;
  return left >= KEEP[lv] || owns(D, k, c) === 2 || lv === 2 && street(c).some(j => D.own[j] !== undefined && D.own[j] !== k && owns(D, D.own[j], c) === 2) && left >= 0;
}
const toGrow = (D, k, lv) => { if (!lv && Math.random() < .5) return -1; const L = mine(D, k).filter(i => !D.up[i] && whole(D, k, color(i)) && D.coin[k] - price(i) >= KEEP[lv]).sort((a, b) => price(b) - price(a)); return L.length ? L[0] : -1; };
function shopValue(D, k, i, gain) { // what shop i is worth to k, getting it (gain) or giving it away
  const c = color(i), n = owns(D, k, c), base = price(i) * (D.up[i] ? 2 : 1); return gain ? base + (n === 2 ? 5 : n === 1 ? 1 : 0) : base + (n === 3 ? 6 : n === 2 ? 1 : 0);
}
export function answer(D, k, lv, o) { // does computer k (o.to) take the offer?
  if (o.wc > D.coin[k]) return false; const get = o.gc + o.gs.reduce((a, i) => a + (lv ? shopValue(D, k, i, true) : price(i)), 0), give = o.wc + o.ws.reduce((a, i) => a + (lv ? shopValue(D, k, i, false) : price(i)), 0);
  const helps = lv ? o.ws.reduce((a, i) => a + (owns(D, o.k, color(i)) === 2 ? lv + 1 : 0), 0) : 0; // careful about handing someone their whole color
  return get - give - helps >= [0, 0, 1][lv];
}
function propose(S, k, lv) { // a computer with 2 of a color offers coins for the third
  const D = S.D;
  for (let c = 3; c >= 0; c--) {
    if (owns(D, k, c) !== 2) continue; const i = street(c).find(j => D.own[j] !== k && D.own[j] !== undefined); if (i === undefined) continue; const q = who(S, D.own[i]); if (!q || !q.in || (human(q) && !q.on)) continue;
    const gc = price(i) + lv + 2; if (D.coin[k] - gc < 1) continue; D.offer = { k, to: q.k, gs: [], ws: [i], gc, wc: 0, id: Date.now() }; D.a++; touch(S, human(q) ? LN.WAIT : 1500); return true;
  }
  return false;
}
function botAct(S) {
  const D = S.D, o = D.offer;
  if (o) { const q = who(S, o.to); if (q && q.bot) return answer(D, q.k, q.bot - 1, o) ? swap(S) : refuse(S); if (Date.now() >= o.id + LN.WAIT - 50) return refuse(S, true); S.due = o.id + LN.WAIT; return; }
  const p = who(S, D.turn); if (!p || !p.bot) return touch(S); const k = p.k, lv = p.bot - 1;
  if (D.stage === 'roll') { const g = lv ? toGrow(D, k, lv) : -1; if (g >= 0) return void upgrade(S, k, g); return roll(S); }
  if (D.buy >= 0 && wants(D, k, lv, D.buy)) return void buy(S, k); D.buy = -1;
  if (lv && !D.tried) { D.tried = true; if (propose(S, k, lv)) return; } const g = toGrow(D, k, lv); if (g >= 0) return void upgrade(S, k, g); end(S);
}

export const lane = {
  stay: true, bots: true, max: 4, pending,
  start(S, o) {
    const P = S.P; if (P.length < 2 || P.length > 4) return false; const order = mix(P.map(p => p.k)); for (const p of P) { p.in = true; p.w = 0; }
    S.D = { order, turn: order[0], pos: Object.fromEntries(order.map(k => [k, 0])), coin: Object.fromEntries(order.map(k => [k, LN.START])), own: {}, up: {}, stage: 'roll', buy: -1, round: 1, rounds: LN.ROUNDS[o] || LN.ROUNDS.mid, n: 1, a: 1, offer: null, ev: null, log: [], tried: false };
    S.phase = 'play'; touch(S, 1800);
  },
  up: S => S.phase !== 'play' ? [] : S.D.offer ? [S.D.offer.to] : [S.D.turn],
  due(S) { if (pending(S)) botAct(S); else touch(S); },
  msg(S, p, m) {
    const D = S.D, k = p.k, my = D.turn === k, num = (x, a, b) => Number.isInteger(x) && x >= a && x <= b; if (S.phase !== 'play') return;
    if (m.op === 'pass') { const q = who(S, D.turn); if (!p.in || m.n !== D.n || q.on || q.bot) return; end(S); return true; } // whose turn it is isn't here
    if (!p.in) return;
    if (m.op === 'yes' || m.op === 'no') { if (!D.offer || D.offer.to !== k || m.id !== D.offer.id) return; return m.op === 'no' ? refuse(S) : swap(S); }
    if (!my) return;
    if (m.op === 'cancel') { if (!D.offer) return; return refuse(S, true); }
    if (D.offer || m.n !== D.n) return;
    if (m.op === 'roll') { if (D.stage !== 'roll') return; roll(S); return true; }
    if (m.op === 'up') return num(m.i, 0, 15) && upgrade(S, k, m.i);
    if (m.op === 'offer') { const q = who(S, m.to), o = { k, to: m.to, gs: m.gs, ws: m.ws, gc: m.gc, wc: m.wc, id: Date.now() }; if (!q || !q.in || q.k === k || !fair(S, o)) return; D.offer = o; D.a++; touch(S, 1500); return true; }
    if (D.stage !== 'act') return;
    if (m.op === 'buy') return buy(S, k);
    if (m.op === 'end') { end(S); return true; }
  }
};
