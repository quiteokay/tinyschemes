// Nertz (also Pounce or Racing Demon): 2 to 6 at once, everybody with a deck of their own. 13 cards to get rid of (N, the last one face up), four piles of
// your own (T, down in alternating colors, any card in an empty space), the rest as a stock that is turned over three at a time (K, W), and the piles in the
// middle that everybody builds on (F, up from the Ace in one suit). Nobody waits for a turn: the table takes each move in the order it comes.
// Whoever has got rid of their 13 may call Nertz, which ends the round, or play on for more points. One point for every card in the middle, two off for
// every one of the 13 that is left. Rounds go on until somebody has 100 (or 50, or only one round).
// If nobody can play, every stock is turned over and its first card goes to the bottom. If that can't help either, the round is over.
// Moves have a number (q), and a phone is told how far the table got with its own (ack), so it can show them at once and never jumps back.
// The rules are also in party/nertz.js (between R and ER): a test compares the two
import { human, rnd } from './bots.js';
import { rank, suit, owner, red } from './sol.js';

export const MAXT = 10 * 6e4, EMPTY = 6e5, START = 3500, NEXT = 15000, STUCK = 2600;
const top = a => a[a.length - 1];
export const onF = (t, c) => t < 0 ? rank(c) === 0 : suit(t) === suit(c) && rank(t) === rank(c) - 1; // onto a shared pile with t on top (-1: empty)
export const onT = (P, c) => !P.length || red(top(P)) !== red(c) && rank(top(P)) === rank(c) + 1; // onto one of your own piles
const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function deal(o) { const d = mix(Array.from({ length: 52 }, (_, i) => o * 52 + i)); return { N: d.splice(0, 13), T: d.splice(0, 4).map(c => [c]), K: d, W: [] }; } // seat o. The ends of N and K are their tops
const tip = F => F.length ? top(F) : -1, fslot = (D, c) => D.F.findIndex(F => onF(tip(F), c));

// ---- what player k can do that gets them anywhere
export function turn(K, W) { if (!K.length) { if (!W.length) return false; K.push(...W.reverse()); W.length = 0; } for (let n = Math.min(3, K.length); n > 0; n--) W.push(K.pop()); return true; }
export function reach(K, W) { // the cards that come up on top of the waste, going through the stock over and over
  const C = [], L = W.concat(K.slice().reverse()); for (let i = K.length; i > 0; i -= 3) C.push(K[Math.max(0, i - 3)]); for (let i = 2; i < L.length + 2; i += 3) C.push(L[Math.min(i, L.length - 1)]); return C;
}
const fits = (D, k, c) => fslot(D, c) >= 0 || D.T[k].some(P => (P.length || !D.N[k].length) && onT(P, c)); // a card from the stock: an empty space is for the 13 first
// [card, 'f' or 't', pile, what it's good for]
export function moves(D, k) {
  const M = [], T = D.T[k], N = D.N[k], n = top(N), w = top(D.W[k]), gap = T.findIndex(P => !P.length), all = (c, not) => T.findIndex((P, i) => i !== not && P.length && onT(P, c)); let t;
  if (n !== undefined) { if (fslot(D, n) >= 0) M.push([n, 'f', -1, 'n']); if ((t = all(n)) >= 0) M.push([n, 't', t, 'n']); else if (gap >= 0) M.push([n, 't', gap, 'n']); }
  T.forEach((P, i) => {
    if (!P.length) return; if (fslot(D, top(P)) >= 0) M.push([top(P), 'f', -1, 'up']);
    if (N.length && (t = all(P[0], i)) >= 0) M.push([P[0], 't', t, 'room']); // makes an empty space for one of the 13
    for (let j = 1; j < P.length; j++) if (fslot(D, P[j - 1]) >= 0 && ((t = all(P[j], i)) >= 0 || (t = N.length ? -1 : gap) >= 0)) M.push([P[j], 't', t, 'open']); // lets the card under it go up
  });
  if (w !== undefined) { if (fslot(D, w) >= 0) M.push([w, 'f', -1, 'w']); if ((t = all(w)) >= 0 || !N.length && (t = gap) >= 0) M.push([w, 't', t, 'wt']); }
  return M;
}
export const stuck = (D, k) => !moves(D, k).length && !reach(D.K[k], D.W[k]).some(c => fits(D, k, c));
export function shifted(K, W, n) { const L = W.concat(K.slice().reverse()), r = L.length ? n % L.length : 0; return L.slice(r).concat(L.slice(0, r)).reverse(); } // the stock turned over, with its first n cards put to the bottom one after the other
const helps = (D, A) => { for (let n = 1; n < 35; n++) if (A.some(p => reach(shifted(D.K[p.k], D.W[p.k], n), []).some(c => fits(D, p.k, c)))) return n; return 0; };

