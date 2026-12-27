// Computer players for the beta games. They live at the table, on the server, so every phone sees the same ones doing the same things.
// Levels: 0 easy, 1 medium, 2 hard. A computer player is an ordinary entry in S.P with bot: level + 1
const CAST = [['Grandma', 'gma'], null, ['Grandpa', 'gpa']], PETS = [['Fox', 'fox'], ['Bear', 'bear'], ['Owl', 'owl'], ['Penguin', 'penguin'], ['Moose', 'moose'], ['Panda', 'panda'], ['Raccoon', 'raccoon'], ['Koala', 'koala'], ['Frog', 'frog'], ['Cat', 'cat']];
export const human = p => !p.bot, here = p => p.on && !p.bot, rnd = (a, b) => a + Math.random() * (b - a), wide = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1; // wide: -1 to 1, mostly near 0
export function newBot(P, lv) {
  if (![0, 1, 2].includes(lv)) return null; const used = a => P.some(p => p.a === a); let c = CAST[lv]; if (!c || used(c[1])) c = PETS.find(x => !used(x[1])); if (!c) return null;
  let n = 1; while (P.some(p => p.k === 'cpu' + n)) n++; return { k: 'cpu' + n, name: c[0], a: c[1], bot: lv + 1, on: true, in: false, w: 0 };
}

