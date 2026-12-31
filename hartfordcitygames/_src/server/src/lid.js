// Lidlocked: an escape room for ants. Somebody has closed the lid while the ants were inside: of a picnic basket, a suitcase, a clock.
// One team of 2 to 8, one lock after the other. Of every lock each player holds a part nobody else sees or can move, so they have to tell each other.
// The promise of every lock, checked by server/lid.test.mjs for every team size: with everybody's parts there is one answer, without somebody's there isn't.
// The answers are made up anew every time (make()). They stay here: view() tells a phone its own parts only, so nobody can read the others' off the wire.
import { Names } from './rude.js';
const human = p => !p.bot, here = S => S.P.filter(p => p.on && human(p)), MIN = 6e4, R = n => Math.random() * n | 0;
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }, sum = a => a.reduce((x, y) => x + y, 0);

// ---- the rooms: their locks in order, and the minutes for three stars with two players. Every room ends with everybody lifting the lid
export const ROOMS = { basket: { L: ['keys', 'lines', 'scale', 'lift'], par: 8 }, case: { L: ['photos', 'drawer', 'pack', 'keys', 'lift'], par: 13 }, clock: { L: ['lines', 'scale', 'photos', 'drawer', 'pack', 'lift'], par: 18 } };
const HARD = { basket: 0, case: 1, clock: 2 };
export const parOf = (room, n) => Math.round(ROOMS[room].par * (1 + (n - 2) * .08)) * MIN;
export const COST = { wrong: 15e3, bump: 5e3, tip: 60e3 }; // what a mistake and a tip add to the clock

