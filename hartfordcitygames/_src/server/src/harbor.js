// Harbor & Hearth, Anthony's own game (the original is at 001441.xyz/harbor, with its own code). 19 regions, one die, first to 8 prosperity.
// The table rolls, pays out and checks every build and trade. A phone only sees its own cargo; for the others it gets the number of cards.
const DAY = 864e5, rnd = n => Math.random() * n | 0, mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const RES = ['wood', 'stone', 'grain', 'wool', 'ore'], GOAL = 8, COST = { near: [1, 1, 1, 1, 0], far: [2, 1, 1, 2, 0], town: [0, 2, 2, 0, 1] };
// the map: an archipelago around a lagoon, row by row. Games from before it was drawn (without D.map), and those with somebody whose page is older than that (no p.v), have the old one, rows of 3, 4, 5, 4, 3. Both are also in party/harbor.js
export const ISLES = [[-2, 0, 4], [-3, -1, 3], [-4, -2, 2, 4], [-3, 1, 3], [-4, -2, 0, 2], [-1, 1]].flatMap((r, y) => r.map(x => [x, y]));
const OLD = [3, 4, 5, 4, 3].flatMap((n, y) => Array.from({ length: n }, (_, x) => [x * 2 - n + 1, y])), beside = XY => XY.map(([x, y]) => XY.flatMap(([a, b], j) => b === y && Math.abs(a - x) === 2 || Math.abs(b - y) === 1 && Math.abs(a - x) === 1 ? [j] : []));
export const NEXT = beside(ISLES), BEFORE = beside(OLD), next = D => D.map ? NEXT : BEFORE;
export const has = (R, C) => C.every((c, i) => R[i] >= c), pay = (R, C) => C.forEach((c, i) => R[i] -= c), sum = R => R.reduce((a, b) => a + b, 0);
const who = (S, k) => S.P.find(p => p.k === k), inn = S => S.P.filter(p => p.in);
export const own = (D, k) => Object.keys(D.O).filter(i => D.O[i].k === k).map(Number), pts = (D, k) => own(D, k).reduce((a, i) => a + D.O[i].t, 0);
// what player k would pay on region i: 'near', 'far' or 'town'. '' if nothing can be built there
export const kind = (D, k, i) => { const o = D.O[i]; return o ? o.k === k && o.t === 1 ? 'town' : '' : next(D)[i].some(j => D.O[j] && D.O[j].k === k) ? 'near' : 'far'; };
const note = (D, e) => { D.ev = { ...e, id: (D.ev ? D.ev.id : 0) + 1 }; };
const pending = S => S.phase === 'play' && (who(S, S.D.turn) || {}).bot || S.phase === 'play' && !!S.D.offer && inn(S).some(p => p.bot && p.k !== S.D.turn && !S.D.offer.no.includes(p.k)); // a computer is about to do something
const touch = (S, ms) => { S.due = Date.now() + (pending(S) ? ms || 1100 : 3 * DAY); };
function found(S, k, i) { const D = S.D; D.O[i] = { k, t: 1 }; who(S, k).w = pts(D, k); D.R[k][D.H[i].r]++; note(D, { t: 'found', k, i }); D.line.shift(); if (D.line.length) D.turn = D.line[0]; else { D.stage = 'roll'; D.turn = D.order[0]; } D.n++; touch(S); }
function roll(S) {
  const D = S.D, d = rnd(6) + 1, gain = {}; D.order.forEach(k => gain[k] = [0, 0, 0, 0, 0]); for (const i in D.O) if (D.H[i].n === d) gain[D.O[i].k][D.H[i].r] += D.O[i].t;
  const g = rnd(5); gain[D.turn][g]++; for (const k in gain) gain[k].forEach((x, r) => D.R[k][r] += x); D.stage = 'act'; D.n++; note(D, { t: 'roll', k: D.turn, d, gain, g }); touch(S, 1900);
}
function build(S, k, i) {
  const D = S.D, w = kind(D, k, i); if (!w || !has(D.R[k], COST[w])) return false; pay(D.R[k], COST[w]); if (w === 'town') D.O[i].t = 2; else D.O[i] = { k, t: 1 }; D.offer = null; note(D, { t: w, k, i }); who(S, k).w = pts(D, k);
  if (pts(D, k) >= GOAL) { S.phase = 'done'; S.win = k; S.due = Date.now() + 6e5; } else touch(S, 1300); return true;
}
function market(S, k, g, w) { const D = S.D; if (g === w || D.R[k][g] < 3) return false; D.R[k][g] -= 3; D.R[k][w]++; note(D, { t: 'market', k, g, w }); touch(S); return true; }
function end(S) { const D = S.D; D.offer = null; D.turn = D.order[(D.order.indexOf(D.turn) + 1) % D.order.length]; D.stage = 'roll'; D.n++; touch(S); }
function swap(S, k) { // player k takes the offer
  const D = S.D, o = D.offer, a = D.R[D.turn], b = D.R[k]; if (a[o.g] < o.gn) { D.offer = null; return true; } if (b[o.w] < o.wn) return false; a[o.g] -= o.gn; b[o.g] += o.gn; b[o.w] -= o.wn; a[o.w] += o.wn; D.offer = null; note(D, { t: 'swap', k: D.turn, to: k, g: o.g, gn: o.gn, w: o.w, wn: o.wn }); touch(S); return true;
}
function refuse(S, k) { const D = S.D; D.offer.no.push(k); if (inn(S).every(p => p.k === D.turn || D.offer.no.includes(p.k))) { D.offer = null; note(D, { t: 'none', k: D.turn }); } touch(S); }

