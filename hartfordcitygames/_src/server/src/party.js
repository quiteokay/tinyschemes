// Games for a few people at once, one of these per table: the shared crossword, Sachertorte Stack, Ankeruhr Says, Spot the Difference and Wing by Wing (and, in their own files, Café Spies, Harbor & Hearth, Splash Brigade, Lemonade Lane, Doodle Post, Double Solitaire, Nertz, Crawly Sixes and Go).
// The table is the referee: it keeps the clock, whose turn it is and who was first. Phones show it and send what their player does.
import { DurableObject } from 'cloudflare:workers';
import { moth } from './moth.js';
import { Names } from './rude.js';
import { newBot, human, aim, slip, look, rnd } from './bots.js';
import { splash } from './splash.js';
import { cake } from './cake.js';
import { lid } from './lid.js';
import { hatch } from './hatch.js';
import { crumb } from './crumb.js';
import { cafe } from './spies.js';
import { harbor } from './harbor.js';
import { lane } from './lane.js';
import { doodle } from './doodle.js';
import { sol } from './sol.js';
import { heist } from './heist.js';
import { nertz } from './nertz.js';
import { crawl } from './crawl.js';
import { go } from './go.js';
import { told } from './told.js';

const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
const MAX = 8, EMPTY = 6e5, INVITED = 12 * 36e5, // a waiting room somebody left the app from, maybe to send an invite: it stays half a day
   DAY = 864e5, BURST = 220, num = (x, a, b) => Number.isFinite(x) && x >= a && x <= b;

// ---- taking turns, with two chances each (Stack and Says). A player whose phone is gone runs out of time, twice, and is out
const alive = S => S.P.filter(p => p.in);
function turns(S) { for (const p of S.P) { p.in = p.on; p.hp = 2; p.w = 0; } S.D.solo = alive(S).length === 1; S.D.turn = ''; }
function best(S) { const A = alive(S); S.phase = 'done'; S.D.ask = false; S.win = A.length ? A.sort((a, b) => b.hp - a.hp || b.w - a.w)[0].k : ''; S.due = Date.now() + EMPTY; }
const only = S => S.phase === 'play' && alive(S).length > 1 && !alive(S).some(human);
function enough(S) { const on = S.P.filter(p => p.on && human(p)); if (only(S) && on.length && on.every(p => (S.D.skip || []).includes(p.k))) best(S); } // everybody has seen enough
function pass(S) { // the next player, or the end
  const A = alive(S); if (!A.length || (!S.D.solo && A.length === 1) ) return best(S), false;
  if (!S.D.watch && !A.some(human)) { S.D.ask = true; S.D.skip = []; S.D.n++; S.due = Date.now() + EMPTY; return false; } // only computers left: the people decide whether to keep watching
  const i = S.P.findIndex(p => p.k === S.D.turn); for (let n = 1; n <= S.P.length; n++) { const p = S.P[(i + n + S.P.length) % S.P.length]; if (p.in) { S.D.turn = p.k; break; } } return true;
}
const botTurn = S => { const p = S.P.find(x => x.k === S.D.turn); return p && p.bot || 0; }; // 1 to 3: whose turn it is, is a computer of that level
function hurt(S, k) { const p = S.P.find(x => x.k === k); if (p && p.in && --p.hp <= 0) p.in = false; }

