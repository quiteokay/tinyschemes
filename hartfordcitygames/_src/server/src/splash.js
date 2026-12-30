// Splash Brigade: the first game nobody can finish alone. Everybody holds a few pipes, and together they have to lead the water
// from the garden tap to the pool before it is turned on. One team, one yard, 15 levels, three dry towels (each flood costs one).
// The promise of every yard: it can be solved with the pipes the team holds, and never without somebody's. Even the shortest way
// from the tap to the pool, with any pipes you like, has more squares than all hands but one hold together (LEAST below).
const human = p => !p.bot, here = S => S.P.filter(p => p.on && human(p)), who = (S, k) => S.P.find(p => p.k === k), MIN = 6e4;
// sides: 0 up, 1 right, 2 down, 3 left. Pipes: 0 straight (r 0 upright, 1 lying), 1 a corner (r: joins side r and the next one round), 2 a cross: two pipes over each other, water goes straight on
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], TURNS = [2, 4, 1], TOP = 15, STEP = 130, NEXT = 45e3;
export const thru = (t, r, side) => t === 2 ? (side + 2) % 4 : t === 0 ? (side % 2 === r ? (side + 2) % 4 : -1) : side === r ? (r + 1) % 4 : side === (r + 1) % 4 ? r : -1; // where water that comes in at a side goes out, or -1
// where the water runs: from the tap above the top row, pipe by pipe. -> {path: [[square, in, out]…], ok: reached the pool, at: the square it couldn't enter, or -1}
export function run(D) {
  const at = {}; for (const z of D.Z) if (z.at >= 0) at[z.at] = z; let x = D.a, y = 0, side = 0; const path = [];
  for (;;) {
    if (y === D.H && x === D.b && side === 0) return { path, ok: true, at: -1 }; if (x < 0 || y < 0 || x >= D.W || y >= D.H) return { path, ok: false, at: -1 };
    const c = y * D.W + x, z = at[c], o = z ? thru(z.t, z.r, side) : -1; if (o < 0) return { path, ok: false, at: c }; path.push([c, side, o]); x += DX[o]; y += DY[o]; side = (o + 2) % 4;
  }
}