// ---- keys: everybody has a ring of keys, and exactly one key is on every ring. A key is three digits: its head, its teeth, its color
export const KEYS = [6, 4, 5];
function keys(n) {
  const K = KEYS.map(R), sol = K.join(''), seen = new Set([sol]), like = () => { for (;;) { const q = K.slice(), i = R(3); q[i] = R(KEYS[i]); if (R(3)) { const j = R(3); q[j] = R(KEYS[j]); } const s = q.join(''); if (!seen.has(s)) { seen.add(s); return s; } } };
  const H = Array.from({ length: n }, () => [sol]), each = n < 5 ? 2 : 1; for (let i = 0; i < n; i++) for (let e = 0; e < each; e++) { const k = like(); H.forEach((h, j) => { if (j !== i) h.push(k); }); } // on every ring but one: without that player nobody can tell
  const size = Math.max(6, H[0].length); for (const h of H) while (h.length < size) h.push(like()); return { H: H.map(h => ({ K: mix(h) })), sol, pick: Array(n).fill('') };
}
// ---- lines: a number scratched into the wood, and everybody sees only some of its lines. Lines are 0 to 6: top, upper right, lower right, bottom, lower left, upper left, middle
export const DIGIT = ['012345', '12', '01346', '01236', '1256', '02356', '023456', '012', '0123456', '012356'];
export const could = seen => DIGIT.filter(d => [...seen].every(s => d.includes(s))).length; // how many digits it could still be with these lines
function lines(n, hard) {
  const len = n > 4 || hard ? 4 : 3; for (;;) {
    const sol = Array.from({ length: len }, () => R(10)), all = mix(sol.flatMap((d, i) => [...DIGIT[d]].map(s => [i, s]))); if (all.length < Math.min(n * 2, 16) || new Set(sol).size < 3) continue;
    const H = Array.from({ length: n }, () => ({ G: Array(len).fill('') })); all.forEach(([i, s], j) => { H[j % n].G[i] += s; }); if (H.every((_, x) => missing(H, x) >= 3)) return { H, sol, dial: Array(len).fill(0) };
  }
}
export const missing = (H, x) => H[0].G.reduce((a, _, i) => a * could(H.map((h, j) => j === x ? '' : h.G[i]).join('')), 1); // numbers it could be without player x
// ---- scale: everybody puts one of their own weights on. Exactly one choice together weighs what it has to
export function sums(H) { let L = [[0, []]]; for (const h of H) L = L.flatMap(([s, p]) => h.W.map((w, i) => [s + w, [...p, i]])); return L; }
function scale(n, hard) {
  const c = (n < 3 ? 4 : n < 5 ? 3 : 2) + (hard && n < 4 ? 1 : 0), top = n > 4 ? 24 : 12 + hard * 4; for (;;) {
    const H = Array.from({ length: n }, () => { const s = new Set(); while (s.size < c) s.add(2 + R(top)); return { W: [...s] }; }), A = sums(H), by = {}; for (const [s] of A) by[s] = (by[s] || 0) + 1;
    const lo = sum(H.map(h => Math.min(...h.W))), hi = sum(H.map(h => Math.max(...h.W))), mid = (hi - lo) / 4, ok = A.filter(([s]) => by[s] === 1 && s > lo + mid && s < hi - mid); // not so light or heavy that it's plain which jars to take
    if (!ok.length) continue; const [goal, sol] = ok[R(ok.length)]; return { H, sol, goal, put: Array(n).fill(-1), sum: -1 };
  }
}
// ---- photos: four portraits in a row, and everybody knows some of them or what some ants stand for. Never both of the same ant
const LET = i => String.fromCharCode(97 + i), BODY = [0, 1, 3, 6, 7, 11], BACK = [0, 3, 5, 9], HAT = [1, 2, 4, 5, 6, 7, 8, 17, 19, 20, 21, 22], FACE = [1, 4, 5, 9, 10, 11, 12, 14], HAND = [1, 2, 3, 6, 8, 10, 12, 15], one = a => a[R(a.length)];
function photos(n, hard) {
  const base = () => [one(BODY), one(BACK), one(HAT), one(FACE), one(HAND)], key = q => 'ants' + q.map(LET).join(''), seen = new Set(), take = q => { const k = key(q); if (seen.has(k)) return ''; seen.add(k); return k; }, L = [one(BACK)];
  const fam = Array.from({ length: hard > 1 ? 2 : 3 }, base), like = () => { for (;;) { const q = one(fam).slice(); q[1] = L[0]; const i = one([0, 2, 3, 4]); q[i] = one([BODY, 0, HAT, FACE, HAND][i]); const k = take(q); if (k) return k; } }; // they look alike, so "the one with the hat" won't do
  const code = Array.from({ length: 4 }, like), extra = Array.from({ length: Math.max(4, Math.min(8, n + 1)) }, like), sol = code.map(() => R(10)); let own; const F = [0, 1, 2, 3, 4, 5, 6, 7]; // 0-3: who sees portrait i, 4-7: who knows what it stands for
  do { const s = mix(F); own = {}; s.forEach((f, i) => { own[f] = i % n; }); } while ([0, 1, 2, 3].some(i => own[i] === own[i + 4]) || n === 2 && [0, 1, 2, 3].filter(i => own[i] === 0).length !== 2);
  const H = Array.from({ length: n }, () => ({ P: [], M: [] })); for (let i = 0; i < 4; i++) { H[own[i]].P.push([i, code[i]]); H[own[i + 4]].M.push([code[i], sol[i]]); }
  const who = H.filter(h => h.M.length); extra.forEach(a => { who.sort((a, b) => a.M.length - b.M.length)[0].M.push([a, R(10)]); }); for (const h of H) { h.P.sort((a, b) => a[0] - b[0]); h.M = mix(h.M); } return { H, sol, code, dial: [0, 0, 0, 0] };
}
// ---- drawer: a marble in a dark drawer. Everybody tips it one way or two, and sees the walls the others would run into
export const DIR = [[-1, 0], [1, 0], [0, -1], [0, 1]]; // left, right, up, down. A button is a direction, and 4 more in the right half of the drawer
export const wall = (w, c, d) => d === 0 ? (c - 1) * 2 : d === 1 ? c * 2 : d === 2 ? (c - w) * 2 + 1 : c * 2 + 1; // a wall is a square times 2 (to its right), and 1 more for the one below it
export const half = (w, c) => c % w * 2 >= w ? 4 : 0;
export function way(w, h, W, a, b, B) { // the way from a to b past walls W with buttons B, as [[square, button]…], or null
  const from = { [a]: null }, Q = [a]; for (const c of Q) { if (c === b) { const L = []; for (let q = c; from[q]; q = from[q][0]) L.unshift(from[q]); return L; } for (let d = 0; d < 4; d++) { const x = c % w + DIR[d][0], y = (c / w | 0) + DIR[d][1], e = y * w + x, u = d + half(w, c); if (x < 0 || y < 0 || x >= w || y >= h || e in from || W.has(wall(w, c, d)) || !B.has(u)) continue; from[e] = [c, u]; Q.push(e); } } return null;
}
const DEAL = { 1: [[0, 1, 4, 5]], 2: [[0, 4], [1, 5]], 3: [[0, 4], [1], [5]], 4: [[0], [1], [4], [5]] };
function drawer(n, hard) {
  const w = n > 4 ? 6 + (hard > 1 ? 1 : 0) : 5 + (hard > 1 ? 1 : 0), h = w, nh = Math.ceil(n / 2), nv = n - nh, B = [...DEAL[nh], ...DEAL[nv].map(b => b.map(x => x + 2))], ALL = new Set([0, 1, 2, 3, 4, 5, 6, 7]), min = w * 2, max = w * 3 + 2; for (;;) {
    const W = new Set(), seen = new Set(), S = [R(w * h)]; for (let c = 0; c < w * h; c++) { if (c % w < w - 1) W.add(c * 2); if (c < w * (h - 1)) W.add(c * 2 + 1); } seen.add(S[0]);
    while (S.length) { const c = S[S.length - 1], o = mix([0, 1, 2, 3]).find(d => { const x = c % w + DIR[d][0], y = (c / w | 0) + DIR[d][1]; return x >= 0 && y >= 0 && x < w && y < h && !seen.has(y * w + x); }); if (o === undefined) { S.pop(); continue; } const e = c + DIR[o][0] + DIR[o][1] * w; W.delete(wall(w, c, o)); seen.add(e); S.push(e); }
    for (let t = 0; t < 30; t++) {
      const a = R(w * h), b = R(w * h), P = a !== b && way(w, h, W, a, b, ALL); if (!P || P.length < min || P.length > max) continue; const used = new Set(P.map(p => p[1])); if (!B.every(b => b.some(x => used.has(x)))) continue;
      const H = B.map(b => ({ B: b, W: [] })); [...W].forEach(x => { x % 2 ? H[x % 4 > 1 ? (x >> 2) % nh : (x >> 1) % nh].W.push(x) : H[nh + (x >> 1) % nv].W.push(x); }); if (H.some(h => !h.W.length)) continue; // walls below a square stop up and down: whoever tips it left and right sees them, and the other way round
      const tilt = Array(8).fill(0); B.forEach((b, i) => b.forEach(x => { tilt[x] = i; })); return { H, w, h, tilt, at: a, from: a, goal: b, W: [...W], shown: [], sol: P.map(p => p[1]) };
    }
  }
}
// ---- pack: things in a row. Everybody can put down only their own, and knows something about the order. Clues: L a is further left than b, N next to each other, X not next to each other, E at one end, I not at an end
export const true1 = ([t, a, b], at) => t === 'L' ? at[a] < at[b] : t === 'N' ? Math.abs(at[a] - at[b]) === 1 : t === 'X' ? Math.abs(at[a] - at[b]) > 1 : (at[a] === 0 || at[a] === at.length - 1) === (t === 'E');
export function count(m, C, max = 2) { // how many orders fit the clues (stops at max)
  const at = Array(m).fill(-1), by = Array.from({ length: m }, () => []); for (const c of C) { by[c[1]].push(c); if (c.length > 2) by[c[2]].push(c); } let n = 0;
  const go = s => { if (s === m) { n++; return; } for (let o = 0; o < m && n < max; o++) { if (at[o] >= 0) continue; at[o] = s; if (by[o].every(c => c.length < 3 ? true1(c, at) : at[c[1]] >= 0 && at[c[2]] >= 0 ? true1(c, at) : c[0] === 'L' ? at[c[1]] >= 0 : c[0] === 'N' ? s < m - 1 : true)) go(s + 1); at[o] = -1; } }; go(0); return n;
}
function pack(n, hard) {
  const m = Math.min(8, Math.max(n, [0, 0, 4, 5, 5, 6, 7, 7, 8][n]) + (hard > 1 && n < 6 ? 1 : 0)); for (;;) {
    const row = mix(Array.from({ length: m }, (_, i) => i)), at = []; row.forEach((o, i) => { at[o] = i; }); let P = []; for (let a = 0; a < m; a++) { P.push([at[a] === 0 || at[a] === m - 1 ? 'E' : 'I', a]); for (let b = a + 1; b < m; b++) { P.push(at[a] < at[b] ? ['L', a, b] : ['L', b, a]); P.push([Math.abs(at[a] - at[b]) === 1 ? 'N' : 'X', a, b]); } }
    P = mix(P).sort((a, b) => 'NELIX'.indexOf(a[0]) / 3 - 'NELIX'.indexOf(b[0]) / 3 + Math.random() * 3 - 1.5).slice(0, m * 3); if (count(m, P) !== 1) continue; for (const c of P.slice().reverse()) { const Q = P.filter(x => x !== c); if (count(m, Q) === 1) P = Q; } if (P.length < n || P.length > n * 4) continue; // now every clue is needed
    const own = mix(row).map((o, i) => [o, i % n]), of = Object.fromEntries(own); let best = null, bad = 1e9; for (let t = 0; t < 40 && bad; t++) { const D = mix(P).map((c, i) => [c, i % n]), b = D.filter(([c, i]) => of[c[1]] === i || of[c[2]] === i).length; if (b < bad) { bad = b; best = D; } } // clues about other people's things, as far as it goes
    const H = Array.from({ length: n }, (_, i) => ({ O: own.filter(x => x[1] === i).map(x => x[0]), C: best.filter(x => x[1] === i).map(x => x[0]) })); return { H, sol: row, row: Array(m).fill(-1) };
  }
}
// ---- lift: everybody pushes at their corner of the lid, all at once. Now and then a corner slips, and only the next player sees whose: then that one has to let go until it's steady again
export const SLOT = 5000, GRACE = 1500, NEED = 20000, SLOTS = 90;
function lift(n) { // red: when each corner slips. Once in every three slots, never far from the last time, and never all at once
  const red = Array.from({ length: n }, () => []), all = o => o.every(x => x === o[0]); let o; for (let c = 0; c < SLOTS / 3; c++) { const was = o; do o = red.map((_, i) => was ? Math.max(0, Math.min(2, was[i] + R(3) - 1)) : 1 + R(2)); while (all(o)); o.forEach((x, i) => red[i].push(c * 3 + x)); }
  return { H: red.map((_, i) => ({ of: (i + 1) % n, red: red[(i + 1) % n] })), red, held: Array(n).fill(false), bar: 0, need: NEED, t0: 0, last: 0 };
}
export const slips = (L, i, t) => t >= L.t0 && L.red[i].includes(Math.floor((t - L.t0) / SLOT) % SLOTS);
export function lifted(L, now) { // moves the lid on to moment now. -> true when it's open
  const dt = Math.min(500, now - L.last); L.last = now; if (dt <= 0) return false; let good = true, slip = false; L.held.forEach((h, i) => { const a = slips(L, i, now), b = slips(L, i, now - GRACE); if (h === a && h === b) { good = false; if (h) slip = true; } });
  L.bar = Math.max(0, Math.min(L.need, L.bar + (slip ? -4 : good ? 1 : -1) * dt)); L.good = good; return L.bar >= L.need;
}

