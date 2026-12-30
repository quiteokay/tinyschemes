// Moth Ahoy: one of the team steers a little boat across a dark pond, everybody else shines a lamp. The boat has no engine and no sail:
// a moth on a string tows it, and moths fly to the light. So the lamps show the rocks and pull the boat towards them, at the same time.
// One team, 15 ponds, three boats. Nobody can do it alone: without a lamp the boat never moves, and without somebody at the helm it only goes straight on, onto the first rock.
// The phone of whoever steers sails the boat (SIM in party/moth.js) and tells the table where it is; the lamps go from phone to phone. The table keeps the clock,
// deals out the helm and the lamps, and checks what it's told. Every phone knows the whole pond and draws only what is lit: there's nobody to cheat but your own team
const human = p => !p.bot, here = S => S.P.filter(p => p.on && human(p)), who = (S, k) => S.P.find(p => p.k === k), NEXT = 45e3, MIN = 6e4;
// the pond is 360 x 600 on every phone. BR: the boat, V: its best speed, M: how far a moth can see a light, X0 to X1 and Y0 to Y1: where the boat can be
export const PO = { W: 360, H: 600, BR: 11, V: 50, M: 120, X0: 34, X1: 326, Y0: 36, Y1: 566, GOT: 23, DOCK: 27, LOG: 24, LR: 8, DUCK: 15 }, TOP = 15, SHOW = 3200;
export const spot = n => n < 2 ? 58 : n < 3 ? 52 : n < 4 ? 48 : 44; // how big a lamp's light is, with n lamps
// with 2 or 3 lamps each one reaches only its own stretch of the pond, so the boat goes from lamp to lamp. In the middle of a stretch the moth can't see any other lamp's light
export const reach = (i, n) => n < 2 ? [0, 600] : n < 3 ? [[250, 600], [0, 350]][i] : [[375, 600], [165, 435], [0, 225]][i % 3];
export const logX = (g, t) => g[0] + g[2] * Math.sin(2 * Math.PI * t / g[3] + g[4]); // a drifting log: [x, y, how far it drifts, seconds there and back, where it begins], t: seconds since the start

