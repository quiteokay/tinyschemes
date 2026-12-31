// Cake Parade: ants carry one long cake across a picnic blanket. Everybody leads the ants under their own part of it, and all of it has to get home,
// so nobody can do it alone. Every bump knocks off a slice. One team, 2 to 8 people, 12 blankets, three cakes: too many slices gone, and the next cake starts at the same blanket.
// The table moves the cake (cakewalk.js, 30 steps a second) and tells the phones ten times a second where it is. Phones only say where their ants should go.
import { STEP, DIZZY, SAFE, BACK, TOP, things, lay, walk, home, slices } from './cakewalk.js';
const human = p => !p.bot, here = S => S.P.filter(p => p.on && human(p)), who = (S, k) => S.P.find(p => p.k === k), MIN = 6e4, NEXT = 45e3, NAP = 4 * MIN;
export const STARTS = [1, 5, 9], CAKES = 3, enoughOf = (n, lv) => Math.ceil(slices(n) * (lv < 9 ? .5 : .6)); // how many slices have to arrive
const mem = new WeakMap(); // while a cake is on its way: the things on the blanket and where the cake has just been. Not worth storing
const track = S => { let m = mem.get(S); if (!m || m.n !== S.D.n) mem.set(S, m = { n: S.D.n, X: things(S.D.lv, S.D.n0), H: [], saved: 0 }); return m; };
const still = S => !S.D.T.some(Boolean) && !track(S).X.some(o => o[6]);