// ---- the levels. n: how many play, lv: 1 to 15
const HAND = { 2: [4, 5, 6], 3: [4, 5, 6], 4: [4, 5, 5], 5: [3, 4, 5], 6: [3, 4, 4], 7: [3, 3, 3], 8: [3, 3, 3] }, SPARE = [2, 2, 2, 1, 1, 2, 2, 1, 1, 0, 2, 1, 1, 0, 0];
export function plan(n, lv) { // pipes in each hand, spare ones among them, the yard, the seconds
  const tier = (lv - 1) / 5 | 0, hand = HAND[n][tier], spare = Math.min(SPARE[lv - 1], hand - 1), len = n * hand - spare, [W, H] = len <= 8 ? [5, 5] : len <= 12 ? [5, 6] : len <= 15 ? [6, 6] : len <= 19 ? [6, 7] : [7, 7];
  return { hand, spare, len, least: (n - 1) * hand + 1, W, H, secs: Math.round((34 + len * 3.4) * (1.35 - lv * .04) / 5) * 5, extra: tier + 2, loop: lv > 7 && lv % 2 === 0 && hand - spare > 3 }; // a loop has three squares a shorter way could leave out
}
const mix = (a, R) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function shortest(W, H, a, b, X, R = Math.random) { // the fewest squares any route from the tap to the pool can have, as a list of them, or null
  const from = { [a]: -1 }; let Q = [a]; const end = (H - 1) * W + b;
  while (Q.length) { const N = []; for (const c of mix(Q, R)) { if (c === end) { const L = []; for (let q = c; q >= 0; q = from[q]) L.push(q); return L; } const x = c % W, y = c / W | 0; for (const d of mix([0, 1, 2, 3], R)) { const u = x + DX[d], v = y + DY[d], e = v * W + u; if (u >= 0 && v >= 0 && u < W && v < H && X[e] === undefined && from[e] === undefined) { from[e] = c; N.push(e); } } } Q = N; } return null;
}
// a random way through an empty yard that needs exactly len pipes, hardly ever running along itself. With loop it crosses itself once
function wander(W, H, a, b, len, loop, touch, R) {
  const seen = {}, path = []; let left = 2500;
  const go = (x, y, side, n, near, crossed) => { // about to enter square x, y from a side, n pipes laid
    if (y === H && x === b && side === 0) return n === len && (!loop || crossed); if (x < 0 || y < 0 || x >= W || y >= H || !--left || left < 0) return false; const c = y * W + x;
    if (seen[c]) { if (!loop || crossed || seen[c].t !== 0 || seen[c].side % 2 === side % 2) return false; const o = (side + 2) % 4; path.push([c, side, o]); if (go(x + DX[o], y + DY[o], side, n, near, true)) return true; path.pop(); return false; }
    if (n >= len || Math.abs(x - b) + H - 1 - y > len - n - 1) return false; let k = 0; for (let d = 0; d < 4; d++) if (d !== side && x + DX[d] >= 0 && x + DX[d] < W && seen[c + DX[d] + DY[d] * W]) k++; if (near + k > touch) return false;
    for (const o of mix([0, 1, 2, 3], R)) if (o !== side) { seen[c] = { side, t: o % 2 === side % 2 ? 0 : 1 }; path.push([c, side, o]); if (go(x + DX[o], y + DY[o], (o + 2) % 4, n + 1, near + k, crossed)) return true; path.pop(); delete seen[c]; } return false;
  };
  return go(a, 0, 0, 0, 0, false) ? path : null;
}
export function yard(n, lv, R = Math.random) { // -> {W, H, a, b, X: what stands in the way, T: the pipes, hand by hand, way: one way to do it (only for the test)}
  const p = plan(n, lv), { W, H, len } = p;
  for (let i = 0; i < 4000; i++) {
    const a = R() * W | 0, b = R() * W | 0, loop = p.loop && i < 150; if (!loop && (H + Math.abs(a - b) - len) % 2) continue; const way = wander(W, H, a, b, len, loop, 1 + (i / 60 | 0) + (loop ? 3 : 0), R); if (!way) continue;
    const on = {}, X = {}; for (const [c, s, o] of way) on[c] = on[c] !== undefined ? 2 : s % 2 === o % 2 ? 0 : 1;
    let s; while ((s = shortest(W, H, a, b, X, R)).length < p.least) { const f = s.filter(c => on[c] === undefined); if (!f.length) break; X[f[R() * f.length | 0]] = 1; } if (s.length < p.least) continue; // something stands on every shorter way
    const free = mix([...Array(W * H).keys()].filter(c => on[c] === undefined && !X[c]), R); free.slice(0, Math.min(p.extra, Math.max(0, free.length - 4))).forEach(c => X[c] = 1); for (const c in X) X[c] = R() * 6 | 0;
    const T = Object.values(on).map(t => t === 0 && R() < .22 ? 2 : t); while (T.length < n * p.hand) T.push(R() < .45 ? 1 : R() < .75 ? 0 : 2); return { W, H, a, b, X, T: mix(T, R), way };
  }
  return null; // hasn't happened in the test: start() then tries again
}

