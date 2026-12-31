// Hatch Night: what happens in its eight scenes, one step at a time. The same file runs at the table and on the phones (build.py puts it into party/hatch.js at /*HATCHWALK*/),
// so an ant sets off the moment its player taps, and the table still has the last word. Everything counts in steps, 30 a second; nothing here looks at a clock or throws dice.
// A scene is 360 x 600. Ants don't fall or jump: they walk along lines (E) between points (N). Threads, scales and lids add lines and take them away again.
export const STEP = 1000 / 30, SW = 360, SH = 600, WALK = 2.7, PUSH = 2, GROW = 14, SLACK = 24, FALL = 34, LIFT = 48, PULL = 48, SMALL = .3, BIG = .7, THIN = .6;
// N: points. E: lines, 'r': buttons can roll there, 'h': a hole for small ants, 'b': a biscuit, too thin for a big one, 'g': under the lid. L: where a thread can go, from pin to pin (the third: a button can roll over it, the fourth: only from the first pin to the second, it's too high to throw).
// F: where an ant can let go and float down, and drop a button: so nobody is ever stuck.
// B: where buttons lie, P: where the two ants begin, U: a pin above and the point below it that a button can be pulled up from, X: what is special here
export const SCENES = [
  { ch: 1, N: { a: [30, 440], b: [66, 440], c: [104, 440], pa: [142, 440], pb: [226, 420], d: [276, 420], pc: [326, 420], pd: [196, 262], e: [130, 262], ex: [54, 262] },
    E: [['a', 'b', 'r'], ['b', 'c', 'r'], ['c', 'pa', 'r'], ['pb', 'd', 'r'], ['d', 'pc', 'r'], ['pd', 'e', 'r'], ['e', 'ex', 'r']], L: [['pa', 'pb', 1], ['pc', 'pd', 0]], F: [['pd', 'pc'], ['pb', 'pa']], B: ['a', 'd'], P: ['c', 'b'], ex: 'ex' },
  { ch: 1, N: { a: [26, 500], b: [62, 500], pa: [106, 500], pb: [194, 474], c: [246, 474], pc: [326, 474], pd: [160, 300], d: [96, 300], u: [40, 300], v: [40, 176], ex: [110, 176] },
    E: [['a', 'b', 'r'], ['b', 'pa', 'r'], ['pb', 'c', 'r'], ['c', 'pc', 'r'], ['pd', 'd', 'r'], ['d', 'u', 'r'], ['u', 'v', ''], ['v', 'ex', '']], L: [['pa', 'pb', 1], ['pc', 'pd', 0]], F: [['pd', 'pc']], B: ['a'], P: ['pa', 'b'], ex: 'ex' },
  { ch: 1, N: { lo: [24, 530], fp: [54, 530], sl: [98, 522], sr: [214, 530], f: [262, 530], g: [344, 530], rt: [250, 462], tl: [24, 292], t: [66, 292], pa: [118, 292], pb: [226, 236], ex: [310, 236] },
    E: [['fp', 'sl', ''], ['lo', 'fp', 'r'], ['fp', 'sr', 'r'], ['sr', 'f', 'r'], ['f', 'g', 'r'], ['g', 'rt', 'r'], ['tl', 't', 'r'], ['t', 'pa', 'r'], ['pb', 'ex', '']], L: [['pa', 'fp', 0, 1], ['pa', 'pb', 1]], F: [['tl', 'lo'], ['pb', 'f']], B: ['f'], P: ['fp', 'sr'], U: [['tl', 'lo']], ex: 'ex', X: 'saw' },
  { ch: 1, N: { a: [180, 540], pa: [128, 540], pb: [232, 540], la: [70, 420], l: [40, 420], gl: [84, 212], ra: [290, 420], r: [320, 420], gr: [276, 212] },
    E: [['pa', 'a', 'r'], ['a', 'pb', 'r'], ['la', 'l', ''], ['l', 'gl', ''], ['ra', 'r', ''], ['r', 'gr', '']], L: [['pa', 'la', 0], ['pb', 'ra', 0]], F: [['la', 'pa'], ['ra', 'pb']], B: ['a'], P: ['pa', 'pb'], X: 'pull' },
  { ch: 2, N: { a: [28, 500], b: [70, 500], p1: [118, 500], c: [158, 500], d: [206, 500], e: [268, 500], p2: [312, 500], f: [342, 470], g: [342, 300], k: [296, 270], m: [148, 270], ex: [54, 270] },
    E: [['a', 'b', ''], ['b', 'p1', ''], ['p1', 'c', ''], ['c', 'd', 'g'], ['d', 'e', 'h'], ['e', 'p2', ''], ['p2', 'f', ''], ['f', 'g', ''], ['g', 'k', ''], ['k', 'm', 'b'], ['m', 'ex', '']], P: ['a', 'b'], ex: 'ex', X: 'lid', give: .3 },
  { ch: 2, N: { fl: [40, 540], fm: [180, 540], fr: [320, 540], ls: [40, 400], rs: [320, 400], pl: [96, 400], pr: [264, 400], l1: [44, 336], ln: [16, 336], r1: [316, 326], r2: [338, 326], ru: [338, 150], tl: [44, 150], ex: [180, 150] },
    E: [['fl', 'fm', ''], ['fm', 'fr', ''], ['fl', 'ls', ''], ['fr', 'rs', ''], ['l1', 'ln', ''], ['r1', 'r2', ''], ['r2', 'ru', ''], ['ru', 'ex', ''], ['ex', 'tl', '']], F: [['l1', 'fl'], ['r1', 'fr'], ['pl', 'fl'], ['pr', 'fr']], P: ['fl', 'fr'], ex: 'ex', X: 'scale', give: .15 },
  { ch: 2, N: { a: [26, 540], b: [58, 540], k: [92, 540], l2: [318, 290], l3: [342, 290], ll: [318, 440], lm: [342, 440], ex: [342, 160] },
    E: [['a', 'b', ''], ['b', 'k', ''], ['l2', 'l3', ''], ['ll', 'lm', ''], ['lm', 'l3', ''], ['l3', 'ex', '']], P: ['b', 'a'], ex: 'ex', X: 'steam', give: .17 },
  { ch: 2, N: { l: [84, 400], r: [276, 400] }, E: [], P: ['l', 'r'], X: 'spoon', give: .34 }
];
export const TOP = SCENES.length, CH = [1, 5]; // CH: the scene each chapter begins with
// ---- the scale: how far the left pan hangs below the middle, and which shelves a pan stops at. The steam: how high an ant hangs in it. The bars in its way: [x0, y0, x1, y1], before and after the first one is up
export const PAN = { R: 130, NEAR: 15, NUT: 3.4, CATCH: 30 }, STEAM = { X0: 78, X1: 330, TOP: 140, LEN: 380, LAND: 22, BARS: [[[78, 422, 214, 438], [186, 322, 330, 338], [198, 222, 214, 338]], [[158, 250, 186, 600], [240, 352, 330, 368]]] };
export const steamY = z => STEAM.TOP + STEAM.LEN * z, coat = z => 9 + 9 * z, weight = z => 1 + 3 * z;
// ---- the spoon over the cocoa: [begins, lasts, how hard: more than 0 pushes the left end down]. All in seconds
export const WAVES = [[2.2, 4, .55], [7.6, 4, -.6], [13, 4.4, .75], [18.8, 3.4, -.8], [23.6, 3.6, .7]], SPOON = { T: 28.6, EDGE: 62, STILL: .16 };
export function wave(t, ease = 0) { let s = 0; for (const [a, d, h] of WAVES) if (t > a && t < a + d) s += h * Math.min(1, (t - a) / .9, (a + d - t) / .9); return s * Math.max(.76, 1 - .08 * ease); }

