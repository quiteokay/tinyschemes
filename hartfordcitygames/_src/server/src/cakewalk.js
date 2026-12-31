// Cake Parade: the blankets and how the cake moves. The table and the phones run this same file (build.py puts it into party/cake.js),
// so a phone can show its own ants walking at once, and still everybody agrees on what the cake has touched: only the table decides that.
// The cake is a row of points with a straight, soft piece of cake between neighbours. Every point has its own ants and one player who leads them.
// A piece stretches a little and squashes a little. When it can't any more, the ants on its ends stop: nobody can pull the others along.
export const W = 360, R = 13, HOME = 116, STEP = 1000 / 30, SPEED = 3, TIP = 13, LINK = { 2: 110, 3: 76, 4: 62, 5: 55, 6: 50, 7: 46, 8: 43 }; // R: half as wide as the cake, SPEED: per step
export const LOOSE = [.7, 1.25], DIZZY = 24, SAFE = 60, BACK = 18; // after a bump, in steps: how long the ants see stars, how long nothing else can hit them, how far everything jumps back

// what lies on the blanket: [kind, x, y] for round things, [kind, x, y, x2, y2] for long ones and for things that roll to and fro, then how many steps that takes there and back.
// A spoon that spins: ['spin', x, y, half its length, steps for a full turn]
const ROUND = { cup: 24, plate: 54, puddle: 40, bowl: 38, berry: 13, muffin: 20, orange: 19 }, LONG = { fork: 7, knife: 7, bread: 15 };
export const LEVELS = [
  // breakfast: getting to know each other
  { H: 720, X: [['plate', 58, 470], ['plate', 302, 400], ['cup', 56, 250], ['berry', 318, 262], ['berry', 22, 372], ['muffin', 326, 520]] },
  { H: 780, X: [['fork', 8, 590, 168, 590], ['cup', 322, 570], ['knife', 352, 430, 192, 430], ['cup', 40, 440], ['fork', 8, 270, 150, 270], ['muffin', 316, 262]] },
  { H: 800, X: [['puddle', 172, 470], ['puddle', 206, 430], ['puddle', 160, 408], ['cup', 34, 560], ['muffin', 330, 330], ['plate', 62, 230], ['berry', 300, 560], ['berry', 226, 236]] },
  { H: 800, X: [['bread', 15, 590, 98, 590], ['bread', 345, 590, 262, 590], ['orange', 40, 430, 250, 430, 230], ['cup', 56, 270], ['plate', 296, 256]] },
  // lunch: corners, and things that move
  { H: 860, X: [['bread', 15, 630, 222, 630], ['bread', 345, 478, 138, 478], ['cup', 40, 380], ['plate', 180, 296], ['berry', 326, 380], ['muffin', 334, 220]] },
  { H: 820, X: [['cup', 26, 600], ['cup', 334, 600], ['spin', 180, 440, 104, 360], ['cup', 24, 440], ['bowl', 180, 236], ['berry', 30, 262], ['berry', 330, 262]] },
  { H: 860, X: [['fork', 8, 680, 222, 680], ['knife', 352, 570, 138, 570], ['fork', 8, 460, 222, 460], ['knife', 352, 350, 138, 350], ['cup', 60, 236], ['muffin', 320, 232]] },
  { H: 880, X: [['plate', 54, 660], ['plate', 306, 660], ['orange', 34, 530, 246, 530, 210], ['puddle', 180, 420], ['orange', 246, 310, 34, 310, 210], ['cup', 34, 420], ['cup', 326, 420], ['berry', 180, 216]] },
  // supper: everything at once
  { H: 960, X: [['bread', 15, 770, 240, 770], ['bread', 345, 650, 120, 650], ['bread', 15, 530, 240, 530], ['bread', 345, 410, 120, 410], ['cup', 250, 256], ['bowl', 70, 250]] },
  { H: 980, X: [['puddle', 40, 786], ['puddle', 322, 776], ['spin', 170, 612, 96, 300], ['muffin', 34, 520], ['bread', 15, 420, 150, 420], ['bread', 345, 420, 262, 420], ['orange', 50, 300, 220, 300, 180], ['berry', 336, 240]] },
  { H: 990, X: [['cup', 66, 800], ['cup', 180, 800], ['cup', 294, 800], ['cup', 9, 680], ['cup', 123, 680], ['cup', 237, 680], ['cup', 351, 680], ['cup', 66, 560], ['cup', 180, 560], ['cup', 294, 560], ['cup', 9, 440], ['cup', 123, 440], ['cup', 237, 440], ['cup', 351, 440], ['plate', 56, 300], ['plate', 304, 300], ['berry', 180, 206]] },
  { H: 1160, X: [['fork', 8, 960, 206, 960], ['cup', 320, 940], ['knife', 352, 830, 150, 830], ['orange', 40, 720, 206, 720, 180], ['bread', 15, 610, 226, 610], ['bread', 345, 480, 134, 480], ['spin', 214, 350, 84, 270], ['cup', 34, 370], ['plate', 60, 220], ['plate', 306, 212]] },
];
export const TOP = LEVELS.length;
export const slices = n => Math.round(((n - 1) * LINK[n] + 2 * R) / 13.5); // on a whole cake