// carry out a move of player k: card c (and everything on it) to a shared pile ('f', i = -1: any that fits) or to pile i of their own ('t')
export function play(D, k, c, to, i) {
  const T = D.T[k], N = D.N[k], W = D.W[k]; if (!T || !Number.isInteger(c) || owner(c) !== D.order.indexOf(k)) return false;
  let from = null, at = -1; if (top(N) === c) from = N; else if (top(W) === c) from = W; else from = T.find(P => (at = P.indexOf(c)) >= 0); if (!from) return false; if (from === N || from === W) at = from.length - 1;
  if (to === 'f') { if (at !== from.length - 1) return false; if (!(i >= 0 && i < D.F.length && onF(tip(D.F[i]), c))) i = fslot(D, c); if (i < 0) return false; D.F[i].push(from.pop()); D.up[k]++; D.ev = { k, c, i, id: (D.ev ? D.ev.id : 0) + 1 }; return true; }
  if (to !== 't' || !Number.isInteger(i) || i < 0 || i > 3 || T[i] === from || !onT(T[i], c)) return false; T[i].push(...from.splice(at)); return true;
}

// ---- rounds
const PEOPLE = S => S.P.filter(p => p.on && human(p));
function round(S, now) { // deals to everybody who is here. Whoever comes later waits for the next one
  const D = S.D, L = S.P.filter(p => p.bot || p.on && !p.left).slice(0, 6), order = L.map(p => p.k);
  Object.assign(D, { round: D.round + 1, t0: now + START, end: now + START + MAXT, order, N: {}, T: {}, K: {}, W: {}, up: {}, F: Array.from({ length: 4 * order.length }, () => []), X: {}, B: {}, dry: {}, sh: null, shn: 0, hold: false, call: '', rs: [], ready: [], nx: 0, skip: [], ev: null });
  for (const p of S.P) p.in = false; L.forEach((p, o) => { p.in = true; const d = deal(o); D.N[p.k] = d.N; D.T[p.k] = d.T; D.K[p.k] = d.K; D.W[p.k] = d.W; D.up[p.k] = 0; }); check(S, now);
}
function finish(S, now, k) { // the round is over. k called Nertz, or nobody did
  const D = S.D; D.call = k || ''; D.rs = D.order.filter(x => S.P.some(p => p.k === x && !p.left)).map(x => ({ k: x, up: D.up[x], left: D.N[x].length, pts: D.up[x] - 2 * D.N[x].length })); D.sh = null; D.B = {}; D.took = now - D.t0;
  for (const r of D.rs) S.P.find(p => p.k === r.k).w += r.pts; D.hold = true; const P = S.P.filter(p => !p.left), b = Math.max(...P.map(p => p.w)), B = P.filter(p => p.w === b);
  if (D.to && b < D.to && PEOPLE(S).length) { D.ready = []; D.nx = 0; S.due = now + EMPTY; return true; }
  return over(S, now, B.length === 1 ? B[0].k : '');
}
function over(S, now, win) { S.phase = 'done'; S.win = win; S.due = now + EMPTY; return true; }
function ready(S, now) { // between rounds: on when everybody here is ready, or a little after the first one is
  const D = S.D, on = PEOPLE(S); if (!D.ready.length) return; if (on.length && on.every(p => D.ready.includes(p.k))) return round(S, now); if (!D.nx) D.nx = now + NEXT; S.due = D.nx;
}
function check(S, now) { // who is stuck, whether the round is over, and when the computers move next. -> true when it's over
  const D = S.D, A = S.P.filter(p => p.in && (p.bot || p.on)); if (now >= D.end - 20 || !S.P.some(p => p.in)) return finish(S, now, '');
  D.X = {}; for (const p of A) D.X[p.k] = stuck(D, p.k) ? 1 : 0;
  if (A.length && A.every(p => D.X[p.k])) {
    const done = A.find(p => !D.N[p.k].length); if (done) return finish(S, now, done.k); const n = helps(D, A); if (!n) return finish(S, now, '');
    if (!D.sh) D.sh = { at: Math.max(now, D.t0) + STUCK, n };
    else if (now >= D.sh.at - 20) { for (const p of A) { D.K[p.k] = shifted(D.K[p.k], D.W[p.k], n); D.W[p.k] = []; } D.shn++; D.sh = null; return check(S, now); }
  } else D.sh = null;
  for (const p of A) if (p.bot) { if (!D.N[p.k].length) D.B[p.k] = D.B[p.k] || now + rnd(500, 1300); else if (D.X[p.k]) delete D.B[p.k]; else if (!D.B[p.k]) D.B[p.k] = Math.max(now, D.t0) + pace(p); }
  S.due = Math.min(D.end, D.sh ? D.sh.at : Infinity, ...Object.values(D.B)); return false;
}

