// Go for two, on 9 × 9, 13 × 13 or 19 × 19. The rules are in goban.js, which the phones have too. The table checks every stone, and at the end both have to agree which stones are lost.
// A computer's moves come from the phone of whoever plays against it (gobot.js), so the server never has to think: that phone sends them with as: 'bot'.
import { put, group, replay, why, area, KOMI, HMAX, ahead } from './goban.js';
const DAY = 864e5, who = (S, k) => S.P.find(p => p.k === k), same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const touch = S => { S.D.n++; S.due = Date.now() + 7 * DAY; }, foe = (D, k) => k === D.b ? D.w : D.b, color = (D, k) => k === D.b ? 1 : 2;
const end = (S, win, how) => { S.D.how = how; S.D.stage = 'end'; S.D.turn = ''; S.win = win; S.phase = 'done'; S.due = Date.now() + 7 * DAY; S.seen = {}; };
export function tally(D) { const a = area(D.B, D.z, D.dead || []); return { ...a, b: a.s[1] + a.t[1], w: a.s[2] + a.t[2] + D.komi }; }
function finish(S) { const D = S.D, t = tally(D); D.pts = { [D.b]: t.b, [D.w]: t.w }; for (const k in D.pts) who(S, k).w = D.pts[k]; end(S, t.b > t.w ? D.b : D.w, 'count'); }
function next(S) { S.D.turn = foe(S.D, S.D.turn); touch(S); }
function agree(S) { const D = S.D, b = S.P.find(p => p.in && p.bot); D.odd = false; if (b && D.ok[foe(D, b.k)]) { if (same(D.dead, D.guess || [])) D.ok[b.k] = 1; else { D.odd = true; D.ok = {}; } } if (D.ok[D.b] && D.ok[D.w]) finish(S); else touch(S); } // odd: the computer sees it differently

export const go = {
  stay: true, bots: true, max: 2, days: 7, late: true, // days: how long a table waits. late: whoever wasn't there at the end finds the result on the home page
  start(S, o) {
    const m = /^(9|13|19)-(\d)-(.*)$/.exec(o) || [0, '9', '0', ''], z = +m[1], P = S.P; let h = +m[2], b = P.find(p => p.k === m[3]); if (P.length !== 2 || P.some(p => p.bot) && z !== 9) return false; if (h < 2 || h > HMAX(z)) h = 0;
    if (!b || !h) b = P[Math.random() * 2 | 0]; const w = P.find(p => p !== b); for (const p of P) { p.in = true; p.w = 0; }
    const B = Array(z * z).fill(0); ahead(z, h).forEach(i => { B[i] = 1; }); S.D = { z, h, b: b.k, w: w.k, komi: KOMI(h), B, M: [], took: { [b.k]: 0, [w.k]: 0 }, last: [], turn: h ? w.k : b.k, n: 1, stage: 'play', dead: null, guess: null, ok: {}, odd: false, back: 0 }; S.phase = 'play'; S.due = Date.now() + 7 * DAY;
  },
  up: S => { const D = S.D; if (S.phase !== 'play') return []; const P = S.P.filter(p => p.in); return D.stage === 'count' ? P.filter(p => !p.bot && !D.ok[p.k]).map(p => p.k) : who(S, D.turn).bot ? P.filter(p => !p.bot).map(p => p.k) : [D.turn]; },
  due() {},
  msg(S, p, m) {
    const D = S.D; if (S.phase !== 'play' || !p.in) return; let k = p.k; if (m.as === 'bot') { const q = who(S, foe(D, k)); if (!q || !q.bot || D.stage !== 'play') return; k = q.k; } const num = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
    if (m.op === 'resign') { if (k !== p.k) return; end(S, foe(D, k), 'resign'); return true; }
    if (m.n !== D.n) return;
    if (D.stage === 'play') {
      if (D.turn !== k) return;
      if (m.op === 'pass') { D.M.push(-1); D.last = []; const L = D.M.length; if (L > 1 && D.M[L - 2] < 0 && L - 1 > D.back) { D.stage = 'count'; D.turn = ''; D.dead = null; D.guess = null; D.ok = {}; D.odd = false; touch(S); } else next(S); return true; }
      if (m.op !== 'play' || !num(m.i, 0, D.z * D.z - 1) || D.M.length > 2000) return; const c = color(D, k), r = put(D.B, D.z, m.i, c); if (!r || why(D.B, D.z, m.i, c, replay(D.z, D.h, D.M).seen)) return;
      D.B = r.B; D.last = r.took; D.took[k] += r.took.length; D.M.push(m.i); next(S); return true;
    }
    // counting. guess: the first phone that has worked out which stones are lost says so, as a start
    const okList = L => Array.isArray(L) && L.length <= 361 && L.every((x, i) => num(x, 0, D.z * D.z - 1) && D.B[x] && (!i || x > L[i - 1]));
    if (m.op === 'guess') { if (D.guess || !okList(m.dead)) return; D.guess = m.dead; D.dead = m.dead.slice(); touch(S); return true; }
    if (m.op === 'more') { D.stage = 'play'; D.turn = D.M.length % 2 === (D.h ? 1 : 0) ? D.b : D.w; D.dead = D.guess = null; D.ok = {}; D.odd = false; D.back = D.M.length; D.by = k; touch(S); return true; } // somebody wants to play on
    if (!D.dead) return;
    if (m.op === 'mark') { if (!num(m.i, 0, D.z * D.z - 1) || !D.B[m.i]) return; const g = group(D.B, D.z, m.i).s, was = D.dead.includes(m.i); D.dead = was ? D.dead.filter(x => !g.includes(x)) : [...new Set([...D.dead, ...g])].sort((a, b) => a - b); D.ok = {}; D.odd = false; D.by = k; touch(S); return true; }
    if (m.op === 'same') { if (!D.odd) return; D.dead = D.guess.slice(); D.ok = { [k]: 1 }; agree(S); return true; } // take the computer's view
    if (m.op === 'ok') { D.ok[k] = 1; agree(S); return true; }
  }
};
