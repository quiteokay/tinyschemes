// For the tests of Cake Parade: finds a way home for a team of n on a level, as a list of moments: where everybody's ants stand. Nobody plays with this, it only proves that a level can be won.
import * as C from './src/cakewalk.js';
const D = 4, hyp = Math.hypot;
// a line from the start to the anthill that keeps away from things, for somebody's ants alone
function line(n, lv, wide, side, shy) { // shy: how much it minds things that move
  const X = C.things(lv, n), H = C.LEVELS[lv - 1].H, G = 6, nx = C.W / G + 1, ny = Math.ceil(H / G) + 1, free = [], busy = [], M = X.filter(o => o[6]); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = i * G, y = j * G; free.push(Math.min(C.room(X, 0, x, y, x, y)[0], x - 3, C.W - 3 - x)); let b = 0; for (const o of M) for (let q = 0; q < 24; q++) if (C.room([o], q / 24 * o[6], x, y, x, y, true)[0] < 16) b++; busy.push(b / 24); } // busy: how often something rolls or spins by
  const P = C.lay(n, lv); if (side) P.reverse(); const [sx, sy] = P[0], from = Math.round(sy / G) * nx + Math.round(sx / G), dist = new Float64Array(nx * ny).fill(1e9), prev = new Int32Array(nx * ny).fill(-1), Q = [[0, from]]; dist[from] = 0; let end = -1;
  while (Q.length) { // the shortest way, where being close to something counts as longer
    let b = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[b][0]) b = i; const [d, c] = Q[b]; Q[b] = Q[Q.length - 1]; Q.pop(); if (d > dist[c]) continue; const x = c % nx, y = c / nx | 0; if (y * G <= 96) { end = c; break; }
    for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const a = x + u, e = y + v, k = e * nx + a; if (!u && !v || a < 0 || e < 0 || a >= nx || e >= ny || free[k] < 1) continue; const w = d + hyp(u, v) * (1 + 14 * Math.max(0, 1 - free[k] / wide) ** 2 + shy * busy[k]); if (w < dist[k]) { dist[k] = w; prev[k] = c; Q.push([w, k]); } }
  } if (end < 0) return null; let L = []; for (let c = end; c >= 0; c = prev[c]) L.push([c % nx * G, (c / nx | 0) * G]); L.reverse(); L[0] = [sx, sy]; const hot = p => shy ? busy[Math.round(p[1] / G) * nx + Math.round(p[0] / G)] : 0;
  for (let r = 0; r < 14; r++) for (let i = 1; i < L.length - 1; i++) { const a = [(L[i - 1][0] + L[i][0] * 2 + L[i + 1][0]) / 4, (L[i - 1][1] + L[i][1] * 2 + L[i + 1][1]) / 4]; if (hot(a) <= hot(L[i]) + .01 && C.room(X, 0, ...a, ...a)[0] > Math.min(wide, C.room(X, 0, ...L[i], ...L[i])[0] - .01)) L[i] = a; } // rounder
  const [ex] = L[L.length - 1], far = ex < C.W / 2 ? 330 : 30, turn = C.W - far; L = [...P.slice(1).reverse(), ...L, [ex, 88], [far, 88], [far, 34], ...(n > 3 ? [[turn, 34], [turn, 88], [C.W / 2, 60]] : [])]; // the row before, and a way to stand in the anthill after
  const S = [L[0]]; let rest = 0; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], l = hyp(b[0] - a[0], b[1] - a[1]); let t = D - rest; for (; t <= l; t += D) S.push([a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l]); rest = l - (t - D); } return S;
}
// two neighbours on that line: who goes when, so that the cake between them has as much room as it can. Widest way through a grid of (front, back)
function pairs(S, X, l, a0) {
  const N = S.length, lo = l * C.LOOSE[0] + 1.5, hi = l * C.LOOSE[1] - 1.5, b0 = a0 - Math.round(l / D), wid = Math.ceil(hi * 1.9 / D), val = (a, b) => { const d = hyp(S[a][0] - S[b][0], S[a][1] - S[b][1]); return d < lo || d > hi ? -1 : Math.min(40, C.room(X, 0, ...S[a], ...S[b])[0]); };
  const best = new Map(), key = (a, b) => a * 4096 + b; best.set(key(a0, b0), [val(a0, b0), null]); let last = null;
  for (let a = a0; a < N; a++) for (let b = Math.max(b0, a - wid * 2); b < a; b++) { if (a === a0 && b === b0) continue; const v = val(a, b); if (v < 0) continue; let m = null; for (const [u, w] of [[a - 1, b - 1], [a - 1, b], [a, b - 1]]) { const o = best.get(key(u, w)); if (o && (!m || o[0] > m[0])) m = [o[0], key(u, w)]; } if (m) { best.set(key(a, b), [Math.min(m[0], v), m[1]]); if (a === N - 1 && (!last || best.get(key(a, b))[0] > best.get(last)[0])) last = key(a, b); } }
  if (!last) return null; const W = []; for (let k = last; k; k = best.get(k)[1]) W.push([k / 4096 | 0, k % 4096]); return { way: W.reverse(), room: best.get(last)[0] };
}
export function* plans(n, lv) { // one way after the other, tight ones last: {room: how much room there is at the tightest place, F: [[x, y] for everybody, moment by moment]}
  const all = C.things(lv, n), X = all.filter(o => !o[6]), l = C.LINK[n], tight = [];
  for (const shy of all.length > X.length ? [90, 25, 8] : [0]) for (const wide of [40, 60, 26, 14]) for (const side of [0, 1]) { const S = line(n, lv, wide, side, shy), p = S && pairs(S, X, l, Math.round(l / D)); if (p && p.room > 14) yield steps(n, { ...p, S, side }); else if (p) tight.push({ ...p, S, side }); }
  for (const t of tight.sort((a, b) => b.room - a.room)) yield steps(n, t);
}
export const plan = (n, lv) => plans(n, lv).next().value;
function steps(n, top) {
  const { way, S, side } = top, l0 = Math.round(C.LINK[n] / D); // everybody follows the one before them in the same way
  const K = Array.from({ length: n - 1 }, (_, i) => 0), s = Array.from({ length: n }, (_, i) => (n - 1 - i) * l0), F = [s.slice()];
  // pair i is (node i, node i + 1). Before a node has reached the beginning of the way, the row is still straight
  const follow = i => { if (i >= n - 1) return; while (true) { const [a, b] = way[K[i]]; if (s[i] < way[0][0]) { if (s[i + 1] !== s[i] - l0) { s[i + 1] = s[i] - l0; F.push(s.slice()); follow(i + 1); } return; } if (b !== s[i + 1] && b >= s[i + 1]) { const g = s[i + 1]; for (let q = g + 1; q <= b; q++) { s[i + 1] = q; F.push(s.slice()); follow(i + 1); } } const nx = way[K[i] + 1]; if (nx && nx[0] <= s[i]) K[i]++; else return; } };
  s.forEach((x, i) => { if (i < n - 1) while (way[K[i] + 1] && way[K[i] + 1][0] <= s[i]) K[i]++; });
  for (let a = s[0]; a < S.length; a++) { s[0] = a; F.push(s.slice()); follow(0); if (s.every(k => S[k][1] <= C.HOME - 3)) break; }
  return { room: top.room, F: F.map(f => { const p = f.map(k => S[Math.max(0, k)]); return side ? p.reverse() : p; }) };
}
// a perfectly drilled team: every 4 steps it says where everybody's ants should go next. It waits, or steps back, when something that moves would hit the cake
export function crew(n, lv, p = plan(n, lv)) {
  const X = C.things(lv, n), moving = X.some(o => o[6]), G = [p.F[0]]; let was = p.F[0], len = Array(n).fill(0); for (const f of p.F) { const l = len.map((v, i) => v + hyp(f[i][0] - was[i][0], f[i][1] - was[i][1])); if (Math.max(...l) > 8) { G.push(was); len = f.map((c, i) => hyp(c[0] - was[i][0], c[1] - was[i][1])); } else len = l; was = f; } G.push(was);
  let g = 0, todo = []; const safe = (k, q) => { for (let j = 0; j < n - 1; j++) if (C.room(X, q, ...G[k][j], ...G[k][j + 1], true)[0] < 6) return false; return true; };
  const ahead = q => { // the next moves, up to 16 seconds: as far as one can get without being hit
    let L = new Map([[g, null]]); const T = [L]; for (let t = 1; t <= 120; t++) { const N = new Map(); for (const k of [...L.keys()].sort((a, b) => b - a)) for (const d of [1, 0, -1]) { const e = Math.max(0, Math.min(G.length - 1, k + d)); if (!N.has(e) && safe(e, q + t * 4)) N.set(e, k); } if (!N.size) break; T.push(N); L = N; }
    let e = Math.max(...L.keys()); const out = []; for (let t = T.length - 1; t > 0; t--) { out.push(e); e = T[t].get(e); } return out.reverse();
  };
  return { G, get g() { return g; }, next(q, P) { if (P.some((c, i) => hyp(c[0] - G[g][i][0], c[1] - G[g][i][1]) > 4) && (!moving || !todo.length || safe(g, q + 4))) return todo = [], G[g]; if (!moving) g = Math.min(G.length - 1, g + 1); else { if (!todo.length) todo = ahead(q).slice(0, 12); g = todo.length ? todo.shift() : g; } return G[g]; } };
}