// ---- computer players. Levels 0 to 2: how quickly they move, and what they overlook
const PACE = [[3200, 5200], [2100, 3500], [1200, 2100]], pace = (p, d) => rnd(...PACE[p.bot - 1]) * (d ? .5 : 1);
const SEES = [{ n: .8, up: .6, w: .7, room: .25, open: 0, wt: .35 }, { n: .95, up: .85, w: .9, room: .75, open: .4, wt: .5 }, { n: 1, up: 1, w: 1, room: 1, open: .9, wt: .55 }];
function botMove(S, p) { // -> 'd' for a turn of the stock
  const D = S.D, k = p.k, n = top(D.N[k]), M = moves(D, k), rate = { n: 6, w: 4, up: 3, room: 5, open: 4, wt: 1 };
  const good = m => rate[m[3]] + (m[3] === 'n' && m[1] === 'f' ? 1 : 0) + (m[3] === 'wt' && n !== undefined && onT([m[0]], n) ? 4 : 0);
  const seen = D.dry[k] > 15; const L = M.filter(m => seen || Math.random() < (good(m) > 4.5 && m[3] === 'wt' ? SEES[p.bot - 1].n : SEES[p.bot - 1][m[3]])).sort((a, b) => good(b) - good(a)); if (L.length) return D.dry[k] = 0, play(D, k, ...L[0].slice(0, 3)), 'm';
  D.dry[k] = (D.dry[k] || 0) + 1; return turn(D.K[k], D.W[k]) ? 'd' : 'm'; // after turning cards for a while they look properly
}

// what a phone is told: its own cards, without the ones that lie face down, the tops in the middle, and how many of the 13 everybody has left
export function view(S, k) {
  const D = S.D; if (!D.order) return S; const { order, N, T, K, W, F, up, X, B, dry, q, ...pub } = D, i = order.indexOf(k);
  return { ...S, D: { ...pub, order, F: F.map(tip), n: Object.fromEntries(order.map(x => [x, N[x].length])), ack: q[k] || 0, x: X[k] || 0, my: i < 0 ? null : { n: N[k].length, N: N[k].length ? top(N[k]) : -1, T: T[k], K: K[k].length, W: W[k] } } };
}
export const nertz = {
  bots: true, max: 6, view,
  start(S, o) { if (S.P.length < 2) return false; S.D = { round: 0, to: o === '1' ? 0 : o === '50' ? 50 : 100, q: {}, ask: false }; for (const p of S.P) p.w = 0; S.phase = 'play'; round(S, Date.now()); }, // ask: false, so the shared waiting-room code shows Skip to the end steadily
  msg(S, p, m, api) {
    const D = S.D, now = Date.now(), no = () => { api.say({ op: 'no', q: m.q }); api.say({ op: 's', S: view(S, p.k), now }); }; if (S.phase !== 'play') return; // not possible (any more): that phone gets the table as it is
    if (m.op === 'next') { if (!D.hold) return; D.ready = [...new Set([...D.ready, p.k])]; ready(S, now); return true; }
    if (m.op === 'skip') { if (D.hold || S.P.some(q => q.in && human(q))) return; D.skip = [...new Set([...D.skip, p.k])]; if (PEOPLE(S).every(q => D.skip.includes(q.k))) finish(S, now, ''); return true; }
    if (Number.isInteger(m.q)) D.q[p.k] = m.q; if (D.hold || !p.in || now < D.t0 - 200) return no();
    if (m.op === 'draw' ? turn(D.K[p.k], D.W[p.k]) : m.op === 'mv' && play(D, p.k, m.c, m.to, m.i)) { check(S, now); return true; }
    if (m.op === 'call' && !D.N[p.k].length) { finish(S, now, p.k); return true; } return no();
  },
  due(S) {
    const D = S.D, now = Date.now(); if (D.hold) return void (D.nx && PEOPLE(S).length ? round(S, now) : over(S, now, '')); if (check(S, now)) return;
    for (const p of S.P) { if (!p.bot || !p.in || !D.B[p.k] || D.B[p.k] > now + 20) continue; delete D.B[p.k]; if (!D.N[p.k].length) return void finish(S, now, p.k); D.B[p.k] = now + pace(p, botMove(S, p) === 'd'); if (check(S, now)) return; }
  },
  enough(S) { if (S.phase === 'play') if (S.D.hold) ready(S, Date.now()); else check(S, Date.now()); }, // a phone is gone: nobody waits for its cards
  back(S) { if (S.phase === 'play' && !S.D.hold) check(S, Date.now()); },
  left(S) { if (!S.D.hold) check(S, Date.now()); }
};