// ---- the ponds. lv: 1 to 15. From 6 on logs drift about, from 11 on ducks sleep in the reeds: light wakes them, and then they swim after it
const ANTS = [1, 1, 2, 2, 3, 2, 2, 3, 3, 4, 2, 3, 3, 4, 4], LOGS = [0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 0, 1, 1, 1, 2], DUCKS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 2];
export const plan = lv => { const tier = (lv - 1) / 5 | 0; return { tier, ants: ANTS[lv - 1], logs: LOGS[lv - 1], ducks: DUCKS[lv - 1], rocks: 6 + Math.round(lv * .55) + (tier < 1 ? 1 : 0) - LOGS[lv - 1] }; };
const mix = (a, R) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dist = (a, b, c, d) => Math.hypot(a - c, b - d), G = 8, GW = 45, GH = 75, cell = (x, y) => Math.min(GH - 1, y / G | 0) * GW + Math.min(GW - 1, x / G | 0), mid = c => [c % GW * G + G / 2, (c / GW | 0) * G + G / 2];
export function open(p, room = 5, ducks = 0) { // the squares of a grid where the boat has room; 0: none, 3: where logs drift, so better not stay there. ducks: how far to keep away from them
  const F = new Uint8Array(GW * GH); for (let c = 0; c < F.length; c++) { const [x, y] = mid(c); F[c] = x >= PO.X0 && x <= PO.X1 && y >= PO.Y0 && y <= PO.Y1 && p.R.every(r => dist(x, y, r[0], r[1]) >= r[2] + PO.BR + room) && (!ducks || p.Q.every(q => dist(x, y, q[0], q[1]) >= ducks)) ? p.G.some(g => Math.abs(g[1] - y) < 23) ? 3 : 1 : 0; } return F;
}
export function far(F, x, y) { // how far it is to every open square from here (99999: no way), and where from
  const D = new Float64Array(F.length).fill(99999), from = new Int32Array(F.length).fill(-1), s = cell(x, y); D[s] = 0; let Q = [s], on = new Uint8Array(F.length);
  while (Q.length) { const N = []; for (const c of Q) { on[c] = 0; const cx = c % GW, cy = c / GW | 0; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const u = cx + dx, v = cy + dy, e = v * GW + u; if (!dx && !dy || u < 0 || v < 0 || u >= GW || v >= GH || !F[e] || dx && dy && (!F[cy * GW + u] || !F[v * GW + cx])) continue; const d = D[c] + G * F[e] * (dx && dy ? 1.4142 : 1); if (d < D[e] - .01) { D[e] = d; from[e] = c; if (!on[e]) { on[e] = 1; N.push(e); } } } } Q = N; } return { D, from };
}
const orders = n => n < 2 ? [[0]] : orders(n - 1).flatMap(o => [...Array(n).keys()].map(i => [...o.slice(0, i), n - 1, ...o.slice(i)]));
export function route(p, F) { // the shortest way that picks everybody up: {len, way: [[x, y]…]}, or null
  const K = [[p.s[0], PO.Y1 - 2], ...p.A, [p.d, PO.Y0 + 6]], n = p.A.length, all = K.map(k => far(F, ...k)), L = (i, j) => all[i].D[cell(...K[j])]; let best = null, len = 99999;
  for (const o of orders(n)) { let l = L(0, o[0] + 1); for (let i = 1; i < n; i++) l += L(o[i - 1] + 1, o[i] + 1); l += L(o[n - 1] + 1, n + 1); if (l < len) { len = l; best = [0, ...o.map(i => i + 1), n + 1]; } }
  if (!best) return null; const way = [K[0]]; for (let i = 1; i < best.length; i++) { const { from } = all[best[i]]; let c = cell(...K[best[i - 1]]); while (from[c] >= 0) { c = from[c]; way.push(mid(c)); } way.push(K[best[i]]); } return { len, way, order: best.slice(1, -1).map(i => i - 1) };
}
export function pond(lv, R = Math.random) { // {s: [where the boat starts], d: the dock, R: rocks [x, y, r], A: lost ants, G: logs, Q: ducks, len}
  const P = plan(lv), rnd = (a, b) => a + R() * (b - a), int = Math.round;
  for (let go = 0; go < 400; go++) {
    const p = { s: [int(rnd(90, 270))], d: 0, R: [], A: [], G: [], Q: [], len: 0 }; do p.d = int(rnd(70, 290)); while (Math.abs(p.d - p.s[0]) < 50); let ok = true;
    const slots = mix([150, 235, 320, 395].slice(0, Math.max(P.logs, 3)), R); for (let i = 0; i < P.logs; i++) { const a = rnd(58, 84); p.G.push([int(rnd(150, 210)), slots[i] + int(rnd(-8, 8)), int(a), +rnd(14, 18).toFixed(1), +rnd(0, 6.2).toFixed(2)]); }
    const offLogs = (y, m) => p.G.every(g => Math.abs(g[1] - y) >= m);
    p.R.push([int(p.s[0] + rnd(-9, 9)), int(rnd(448, 474)), int(rnd(19, 24))]); if (!offLogs(p.R[0][1], p.R[0][2] + 30)) continue; // right in front of the bow: straight on is never the way
    for (let i = 0; i < 700 && p.R.length < P.rocks; i++) {
      const r = int(rnd(13, 26)), x = int(rnd(24, 336)), y = int(rnd(92, 500)), l = x - r - 23, q = 337 - x - r; if (!offLogs(y, r + 32) || dist(x, y, p.s[0], PO.Y1) < r + 62 || dist(x, y, p.d, PO.Y0) < r + 62 || l > 3 && l < 38 || q > 3 && q < 38) continue;
      const near = p.R.map(o => dist(x, y, o[0], o[1]) - r - o[2]); if (near.every(d => d >= 40) || p.R.length > 2 && near.filter(d => d < 40).length === 1 && near.some(d => d > -7 && d < 0) && R() < .5) p.R.push([x, y, r]);
    }
    if (p.R.length < P.rocks - 1) continue;
    const rows = mix([...Array(P.ants).keys()], R); for (const k of rows) { let i = 0, h = 390 / P.ants; for (; i < 90; i++) { const x = int(rnd(44, 316)), y = int(rnd(96 + k * h, 96 + (k + 1) * h)); if (p.R.every(r => dist(x, y, r[0], r[1]) >= r[2] + 26) && offLogs(y, 40) && p.A.every(a => dist(x, y, ...a) >= 80) && dist(x, y, p.s[0], PO.Y1) >= 110 && dist(x, y, p.d, PO.Y0) >= 90 && (P.ants > 1 || Math.abs(x - (p.s[0] + p.d) / 2) > 60)) { p.A.push([x, y]); break; } } if (i > 89) { ok = false; break; } } if (!ok) continue;
    const w = route(p, open(p)); if (!w || w.len > 1500) continue; p.len = int(w.len);
    for (let i = 0; i < 500 && p.Q.length < P.ducks; i++) { const x = int(rnd(46, 314)), y = int(rnd(110, 440)), near = Math.min(...w.way.map(c => dist(x, y, ...c))); if (near < 74 || near > 125 || !p.R.every(r => dist(x, y, r[0], r[1]) >= r[2] + 24) || !offLogs(y, 46) || !p.A.every(a => dist(x, y, ...a) >= 78) || !p.Q.every(q => dist(x, y, ...q) >= 110)) continue; p.Q.push([x, y]); }
    if (p.Q.length < P.ducks) continue; return p;
  }
  return null; // hasn't happened in the test: deal() then tries again
}
export const night = (p, lv, lamps) => Math.round((30 + Math.max(0, 4 - lv) * 3 + p.len / PO.V * (3.4 - lv * .05) + p.A.length * 3 + p.G.length * 3 + p.Q.length * 4 + Math.min(lamps, 3) * 4) / 5) * 5; // seconds until the sun comes up