const hyp = Math.hypot, mid = (v, a, b) => Math.max(a, Math.min(b, v));
export function things(lv, n) { // a level's things as [kind, x1, y1, x2, y2, radius, steps]. With steps, they move; slower for a longer cake, which needs longer to get past
  const slow = v => v ? Math.round(v * (.8 + n * .1)) : 0; return LEVELS[lv - 1].X.map(o => o[0] === 'spin' ? ['spin', o[1], o[2], o[3], 0, 7, slow(o[4])] : LONG[o[0]] ? [o[0], o[1], o[2], o[3], o[4], LONG[o[0]], 0] : [o[0], o[1], o[2], o[3] ?? o[1], o[4] ?? o[2], ROUND[o[0]], slow(o[5])]);
}
export function at(o, q) { // where a thing is at step q: [x1, y1, x2, y2]
  if (!o[6]) return [o[1], o[2], o[3], o[4]];
  if (o[0] === 'spin') { const a = q / o[6] * Math.PI * 2, c = Math.cos(a) * o[3], s = Math.sin(a) * o[3]; return [o[1] - c, o[2] - s, o[1] + c, o[2] + s]; }
  const k = (1 - Math.cos(q / o[6] * Math.PI * 2)) / 2, x = o[1] + (o[3] - o[1]) * k, y = o[2] + (o[4] - o[2]) * k; return [x, y, x, y];
}
function near(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? mid(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0; return [hyp(px - ax - t * dx, py - ay - t * dy), t]; }
export function gap(ax, ay, bx, by, cx, cy, dx, dy) { // between two lines: [how far apart, how far along the first one that is]
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (d) { const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return [0, t]; }
  const a = near(ax, ay, cx, cy, dx, dy), b = near(bx, by, cx, cy, dx, dy), c = near(cx, cy, ax, ay, bx, by), e = near(dx, dy, ax, ay, bx, by); let r = [a[0], 0]; if (b[0] < r[0]) r = [b[0], 1]; if (c[0] < r[0]) r = c; if (e[0] < r[0]) r = e; return r;
}
// how much room one piece of cake has: [distance to the nearest thing, which one, how far along the piece]. move: look at the things that move, or at those that don't
export function room(X, q, ax, ay, bx, by, move) {
  let best = [1e9, -1, 0]; for (let i = 0; i < X.length; i++) { const o = X[i]; if (!o[6] === !!move) continue; const c = at(o, q), g = gap(ax, ay, bx, by, c[0], c[1], c[2], c[3]), d = g[0] - o[5] - R; if (d < best[0]) best = [d, i, g[1]]; } return best;
}

export function lay(n, lv) { // where a cake begins: straight across the bottom of the blanket
  const P = [], l = LINK[n], y = LEVELS[lv - 1].H - 62; for (let i = 0; i < n; i++) P.push([W / 2 + (i - (n - 1) / 2) * l * (lv % 2 ? 1 : -1), y]); return P;
}
// one step. s: {q: step, P: points, T: where each one's ants are headed, or null, F: dizzy until this step, M: safe from moving things until this one}. -> null, or what the cake has bumped into: {o: thing, u: how far along the cake}
export function walk(s, X) {
  s.q++; const P = s.P, n = P.length, lo = LINK[n] * LOOSE[0], hi = LINK[n] * LOOSE[1]; let hit = null; if (s.q <= s.F) return null;
  const tight = (i, x, y) => { let a = [1e9]; for (const j of [i - 1, i]) if (j >= 0 && j < n - 1) { const e = j === i ? P[i + 1] : P[i - 1], r = j === i ? room(X, s.q, x, y, e[0], e[1]) : room(X, s.q, e[0], e[1], x, y); if (r[0] < a[0]) a = [r[0], r[1], j + r[2]]; } return a; };
  const fits = (i, x, y) => [i - 1, i + 1].every(j => { if (j < 0 || j >= n) return true; const d = hyp(x - P[j][0], y - P[j][1]); return d > lo - .05 && d < hi + .05; });
  for (let i = 0; i < n; i++) {
    const t = s.T[i]; if (!t) continue; const [x, y] = P[i], far = hyp(t[0] - x, t[1] - y); if (far < .5) continue;
    const v = Math.min(SPEED, far * .4); let a = x + (t[0] - x) / far * v, b = y + (t[1] - y) / far * v;
    for (let k = 0; k < 4; k++) { for (const j of [i - 1, i + 1]) if (j >= 0 && j < n) { const dx = a - P[j][0], dy = b - P[j][1], d = hyp(dx, dy) || 1, w = mid(d, lo, hi); if (w !== d) { a = P[j][0] + dx / d * w; b = P[j][1] + dy / d * w; } } a = mid(a, R + 3, W - R - 3); b = mid(b, R + 10, 1e4); } // the cake holds them back, and they stay on the blanket
    if (!fits(i, a, b) || hyp(t[0] - a, t[1] - b) > far - .02) continue;
    const now = tight(i, x, y); let then = tight(i, a, b); if (then[0] < TIP && then[0] < now[0]) { const k = mid(then[0] / TIP, .25, 1); a = x + (a - x) * k; b = y + (b - y) * k; then = tight(i, a, b); } // close to something they tiptoe
    if (then[0] <= 0 && then[0] < now[0]) { hit = hit || { o: then[1], u: then[2] }; continue; } P[i] = [a, b];
  }
  if (!hit && s.q >= s.M) for (let j = 0; j < n - 1; j++) { const r = room(X, s.q, P[j][0], P[j][1], P[j + 1][0], P[j + 1][1], true); if (r[0] <= 0) { hit = { o: r[1], u: j + r[2] }; break; } }
  return hit;
}
export const home = s => s.P.every(p => p[1] <= HOME);