const MAKE = { keys, lines, scale, photos, drawer, pack, lift };
export const make = (kind, n, hard = 0) => ({ kind, ...MAKE[kind](n, hard), tips: [] });

// ---- a tip shows everybody a piece of the answer. -> the piece, or null when there is nothing left to show
export function tip(L) {
  const n = L.tips.length, left = a => a.filter(i => !L.tips.some(t => t[0] === i)); let i;
  if (L.kind === 'keys') return n < 3 ? [[2, 0, 1][n], +L.sol[[2, 0, 1][n]]] : null; if (L.kind === 'lines' || L.kind === 'photos') { i = one(left(L.sol.map((_, i) => i))); return i === undefined ? null : [i, L.sol[i]]; }
  if (L.kind === 'scale') { i = one(left(L.sol.map((_, i) => i))); return i === undefined ? null : [i, L.H[i].W[L.sol[i]]]; } if (L.kind === 'pack') { i = one(left(L.sol.map((_, i) => i))); return i === undefined ? null : [i, L.sol[i]]; }
  if (L.kind === 'drawer') { const P = way(L.w, L.h, new Set(L.W), L.at, L.goal, new Set([0, 1, 2, 3, 4, 5, 6, 7])), near = new Set(); for (const [c] of P) for (let d = 0; d < 4; d++) { const x = wall(L.w, c, d); if (L.W.includes(x) && !L.shown.includes(x)) near.add(x); } if (!near.size) return null; const a = [...near].slice(0, Math.max(5, Math.ceil(near.size / 3))); L.shown.push(...a); return a; }
  if (L.need > 6000) { L.need -= 5000; return [L.need]; } return null;
}