const same = (e, u, v) => e[0] === u && e[1] === v || e[0] === v && e[1] === u, hyp = Math.hypot;
export const scene = W => SCENES[W.sc - 1];
export const size = (W, i) => i ? 1 - W.z : W.z; // both together are always one big and one small
export const node = a => a.air || a.fly ? null : a.t <= 0 ? a.e[0] : a.t >= 1 ? a.e[1] : null; // the point an ant or a button is at, or null on its way
export function at(W, n) { // where a point is: the pans of the scale move
  const p = scene(W).N[n]; if (W.X.off === undefined) return p; return n === 'pl' ? [p[0], p[1] + W.X.off] : n === 'pr' ? [p[0], p[1] - W.X.off] : p;
}
export function fresh(sc) { // a scene as it begins
  const s = SCENES[sc - 1], ant = n => ({ e: [n, n], t: 0, to: null, job: null, safe: n, air: null, fly: null, give: 0, pull: 0, x: null }), W = { sc, q: 0, A: s.P.map(ant), B: (s.B || []).map(n => ({ e: [n, n], t: 0, safe: n, fly: null })), T: [], z: .5, X: {}, won: 0 };
  if (s.X === 'lid') W.X = { up: 0, p: 0 }; if (s.X === 'saw') W.X = { saw: 0, off1: 0 }; if (s.X === 'scale') W.X = { off: 0, nut: 0, lace: 0 }; if (s.X === 'steam') W.X = { side: 0, mv: 0 }; if (s.X === 'spoon') W.X = { t: 0, c: 0, th: 0, miss: 0, sp: 0, ease: 0, gave: 0 }; return W;
}
export const copy = W => JSON.parse(JSON.stringify(W));

