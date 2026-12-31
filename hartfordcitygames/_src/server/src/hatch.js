// Hatch Night: a story for two ants. Tonight an egg hatches at the anthill, and they go to the big house for a blanket (the sewing table) and a sugar cube (the kitchen). Eight scenes in two chapters.
// Always two players, each with a job of their own: on the sewing table one spins threads and the other rolls buttons; in the kitchen there is only so much marshmallow to wear,
// and they can only give it to each other, never take it. So nobody can do it alone, and nobody can lose either: no clock, no lives. What happens in a scene is in hatchwalk.js, the same file on the phones.
// The table moves the scene and has the last word. A table stays for three days, so a pair can stop in the middle and carry on where they were.
import { STEP, TOP, CH, SCENES, fresh, act, step, calm } from './hatchwalk.js';
const human = p => !p.bot, who = (S, k) => S.P.find(p => p.k === k), here = S => S.P.filter(p => p.on && human(p)), DAY = 864e5, WON = 2700;
const both = S => S.D.K.every(k => (who(S, k) || {}).on), touch = S => { S.due = Date.now() + 3 * DAY; }, clockAt = W => Date.now() - W.q * STEP;
const ready = (S, why) => { const D = S.D; D.stage = 'ready'; D.why = why; D.ok = {}; D.W = null; D.hold = !both(S); touch(S); };
function deal(S) { const D = S.D; D.n++; D.stage = 'play'; D.why = ''; D.ok = {}; D.W = { ...fresh(D.sc), ack: [0, 0] }; D.t0 = clockAt(D.W); D.hold = !both(S); touch(S); }
const rest = new WeakMap(), still = W => { const m = rest.get(W); if (m === W.q) return true; if (!calm(W)) return false; rest.set(W, W.q); return true; }; // nothing moves: the table is quiet until somebody does something
function on(S, now) { // moves the scene up to this moment. -> true when it's over
  const D = S.D, W = D.W; if (S.phase !== 'play' || D.stage !== 'play' || D.hold) return false; let to = Math.floor((now - D.t0) / STEP); if (to <= W.q) return false; if (still(W)) { D.t0 = now - W.q * STEP; return false; }
  if (to - W.q > 90) { D.t0 = now - (W.q + 1) * STEP; to = W.q + 1; } // the table itself was gone for a while: nothing has moved meanwhile
  while (W.q < to && !W.won) step(W); if (!W.won) return false; D.stage = 'won'; D.t1 = now; touch(S); return true;
}
function next(S) { // the next scene, the next chapter, or home
  const D = S.D; if (D.sc >= TOP) { S.phase = 'done'; S.win = ''; D.stage = 'over'; D.res = { won: true }; S.due = Date.now() + 6e5; return; } D.sc++; if (CH.includes(D.sc)) ready(S, 'chapter'); else deal(S);
}
const news = (S, api) => api.tell({ op: 'w', n: S.D.n, W: S.D.W, t0: S.D.t0, now: Date.now() });
export const hatch = {
  stay: true, max: 2, up: () => [],
  start(S, o) { const P = here(S); if (P.length !== 2) return false; for (const p of S.P) p.in = true; S.phase = 'play'; S.D = { sc: SCENES[+o - 1] ? +o : 1, n: 0, K: P.map(p => p.k) }; ready(S, 'new'); },
  msg(S, p, m, api) {
    const D = S.D, i = D.K ? D.K.indexOf(p.k) : -1; if (S.phase !== 'play') return;
    if (m.op === 'sub') { // somebody else at the table takes the place of the one who isn't here
      const j = D.K.findIndex(k => !(who(S, k) || {}).on), q = i < 0 ? p : S.P.find(x => x.on && human(x) && !D.K.includes(x.k)); if (j < 0 || !q) return; const old = who(S, D.K[j]); if (old) old.in = false; D.K[j] = q.k; q.in = true; D.ok = {}; hatch.back(S); return true;
    }
    if (i < 0 || m.n !== D.n) return;
    if (D.stage === 'ready') { if (D.hold) return; if (m.op === 'swap') { D.K.reverse(); D.ok = {}; return true; } if (m.op === 'ok' && !D.ok[p.k]) { D.ok[p.k] = 1; if (D.K.every(k => D.ok[k])) deal(S); return true; } return; }
    if (D.stage !== 'play' || D.hold) return; if (m.op === 'redo') { deal(S); D.by = p.k; return true; }
    if (m.op === 'here') { if (Number.isFinite(m.x) && Number.isFinite(m.y)) api.tell({ op: 'here', n: D.n, k: p.k, x: Math.round(m.x), y: Math.round(m.y) }, true); return; }
    if (m.op !== 'do' || !Number.isInteger(m.i) || !m.c || typeof m.c !== 'object') return; const now = Date.now(); if (on(S, now)) return true; if (m.i <= D.W.ack[i]) return;
    D.W.ack[i] = m.i; act(D.W, i, m.c); rest.delete(D.W); news(S, api); if (now - (D.kept || 0) > 2000) { D.kept = now; touch(S); api.save(); }
  },
  busy(S) { const D = S.D; return !D.hold && (D.stage === 'won' || D.stage === 'play' && !still(D.W)); },
  tick(S, api) {
    const D = S.D, now = Date.now(); if (D.stage === 'won') { if (now < D.t1 + WON) return; next(S); return true; } if (on(S, now)) return true; news(S, api);
    if (now - (D.kept || 0) > 3000) { D.kept = now; touch(S); api.save(); }
  },
  due() {},
  enough(S) { const D = S.D; if (S.phase !== 'play' || both(S) || D.hold) return; on(S, Date.now()); D.hold = true; D.ok = {}; if (D.W) for (const a of D.W.A) { a.give = 0; a.x = null; } touch(S); }, // one of the two is gone: everything waits
  back(S) { const D = S.D; if (S.phase !== 'play' || !D.K || !both(S)) return; if (D.hold) { D.hold = false; if (D.W) { D.t0 = clockAt(D.W); rest.delete(D.W); } if (D.stage === 'won') D.t1 = Date.now(); touch(S); } }
};
