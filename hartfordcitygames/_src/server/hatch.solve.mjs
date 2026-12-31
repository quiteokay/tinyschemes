// Looks at everything two players can do in a scene of Hatch Night, one thing after the other, by the real rules (src/hatchwalk.js). For the test: is there a way out from everywhere, and does it take both?
import * as H from './src/hatchwalk.js';
const Z = [0, .15, .25, .4, .5, .6, .75, .85, 1], N = (W, o) => H.node(o) || o.e.join('-') + o.t.toFixed(1);
export const key = W => JSON.stringify([W.A.map(a => N(W, a)), W.B.map(b => N(W, b)).sort(), W.T.map(t => t.a + t.b).sort(), H.scene(W).ch > 1 ? W.z.toFixed(2) : 0, W.X.up | 0, Math.round((W.X.off || 0) / 9), W.X.nut || 0, W.X.lace || 0, W.won]);
export function settle(W, max = 900) { for (let n = 0; n < max && !W.won; n++) { if (H.calm(W)) break; H.step(W); } return W; }
export function moves(W) {
  const s = H.scene(W), M = [], P = Object.keys(s.N).filter(n => !/^[bcdemgf]$|^f[lmr]$/.test(n) || s.B && s.B.includes(n)); for (const i of [0, 1]) for (const n of P) if (H.node(W.A[i]) !== n) M.push([i, { k: 'go', to: [n, n, 0] }]);
  if (s.ch === 1) { for (const [a, b] of s.L) M.push([0, { k: 'spin', a, b }], [0, { k: 'spin', a: b, b: a }]); W.B.forEach((b, j) => { M.push([0, { k: 'lift', b: j }]); for (const n of P) M.push([1, { k: 'roll', b: j, to: n }]); }); } else for (const z of s.X === 'scale' ? [0, .25, .5, .75, 1] : Z) if (Math.abs(z - W.z) > .02) M.push([z < W.z ? 0 : 1, { k: 'to', z }]);
  if (s.X === 'pull') M.push(['both']); if (s.X === 'scale') M.push([0, { k: 'nut' }], [1, { k: 'nut' }]); return M;
}
export function play(W0, [i, c]) { // -> the scene afterwards, or null if it can't be done
  const W = H.copy(W0); if (i === 'both') { const at = W.A.map(a => H.node(a)); if (!['gl', 'gr'].includes(at[0]) || !['gl', 'gr'].includes(at[1])) return null; H.act(W, 0, { k: 'pull', n: at[0] }); for (let n = 0; n < 20; n++) H.step(W); H.act(W, 1, { k: 'pull', n: at[1] }); return settle(W); }
  if (c.k === 'to') { const up = c.z > W.z; H.act(W, i, { k: 'give', on: 1 }); for (let n = 0; n < 400 && (up ? W.z < c.z : W.z > c.z); n++) H.step(W); H.act(W, i, { k: 'give', on: 0 }); return settle(W); }
  return H.act(W, i, c) ? settle(W) : null;
}
export function explore(sc, only) { // only: just this player does anything
  const S = [H.fresh(sc)], I = new Map([[key(S[0]), 0]]), next = [], how = [null]; for (let q = 0; q < S.length; q++) { next.push([]); if (S[q].won) continue; for (const m of moves(S[q])) { if (only !== undefined && m[0] !== only) continue; const W = play(S[q], m); if (!W) continue; const k = key(W); if (!I.has(k)) { I.set(k, S.length); S.push(W); how.push([q, m]); } next[q].push(I.get(k)); } if (S.length > 60000) throw new Error('too many'); }
  const good = new Uint8Array(S.length), back = S.map(() => []); next.forEach((L, q) => L.forEach(x => back[x].push(q))); const Q = []; S.forEach((W, q) => { if (W.won) { good[q] = 1; Q.push(q); } }); const wins = Q.length; while (Q.length) for (const p of back[Q.pop()]) if (!good[p]) { good[p] = 1; Q.push(p); }
  const w = S.findIndex(W => W.won), way = []; for (let q = w; q > 0; q = how[q][0]) way.unshift(how[q][1]); return { S, wins, stuck: S.filter((_, q) => !good[q]), way };
}
if (process.argv[1].endsWith('hatch.solve.mjs') && process.argv[2]) { const n = +process.argv[2], t = Date.now(), r = explore(n); console.log('scene', n, r.S.length, 'states, wins', r.wins, 'stuck', r.stuck.length, 'ms', Date.now() - t); for (const m of r.way) console.log('  ', m[0], JSON.stringify(m[1])); for (const W of r.stuck.slice(0, 4)) console.log('stuck', key(W)); for (const i of [0, 1]) console.log('only', i, explore(n, i).wins); }