// ---- which lines there are right now. i: for this ant, 'r': for a button, nothing: all of them
export function lines(W, i) {
  const s = scene(W), z = i === 0 || i === 1 ? size(W, i) : 0, L = [], roll = i === 'r', on = (u, v) => (i === 0 || i === 1) && same(W.A[i].e, u, v);
  for (const [u, v, k] of s.E) { if (roll && k !== 'r') continue; if (k === 'h' && z > SMALL && !on(u, v)) continue; if (k === 'b' && z > THIN && !on(u, v)) continue; if (k === 'g' && W.X.up < 1 && !on(u, v)) continue; L.push([u, v, k]); }
  for (const t of W.T) if (t.g >= GROW && (!roll || t.r)) L.push([t.a, t.b, 't']);
  if (s.X === 'scale') { const [, l] = at(W, 'pl'), [, r] = at(W, 'pr'); for (const [p, y, S] of [['pl', l, ['ls', 'l1']], ['pr', r, ['rs', 'r1']]]) for (const n of S) if (Math.abs(y - s.N[n][1]) < PAN.NEAR || on(p, n)) L.push([p, n, '']); if (W.X.lace) L.push(['tl', 'l1', '']); }
  return L;
}
const len = (W, u, v) => { const a = at(W, u), b = at(W, v); return hyp(a[0] - b[0], a[1] - b[1]) || .01; };
function dists(W, L, to) { // how far every point is from there
  const D = {}, Q = new Set(); D[to[0]] = to[0] === to[1] ? 0 : to[2] * len(W, to[0], to[1]); Q.add(to[0]); if (to[0] !== to[1]) { D[to[1]] = (1 - to[2]) * len(W, to[0], to[1]); Q.add(to[1]); }
  while (Q.size) { let u = null; for (const n of Q) if (u === null || D[n] < D[u]) u = n; Q.delete(u); for (const l of L) { const v = l[0] === u ? l[1] : l[1] === u ? l[0] : null; if (v === null) continue; const d = D[u] + len(W, u, v); if (D[v] === undefined || d < D[v] - 1e-6) { D[v] = d; Q.add(v); } } } return D;
}
const has = (L, u, v) => u === v || L.some(l => same(l, u, v));
export function reach(W, i, to) { const L = lines(W, i), a = W.A[i]; if (a.air || a.fly || !has(L, to[0], to[1])) return false; const D = dists(W, L, to); return D[a.e[0]] !== undefined || D[a.e[1]] !== undefined; }
function go(W, L, o, to, v) { // moves an ant or a button along the shortest way. -> true once it's there
  for (let n = 0; n < 6 && v > 0; n++) {
    const [u, w] = o.e, l = u === w ? 0 : len(W, u, w);
    if (u !== w && same(o.e, to[0], to[1]) || u === w && to[0] === to[1] && u === to[0]) { if (u === w) return true; const t = to[0] === u ? to[2] : 1 - to[2], d = (t - o.t) * l; if (Math.abs(d) <= v) { o.t = t; settle(o); return true; } o.t += Math.sign(d) * v / l; return false; }
    if (!has(L, to[0], to[1])) return false; const D = dists(W, L, to), end = k => D[k] === undefined ? 1e9 : D[k];
    if (u !== w) { const a = o.t * l + end(u), b = (1 - o.t) * l + end(w); if (Math.min(a, b) > 1e8) return false; const back = a < b, d = back ? o.t * l : (1 - o.t) * l; if (d > v) { o.t += (back ? -v : v) / l; return false; } v -= d; o.e = back ? [u, u] : [w, w]; o.t = 0; continue; }
    let best = null, m = 1e8; for (const k of L) { const x = k[0] === u ? k[1] : k[1] === u ? k[0] : null; if (x === null) continue; const d = same(k, to[0], to[1]) ? Math.min(len(W, u, x) * (to[0] === u ? to[2] : 1 - to[2]), len(W, u, x) + end(x)) : len(W, u, x) + end(x); if (d < m) { m = d; best = x; } }
    if (best === null) return false; o.safe = u; o.e = [u, best]; o.t = 0;
  } return false;
}
function settle(o) { if (o.t <= 1e-6) { o.e = [o.e[0], o.e[0]]; o.t = 0; } else if (o.t >= 1 - 1e-6) { o.e = [o.e[1], o.e[1]]; o.t = 0; } }
export function pos(W, o) { // where an ant or a button is
  if (o.air) return o.air.slice(); if (o.fly) { const f = o.fly, k = f.n / f.N, b = at(W, f.to), e = f.k === 'drop' || f.k === 'saw' ? k * k : k * k * (3 - 2 * k); return [f.x + (b[0] - f.x) * (f.k === 'drop' || f.k === 'saw' ? k : e), f.y + (b[1] - f.y) * e - (f.h || 0) * 4 * k * (1 - k)]; }
  const a = at(W, o.e[0]), b = at(W, o.e[1]); return [a[0] + (b[0] - a[0]) * o.t, a[1] + (b[1] - a[1]) * o.t];
}
function fly(W, o, to, k, N, h) { const p = pos(W, o); o.fly = { x: p[0], y: p[1], to, k, n: 0, N, h: h || 0 }; o.air = null; }
const land = o => { const n = o.fly.to, f = o.fly; if (f.then) { o.to = f.then; } o.fly = null; o.e = [n, n]; o.t = 0; o.safe = n; };