// ---- the table
const spent = (D, now = Date.now()) => D.ms + (D.run ? now - D.run : 0), stop = D => { D.ms = spent(D); D.run = 0; }, seated = S => S.D.own.filter(k => here(S).some(p => p.k === k));
export const holder = (S, i) => { const O = S.D.own, on = here(S).map(p => p.k); for (let j = 0; j < O.length; j++) { const k = O[(i + j) % O.length]; if (on.includes(k)) return k; } return ''; }; // somebody is gone: the next one looks after their part
function deal(S) { const D = S.D, P = here(S); for (const p of S.P) p.in = P.includes(p); D.own = mix(P.map(p => p.k)); D.L = make(ROOMS[D.room].L[D.at], P.length, HARD[D.room]); D.stage = 'lock'; D.n++; D.jam = 0; D.last = null; D.run = Date.now(); if (D.L.kind === 'lift') D.L.t0 = D.L.last = D.run + 2500; S.due = D.run + 40 * MIN; }
function ends(S, won) { const D = S.D, ms = spent(D), par = parOf(D.room, D.size); D.run = 0; D.stage = 'end'; D.res = { won, ms, stars: won ? ms <= par ? 3 : ms <= par * 1.6 ? 2 : 1 : 0, tips: D.tips, wrong: D.wrong, open: D.at }; D.L = null; S.phase = 'done'; S.due = Date.now() + 10 * MIN; }
function opens(S) { const D = S.D; stop(D); D.at++; if (D.at >= ROOMS[D.room].L.length) return ends(S, true); D.was = D.L.kind; D.L = null; D.stage = 'open'; D.n++; S.due = Date.now() + 3600; }
function miss(S, k, cost = 'wrong') { const D = S.D; D.ms += COST[cost]; D.wrong++; D.miss = (D.miss || 0) + 1; D.last = { k, r: cost, n: D.miss }; if (cost === 'wrong') D.jam = Date.now() + 3000; }
function wait(S) { const D = S.D; if (D.hold) return; D.hold = true; if (D.stage === 'lock') stop(D); if (D.L && D.L.held) D.L.held.fill(false); S.due = Date.now() + 10 * MIN; } // nobody can do this alone: the clock waits too
function settle(S) { // somebody is gone or here again
  const D = S.D; if (S.phase !== 'play') return; const on = here(S); if (on.length < 2) return wait(S);
  if (D.stage === 'lock') { const free = on.map(p => p.k).filter(k => !D.own.includes(k)); D.own.forEach((k, i) => { const p = S.P.find(p => p.k === k); if (free.length && (!p || p.left || !p.on && seated(S).length < 2)) { D.own[i] = free.shift(); const q = S.P.find(p => p.k === D.own[i]); q.in = true; } }); if (D.L.held) D.own.forEach((k, i) => { if (!on.some(p => p.k === k)) D.L.held[i] = false; }); if (seated(S).length < 2) return wait(S); }
  if (D.hold) { D.hold = false; const now = Date.now(); if (D.stage === 'lock') { D.run = now; S.due = now + 40 * MIN; if (D.L.kind === 'lift') { D.L.t0 += now + 1500 - D.L.last; D.L.last = now + 1500; } } else S.due = now + (D.stage === 'open' ? 1500 : 3 * MIN); } if (D.stage === 'intro') begin(S);
}
function begin(S) { const P = here(S); if (P.length > 1 && P.every(p => S.D.ok[p.k])) deal(S); }
const start = (S, room, n = 0) => { for (const p of S.P) p.in = p.on; S.phase = 'play'; S.win = ''; S.D = { room, at: 0, len: ROOMS[room].L.length, size: here(S).length, stage: 'intro', ok: {}, own: [], L: null, n, ms: 0, run: 0, tips: 0, wrong: 0, jam: 0, log: [], hold: false }; S.due = Date.now() + 3 * MIN; };
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);