// ---- a game. D.stage: ready (the rules, the next yard or another try: everybody says when), lay (the clock runs), flow (the water does)
const wait = S => { S.D.stage = 'ready'; S.D.ok = {}; S.due = Date.now() + NEXT; if (here(S).length < 2) hold(S); };
const hold = S => { S.D.hold = true; S.due = Date.now() + 10 * MIN; }; // fewer than two people: everything waits for ten minutes
function deal(S) { // a new yard, or the same again with a little more time if as many people are here as before
  const D = S.D, P = here(S).slice(0, 8), n = P.length, again = D.why === 'wet' && D.Z && D.n0 === n, L = plan(n, D.lv); for (const p of S.P) p.in = P.includes(p);
  if (again) { const old = [...new Set(D.Z.map(z => z.k))], stay = old.filter(k => P.some(p => p.k === k)), neu = P.map(p => p.k).filter(k => !stay.includes(k)), to = {}; for (const k of old) to[k] = stay.includes(k) ? k : neu.shift(); for (const z of D.Z) { z.k = to[z.k]; z.at = -1; z.r = 0; } D.secs += 15; }
  else { let y; while (!(y = yard(n, D.lv))); Object.assign(D, { W: y.W, H: y.H, a: y.a, b: y.b, X: y.X, n0: n, secs: L.secs }); D.Z = y.T.map((t, i) => ({ t, k: P[i / L.hand | 0].k, at: -1, r: 0 })).sort((p, q) => P.findIndex(x => x.k === p.k) - P.findIndex(x => x.k === q.k) || p.t - q.t); }
  D.n++; D.stage = 'lay'; D.flow = null; D.why = ''; D.ok = {}; D.hold = false; D.t0 = Date.now() + 3500; D.end = D.t0 + D.secs * 1000; S.due = D.end;
}
function water(S) { // it's on: all the way to the pool, or out into the yard
  const D = S.D, f = run(D), now = Date.now(); D.stage = 'flow'; D.hold = false; D.spare = f.ok ? Math.max(0, Math.round((D.end - now) / 1000)) : 0; D.flow = { ...f, t: now + 700 }; if (!f.ok) D.towels--; S.due = D.flow.t + f.path.length * STEP + 2400;
}
function over(S, won) { const D = S.D; D.res = { won, pools: won ? TOP : D.lv - 1 }; D.stage = 'over'; D.hold = false; S.phase = 'done'; S.win = ''; S.due = Date.now() + 10 * MIN; }
const go = S => { const P = here(S); if (S.D.stage === 'ready' && P.length > 1 && P.every(p => S.D.ok[p.k])) deal(S); };
const mine = (S, z, p) => z.k === p.k || !(who(S, z.k) || {}).on; // the pipes of somebody who isn't here are everybody's
export const splash = {
  start(S, o) { if (here(S).length < 2) return false; const lv = [1, 6, 11].includes(+o) ? +o : 1; for (const p of S.P) p.in = true; S.phase = 'play'; S.D = { lv, from: lv, towels: 3, n: 0, why: 'new' }; wait(S); },
  msg(S, p, m, api) {
    const D = S.D, now = Date.now(); if (S.phase === 'done' && m.op === 'more') { if (!D.res || D.res.won || here(S).length < 2) return; for (const q of S.P) q.in = q.on; S.phase = 'play'; S.D = { lv: D.lv, from: D.lv, towels: 3, n: D.n, why: 'new' }; wait(S); return true; } // from the same level, with dry towels
    if (S.phase !== 'play' || m.n !== D.n) return; if (m.op === 'ok') { if (D.stage !== 'ready' || D.ok[p.k]) return; D.ok[p.k] = 1; go(S); return true; }
    if (D.stage !== 'lay' || D.hold || now < D.t0 - 150 || now > D.end) return; const N = D.W * D.H, sq = Number.isInteger(m.at) && m.at >= 0 && m.at < N;
    if (m.op === 'point') { if (sq) api.tell({ op: 'point', k: p.k, at: m.at }, true); return; } // "here!"
    const z = Number.isInteger(m.i) && D.Z[m.i]; if (!z || !mine(S, z, p)) return;
    if (m.op === 'back') { if (z.at < 0) return; z.at = -1; z.by = p.k; return true; } if (!Number.isInteger(m.r) || m.r < 0 || m.r >= TURNS[z.t]) return;
    if (m.op === 'put') { if (!sq || D.X[m.at] !== undefined || D.Z.some(q => q !== z && q.at === m.at)) return true; z.at = m.at; } else if (m.op !== 'turn' || z.at < 0) return; // somebody else was quicker: the phone hears how it is
    z.r = m.r; z.by = p.k; if (run(D).ok) water(S); return true;
  },
  due(S) {
    const D = S.D; if (D.hold) return over(S, false); if (D.stage === 'lay') return water(S); if (D.stage === 'ready') return here(S).length > 1 ? deal(S) : hold(S);
    if (D.flow.ok) { if (D.lv >= TOP) return over(S, true); D.lv++; D.why = 'dry'; } else { if (D.towels < 1) return over(S, false); D.why = 'wet'; } wait(S);
  },
  enough(S) { // somebody's phone is gone
    const D = S.D; if (S.phase !== 'play' || D.hold) return; if (here(S).length > 1) return go(S); if (D.stage === 'lay') D.left = D.end - Math.max(D.t0, Date.now()); if (D.stage !== 'flow') hold(S);
  },
  back(S) { // and here they are again, or somebody else
    const D = S.D; if (S.phase !== 'play' || !D.hold || here(S).length < 2) return; D.hold = false; if (D.stage === 'lay') { D.t0 = Date.now() + 3500; D.end = D.t0 + Math.max(5000, D.left); S.due = D.end; } else { S.due = Date.now() + NEXT; go(S); }
  }
};