// ---- threads: the far end ties itself to its pin. The near end has to be held, by the ant that spun it or by a button
const rest = (W, n) => W.B.findIndex((b, j) => !b.fly && node(b) === n && !(W.A[1].job && W.A[1].job.k === 'roll' && W.A[1].job.b === j && W.A[1].job.on)); // the button lying at a point
export const held = (W, t) => node(W.A[0]) === t.a && !W.A[0].to ? 1 : rest(W, t.a) >= 0 ? 2 : 0;
export function threads(W, n) { const L = []; for (const [a, b, r, one] of scene(W).L || []) { if (a === n) L.push([b, r]); if (b === n && !one) L.push([a, r]); } return L; } // where a thread can go from here
function lost(W, t) { // a thread has come loose: whoever is on it floats back to where they stepped on
  W.T = W.T.filter(x => x !== t); if (has(lines(W), t.a, t.b)) return; for (const o of [...W.A, ...W.B]) if (!o.fly && !o.air && o.e[0] !== o.e[1] && same(o.e, t.a, t.b)) { fly(W, o, o.safe === t.a || o.safe === t.b ? o.safe : t.a, 'float', FALL, 26); if (o.to !== undefined) { o.to = null; o.job = null; } }
}

// ---- what a player can do. -> true if it can be done. Everything else is up to step()
export function act(W, i, c) {
  const s = scene(W), a = W.A[i]; if (!a || !c || W.won) return false; const N = s.N, pt = n => typeof n === 'string' && Object.hasOwn(N, n);
  if (c.k === 'give') { if (s.ch !== 2) return false; a.give = c.on ? 1 : 0; return true; }
  if (c.k === 'steer') { if (s.X !== 'steam' || !(c.x === null || Number.isFinite(c.x) && c.x >= 0 && c.x <= SW)) return false; a.x = c.x; return true; }
  if (a.fly || a.air || s.X === 'spoon') return false; if (a.job && a.job.on) { if (!['go', 'spin', 'roll', 'lift', 'pull', 'nut'].includes(c.k)) return false; a.job.next = c; return true; } // first the button has to lie still
  if (c.k === 'go') { const t = c.to; if (!Array.isArray(t) || !pt(t[0]) || !pt(t[1]) || !Number.isFinite(t[2]) || t[2] < 0 || t[2] > 1) return false; if (!has(lines(W), t[0], t[1])) return false; if (!reach(W, i, t)) { const D = dists(W, lines(W, i), t), f = (s.F || []).find(f => reach(W, i, [f[0], f[0], 0]) && (D[f[1]] !== undefined || t[0] === f[1])); if (!f && s.X === 'scale') { a.to = [t[0], t[1], t[2]]; a.job = null; return true; } if (!f) return false; a.job = { k: 'float', a: f[0], u: f[1], next: [t[0], t[1], t[2]] }; a.to = [f[0], f[0], 0]; return true; } a.to = [t[0], t[1], t[2]]; a.job = null; return true; }
  if (c.k === 'spin') { if (i || !pt(c.a) || !pt(c.b) || !threads(W, c.a).some(l => l[0] === c.b) || !reach(W, i, [c.a, c.a, 0])) return false; a.job = { k: 'spin', a: c.a, b: c.b }; a.to = [c.a, c.a, 0]; return true; }
  if (c.k === 'lift') { if (i || !Number.isInteger(c.b) || !W.B[c.b]) return false; const u = (s.U || []).find(u => rest(W, u[1]) === c.b); if (!u || rest(W, u[0]) >= 0 || !reach(W, i, [u[0], u[0], 0])) return false; a.job = { k: 'lift', b: c.b, a: u[0], u: u[1] }; a.to = [u[0], u[0], 0]; return true; }
  if (c.k === 'roll') { const b = W.B[c.b]; if (!i || !Number.isInteger(c.b) || !b || b.fly || !pt(c.to) || node(b) === c.to || rest(W, c.to) >= 0 || !reach(W, i, [node(b), node(b), 0])) return false; const L = lines(W, 'r'), D = dists(W, L, [c.to, c.to, 0]); let to = c.to, dn = null; if (D[node(b)] === undefined) { const f = (s.F || []).find(f => D[f[1]] !== undefined && (node(b) === f[0] || dists(W, L, [f[0], f[0], 0])[node(b)] !== undefined)); if (!f || rest(W, f[1]) >= 0) return false; to = f[0]; dn = f[1]; } a.job = { k: 'roll', b: c.b, n: to, dn }; a.to = [node(b), node(b), 0]; return true; }
  if (c.k === 'pull') { const n = c.n; if (s.X !== 'pull' || !['gl', 'gr'].includes(n) || !reach(W, i, [n, n, 0])) return false; a.job = { k: 'pull', a: n }; a.to = [n, n, 0]; return true; }
  if (c.k === 'nut') { if (s.X !== 'scale' || W.X.nut || !reach(W, i, ['ln', 'ln', 0])) return false; a.job = { k: 'nut', a: 'ln' }; a.to = ['ln', 'ln', 0]; return true; }
  return false;
}