// ---- computer players: level 0 to 2
const lack = (R, C) => { let m = 0, x = 0; C.forEach((c, i) => { m += Math.max(0, c - R[i]); x += Math.floor(Math.max(0, R[i] - c) / 3); }); return Math.max(0, m - x); }; // cards still missing, after going to the market
const worth = (D, k, i) => { const mine = own(D, k), n = new Set(mine.map(j => D.H[j].n)), r = new Set(mine.map(j => D.H[j].r)); return (n.has(D.H[i].n) ? 0 : 2) + (r.has(D.H[i].r) ? 0 : 1.5) + next(D)[i].filter(j => !D.O[j]).length * .25 + Math.random() * .4; };
export function goal(D, k, lv) { // the best thing to save up for: [region, kind]
  let b = null; for (let i = 0; i < 19; i++) { const w = kind(D, k, i); if (!w) continue; const v = -lack(D.R[k], COST[w]) * 1.6 + worth(D, k, i) * (lv ? .5 : 0) + (w === 'town' ? .8 : 0) + (lv ? 0 : Math.random() * 3); if (!b || v > b[2]) b = [i, w, v]; } return b;
}
function answer(D, k, lv) { // does computer k take the offer?
  const o = D.offer, R = D.R[k]; if (R[o.w] < o.wn) return false; const after = R.slice(); after[o.w] -= o.wn; after[o.g] += o.gn; const g = goal(D, k, lv); if (!g) return false;
  const was = lack(R, COST[g[1]]), now = lack(after, COST[g[1]]); if (!lv) return o.gn >= o.wn && now <= was; if (pts(D, D.turn) >= GOAL - (lv === 2 ? 2 : 1)) return false; return now < was || now === was && o.gn > o.wn;
}
function botAct(S) {
  const D = S.D; if (D.offer) { const p = inn(S).find(q => q.bot && q.k !== D.turn && !D.offer.no.includes(q.k)); if (p) { if (!answer(D, p.k, p.bot - 1) || !swap(S, p.k)) refuse(S, p.k); return; } }
  const p = who(S, D.turn); if (!p || !p.bot) return touch(S); const k = p.k, lv = p.bot - 1, R = D.R[k];
  if (D.stage === 'found') { const F = D.H.map((_, i) => i).filter(i => !D.O[i]); return found(S, k, lv ? F.map(i => [i, worth(D, k, i)]).sort((a, b) => b[1] - a[1])[0][0] : F[rnd(F.length)]); }
  if (D.stage === 'roll') return roll(S); const g = goal(D, k, lv); if (!g || !lv && Math.random() < .25) return end(S); const C = COST[g[1]]; if (has(R, C)) { build(S, k, g[0]); return; }
  if (lack(R, C) === 0) { const w = C.findIndex((c, i) => R[i] < c), s = R.findIndex((x, i) => x - C[i] >= 3); if (market(S, k, s, w)) return; } end(S);
}

