// Double Solitaire: Klondike for two or more at once. Everybody has a deck of their own and seven piles; the piles in the middle are shared.
// Classic rules: build the shared piles up from Ace to King in one suit, your own piles down in alternating colors, only a King in an empty space,
// your stock one card at a time, as often as you like. Nobody waits for a turn: the table takes each move in the order it comes, so if two people
// go for the same spot, the first one gets it. It ends when someone has all 52 cards up, or when nobody can move any more. Most cards up wins.
// The table holds the decks. Phones are only told the cards that are face up, and how many are still in each stock.
// The rules are also in party/sol.js (fits, tableau): a test compares the two
import { human, rnd } from './bots.js';

export const MAXT = 30 * 6e4, EMPTY = 6e5, START = 3500;
export const rank = c => c % 13, suit = c => (c / 13 | 0) % 4, owner = c => c / 52 | 0, red = c => suit(c) === 1 || suit(c) === 2; // suits: spades, hearts, diamonds, clubs. Ranks: 0 is the Ace, 12 the King
const top = a => a[a.length - 1];
export const onF = (F, c) => F.length ? suit(top(F)) === suit(c) && rank(top(F)) === rank(c) - 1 : rank(c) === 0; // onto a shared pile
export const onT = (P, c) => P.c.length ? P.u < P.c.length && red(top(P.c)) !== red(c) && rank(top(P.c)) === rank(c) + 1 : rank(c) === 12; // onto one of your piles
const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function deal(o) { // seat o: 7 piles of 1 to 7 cards, the top one face up, and the rest in the stock
  const d = mix(Array.from({ length: 52 }, (_, i) => o * 52 + i)), T = []; for (let i = 0; i < 7; i++) T.push({ c: d.splice(0, i + 1), u: i }); return { T, K: d, W: [] };
}
const fslot = (D, c) => { for (let i = 0; i < D.F.length; i++) if (onF(D.F[i], c)) return i; return -1; };
const flip = P => { if (P.u >= P.c.length && P.u > 0) P.u = P.c.length - 1; }; // the card under the last face-up one turns over by itself

// ---- what player k can usefully do now. Moves that only shift cards back and forth don't count: then they are stuck
// [card, 'f' or 't', pile]. And whether a card in the stock or waste could go somewhere, once it comes up
export function moves(D, k) {
  const M = [], T = D.T[k], W = D.W[k], w = top(W);
  for (let i = 0; i < 7; i++) { const P = T[i]; if (P.c.length && fslot(D, top(P.c)) >= 0) M.push([top(P.c), 'f', -1]); }
  if (w !== undefined && fslot(D, w) >= 0) M.push([w, 'f', -1]);
  const kingFree = D.K[k].concat(W).some(c => rank(c) === 12) || T.some(P => P.u > 0 && P.u < P.c.length && rank(P.c[P.u]) === 12);
  for (let i = 0; i < 7; i++) {
    const P = T[i]; for (let j = P.u; j < P.c.length; j++) {
      const c = P.c[j], u = P.c[j - 1], why = j === P.u ? (P.u > 0 ? 'open' : rank(c) !== 12 && kingFree ? 'room' : '') : fslot(D, u) >= 0 ? 'up' : ''; if (!why) continue; // it turns a card over, makes room for a King, or lets the card under it go up
      // (uncovering a card for one from the stock gains nothing: that card could go where this run goes, its twin of the same color)
      for (let t = 0; t < 7; t++) if (t !== i && onT(T[t], c) && (T[t].c.length || why !== 'room')) { M.push([c, 't', t]); break; }
    }
  }
  if (w !== undefined) for (let t = 0; t < 7; t++) if (onT(T[t], w)) { M.push([w, 't', t]); break; }
  const later = D.K[k].concat(W.slice(0, -1)).some(c => fslot(D, c) >= 0 || T.some(P => onT(P, c)));
  return { M, later };
}
export const stuck = (D, k) => { const m = moves(D, k); return !m.M.length && !m.later; };

// carry out a move of player k: card c to a shared pile ('f', i = -1: any that fits) or to pile i of their own ('t'). -> false if it can't be done
export function play(S, k, c, to, i) {
  const D = S.D, T = D.T[k], W = D.W[k], p = S.P.find(x => x.k === k); if (!Number.isInteger(c) || owner(c) !== D.order.indexOf(k)) return false;
  let from = null, at = -1; if (top(W) === c) from = W; else for (const P of T) { const j = P.c.indexOf(c); if (j >= 0 && j >= P.u) { from = P; at = j; break; } } if (!from) return false;
  const run = from === W ? [c] : from.c.slice(at);
  if (to === 'f') { if (run.length !== 1) return false; if (!(i >= 0 && i < D.F.length && onF(D.F[i], c))) i = fslot(D, c); if (i < 0) return false; D.F[i].push(c); p.w++; }
  else if (to === 't') { if (!Number.isInteger(i) || i < 0 || i > 6 || T[i] === from || !onT(T[i], c)) return false; T[i].c.push(...run); }
  else return false;
  if (from === W) W.pop(); else { from.c.length = at; flip(from); }
  D.ev = { k, c, to, i, id: (D.ev ? D.ev.id : 0) + 1 }; D.last[k] = to === 't' ? [c, T.indexOf(from), D.F.flat().length] : null; return true;
}
export function draw(D, k) { const K = D.K[k], W = D.W[k]; if (K.length) W.push(K.pop()); else if (W.length) { D.K[k] = W.reverse(); D.W[k] = []; } else return false; return true; }

