// The rules of Go, for the table (go.js) and for every phone: build.py puts this file into the page too (party/go.js, party/goschool.js).
// A board is a row of n × n numbers: 0 empty, 1 black, 2 white. Points count from the top left, row by row.
// The rules: no suicide, no position twice (superko), area scoring (stones and what they surround), and a bonus for White, who starts second.
const NB = {};
export function near(n) { // the points next to each point
  if (!NB[n]) { NB[n] = []; for (let i = 0; i < n * n; i++) { const x = i % n, a = []; if (i >= n) a.push(i - n); if (x) a.push(i - 1); if (x < n - 1) a.push(i + 1); if (i < n * n - n) a.push(i + n); NB[n].push(a); } } return NB[n];
}
export const KOMI = h => h ? .5 : 7.5; // with a head start for Black, only enough that there's no tie
export const HMAX = n => n < 13 ? 5 : 9;
export function stars(n) { // the dots on the board: corners, sides, and the middle
  const a = n < 13 ? 2 : 3, m = (n - 1) / 2, z = n - 1 - a, p = (x, y) => y * n + x; if (n < 9) return []; return n < 13 ? [p(a, a), p(z, a), p(a, z), p(z, z), p(m, m)] : [p(a, a), p(z, a), p(a, z), p(z, z), p(m, m), p(a, m), p(z, m), p(m, a), p(m, z)];
}
export function ahead(n, h) { // where the stones of a head start go
  const a = n < 13 ? 2 : 3, m = (n - 1) / 2, z = n - 1 - a, p = (x, y) => y * n + x; if (h < 2) return []; const C = [p(z, a), p(a, z), p(z, z), p(a, a)], S = [p(a, m), p(z, m), p(m, a), p(m, z)], M = p(m, m);
  return h < 5 ? C.slice(0, h) : h === 5 ? C.concat(M) : h === 6 ? C.concat(S.slice(0, 2)) : h === 7 ? C.concat(S.slice(0, 2), M) : h === 8 ? C.concat(S) : C.concat(S, M);
}
export function group(B, n, i) { // the stones connected with the one on i, and the open points next to them
  const N = near(n), c = B[i], s = [i], l = [], seen = {}; seen[i] = 1; for (let q = 0; q < s.length; q++) for (const j of N[s[q]]) { if (seen[j]) continue; if (B[j] === c) { seen[j] = 1; s.push(j); } else if (!B[j]) { seen[j] = 1; l.push(j); } } return { s, l };
}
export function put(B, n, i, c) { // a stone of color c on i -> { B: the new board, took: the stones it captures }. null if it can't be there
  if (B[i]) return null; const R = B.slice(), took = []; R[i] = c; for (const j of near(n)[i]) if (R[j] === 3 - c) { const g = group(R, n, j); if (!g.l.length) for (const k of g.s) { R[k] = 0; took.push(k); } } if (!took.length && !group(R, n, i).l.length) return null; return { B: R, took };
}
// the whole game from its list of moves (-1: passed): the board, every position so far, how many stones each color has taken, whose move it is
export function replay(n, h, M) {
  let B = Array(n * n).fill(0), c = 1; ahead(n, h).forEach(i => { B[i] = 1; }); if (h > 1) c = 2; const seen = new Set([B.join('')]), took = [0, 0, 0]; let last = []; for (const i of M) { last = []; if (i >= 0) { const r = put(B, n, i, c); if (!r) return null; B = r.B; took[c] += r.took.length; last = r.took; seen.add(B.join('')); } c = 3 - c; } return { B, seen, took, c, last };
}
export function why(B, n, i, c, seen) { // why a stone can't go there: 'full', 'self' (no open point), 'ko' (the same board again). '' if it can
  if (B[i]) return 'full'; const r = put(B, n, i, c); return !r ? 'self' : seen && seen.has(r.B.join('')) ? 'ko' : '';
}
// who owns what. dead: stones that count as taken. -> own: 1, 2 or 0 (nobody's) for each point, s: stones, t: surrounded points (for [nobody, black, white])
export function area(B, n, dead) {
  const N = near(n), R = B.slice(), own = R.map(() => 0), s = [0, 0, 0], t = [0, 0, 0], seen = {}; (dead || []).forEach(i => { R[i] = 0; });
  for (let i = 0; i < R.length; i++) { if (R[i]) { own[i] = R[i]; s[R[i]]++; continue; } if (seen[i]) continue; const q = [i]; let who = 0; seen[i] = 1; for (let k = 0; k < q.length; k++) for (const j of N[q[k]]) if (R[j]) who |= R[j]; else if (!seen[j]) { seen[j] = 1; q.push(j); } if (who === 3) who = 0; t[who] += q.length; q.forEach(j => { own[j] = who; }); }
  return { own, s, t };
}
// are all borders closed? -> how many points are left between two walls, nobody's so far. -1 if there's an open border, or hardly anything on the board yet
export function closed(B, n) { const N = near(n), seen = {}; let b = 0, w = 0, mid = 0; for (let i = 0; i < B.length; i++) { if (B[i] === 1) b++; if (B[i] === 2) w++; if (B[i] || seen[i]) continue; const q = [i]; let who = 0; seen[i] = 1; for (let k = 0; k < q.length; k++) for (const j of N[q[k]]) if (B[j]) who |= B[j]; else if (!seen[j]) { seen[j] = 1; q.push(j); } if (who === 3) { if (q.length > 2) return -1; mid += q.length; } } return b >= n && w >= n ? mid : -1; }