// ---- Sachertorte Stack, in a kitchen 360 wide. The moving layer only depends on the clock, so everybody sees the same
export const W = 360, BASE = 200;
export function layerX(D, now) { // where the moving layer is: back and forth, a little beyond both edges
  const w = D.L[D.L.length - 1].w, lo = -.4 * w, len = W - .2 * w, v = Math.min(330, 114 + D.L.length * 4.3) / 1000, s = Math.max(0, now - D.t0) * v % (2 * len); const x = lo + (s < len ? s : 2 * len - s); return D.L.length % 2 ? x : W - w - x;
}
export function drop(D, x) { // -> what happened
  const top = D.L[D.L.length - 1], w = top.w, dx = x - top.x; if (Math.abs(dx) < 4.4) { D.run++; let nw = w, nx = top.x; if (D.run >= 3 && w < BASE) { nw = Math.min(BASE, w + 8); nx = Math.max(0, top.x - (nw - w) / 2); } D.L.push({ x: nx, w: nw, k: D.turn }); return { r: 'perfect', run: D.run }; }
  D.run = 0; const l = Math.max(x, top.x), r = Math.min(x + w, top.x + w); if (r - l <= 1) return { r: 'miss', x, w };
  D.L.push({ x: l, w: r - l, k: D.turn }); return { r: 'cut', x: x < top.x ? x : top.x + w, w: w - (r - l), left: x < top.x };
}
const stackBot = S => { // a computer waits for the layer to come by and lets go at its best guess. The phones know when, so the layer stops in the right place
  const D = S.D, b = botTurn(S); D.aim = null; if (!b) return; const x = Math.max(-.4 * D.L.at(-1).w, D.L.at(-1).x + aim(b - 1, D.L.length)), from = D.t0 + rnd(500, 1500); let t = from, last = layerX(D, t) - x;
  for (; t < from + 9000; t += 8) { const d = layerX(D, t) - x; if (d === 0 || d * last < 0) break; last = d; } D.aim = { x: layerX(D, t), t }; S.due = t;
};
const stackNext = S => { if (!pass(S)) return; S.D.t0 = Date.now() + 1300; S.D.n++; S.due = S.D.t0 + 12000; stackBot(S); };
const stackDrop = (S, x) => {
  const D = S.D, k = D.turn, o = drop(D, x); D.last = { ...o, k, i: D.L.length - (o.r === 'miss' ? 0 : 1) }; const p = S.P.find(q => q.k === k);
  if (o.r === 'miss') { hurt(S, k); const t = D.L[D.L.length - 1]; if (t.w < 110) { const c = t.x + t.w / 2; t.w = 110; t.x = Math.max(0, Math.min(W - 110, c - 55)); } } else if (p) p.w++; stackNext(S); // after a miss the cake gets a wider top again
};

// ---- Ankeruhr Says
export const gap = n => Math.max(280, 660 - n * 28), FIRST = 1400;
const saysShow = (S, more = 0) => { const D = S.D; D.pos = 0; D.noon = D.seq.length > 1 && (D.seq.length - 1) % 5 === 0 && !D.again; D.t0 = Date.now() + FIRST + (D.noon ? 1300 : 0) + more; D.n++; const b = botTurn(S), end = D.t0 + D.seq.length * gap(D.seq.length); D.slip = b ? slip(b - 1, D.seq.length) : -1; S.due = end + (b ? rnd(700, 1300) : 10000); };
const saysMiss = S => { const D = S.D; D.last = { r: 'miss', k: D.turn, want: D.seq[D.pos], n: D.n }; hurt(S, D.turn); D.again = true; if (pass(S)) saysShow(S, 1500); };
const saysTap = (S, p, i, api) => { // -> true when the turn is over
  const D = S.D, now = Date.now(); api.tell({ op: 'tap', k: p.k, i, n: D.n }, true); if (i !== D.seq[D.pos]) { saysMiss(S); return true; }
  if (++D.pos < D.seq.length) { S.due = now + (p.bot ? rnd(330, 520) : 8000); api.save(); return false; }
  p.w++; D.last = { r: 'ok', k: p.k, n: D.n }; D.again = false; D.seq.push(Math.random() * 4 | 0); if (pass(S)) saysShow(S); return true;
};

// ---- Wing by Wing: everybody flies the same course at the same moment, so all the birds are side by side. Each phone flies its own bird
// and says when it flaps and when it crashes; the table passes the flaps on, keeps the scores and flies the computers' doom.
// The course and the physics are also in party/flap.js (FL): a test compares the two
export const FL = { BX: 100, R: 11, V: 150, X0: 420, SP: 210, PW: 62, GROUND: 540, STALE: 3000, MAXT: 9e5 };
export const flapPassed = (D, t) => Math.max(0, Math.floor((FL.V * Math.max(0, t - D.t0) / 1000 + FL.BX - FL.R - FL.X0 - FL.PW) / FL.SP) + 1); // gates behind the bird at moment t
const flapDoom = lv => Math.round(rnd(...[[2, 8], [6, 18], [15, 45]][lv])); // the gate a computer will hit
const flapEnd = (S, now) => { // when nobody is flying any more. If only computers are, they fly on until everybody who watches has seen enough
  if (S.P.some(p => p.in && human(p))) return false; const on = S.P.filter(p => p.on && human(p));
  if (S.P.some(p => p.in) && on.length && !on.every(p => (S.D.skip || []).includes(p.k))) return false;
  for (const p of S.P) if (p.in) { p.w = S.D.B[p.k].n; p.t = S.D.B[p.k].t; }
  const P = S.P.slice().sort((a, b) => b.w - a.w || (b.in - a.in) || (b.t || 0) - (a.t || 0)), [a, b] = P;
  S.win = a && (!b || a.w !== b.w || a.in !== b.in || a.t !== b.t) ? a.k : ''; S.phase = 'done'; S.due = now + EMPTY; return true;
};
const flapOut = (S, p, t, w) => { p.in = false; p.t = t; p.w = w; };
const flapNext = (S, now) => { // the next moment the table has to look: a computer's crash, a phone that has gone quiet, or the time limit
  const D = S.D; let due = D.end; for (const p of S.P) if (p.in) due = Math.min(due, p.bot ? D.B[p.k].t : Math.max(D.t0, (D.F[p.k] || [0])[0]) + FL.STALE); S.due = Math.max(due, now + 50);
};