// ---- Tram Dash. The same traffic as on the phones (tram/index.html, LANES): a test compares the two
export const LANES = [[1, 'river', 3, 3, -.9, 12], [2, 'river', 4, 2, 1.3, 13], [3, 'river', 2, 3, -1.2, 12], [4, 'river', 3, 3, .95, 13.5], [6, 'road', 3, 2, 1, 15], [7, 'road', 1, 3, -2, 12], [8, 'road', 3, 2, -1.25, 14], [9, 'road', 1, 3, 1.6, 12]].map(([row, type, len, n, v, L]) => ({ row, type, len, n, v, L }));
const AT = {}; for (const l of LANES) AT[l.row] = l; const mod = (a, n) => ((a % n) + n) % n;
export const mulOf = lv => 1 + (Math.min(lv, 8) - 1) * .18, STARTS = [4, 3, 5, 2, 6, 1, 7, 0];
export function hit(row, x, t, mul, m = 0) { // would something happen to a player here at this moment? m: how much room to leave
  const l = AT[row]; if (!l) return false; let on = false;
  for (let i = 0; i < l.n; i++) { const a = mod(i * l.L / l.n + l.v * mul * t + row * 1.7, l.L) - l.len; if (l.type === 'road') { if (x + .82 + m > a + .08 && x + .18 - m < a + l.len - .08) return true; } else if (x + .5 > a + .05 + m && x + .5 < a + l.len - .05 - m) on = true; }
  return l.type === 'river' && (!on || x < -.5 + m || x > 8.5 - m);
}
// the shortest pause between hops (seconds), how long they rest at the start and halfway, and how often they hop without looking
export const RACER = [{ wait: [.38, .5], rest: [3, 6.5], slip: .075 }, { wait: [.3, .4], rest: [1.4, 3.6], slip: .04 }, { wait: [.2, .3], rest: [.6, 1.9], slip: .015 }], HOP = .12;
export const racer = (x, t, lv) => ({ x, r: 10, at: t, go: t + rnd(...RACER[lv].rest), plan: null });
// the quickest safe way from here to a free square: tries every moment and direction, soonest arrival first
export function route(x0, r0, t0, first, mul, wait, rest, free) {
  const D = .1, Q = [[{ x: x0, r: r0, t: t0, up: null, w: first }]], seen = new Set();
  for (let q = 0; q < 170; q++) for (const s of Q[q] || []) {
    const key = s.r + ',' + Math.round(s.x * 2) + ',' + Math.round(s.t * 5); if (seen.has(key)) continue; seen.add(key); const l = AT[s.r], v = l && l.type === 'river' ? l.v * mul : 0;
    for (let d = l ? 0 : s.w; d < (l ? 3 : s.w + 4); d += D) {
      const t = s.t + d, x = s.x + v * d; if (l && hit(s.r, x, t, mul, d || s.up ? .07 : 0)) break; if (d < s.w - .001) continue;
      if (s.r === 1) { const c = free.find(f => Math.abs(x - f * 2) < .45); if (c !== undefined) { const P = [{ goal: c, t }]; for (let n = s; n.up; n = n.up) P.unshift({ x: n.x, r: n.r, t: n.t - HOP }); return P; } }
      for (const [dx, dr] of [[0, -1], [1, 0], [-1, 0]]) { const r = s.r + dr; let nx = x + dx; if (r < 1 || nx < -.4 || nx > 8.4) continue; const m = AT[r]; if (!m || m.type === 'road') nx = Math.round(nx); if (hit(r, nx, t + HOP, mul, .07)) continue; const i = Math.round((t + HOP - t0) / D); (Q[i] ||= []).push({ x: nx, r, t: t + HOP, up: s, w: r === 5 && s.r === 6 ? rest : wait }); }
    }
  }
  return null;
}
// moves computer player b on to time t. -> null, or what to tell the phones: {op: 'm'|'x'|'goal', …}
export function drive(b, t, mul, lv, free, home) {
  if (b.dead) { if (t >= b.dead) { Object.assign(b, racer(home, t, lv)); delete b.dead; } return null; }
  if (t < b.at) return null; if (b.goal !== undefined) { const s = b.goal; delete b.goal; return { op: 'goal', s }; }
  const l = AT[b.r], v = l && l.type === 'river' ? l.v * mul : 0, x = b.x + v * (t - b.at), R = RACER[lv];
  if (hit(b.r, x, t, mul)) { b.dead = t + .9; b.plan = null; return { op: 'x', wet: l.type === 'river' }; } if (!free.length) return null;
  if (b.plan && b.plan.length && !free.includes(b.plan.at(-1).goal)) b.plan = null; // somebody else took that square: think again
  if (!b.plan) { if (t < (b.wait || 0)) return null; b.plan = route(x, b.r, t, Math.max(0, b.go - t), mul, rnd(...R.wait), rnd(...R.rest), free); if (!b.plan) { b.wait = t + .8; if (l && t > b.go && b.r > 1) b.plan = [{ x, r: b.r - 1, t }]; else return null; } b.slip = b.plan.findIndex(m => m.r && Math.random() < R.slip); b.i = 0; }
  const m = b.plan[0]; if (!m) { b.plan = null; return null; } const oops = b.i === b.slip && t >= b.go && m.t - t > .15 && b.r > 1; if (t < m.t && !oops) return null;
  if (m.goal !== undefined) { b.x = m.goal * 2; b.r = 0; b.at = t + HOP; b.goal = m.goal; b.plan = null; return null; }
  b.plan.shift(); b.i++; let nx = m.x, r = m.r; if (oops) { r = b.r - 1; nx = x; b.plan = null; } const q = AT[r]; if (!q || q.type === 'road') nx = Math.round(nx); else if (!oops) nx += q.v * mul * (t - m.t);
  b.x = nx; b.r = r; b.at = t + HOP; b.go = b.at + R.wait[0]; return { op: 'm', x: nx, r };
}

// ---- Sachertorte Stack: how far off they let go, in the kitchen's 360 (a perfect layer is within 4.4)
export const aim = (lv, n) => wide() * [30, 17, 10][lv] * (1 + n * [.05, .035, .025][lv]);
// ---- Ankeruhr Says: which figure they get wrong, or -1. The longer the parade, the sooner they lose the thread
export const slip = (lv, n) => Math.random() < 1 / (1 + Math.exp(([5, 8, 11.5][lv] - n) / .9)) ? Math.floor(n * Math.sqrt(Math.random())) : -1;
// ---- Spot the Difference: how long until they find the next one
export const look = (lv, found) => (rnd(...[[26, 60], [15, 38], [8, 22]][lv]) * (1 + found * .08)) * 1000;