// ---- a game. D.stage: ready (the rules, or what happened: everybody says when), sail, end (home, sunk or sunrise, for a moment). D.turn: who steers, D.K: who has which lamp
const after = (S, k) => { const P = here(S); if (!P.length) return ''; const i = S.P.findIndex(p => p.k === k); for (let n = 1; n <= S.P.length; n++) { const p = S.P[(i + n) % S.P.length]; if (P.includes(p)) return p.k; } return P[0].k; };
const wait = S => { const D = S.D; D.stage = 'ready'; D.ok = {}; D.turn = after(S, D.turn || S.P.at(-1).k); S.due = Date.now() + NEXT; if (here(S).length < 2) hold(S); };
const hold = S => { S.D.hold = true; S.due = Date.now() + 10 * MIN; }; // fewer than two people: everything waits for ten minutes
function lamps(S) { // everybody but whoever steers gets a lamp, bottom to top, the next in line first
  const D = S.D, P = here(S).slice(0, 8), i = P.findIndex(p => p.k === D.turn), K = [...P.slice(i + 1), ...P.slice(0, i)].map(p => p.k); for (const p of P) p.in = true; if (K.join() !== (D.K || []).join()) { D.K = K; D.L = {}; }
}
function deal(S) { // a new pond, or the same again with a little more time
  const D = S.D, now = Date.now(); if (!(who(S, D.turn) || {}).on) D.turn = after(S, D.turn); D.K = null; lamps(S); if (D.why === 'home' || !D.p) { do D.p = pond(D.lv); while (!D.p); D.more = 0; } else D.more += 10;
  D.n++; D.stage = 'sail'; D.hold = false; D.ok = {}; D.why = ''; D.hp = 3; D.got = D.p.A.map(() => 0); D.L = {}; D.B = [D.p.s[0], PO.Y1 - 8, -Math.PI / 2, 0]; D.Q = D.p.Q.map(q => [...q, 0]); D.pull = 0; D.slip = 0; D.bump = 0;
  D.secs = night(D.p, D.lv, D.K.length) + D.more; D.t0 = now + SHOW; D.end = D.t0 + D.secs * 1000; D.at = now; S.due = D.end;
}
function done(S, why) { const D = S.D; D.stage = 'end'; D.how = why; D.t1 = Date.now(); D.spare = Math.max(0, Math.round((D.end - D.t1) / 1000)); D.L = {}; if (why !== 'home') D.boats--; S.due = D.t1 + 2800; }
function over(S, won) { const D = S.D; D.res = { won, ponds: won ? TOP : D.lv - 1 }; D.stage = 'over'; D.hold = false; S.phase = 'done'; S.win = ''; S.due = Date.now() + 10 * MIN; }
const go = S => { const P = here(S); if (S.D.stage === 'ready' && P.length > 1 && P.every(p => S.D.ok[p.k])) deal(S); }, num = (x, a, b) => Number.isFinite(x) && x >= a && x <= b, one = x => Math.round(x * 10) / 10;
const begin = (S, lv, n) => { for (const p of S.P) p.in = p.on; S.phase = 'play'; S.D = { lv, from: lv, boats: 3, n, why: 'new', turn: '' }; wait(S); };
export const moth = {
  start(S, o) { if (here(S).length < 2) return false; begin(S, [1, 6, 11].includes(+o) ? +o : 1, 0); },
  msg(S, p, m, api) {
    const D = S.D, now = Date.now(); if (S.phase === 'done' && m.op === 'more') { if (!D.res || D.res.won || here(S).length < 2) return; begin(S, D.lv, D.n); return true; } // the same level, with three new boats
    if (S.phase !== 'play' || m.n !== D.n) return;
    if (D.stage === 'ready') { if (m.op === 'ok' && !D.ok[p.k]) { D.ok[p.k] = 1; go(S); return true; } if (m.op === 'pass' && p.k === D.turn && here(S).length > 1) { D.turn = after(S, p.k); return true; } return; } // rather not steer: the next in line does
    if (D.stage !== 'sail' || D.hold || now < D.t0 - 300 || now > D.end + 300) return; const P = D.p;
    if (m.op === 'l') { // a lamp: where it shines, or off
      const i = D.K.indexOf(p.k); if (i < 0 || !num(m.x, 0, PO.W) || !num(m.y, 0, PO.H)) return; const [a, b] = reach(i, D.K.length), L = [one(m.x), one(Math.max(a, Math.min(b, m.y))), m.on ? 1 : 0, now]; D.L[p.k] = L; if (L[2] && dist(L[0], L[1], D.B[0], D.B[1]) < PO.M + 45) D.pull = now;
      return api.tell({ op: 'l', k: p.k, x: L[0], y: L[1], on: L[2] }, true);
    }
    if (p.k !== D.turn) return; const near = (x, y, r) => dist(D.B[0], D.B[1], x, y) <= r;
    if (m.op === 'b') { // the boat: where, which way, how fast, where the finger points, the ducks
      if (!num(m.x, 0, PO.W) || !num(m.y, 0, PO.H) || !num(m.h, -9, 9) || !num(m.v, 0, 99)) return; const step = dist(m.x, m.y, D.B[0], D.B[1]); if (now - D.pull < 2500) D.slip = 0; else D.slip += step; if (step > 34 + (now - D.at) * PO.V / 800 || D.slip > 60) return; // no faster than a moth, and never without a light
      D.B = [one(m.x), one(m.y), Math.round(m.h * 100) / 100, one(m.v)]; if (Array.isArray(m.q) && m.q.length === P.Q.length && m.q.every(q => Array.isArray(q) && num(q[0], 0, PO.W) && num(q[1], 0, PO.H))) D.Q = m.q.map(q => [one(q[0]), one(q[1]), q[2] ? 1 : 0]);
      D.at = now; api.tell({ op: 'b', t: num(m.t, now - 3000, now + 1000) ? m.t : now, x: D.B[0], y: D.B[1], h: D.B[2], v: D.B[3], q: D.Q, a: Array.isArray(m.a) && num(m.a[0], -99, 460) && num(m.a[1], -99, 700) ? [one(m.a[0]), one(m.a[1])] : 0 }, true); if (now - (D.kept || 0) > 2000) { D.kept = now; api.save(); } return;
    }
    if (m.op === 'got') { if (!Number.isInteger(m.i) || !P.A[m.i] || D.got[m.i] || !near(...P.A[m.i], PO.GOT + 14)) return; D.got[m.i] = 1; return true; }
    if (m.op === 'hit') { if (now - D.bump < 900) return; D.bump = now; if (--D.hp < 1) done(S, 'sunk'); return true; }
    if (m.op === 'home') { if (D.got.includes(0) || !near(P.d, PO.Y0, PO.DOCK + 16)) return; done(S, 'home'); return true; }
  },
  due(S) {
    const D = S.D; if (D.hold) return over(S, false); if (D.stage === 'sail') return done(S, 'dawn'); if (D.stage === 'ready') return here(S).length > 1 ? deal(S) : hold(S);
    if (D.how === 'home') { if (D.lv >= TOP) return over(S, true); D.lv++; } else if (D.boats < 1) return over(S, false); D.why = D.how; wait(S);
  },
  enough(S) { // somebody's phone is gone. The helm goes to the next, and the lamps are dealt out again
    const D = S.D; if (S.phase !== 'play' || D.hold) return; const P = here(S), helm = (who(S, D.turn) || {}).on;
    if (P.length > 1) { if (!helm && D.stage !== 'end') D.turn = after(S, D.turn); if (D.stage === 'sail') lamps(S); return go(S); } if (D.stage === 'sail') D.left = D.end - Math.max(D.t0, Date.now()); if (D.stage !== 'end') hold(S);
  },
  back(S) { // and here they are again, or somebody new: there's a lamp for them
    const D = S.D; if (S.phase !== 'play' || here(S).length < 2) return; if (!D.hold) { if (D.stage === 'sail') lamps(S); return; } D.hold = false; if (!(who(S, D.turn) || {}).on) D.turn = after(S, D.turn);
    if (D.stage === 'sail') { lamps(S); D.t0 = Date.now() + SHOW; D.end = D.t0 + Math.max(8000, D.left); D.at = Date.now(); S.due = D.end; } else { S.due = Date.now() + NEXT; go(S); }
  }
};
