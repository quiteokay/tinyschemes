// Splash Brigade: the yards and the rules, straight on the code (no server needed): node splash.test.mjs [yards per level and team, 12 if left out]
// For every team size and level: a second, separate solver has to get the water to the pool with the team's pipes, and must fail as soon as anybody's pipes are missing
import A from 'node:assert'; import { splash as G, plan, yard, shortest, run, thru, TURNS, TOP, DX, DY, STEP } from './src/splash.js'; const ok = s => console.log('ok  ', s), N = +process.argv[2] || 12;

// can these pipes [straight, corner, cross] do it? Every route is tried, crossing itself where a cross lies. -> how many ways (stops at max), or -1 if it gave up
export function solve(y, have, max = 1, budget = 3e6) {
  const { W, H, a, b, X } = y, lie = {}, left = have.slice(); let n = 0, steps = 0;
  const dist = Array(W * H).fill(99); { let Q = [(H - 1) * W + b]; dist[Q[0]] = 0; while (Q.length) { const M = []; for (const c of Q) for (let d = 0; d < 4; d++) { const u = c % W + DX[d], v = (c / W | 0) + DY[d], e = v * W + u; if (u >= 0 && v >= 0 && u < W && v < H && X[e] === undefined && dist[e] === 99) { dist[e] = dist[c] + 1; M.push(e); } } Q = M; } }
  const go = (x, z, side) => {
    if (n >= max || ++steps > budget) return; if (z === H && x === b && side === 0) return void n++; if (x < 0 || z < 0 || x >= W || z >= H) return; const c = z * W + x; if (X[c] !== undefined) return;
    if (lie[c]) { if (lie[c] !== 2) return; const o = (side + 2) % 4; return go(x + DX[o], z + DY[o], side); } // over the cross, straight on
    let sum = left[0] + left[1] + left[2]; if (dist[c] + 1 > sum + 6 || !sum) return;
    for (let o = 0; o < 4; o++) if (o !== side) for (const t of o === (side + 2) % 4 ? [0, 2] : [1]) if (left[t]) { left[t]--; lie[c] = t || 9; go(x + DX[o], z + DY[o], (o + 2) % 4); delete lie[c]; left[t]++; }
  };
  go(a, 0, 0); return n || steps <= budget ? n : -1;
}
const count = T => [0, 1, 2].map(t => T.filter(x => x === t).length);

for (let t = 0; t < 3; t++) for (let r = 0; r < TURNS[t]; r++) { const open = [0, 1, 2, 3].filter(s => thru(t, r, s) >= 0); A.equal(open.length, t === 2 ? 4 : 2); for (const s of open) A.equal(thru(t, r, thru(t, r, s)), s); } ok('every pipe works in both directions');
let all = 0, gave = 0, slow = 0; for (let n = 2; n <= 8; n++) {
  const ways = []; for (let lv = 1; lv <= TOP; lv++) { const p = plan(n, lv); A(p.hand >= 3 && p.hand <= 6 && p.spare < p.hand && p.secs >= 50); let few = 0;
    for (let i = 0; i < N; i++) {
      const t0 = performance.now(); let y; while (!(y = yard(n, lv))); slow = Math.max(slow, performance.now() - t0); all++; A.equal(y.T.length, n * p.hand); A(y.way.every(([c]) => y.X[c] === undefined));
      // the way it was made with works: lay those pipes and let the water in
      const D = { ...y, Z: [] }, need = [0, 0, 0], seen = {}; for (const [c, s, o] of y.way) (seen[c] ||= []).push([s, o]); for (const c in seen) { const [s, o] = seen[c][0], t = seen[c].length > 1 ? 2 : s % 2 === o % 2 ? 0 : 1; need[t]++; let r = 0; while (thru(t, r, s) !== o) r++; D.Z.push({ t, at: +c, r }); } const f = run(D); A(f.ok); A.deepEqual(f.path, y.way); const h = count(y.T); A(h[1] >= need[1] && h[2] >= need[2] && h[0] + h[2] >= need[0] + need[2] && D.Z.length === p.len);
      // nobody can stay out of it: any way at all has more squares than the others have pipes. The second solver agrees, player by player
      A(shortest(y.W, y.H, y.a, y.b, y.X).length > (n - 1) * p.hand); const w = solve(y, h, 6, 4e5); if (w < 0) gave++; else A(w > 0); few += w === 1; for (let k = 0; k < n; k++) A.equal(solve(y, count(y.T.filter((_, j) => (j / p.hand | 0) !== k)), 1, 2e5) > 0, false);
    } ways.push(few); }
  ok(`${n} players: ${N * TOP} yards can be done, never without everybody. Only one way to do it, of ${N}, by level: ${ways.join(' ')}`);
} ok(`${all} yards; slowest to make ${slow.toFixed(0)} ms; the second solver gave up on ${gave}`);