export const lid = {
  start(S, o) { if (here(S).length < 2) return false; start(S, has(ROOMS, o) ? o : 'basket'); },
  // what player k may know: the lock as everybody sees it, and their own parts (and those of whoever is away, if they look after them)
  view(S, k) {
    const D = S.D; if (!D || !D.L) return S; const { H, sol, code, W, red, pick, put, held, ...pub } = D.L, L = { ...pub, mine: H.map((h, i) => [h, i]).filter(([, i]) => holder(S, i) === k).map(([h, i]) => ({ i, ...h, ...(pick ? { pick: pick[i] } : {}), ...(put ? { put: put[i] } : {}), ...(held ? { held: held[i] } : {}) })) };
    if (pick) L.set = pick.map(x => x ? 1 : 0); if (put) L.set = put.map(x => x >= 0 ? 1 : 0); if (held) L.set = held.map(x => x ? 1 : 0); return { ...S, D: { ...D, L } };
  },
  busy: S => S.D.stage === 'lock' && !S.D.hold && !!S.D.L && S.D.L.kind === 'lift',
  tick(S, api) { const D = S.D, L = D.L, now = Date.now(); if (!lid.busy(S) || now < L.last) return false; if (lifted(L, now)) { opens(S); return true; } api.tell({ op: 'bar', v: Math.round(L.bar), g: L.good ? 1 : 0 }); return false; },
  msg(S, p, m, api) {
    const D = S.D, now = Date.now(); if (S.phase === 'done') { if (m.op !== 'more' || !has(ROOMS, m.o) || here(S).length < 2) return; start(S, m.o, D.n); return true; } if (S.phase !== 'play') return;
    if (m.op === 'say') { const t = String(m.t ?? '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 80); if (!t) return; if (Names.rude(t)) return api.say({ op: 'bad' }); D.said = (D.said || 0) + 1; D.log = [...D.log, { k: p.k, t, n: D.said }].slice(-12); return true; }
    if (m.n !== D.n || D.hold) return; if (m.op === 'ok') { if (D.stage !== 'intro' || D.ok[p.k]) return; D.ok[p.k] = 1; begin(S); return true; }
    const L = D.L; if (D.stage !== 'lock' || !L) return; S.due = now + 40 * MIN; const mine = Number.isInteger(m.i) && L.H[m.i] && holder(S, m.i) === p.k ? L.H[m.i] : null, jam = now < D.jam;
    if (m.op === 'tip') { if (m.c !== L.tips.length) return; const t = tip(L); if (!t) return; L.tips.push(t); D.tips++; D.ms += COST.tip; D.last = null; return true; }
    if (m.op === 'look') { if (!mine || !L.held) return; api.tell({ op: 'look', k: holder(S, mine.of), i: mine.of, on: m.on ? 1 : 0, by: p.k }); return; } // "let go!", from the one who sees it
    if (m.op === 'hold') { if (!mine || !L.held || L.held[m.i] === !!m.on) return; L.held[m.i] = !!m.on; api.tell({ op: 'held', set: L.held.map(x => x ? 1 : 0) }); return; }
    if (m.op === 'dial') { if (!L.dial || !Number.isInteger(m.i) || !(m.i in L.dial) || !Number.isInteger(m.v) || m.v < 0 || m.v > 9) return; L.dial[m.i] = m.v; return true; }
    if (m.op === 'key') { // everybody chooses on their own ring. As soon as all have: is it the same one?
      if (!mine || !L.pick || jam || m.v !== '' && !mine.K.includes(m.v)) return; L.pick[m.i] = m.v; if (L.pick.every(x => x)) { if (L.pick.every(x => x === L.sol)) opens(S); else { L.pick.fill(''); miss(S, ''); } } return true;
    }
    if (m.op === 'put') { if (!mine || !L.put || !Number.isInteger(m.v) || m.v < -1 || m.v >= mine.W.length) return; L.put[m.i] = m.v; L.sum = -1; return true; }
    if (m.op === 'lay') { // one of my own things into a place of the row, or back (-1). Only an empty place or one with something of mine
      if (!mine || !L.row || !mine.O.includes(m.v) || !Number.isInteger(m.at) || m.at < -1 || m.at >= L.row.length) return; const is = m.at < 0 ? -1 : L.row[m.at]; if (is >= 0 && holder(S, L.H.findIndex(h => h.O.includes(is))) !== p.k) return; const was = L.row.indexOf(m.v); if (was >= 0) L.row[was] = -1; if (m.at >= 0) L.row[m.at] = m.v; return true;
    }
    if (m.op === 'go') { // tip the drawer
      if (!mine || !L.W || !Number.isInteger(m.d) || m.d < 0 || m.d > 3 || m.at !== L.at || !mine.B.includes(m.d + half(L.w, L.at))) return; const x = L.at % L.w + DIR[m.d][0], y = (L.at / L.w | 0) + DIR[m.d][1]; if (x < 0 || y < 0 || x >= L.w || y >= L.h) return; const q = wall(L.w, L.at, m.d);
      if (L.W.includes(q)) { if (!L.shown.includes(q)) L.shown.push(q); L.at = L.from; miss(S, p.k, 'bump'); return true; } L.at = y * L.w + x; if (L.at === L.goal) opens(S); return true;
    }
    if (m.op === 'try') { // is this it?
      if (jam) return; let ok; if (L.dial) ok = L.dial.every((v, i) => v === L.sol[i]); else if (L.put) { if (L.put.some(x => x < 0)) return; L.sum = sum(L.put.map((x, i) => L.H[i].W[x])); ok = L.sum === L.goal; } else if (L.row) { if (L.row.includes(-1)) return; ok = L.row.every((o, i) => o === L.sol[i]); } else return; if (ok) opens(S); else miss(S, p.k); return true;
    }
  },
  due(S) { const D = S.D; if (D.hold || D.stage === 'lock') return ends(S, false); if (here(S).length < 2) return wait(S); deal(S); },
  enough: settle, back: settle, left: settle
};
