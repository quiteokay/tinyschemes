// Tiny plays Go: it tries thousands of quick games from here on and takes the move that wins most of them (Monte Carlo tree search). Runs on the phone of whoever plays against a computer, never on the server:
// build.py puts this file into the page (party/go.js). The same quick games tell which stones are lost at the end. Needs goban.js for nothing, it has a fast board of its own.
export function Quick(n) { // points of this board have a wall around them: (x + 1) + (y + 1) * W
  const W = n + 2, Z = W * W, col = new Int8Array(Z), head = new Int16Array(Z), next = new Int16Array(Z), lib = new Int16Array(Z), sum = new Int32Array(Z), sq = new Int32Array(Z), E = new Int16Array(n * n), at = new Int16Array(Z), A = [1, -1, W, -W], X = [W + 1, W - 1, -W - 1, 1 - W];
  const o = { n, W, Z, col, E, e: 0, ko: 0, took: 0, seed: 1 };
  o.to = i => (i % n) + 1 + ((i / n | 0) + 1) * W; o.from = p => (p % W) - 1 + ((p / W | 0) - 1) * n;
  const rnd = o.rnd = m => { let s = o.seed; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; o.seed = s; return ((s >>> 0) % m); };
  const add = p => { at[p] = o.e; E[o.e++] = p; }, del = p => { const q = E[--o.e]; E[at[p]] = q; at[q] = at[p]; };
  o.clear = () => { col.fill(3); o.e = 0; o.ko = 0; lib.fill(0); sum.fill(0); sq.fill(0); for (let y = 1; y <= n; y++) for (let x = 1; x <= n; x++) { const p = x + y * W; col[p] = 0; add(p); } };
  o.copy = b => { col.set(b.col); head.set(b.head); next.set(b.next); lib.set(b.lib); sum.set(b.sum); sq.set(b.sq); E.set(b.E); at.set(b.at); o.e = b.e; o.ko = b.ko; }; o.head = head; o.next = next; o.lib = lib; o.sum = sum; o.sq = sq; o.at = at;
  const open = (h, p) => { lib[h]++; sum[h] += p; sq[h] += p * p; }, shut = (h, p) => { lib[h]--; sum[h] -= p; sq[h] -= p * p; };
  const one = o.one = h => lib[h] * sq[h] === sum[h] * sum[h]; // a single open point left
  o.ok = (p, c) => { // may a stone go there?
    if (col[p] || p === o.ko) return false; for (let k = 0; k < 4; k++) if (!col[p + A[k]]) return true;
    for (let k = 0; k < 4; k++) { const q = p + A[k], x = col[q]; if (x === 3) continue; if (x === c ? !one(head[q]) : one(head[q])) return true; } return false;
  };
  o.eye = (p, c) => { for (let k = 0; k < 4; k++) { const x = col[p + A[k]]; if (x !== c && x !== 3) return false; } let bad = 0, edge = 0; for (let k = 0; k < 4; k++) { const x = col[p + X[k]]; if (x === 3) edge = 1; else if (x === 3 - c) bad++; } return bad + edge < 2; };
  const lift = h => { let p = h, m = 0; do { const x = next[p]; col[p] = 0; add(p); m++; p = x; } while (p !== h); do { const x = next[p]; for (let k = 0; k < 4; k++) { const q = p + A[k]; if (col[q] === 1 || col[q] === 2) open(head[q], p); } p = x; } while (p !== h); return m; };
  o.play = (p, c) => { // the move has to be allowed. -> how many stones it takes
    let closed = true; for (let k = 0; k < 4; k++) { const x = col[p + A[k]]; if (x !== 3 - c && x !== 3) closed = false; } o.ko = 0; del(p); col[p] = c; head[p] = p; next[p] = p; lib[p] = 0; sum[p] = 0; sq[p] = 0; let took = 0, one1 = 0;
    for (let k = 0; k < 4; k++) { const q = p + A[k], x = col[q]; if (!x) open(head[p], q); else if (x !== 3) shut(head[q], p); }
    for (let k = 0; k < 4; k++) { const q = p + A[k]; if (col[q] !== c) continue; let a = head[p], b = head[q]; if (a === b) continue; lib[a] += lib[b]; sum[a] += sum[b]; sq[a] += sq[b]; let r = b; do { head[r] = a; r = next[r]; } while (r !== b); const t = next[a]; next[a] = next[b]; next[b] = t; }
    for (let k = 0; k < 4; k++) { const q = p + A[k]; if (col[q] === 3 - c && lib[head[q]] === 0) { const m = lift(head[q]); took += m; if (m === 1) one1 = q; } } if (closed && took === 1) o.ko = one1; return took;
  };
  const save = (p, c) => { // after the other's stone on p: a group of ours with one open point left runs away or takes something, and a stone that can be taken is taken
    for (let k = 0; k < 4; k++) { const q = p + A[k]; if (col[q] === c && one(head[q])) { const h = head[q], l = sum[h] / lib[h]; let r = h; do { for (let j = 0; j < 4; j++) { const z = r + A[j]; if (col[z] === 3 - c && one(head[z])) { const y = sum[head[z]] / lib[head[z]]; if (o.ok(y, c)) return y; } } r = next[r]; } while (r !== h); if (o.ok(l, c)) { let free = 0; for (let j = 0; j < 4; j++) { const z = l + A[j]; if (!col[z]) free++; else if (col[z] === c && head[z] !== h && !one(head[z])) free += 2; } if (free > 1) return l; } } }
    if (col[p] === 3 - c && one(head[p])) { const l = sum[head[p]] / lib[head[p]]; if (o.ok(l, c)) return l; } return 0;
  };
  // plays on by chance until nobody has a sensible move. c: who starts, last: the move before. first: who was first on each point (for the tree)
  o.run = (c, last, first, mark) => { let pass = 0, m = 0; const max = n * n * 3; while (pass < 2 && m++ < max) { let p = last && rnd(8) ? save(last, c) : 0; if (!p && o.e) { let i = rnd(o.e), t = o.e; for (; t > 0; t--, i = i + 1 < o.e ? i + 1 : 0) { const q = E[i]; if (!o.eye(q, c) && o.ok(q, c)) { p = q; break; } } } if (p) { o.play(p, c); if (first && !first[p]) first[p] = c; pass = 0; } else { pass++; o.ko = 0; } last = p; c = 3 - c; } };
  o.owner = p => { if (col[p]) return col[p]; let w = 0; for (let k = 0; k < 4; k++) { const x = col[p + A[k]]; if (x !== 3) w |= x; } return w === 3 ? 0 : w; };
  o.load = B => { o.clear(); for (let i = 0; i < B.length; i++) if (B[i]) o.play(o.to(i), B[i]); o.ko = 0; }; // only boards that are allowed: every group has an open point
  return o;
}
const seedOf = B => { let h = 2166136261; for (const x of B) h = Math.imul(h ^ x + 1, 16777619); return h | 1; };
// how the quick games end: for each point -1 (always White's) to 1 (always Black's). A job: step(ms) works that long and says whether it's done
export function future(B, n, games) { const a = Quick(n), b = Quick(n), own = new Float32Array(n * n); a.load(B); b.seed = seedOf(B); let g = 0; return { own, step(ms) { const t = Date.now(); while (g < games) { b.copy(a); b.run(1 + g % 2, 0, null); for (let i = 0; i < own.length; i++) { const w = b.owner(b.to(i)); own[i] += w === 1 ? 1 : w === 2 ? -1 : 0; } g++; if (Date.now() - t >= ms) break; } if (g < games) return false; if (!this.done) { this.done = true; for (let i = 0; i < own.length; i++) own[i] /= games; } return true; } }; }
// the stones that are lost, from what future() says. group: from goban.js
export function lost(B, n, own, group) { const seen = {}, out = []; for (let i = 0; i < B.length; i++) { if (!B[i] || seen[i]) continue; const g = group(B, n, i).s, v = g.reduce((a, j) => a + own[j], 0) / g.length * (B[i] === 1 ? 1 : -1); g.forEach(j => { seen[j] = 1; if (v < -.15) out.push(j); }); } return out.sort((a, b) => a - b); }