// ---- a table, with a clock of our own
let T = 1e12; Date.now = () => T; const API = { say() {}, save() {}, tell: (o, n) => told.push([o, n]) }, told = [];
const table = n => ({ phase: 'lobby', D: {}, P: [...Array(n)].map((_, i) => ({ k: 'p' + i, name: 'P' + i, on: true, in: false, w: 0 })) }), P = (S, k) => S.P.find(p => p.k === k), say = (S, k, m) => G.msg(S, P(S, k), { n: S.D.n, ...m }, API);
const all1 = S => S.P.filter(p => p.on).forEach(p => say(S, p.k, { op: 'ok' })), wake = S => { T = Math.max(T, S.due); return G.due(S, API); }, begin = (n, o) => { const S = table(n); G.start(S, o); all1(S); T = S.D.t0; return S; };
const lose = S => { wake(S); wake(S); };
function route(D, k) { // one way to do it, as pipes to lay: found by trying
  const left = [0, 1, 2].map(t => D.Z.map((z, i) => i).filter(i => D.Z[i].t === t)), used = [], lie = {}; let steps = 0;
  const go = (x, y, s) => { if (++steps > 4e6) return false; if (y === D.H && x === D.b && s === 0) return true; if (x < 0 || y < 0 || x >= D.W || y >= D.H) return false; const c = y * D.W + x; if (D.X[c] !== undefined) return false; if (lie[c] !== undefined) { if (lie[c] !== 2) return false; const o = (s + 2) % 4; return go(x + DX[o], y + DY[o], s); } if (Math.abs(x - D.b) + D.H - 1 - y > D.Z.length - used.length) return false;
    for (const o of [2, 1, 3, 0]) if (o !== s) for (const t of o === (s + 2) % 4 ? [0, 2] : [1]) if (left[t].length) { const i = left[t].pop(); let r = 0; while (thru(t, r, s) !== o) r++; used.push([i, c, r]); lie[c] = t; if (go(x + DX[o], y + DY[o], (o + 2) % 4)) return true; delete lie[c]; used.pop(); left[t].push(i); } return false; };
  A(go(D.a, 0, 0)); return used;
}
{ const S = table(1); A.equal(G.start(S, '1'), false); A.equal(S.phase, 'lobby'); const Q = table(3); Q.P[1].on = Q.P[2].on = false; A.equal(G.start(Q, '1'), false); ok('nobody can start alone'); }
{ const S = table(3); G.start(S, '6'); A.equal(S.D.lv, 6); A.equal(S.D.stage, 'ready'); say(S, 'p0', { op: 'ok' }); say(S, 'p1', { op: 'ok' }); A.equal(S.D.stage, 'ready'); say(S, 'p2', { op: 'ok' }); A.equal(S.D.stage, 'lay'); A.equal(S.D.Z.length, 15); for (const p of S.P) A.equal(S.D.Z.filter(z => z.k === p.k).length, 5);
  const Q = table(2); G.start(Q, 'nonsense'); A.equal(Q.D.lv, 1); say(Q, 'p0', { op: 'ok' }); wake(Q); A.equal(Q.D.stage, 'lay'); ok('a level starts when everybody is ready, or after 45 seconds'); }
{ const S = begin(2, '1'), D = S.D, i = D.Z.findIndex(z => z.k === 'p0'), j = D.Z.findIndex(z => z.k === 'p1'), E = [...Array(D.W * D.H).keys()].filter(c => D.X[c] === undefined), wall = +Object.keys(D.X)[0]; T = D.t0 - 1000; A(!say(S, 'p0', { op: 'put', i, at: E[0], r: 0 })); T = D.t0;
  A(!say(S, 'p0', { op: 'put', i: j, at: E[0], r: 0 })); A.equal(D.Z[j].at, -1); say(S, 'p0', { op: 'put', i, at: wall, r: 0 }); A.equal(D.Z[i].at, -1); for (const bad of [{ i: 99 }, { i: -1 }, { at: -1 }, { at: 999 }, { at: 1.5 }, { r: 7 }, { r: -1 }, { n: 0 }]) { say(S, 'p0', { op: 'put', i, at: E[0], r: 0, ...bad }); A.equal(D.Z[i].at, -1); }
  A(say(S, 'p0', { op: 'put', i, at: E[0], r: 0 })); A.equal(D.Z[i].at, E[0]); say(S, 'p1', { op: 'put', i: j, at: E[0], r: 0 }); A.equal(D.Z[j].at, -1); A(!say(S, 'p1', { op: 'turn', i, r: 0 })); A(!say(S, 'p1', { op: 'back', i })); A(say(S, 'p0', { op: 'put', i, at: E[1], r: 0 })); A.equal(D.Z[i].at, E[1]); A(say(S, 'p0', { op: 'back', i })); A.equal(D.Z[i].at, -1); A(!say(S, 'p0', { op: 'turn', i, r: 0 }));
  say(S, 'p0', { op: 'point', at: 3 }); A.deepEqual(told.at(-1), [{ op: 'point', k: 'p0', at: 3 }, true]); ok('only your own pipes, only on free squares, one pipe a square'); }
{ // away: the others may use those pipes. Alone: everything waits, and goes on where it was
  const S = begin(3, '1'), D = S.D, j = D.Z.findIndex(z => z.k === 'p2'), c = [...Array(D.W * D.H).keys()].find(c => D.X[c] === undefined); T += 5000; P(S, 'p2').on = false; G.enough(S); A(!D.hold); A(say(S, 'p0', { op: 'put', i: j, at: c, r: 0 })); A.equal(D.Z[j].at, c); P(S, 'p2').on = true; G.back(S); A(!say(S, 'p0', { op: 'back', i: j })); A(say(S, 'p2', { op: 'back', i: j }));
  const left = D.end - T; P(S, 'p2').on = P(S, 'p1').on = false; G.enough(S); A(D.hold); A(!say(S, 'p0', { op: 'put', i: 0, at: c, r: 0 })); T += 9e4; P(S, 'p1').on = true; G.back(S); A(!D.hold); A.equal(D.end - D.t0, left); A.equal(S.due, D.end); P(S, 'p1').on = false; G.enough(S); wake(S); A.equal(S.phase, 'done'); A.equal(D.res.won, false); ok('an empty chair: pipes for everybody; alone: the clock stops, for ten minutes'); }
{ const S = begin(2, '1'), D = S.D, X = JSON.stringify([D.X, D.a, D.b, D.Z.map(z => z.t)]), secs = D.secs; say(S, 'p0', { op: 'put', i: D.Z.findIndex(z => z.k === 'p0'), at: [...Array(25).keys()].find(c => D.X[c] === undefined && c !== D.a), r: 0 }); wake(S); A.equal(D.stage, 'flow'); A.equal(D.flow.ok, false); A.equal(D.towels, 2); wake(S); A.equal(D.why, 'wet'); all1(S); A.equal(JSON.stringify([D.X, D.a, D.b, D.Z.map(z => z.t)]), X); A(D.Z.every(z => z.at < 0)); A.equal(D.secs, secs + 15); T = D.t0;
  lose(S); A.equal(D.towels, 1); S.P.push({ k: 'p2', name: 'P2', on: true, in: false, w: 0 }); all1(S); A.equal(D.Z.length, 12); A.equal(D.lv, 1); A(P(S, 'p2').in); T = D.t0; lose(S); A.equal(S.phase, 'done'); A.equal(S.win, ''); A.deepEqual(D.res, { won: false, pools: 0 }); A(say(S, 'p1', { op: 'more' })); A.equal(S.phase, 'play'); A.equal(S.D.towels, 3); A.equal(S.D.lv, 1); ok('three floods and it’s over: same yard with more time, a new one if the team changed, and another go at the level'); }
{ const S = begin(2, '1'), D = S.D; wake(S); wake(S); S.P[1].k = 'px'; S.P[1].on = true; all1(S); A(D.Z.every(z => ['p0', 'px'].includes(z.k))); A.equal(D.Z.filter(z => z.k === 'px').length, 4); ok('somebody new takes over the pipes of somebody who left'); }
for (const n of [2, 3, 4]) { const S = begin(n, '1'), seen = []; for (;;) { const D = S.D, R = route(D); A(new Set(R.map(([i]) => D.Z[i].k)).size === n, 'everybody has to help'); seen.push(D.lv); for (const [i, at, r] of R) { A.equal(D.stage, 'lay'); T += 100; A(say(S, D.Z[i].k, { op: 'put', i, at, r })); } A.equal(D.stage, 'flow'); A(D.flow.ok); wake(S); if (S.phase === 'done') break; A.equal(D.why, 'dry'); all1(S); T = D.t0; } A.equal(S.D.res.won, true); A.equal(S.D.res.pools, 15); A.equal(S.D.towels, 3); A.deepEqual(seen, [...Array(15).keys()].map(i => i + 1)); ok(`${n} players all the way through 15 levels`); }
console.log('ALL OK');