export const harbor = {
  stay: true, bots: true, max: 4, pending,
  start(S) {
    const P = S.P; if (P.length < 2 || P.length > 4) return false; const r = mix([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4]), order = mix(P.map(p => p.k)), map = P.every(p => p.bot || p.v) ? { map: 1 } : {}; let N, t = 0;
    do N = mix([1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, rnd(6) + 1]); while (++t < 200 && N.some((n, i) => next(map)[i].some(j => N[j] === n))); // the same number never twice side by side, if it works out
    for (const p of P) { p.in = true; p.w = 0; } S.D = { ...map, H: r.map((x, i) => ({ r: x, n: N[i] })), O: {}, R: Object.fromEntries(order.map(k => [k, [0, 0, 0, 0, 0]])), order, line: [...order, ...order.slice().reverse()], stage: 'found', turn: order[0], n: 1, offer: null, ev: null }; S.phase = 'play'; touch(S, 1800);
  },
  view(S, k) { if (S.phase !== 'play') return S; const D = S.D, e = D.ev; return { ...S, D: { ...D, R: Object.fromEntries(D.order.map(q => [q, q === k ? D.R[q] : sum(D.R[q])])) } }; },
  up: S => S.phase !== 'play' ? [] : S.D.offer ? inn(S).filter(p => p.k !== S.D.turn && !S.D.offer.no.includes(p.k)).map(p => p.k) : [S.D.turn],
  due(S) { if (pending(S)) botAct(S); else touch(S); },
  msg(S, p, m) {
    const D = S.D, k = p.k, my = D.turn === k, num = (x, a, b) => Number.isInteger(x) && x >= a && x <= b; if (S.phase !== 'play') return;
    if (m.op === 'pass') { const q = who(S, D.turn); if (!p.in || m.n !== D.n || q.on || q.bot) return; if (D.stage === 'found') { const F = D.H.map((_, i) => i).filter(i => !D.O[i]); found(S, q.k, F[rnd(F.length)]); } else end(S); return true; } // whose turn it is isn't here
    if (!p.in) return;
    if (m.op === 'yes' || m.op === 'no') { if (!D.offer || my || m.id !== D.offer.id || D.offer.no.includes(k)) return; if (m.op === 'no') { refuse(S, k); return true; } return swap(S, k); }
    if (!my || m.n !== D.n) return;
    if (m.op === 'found') { if (D.stage !== 'found' || !num(m.i, 0, 18) || D.O[m.i]) return; found(S, k, m.i); return true; }
    if (m.op === 'roll') { if (D.stage !== 'roll') return; roll(S); return true; }
    if (D.stage !== 'act') return;
    if (m.op === 'build') return num(m.i, 0, 18) && build(S, k, m.i);
    if (m.op === 'market') return num(m.g, 0, 4) && num(m.w, 0, 4) && !D.offer && market(S, k, m.g, m.w);
    if (m.op === 'offer') { if (D.offer || !num(m.g, 0, 4) || !num(m.w, 0, 4) || m.g === m.w || !num(m.gn, 1, 9) || !num(m.wn, 1, 9) || D.R[k][m.g] < m.gn) return; D.offer = { g: m.g, gn: m.gn, w: m.w, wn: m.wn, no: [], id: Date.now() }; touch(S, 1500); return true; }
    if (m.op === 'cancel') { if (!D.offer) return; D.offer = null; touch(S); return true; }
    if (m.op === 'end') { end(S); return true; }
  }
};