const wait = (S, why) => { const D = S.D; D.stage = 'ready'; D.why = why; D.ok = {}; S.due = Date.now() + NEXT; if (here(S).length < 2) hold(S); };
const hold = S => { S.D.hold = true; S.due = Date.now() + 10 * MIN; }; // fewer than two people: everything waits for ten minutes
function deal(S) { // a fresh cake. Who walks in front changes with every blanket
  mem.delete(S); const D = S.D, P = here(S).slice(0, 8), n = P.length, same = D.why !== 'home' && D.K && D.n0 === n && P.every(p => D.K.includes(p.k)); for (const p of S.P) p.in = P.includes(p);
  if (!same) D.K = P.map((_, i) => P[(i + D.lv) % n].k);
  Object.assign(D, { n: D.n + 1, n0: n, stage: 'walk', why: '', ok: {}, hold: false, q: 0, P: lay(n, D.lv), T: Array(n).fill(null), F: 0, M: 0, full: slices(n), need: enoughOf(n, D.lv), gone: [], hit: null }); D.go = D.t0 = Date.now() + 3500; S.due = D.go + NAP;
}
function over(S, won) { const D = S.D; D.res = { won, cakes: D.homes, slices: D.saved }; D.stage = 'over'; D.hold = false; S.phase = 'done'; S.win = ''; S.due = Date.now() + 10 * MIN; }
const go = S => { const P = here(S); if (S.D.stage === 'ready' && P.length > 1 && P.every(p => S.D.ok[p.k])) deal(S); };
const mine = (S, i, p) => S.D.K[i] === p.k || !(who(S, S.D.K[i]) || {}).on; // the ants of somebody who isn't here listen to everybody
function bump(S, h, H) { // a slice falls off, and the cake jumps back to where it was a moment ago
  const D = S.D, P = D.P, i = Math.min(P.length - 2, Math.floor(h.u)), f = h.u - i, x = Math.round(P[i][0] + (P[i + 1][0] - P[i][0]) * f), y = Math.round(P[i][1] + (P[i + 1][1] - P[i][1]) * f), lost = D.gone.map(g => g[0]);
  let j = -1, best = 1e9; for (let k = 0; k < D.full; k++) { const d = Math.abs((k + .5) / D.full * (P.length - 1) - h.u); if (!lost.includes(k) && d < best) { best = d; j = k; } }
  D.gone.push([j, x, y]); D.hit = { o: h.o, x, y, q: D.q }; if (H.length) D.P = H[Math.max(0, H.length - BACK)]; H.length = 0; D.T = D.T.map(() => null); D.F = D.q + DIZZY; D.M = D.q + SAFE;
  if (D.full - D.gone.length < D.need) { D.stage = 'lost'; D.cakes--; S.due = Date.now() + 3000; }
}
function on(S, now) { // moves the cake up to this moment. -> true when something has happened that everybody has to know
  const D = S.D; if (S.phase !== 'play' || D.stage !== 'walk' || D.hold) return false; const m = track(S); let to = Math.floor((now - D.t0) / STEP), news = false; if (to <= D.q) return false;
  if (still(S)) { D.q = to; return false; } if (to - D.q > 90) { D.t0 += (to - D.q - 1) * STEP; to = D.q + 1; news = true; } // the table itself was gone for a while: nothing has moved meanwhile
  while (D.q < to && D.stage === 'walk') {
    m.H.push(D.P.map(p => p.slice())); if (m.H.length > BACK + 1) m.H.shift(); const h = walk(D, m.X); if (h) { bump(S, h, m.H); news = true; continue; }
    if (home(D)) { D.stage = 'home'; D.got = D.full - D.gone.length; D.saved += D.got; D.homes++; S.due = now + 3400; news = true; }
  } D.P = D.P.map(p => p.map(v => Math.round(v * 100) / 100)); return news;
}
export const cake = {
  start(S, o) { if (here(S).length < 2) return false; const lv = STARTS.includes(+o) ? +o : 1; for (const p of S.P) p.in = true; S.phase = 'play'; S.D = { lv, cakes: CAKES, homes: 0, saved: 0, n: 0 }; wait(S, 'new'); },
  msg(S, p, m, api) {
    const D = S.D, now = Date.now(); if (S.phase === 'done' && m.op === 'more') { if (!D.res || D.res.won || here(S).length < 2) return; for (const q of S.P) q.in = q.on; S.phase = 'play'; S.D = { lv: D.lv, cakes: CAKES, homes: D.homes, saved: D.saved, n: D.n }; wait(S, 'new'); return true; } // three more cakes, from the same blanket
    if (S.phase !== 'play' || m.n !== D.n) return; if (m.op === 'ok') { if (D.stage !== 'ready' || D.ok[p.k]) return; D.ok[p.k] = 1; go(S); return true; }
    if (m.op === 'point' && D.stage === 'walk') { if (Number.isFinite(m.x) && Number.isFinite(m.y)) api.tell({ op: 'point', k: p.k, x: Math.round(m.x), y: Math.round(m.y) }, true); return; } // "here!"
    if (m.op !== 'go' || D.stage !== 'walk' || D.hold || now < D.go - 150) return; const news = on(S, now), i = m.i; if (D.stage !== 'walk') return news;
    if (!Number.isInteger(i) || i < 0 || i >= D.n0 || !mine(S, i, p) || D.q < D.F) return news; // seeing stars: they don't listen
    D.T[i] = Number.isFinite(m.x) && Number.isFinite(m.y) && m.x > -400 && m.x < 800 && m.y > -400 && m.y < 2000 ? [Math.round(m.x * 10) / 10, Math.round(m.y * 10) / 10] : null; S.due = now + NAP; return news;
  },
  busy: S => S.D.stage === 'walk' && !S.D.hold && !still(S), // something moves: the table calls tick again and again
  tick(S, api) {
    const D = S.D, now = Date.now(), m = track(S); if (on(S, now)) return true; if (D.stage !== 'walk') return; if (D.T.every((t, i) => !t || Math.hypot(t[0] - D.P[i][0], t[1] - D.P[i][1]) < .5)) D.T = D.T.map(() => null);
    api.tell({ op: 'at', n: D.n, q: D.q, P: D.P, T: D.T }); if (now - m.saved > 3000 || still(S)) { m.saved = now; api.save(); }
  },
  due(S) {
    const D = S.D; if (D.hold) return over(S, false); if (D.stage === 'walk') return wait(S, 'nap'); if (D.stage === 'ready') return here(S).length > 1 ? deal(S) : hold(S);
    if (D.stage === 'home') { if (D.lv >= TOP) return over(S, true); D.lv++; wait(S, 'home'); } else if (D.cakes < 1) over(S, false); else wait(S, 'lost');
  },
  enough(S) { // somebody's phone is gone
    const D = S.D; if (S.phase !== 'play') return; on(S, Date.now()); if (D.stage === 'walk') D.T = D.T.map((t, i) => (who(S, D.K[i]) || {}).on ? t : null); if (!D.hold && here(S).length > 1) return go(S); if (!D.hold && D.stage !== 'home' && D.stage !== 'lost') { hold(S); if (D.T) D.T = D.T.map(() => null); }
  },
  back(S) { // and here they are again, or somebody else, who takes over the ants of someone who has left
    const D = S.D; if (S.phase !== 'play') return; if (D.stage === 'walk') for (const p of here(S)) if (!D.K.includes(p.k)) { const i = D.K.findIndex(k => { const w = who(S, k); return !w || w.left; }); if (i >= 0) { D.K[i] = p.k; p.in = true; } }
    if (!D.hold || here(S).length < 2) return; D.hold = false; if (D.stage === 'walk') { D.go = Date.now() + 3000; D.t0 = D.go - D.q * STEP; S.due = D.go + NAP; } else { S.due = Date.now() + NEXT; go(S); }
  }
};