const wrote = (S, k) => Object.values(S.D.C || {}).some(c => c[1] === k); // has letters in the crossword: still theirs after they close it
export const GAMES = {
  cafe, harbor, lane, doodle, sol, nertz, crawl, heist, hatch, crumb, go, // stay: a game that is under way waits for its players for 3 days, or for days. late: who wasn't there at the end finds the result on the home page. max: seats, if fewer than 8. pending: a computer has to do something
  xw: { // anyone can come and go; the puzzle stays for a month
    keep: true,
    start(S, o) { if (!/^[a-z0-9]{2,40}$/.test(o)) return false; S.D = { id: o, C: {}, pct: 0, solved: 0 }; for (const p of S.P) p.in = true; S.phase = 'play'; S.due = Date.now() + 30 * DAY; },
    msg(S, p, m, api) {
      const D = S.D; if (S.phase !== 'play') return;
      if (m.op === 'c') { // letters: [square, letter or '', 1 for pencil, 1 for shown by the game]
        if (!Array.isArray(m.v) || m.v.length > 300 || !m.v.every(v => Array.isArray(v) && Number.isInteger(v[0]) && v[0] >= 0 && v[0] < 900 && /^[A-Z]?$/.test(v[1]))) return;
        for (const [i, l, pen, shown] of m.v) { if (D.C[i] && D.C[i][3] && !shown) continue; if (l) D.C[i] = [l, p.k, pen ? 1 : 0, shown ? 1 : 0]; else delete D.C[i]; }
        S.due = Date.now() + 30 * DAY; if (num(m.pct, 0, 100)) { const was = Math.floor(D.pct / 10); D.pct = Math.round(m.pct); if (was !== Math.floor(D.pct / 10)) api.list(); }
        api.save(); api.tell({ op: 'c', v: m.v.map(v => [v[0], D.C[v[0]] || null]), k: p.k, q: num(m.q, 0, 1e9) ? m.q : 0 }); return;
      }
      if (m.op === 'cur') return api.tell({ op: 'cur', k: p.k, i: num(m.i, -1, 900) ? m.i : -1, d: m.d ? 1 : 0 }, true);
      if (m.op === 'solved' && !D.solved) { D.solved = Date.now(); D.pct = 100; return true; }
    }
  },
  moth, // one team, and nobody can do it alone. enough: a phone is gone, back: somebody is here (again)
  stack: {
    bots: true, turns: true, next: S => stackNext(S),
    start(S) { turns(S); Object.assign(S.D, { L: [{ x: 80, w: BASE, k: '' }], run: 0, n: 0, last: null }); S.phase = 'play'; pass(S); S.D.t0 = Date.now() + 3500; S.due = S.D.t0 + 12000; stackBot(S); },
    msg(S, p, m) { const D = S.D; if (S.phase !== 'play' || D.ask || m.op !== 'drop' || p.k !== D.turn || m.n !== D.n || Date.now() < D.t0 - 100 || !num(m.x, -W, W)) return; stackDrop(S, m.x); return true; },
    due(S) { if (S.phase === 'play') stackDrop(S, S.D.aim ? S.D.aim.x : layerX(S.D, Date.now())); },
    left(S, k) { if (S.D.turn === k || alive(S).length < 2) stackNext(S); }
  },
  says: {
    bots: true, turns: true, next: S => { S.D.again = true; if (pass(S)) saysShow(S); },
    start(S) { turns(S); Object.assign(S.D, { seq: [Math.random() * 4 | 0], n: 0, last: null, again: false }); S.phase = 'play'; pass(S); saysShow(S, 1500); },
    msg(S, p, m, api) {
      const D = S.D, now = Date.now(); if (S.phase !== 'play' || D.ask || m.op !== 'tap' || p.k !== D.turn || m.n !== D.n || !num(m.i, 0, 3) || now < D.t0 + D.seq.length * gap(D.seq.length) - 350) return;
      return saysTap(S, p, m.i, api);
    },
    due(S, api) { const D = S.D, b = botTurn(S); if (!b) return void saysMiss(S); const i = D.seq[D.pos]; return saysTap(S, S.P.find(p => p.k === D.turn), D.pos === D.slip ? (i + 1 + (Math.random() * 3 | 0)) % 4 : i, api); },
    left(S, k) { if (S.D.turn === k || alive(S).length < 2) { S.D.again = true; if (pass(S)) saysShow(S); } }
  },
  cake, // one team, and nobody can do it alone. busy, tick: things move by themselves, enough: a phone is gone, back: somebody is here (again)
  flap: {
    bots: true, enough(S) { if (S.phase === 'play') flapEnd(S, Date.now()); },
    start(S) {
      const now = Date.now(), t0 = now + 3500; for (const p of S.P) { p.in = p.on; p.w = 0; p.t = 0; }
      S.D = { seed: Math.random() * 2 ** 31 | 0, t0, end: t0 + FL.MAXT, F: {}, B: {}, solo: S.P.length === 1 };
      for (const p of S.P) if (p.bot) { const n = flapDoom(p.bot - 1); S.D.B[p.k] = { n, t: t0 + (FL.X0 + n * FL.SP - FL.BX - FL.R) / FL.V * 1000 }; }
      S.phase = 'play'; flapNext(S, now);
    },
    msg(S, p, m, api) {
      const D = S.D, now = Date.now(); if (m.op === 'skip' && S.phase === 'play' && !S.P.some(q => q.in && human(q))) { D.skip = [...new Set([...(D.skip || []), p.k])]; flapEnd(S, now); return true; }
      if (S.phase !== 'play' || !p.in || now < D.t0 - 200) return;
      if (m.op === 'f') { // a flap: [moment, height]. Passed straight on, kept for phones that come back
        if (!num(m.t, Math.max(D.t0 - 50, now - 3000), now + 1500) || !num(m.y, -300, 800)) return; const was = D.F[p.k]; if (was && m.t < was[0]) return;
        D.F[p.k] = [Math.round(m.t), Math.round(m.y * 10) / 10]; api.tell({ op: 'f', k: p.k, t: D.F[p.k][0], y: D.F[p.k][1] }, true); return;
      }
      if (m.op === 'dead') { // crashed at moment t with s gates behind it. Not more than the clock allows
        const t = num(m.t, D.t0, now + 1500) ? Math.min(m.t, now) : now, s = Number.isInteger(m.s) ? Math.max(0, Math.min(m.s, flapPassed(D, t + 400))) : flapPassed(D, t);
        flapOut(S, p, t, s); if (!flapEnd(S, now)) flapNext(S, now); return true;
      }
    },
    due(S, api) {
      const D = S.D, now = Date.now(); let moved = false;
      for (const p of S.P) {
        if (!p.in) continue; if (p.bot) { const b = D.B[p.k]; if (b.t <= now + 20) { flapOut(S, p, b.t, b.n); moved = true; } continue; }
        const last = Math.max(D.t0, (D.F[p.k] || [0])[0]); if (now - last >= FL.STALE - 20) { flapOut(S, p, last + 900, flapPassed(D, last + 900)); moved = true; } // no flaps for 3 seconds: that bird has come down
      }
      if (now >= D.end - 20) { for (const p of S.P) if (p.in && human(p)) flapOut(S, p, now, flapPassed(D, now)); moved = true; }
      const over = flapEnd(S, now); if (!over) flapNext(S, now); if (!moved && !over) { api.save(); return false; }
    },
    left(S, k) { const p = S.P.find(x => x.k === k), now = Date.now(); if (p) { p.t = now; p.w = flapPassed(S.D, now); } if (!flapEnd(S, now)) flapNext(S, now); }
  },
  spot: { // everybody looks at once; the first to tap a difference gets it
    bots: true,
    start(S, o) { const pic = ['new', 'hall', 'nut'].includes(o) ? o : 'new'; for (const p of S.P) { p.in = p.on; p.w = 0; } S.D = { pic, seed: Math.random() * 2 ** 31 | 0, n: pic === 'new' ? 8 : 7, F: {}, H: 0, t0: Date.now() + 3500 }; S.D.end = S.D.t0 + 240000; S.D.B = {}; for (const p of S.P) if (p.bot) S.D.B[p.k] = S.D.t0 + 4000 + look(p.bot - 1, 0); S.phase = 'play'; GAMES.spot.next(S); },
    next(S) { S.due = Math.min(S.D.end, ...Object.values(S.D.B)); },
    msg(S, p, m, api) {
      const D = S.D, now = Date.now(); if (S.phase !== 'play' || now < D.t0 - 200) return;
      if (m.op === 'hint') { if (now < D.H) return; const L = []; for (let i = 0; i < D.n; i++) if (!D.F[i]) L.push(i); D.H = now + 20000; api.save(); return api.tell({ op: 'hint', i: L[Math.random() * L.length | 0], k: p.k, a: Math.random(), next: D.H }); }
      if (m.op !== 'found' || !Number.isInteger(m.i) || m.i < 0 || m.i >= D.n || D.F[m.i]) return;
      p.in = true; D.F[m.i] = p.k; p.w++; if (Object.keys(D.F).length >= D.n) GAMES.spot.end(S); else GAMES.spot.next(S); return true;
    },
    end(S) { const b = Math.max(...S.P.map(p => p.w)), B = S.P.filter(p => p.w === b); S.D.took = Date.now() - S.D.t0; S.phase = 'done'; S.win = b && B.length === 1 ? B[0].k : ''; S.due = Date.now() + EMPTY; },
    due(S) {
      const D = S.D, now = Date.now(), k = Object.keys(D.B).find(k => D.B[k] <= now + 20); if (now >= D.end - 20 || !k) return GAMES.spot.end(S); const p = S.P.find(x => x.k === k); if (!p) { delete D.B[k]; return GAMES.spot.next(S); }
      const L = []; for (let i = 0; i < D.n; i++) if (!D.F[i]) L.push(i); D.F[L[Math.random() * L.length | 0]] = k; p.w++; if (L.length < 2) return GAMES.spot.end(S); D.B[k] = now + look(p.bot - 1, D.n - L.length + 1); GAMES.spot.next(S);
    }
  },
  lid, // one team in an escape room. busy, tick: only while they lift the lid
  splash // one team, and nobody can do it alone. enough: a phone is gone, back: somebody is here (again)
};