// level 0 to 2: how many quick games, and how often it's careless
export const LEVEL = [{ games: 60, loose: .4, top: 7 }, { games: 1000, loose: 0, top: 1 }, { games: 18000, loose: 0, top: 1 }];
// think({ B, n, c, komi, ko, last, seen, lv, passed }) -> a job. When it's done, move is a point, or -1 to pass. seen: positions that may not come back, put, group, area: from goban.js, most: milliseconds it may think at most
export function think(o) {
  const n = o.n, L = LEVEL[o.lv], root = Quick(n), b = Quick(n), c0 = o.c; root.load(o.B); root.seed = b.seed = (seedOf(o.B) ^ (o.salt || 0)) | 1; if (o.last >= 0) root.lastp = root.to(o.last);
  const own = new Float32Array(b.Z), node = (p, c) => ({ p, c, v: 0, w: 0, rv: 0, rw: 0, k: null }); let g = 0; const top = node(0, 3 - c0), EQ = 400 * (n / 9); // c: who played p
  const first = new Int8Array(b.Z), line = p => { const x = p % b.W, y = p / b.W | 0; return Math.min(x, y, n + 1 - x, n + 1 - y); };
  const grow = (t, bd, c, allow) => { t.k = []; for (let i = 0; i < bd.e; i++) { const p = bd.E[i]; if (bd.eye(p, c) || !bd.ok(p, c) || allow && !allow(p)) continue; const k = node(p, c), l = line(p); let near = false; for (const d of [1, -1, b.W, -b.W, b.W + 1, b.W - 1, -b.W - 1, 1 - b.W]) if (bd.col[p + d] === 1 || bd.col[p + d] === 2) near = true; k.rv = 12; k.rw = 12 * (near ? .52 : l === 1 ? .2 : l === 2 ? .36 : .5); t.k.push(k); } t.k.push(node(-1, c)); t.k[t.k.length - 1].rv = 12; t.k[t.k.length - 1].rw = 1; for (let i = t.k.length - 1; i > 0; i--) { const j = b.rnd(i + 1), x = t.k[i]; t.k[i] = t.k[j]; t.k[j] = x; } };
  const free = p => { const i = root.from(p), r = o.put(o.B, n, i, c0); return !!r && !(o.seen && o.seen.has(r.B.join(''))); }; grow(top, root, c0, free);
  const path = []; function game() {
    b.copy(root); first.fill(0); path.length = 0; path.push(top); let t = top, c = c0, last = root.lastp || 0, pass = 0;
    while (t.k) { let best = null, bv = -1; for (const k of t.k) { if (k.p > 0 && !(k.p !== b.ko && !b.col[k.p])) continue; const be = Math.sqrt(EQ / (3 * k.v + EQ)), v = (1 - be) * (k.v ? k.w / k.v : .5) + be * k.rw / k.rv + .06 * Math.sqrt(Math.log(t.v + 1) / (k.v + 1)); if (v > bv) { bv = v; best = k; } } if (!best) break; t = best; path.push(t); if (t.p > 0) { if (!b.ok(t.p, c)) { t.v += 3; break; } b.play(t.p, c); if (!first[t.p]) first[t.p] = c; pass = 0; } else { b.ko = 0; pass++; } last = Math.max(0, t.p); c = 3 - c; if (pass === 2) break; if (!t.k && t.v >= 4) grow(t, b, c); else if (!t.k) break; }
    if (pass < 2) b.run(c, last, first); let s = -o.komi; for (let y = 1; y <= n; y++) for (let x = 1; x <= n; x++) { const p = x + y * b.W, w = b.owner(p); if (w === 1) { s++; own[p]++; } else if (w === 2) { s--; own[p]--; } }
    const r = .88 * (s > 0 ? 1 : 0) + .12 * (.5 + Math.max(-.5, Math.min(.5, s / (n * n)))); // mostly who wins, a little by how much: so it keeps trying when it's behind, and isn't lazy when it's ahead
    for (let i = 0; i < path.length; i++) { const t = path[i]; t.v++; t.w += t.c === 1 ? r : 1 - r; if (t.k) for (const k of t.k) if (k.p > 0 && first[k.p] === k.c) { k.rv++; k.rw += k.c === 1 ? r : 1 - r; } } g++;
  }
  function choose() { // the most visited move. Where everything is decided already, it passes instead
    const K = top.k.filter(k => k.p > 0).sort((x, y) => y.v - x.v), sure = p => Math.abs(own[p]) / g > .93, O = K.filter(k => !sure(k.p)); J.rate = top.v ? 1 - top.w / top.v : .5; // how likely it wins
    if (o.passed) { const B = o.B, d = lost(B, n, Array.from({ length: n * n }, (_, i) => own[b.to(i)] / g), o.group), a = o.area(B, n, d), s = a.s[1] + a.t[1] - a.s[2] - a.t[2] - o.komi; if ((c0 === 1 ? s > 0 : s < 0) && !a.t[0]) return -1; }
    if (!O.length || O[0].v < 2) return -1; let m = O[0]; if (L.loose && b.rnd(100) < L.loose * 100) { const T = O.slice(0, L.top).filter(k => k.v * 12 >= O[0].v); m = T[b.rnd(T.length)]; } return root.from(m.p);
  }
  let used = 0; const J = { games: () => g, step(ms) { const t = Date.now(), want = o.games || L.games; while (g < want && !(o.most && used > o.most && g > 50)) { game(); if (Date.now() - t >= ms) { used += Date.now() - t; return false; } } if (J.move === undefined) J.move = choose(); return true; } }; return J;
}