// ---- computer players. Levels 0 to 2: how quickly they move, and how often an easy one turns a card when it could have played
const PACE = [[2600, 4200], [1600, 2600], [1000, 1600]];
function botMove(S, p) {
  const D = S.D, k = p.k, lv = p.bot - 1, { M, later } = moves(D, k), back = D.last[k], up = D.F.flat().length, ok = M.filter(m => !(back && back[2] === up && m[1] === 't' && m[0] === back[0] && m[2] === back[1])); // not straight back where it came from, unless the middle has changed since
  const f = ok.filter(m => m[1] === 'f'), t = ok.filter(m => m[1] === 't'), canDraw = D.K[k].length + D.W[k].length > 0;
  if (lv === 0 && canDraw && later && Math.random() < .3) return draw(D, k), 'd';
  const best = f.sort((a, b) => rank(a[0]) - rank(b[0]))[0] || t.find(m => top(D.W[k]) !== m[0]) || t[0]; if (best) return play(S, k, ...best) ? 'm' : '';
  if (later && canDraw) return draw(D, k), 'd'; return '';
}
const pace = (p, d) => rnd(...PACE[p.bot - 1]) * (d === 'd' ? .55 : 1);

function finish(S, now) {
  const P = S.P, b = Math.max(0, ...P.map(p => p.w)), B = P.filter(p => p.w === b), solo = P.length === 1; S.phase = 'done'; S.D.took = now - S.D.t0;
  S.win = solo ? (b === 52 ? P[0].k : '') : b && B.length === 1 ? B[0].k : ''; S.due = now + EMPTY; return true;
}
function check(S, now) { // -> true when it's over. Also who is stuck, and when the computers move next
  const D = S.D, A = S.P.filter(p => p.in); if (S.P.some(p => p.w === 52)) return finish(S, now);
  D.X = {}; for (const p of A) D.X[p.k] = stuck(D, p.k) ? 1 : 0;
  if (!A.length || A.every(p => D.X[p.k]) || now >= D.end - 20) return finish(S, now);
  const on = S.P.filter(p => p.on && human(p)); if (!A.some(human) && on.length && on.every(p => (D.skip || []).includes(p.k))) return finish(S, now); // only computers left, and everybody has seen enough
  for (const p of A) if (p.bot) { if (D.X[p.k]) delete D.B[p.k]; else if (!D.B[p.k]) D.B[p.k] = Math.max(now, D.t0) + pace(p); }
  S.due = Math.min(D.end, ...Object.values(D.B)); return false;
}
// what a phone is told: no face-down cards, and only the number of cards in each stock
const hide = D => ({ ...D, T: Object.fromEntries(Object.entries(D.T).map(([k, T]) => [k, T.map(P => ({ c: P.c.map((c, j) => j < P.u ? -1 : c), u: P.u }))])), K: Object.fromEntries(Object.entries(D.K).map(([k, K]) => [k, K.length])), B: undefined, last: undefined });
export const view = S => S.phase === 'lobby' || !S.D.T ? S : { ...S, D: hide(S.D) };

export const sol = {
  bots: true, max: 4, view,
  start(S) {
    const now = Date.now(), order = S.P.map(p => p.k), D = S.D = { t0: now + START, end: now + START + MAXT, order, T: {}, K: {}, W: {}, F: Array.from({ length: 4 * order.length }, () => []), X: {}, B: {}, last: {}, skip: [], ask: false, ev: null }; // ask: false, so the shared waiting-room code shows Skip to the end steadily
    order.forEach((k, o) => { const d = deal(o); D.T[k] = d.T; D.K[k] = d.K; D.W[k] = d.W; }); for (const p of S.P) { p.in = true; p.w = 0; } S.phase = 'play'; check(S, now);
  },
  msg(S, p, m, api) {
    const D = S.D, now = Date.now(), no = () => { api.say({ op: 'no' }); api.say({ op: 's', S: view(S), now }); }; // not possible (any more): that phone gets the table as it is
    if (S.phase !== 'play') return;
    if (m.op === 'skip') { if (S.P.some(q => q.in && human(q))) return; D.skip = [...new Set([...D.skip, p.k])]; check(S, now); return true; }
    if (!p.in) return;
    if (m.op === 'done') { p.in = false; check(S, now); return true; } // they have had enough: their cards stay as they are
    if (now < D.t0 - 200) return no();
    if (m.op === 'draw') { if (!draw(D, p.k)) return no(); D.last[p.k] = null; check(S, now); return true; }
    if (m.op === 'mv') { if (!play(S, p.k, m.c, m.to, m.to === 'f' && !Number.isInteger(m.i) ? -1 : m.i)) return no(); check(S, now); return true; }
  },
  due(S) {
    const D = S.D, now = Date.now(); if (check(S, now)) return;
    for (const p of S.P) { if (!p.bot || !p.in || !D.B[p.k] || D.B[p.k] > now + 20) continue; const r = botMove(S, p); delete D.B[p.k]; if (r) D.B[p.k] = now + pace(p, r); if (check(S, now)) return; }
    check(S, now);
  },
  enough(S) { if (S.phase === 'play') check(S, Date.now()); },
  left(S) { check(S, Date.now()); }
};