export class Party extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage.kv; this.S = this.kv.get('S') || null; this.rate = new WeakMap(); const G = this.S && GAMES[this.S.g]; if (G && G.mend && G.mend(this.S)) this.save(); this.run(); } // mend: a game whose rules are new since then
  run() { // a game in which things move by themselves: ten times a second, as long as it says so
    const S = this.S, G = S && GAMES[S.g]; if (this.timer || !G || !G.tick || S.phase !== 'play' || !G.busy(S)) return;
    this.timer = setTimeout(() => { this.timer = null; if (this.S === S && S.phase === 'play' && G.tick(S, this.api()) === true) this.push(); else this.run(); }, 100);
  }
  saidBy(k, by) { const S = this.S; return S && k !== by && [k, by].every(x => S.P.some(p => p.k === x)) ? told(S, k) : null; } // for a report by somebody at this table
  free() { const used = this.S.P.map(x => x.c); let c = 0; while (used.includes(c)) c++; return c; } // a color nobody has
  unseen() { const S = this.S; return S.phase === 'done' && GAMES[S.g].late ? S.P.filter(p => p.in && human(p) && !(S.seen || {})[p.k]).map(p => p.k) : []; } // who doesn't know yet how it ended
  save() { this.kv.put('S', this.S); this.ctx.storage.setAlarm(this.S.due); }
  tell(o, not) { const m = JSON.stringify(o); for (const ws of this.ctx.getWebSockets()) if (ws !== not && ws.deserializeAttachment()) try { ws.send(m); } catch (e) {} }
  // everybody who did something here in the last hours has played together today. Told once per hour and group
  async mates(L, sat) {
    L = L.filter(p => p && human(p)); if (L.length < 2) return; const now = Date.now(), key = L.map(p => p.k).sort().join() + (sat ? ' sat' : ''); if (this.mk === key && now - this.mt < 36e5) return; this.mk = key; this.mt = now;
    await this.env.GROUP.get(this.env.GROUP.idFromName('main')).together(L.map(p => [p.k, p.name, p.a]), now, !!sat);
  }
  did(p) { const S = this.S, now = Date.now(); if (S.phase !== 'play') return; S.act = S.act || {}; S.act[p.k] = now; return this.mates(S.P.filter(x => now - (S.act[x.k] || 0) < 12 * 36e5)); }
  // a game that waits for days, or a crossword, is over: that also counts for those who aren't here (plays.js)
  ended() {
    const S = this.S, G = GAMES[S.g], end = S.phase === 'done' && G.stay || G.keep && !!S.D.solved; if (!end) return void (this.fin = false); if (this.fin) return; this.fin = true;
    this.ctx.waitUntil(this.env.GROUP.get(this.env.GROUP.idFromName('main')).over(S.g, S.P.filter(p => human(p) && (G.keep ? wrote(S, p.k) : p.in)).map(p => p.k)));
  }
  push() {
    const Z = this.S; if (Z.phase === 'done' && GAMES[Z.g].late) { Z.seen = Z.seen || {}; for (const p of Z.P) if (p.on) Z.seen[p.k] = 1; }
    this.ended(); this.save(); this.run(); const V = GAMES[this.S.g].view; if (!V) this.tell({ op: 's', S: this.S, now: Date.now() });
    else for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a) try { ws.send(JSON.stringify({ op: 's', S: V(this.S, a.k), now: Date.now() })); } catch (e) {} } // a game with secrets: everyone gets their own view
    this.call(); return this.list();
  }
  // games that wait for days: tell the ones it's up to, if they have an iPhone and aren't here
  call() {
    const S = this.S, G = GAMES[S.g]; if (!G.stay || S.phase !== 'play') return; const who = G.up(S).filter(k => { const p = S.P.find(x => x.k === k); return p && human(p) && !p.on; }), key = who.join() + ' ' + S.D.n; if (!who.length || S.rung === key) return;
    S.rung = key; this.kv.put('S', S); const g = this.env.GROUP.get(this.env.GROUP.idFromName('main')); for (const k of who) this.ctx.waitUntil(g.nudge(k, S.code, S.g));
  }
  // home screens show tables that wait for players, and crosswords that are being solved
  async list() {
    const S = this.S, G = GAMES[S.g], on = S.P.filter(p => p.on && human(p)), seats = P => P.map(p => [p.k, p.name, p.a, p.on ? 1 : 0]);
    const v = S.phase === 'over' ? null : S.phase === 'lobby' ? on.length ? { g: S.g, phase: 'lobby', seats: seats(on) } : null : G.keep && S.phase === 'play' && !(S.D.solved && !on.length) ? { g: S.g, phase: 'play', id: S.D.id, pct: Math.floor(S.D.pct / 10) * 10, solved: S.D.solved ? 1 : 0, seats: seats(S.P.filter(p => !p.left || wrote(S, p.k))) } : G.stay && S.phase === 'play' ? { g: S.g, phase: 'play', up: G.up(S), seats: seats(S.P.filter(p => p.in)) } : this.unseen().length ? { g: S.g, phase: 'play', fin: 1, up: this.unseen(), seats: seats(S.P.filter(p => p.in)) } : null;
    const key = v && JSON.stringify(v); if (key === this.told) return; this.told = key; await this.env.GROUP.get(this.env.GROUP.idFromName('main')).note('party/' + S.code, v && { ...v, ...(S.f ? { f: 1 } : {}), code: S.code, ts: Date.now() });
  }
  async fetch(req) {
    const k = req.headers.get('x-player'), u = new URL(req.url), code = u.searchParams.get('c'), g = u.searchParams.get('g'), [client, server] = Object.values(new WebSocketPair()), res = () => new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'hc' } });
    const no = (c, why) => { server.accept(); server.close(c, why); return res(); };
    if (!this.S && (u.searchParams.get('new') !== '1' || !Object.hasOwn(GAMES, g))) return no(4004, 'gone');
    if (((GAMES[this.S ? this.S.g : g] || {}).rev || 0) > (+u.searchParams.get('r') || 0)) return no(4004, 'old'); // a page from before the rules of this game changed
    if (!(await this.env.GROUP.get(this.env.GROUP.idFromName('main')).sits(k, this.S ? this.S.P.filter(human).map(p => p.k).filter(x => x !== k) : [], 'party/' + code))) return no(4004, 'gone'); // locked out, or somebody here has hidden them
    const pub = u.searchParams.get('app') === 'tiny' || u.searchParams.get('f') === '1'; if (pub && (!this.S || this.S.phase === 'lobby') && await this.rests(this.S ? this.S.g : g)) return no(4004, 'off'); // the game is switched off in Teeny: no new tables and nobody else into a waiting room. What is being played goes on
    if (!this.S && u.searchParams.get('new') !== '1') return no(4004, 'gone'); // closed while we were asking
    if (!this.S) this.S = { code, g, phase: 'lobby', due: Date.now() + EMPTY, P: [], D: {}, win: '', ...(pub ? { pub: 1 } : {}) }; // pub: opened in the public app, so the switches in Teeny count
    if (u.searchParams.get('f') === '1' && !this.S.P.length) this.S.f = 1; // only people who know somebody here see this table on their home page
    const S = this.S; let p = S.P.find(x => x.k === k);
    if (!p) { if (S.P.length >= (S.phase === 'lobby' && GAMES[S.g].max || MAX)) { const i = S.phase !== 'lobby' ? S.P.findIndex(x => x.left) : S.P.some(x => !x.on) ? S.P.findIndex(x => !x.on) : S.P.findLastIndex(x => x.bot); if (i < 0) return no(4005, 'full'); S.P.splice(i, 1); } S.P.push(p = { k, name: 'Player', a: '', c: this.free(), on: false, in: false, w: 0, hp: 0 }); }
    for (const ws of this.ctx.getWebSockets(k)) { ws.serializeAttachment(null); ws.close(4001, 'elsewhere'); }
    this.ctx.acceptWebSocket(server, [k]); server.serializeAttachment({ k }); this.save(); return res();
  }
  async webSocketMessage(ws, msg) {
    const a = ws.deserializeAttachment(), now = Date.now(); if (!a || typeof msg !== 'string' || msg.length > 9000) return;
    const q = this.rate.get(ws) || { n: 0, t: 0 }; if (now - q.t > 10000) { q.t = now; q.n = 0; } this.rate.set(ws, q); if (++q.n > BURST) return ws.close(4008, 'too fast');
    let m; try { m = JSON.parse(msg); } catch (e) { return; } const S = this.S; if (!m || !S) return; const p = S.P.find(x => x.k === a.k), G = GAMES[S.g]; if (!p) return;
    if (m.op === 'time') return ws.send(JSON.stringify({ op: 'time', c: m.c, now }));
    if (m.op === 'hi') { p.on = true; p.left = false; p.name = Names.keep(Names.nice(clean(m.n, 12) || 'Player'), p.name, S.P.filter(x => x !== p).map(x => x.name)); p.a = /^[a-z]{1,12}$/.test(m.a) ? m.a : p.a; if (G.keep && S.phase === 'play') p.in = true; if (G.back) G.back(S); if (S.phase === 'lobby') this.ctx.waitUntil(this.mates(S.P.filter(x => x.on), true)); return this.push(); }
    if (m.op === 'bot' || m.op === 'unbot') { if (S.phase !== 'lobby' || !G.bots) return; if (m.op === 'unbot') S.P = S.P.filter(x => !(x.bot && x.k === m.k)); else { const b = S.P.length < (G.max || MAX) && newBot(S.P, m.lv); if (b) S.P.push({ ...b, c: this.free(), hp: 0 }); } return this.push(); }
    if (m.op === 'color') { if (Number.isInteger(m.c) && m.c >= 0 && m.c < 10 && !S.P.some(x => x !== p && x.c === m.c)) p.c = m.c; return this.push(); }
    if (m.op === 'leave') { ws.serializeAttachment(null); ws.close(4000, 'bye'); return this.gone(a.k, true); }
    if ((m.op === 'start' || m.op === 'again') && S.pub) { if (await this.rests(S.g)) return this.S === S && (m.op === 'start' ? S.phase === 'lobby' : S.phase === 'done' || !!S.D.solved) ? this.shut() : undefined; if (this.S !== S) return; }
    if (m.op === 'start') { if (S.phase !== 'lobby') return; S.P = S.P.filter(x => x.on); S.D = {}; S.win = ''; if (G.start(S, String(m.o || '')) === false) return; S.act = {}; this.ctx.waitUntil(this.mates(S.P.filter(x => x.on))); return this.push(); }
    if (m.op === 'again') { if (S.phase !== 'done' && !(G.keep && S.D.solved)) return; S.P = S.P.filter(x => x.on); for (const x of S.P) { x.in = false; x.w = 0; } S.phase = 'lobby'; S.D = {}; S.win = ''; S.due = now + EMPTY; return this.push(); }
    if (G.turns && m.op === 'watch') { if (!S.D.ask) return; S.D.ask = false; S.D.watch = true; S.D.skip = []; S.D.last = null; G.next(S); return this.push(); }
    if (G.turns && m.op === 'skip') { if (!only(S)) return; S.D.skip = [...new Set([...(S.D.skip || []), p.k])]; enough(S); return this.push(); }
    const r = G.msg(S, p, m, this.api(ws)); if (r === true || G.keep && m.op === 'c') this.ctx.waitUntil(this.did(p)); if (r === true) return this.push(); this.run();
  }
  api(ws) { return { say: o => ws && ws.send(JSON.stringify(o)), save: () => this.save(), tell: (o, others) => this.tell(o, others && ws), list: () => this.list() }; }
  async gone(k, left) {
    const S = this.S; if (!S) return; const p = S.P.find(x => x.k === k), G = GAMES[S.g]; if (!p) return; p.on = false;
    if (left && G.stay && S.phase === 'play' && p.in) { if (G.enough) G.enough(S); return this.push(); } // may come back
    if (left) { p.left = true; if (S.phase === 'play' && !G.keep && p.in) { p.in = false; if (G.left) G.left(S, k); } else if (S.phase !== 'play' && !this.unseen().length) S.P = S.P.filter(x => x !== p); }
    if (G.turns) enough(S); else if (G.enough) G.enough(S);
    if (!S.P.some(x => x.on && human(x))) { const none = S.P.every(x => x.left || x.bot); if (S.phase === 'lobby') S.due = Date.now() + (none ? 0 : INVITED); else if (this.unseen().length) S.due = Math.max(S.due, Date.now() + DAY); else if (S.phase !== 'play') S.due = Math.min(S.due, Date.now() + (none ? 0 : EMPTY)); else if (!G.keep) { if (none) S.due = Date.now(), S.phase = 'done'; } else if (none && !Object.keys(S.D.C).length) S.due = Date.now(); else if (S.D.solved) S.due = Date.now() + DAY; }
    return this.push();
  }
  rests(g) { return this.env.GROUP.get(this.env.GROUP.idFromName('main')).rests(g); }
  async shut() { for (const ws of this.ctx.getWebSockets()) { ws.serializeAttachment(null); ws.close(4004, 'off'); } this.S.phase = 'over'; await this.list(); this.S = null; return this.ctx.storage.deleteAll(); } // the game is off, so this table closes before another round
  async kick(k) { for (const ws of this.ctx.getWebSockets(k)) { ws.serializeAttachment(null); ws.close(4004, 'gone'); } await this.gone(k, true); } // locked out while sitting here
  async webSocketClose(ws, code) { const a = ws.deserializeAttachment(); try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {} if (a) { ws.serializeAttachment(null); await this.gone(a.k, false); } }
  async webSocketError(ws) { const a = ws.deserializeAttachment(); if (a) { ws.serializeAttachment(null); await this.gone(a.k, false); } }
  async alarm() {
    const S = this.S; if (!S) return; if (Date.now() < S.due - 20) return this.ctx.storage.setAlarm(S.due); const G = GAMES[S.g];
    if (S.phase === 'play' && !G.keep && (!G.stay || G.pending && G.pending(S))) { if (S.D.ask) best(S); else if (G.due(S, this.api()) === false) return; return this.push(); }
    if (S.P.some(p => p.on && human(p))) { S.due = Date.now() + (S.phase === 'play' ? (G.keep ? 30 : G.days || 3) * DAY : EMPTY); return this.save(); }
    S.phase = 'over'; await this.list(); this.S = null; return this.ctx.storage.deleteAll();
  }
}