// ---- one step
function ant(W, i) {
  const a = W.A[i], s = scene(W); if (a.pull) a.pull--; if (a.fly) { if (++a.fly.n >= a.fly.N) land(a); return; } if (a.air) return steam(W, i); let j = a.job;
  if (j && j.k === 'roll' && !j.on) { const b = W.B[j.b], n = node(b); if (b.fly || n === null) { a.job = null; a.to = null; } else if (node(a) === n) { j.on = 1; a.to = null; } }
  if (j && j.on) { // rolling: the button goes ahead, the ant right behind it
    const b = W.B[j.b]; if (b.fly) { a.job = null; return; } const n = node(b); if (n !== null && j.next) { const c = j.next; a.job = null; a.e = [n, n]; a.t = 0; act(W, i, c); return; }
    const L = lines(W, 'r'), there = go(W, L, b, [j.n, j.n, 0], PUSH); if (!there && node(b) !== null && dists(W, L, [j.n, j.n, 0])[node(b)] === undefined) { a.job = null; } a.e = b.e.slice(); a.t = b.t; a.safe = b.safe; if (there || !a.job) { a.job = null; if (there && j.dn) fly(W, b, j.dn, 'drop', 26); else if (there && s.X === 'saw' && j.n === 'rt') fly(W, b, 'sr', 'saw', 20); } return;
  }
  if (!a.to) return; const L = lines(W, i), there = go(W, L, a, a.to, WALK * (s.ch === 2 ? 1.12 - .3 * size(W, i) : 1)); if (!there) { if (s.X !== 'scale' && node(a) !== null && !reach(W, i, a.to)) { a.to = null; a.job = null; } return; }
  a.to = null; if (!(j = a.job)) return; a.job = null;
  if (j.k === 'spin') { const l = threads(W, j.a).find(l => l[0] === j.b); W.T = W.T.filter(t => { if (t.a !== j.a) return true; if (t.b === j.b) return true; return rest(W, t.a) >= 0; }); if (l && !W.T.some(t => t.a === j.a && t.b === j.b)) W.T.push({ a: j.a, b: j.b, g: 0, s: 0, r: l[1] }); }
  else if (j.k === 'lift') { const b = W.B[j.b]; if (b && !b.fly && node(b) === j.u && rest(W, j.a) < 0) fly(W, b, j.a, 'lift', LIFT); }
  else if (j.k === 'float') { const n = j.next; fly(W, a, j.u, 'float', FALL, 14); a.fly.then = n; }
  else if (j.k === 'pull') a.pull = PULL; else if (j.k === 'nut' && !W.X.nut) W.X.nut = 1;
}
function steam(W, i) { // hanging in the steam: the smaller, the higher. Up and down is the size, left and right the thumb
  const a = W.A[i], z = size(W, i), r = coat(z), B = STEAM.BARS[W.X.side], hit = (x, y) => B.some(b => x > b[0] - r && x < b[2] + r && y > b[1] - r && y < b[3] + r); let [x, y] = a.air; const Y = steamY(z), v = Math.max(-2.6, Math.min(2.6, (Y - y) * .16));
  if (hit(x, y)) { for (const b of B) { if (!(x > b[0] - r && x < b[2] + r && y > b[1] - r && y < b[3] + r)) continue; const o = [[b[0] - r - x, 0], [b[2] + r - x, 0], [0, b[1] - r - y], [0, b[3] + r - y]].filter(p => x + p[0] >= STEAM.X0 && x + p[0] <= STEAM.X1).sort((p, q) => Math.abs(p[0] + p[1]) - Math.abs(q[0] + q[1]))[0]; if (o) { x += o[0]; y += o[1]; } } } // it grew while it was right beside something: make room
  if (!hit(x, y + v)) y += v; if (a.x !== null) { const u = Math.max(-2.3, Math.min(2.3, a.x - x)), n = Math.max(STEAM.X0, Math.min(STEAM.X1, x + u)); if (!hit(n, y)) x = n; }
  a.air = [x, y]; for (const n of W.X.side ? ['l2', 'll'] : ['l2']) { const p = scene(W).N[n]; if (Math.abs(x - p[0]) < STEAM.LAND && Math.abs(y - p[1]) < STEAM.LAND) { a.air = null; a.x = null; a.e = [n, n]; a.t = 0; a.safe = n; if (!W.X.side) { W.X.side = 1; W.X.mv = 40; const o = W.A[1 - i]; if (o.air) { fly(W, o, 'b', 'float', FALL, 0); o.x = null; } } return; } }
}
function special(W) {
  const s = scene(W), X = W.X, [a, b] = W.A, on = n => W.A.filter(q => node(q) === n);
  if (s.ch === 2) { // giving. It never goes further than there is room for the other one, in a hole or on a biscuit
    for (const i of [0, 1]) { if (!W.A[i].give) continue; const o = W.A[1 - i], e = s.E.find(l => o.e[0] !== o.e[1] && same(o.e, l[0], l[1])), room = e && e[2] === 'h' ? SMALL : e && e[2] === 'b' ? THIN : 1, zo = size(W, 1 - i), d = Math.min(s.give / 30, size(W, i), Math.max(0, room - zo)); W.z += i ? d : -d; } W.z = Math.max(0, Math.min(1, Math.round(W.z * 1e5) / 1e5));
  }
  if (s.X === 'saw') { const b = W.B[0]; if (X.saw) X.saw--; if (b.fly && b.fly.k === 'saw' && b.fly.n === b.fly.N - 1) { X.saw = 34; const o = W.A.findIndex(q => node(q) === 'sl'); if (o === 0 && !W.A[0].to) { fly(W, W.A[0], 't', 'fling', 40, 70); W.A[0].job = null; } }
    const up = ['tl', 't', 'pa', 'pb'].includes(node(b)) && W.A.every(q => { const p = pos(W, q); return p[1] > 420; }) && W.A.every(q => !q.fly && !q.job); if (up && ++X.off1 > 90) { X.off1 = 0; fly(W, b, 'f', 'drop', 40); } else if (!up) X.off1 = 0; }
  if (s.X === 'pull' && a.pull && b.pull && node(a) !== node(b)) W.won = 1;
  if (s.X === 'lid') { const p = ['p1', 'p2'].map(n => on(n).some(q => size(W, W.A.indexOf(q)) >= (X.p ? BIG - .06 : BIG))); X.p = p[0] ? 1 : p[1] ? 2 : 0; const under = W.A.some(q => same(q.e, 'c', 'd') && q.e[0] !== q.e[1]); X.up = Math.max(under ? 1 : 0, Math.min(1, Math.round((X.up + (X.p ? .07 : -.05)) * 100) / 100)); }
  if (s.X === 'scale') {
    let l = X.nut === 2 ? PAN.NUT : 0, r = 0; W.A.forEach((q, i) => { const w = weight(size(W, i)); if (q.e.includes('pl') && q.e[0] === q.e[1]) l += w; if (q.e.includes('pr') && q.e[0] === q.e[1]) r += w; }); const moving = W.A.some(q => q.e[0] !== q.e[1] && (q.e.includes('pl') || q.e.includes('pr')));
    if (!moving && l && r) { let to = Math.max(-PAN.R, Math.min(PAN.R, PAN.R * (l - r) / 3)); if (!a.give && !b.give) for (const v of X.nut ? [74] : [-64]) if (Math.abs(to - v) < PAN.CATCH) to = v; // close to a shelf, a pan catches on its edge once nobody gives any more
      X.off += Math.max(-1.9, Math.min(1.9, (to - X.off) * .09)); } else if (!moving) X.off += Math.max(-1.5, Math.min(1.5, -X.off)); X.off = Math.round(X.off * 100) / 100;
    if (X.nut === 1) { X.drop = (X.drop || 0) + 1; if (X.drop > 18) { X.nut = 2; } } if (!X.lace && on('tl').length) X.lace = 1;
  }
  if (s.X === 'steam') { if (X.mv) X.mv--; for (const q of W.A) if (node(q) === 'k' && !q.to) { q.air = at(W, 'k').slice(); q.x = null; } }
  if (s.X === 'spoon') {
    if (X.sp) { if (--X.sp) return; X.c = 0; X.th = 0; W.z = .5; return; } X.gave |= (a.give ? 1 : 0) | (b.give ? 2 : 0); X.t = Math.round((X.t + 1 / 30) * 1e4) / 1e4; const to = W.z * 2 - 1 + wave(X.t, X.ease); X.th += (to - X.th) * .09; if (Math.abs(X.th) > SPOON.STILL) X.c -= (X.th - Math.sign(X.th) * SPOON.STILL) * 2.2 * Math.max(.7, 1 - .06 * X.ease); else X.c *= .985; X.th = Math.round(X.th * 1e4) / 1e4; X.c = Math.round(X.c * 100) / 100; // the sugar slides to the lower end. It gets a little easier each time it falls in, if both of them have tried
    if (Math.abs(X.c) > SPOON.EDGE) { X.miss++; if (X.gave === 3) X.ease++; X.gave = 0; X.sp = 75; let k = 0; for (const w of WAVES) if (X.t > w[0]) k = w[0] - 1.3; X.t = Math.round(k * 1e4) / 1e4; } else if (X.t >= SPOON.T) W.won = 1;
  }
  if (s.ex && a && b && node(a) === s.ex && node(b) === s.ex) W.won = 1;
}
export function step(W) {
  W.q++; if (W.won) return; for (const b of W.B) if (b.fly && ++b.fly.n >= b.fly.N) land(b);
  ant(W, 0); ant(W, 1);
  for (const t of W.T.slice()) { const h = held(W, t); if (t.g < GROW) { if (h === 1 || h === 2) t.g++; else W.T = W.T.filter(x => x !== t); continue; } if (h) t.s = 0; else if (++t.s > SLACK) lost(W, t); }
  special(W);
}
const quiet = o => !o.fly && !o.to && !o.air && !o.job && !o.pull;
export const calm = W => scene(W).X !== 'spoon' && !W.won && W.A.every(quiet) && W.B.every(quiet) && W.T.every(t => t.g >= GROW) && JSON.stringify({ ...W, q: 0 }) === (() => { const c = copy(W); step(c); c.q = 0; return JSON.stringify(c); })(); // nothing moves until somebody does something
