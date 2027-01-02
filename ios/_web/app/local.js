// The referee for games you play alone in the iPhone app: the very same rules as on the game server (build puts them in below), but on the phone.
// So Tiny is always there, also without internet. Made by ios/tools/bundle.py, from hartfordcitygames/_src/server/src
(function () {
  'use strict';
  var A = window.IOSAPP; if (!A || window !== window.top) return;
  var KEY = 'golf.l.', note = function () {}, all = {}, copy = function (v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };
  function read(id) { try { return JSON.parse(localStorage.getItem(KEY + id)) || {}; } catch (e) { return {}; } }
  function write(id, o) { try { if (o) localStorage.setItem(KEY + id, JSON.stringify(o)); else localStorage.removeItem(KEY + id); } catch (e) {} }

  // the parts of Cloudflare the rules use
  class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }
  class Sock { // the referee's end of a line; .to is the game's end
    constructor(to) { this.readyState = 1; this.to = to; this.att = null; }
    accept() {} serializeAttachment(v) { this.att = copy(v); } deserializeAttachment() { return copy(this.att); }
    send(m) { var t = this.to; if (this.readyState === 1) setTimeout(function () { if (t.readyState === 1 && t.onmessage) t.onmessage({ data: m }); }, 0); }
    close(code, why) { if (this.readyState !== 1) return; this.readyState = 3; var t = this.to; if (this.home) this.home.delete(this); setTimeout(function () { if (t.readyState > 1) return; t.readyState = 3; if (t.onclose) t.onclose({ code: code || 1000, reason: why || '' }); }, 0); }
  }
  var pair = null; class WebSocketPair { constructor() { this[0] = pair.to; this[1] = pair; } }
  class Response { constructor(b, i) { this.webSocket = i && i.webSocket; } }
  var env = { GROUP: { idFromName: function (n) { return n; }, get: function () { return { note: async function (t, o) { var m = /^party\/(.+)$/.exec(t); if (m) note(m[1], copy(o)); }, sits: async function () { return true; }, rests: async function (g) { return !!(A.off && A.off(g)); }, nudge: async function () {}, together: async function () {} }; } } };
  var M = {};
  M.rude = (function () {
// Names other people get to see: no rude ones, and no two the same at a table. Used by the server and (build.py puts it in) by the phones.
// The words are encoded so they don't stand around in public. To read or change them: node server/names.test.mjs words
// Two lists: words that are rude wherever they appear, and words that only count on their own ("ass" yes, "Cassie" no). When in doubt a word is left out: many are somebody's real name
const Names = (function () {
  const WORDS = 'ZnVjayBwaHVjayBmdmNrIG1vdGhlcmYgYnVsbHNoaXQgc2hpdGhlYWQgc2hpdHR5IHNoaXRmYWNlIGFzc2hvbGUgYXJzZWhvbGUgYXNzaGF0IGR1bWJhc3MgamFja2FzcyBiaXRjaCBiaWF0Y2ggY3VudCB3aG9yZSBuaWdnZXIgbmlnZ2EgZmFnZ290IGNvY2tzdWNrIGRpY2toZWFkIGRpY2tmYWNlIGRpY2tzdWNrIHN1Y2tteWRpY2sgc3Vja215Y29jayBiaWdkaWNrIGJsb3dqb2IgaGFuZGpvYiByaW1qb2IgY3Vtc2hvdCBjdW1zbHV0IGRlZXB0aHJvYXQgbWFzdHVyYmF0IGplcmtvZmYgaml6eiBkaWxkbyB2YWdpbmEgcGVuaXMgY2xpdG9yIG9yZ2FzbSBwb3JuaHViIHBvcm5zdGFyIGdhbmdiYW5nIGJ1a2tha2UgaGVudGFpIGhpdGxlciBzaWVnaGVpbCB3aGl0ZXBvd2VyIGtpbGx5b3Vyc2VsZiBwZWRvcGhpbCBwYWVkb3BoaWwgd2V0YmFjayB0b3dlbGhlYWQgcmFnaGVhZCByZXRhcmRlZCBzY2hlaXNzIGFyc2NobG9jaCBmb3R6ZSBodXJlbnNvaG4gd2ljaHNlciB3aXhlciBzY2hsYW1wZSBzY2h3dWNodGVsIGthbmFrZSBqdWRlbnNhdSBoYWtlbmtyZXV6IGdlZmlja3QgZmlja2RpY2ggbWllcmRhIHBlbmRlaiBjb2pvbmVzIGhpam9wdXRhIGhpanVlcHV0YSBoaWpvZGVwdXRhIG1hbHBhcmlkbyBtYXJpY29uIGNoaW5nYWRhIGdpbGlwb2xsYXMgcHV0YWluIGNvbm5hcmQgY29ubmFzc2Ugc2Fsb3BlIGVuY3VsZSBjYXp6byB2YWZmYW5jdWxvIHN0cm9uem8gc3Ryb256YSBwdXR0YW5hIG1pbmNoaWEg2LTYsdmF2YjYtyDZgtit2KjZhyDZhdmG2YrZiNmDINmF2KrZhtin2YMg2YPYs9mF2YMg2YPYs9in2YXZgyDZg9iz2KfYrtiq2YMg5pON5L2gIOiNieS9oOWmiCDojYnms6Xpqawg6IKPIOWCu+mAvCDlgrvlsYQg5YK7YiDnhZ7nrJQg5aaI6YC8IOS7luWmiOeahCDpuKHlt7Qg5bGMIOWpiuWtkCDlppPlpbMg5by65aW4IOeOi+WFq+ibiyDljrvmrbsg6LSx5Lq6IOmYtOiMjiDpmLTpgZMg5bGEIOaAp+S6pCDlgZrniLEg5pel5L2gfHNoaXQgc2hpdHMgc2hpdGUgZnVxIGZjayBmY3VrIHN0ZnUgYXNzIGFzc2VzIGFyc2UgY29jayBjb2NrcyBkaWNrcyB0aXQgdGl0cyB0aXR0aWVzIGJvb2JzIHB1c3N5IHB1c3NpZXMgY3VtIGN1bXMgY3VtbWluZyBzbHV0IHNsdXRzIHNsdXR0eSB3YW5rIHdhbmtlciB3YW5rZXJzIHR3YXQgdHdhdHMgcHJpY2sgcHJpY2tzIGJhc3RhcmQgYmFzdGFyZHMgYW5hbCBhbnVzIHNleCBwb3JuIHBvcm5vIHJhcGUgcmFwZWQgcmFwaXN0IG5hemkgbmF6aXMga2trIGt5cyBwZWRvIHBlZG9zIHBhZWRvIGZhZyBmYWdzIGZhZ290IHNwaWMgc3BpY3MgY2hpbmsgY2hpbmtzIGdvb2sgZ29va3MgdHJhbm55IHJldGFyZCByZXRhcmRzIHBpc3MgbWlsZiBob3JueSBpbmNlc3QgbW9sZXN0ZXIgZmljayBmaWNrZW4gZmlja2VyIGFyc2NoIGh1cmUgaHVyZW4gbnV0dGUgbnV0dGVuIHRpdHRlbiBzcGFzdCBzcGFzdGkgbmVnZXIgcHV0YSBwdXRhcyBwdXRvIHB1dG9zIHB1dGl0YSBjdWxvIGN1bGVybyBwb2xsYSBwb2xsYXMgY2/Fi28gdmVyZ2EgbWFyaWNhIG1hbWFkYSBjaGluZ2EgY2hpbmdhciBjYWJyb24gZm9sbGFyIGhkcCBtZXJkZSDZg9izINiy2Kgg2LLYqNmKINiy2KjYsSDYt9mK2LIg2LfZitiy2YMg2K7YsdinINi52LHYtSBjbm0gbm1zbA==';
  const [ANY, WHOLE] = new TextDecoder().decode(Uint8Array.from(atob(WORDS), c => c.charCodeAt(0))).split('|').map(s => s.split(' ')), known = new Map();
  const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', '$': 's', '!': 'i', '|': 'i', 'а': 'a', 'е': 'e', 'о': 'o', 'с': 'c', 'р': 'p', 'х': 'x', 'у': 'y', 'і': 'i', 'к': 'k', 'ة': 'ه', 'ى': 'ي' };
  function check(n) {
    // ñ stays a letter of its own, all other accents go
    const s = n.normalize('NFC').toLowerCase().replace(/ñ/g, 'ŋ').replace(/ß/g, 'ss').normalize('NFKD').replace(/[\u0300-\u036f\u0640\u064b-\u0655]/g, '').replace(/[аеосрхуікةى]/g, c => LEET[c]);
    return [s.replace(/[013457@$!|8]/g, c => LEET[c]), s.replace(/[0-9]/g, '')].some(v => {
      const all = v.replace(/[^\p{L}]/gu, ''), few = w => [w, w.replace(/(.)\1{2,}/gu, '$1$1'), w.replace(/(.)\1{2,}/gu, '$1')];
      return [...few(all), all.replace(/(.)\1+/gu, '$1')].some(w => ANY.some(x => w.includes(x))) || [all, ...v.split(/[^\p{L}]+/u)].some(w => few(w).some(x => WHOLE.includes(x)));
    });
  }
  function rude(n) { if (typeof n !== 'string') return false; if (!known.has(n)) { if (known.size > 500) known.clear(); known.set(n, check(n)); } return known.get(n); }
  // the second Mochi at a table is Mochi 2
  function free(n, taken) { const has = taken.map(x => String(x).toLowerCase()); let q = n, i = 2; while (has.includes(q.toLowerCase())) q = n + ' ' + i++; return q; }
  // for somebody who comes back: whoever was Mochi 2 stays Mochi 2
  function keep(n, now, taken) { return now && now.startsWith(n + ' ') && /^ \d+$/.test(now.slice(n.length)) && !taken.includes(now) ? now : free(n, taken); }
  return { rude, nice: n => rude(n) ? 'Player' : n, free, keep, words: () => [ANY, WHOLE] };
})();
  return { Names };
  })();
  M.bots = (function () {
// Computer players for the beta games. They live at the table, on the server, so every phone sees the same ones doing the same things.
// Levels: 0 easy, 1 medium, 2 hard. A computer player is an ordinary entry in S.P with bot: level + 1
const CAST = [['Grandma', 'gma'], null, ['Grandpa', 'gpa']], PETS = [['Fox', 'fox'], ['Bear', 'bear'], ['Owl', 'owl'], ['Penguin', 'penguin'], ['Moose', 'moose'], ['Panda', 'panda'], ['Raccoon', 'raccoon'], ['Koala', 'koala'], ['Frog', 'frog'], ['Cat', 'cat']];
const human = p => !p.bot, here = p => p.on && !p.bot, rnd = (a, b) => a + Math.random() * (b - a), wide = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1; // wide: -1 to 1, mostly near 0
function newBot(P, lv) {
  if (![0, 1, 2].includes(lv)) return null; const used = a => P.some(p => p.a === a); let c = CAST[lv]; if (!c || used(c[1])) c = PETS.find(x => !used(x[1])); if (!c) return null;
  let n = 1; while (P.some(p => p.k === 'cpu' + n)) n++; return { k: 'cpu' + n, name: c[0], a: c[1], bot: lv + 1, on: true, in: false, w: 0 };
}

// ---- Tram Dash. The same traffic as on the phones (tram/index.html, LANES): a test compares the two
const LANES = [[1, 'river', 3, 3, -.9, 12], [2, 'river', 4, 2, 1.3, 13], [3, 'river', 2, 3, -1.2, 12], [4, 'river', 3, 3, .95, 13.5], [6, 'road', 3, 2, 1, 15], [7, 'road', 1, 3, -2, 12], [8, 'road', 3, 2, -1.25, 14], [9, 'road', 1, 3, 1.6, 12]].map(([row, type, len, n, v, L]) => ({ row, type, len, n, v, L }));
const AT = {}; for (const l of LANES) AT[l.row] = l; const mod = (a, n) => ((a % n) + n) % n;
const mulOf = lv => 1 + (Math.min(lv, 8) - 1) * .18, STARTS = [4, 3, 5, 2, 6, 1, 7, 0];
function hit(row, x, t, mul, m = 0) { // would something happen to a player here at this moment? m: how much room to leave
  const l = AT[row]; if (!l) return false; let on = false;
  for (let i = 0; i < l.n; i++) { const a = mod(i * l.L / l.n + l.v * mul * t + row * 1.7, l.L) - l.len; if (l.type === 'road') { if (x + .82 + m > a + .08 && x + .18 - m < a + l.len - .08) return true; } else if (x + .5 > a + .05 + m && x + .5 < a + l.len - .05 - m) on = true; }
  return l.type === 'river' && (!on || x < -.5 + m || x > 8.5 - m);
}
// the shortest pause between hops (seconds), how long they rest at the start and halfway, and how often they hop without looking
const RACER = [{ wait: [.38, .5], rest: [3, 6.5], slip: .075 }, { wait: [.3, .4], rest: [1.4, 3.6], slip: .04 }, { wait: [.2, .3], rest: [.6, 1.9], slip: .015 }], HOP = .12;
const racer = (x, t, lv) => ({ x, r: 10, at: t, go: t + rnd(...RACER[lv].rest), plan: null });
// the quickest safe way from here to a free square: tries every moment and direction, soonest arrival first
function route(x0, r0, t0, first, mul, wait, rest, free) {
  const D = .1, Q = [[{ x: x0, r: r0, t: t0, up: null, w: first }]], seen = new Set();
  for (let q = 0; q < 170; q++) for (const s of Q[q] || []) {
    const key = s.r + ',' + Math.round(s.x * 2) + ',' + Math.round(s.t * 5); if (seen.has(key)) continue; seen.add(key); const l = AT[s.r], v = l && l.type === 'river' ? l.v * mul : 0;
    for (let d = l ? 0 : s.w; d < (l ? 3 : s.w + 4); d += D) {
      const t = s.t + d, x = s.x + v * d; if (l && hit(s.r, x, t, mul, d || s.up ? .07 : 0)) break; if (d < s.w - .001) continue;
      if (s.r === 1) { const c = free.find(f => Math.abs(x - f * 2) < .45); if (c !== undefined) { const P = [{ goal: c, t }]; for (let n = s; n.up; n = n.up) P.unshift({ x: n.x, r: n.r, t: n.t - HOP }); return P; } }
      for (const [dx, dr] of [[0, -1], [1, 0], [-1, 0]]) { const r = s.r + dr; let nx = x + dx; if (r < 1 || nx < -.4 || nx > 8.4) continue; const m = AT[r]; if (!m || m.type === 'road') nx = Math.round(nx); if (hit(r, nx, t + HOP, mul, .07)) continue; const i = Math.round((t + HOP - t0) / D); (Q[i] ||= []).push({ x: nx, r, t: t + HOP, up: s, w: r === 5 && s.r === 6 ? rest : wait }); }
    }
  }
  return null;
}
// moves computer player b on to time t. -> null, or what to tell the phones: {op: 'm'|'x'|'goal', …}
function drive(b, t, mul, lv, free, home) {
  if (b.dead) { if (t >= b.dead) { Object.assign(b, racer(home, t, lv)); delete b.dead; } return null; }
  if (t < b.at) return null; if (b.goal !== undefined) { const s = b.goal; delete b.goal; return { op: 'goal', s }; }
  const l = AT[b.r], v = l && l.type === 'river' ? l.v * mul : 0, x = b.x + v * (t - b.at), R = RACER[lv];
  if (hit(b.r, x, t, mul)) { b.dead = t + .9; b.plan = null; return { op: 'x', wet: l.type === 'river' }; } if (!free.length) return null;
  if (b.plan && b.plan.length && !free.includes(b.plan.at(-1).goal)) b.plan = null; // somebody else took that square: think again
  if (!b.plan) { if (t < (b.wait || 0)) return null; b.plan = route(x, b.r, t, Math.max(0, b.go - t), mul, rnd(...R.wait), rnd(...R.rest), free); if (!b.plan) { b.wait = t + .8; if (l && t > b.go && b.r > 1) b.plan = [{ x, r: b.r - 1, t }]; else return null; } b.slip = b.plan.findIndex(m => m.r && Math.random() < R.slip); b.i = 0; }
  const m = b.plan[0]; if (!m) { b.plan = null; return null; } const oops = b.i === b.slip && t >= b.go && m.t - t > .15 && b.r > 1; if (t < m.t && !oops) return null;
  if (m.goal !== undefined) { b.x = m.goal * 2; b.r = 0; b.at = t + HOP; b.goal = m.goal; b.plan = null; return null; }
  b.plan.shift(); b.i++; let nx = m.x, r = m.r; if (oops) { r = b.r - 1; nx = x; b.plan = null; } const q = AT[r]; if (!q || q.type === 'road') nx = Math.round(nx); else if (!oops) nx += q.v * mul * (t - m.t);
  b.x = nx; b.r = r; b.at = t + HOP; b.go = b.at + R.wait[0]; return { op: 'm', x: nx, r };
}

// ---- Sachertorte Stack: how far off they let go, in the kitchen's 360 (a perfect layer is within 4.4)
const aim = (lv, n) => wide() * [30, 17, 10][lv] * (1 + n * [.05, .035, .025][lv]);
// ---- Ankeruhr Says: which figure they get wrong, or -1. The longer the parade, the sooner they lose the thread
const slip = (lv, n) => Math.random() < 1 / (1 + Math.exp(([5, 8, 11.5][lv] - n) / .9)) ? Math.floor(n * Math.sqrt(Math.random())) : -1;
// ---- Spot the Difference: how long until they find the next one
const look = (lv, found) => (rnd(...[[26, 60], [15, 38], [8, 22]][lv]) * (1 + found * .08)) * 1000;
  return { STARTS, aim, drive, human, look, mulOf, newBot, racer, rnd, slip };
  })();
  M.race = (function () {
// Tram Dash races: one of these per race, and it is the referee. Phones steer their own character and tell the others where it hopped;
// the clock, who got a square first, who is out and who has won are all decided here.
const { Names } = M.rude;
const { newBot, human, racer, drive, mulOf, STARTS } = M.bots;

const RULES = { players: 8, squares: 5, ready: 4000, level: 60000, gap: 5000, empty: 600000, burst: 130 };
const COLS = 9, clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);

// who goes on after a level? Fewest squares are out, unless everybody left has the same. A phone that is gone at the end of a level is out too
function judge(P, sq) {
  const act = P.filter(p => p.in), has = k => Object.values(sq).filter(x => x === k).length, n = act.map(p => has(p.k)), min = Math.min(...n), level = n.every(x => x === min);
  const out = act.filter((p, i) => !p.on || (!level && n[i] === min)).map(p => p.k); return { out, tie: level && !out.length, left: act.filter(p => !out.includes(p.k)).map(p => p.k) };
}

class Race extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage.kv; this.S = this.kv.get('S') || null; this.rate = new WeakMap(); this.B = {}; if (this.S && this.S.phase === 'run') this.run(); }
  // S.duo: only two players, so best of three levels
  // S = { code, phase: lobby | run | gap | done, lv, t0, due, sq: { square: player }, dry, P: [{ k, name, a, on, in, out, w }], res, win }
  async save() { this.kv.put('S', this.S); await this.ctx.storage.setAlarm(this.S.due); }
  tell(o, not) { const m = JSON.stringify(o); for (const ws of this.ctx.getWebSockets()) if (ws !== not && ws.deserializeAttachment()) try { ws.send(m); } catch (e) {} }
  async push() { await this.save(); const now = Date.now(); this.tell({ op: 's', S: this.S, now }); await this.list(); }
  // the home screens show races that are waiting for players
  async list() {
    const S = this.S, on = S && S.phase === 'lobby' ? S.P.filter(p => p.on && human(p)) : [], v = on.length ? { ...(S.f ? { f: 1 } : {}), code: S.code, ts: Date.now(), seats: on.map(p => [p.k, p.name, p.a]) } : null, key = v && JSON.stringify(v.seats);
    if (key === this.told) return; this.told = key; await this.env.GROUP.get(this.env.GROUP.idFromName('main')).note('race/' + S.code, v);
  }
  async fetch(req) {
    const k = req.headers.get('x-player'), u = new URL(req.url), code = u.searchParams.get('c'), [client, server] = Object.values(new WebSocketPair()), res = () => new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'hc' } });
    const no = (c, why) => { server.accept(); server.close(c, why); return res(); };
    if (!this.S && u.searchParams.get('new') !== '1') return no(4004, 'gone');
    if (!(await this.env.GROUP.get(this.env.GROUP.idFromName('main')).sits(k, this.S ? this.S.P.filter(human).map(p => p.k).filter(x => x !== k) : [], 'race/' + code))) return no(4004, 'gone'); // locked out, or somebody here has hidden them
    const pub = u.searchParams.get('app') === 'tiny' || u.searchParams.get('f') === '1'; if (pub && (!this.S || this.S.phase === 'lobby') && await this.rests()) return no(4004, 'off'); // switched off in Teeny, see party.js
    if (!this.S && u.searchParams.get('new') !== '1') return no(4004, 'gone'); // closed while we were asking
    if (!this.S) this.S = { code, phase: 'lobby', lv: 0, t0: 0, due: Date.now() + RULES.empty, sq: {}, dry: 0, P: [], res: null, win: '', ...(pub ? { pub: 1 } : {}) };
    if (u.searchParams.get('f') === '1' && !this.S.P.length) this.S.f = 1; // only people who know somebody here see this table on their home page
    const S = this.S; let p = S.P.find(x => x.k === k);
    if (!p) { if (S.P.length >= RULES.players) { const i = S.phase !== 'lobby' ? -1 : S.P.some(x => !x.on) ? S.P.findIndex(x => !x.on) : S.P.findLastIndex(x => x.bot); if (i < 0) return no(4005, 'full'); S.P.splice(i, 1); } S.P.push(p = { k, name: 'Player', a: '', on: false, in: false, out: 0, w: 0 }); }
    for (const ws of this.ctx.getWebSockets(k)) { ws.serializeAttachment(null); ws.close(4001, 'elsewhere'); }
    this.ctx.acceptWebSocket(server, [k]); server.serializeAttachment({ k, r: 10 }); await this.save(); return res(); // the phone says hi next
  }
  async webSocketMessage(ws, msg) {
    const a = ws.deserializeAttachment(), now = Date.now(); if (!a || typeof msg !== 'string' || msg.length > 500) return;
    const q = this.rate.get(ws) || { n: 0, t: 0 }; if (now - q.t > 10000) { q.t = now; q.n = 0; } this.rate.set(ws, q); if (++q.n > RULES.burst) return ws.close(4008, 'too fast');
    let m; try { m = JSON.parse(msg); } catch (e) { return; } const S = this.S; if (!m || !S) return; const p = S.P.find(x => x.k === a.k); if (!p) return;
    if (m.op === 'time') return ws.send(JSON.stringify({ op: 'time', c: m.c, now }));
    if (m.op === 'hi') { p.on = true; p.left = false; p.name = Names.keep(Names.nice(clean(m.n, 12) || 'Player'), p.name, S.P.filter(x => x !== p).map(x => x.name)); p.a = /^[a-z]{1,12}$/.test(m.a) ? m.a : p.a; const H = S.phase === 'lobby' ? S.P.filter(x => x.on && human(x)) : []; if (H.length > 1) this.ctx.waitUntil(this.env.GROUP.get(this.env.GROUP.idFromName('main')).together(H.map(x => [x.k, x.name, x.a]), now, true)); return this.push(); }
    if (m.op === 'leave') { ws.serializeAttachment(null); ws.close(4000, 'bye'); return this.gone(a.k, true); }
    if (m.op === 'bot' || m.op === 'unbot') { if (S.phase !== 'lobby') return; if (m.op === 'unbot') S.P = S.P.filter(x => !(x.bot && x.k === m.k)); else { const b = S.P.length < RULES.players && newBot(S.P, m.lv); if (b) S.P.push({ ...b, out: 0 }); } return this.push(); }
    if ((m.op === 'start' || m.op === 'again') && S.pub) { if (await this.rests()) return this.S === S && (S.phase === 'lobby' || S.phase === 'done') ? this.shut() : undefined; if (this.S !== S) return; }
    if (m.op === 'start') return S.phase === 'lobby' || S.phase === 'done' ? this.start() : undefined;
    if (m.op === 'again') { if (S.phase !== 'done') return; this.lobby(); return this.push(); }
    if (m.op === 'watch') { if (!S.ask) return; S.ask = false; S.watch = true; S.skip = []; S.due = now + 1500; return this.push(); }
    if (m.op === 'skip') { if (!['run', 'gap'].includes(S.phase) || !this.bots()) return; S.skip = [...new Set([...(S.skip || []), p.k])]; this.enough(); return this.push(); }
    if (S.phase !== 'run' || !p.in || now < S.t0 - 250 || m.lv !== S.lv) return;
    if (m.op === 'm') { // a hop: at most one row at a time
      if (!Number.isFinite(m.x) || !Number.isFinite(m.t) || !Number.isInteger(m.r) || m.r < 1 || m.r > 10 || m.x < -1 || m.x > COLS || Math.abs(m.r - a.r) > 1) return;
      a.r = m.r; ws.serializeAttachment(a); return this.tell({ op: 'm', k: a.k, x: m.x, r: m.r, t: m.t, lv: S.lv }, ws);
    }
    if (m.op === 'x') { a.r = 10; ws.serializeAttachment(a); return this.tell({ op: 'x', k: a.k, lv: S.lv, wet: !!m.wet }, ws); }
    if (m.op === 'goal') {
      if (!Number.isInteger(m.s) || m.s < 0 || m.s >= RULES.squares || a.r !== 1) return; a.r = 10; ws.serializeAttachment(a);
      if (S.sq[m.s]) return ws.send(JSON.stringify({ op: 'no', s: m.s, k: S.sq[m.s] })); return this.got(p, m.s);
    }
  }
  got(p, s) { const S = this.S; S.sq[s] = p.k; p.w++; this.tell({ op: 'got', k: p.k, s, lv: S.lv }); if (Object.keys(S.sq).length >= RULES.squares) this.end(); return this.push(); }
  // the computer players, while a level is on
  run() { clearTimeout(this.timer); if (this.S && this.S.phase === 'run' && this.S.P.some(p => p.in && p.bot)) this.timer = setTimeout(() => this.tick(), 50); }
  tick() {
    const S = this.S; if (!S || S.phase !== 'run') return; const t = (Date.now() - S.t0) / 1000 + 100, mul = mulOf(S.lv); let thought = 0;
    if (t >= 100 && Date.now() < S.due) for (const p of S.P) {
      if (!p.bot || !p.in) continue; const home = STARTS[S.P.indexOf(p) % 8], free = [0, 1, 2, 3, 4].filter(s => !S.sq[s]); let b = this.B[p.k]; if (!b || b.lv !== S.lv) { b = this.B[p.k] = racer(home, t, p.bot - 1); b.lv = S.lv; }
      if (!b.plan && thought) continue; const had = b.plan, m = drive(b, t, mul, p.bot - 1, free, home); if (!had && b.plan) thought = 1; if (!m) continue; // only one of them plans its way at a time
      if (m.op === 'm') this.tell({ op: 'm', k: p.k, x: +m.x.toFixed(3), r: m.r, t: +b.at.toFixed(3), lv: S.lv }); else if (m.op === 'x') this.tell({ op: 'x', k: p.k, lv: S.lv, wet: m.wet });
      else { this.B[p.k] = { ...racer(home, t, p.bot - 1), lv: S.lv }; if (S.sq[m.s]) this.tell({ op: 'x', k: p.k, lv: S.lv, wet: false }); else this.got(p, m.s); if (S.phase !== 'run') return; }
    }
    this.run();
  }
  lobby() { const S = this.S; S.phase = 'lobby'; S.P = S.P.filter(p => p.on); for (const p of S.P) { p.in = false; p.out = 0; p.w = 0; p.lw = 0; } S.sq = {}; S.lv = 0; S.win = ''; S.res = null; S.ask = S.watch = false; S.skip = []; S.due = Date.now() + RULES.empty; }
  async start() { this.lobby(); const S = this.S; if (S.P.length < 2) return this.push(); for (const p of S.P) p.in = true; const H = S.P.filter(p => p.on && human(p)); if (H.length > 1) this.ctx.waitUntil(this.env.GROUP.get(this.env.GROUP.idFromName('main')).together(H.map(p => [p.k, p.name, p.a]))); S.dry = 0; S.duo = S.P.length === 2; this.level(1); return this.push(); }
  level(n) { const S = this.S, now = Date.now(); S.phase = 'run'; S.lv = n; S.sq = {}; S.res = null; S.t0 = now + RULES.ready; S.due = S.t0 + RULES.level; for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a) { a.r = 10; ws.serializeAttachment(a); } } this.B = {}; this.run(); }
  end() {
    const S = this.S, r = judge(S.P, S.sq); S.dry = Object.keys(S.sq).length ? 0 : S.dry + 1; let won = '';
    if (S.duo && r.out.length === 1 && S.P.every(p => !p.in || p.on)) { const w = S.P.find(p => p.k === r.left[0]); w.lw++; won = w.k; if (w.lw < 2) { r.left.push(r.out[0]); r.out = []; } }
    for (const p of S.P) if (r.out.includes(p.k)) { p.in = false; p.out = S.lv; }
    S.res = { out: r.out, tie: r.tie, won, sq: S.sq }; S.phase = 'gap'; S.due = Date.now() + RULES.gap;
    if (r.left.length < 2 || S.dry >= 3) this.finish(r.left.length === 1 ? r.left[0] : ''); // three levels in a row without a single square: nobody is playing
    else this.only();
  }
  // only computers left: the people decide whether to keep watching. One who wants to is enough; it ends when everybody has had enough
  bots() { const A = this.S.P.filter(p => p.in); return A.length > 1 && !A.some(human); }
  only() { const S = this.S; if (S.phase === 'gap' && !S.watch && this.bots()) { S.ask = true; S.skip = []; S.due = Date.now() + RULES.empty; } }
  best() { this.finish(this.S.P.filter(p => p.in).sort((a, b) => b.w - a.w)[0].k); }
  enough() { const S = this.S, on = S.P.filter(p => p.on && human(p)); if ((S.phase === 'run' || S.phase === 'gap') && this.bots() && on.length && on.every(p => (S.skip || []).includes(p.k))) this.best(); }
  finish(win) { const S = this.S; S.ask = false; S.phase = 'done'; S.win = win; S.due = Date.now() + RULES.empty; }
  async gone(k, left) {
    const S = this.S; if (!S) return; const p = S.P.find(x => x.k === k); if (!p) return; p.on = false;
    if (left) { p.left = true; if (p.in && (S.phase === 'run' || S.phase === 'gap')) { p.in = false; p.out = S.lv; const act = S.P.filter(x => x.in); if (act.length < 2 || !act.some(human) && !S.P.some(x => x.on && human(x))) { S.res = { out: [k], tie: false, sq: S.sq }; this.finish(act.length ? act.sort((a, b) => b.w - a.w)[0].k : ''); } else this.only(); } else if (S.phase === 'lobby' || S.phase === 'done') S.P = S.P.filter(x => x !== p); }
    this.enough();
    if (!S.P.some(x => x.on && human(x)) && S.phase !== 'run' && S.phase !== 'gap') S.due = Math.min(S.phase === 'lobby' ? Infinity : S.due, Date.now() + (S.P.every(x => x.left || x.bot) ? 0 : S.phase === 'lobby' ? 12 * 36e5 : RULES.empty)); // a waiting room stays half a day for whoever was invited
    return this.push();
  }
  rests() { return this.env.GROUP.get(this.env.GROUP.idFromName('main')).rests('tram'); }
  async shut() { for (const ws of this.ctx.getWebSockets()) { ws.serializeAttachment(null); ws.close(4004, 'off'); } this.S.phase = 'over'; await this.list(); this.S = null; return this.ctx.storage.deleteAll(); }
  async kick(k) { for (const ws of this.ctx.getWebSockets(k)) { ws.serializeAttachment(null); ws.close(4004, 'gone'); } await this.gone(k, true); } // locked out while sitting here
  async webSocketClose(ws, code) { const a = ws.deserializeAttachment(); try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {} if (a) { ws.serializeAttachment(null); await this.gone(a.k, false); } }
  async webSocketError(ws) { const a = ws.deserializeAttachment(); if (a) { ws.serializeAttachment(null); await this.gone(a.k, false); } }
  async alarm() {
    const S = this.S; if (!S) return; if (Date.now() < S.due - 20) return this.ctx.storage.setAlarm(S.due);
    if (S.phase === 'run') this.end(); else if (S.phase === 'gap') if (S.ask) this.best(); else this.level(S.lv + 1);
    else if (S.P.some(p => p.on && human(p))) S.due = Date.now() + RULES.empty;
    else { S.phase = 'over'; await this.list(); this.S = null; return this.ctx.storage.deleteAll(); }
    return this.push();
  }
}
  return { Race };
  })();
  M.moth = (function () {
// Moth Ahoy: one of the team steers a little boat across a dark pond, everybody else shines a lamp. The boat has no engine and no sail:
// a moth on a string tows it, and moths fly to the light. So the lamps show the rocks and pull the boat towards them, at the same time.
// One team, 15 ponds, three boats. Nobody can do it alone: without a lamp the boat never moves, and without somebody at the helm it only goes straight on, onto the first rock.
// The phone of whoever steers sails the boat (SIM in party/moth.js) and tells the table where it is; the lamps go from phone to phone. The table keeps the clock,
// deals out the helm and the lamps, and checks what it's told. Every phone knows the whole pond and draws only what is lit: there's nobody to cheat but your own team
const human = p => !p.bot, here = S => S.P.filter(p => p.on && human(p)), who = (S, k) => S.P.find(p => p.k === k), NEXT = 45e3, MIN = 6e4;
// the pond is 360 x 600 on every phone. BR: the boat, V: its best speed, M: how far a moth can see a light, X0 to X1 and Y0 to Y1: where the boat can be
const PO = { W: 360, H: 600, BR: 11, V: 50, M: 120, X0: 34, X1: 326, Y0: 36, Y1: 566, GOT: 23, DOCK: 27, LOG: 24, LR: 8, DUCK: 15 }, TOP = 15, SHOW = 3200;
const spot = n => n < 2 ? 58 : n < 3 ? 52 : n < 4 ? 48 : 44; // how big a lamp's light is, with n lamps
// with 2 or 3 lamps each one reaches only its own stretch of the pond, so the boat goes from lamp to lamp. In the middle of a stretch the moth can't see any other lamp's light
const reach = (i, n) => n < 2 ? [0, 600] : n < 3 ? [[250, 600], [0, 350]][i] : [[375, 600], [165, 435], [0, 225]][i % 3];
const logX = (g, t) => g[0] + g[2] * Math.sin(2 * Math.PI * t / g[3] + g[4]); // a drifting log: [x, y, how far it drifts, seconds there and back, where it begins], t: seconds since the start

// ---- the ponds. lv: 1 to 15. From 6 on logs drift about, from 11 on ducks sleep in the reeds: light wakes them, and then they swim after it
const ANTS = [1, 1, 2, 2, 3, 2, 2, 3, 3, 4, 2, 3, 3, 4, 4], LOGS = [0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 0, 1, 1, 1, 2], DUCKS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 2];
const plan = lv => { const tier = (lv - 1) / 5 | 0; return { tier, ants: ANTS[lv - 1], logs: LOGS[lv - 1], ducks: DUCKS[lv - 1], rocks: 6 + Math.round(lv * .55) + (tier < 1 ? 1 : 0) - LOGS[lv - 1] }; };
const mix = (a, R) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dist = (a, b, c, d) => Math.hypot(a - c, b - d), G = 8, GW = 45, GH = 75, cell = (x, y) => Math.min(GH - 1, y / G | 0) * GW + Math.min(GW - 1, x / G | 0), mid = c => [c % GW * G + G / 2, (c / GW | 0) * G + G / 2];
function open(p, room = 5, ducks = 0) { // the squares of a grid where the boat has room; 0: none, 3: where logs drift, so better not stay there. ducks: how far to keep away from them
  const F = new Uint8Array(GW * GH); for (let c = 0; c < F.length; c++) { const [x, y] = mid(c); F[c] = x >= PO.X0 && x <= PO.X1 && y >= PO.Y0 && y <= PO.Y1 && p.R.every(r => dist(x, y, r[0], r[1]) >= r[2] + PO.BR + room) && (!ducks || p.Q.every(q => dist(x, y, q[0], q[1]) >= ducks)) ? p.G.some(g => Math.abs(g[1] - y) < 23) ? 3 : 1 : 0; } return F;
}
function far(F, x, y) { // how far it is to every open square from here (99999: no way), and where from
  const D = new Float64Array(F.length).fill(99999), from = new Int32Array(F.length).fill(-1), s = cell(x, y); D[s] = 0; let Q = [s], on = new Uint8Array(F.length);
  while (Q.length) { const N = []; for (const c of Q) { on[c] = 0; const cx = c % GW, cy = c / GW | 0; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const u = cx + dx, v = cy + dy, e = v * GW + u; if (!dx && !dy || u < 0 || v < 0 || u >= GW || v >= GH || !F[e] || dx && dy && (!F[cy * GW + u] || !F[v * GW + cx])) continue; const d = D[c] + G * F[e] * (dx && dy ? 1.4142 : 1); if (d < D[e] - .01) { D[e] = d; from[e] = c; if (!on[e]) { on[e] = 1; N.push(e); } } } } Q = N; } return { D, from };
}
const orders = n => n < 2 ? [[0]] : orders(n - 1).flatMap(o => [...Array(n).keys()].map(i => [...o.slice(0, i), n - 1, ...o.slice(i)]));
function route(p, F) { // the shortest way that picks everybody up: {len, way: [[x, y]…]}, or null
  const K = [[p.s[0], PO.Y1 - 2], ...p.A, [p.d, PO.Y0 + 6]], n = p.A.length, all = K.map(k => far(F, ...k)), L = (i, j) => all[i].D[cell(...K[j])]; let best = null, len = 99999;
  for (const o of orders(n)) { let l = L(0, o[0] + 1); for (let i = 1; i < n; i++) l += L(o[i - 1] + 1, o[i] + 1); l += L(o[n - 1] + 1, n + 1); if (l < len) { len = l; best = [0, ...o.map(i => i + 1), n + 1]; } }
  if (!best) return null; const way = [K[0]]; for (let i = 1; i < best.length; i++) { const { from } = all[best[i]]; let c = cell(...K[best[i - 1]]); while (from[c] >= 0) { c = from[c]; way.push(mid(c)); } way.push(K[best[i]]); } return { len, way, order: best.slice(1, -1).map(i => i - 1) };
}
function pond(lv, R = Math.random) { // {s: [where the boat starts], d: the dock, R: rocks [x, y, r], A: lost ants, G: logs, Q: ducks, len}
  const P = plan(lv), rnd = (a, b) => a + R() * (b - a), int = Math.round;
  for (let go = 0; go < 400; go++) {
    const p = { s: [int(rnd(90, 270))], d: 0, R: [], A: [], G: [], Q: [], len: 0 }; do p.d = int(rnd(70, 290)); while (Math.abs(p.d - p.s[0]) < 50); let ok = true;
    const slots = mix([150, 235, 320, 395].slice(0, Math.max(P.logs, 3)), R); for (let i = 0; i < P.logs; i++) { const a = rnd(58, 84); p.G.push([int(rnd(150, 210)), slots[i] + int(rnd(-8, 8)), int(a), +rnd(14, 18).toFixed(1), +rnd(0, 6.2).toFixed(2)]); }
    const offLogs = (y, m) => p.G.every(g => Math.abs(g[1] - y) >= m);
    p.R.push([int(p.s[0] + rnd(-9, 9)), int(rnd(448, 474)), int(rnd(19, 24))]); if (!offLogs(p.R[0][1], p.R[0][2] + 30)) continue; // right in front of the bow: straight on is never the way
    for (let i = 0; i < 700 && p.R.length < P.rocks; i++) {
      const r = int(rnd(13, 26)), x = int(rnd(24, 336)), y = int(rnd(92, 500)), l = x - r - 23, q = 337 - x - r; if (!offLogs(y, r + 32) || dist(x, y, p.s[0], PO.Y1) < r + 62 || dist(x, y, p.d, PO.Y0) < r + 62 || l > 3 && l < 38 || q > 3 && q < 38) continue;
      const near = p.R.map(o => dist(x, y, o[0], o[1]) - r - o[2]); if (near.every(d => d >= 40) || p.R.length > 2 && near.filter(d => d < 40).length === 1 && near.some(d => d > -7 && d < 0) && R() < .5) p.R.push([x, y, r]);
    }
    if (p.R.length < P.rocks - 1) continue;
    const rows = mix([...Array(P.ants).keys()], R); for (const k of rows) { let i = 0, h = 390 / P.ants; for (; i < 90; i++) { const x = int(rnd(44, 316)), y = int(rnd(96 + k * h, 96 + (k + 1) * h)); if (p.R.every(r => dist(x, y, r[0], r[1]) >= r[2] + 26) && offLogs(y, 40) && p.A.every(a => dist(x, y, ...a) >= 80) && dist(x, y, p.s[0], PO.Y1) >= 110 && dist(x, y, p.d, PO.Y0) >= 90 && (P.ants > 1 || Math.abs(x - (p.s[0] + p.d) / 2) > 60)) { p.A.push([x, y]); break; } } if (i > 89) { ok = false; break; } } if (!ok) continue;
    const w = route(p, open(p)); if (!w || w.len > 1500) continue; p.len = int(w.len);
    for (let i = 0; i < 500 && p.Q.length < P.ducks; i++) { const x = int(rnd(46, 314)), y = int(rnd(110, 440)), near = Math.min(...w.way.map(c => dist(x, y, ...c))); if (near < 74 || near > 125 || !p.R.every(r => dist(x, y, r[0], r[1]) >= r[2] + 24) || !offLogs(y, 46) || !p.A.every(a => dist(x, y, ...a) >= 78) || !p.Q.every(q => dist(x, y, ...q) >= 110)) continue; p.Q.push([x, y]); }
    if (p.Q.length < P.ducks) continue; return p;
  }
  return null; // hasn't happened in the test: deal() then tries again
}
const night = (p, lv, lamps) => Math.round((30 + Math.max(0, 4 - lv) * 3 + p.len / PO.V * (3.4 - lv * .05) + p.A.length * 3 + p.G.length * 3 + p.Q.length * 4 + Math.min(lamps, 3) * 4) / 5) * 5; // seconds until the sun comes up

// ---- a game. D.stage: ready (the rules, or what happened: everybody says when), sail, end (home, sunk or sunrise, for a moment). D.turn: who steers, D.K: who has which lamp
const after = (S, k) => { const P = here(S); if (!P.length) return ''; const i = S.P.findIndex(p => p.k === k); for (let n = 1; n <= S.P.length; n++) { const p = S.P[(i + n) % S.P.length]; if (P.includes(p)) return p.k; } return P[0].k; };
const wait = S => { const D = S.D; D.stage = 'ready'; D.ok = {}; D.turn = after(S, D.turn || S.P.at(-1).k); S.due = Date.now() + NEXT; if (here(S).length < 2) hold(S); };
const hold = S => { S.D.hold = true; S.due = Date.now() + 10 * MIN; }; // fewer than two people: everything waits for ten minutes
function lamps(S) { // everybody but whoever steers gets a lamp, bottom to top, the next in line first
  const D = S.D, P = here(S).slice(0, 8), i = P.findIndex(p => p.k === D.turn), K = [...P.slice(i + 1), ...P.slice(0, i)].map(p => p.k); for (const p of P) p.in = true; if (K.join() !== (D.K || []).join()) { D.K = K; D.L = {}; }
}
function deal(S) { // a new pond, or the same again with a little more time
  const D = S.D, now = Date.now(); if (!(who(S, D.turn) || {}).on) D.turn = after(S, D.turn); D.K = null; lamps(S); if (D.why === 'home' || !D.p) { do D.p = pond(D.lv); while (!D.p); D.more = 0; } else D.more += 10;
  D.n++; D.stage = 'sail'; D.hold = false; D.ok = {}; D.why = ''; D.hp = 3; D.got = D.p.A.map(() => 0); D.L = {}; D.B = [D.p.s[0], PO.Y1 - 8, -Math.PI / 2, 0]; D.Q = D.p.Q.map(q => [...q, 0]); D.pull = 0; D.slip = 0; D.bump = 0;
  D.secs = night(D.p, D.lv, D.K.length) + D.more; D.t0 = now + SHOW; D.end = D.t0 + D.secs * 1000; D.at = now; S.due = D.end;
}
function done(S, why) { const D = S.D; D.stage = 'end'; D.how = why; D.t1 = Date.now(); D.spare = Math.max(0, Math.round((D.end - D.t1) / 1000)); D.L = {}; if (why !== 'home') D.boats--; S.due = D.t1 + 2800; }
function over(S, won) { const D = S.D; D.res = { won, ponds: won ? TOP : D.lv - 1 }; D.stage = 'over'; D.hold = false; S.phase = 'done'; S.win = ''; S.due = Date.now() + 10 * MIN; }
const go = S => { const P = here(S); if (S.D.stage === 'ready' && P.length > 1 && P.every(p => S.D.ok[p.k])) deal(S); }, num = (x, a, b) => Number.isFinite(x) && x >= a && x <= b, one = x => Math.round(x * 10) / 10;
const begin = (S, lv, n) => { for (const p of S.P) p.in = p.on; S.phase = 'play'; S.D = { lv, from: lv, boats: 3, n, why: 'new', turn: '' }; wait(S); };
const moth = {
  start(S, o) { if (here(S).length < 2) return false; begin(S, [1, 6, 11].includes(+o) ? +o : 1, 0); },
  msg(S, p, m, api) {
    const D = S.D, now = Date.now(); if (S.phase === 'done' && m.op === 'more') { if (!D.res || D.res.won || here(S).length < 2) return; begin(S, D.lv, D.n); return true; } // the same level, with three new boats
    if (S.phase !== 'play' || m.n !== D.n) return;
    if (D.stage === 'ready') { if (m.op === 'ok' && !D.ok[p.k]) { D.ok[p.k] = 1; go(S); return true; } if (m.op === 'pass' && p.k === D.turn && here(S).length > 1) { D.turn = after(S, p.k); return true; } return; } // rather not steer: the next in line does
    if (D.stage !== 'sail' || D.hold || now < D.t0 - 300 || now > D.end + 300) return; const P = D.p;
    if (m.op === 'l') { // a lamp: where it shines, or off
      const i = D.K.indexOf(p.k); if (i < 0 || !num(m.x, 0, PO.W) || !num(m.y, 0, PO.H)) return; const [a, b] = reach(i, D.K.length), L = [one(m.x), one(Math.max(a, Math.min(b, m.y))), m.on ? 1 : 0, now]; D.L[p.k] = L; if (L[2] && dist(L[0], L[1], D.B[0], D.B[1]) < PO.M + 45) D.pull = now;
      return api.tell({ op: 'l', k: p.k, x: L[0], y: L[1], on: L[2] }, true);
    }
    if (p.k !== D.turn) return; const near = (x, y, r) => dist(D.B[0], D.B[1], x, y) <= r;
    if (m.op === 'b') { // the boat: where, which way, how fast, where the finger points, the ducks
      if (!num(m.x, 0, PO.W) || !num(m.y, 0, PO.H) || !num(m.h, -9, 9) || !num(m.v, 0, 99)) return; const step = dist(m.x, m.y, D.B[0], D.B[1]); if (now - D.pull < 2500) D.slip = 0; else D.slip += step; if (step > 34 + (now - D.at) * PO.V / 800 || D.slip > 60) return; // no faster than a moth, and never without a light
      D.B = [one(m.x), one(m.y), Math.round(m.h * 100) / 100, one(m.v)]; if (Array.isArray(m.q) && m.q.length === P.Q.length && m.q.every(q => Array.isArray(q) && num(q[0], 0, PO.W) && num(q[1], 0, PO.H))) D.Q = m.q.map(q => [one(q[0]), one(q[1]), q[2] ? 1 : 0]);
      D.at = now; api.tell({ op: 'b', t: num(m.t, now - 3000, now + 1000) ? m.t : now, x: D.B[0], y: D.B[1], h: D.B[2], v: D.B[3], q: D.Q, a: Array.isArray(m.a) && num(m.a[0], -99, 460) && num(m.a[1], -99, 700) ? [one(m.a[0]), one(m.a[1])] : 0 }, true); if (now - (D.kept || 0) > 2000) { D.kept = now; api.save(); } return;
    }
    if (m.op === 'got') { if (!Number.isInteger(m.i) || !P.A[m.i] || D.got[m.i] || !near(...P.A[m.i], PO.GOT + 14)) return; D.got[m.i] = 1; return true; }
    if (m.op === 'hit') { if (now - D.bump < 900) return; D.bump = now; if (--D.hp < 1) done(S, 'sunk'); return true; }
    if (m.op === 'home') { if (D.got.includes(0) || !near(P.d, PO.Y0, PO.DOCK + 16)) return; done(S, 'home'); return true; }
  },
  due(S) {
    const D = S.D; if (D.hold) return over(S, false); if (D.stage === 'sail') return done(S, 'dawn'); if (D.stage === 'ready') return here(S).length > 1 ? deal(S) : hold(S);
    if (D.how === 'home') { if (D.lv >= TOP) return over(S, true); D.lv++; } else if (D.boats < 1) return over(S, false); D.why = D.how; wait(S);
  },
  enough(S) { // somebody's phone is gone. The helm goes to the next, and the lamps are dealt out again
    const D = S.D; if (S.phase !== 'play' || D.hold) return; const P = here(S), helm = (who(S, D.turn) || {}).on;
    if (P.length > 1) { if (!helm && D.stage !== 'end') D.turn = after(S, D.turn); if (D.stage === 'sail') lamps(S); return go(S); } if (D.stage === 'sail') D.left = D.end - Math.max(D.t0, Date.now()); if (D.stage !== 'end') hold(S);
  },
  back(S) { // and here they are again, or somebody new: there's a lamp for them
    const D = S.D; if (S.phase !== 'play' || here(S).length < 2) return; if (!D.hold) { if (D.stage === 'sail') lamps(S); return; } D.hold = false; if (!(who(S, D.turn) || {}).on) D.turn = after(S, D.turn);
    if (D.stage === 'sail') { lamps(S); D.t0 = Date.now() + SHOW; D.end = D.t0 + Math.max(8000, D.left); D.at = Date.now(); S.due = D.end; } else { S.due = Date.now() + NEXT; go(S); }
  }
};
  return { moth };
  })();
  M.splash = (function () {
// Splash Brigade: the first game nobody can finish alone. Everybody holds a few pipes, and together they have to lead the water
// from the garden tap to the pool before it is turned on. One team, one yard, 15 levels, three dry towels (each flood costs one).
// The promise of every yard: it can be solved with the pipes the team holds, and never without somebody's. Even the shortest way
// from the tap to the pool, with any pipes you like, has more squares than all hands but one hold together (LEAST below).
const human = p => !p.bot, here = S => S.P.filter(p => p.on && human(p)), who = (S, k) => S.P.find(p => p.k === k), MIN = 6e4;
// sides: 0 up, 1 right, 2 down, 3 left. Pipes: 0 straight (r 0 upright, 1 lying), 1 a corner (r: joins side r and the next one round), 2 a cross: two pipes over each other, water goes straight on
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], TURNS = [2, 4, 1], TOP = 15, STEP = 130, NEXT = 45e3;
const thru = (t, r, side) => t === 2 ? (side + 2) % 4 : t === 0 ? (side % 2 === r ? (side + 2) % 4 : -1) : side === r ? (r + 1) % 4 : side === (r + 1) % 4 ? r : -1; // where water that comes in at a side goes out, or -1
// where the water runs: from the tap above the top row, pipe by pipe. -> {path: [[square, in, out]…], ok: reached the pool, at: the square it couldn't enter, or -1}
function run(D) {
  const at = {}; for (const z of D.Z) if (z.at >= 0) at[z.at] = z; let x = D.a, y = 0, side = 0; const path = [];
  for (;;) {
    if (y === D.H && x === D.b && side === 0) return { path, ok: true, at: -1 }; if (x < 0 || y < 0 || x >= D.W || y >= D.H) return { path, ok: false, at: -1 };
    const c = y * D.W + x, z = at[c], o = z ? thru(z.t, z.r, side) : -1; if (o < 0) return { path, ok: false, at: c }; path.push([c, side, o]); x += DX[o]; y += DY[o]; side = (o + 2) % 4;
  }
}

// ---- the levels. n: how many play, lv: 1 to 15
const HAND = { 2: [4, 5, 6], 3: [4, 5, 6], 4: [4, 5, 5], 5: [3, 4, 5], 6: [3, 4, 4], 7: [3, 3, 3], 8: [3, 3, 3] }, SPARE = [2, 2, 2, 1, 1, 2, 2, 1, 1, 0, 2, 1, 1, 0, 0];
function plan(n, lv) { // pipes in each hand, spare ones among them, the yard, the seconds
  const tier = (lv - 1) / 5 | 0, hand = HAND[n][tier], spare = Math.min(SPARE[lv - 1], hand - 1), len = n * hand - spare, [W, H] = len <= 8 ? [5, 5] : len <= 12 ? [5, 6] : len <= 15 ? [6, 6] : len <= 19 ? [6, 7] : [7, 7];
  return { hand, spare, len, least: (n - 1) * hand + 1, W, H, secs: Math.round((34 + len * 3.4) * (1.35 - lv * .04) / 5) * 5, extra: tier + 2, loop: lv > 7 && lv % 2 === 0 && hand - spare > 3 }; // a loop has three squares a shorter way could leave out
}
const mix = (a, R) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function shortest(W, H, a, b, X, R = Math.random) { // the fewest squares any route from the tap to the pool can have, as a list of them, or null
  const from = { [a]: -1 }; let Q = [a]; const end = (H - 1) * W + b;
  while (Q.length) { const N = []; for (const c of mix(Q, R)) { if (c === end) { const L = []; for (let q = c; q >= 0; q = from[q]) L.push(q); return L; } const x = c % W, y = c / W | 0; for (const d of mix([0, 1, 2, 3], R)) { const u = x + DX[d], v = y + DY[d], e = v * W + u; if (u >= 0 && v >= 0 && u < W && v < H && X[e] === undefined && from[e] === undefined) { from[e] = c; N.push(e); } } } Q = N; } return null;
}
// a random way through an empty yard that needs exactly len pipes, hardly ever running along itself. With loop it crosses itself once
function wander(W, H, a, b, len, loop, touch, R) {
  const seen = {}, path = []; let left = 2500;
  const go = (x, y, side, n, near, crossed) => { // about to enter square x, y from a side, n pipes laid
    if (y === H && x === b && side === 0) return n === len && (!loop || crossed); if (x < 0 || y < 0 || x >= W || y >= H || !--left || left < 0) return false; const c = y * W + x;
    if (seen[c]) { if (!loop || crossed || seen[c].t !== 0 || seen[c].side % 2 === side % 2) return false; const o = (side + 2) % 4; path.push([c, side, o]); if (go(x + DX[o], y + DY[o], side, n, near, true)) return true; path.pop(); return false; }
    if (n >= len || Math.abs(x - b) + H - 1 - y > len - n - 1) return false; let k = 0; for (let d = 0; d < 4; d++) if (d !== side && x + DX[d] >= 0 && x + DX[d] < W && seen[c + DX[d] + DY[d] * W]) k++; if (near + k > touch) return false;
    for (const o of mix([0, 1, 2, 3], R)) if (o !== side) { seen[c] = { side, t: o % 2 === side % 2 ? 0 : 1 }; path.push([c, side, o]); if (go(x + DX[o], y + DY[o], (o + 2) % 4, n + 1, near + k, crossed)) return true; path.pop(); delete seen[c]; } return false;
  };
  return go(a, 0, 0, 0, 0, false) ? path : null;
}
function yard(n, lv, R = Math.random) { // -> {W, H, a, b, X: what stands in the way, T: the pipes, hand by hand, way: one way to do it (only for the test)}
  const p = plan(n, lv), { W, H, len } = p;
  for (let i = 0; i < 4000; i++) {
    const a = R() * W | 0, b = R() * W | 0, loop = p.loop && i < 150; if (!loop && (H + Math.abs(a - b) - len) % 2) continue; const way = wander(W, H, a, b, len, loop, 1 + (i / 60 | 0) + (loop ? 3 : 0), R); if (!way) continue;
    const on = {}, X = {}; for (const [c, s, o] of way) on[c] = on[c] !== undefined ? 2 : s % 2 === o % 2 ? 0 : 1;
    let s; while ((s = shortest(W, H, a, b, X, R)).length < p.least) { const f = s.filter(c => on[c] === undefined); if (!f.length) break; X[f[R() * f.length | 0]] = 1; } if (s.length < p.least) continue; // something stands on every shorter way
    const free = mix([...Array(W * H).keys()].filter(c => on[c] === undefined && !X[c]), R); free.slice(0, Math.min(p.extra, Math.max(0, free.length - 4))).forEach(c => X[c] = 1); for (const c in X) X[c] = R() * 6 | 0;
    const T = Object.values(on).map(t => t === 0 && R() < .22 ? 2 : t); while (T.length < n * p.hand) T.push(R() < .45 ? 1 : R() < .75 ? 0 : 2); return { W, H, a, b, X, T: mix(T, R), way };
  }
  return null; // hasn't happened in the test: start() then tries again
}

// ---- a game. D.stage: ready (the rules, the next yard or another try: everybody says when), lay (the clock runs), flow (the water does)
const wait = S => { S.D.stage = 'ready'; S.D.ok = {}; S.due = Date.now() + NEXT; if (here(S).length < 2) hold(S); };
const hold = S => { S.D.hold = true; S.due = Date.now() + 10 * MIN; }; // fewer than two people: everything waits for ten minutes
function deal(S) { // a new yard, or the same again with a little more time if as many people are here as before
  const D = S.D, P = here(S).slice(0, 8), n = P.length, again = D.why === 'wet' && D.Z && D.n0 === n, L = plan(n, D.lv); for (const p of S.P) p.in = P.includes(p);
  if (again) { const old = [...new Set(D.Z.map(z => z.k))], stay = old.filter(k => P.some(p => p.k === k)), neu = P.map(p => p.k).filter(k => !stay.includes(k)), to = {}; for (const k of old) to[k] = stay.includes(k) ? k : neu.shift(); for (const z of D.Z) { z.k = to[z.k]; z.at = -1; z.r = 0; } D.secs += 15; }
  else { let y; while (!(y = yard(n, D.lv))); Object.assign(D, { W: y.W, H: y.H, a: y.a, b: y.b, X: y.X, n0: n, secs: L.secs }); D.Z = y.T.map((t, i) => ({ t, k: P[i / L.hand | 0].k, at: -1, r: 0 })).sort((p, q) => P.findIndex(x => x.k === p.k) - P.findIndex(x => x.k === q.k) || p.t - q.t); }
  D.n++; D.stage = 'lay'; D.flow = null; D.why = ''; D.ok = {}; D.hold = false; D.t0 = Date.now() + 3500; D.end = D.t0 + D.secs * 1000; S.due = D.end;
}
function water(S) { // it's on: all the way to the pool, or out into the yard
  const D = S.D, f = run(D), now = Date.now(); D.stage = 'flow'; D.hold = false; D.spare = f.ok ? Math.max(0, Math.round((D.end - now) / 1000)) : 0; D.flow = { ...f, t: now + 700 }; if (!f.ok) D.towels--; S.due = D.flow.t + f.path.length * STEP + 2400;
}
function over(S, won) { const D = S.D; D.res = { won, pools: won ? TOP : D.lv - 1 }; D.stage = 'over'; D.hold = false; S.phase = 'done'; S.win = ''; S.due = Date.now() + 10 * MIN; }
const go = S => { const P = here(S); if (S.D.stage === 'ready' && P.length > 1 && P.every(p => S.D.ok[p.k])) deal(S); };
const mine = (S, z, p) => z.k === p.k || !(who(S, z.k) || {}).on; // the pipes of somebody who isn't here are everybody's
const splash = {
  start(S, o) { if (here(S).length < 2) return false; const lv = [1, 6, 11].includes(+o) ? +o : 1; for (const p of S.P) p.in = true; S.phase = 'play'; S.D = { lv, from: lv, towels: 3, n: 0, why: 'new' }; wait(S); },
  msg(S, p, m, api) {
    const D = S.D, now = Date.now(); if (S.phase === 'done' && m.op === 'more') { if (!D.res || D.res.won || here(S).length < 2) return; for (const q of S.P) q.in = q.on; S.phase = 'play'; S.D = { lv: D.lv, from: D.lv, towels: 3, n: D.n, why: 'new' }; wait(S); return true; } // from the same level, with dry towels
    if (S.phase !== 'play' || m.n !== D.n) return; if (m.op === 'ok') { if (D.stage !== 'ready' || D.ok[p.k]) return; D.ok[p.k] = 1; go(S); return true; }
    if (D.stage !== 'lay' || D.hold || now < D.t0 - 150 || now > D.end) return; const N = D.W * D.H, sq = Number.isInteger(m.at) && m.at >= 0 && m.at < N;
    if (m.op === 'point') { if (sq) api.tell({ op: 'point', k: p.k, at: m.at }, true); return; } // "here!"
    const z = Number.isInteger(m.i) && D.Z[m.i]; if (!z || !mine(S, z, p)) return;
    if (m.op === 'back') { if (z.at < 0) return; z.at = -1; z.by = p.k; return true; } if (!Number.isInteger(m.r) || m.r < 0 || m.r >= TURNS[z.t]) return;
    if (m.op === 'put') { if (!sq || D.X[m.at] !== undefined || D.Z.some(q => q !== z && q.at === m.at)) return true; z.at = m.at; } else if (m.op !== 'turn' || z.at < 0) return; // somebody else was quicker: the phone hears how it is
    z.r = m.r; z.by = p.k; if (run(D).ok) water(S); return true;
  },
  due(S) {
    const D = S.D; if (D.hold) return over(S, false); if (D.stage === 'lay') return water(S); if (D.stage === 'ready') return here(S).length > 1 ? deal(S) : hold(S);
    if (D.flow.ok) { if (D.lv >= TOP) return over(S, true); D.lv++; D.why = 'dry'; } else { if (D.towels < 1) return over(S, false); D.why = 'wet'; } wait(S);
  },
  enough(S) { // somebody's phone is gone
    const D = S.D; if (S.phase !== 'play' || D.hold) return; if (here(S).length > 1) return go(S); if (D.stage === 'lay') D.left = D.end - Math.max(D.t0, Date.now()); if (D.stage !== 'flow') hold(S);
  },
  back(S) { // and here they are again, or somebody else
    const D = S.D; if (S.phase !== 'play' || !D.hold || here(S).length < 2) return; D.hold = false; if (D.stage === 'lay') { D.t0 = Date.now() + 3500; D.end = D.t0 + Math.max(5000, D.left); S.due = D.end; } else { S.due = Date.now() + NEXT; go(S); }
  }
};
  return { splash };
  })();
  M.cakewalk = (function () {
// Cake Parade: the blankets and how the cake moves. The table and the phones run this same file (build.py puts it into party/cake.js),
// so a phone can show its own ants walking at once, and still everybody agrees on what the cake has touched: only the table decides that.
// The cake is a row of points with a straight, soft piece of cake between neighbours. Every point has its own ants and one player who leads them.
// A piece stretches a little and squashes a little. When it can't any more, the ants on its ends stop: nobody can pull the others along.
const W = 360, R = 13, HOME = 116, STEP = 1000 / 30, SPEED = 3, TIP = 13, LINK = { 2: 110, 3: 76, 4: 62, 5: 55, 6: 50, 7: 46, 8: 43 }; // R: half as wide as the cake, SPEED: per step
const LOOSE = [.7, 1.25], DIZZY = 24, SAFE = 60, BACK = 18; // after a bump, in steps: how long the ants see stars, how long nothing else can hit them, how far everything jumps back

// what lies on the blanket: [kind, x, y] for round things, [kind, x, y, x2, y2] for long ones and for things that roll to and fro, then how many steps that takes there and back.
// A spoon that spins: ['spin', x, y, half its length, steps for a full turn]
const ROUND = { cup: 24, plate: 54, puddle: 40, bowl: 38, berry: 13, muffin: 20, orange: 19 }, LONG = { fork: 7, knife: 7, bread: 15 };
const LEVELS = [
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
const TOP = LEVELS.length;
const slices = n => Math.round(((n - 1) * LINK[n] + 2 * R) / 13.5); // on a whole cake

const hyp = Math.hypot, mid = (v, a, b) => Math.max(a, Math.min(b, v));
function things(lv, n) { // a level's things as [kind, x1, y1, x2, y2, radius, steps]. With steps, they move; slower for a longer cake, which needs longer to get past
  const slow = v => v ? Math.round(v * (.8 + n * .1)) : 0; return LEVELS[lv - 1].X.map(o => o[0] === 'spin' ? ['spin', o[1], o[2], o[3], 0, 7, slow(o[4])] : LONG[o[0]] ? [o[0], o[1], o[2], o[3], o[4], LONG[o[0]], 0] : [o[0], o[1], o[2], o[3] ?? o[1], o[4] ?? o[2], ROUND[o[0]], slow(o[5])]);
}
function at(o, q) { // where a thing is at step q: [x1, y1, x2, y2]
  if (!o[6]) return [o[1], o[2], o[3], o[4]];
  if (o[0] === 'spin') { const a = q / o[6] * Math.PI * 2, c = Math.cos(a) * o[3], s = Math.sin(a) * o[3]; return [o[1] - c, o[2] - s, o[1] + c, o[2] + s]; }
  const k = (1 - Math.cos(q / o[6] * Math.PI * 2)) / 2, x = o[1] + (o[3] - o[1]) * k, y = o[2] + (o[4] - o[2]) * k; return [x, y, x, y];
}
function near(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? mid(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0; return [hyp(px - ax - t * dx, py - ay - t * dy), t]; }
function gap(ax, ay, bx, by, cx, cy, dx, dy) { // between two lines: [how far apart, how far along the first one that is]
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (d) { const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return [0, t]; }
  const a = near(ax, ay, cx, cy, dx, dy), b = near(bx, by, cx, cy, dx, dy), c = near(cx, cy, ax, ay, bx, by), e = near(dx, dy, ax, ay, bx, by); let r = [a[0], 0]; if (b[0] < r[0]) r = [b[0], 1]; if (c[0] < r[0]) r = c; if (e[0] < r[0]) r = e; return r;
}
// how much room one piece of cake has: [distance to the nearest thing, which one, how far along the piece]. move: look at the things that move, or at those that don't
function room(X, q, ax, ay, bx, by, move) {
  let best = [1e9, -1, 0]; for (let i = 0; i < X.length; i++) { const o = X[i]; if (!o[6] === !!move) continue; const c = at(o, q), g = gap(ax, ay, bx, by, c[0], c[1], c[2], c[3]), d = g[0] - o[5] - R; if (d < best[0]) best = [d, i, g[1]]; } return best;
}

function lay(n, lv) { // where a cake begins: straight across the bottom of the blanket
  const P = [], l = LINK[n], y = LEVELS[lv - 1].H - 62; for (let i = 0; i < n; i++) P.push([W / 2 + (i - (n - 1) / 2) * l * (lv % 2 ? 1 : -1), y]); return P;
}
// one step. s: {q: step, P: points, T: where each one's ants are headed, or null, F: dizzy until this step, M: safe from moving things until this one}. -> null, or what the cake has bumped into: {o: thing, u: how far along the cake}
function walk(s, X) {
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
const home = s => s.P.every(p => p[1] <= HOME);
  return { BACK, DIZZY, SAFE, STEP, TOP, home, lay, slices, things, walk };
  })();
  M.cake = (function () {
// Cake Parade: ants carry one long cake across a picnic blanket. Everybody leads the ants under their own part of it, and all of it has to get home,
// so nobody can do it alone. Every bump knocks off a slice. One team, 2 to 8 people, 12 blankets, three cakes: too many slices gone, and the next cake starts at the same blanket.
// The table moves the cake (cakewalk.js, 30 steps a second) and tells the phones ten times a second where it is. Phones only say where their ants should go.
const { STEP, DIZZY, SAFE, BACK, TOP, things, lay, walk, home, slices } = M.cakewalk;
const human = p => !p.bot, here = S => S.P.filter(p => p.on && human(p)), who = (S, k) => S.P.find(p => p.k === k), MIN = 6e4, NEXT = 45e3, NAP = 4 * MIN;
const STARTS = [1, 5, 9], CAKES = 3, enoughOf = (n, lv) => Math.ceil(slices(n) * (lv < 9 ? .5 : .6)); // how many slices have to arrive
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
const cake = {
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
  return { cake };
  })();
  M.lid = (function () {
// Lidlocked: an escape room for ants. Somebody has closed the lid while the ants were inside: of a picnic basket, a suitcase, a clock.
// One team of 2 to 8, one lock after the other. Of every lock each player holds a part nobody else sees or can move, so they have to tell each other.
// The promise of every lock, checked by server/lid.test.mjs for every team size: with everybody's parts there is one answer, without somebody's there isn't.
// The answers are made up anew every time (make()). They stay here: view() tells a phone its own parts only, so nobody can read the others' off the wire.
const { Names } = M.rude;
const human = p => !p.bot, here = S => S.P.filter(p => p.on && human(p)), MIN = 6e4, R = n => Math.random() * n | 0;
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }, sum = a => a.reduce((x, y) => x + y, 0);

// ---- the rooms: their locks in order, and the minutes for three stars with two players. Every room ends with everybody lifting the lid
const ROOMS = { basket: { L: ['keys', 'lines', 'scale', 'lift'], par: 8 }, case: { L: ['photos', 'drawer', 'pack', 'keys', 'lift'], par: 13 }, clock: { L: ['lines', 'scale', 'photos', 'drawer', 'pack', 'lift'], par: 18 } };
const HARD = { basket: 0, case: 1, clock: 2 };
const parOf = (room, n) => Math.round(ROOMS[room].par * (1 + (n - 2) * .08)) * MIN;
const COST = { wrong: 15e3, bump: 5e3, tip: 60e3 }; // what a mistake and a tip add to the clock

// ---- keys: everybody has a ring of keys, and exactly one key is on every ring. A key is three digits: its head, its teeth, its color
const KEYS = [6, 4, 5];
function keys(n) {
  const K = KEYS.map(R), sol = K.join(''), seen = new Set([sol]), like = () => { for (;;) { const q = K.slice(), i = R(3); q[i] = R(KEYS[i]); if (R(3)) { const j = R(3); q[j] = R(KEYS[j]); } const s = q.join(''); if (!seen.has(s)) { seen.add(s); return s; } } };
  const H = Array.from({ length: n }, () => [sol]), each = n < 5 ? 2 : 1; for (let i = 0; i < n; i++) for (let e = 0; e < each; e++) { const k = like(); H.forEach((h, j) => { if (j !== i) h.push(k); }); } // on every ring but one: without that player nobody can tell
  const size = Math.max(6, H[0].length); for (const h of H) while (h.length < size) h.push(like()); return { H: H.map(h => ({ K: mix(h) })), sol, pick: Array(n).fill('') };
}
// ---- lines: a number scratched into the wood, and everybody sees only some of its lines. Lines are 0 to 6: top, upper right, lower right, bottom, lower left, upper left, middle
const DIGIT = ['012345', '12', '01346', '01236', '1256', '02356', '023456', '012', '0123456', '012356'];
const could = seen => DIGIT.filter(d => [...seen].every(s => d.includes(s))).length; // how many digits it could still be with these lines
function lines(n, hard) {
  const len = n > 4 || hard ? 4 : 3; for (;;) {
    const sol = Array.from({ length: len }, () => R(10)), all = mix(sol.flatMap((d, i) => [...DIGIT[d]].map(s => [i, s]))); if (all.length < Math.min(n * 2, 16) || new Set(sol).size < 3) continue;
    const H = Array.from({ length: n }, () => ({ G: Array(len).fill('') })); all.forEach(([i, s], j) => { H[j % n].G[i] += s; }); if (H.every((_, x) => missing(H, x) >= 3)) return { H, sol, dial: Array(len).fill(0) };
  }
}
const missing = (H, x) => H[0].G.reduce((a, _, i) => a * could(H.map((h, j) => j === x ? '' : h.G[i]).join('')), 1); // numbers it could be without player x
// ---- scale: everybody puts one of their own weights on. Exactly one choice together weighs what it has to
function sums(H) { let L = [[0, []]]; for (const h of H) L = L.flatMap(([s, p]) => h.W.map((w, i) => [s + w, [...p, i]])); return L; }
function scale(n, hard) {
  const c = (n < 3 ? 4 : n < 5 ? 3 : 2) + (hard && n < 4 ? 1 : 0), top = n > 4 ? 24 : 12 + hard * 4; for (;;) {
    const H = Array.from({ length: n }, () => { const s = new Set(); while (s.size < c) s.add(2 + R(top)); return { W: [...s] }; }), A = sums(H), by = {}; for (const [s] of A) by[s] = (by[s] || 0) + 1;
    const lo = sum(H.map(h => Math.min(...h.W))), hi = sum(H.map(h => Math.max(...h.W))), mid = (hi - lo) / 4, ok = A.filter(([s]) => by[s] === 1 && s > lo + mid && s < hi - mid); // not so light or heavy that it's plain which jars to take
    if (!ok.length) continue; const [goal, sol] = ok[R(ok.length)]; return { H, sol, goal, put: Array(n).fill(-1), sum: -1 };
  }
}
// ---- photos: four portraits in a row, and everybody knows some of them or what some ants stand for. Never both of the same ant
const LET = i => String.fromCharCode(97 + i), BODY = [0, 1, 3, 6, 7, 11], BACK = [0, 3, 5, 9], HAT = [1, 2, 4, 5, 6, 7, 8, 17, 19, 20, 21, 22], FACE = [1, 4, 5, 9, 10, 11, 12, 14], HAND = [1, 2, 3, 6, 8, 10, 12, 15], one = a => a[R(a.length)];
function photos(n, hard) {
  const base = () => [one(BODY), one(BACK), one(HAT), one(FACE), one(HAND)], key = q => 'ants' + q.map(LET).join(''), seen = new Set(), take = q => { const k = key(q); if (seen.has(k)) return ''; seen.add(k); return k; }, L = [one(BACK)];
  const fam = Array.from({ length: hard > 1 ? 2 : 3 }, base), like = () => { for (;;) { const q = one(fam).slice(); q[1] = L[0]; const i = one([0, 2, 3, 4]); q[i] = one([BODY, 0, HAT, FACE, HAND][i]); const k = take(q); if (k) return k; } }; // they look alike, so "the one with the hat" won't do
  const code = Array.from({ length: 4 }, like), extra = Array.from({ length: Math.max(4, Math.min(8, n + 1)) }, like), sol = code.map(() => R(10)); let own; const F = [0, 1, 2, 3, 4, 5, 6, 7]; // 0-3: who sees portrait i, 4-7: who knows what it stands for
  do { const s = mix(F); own = {}; s.forEach((f, i) => { own[f] = i % n; }); } while ([0, 1, 2, 3].some(i => own[i] === own[i + 4]) || n === 2 && [0, 1, 2, 3].filter(i => own[i] === 0).length !== 2);
  const H = Array.from({ length: n }, () => ({ P: [], M: [] })); for (let i = 0; i < 4; i++) { H[own[i]].P.push([i, code[i]]); H[own[i + 4]].M.push([code[i], sol[i]]); }
  const who = H.filter(h => h.M.length); extra.forEach(a => { who.sort((a, b) => a.M.length - b.M.length)[0].M.push([a, R(10)]); }); for (const h of H) { h.P.sort((a, b) => a[0] - b[0]); h.M = mix(h.M); } return { H, sol, code, dial: [0, 0, 0, 0] };
}
// ---- drawer: a marble in a dark drawer. Everybody tips it one way or two, and sees the walls the others would run into
const DIR = [[-1, 0], [1, 0], [0, -1], [0, 1]]; // left, right, up, down. A button is a direction, and 4 more in the right half of the drawer
const wall = (w, c, d) => d === 0 ? (c - 1) * 2 : d === 1 ? c * 2 : d === 2 ? (c - w) * 2 + 1 : c * 2 + 1; // a wall is a square times 2 (to its right), and 1 more for the one below it
const half = (w, c) => c % w * 2 >= w ? 4 : 0;
function way(w, h, W, a, b, B) { // the way from a to b past walls W with buttons B, as [[square, button]…], or null
  const from = { [a]: null }, Q = [a]; for (const c of Q) { if (c === b) { const L = []; for (let q = c; from[q]; q = from[q][0]) L.unshift(from[q]); return L; } for (let d = 0; d < 4; d++) { const x = c % w + DIR[d][0], y = (c / w | 0) + DIR[d][1], e = y * w + x, u = d + half(w, c); if (x < 0 || y < 0 || x >= w || y >= h || e in from || W.has(wall(w, c, d)) || !B.has(u)) continue; from[e] = [c, u]; Q.push(e); } } return null;
}
const DEAL = { 1: [[0, 1, 4, 5]], 2: [[0, 4], [1, 5]], 3: [[0, 4], [1], [5]], 4: [[0], [1], [4], [5]] };
function drawer(n, hard) {
  const w = n > 4 ? 6 + (hard > 1 ? 1 : 0) : 5 + (hard > 1 ? 1 : 0), h = w, nh = Math.ceil(n / 2), nv = n - nh, B = [...DEAL[nh], ...DEAL[nv].map(b => b.map(x => x + 2))], ALL = new Set([0, 1, 2, 3, 4, 5, 6, 7]), min = w * 2, max = w * 3 + 2; for (;;) {
    const W = new Set(), seen = new Set(), S = [R(w * h)]; for (let c = 0; c < w * h; c++) { if (c % w < w - 1) W.add(c * 2); if (c < w * (h - 1)) W.add(c * 2 + 1); } seen.add(S[0]);
    while (S.length) { const c = S[S.length - 1], o = mix([0, 1, 2, 3]).find(d => { const x = c % w + DIR[d][0], y = (c / w | 0) + DIR[d][1]; return x >= 0 && y >= 0 && x < w && y < h && !seen.has(y * w + x); }); if (o === undefined) { S.pop(); continue; } const e = c + DIR[o][0] + DIR[o][1] * w; W.delete(wall(w, c, o)); seen.add(e); S.push(e); }
    for (let t = 0; t < 30; t++) {
      const a = R(w * h), b = R(w * h), P = a !== b && way(w, h, W, a, b, ALL); if (!P || P.length < min || P.length > max) continue; const used = new Set(P.map(p => p[1])); if (!B.every(b => b.some(x => used.has(x)))) continue;
      const H = B.map(b => ({ B: b, W: [] })); [...W].forEach(x => { x % 2 ? H[x % 4 > 1 ? (x >> 2) % nh : (x >> 1) % nh].W.push(x) : H[nh + (x >> 1) % nv].W.push(x); }); if (H.some(h => !h.W.length)) continue; // walls below a square stop up and down: whoever tips it left and right sees them, and the other way round
      const tilt = Array(8).fill(0); B.forEach((b, i) => b.forEach(x => { tilt[x] = i; })); return { H, w, h, tilt, at: a, from: a, goal: b, W: [...W], shown: [], sol: P.map(p => p[1]) };
    }
  }
}
// ---- pack: things in a row. Everybody can put down only their own, and knows something about the order. Clues: L a is further left than b, N next to each other, X not next to each other, E at one end, I not at an end
const true1 = ([t, a, b], at) => t === 'L' ? at[a] < at[b] : t === 'N' ? Math.abs(at[a] - at[b]) === 1 : t === 'X' ? Math.abs(at[a] - at[b]) > 1 : (at[a] === 0 || at[a] === at.length - 1) === (t === 'E');
function count(m, C, max = 2) { // how many orders fit the clues (stops at max)
  const at = Array(m).fill(-1), by = Array.from({ length: m }, () => []); for (const c of C) { by[c[1]].push(c); if (c.length > 2) by[c[2]].push(c); } let n = 0;
  const go = s => { if (s === m) { n++; return; } for (let o = 0; o < m && n < max; o++) { if (at[o] >= 0) continue; at[o] = s; if (by[o].every(c => c.length < 3 ? true1(c, at) : at[c[1]] >= 0 && at[c[2]] >= 0 ? true1(c, at) : c[0] === 'L' ? at[c[1]] >= 0 : c[0] === 'N' ? s < m - 1 : true)) go(s + 1); at[o] = -1; } }; go(0); return n;
}
function pack(n, hard) {
  const m = Math.min(8, Math.max(n, [0, 0, 4, 5, 5, 6, 7, 7, 8][n]) + (hard > 1 && n < 6 ? 1 : 0)); for (;;) {
    const row = mix(Array.from({ length: m }, (_, i) => i)), at = []; row.forEach((o, i) => { at[o] = i; }); let P = []; for (let a = 0; a < m; a++) { P.push([at[a] === 0 || at[a] === m - 1 ? 'E' : 'I', a]); for (let b = a + 1; b < m; b++) { P.push(at[a] < at[b] ? ['L', a, b] : ['L', b, a]); P.push([Math.abs(at[a] - at[b]) === 1 ? 'N' : 'X', a, b]); } }
    P = mix(P).sort((a, b) => 'NELIX'.indexOf(a[0]) / 3 - 'NELIX'.indexOf(b[0]) / 3 + Math.random() * 3 - 1.5).slice(0, m * 3); if (count(m, P) !== 1) continue; for (const c of P.slice().reverse()) { const Q = P.filter(x => x !== c); if (count(m, Q) === 1) P = Q; } if (P.length < n || P.length > n * 4) continue; // now every clue is needed
    const own = mix(row).map((o, i) => [o, i % n]), of = Object.fromEntries(own); let best = null, bad = 1e9; for (let t = 0; t < 40 && bad; t++) { const D = mix(P).map((c, i) => [c, i % n]), b = D.filter(([c, i]) => of[c[1]] === i || of[c[2]] === i).length; if (b < bad) { bad = b; best = D; } } // clues about other people's things, as far as it goes
    const H = Array.from({ length: n }, (_, i) => ({ O: own.filter(x => x[1] === i).map(x => x[0]), C: best.filter(x => x[1] === i).map(x => x[0]) })); return { H, sol: row, row: Array(m).fill(-1) };
  }
}
// ---- lift: everybody pushes at their corner of the lid, all at once. Now and then a corner slips, and only the next player sees whose: then that one has to let go until it's steady again
const SLOT = 5000, GRACE = 1500, NEED = 20000, SLOTS = 90;
function lift(n) { // red: when each corner slips. Once in every three slots, never far from the last time, and never all at once
  const red = Array.from({ length: n }, () => []), all = o => o.every(x => x === o[0]); let o; for (let c = 0; c < SLOTS / 3; c++) { const was = o; do o = red.map((_, i) => was ? Math.max(0, Math.min(2, was[i] + R(3) - 1)) : 1 + R(2)); while (all(o)); o.forEach((x, i) => red[i].push(c * 3 + x)); }
  return { H: red.map((_, i) => ({ of: (i + 1) % n, red: red[(i + 1) % n] })), red, held: Array(n).fill(false), bar: 0, need: NEED, t0: 0, last: 0 };
}
const slips = (L, i, t) => t >= L.t0 && L.red[i].includes(Math.floor((t - L.t0) / SLOT) % SLOTS);
function lifted(L, now) { // moves the lid on to moment now. -> true when it's open
  const dt = Math.min(500, now - L.last); L.last = now; if (dt <= 0) return false; let good = true, slip = false; L.held.forEach((h, i) => { const a = slips(L, i, now), b = slips(L, i, now - GRACE); if (h === a && h === b) { good = false; if (h) slip = true; } });
  L.bar = Math.max(0, Math.min(L.need, L.bar + (slip ? -4 : good ? 1 : -1) * dt)); L.good = good; return L.bar >= L.need;
}

const MAKE = { keys, lines, scale, photos, drawer, pack, lift };
const make = (kind, n, hard = 0) => ({ kind, ...MAKE[kind](n, hard), tips: [] });

// ---- a tip shows everybody a piece of the answer. -> the piece, or null when there is nothing left to show
function tip(L) {
  const n = L.tips.length, left = a => a.filter(i => !L.tips.some(t => t[0] === i)); let i;
  if (L.kind === 'keys') return n < 3 ? [[2, 0, 1][n], +L.sol[[2, 0, 1][n]]] : null; if (L.kind === 'lines' || L.kind === 'photos') { i = one(left(L.sol.map((_, i) => i))); return i === undefined ? null : [i, L.sol[i]]; }
  if (L.kind === 'scale') { i = one(left(L.sol.map((_, i) => i))); return i === undefined ? null : [i, L.H[i].W[L.sol[i]]]; } if (L.kind === 'pack') { i = one(left(L.sol.map((_, i) => i))); return i === undefined ? null : [i, L.sol[i]]; }
  if (L.kind === 'drawer') { const P = way(L.w, L.h, new Set(L.W), L.at, L.goal, new Set([0, 1, 2, 3, 4, 5, 6, 7])), near = new Set(); for (const [c] of P) for (let d = 0; d < 4; d++) { const x = wall(L.w, c, d); if (L.W.includes(x) && !L.shown.includes(x)) near.add(x); } if (!near.size) return null; const a = [...near].slice(0, Math.max(5, Math.ceil(near.size / 3))); L.shown.push(...a); return a; }
  if (L.need > 6000) { L.need -= 5000; return [L.need]; } return null;
}

// ---- the table
const spent = (D, now = Date.now()) => D.ms + (D.run ? now - D.run : 0), stop = D => { D.ms = spent(D); D.run = 0; }, seated = S => S.D.own.filter(k => here(S).some(p => p.k === k));
const holder = (S, i) => { const O = S.D.own, on = here(S).map(p => p.k); for (let j = 0; j < O.length; j++) { const k = O[(i + j) % O.length]; if (on.includes(k)) return k; } return ''; }; // somebody is gone: the next one looks after their part
function deal(S) { const D = S.D, P = here(S); for (const p of S.P) p.in = P.includes(p); D.own = mix(P.map(p => p.k)); D.L = make(ROOMS[D.room].L[D.at], P.length, HARD[D.room]); D.stage = 'lock'; D.n++; D.jam = 0; D.last = null; D.run = Date.now(); if (D.L.kind === 'lift') D.L.t0 = D.L.last = D.run + 2500; S.due = D.run + 40 * MIN; }
function ends(S, won) { const D = S.D, ms = spent(D), par = parOf(D.room, D.size); D.run = 0; D.stage = 'end'; D.res = { won, ms, stars: won ? ms <= par ? 3 : ms <= par * 1.6 ? 2 : 1 : 0, tips: D.tips, wrong: D.wrong, open: D.at }; D.L = null; S.phase = 'done'; S.due = Date.now() + 10 * MIN; }
function opens(S) { const D = S.D; stop(D); D.at++; if (D.at >= ROOMS[D.room].L.length) return ends(S, true); D.was = D.L.kind; D.L = null; D.stage = 'open'; D.n++; S.due = Date.now() + 3600; }
function miss(S, k, cost = 'wrong') { const D = S.D; D.ms += COST[cost]; D.wrong++; D.miss = (D.miss || 0) + 1; D.last = { k, r: cost, n: D.miss }; if (cost === 'wrong') D.jam = Date.now() + 3000; }
function wait(S) { const D = S.D; if (D.hold) return; D.hold = true; if (D.stage === 'lock') stop(D); if (D.L && D.L.held) D.L.held.fill(false); S.due = Date.now() + 10 * MIN; } // nobody can do this alone: the clock waits too
function settle(S) { // somebody is gone or here again
  const D = S.D; if (S.phase !== 'play') return; const on = here(S); if (on.length < 2) return wait(S);
  if (D.stage === 'lock') { const free = on.map(p => p.k).filter(k => !D.own.includes(k)); D.own.forEach((k, i) => { const p = S.P.find(p => p.k === k); if (free.length && (!p || p.left || !p.on && seated(S).length < 2)) { D.own[i] = free.shift(); const q = S.P.find(p => p.k === D.own[i]); q.in = true; } }); if (D.L.held) D.own.forEach((k, i) => { if (!on.some(p => p.k === k)) D.L.held[i] = false; }); if (seated(S).length < 2) return wait(S); }
  if (D.hold) { D.hold = false; const now = Date.now(); if (D.stage === 'lock') { D.run = now; S.due = now + 40 * MIN; if (D.L.kind === 'lift') { D.L.t0 += now + 1500 - D.L.last; D.L.last = now + 1500; } } else S.due = now + (D.stage === 'open' ? 1500 : 3 * MIN); } if (D.stage === 'intro') begin(S);
}
function begin(S) { const P = here(S); if (P.length > 1 && P.every(p => S.D.ok[p.k])) deal(S); }
const start = (S, room, n = 0) => { for (const p of S.P) p.in = p.on; S.phase = 'play'; S.win = ''; S.D = { room, at: 0, len: ROOMS[room].L.length, size: here(S).length, stage: 'intro', ok: {}, own: [], L: null, n, ms: 0, run: 0, tips: 0, wrong: 0, jam: 0, log: [], hold: false }; S.due = Date.now() + 3 * MIN; };
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);

const lid = {
  start(S, o) { if (here(S).length < 2) return false; start(S, has(ROOMS, o) ? o : 'basket'); },
  // what player k may know: the lock as everybody sees it, and their own parts (and those of whoever is away, if they look after them)
  view(S, k) {
    const D = S.D; if (!D || !D.L) return S; const { H, sol, code, W, red, pick, put, held, ...pub } = D.L, L = { ...pub, mine: H.map((h, i) => [h, i]).filter(([, i]) => holder(S, i) === k).map(([h, i]) => ({ i, ...h, ...(pick ? { pick: pick[i] } : {}), ...(put ? { put: put[i] } : {}), ...(held ? { held: held[i] } : {}) })) };
    if (pick) L.set = pick.map(x => x ? 1 : 0); if (put) L.set = put.map(x => x >= 0 ? 1 : 0); if (held) L.set = held.map(x => x ? 1 : 0); return { ...S, D: { ...D, L } };
  },
  busy: S => S.D.stage === 'lock' && !S.D.hold && !!S.D.L && S.D.L.kind === 'lift',
  tick(S, api) { const D = S.D, L = D.L, now = Date.now(); if (!lid.busy(S) || now < L.last) return false; if (lifted(L, now)) { opens(S); return true; } api.tell({ op: 'bar', v: Math.round(L.bar), g: L.good ? 1 : 0 }); return false; },
  msg(S, p, m, api) {
    const D = S.D, now = Date.now(); if (S.phase === 'done') { if (m.op !== 'more' || !has(ROOMS, m.o) || here(S).length < 2) return; start(S, m.o, D.n); return true; } if (S.phase !== 'play') return;
    if (m.op === 'say') { const t = String(m.t ?? '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 80); if (!t) return; if (Names.rude(t)) return api.say({ op: 'bad' }); D.said = (D.said || 0) + 1; D.log = [...D.log, { k: p.k, t, n: D.said }].slice(-12); return true; }
    if (m.n !== D.n || D.hold) return; if (m.op === 'ok') { if (D.stage !== 'intro' || D.ok[p.k]) return; D.ok[p.k] = 1; begin(S); return true; }
    const L = D.L; if (D.stage !== 'lock' || !L) return; S.due = now + 40 * MIN; const mine = Number.isInteger(m.i) && L.H[m.i] && holder(S, m.i) === p.k ? L.H[m.i] : null, jam = now < D.jam;
    if (m.op === 'tip') { if (m.c !== L.tips.length) return; const t = tip(L); if (!t) return; L.tips.push(t); D.tips++; D.ms += COST.tip; D.last = null; return true; }
    if (m.op === 'look') { if (!mine || !L.held) return; api.tell({ op: 'look', k: holder(S, mine.of), i: mine.of, on: m.on ? 1 : 0, by: p.k }); return; } // "let go!", from the one who sees it
    if (m.op === 'hold') { if (!mine || !L.held || L.held[m.i] === !!m.on) return; L.held[m.i] = !!m.on; api.tell({ op: 'held', set: L.held.map(x => x ? 1 : 0) }); return; }
    if (m.op === 'dial') { if (!L.dial || !Number.isInteger(m.i) || !(m.i in L.dial) || !Number.isInteger(m.v) || m.v < 0 || m.v > 9) return; L.dial[m.i] = m.v; return true; }
    if (m.op === 'key') { // everybody chooses on their own ring. As soon as all have: is it the same one?
      if (!mine || !L.pick || jam || m.v !== '' && !mine.K.includes(m.v)) return; L.pick[m.i] = m.v; if (L.pick.every(x => x)) { if (L.pick.every(x => x === L.sol)) opens(S); else { L.pick.fill(''); miss(S, ''); } } return true;
    }
    if (m.op === 'put') { if (!mine || !L.put || !Number.isInteger(m.v) || m.v < -1 || m.v >= mine.W.length) return; L.put[m.i] = m.v; L.sum = -1; return true; }
    if (m.op === 'lay') { // one of my own things into a place of the row, or back (-1). Only an empty place or one with something of mine
      if (!mine || !L.row || !mine.O.includes(m.v) || !Number.isInteger(m.at) || m.at < -1 || m.at >= L.row.length) return; const is = m.at < 0 ? -1 : L.row[m.at]; if (is >= 0 && holder(S, L.H.findIndex(h => h.O.includes(is))) !== p.k) return; const was = L.row.indexOf(m.v); if (was >= 0) L.row[was] = -1; if (m.at >= 0) L.row[m.at] = m.v; return true;
    }
    if (m.op === 'go') { // tip the drawer
      if (!mine || !L.W || !Number.isInteger(m.d) || m.d < 0 || m.d > 3 || m.at !== L.at || !mine.B.includes(m.d + half(L.w, L.at))) return; const x = L.at % L.w + DIR[m.d][0], y = (L.at / L.w | 0) + DIR[m.d][1]; if (x < 0 || y < 0 || x >= L.w || y >= L.h) return; const q = wall(L.w, L.at, m.d);
      if (L.W.includes(q)) { if (!L.shown.includes(q)) L.shown.push(q); L.at = L.from; miss(S, p.k, 'bump'); return true; } L.at = y * L.w + x; if (L.at === L.goal) opens(S); return true;
    }
    if (m.op === 'try') { // is this it?
      if (jam) return; let ok; if (L.dial) ok = L.dial.every((v, i) => v === L.sol[i]); else if (L.put) { if (L.put.some(x => x < 0)) return; L.sum = sum(L.put.map((x, i) => L.H[i].W[x])); ok = L.sum === L.goal; } else if (L.row) { if (L.row.includes(-1)) return; ok = L.row.every((o, i) => o === L.sol[i]); } else return; if (ok) opens(S); else miss(S, p.k); return true;
    }
  },
  due(S) { const D = S.D; if (D.hold || D.stage === 'lock') return ends(S, false); if (here(S).length < 2) return wait(S); deal(S); },
  enough: settle, back: settle, left: settle
};
  return { lid };
  })();
  M.hatchwalk = (function () {
// Hatch Night: what happens in its eight scenes, one step at a time. The same file runs at the table and on the phones (build.py puts it into party/hatch.js at /*HATCHWALK*/),
// so an ant sets off the moment its player taps, and the table still has the last word. Everything counts in steps, 30 a second; nothing here looks at a clock or throws dice.
// A scene is 360 x 600. Ants don't fall or jump: they walk along lines (E) between points (N). Threads, scales and lids add lines and take them away again.
const STEP = 1000 / 30, SW = 360, SH = 600, WALK = 2.7, PUSH = 2, GROW = 14, SLACK = 24, FALL = 34, LIFT = 48, PULL = 48, SMALL = .3, BIG = .7, THIN = .6;
// N: points. E: lines, 'r': buttons can roll there, 'h': a hole for small ants, 'b': a biscuit, too thin for a big one, 'g': under the lid. L: where a thread can go, from pin to pin (the third: a button can roll over it, the fourth: only from the first pin to the second, it's too high to throw).
// F: where an ant can let go and float down, and drop a button: so nobody is ever stuck.
// B: where buttons lie, P: where the two ants begin, U: a pin above and the point below it that a button can be pulled up from, X: what is special here
const SCENES = [
  { ch: 1, N: { a: [30, 440], b: [66, 440], c: [104, 440], pa: [142, 440], pb: [226, 420], d: [276, 420], pc: [326, 420], pd: [196, 262], e: [130, 262], ex: [54, 262] },
    E: [['a', 'b', 'r'], ['b', 'c', 'r'], ['c', 'pa', 'r'], ['pb', 'd', 'r'], ['d', 'pc', 'r'], ['pd', 'e', 'r'], ['e', 'ex', 'r']], L: [['pa', 'pb', 1], ['pc', 'pd', 0]], F: [['pd', 'pc'], ['pb', 'pa']], B: ['a', 'd'], P: ['c', 'b'], ex: 'ex' },
  { ch: 1, N: { a: [26, 500], b: [62, 500], pa: [106, 500], pb: [194, 474], c: [246, 474], pc: [326, 474], pd: [160, 300], d: [96, 300], u: [40, 300], v: [40, 176], ex: [110, 176] },
    E: [['a', 'b', 'r'], ['b', 'pa', 'r'], ['pb', 'c', 'r'], ['c', 'pc', 'r'], ['pd', 'd', 'r'], ['d', 'u', 'r'], ['u', 'v', ''], ['v', 'ex', '']], L: [['pa', 'pb', 1], ['pc', 'pd', 0]], F: [['pd', 'pc']], B: ['a'], P: ['pa', 'b'], ex: 'ex' },
  { ch: 1, N: { lo: [24, 530], fp: [54, 530], sl: [98, 522], sr: [214, 530], f: [262, 530], g: [344, 530], rt: [250, 462], tl: [24, 292], t: [66, 292], pa: [118, 292], pb: [226, 236], ex: [310, 236] },
    E: [['fp', 'sl', ''], ['lo', 'fp', 'r'], ['fp', 'sr', 'r'], ['sr', 'f', 'r'], ['f', 'g', 'r'], ['g', 'rt', 'r'], ['tl', 't', 'r'], ['t', 'pa', 'r'], ['pb', 'ex', '']], L: [['pa', 'fp', 0, 1], ['pa', 'pb', 1]], F: [['tl', 'lo'], ['pb', 'f']], B: ['f'], P: ['fp', 'sr'], U: [['tl', 'lo']], ex: 'ex', X: 'saw' },
  { ch: 1, N: { a: [180, 540], pa: [128, 540], pb: [232, 540], la: [70, 420], l: [40, 420], gl: [84, 212], ra: [290, 420], r: [320, 420], gr: [276, 212] },
    E: [['pa', 'a', 'r'], ['a', 'pb', 'r'], ['la', 'l', ''], ['l', 'gl', ''], ['ra', 'r', ''], ['r', 'gr', '']], L: [['pa', 'la', 0], ['pb', 'ra', 0]], F: [['la', 'pa'], ['ra', 'pb']], B: ['a'], P: ['pa', 'pb'], X: 'pull' },
  { ch: 2, N: { a: [28, 500], b: [70, 500], p1: [118, 500], c: [158, 500], d: [206, 500], e: [268, 500], p2: [312, 500], f: [342, 470], g: [342, 300], k: [296, 270], m: [148, 270], ex: [54, 270] },
    E: [['a', 'b', ''], ['b', 'p1', ''], ['p1', 'c', ''], ['c', 'd', 'g'], ['d', 'e', 'h'], ['e', 'p2', ''], ['p2', 'f', ''], ['f', 'g', ''], ['g', 'k', ''], ['k', 'm', 'b'], ['m', 'ex', '']], P: ['a', 'b'], ex: 'ex', X: 'lid', give: .3 },
  { ch: 2, N: { fl: [40, 540], fm: [180, 540], fr: [320, 540], ls: [40, 400], rs: [320, 400], pl: [96, 400], pr: [264, 400], l1: [44, 336], ln: [16, 336], r1: [316, 326], r2: [338, 326], ru: [338, 150], tl: [44, 150], ex: [180, 150] },
    E: [['fl', 'fm', ''], ['fm', 'fr', ''], ['fl', 'ls', ''], ['fr', 'rs', ''], ['l1', 'ln', ''], ['r1', 'r2', ''], ['r2', 'ru', ''], ['ru', 'ex', ''], ['ex', 'tl', '']], F: [['l1', 'fl'], ['r1', 'fr'], ['pl', 'fl'], ['pr', 'fr']], P: ['fl', 'fr'], ex: 'ex', X: 'scale', give: .15 },
  { ch: 2, N: { a: [26, 540], b: [58, 540], k: [92, 540], l2: [318, 290], l3: [342, 290], ll: [318, 440], lm: [342, 440], ex: [342, 160] },
    E: [['a', 'b', ''], ['b', 'k', ''], ['l2', 'l3', ''], ['ll', 'lm', ''], ['lm', 'l3', ''], ['l3', 'ex', '']], P: ['b', 'a'], ex: 'ex', X: 'steam', give: .17 },
  { ch: 2, N: { l: [84, 400], r: [276, 400] }, E: [], P: ['l', 'r'], X: 'spoon', give: .34 }
];
const TOP = SCENES.length, CH = [1, 5]; // CH: the scene each chapter begins with
// ---- the scale: how far the left pan hangs below the middle, and which shelves a pan stops at. The steam: how high an ant hangs in it. The bars in its way: [x0, y0, x1, y1], before and after the first one is up
const PAN = { R: 130, NEAR: 15, NUT: 3.4, CATCH: 30 }, STEAM = { X0: 78, X1: 330, TOP: 140, LEN: 380, LAND: 22, BARS: [[[78, 422, 214, 438], [186, 322, 330, 338], [198, 222, 214, 338]], [[158, 250, 186, 600], [240, 352, 330, 368]]] };
const steamY = z => STEAM.TOP + STEAM.LEN * z, coat = z => 9 + 9 * z, weight = z => 1 + 3 * z;
// ---- the spoon over the cocoa: [begins, lasts, how hard: more than 0 pushes the left end down]. All in seconds
const WAVES = [[2.2, 4, .55], [7.6, 4, -.6], [13, 4.4, .75], [18.8, 3.4, -.8], [23.6, 3.6, .7]], SPOON = { T: 28.6, EDGE: 62, STILL: .16 };
function wave(t, ease = 0) { let s = 0; for (const [a, d, h] of WAVES) if (t > a && t < a + d) s += h * Math.min(1, (t - a) / .9, (a + d - t) / .9); return s * Math.max(.76, 1 - .08 * ease); }

const same = (e, u, v) => e[0] === u && e[1] === v || e[0] === v && e[1] === u, hyp = Math.hypot;
const scene = W => SCENES[W.sc - 1];
const size = (W, i) => i ? 1 - W.z : W.z; // both together are always one big and one small
const node = a => a.air || a.fly ? null : a.t <= 0 ? a.e[0] : a.t >= 1 ? a.e[1] : null; // the point an ant or a button is at, or null on its way
function at(W, n) { // where a point is: the pans of the scale move
  const p = scene(W).N[n]; if (W.X.off === undefined) return p; return n === 'pl' ? [p[0], p[1] + W.X.off] : n === 'pr' ? [p[0], p[1] - W.X.off] : p;
}
function fresh(sc) { // a scene as it begins
  const s = SCENES[sc - 1], ant = n => ({ e: [n, n], t: 0, to: null, job: null, safe: n, air: null, fly: null, give: 0, pull: 0, x: null }), W = { sc, q: 0, A: s.P.map(ant), B: (s.B || []).map(n => ({ e: [n, n], t: 0, safe: n, fly: null })), T: [], z: .5, X: {}, won: 0 };
  if (s.X === 'lid') W.X = { up: 0, p: 0 }; if (s.X === 'saw') W.X = { saw: 0, off1: 0 }; if (s.X === 'scale') W.X = { off: 0, nut: 0, lace: 0 }; if (s.X === 'steam') W.X = { side: 0, mv: 0 }; if (s.X === 'spoon') W.X = { t: 0, c: 0, th: 0, miss: 0, sp: 0, ease: 0, gave: 0 }; return W;
}
const copy = W => JSON.parse(JSON.stringify(W));

// ---- which lines there are right now. i: for this ant, 'r': for a button, nothing: all of them
function lines(W, i) {
  const s = scene(W), z = i === 0 || i === 1 ? size(W, i) : 0, L = [], roll = i === 'r', on = (u, v) => (i === 0 || i === 1) && same(W.A[i].e, u, v);
  for (const [u, v, k] of s.E) { if (roll && k !== 'r') continue; if (k === 'h' && z > SMALL && !on(u, v)) continue; if (k === 'b' && z > THIN && !on(u, v)) continue; if (k === 'g' && W.X.up < 1 && !on(u, v)) continue; L.push([u, v, k]); }
  for (const t of W.T) if (t.g >= GROW && (!roll || t.r)) L.push([t.a, t.b, 't']);
  if (s.X === 'scale') { const [, l] = at(W, 'pl'), [, r] = at(W, 'pr'); for (const [p, y, S] of [['pl', l, ['ls', 'l1']], ['pr', r, ['rs', 'r1']]]) for (const n of S) if (Math.abs(y - s.N[n][1]) < PAN.NEAR || on(p, n)) L.push([p, n, '']); if (W.X.lace) L.push(['tl', 'l1', '']); }
  return L;
}
const len = (W, u, v) => { const a = at(W, u), b = at(W, v); return hyp(a[0] - b[0], a[1] - b[1]) || .01; };
function dists(W, L, to) { // how far every point is from there
  const D = {}, Q = new Set(); D[to[0]] = to[0] === to[1] ? 0 : to[2] * len(W, to[0], to[1]); Q.add(to[0]); if (to[0] !== to[1]) { D[to[1]] = (1 - to[2]) * len(W, to[0], to[1]); Q.add(to[1]); }
  while (Q.size) { let u = null; for (const n of Q) if (u === null || D[n] < D[u]) u = n; Q.delete(u); for (const l of L) { const v = l[0] === u ? l[1] : l[1] === u ? l[0] : null; if (v === null) continue; const d = D[u] + len(W, u, v); if (D[v] === undefined || d < D[v] - 1e-6) { D[v] = d; Q.add(v); } } } return D;
}
const has = (L, u, v) => u === v || L.some(l => same(l, u, v));
function reach(W, i, to) { const L = lines(W, i), a = W.A[i]; if (a.air || a.fly || !has(L, to[0], to[1])) return false; const D = dists(W, L, to); return D[a.e[0]] !== undefined || D[a.e[1]] !== undefined; }
function go(W, L, o, to, v) { // moves an ant or a button along the shortest way. -> true once it's there
  for (let n = 0; n < 6 && v > 0; n++) {
    const [u, w] = o.e, l = u === w ? 0 : len(W, u, w);
    if (u !== w && same(o.e, to[0], to[1]) || u === w && to[0] === to[1] && u === to[0]) { if (u === w) return true; const t = to[0] === u ? to[2] : 1 - to[2], d = (t - o.t) * l; if (Math.abs(d) <= v) { o.t = t; settle(o); return true; } o.t += Math.sign(d) * v / l; return false; }
    if (!has(L, to[0], to[1])) return false; const D = dists(W, L, to), end = k => D[k] === undefined ? 1e9 : D[k];
    if (u !== w) { const a = o.t * l + end(u), b = (1 - o.t) * l + end(w); if (Math.min(a, b) > 1e8) return false; const back = a < b, d = back ? o.t * l : (1 - o.t) * l; if (d > v) { o.t += (back ? -v : v) / l; return false; } v -= d; o.e = back ? [u, u] : [w, w]; o.t = 0; continue; }
    let best = null, m = 1e8; for (const k of L) { const x = k[0] === u ? k[1] : k[1] === u ? k[0] : null; if (x === null) continue; const d = same(k, to[0], to[1]) ? Math.min(len(W, u, x) * (to[0] === u ? to[2] : 1 - to[2]), len(W, u, x) + end(x)) : len(W, u, x) + end(x); if (d < m) { m = d; best = x; } }
    if (best === null) return false; o.safe = u; o.e = [u, best]; o.t = 0;
  } return false;
}
function settle(o) { if (o.t <= 1e-6) { o.e = [o.e[0], o.e[0]]; o.t = 0; } else if (o.t >= 1 - 1e-6) { o.e = [o.e[1], o.e[1]]; o.t = 0; } }
function pos(W, o) { // where an ant or a button is
  if (o.air) return o.air.slice(); if (o.fly) { const f = o.fly, k = f.n / f.N, b = at(W, f.to), e = f.k === 'drop' || f.k === 'saw' ? k * k : k * k * (3 - 2 * k); return [f.x + (b[0] - f.x) * (f.k === 'drop' || f.k === 'saw' ? k : e), f.y + (b[1] - f.y) * e - (f.h || 0) * 4 * k * (1 - k)]; }
  const a = at(W, o.e[0]), b = at(W, o.e[1]); return [a[0] + (b[0] - a[0]) * o.t, a[1] + (b[1] - a[1]) * o.t];
}
function fly(W, o, to, k, N, h) { const p = pos(W, o); o.fly = { x: p[0], y: p[1], to, k, n: 0, N, h: h || 0 }; o.air = null; }
const land = o => { const n = o.fly.to, f = o.fly; if (f.then) { o.to = f.then; } o.fly = null; o.e = [n, n]; o.t = 0; o.safe = n; };

// ---- threads: the far end ties itself to its pin. The near end has to be held, by the ant that spun it or by a button
const rest = (W, n) => W.B.findIndex((b, j) => !b.fly && node(b) === n && !(W.A[1].job && W.A[1].job.k === 'roll' && W.A[1].job.b === j && W.A[1].job.on)); // the button lying at a point
const held = (W, t) => node(W.A[0]) === t.a && !W.A[0].to ? 1 : rest(W, t.a) >= 0 ? 2 : 0;
function threads(W, n) { const L = []; for (const [a, b, r, one] of scene(W).L || []) { if (a === n) L.push([b, r]); if (b === n && !one) L.push([a, r]); } return L; } // where a thread can go from here
function lost(W, t) { // a thread has come loose: whoever is on it floats back to where they stepped on
  W.T = W.T.filter(x => x !== t); if (has(lines(W), t.a, t.b)) return; for (const o of [...W.A, ...W.B]) if (!o.fly && !o.air && o.e[0] !== o.e[1] && same(o.e, t.a, t.b)) { fly(W, o, o.safe === t.a || o.safe === t.b ? o.safe : t.a, 'float', FALL, 26); if (o.to !== undefined) { o.to = null; o.job = null; } }
}

// ---- what a player can do. -> true if it can be done. Everything else is up to step()
function act(W, i, c) {
  const s = scene(W), a = W.A[i]; if (!a || !c || W.won) return false; const N = s.N, pt = n => typeof n === 'string' && Object.hasOwn(N, n);
  if (c.k === 'give') { if (s.ch !== 2) return false; a.give = c.on ? 1 : 0; return true; }
  if (c.k === 'steer') { if (s.X !== 'steam' || !(c.x === null || Number.isFinite(c.x) && c.x >= 0 && c.x <= SW)) return false; a.x = c.x; return true; }
  if (a.fly || a.air || s.X === 'spoon') return false; if (a.job && a.job.on) { if (!['go', 'spin', 'roll', 'lift', 'pull', 'nut'].includes(c.k)) return false; a.job.next = c; return true; } // first the button has to lie still
  if (c.k === 'go') { const t = c.to; if (!Array.isArray(t) || !pt(t[0]) || !pt(t[1]) || !Number.isFinite(t[2]) || t[2] < 0 || t[2] > 1) return false; if (!has(lines(W), t[0], t[1])) return false; if (!reach(W, i, t)) { const D = dists(W, lines(W, i), t), f = (s.F || []).find(f => reach(W, i, [f[0], f[0], 0]) && (D[f[1]] !== undefined || t[0] === f[1])); if (!f && s.X === 'scale') { a.to = [t[0], t[1], t[2]]; a.job = null; return true; } if (!f) return false; a.job = { k: 'float', a: f[0], u: f[1], next: [t[0], t[1], t[2]] }; a.to = [f[0], f[0], 0]; return true; } a.to = [t[0], t[1], t[2]]; a.job = null; return true; }
  if (c.k === 'spin') { if (i || !pt(c.a) || !pt(c.b) || !threads(W, c.a).some(l => l[0] === c.b) || !reach(W, i, [c.a, c.a, 0])) return false; a.job = { k: 'spin', a: c.a, b: c.b }; a.to = [c.a, c.a, 0]; return true; }
  if (c.k === 'lift') { if (i || !Number.isInteger(c.b) || !W.B[c.b]) return false; const u = (s.U || []).find(u => rest(W, u[1]) === c.b); if (!u || rest(W, u[0]) >= 0 || !reach(W, i, [u[0], u[0], 0])) return false; a.job = { k: 'lift', b: c.b, a: u[0], u: u[1] }; a.to = [u[0], u[0], 0]; return true; }
  if (c.k === 'roll') { const b = W.B[c.b]; if (!i || !Number.isInteger(c.b) || !b || b.fly || !pt(c.to) || node(b) === c.to || rest(W, c.to) >= 0 || !reach(W, i, [node(b), node(b), 0])) return false; const L = lines(W, 'r'), D = dists(W, L, [c.to, c.to, 0]); let to = c.to, dn = null; if (D[node(b)] === undefined) { const f = (s.F || []).find(f => D[f[1]] !== undefined && (node(b) === f[0] || dists(W, L, [f[0], f[0], 0])[node(b)] !== undefined)); if (!f || rest(W, f[1]) >= 0) return false; to = f[0]; dn = f[1]; } a.job = { k: 'roll', b: c.b, n: to, dn }; a.to = [node(b), node(b), 0]; return true; }
  if (c.k === 'pull') { const n = c.n; if (s.X !== 'pull' || !['gl', 'gr'].includes(n) || !reach(W, i, [n, n, 0])) return false; a.job = { k: 'pull', a: n }; a.to = [n, n, 0]; return true; }
  if (c.k === 'nut') { if (s.X !== 'scale' || W.X.nut || !reach(W, i, ['ln', 'ln', 0])) return false; a.job = { k: 'nut', a: 'ln' }; a.to = ['ln', 'ln', 0]; return true; }
  return false;
}

// ---- one step
function ant(W, i) {
  const a = W.A[i], s = scene(W); if (a.pull) a.pull--; if (a.fly) { if (++a.fly.n >= a.fly.N) land(a); return; } if (a.air) return steam(W, i); let j = a.job;
  if (j && j.k === 'roll' && !j.on) { const b = W.B[j.b], n = node(b); if (b.fly || n === null) { a.job = null; a.to = null; } else if (node(a) === n) { j.on = 1; a.to = null; } }
  if (j && j.on) { // rolling: the button goes ahead, the ant right behind it
    const b = W.B[j.b]; if (b.fly) { a.job = null; return; } const n = node(b); if (n !== null && j.next) { const c = j.next; a.job = null; a.e = [n, n]; a.t = 0; act(W, i, c); return; }
    const L = lines(W, 'r'), there = go(W, L, b, [j.n, j.n, 0], PUSH); if (!there && node(b) !== null && dists(W, L, [j.n, j.n, 0])[node(b)] === undefined) { a.job = null; } a.e = b.e.slice(); a.t = b.t; a.safe = b.safe; if (there || !a.job) { a.job = null; if (there && j.dn) fly(W, b, j.dn, 'drop', 26); else if (there && s.X === 'saw' && j.n === 'rt') fly(W, b, 'sr', 'saw', 20); } return;
  }
  if (!a.to) return; const L = lines(W, i), there = go(W, L, a, a.to, WALK * (s.ch === 2 ? 1.12 - .3 * size(W, i) : 1)); if (!there) { if (s.X !== 'scale' && node(a) !== null && !reach(W, i, a.to)) { a.to = null; a.job = null; } return; }
  a.to = null; if (!(j = a.job)) return; a.job = null;
  if (j.k === 'spin') { const l = threads(W, j.a).find(l => l[0] === j.b); W.T = W.T.filter(t => { if (t.a !== j.a) return true; if (t.b === j.b) return true; return rest(W, t.a) >= 0; }); if (l && !W.T.some(t => t.a === j.a && t.b === j.b)) W.T.push({ a: j.a, b: j.b, g: 0, s: 0, r: l[1] }); }
  else if (j.k === 'lift') { const b = W.B[j.b]; if (b && !b.fly && node(b) === j.u && rest(W, j.a) < 0) fly(W, b, j.a, 'lift', LIFT); }
  else if (j.k === 'float') { const n = j.next; fly(W, a, j.u, 'float', FALL, 14); a.fly.then = n; }
  else if (j.k === 'pull') a.pull = PULL; else if (j.k === 'nut' && !W.X.nut) W.X.nut = 1;
}
function steam(W, i) { // hanging in the steam: the smaller, the higher. Up and down is the size, left and right the thumb
  const a = W.A[i], z = size(W, i), r = coat(z), B = STEAM.BARS[W.X.side], hit = (x, y) => B.some(b => x > b[0] - r && x < b[2] + r && y > b[1] - r && y < b[3] + r); let [x, y] = a.air; const Y = steamY(z), v = Math.max(-2.6, Math.min(2.6, (Y - y) * .16));
  if (hit(x, y)) { for (const b of B) { if (!(x > b[0] - r && x < b[2] + r && y > b[1] - r && y < b[3] + r)) continue; const o = [[b[0] - r - x, 0], [b[2] + r - x, 0], [0, b[1] - r - y], [0, b[3] + r - y]].filter(p => x + p[0] >= STEAM.X0 && x + p[0] <= STEAM.X1).sort((p, q) => Math.abs(p[0] + p[1]) - Math.abs(q[0] + q[1]))[0]; if (o) { x += o[0]; y += o[1]; } } } // it grew while it was right beside something: make room
  if (!hit(x, y + v)) y += v; if (a.x !== null) { const u = Math.max(-2.3, Math.min(2.3, a.x - x)), n = Math.max(STEAM.X0, Math.min(STEAM.X1, x + u)); if (!hit(n, y)) x = n; }
  a.air = [x, y]; for (const n of W.X.side ? ['l2', 'll'] : ['l2']) { const p = scene(W).N[n]; if (Math.abs(x - p[0]) < STEAM.LAND && Math.abs(y - p[1]) < STEAM.LAND) { a.x = null; fly(W, a, n, 'hop', 8, 5); if (!W.X.side) { W.X.side = 1; W.X.mv = 40; const o = W.A[1 - i]; if (o.air) { fly(W, o, 'b', 'float', FALL, 0); o.x = null; } } return; } }
}
function special(W) {
  const s = scene(W), X = W.X, [a, b] = W.A, on = n => W.A.filter(q => node(q) === n);
  if (s.ch === 2) { // giving. It never goes further than there is room for the other one, in a hole or on a biscuit
    for (const i of [0, 1]) { if (!W.A[i].give) continue; const o = W.A[1 - i], e = s.E.find(l => o.e[0] !== o.e[1] && same(o.e, l[0], l[1])), room = e && e[2] === 'h' ? SMALL : e && e[2] === 'b' ? THIN : 1, zo = size(W, 1 - i), d = Math.min(s.give / 30, size(W, i), Math.max(0, room - zo)); W.z += i ? d : -d; } W.z = Math.max(0, Math.min(1, Math.round(W.z * 1e5) / 1e5));
  }
  if (s.X === 'saw') { const b = W.B[0]; if (X.saw) X.saw--; if (b.fly && b.fly.k === 'saw' && b.fly.n === b.fly.N - 1) { X.saw = 34; const o = W.A.findIndex(q => node(q) === 'sl'); if (o === 0 && !W.A[0].to) { fly(W, W.A[0], 't', 'fling', 40, 70); W.A[0].job = null; } }
    const up = ['tl', 't', 'pa', 'pb'].includes(node(b)) && W.A.every(q => { const p = pos(W, q); return p[1] > 420; }) && W.A.every(q => !q.fly && !q.job); if (up && ++X.off1 > 90) { X.off1 = 0; fly(W, b, 'f', 'drop', 40); } else if (!up) X.off1 = 0; }
  if (s.X === 'pull' && a.pull && b.pull && node(a) !== node(b)) W.won = 1;
  if (s.X === 'lid') { const p = ['p1', 'p2'].map(n => on(n).some(q => size(W, W.A.indexOf(q)) >= (X.p ? BIG - .06 : BIG))); X.p = p[0] ? 1 : p[1] ? 2 : 0; const under = W.A.some(q => same(q.e, 'c', 'd') && q.e[0] !== q.e[1]); X.up = Math.max(under ? 1 : 0, Math.min(1, Math.round((X.up + (X.p ? .07 : -.05)) * 100) / 100)); }
  if (s.X === 'scale') {
    let l = X.nut === 2 ? PAN.NUT : 0, r = 0; W.A.forEach((q, i) => { const w = weight(size(W, i)); if (q.e.includes('pl') && q.e[0] === q.e[1]) l += w; if (q.e.includes('pr') && q.e[0] === q.e[1]) r += w; }); const moving = W.A.some(q => q.e[0] !== q.e[1] && (q.e.includes('pl') || q.e.includes('pr')));
    if (!moving && l && r) { let to = Math.max(-PAN.R, Math.min(PAN.R, PAN.R * (l - r) / 3)); if (!a.give && !b.give) for (const v of X.nut ? [74] : [-64]) if (Math.abs(to - v) < PAN.CATCH) to = v; // close to a shelf, a pan catches on its edge once nobody gives any more
      X.off += Math.max(-1.9, Math.min(1.9, (to - X.off) * .09)); } else if (!moving) X.off += Math.max(-1.5, Math.min(1.5, -X.off)); X.off = Math.round(X.off * 100) / 100;
    if (X.nut === 1) { X.drop = (X.drop || 0) + 1; if (X.drop > 18) { X.nut = 2; } } if (!X.lace && on('tl').length) X.lace = 1;
  }
  if (s.X === 'steam') { if (X.mv) X.mv--; for (const q of W.A) if (node(q) === 'k' && !q.to) { q.air = at(W, 'k').slice(); q.x = null; } }
  if (s.X === 'spoon') {
    if (X.sp) { if (--X.sp) return; X.c = 0; X.th = 0; W.z = .5; return; } X.gave |= (a.give ? 1 : 0) | (b.give ? 2 : 0); X.t = Math.round((X.t + 1 / 30) * 1e4) / 1e4; const to = W.z * 2 - 1 + wave(X.t, X.ease); X.th += (to - X.th) * .09; if (Math.abs(X.th) > SPOON.STILL) X.c -= (X.th - Math.sign(X.th) * SPOON.STILL) * 2.2 * Math.max(.7, 1 - .06 * X.ease); else X.c *= .985; X.th = Math.round(X.th * 1e4) / 1e4; X.c = Math.round(X.c * 100) / 100; // the sugar slides to the lower end. It gets a little easier each time it falls in, if both of them have tried
    if (Math.abs(X.c) > SPOON.EDGE) { X.miss++; if (X.gave === 3) X.ease++; X.gave = 0; X.sp = 75; let k = 0; for (const w of WAVES) if (X.t > w[0]) k = w[0] - 1.3; X.t = Math.round(k * 1e4) / 1e4; } else if (X.t >= SPOON.T) W.won = 1;
  }
  if (s.ex && a && b && node(a) === s.ex && node(b) === s.ex) W.won = 1;
}
function step(W) {
  W.q++; if (W.won) return; for (const b of W.B) if (b.fly && ++b.fly.n >= b.fly.N) land(b);
  ant(W, 0); ant(W, 1);
  for (const t of W.T.slice()) { const h = held(W, t); if (t.g < GROW) { if (h === 1 || h === 2) t.g++; else W.T = W.T.filter(x => x !== t); continue; } if (h) t.s = 0; else if (++t.s > SLACK) lost(W, t); }
  special(W);
}
const quiet = o => !o.fly && !o.to && !o.air && !o.job && !o.pull;
const calm = W => scene(W).X !== 'spoon' && !W.won && W.A.every(quiet) && W.B.every(quiet) && W.T.every(t => t.g >= GROW) && JSON.stringify({ ...W, q: 0 }) === (() => { const c = copy(W); step(c); c.q = 0; return JSON.stringify(c); })(); // nothing moves until somebody does something
  return { CH, SCENES, STEP, TOP, act, calm, fresh, step };
  })();
  M.hatch = (function () {
// Hatch Night: a story for two ants. Tonight an egg hatches at the anthill, and they go to the big house for a blanket (the sewing table) and a sugar cube (the kitchen). Eight scenes in two chapters.
// Always two players, each with a job of their own: on the sewing table one spins threads and the other rolls buttons; in the kitchen there is only so much marshmallow to wear,
// and they can only give it to each other, never take it. So nobody can do it alone, and nobody can lose either: no clock, no lives. What happens in a scene is in hatchwalk.js, the same file on the phones.
// The table moves the scene and has the last word. A table stays for three days, so a pair can stop in the middle and carry on where they were.
const { STEP, TOP, CH, SCENES, fresh, act, step, calm } = M.hatchwalk;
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
const hatch = {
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
  return { hatch };
  })();
  M.crumbfacts = (function () {
// The sentences of Crumb of Truth. Every one was written for this game and checked on the page named with it (Dec 31, 2026). They stay on the server: a phone only gets the sentence, never the answer.
// While TinySchemes is English only (public/langs.json), a new entry needs just its English line; it is then only asked at tables that play in English.
// One entry: name, source, then en, de, es, zh, ar. In each language: the sentence with ___ for the gap | what really goes there | words that give it away (a player who writes one of them is asked for something else;
// / between alternatives, + when both have to be there) | five made-up answers for computers, for ideas and to fill up a small table | a little more, shown at the end.
// Good ones are funny to finish and nearly impossible to know. The made-up answers have to be as odd and as likely as the truth, or the truth stands out; none of them may happen to be true. New ones go at the end and none is moved or taken out: phones remember by number which ones they have seen. Arabic is spoken Levantine, like the rest of the app, so the real answer doesn't sound different from what people type.
// Too well known, or the sentence gives the answer away. They keep their place in the list, because phones remember by number, but are never asked
const OFF = 'parcelkids marathon byron eiffel peetax bearjail penguin logpoop devil crying strawgoat otters floss heels yulecat tanks elves'.split(' ');
const RAW = `
#catmail https://www.mentalfloss.com/animals/cats/time-cats-delivered-mail-belgium
In the 1870s, the Belgian city of Liège tried to have its letters delivered by ___.|cats|cat/kitten|owls;goats;geese;monkeys;donkeys|37 cats got little waterproof bags. Some took a whole day.
In den 1870ern wollte die belgische Stadt Lüttich ihre Briefe von ___ austragen lassen.|Katzen|katze/kater/kätzchen/mieze|Eulen;Ziegen;Gänsen;Affen;Eseln|37 Katzen bekamen kleine wasserdichte Taschen. Manche brauchten einen ganzen Tag.
En la década de 1870, la ciudad belga de Lieja intentó repartir sus cartas con ___.|gatos|gato/gatito/felino|búhos;cabras;gansos;monos;burros|37 gatos llevaban bolsitas impermeables. Algunos tardaron un día entero.
19世纪70年代，比利时列日市曾经尝试用___来送信。|猫|猫/喵|松鼠;山羊;鹅;猴子;驴|37只猫戴上了防水小袋子，有的花了一整天才送到。
بسبعينات القرن التاسع عشر، مدينة لييج ببلجيكا جرّبت توزّع الرسايل عن طريق ___.|قطط|قط/قطط/قطة/بسة/بسين/بسات|بوم;عنزات;وز;سعادين;حمير|37 قطة حملوا شنط صغيرة ما بتدخلها المي. في منهم أخدوا نهار كامل.
#snails https://www.bl.uk/stories/blogs/posts/knight-v-snail
In the margins of medieval books, knights are often drawn fighting ___.|snails|snail/slug|rabbits;geese;hedgehogs;frogs;beetles|Nobody knows for sure why the monks found this so funny.
Am Rand mittelalterlicher Bücher sieht man oft Ritter im Kampf gegen ___.|Schnecken|schnecke|Hasen;Gänse;Igel;Frösche;Käfer|Warum das damals so lustig war, weiß niemand genau.
En los márgenes de los libros medievales aparecen a menudo caballeros luchando contra ___.|caracoles|caracol/babosa|conejos;gansos;erizos;ranas;escarabajos|Nadie sabe con certeza por qué les hacía tanta gracia.
中世纪书籍的页边上，常常画着骑士在和___战斗。|蜗牛|蜗牛/蛞蝓|兔子;鹅;刺猬;青蛙;甲虫|没有人确切知道当时的人为什么觉得这很好笑。
على أطراف صفحات كتب العصور الوسطى، كتير بتلاقي فرسان عم يحاربوا ___.|حلزونات|حلزون/بزاق|أرانب;وز;قنافد;ضفادع;خنافس|ما حدا بيعرف أكيد ليش كانوا يشوفوها بتضحك.
#beavers https://www.smithsonianmag.com/smart-news/time-beavers-parachuted-idahos-backcountry-180953918/
In 1948, officials in Idaho moved 76 ___ to a new home by parachute.|beavers|beaver|skunks;wild turkeys;black bears;porcupines;raccoons|All but one landed safely. The test pilot was called Geronimo.
1948 brachte eine Behörde in Idaho 76 ___ mit dem Fallschirm in ihr neues Zuhause.|Biber|biber|Stinktiere;Truthähne;Schwarzbären;Stachelschweine;Waschbären|Alle bis auf einen landeten sicher. Der Testpilot hieß Geronimo.
En 1948, las autoridades de Idaho llevaron a 76 ___ a su nuevo hogar en paracaídas.|castores|castor|mofetas;pavos salvajes;osos negros;puercoespines;mapaches|Todos menos uno aterrizaron bien. El piloto de pruebas se llamaba Geronimo.
1948年，美国爱达荷州的官员用降落伞把76个___送到了新家。|海狸|海狸/河狸|臭鼬;野火鸡;黑熊;豪猪;浣熊|除了一只，全都平安落地。负责试跳的那只叫杰罗尼莫。
سنة 1948، بولاية آيداهو الأميركية نقلوا 76 ___ على بيتهم الجديد بالمظلات.|قندس|قندس/قنادس/سمور|ظربان;ديك رومي;دب أسود;نيص;راكون|كلهم وصلوا بالسلامة إلا واحد. اللي جرّبوا عليه كان اسمه جيرونيمو.
#treemail https://www.smithsonianmag.com/smart-news/what-happened-when-australian-city-gave-trees-email-addresses-180955851/
Melbourne gave its trees email addresses so people could report broken branches. Instead, the trees were sent ___.|love letters|love/fan mail/fanmail|birthday wishes;riddles;job applications;vacation photos;get-well cards|Some of the trees even wrote back.
Melbourne gab seinen Bäumen E-Mail-Adressen, damit man kaputte Äste melden kann. Stattdessen bekamen die Bäume ___.|Liebesbriefe|liebe/fanpost|Geburtstagsgrüße;Rätsel;Bewerbungen;Urlaubsfotos;Genesungswünsche|Manche Bäume haben sogar geantwortet.
Melbourne dio a sus árboles correos electrónicos para avisar de ramas rotas. En cambio, los árboles recibieron ___.|cartas de amor|amor/fans|felicitaciones de cumpleaños;adivinanzas;currículums;fotos de vacaciones;deseos de buena salud|Algunos árboles hasta contestaron.
墨尔本给树木设了电子邮箱，方便大家报告断枝。结果这些树收到的却是___。|情书|情书/表白/爱|生日祝福;谜语;求职信;度假照片;早日康复的祝福|有些树甚至还回了信。
مدينة ملبورن عطت الشجر إيميلات لحتى الناس تبلّغ عن الغصون المكسورة. بس اللي وصل للشجر كان ___.|رسايل حب|حب/غرام|معايدات عيد ميلاد;حزازير;طلبات شغل;صور عطلة;تمنيات بالشفا|في شجرات حتى ردّوا على الرسايل.
#parcelkids https://www.smithsonianmag.com/smart-news/brief-history-children-sent-through-mail-180959372/
When America's parcel post began in 1913, a few parents used it to send ___.|their children|child/kid/baby/babies/son/daughter/toddler|soup;the family dog;their mother-in-law;a live cow;their dirty laundry|It was cheaper than a train ticket. The mail carriers brought them to their grandparents.
Als 1913 in Amerika die Paketpost anfing, verschickten ein paar Eltern damit ___.|ihre Kinder|kind/baby/sohn/tochter/enkel|Suppe;den Familienhund;ihre Schwiegermutter;eine lebende Kuh;ihre schmutzige Wäsche|Das war billiger als eine Zugfahrkarte. Die Post brachte sie zu den Großeltern.
Cuando en 1913 empezó el servicio de paquetes en Estados Unidos, algunos padres lo usaron para mandar ___.|a sus hijos|hijo/hija/niño/niña/bebe|sopa;al perro de la familia;a su suegra;una vaca viva;su ropa sucia|Era más barato que un boleto de tren. El correo los llevaba con sus abuelos.
1913年美国刚开始寄送包裹时，有几位父母用它来寄___。|自己的孩子|孩子/小孩/婴儿/宝宝/儿子/女儿|热汤;家里的狗;丈母娘;一头活牛;脏衣服|这比买火车票便宜。邮递员把他们送到了爷爷奶奶家。
لما بلّش بريد الطرود بأميركا سنة 1913، كم أهل استعملوه ليبعتوا ___.|ولادهم|ولد/ولاد/طفل/أطفال/بيبي/ابن/بنت|شوربة;كلب البيت;حماتهم;بقرة عايشة;غسيلهم الوسخ|كان أرخص من تذكرة القطار. البوسطجي وصّلهم لعند ستّهم وجدّهم.
#marathon https://www.guinnessworldrecords.com/world-records/585341-longest-time-to-complete-a-marathon.html
The Japanese runner Shizo Kanakuri holds an odd world record: he took more than 54 years to ___.|finish a marathon|marathon/race|tie his shoes;find his hotel;thank his coach;return a library book;say hello to his rival|He fell ill during the 1912 Olympic race, went home without telling anyone, and came back to finish it in 1967.
Der japanische Läufer Shizo Kanakuri hält einen seltsamen Weltrekord: Er brauchte über 54 Jahre, um ___.|einen Marathon zu beenden|marathon/rennen/ziel|seine Schuhe zu binden;sein Hotel zu finden;seinem Trainer zu danken;ein Buch zurückzugeben;seinen Gegner zu grüßen|1912 wurde ihm beim Olympialauf schlecht, er fuhr heim, ohne etwas zu sagen, und lief 1967 zu Ende.
El corredor japonés Shizo Kanakuri tiene un récord mundial extraño: tardó más de 54 años en ___.|terminar un maratón|maraton/carrera/meta|atarse los zapatos;encontrar su hotel;dar las gracias a su entrenador;devolver un libro;saludar a su rival|En los Juegos de 1912 se sintió mal, se fue a casa sin avisar y volvió en 1967 para terminar.
日本跑步选手金栗四三有一项奇怪的世界纪录：他花了54年多才___。|跑完一场马拉松|马拉松/跑完/终点|系好鞋带;找到酒店;感谢教练;还掉图书馆的书;跟对手打招呼|1912年奥运会比赛中他身体不适，没告诉任何人就回了家，1967年才回来跑完。
العدّاء الياباني شيزو كاناكوري عنده رقم قياسي غريب: أخد أكتر من 54 سنة لحتى ___.|يخلّص ماراثون|ماراثون/سباق|يربط شحاطته;يلاقي الأوتيل;يشكر مدرّبه;يرجّع كتاب للمكتبة;يسلّم على خصمه|بأولمبياد 1912 تعب بنص السباق ورجع عالبيت بلا ما يقول لحدا، ورجع خلّصه سنة 1967.
#beach https://www.rnz.co.nz/news/world/4025/entire-beach-stolen-in-jamaica
In 2008, thieves in Jamaica stole ___.|a whole beach|beach/sand|a hotel elevator;a lighthouse;a railroad bridge;a golf course;a whole banana field|About 500 truckloads of white sand were gone.
2008 stahlen Diebe auf Jamaika ___.|einen ganzen Strand|strand/sand|einen Hotelaufzug;einen Leuchtturm;eine Eisenbahnbrücke;einen Golfplatz;ein ganzes Bananenfeld|Etwa 500 Lastwagen voll weißer Sand waren weg.
En 2008, unos ladrones robaron en Jamaica ___.|una playa entera|playa/arena|el ascensor de un hotel;un faro;un puente de tren;un campo de golf;un campo entero de plátanos|Desaparecieron unos 500 camiones de arena blanca.
2008年，牙买加的小偷偷走了___。|整片沙滩|沙滩/沙子/海滩/沙|酒店的电梯;一座灯塔;一座铁路桥;一个高尔夫球场;一整片香蕉园|大约500卡车的白沙不见了。
سنة 2008، حرامية بجامايكا سرقوا ___.|شط كامل|شط/رمل/شاطئ/بحر|مصعد أوتيل;منارة;جسر قطار;ملعب غولف;حقل موز كامل|اختفى شي 500 كميون رمل أبيض.
#bassoon https://darwinproject.ac.uk/earthworms
Can worms hear? Charles Darwin tested his with a whistle, a piano, and ___.|a bassoon|bassoon|a drum;a violin;a gong;a hunting horn;his own singing|The worms didn't care. They only noticed the piano when their pots stood on it.
Können Würmer hören? Charles Darwin prüfte das mit einer Pfeife, einem Klavier und ___.|einem Fagott|fagott|einer Trommel;einer Geige;einem Gong;einem Jagdhorn;seinem eigenen Gesang|Den Würmern war es egal. Nur wenn ihre Töpfe auf dem Klavier standen, merkten sie etwas.
¿Oyen las lombrices? Charles Darwin lo probó con un silbato, un piano y ___.|un fagot|fagot|un tambor;un violín;un gong;un cuerno de caza;su propio canto|A las lombrices les dio igual. Solo notaron el piano cuando sus macetas estaban encima.
蚯蚓听得见吗？达尔文用哨子、钢琴和___做过实验。|巴松管|巴松/大管/低音管|一面鼓;小提琴;铜锣;猎号;自己的歌声|蚯蚓毫无反应，只有花盆放在钢琴上时才有感觉。
الديدان بتسمع؟ تشارلز داروين جرّب مع ديدانه صفّارة وبيانو و___.|باسون|باسون/فاغوت|طبل;كمنجة;صنج;بوق صيد;صوته وهو يغنّي|الديدان ما فرقت معها. ما حسّت بالبيانو إلا لما حطّوا الأصيص فوقه.
#byron https://www.cam.ac.uk/research/news/lord-byron-and-the-bears-beneath-cambridge
Students at his college weren't allowed to have dogs, so the poet Lord Byron kept ___.|a bear|bear|a dog dressed as a professor;twelve swans;a wolf called Not A Dog;a goat in a wig;a talking parrot|He joked that the bear should become a professor there.
Hunde waren an seinem College verboten. Also hielt sich der Dichter Lord Byron ___.|einen Bären|bär/bären|einen Hund im Professorenkostüm;zwölf Schwäne;einen Wolf namens Kein Hund;eine Ziege mit Perücke;einen sprechenden Papagei|Er scherzte, der Bär solle dort Professor werden.
En su universidad estaban prohibidos los perros, así que el poeta Lord Byron tenía ___.|un oso|oso/osito|un perro vestido de profesor;doce cisnes;un lobo llamado No Soy Perro;una cabra con peluca;un loro parlanchín|Decía en broma que el oso debería ser profesor allí.
学院不准学生养狗，于是诗人拜伦养了___。|一头熊|熊|一条打扮成教授的狗;十二只天鹅;一匹名叫“不是狗”的狼;一只戴假发的山羊;一只会说话的鹦鹉|他还开玩笑说，这头熊应该去当院士。
الكلاب كانت ممنوعة بكلّيته، فالشاعر لورد بايرون ربّى ___.|دب|دب|كلب لابس متل بروفيسور;12 بجعة;ديب اسمه مش كلب;عنزة لابسة باروكة;ببغا بيحكي|كان يمزح ويقول إنه الدب لازم يصير أستاذ بالكلية.
#dali https://somethingcurated.com/2024/02/02/the-story-behind-salvador-dali-and-the-anteater
In 1969, the painter Salvador Dalí came out of a Paris metro station with ___ on a leash.|a giant anteater|anteater|an ocelot;a lobster;a goose;a fox;a small crocodile|The anteater was probably borrowed from a zoo for the photo.
1969 kam der Maler Salvador Dalí in Paris aus der Metro und führte ___ an der Leine.|einen großen Ameisenbären|ameisenbär|einen Ozelot;einen Hummer;eine Gans;einen Fuchs;ein kleines Krokodil|Der Ameisenbär war für das Foto wohl aus einem Zoo geliehen.
En 1969, el pintor Salvador Dalí salió del metro de París llevando con correa ___.|un oso hormiguero gigante|hormiguero|un ocelote;una langosta;un ganso;un zorro;un cocodrilo pequeño|Seguramente pidieron prestado el animal a un zoológico para la foto.
1969年，画家达利从巴黎地铁站走出来，手里的绳子牵着___。|一只大食蚁兽|食蚁兽|一只豹猫;一只龙虾;一只鹅;一只狐狸;一条小鳄鱼|那只食蚁兽多半是为了拍照从动物园借来的。
سنة 1969، الرسام سلفادور دالي طلع من محطة مترو بباريس وهو جارر برسن ___.|آكل نمل كبير|آكل نمل/اكل نمل/نمل|قط بري;كركند;وزة;تعلب;تمساح صغير|على الأغلب استعاروا الحيوان من حديقة حيوانات كرمال الصورة.
#lorz https://www.olympics.com/ioc/news/the-strange-case-of-the-st-louis-1904-marathon
The first marathon runner to cross the line at the 1904 Olympics had done part of the course ___.|by car|car/automobile/lift/hitchhik|on a horse;by bicycle;by streetcar;on a farm wagon;by rowboat|He was tired and got a ride. The car broke down, so he ran the rest. He didn't get to keep the win.
Der erste Marathonläufer im Ziel bei Olympia 1904 hatte einen Teil der Strecke ___ zurückgelegt.|mit dem Auto|auto/wagen/anhalter|auf einem Pferd;mit dem Fahrrad;mit der Straßenbahn;auf einem Heukarren;mit dem Ruderboot|Er war müde und ließ sich mitnehmen. Dann ging das Auto kaputt, und er lief weiter. Der Sieg zählte nicht.
El primero en llegar a la meta del maratón olímpico de 1904 había hecho parte del camino ___.|en coche|coche/carro/auto/automovil|a caballo;en bicicleta;en tranvía;en un carruaje de heno;en barca de remos|Estaba cansado y lo llevaron. El coche se averió y siguió corriendo. La victoria no valió.
1904年奥运会马拉松第一个冲线的选手，其中一段路是___完成的。|坐汽车|汽车/坐车/搭车/车|骑马;骑骡子;坐在牛背上;划船;踩着滑轮|他累了就搭了车，车坏了才接着跑。胜利当然不算数。
أول واحد وصل على خط النهاية بماراثون أولمبياد 1904 كان قاطع قسم من الطريق ___.|بالسيارة|سيارة/توصيلة|عالحصان;عالبسكليت;بالترام;على عرباية تبن;بقارب|كان تعبان فطلع بسيارة. تعطّلت السيارة فكمّل ركض. طبعا الفوز ما انحسب.
#firewood https://www.nbcnews.com/id/wbna50870836
In 2013, almost a million Norwegians watched part of a 12-hour TV show about ___.|firewood|wood/log/fireplace/fire|growing potatoes;lighthouses;making cheese;building a stone wall;polishing skis|Viewers complained: half said the bark must face up, the other half said down.
2013 schalteten fast eine Million Norweger bei einer 12-Stunden-Sendung ein. Thema: ___.|Brennholz|holz/kamin/feuer|Kartoffelanbau;Leuchttürme;Käseherstellung;eine Steinmauer;das Wachsen von Skiern|Es gab Beschwerden: Die einen wollten die Rinde nach oben, die anderen nach unten.
En 2013, casi un millón de noruegos vieron parte de un programa de televisión de 12 horas sobre ___.|leña|leña/madera/chimenea/fuego|el cultivo de patatas;los faros;cómo se hace el queso;un muro de piedra;cómo encerar esquís|Hubo quejas: unos querían la corteza hacia arriba y otros hacia abajo.
2013年，将近一百万挪威人看了一档12小时的电视节目，主题是___。|劈柴和烧火|柴/木头/火|种土豆;灯塔;做奶酪;砌石墙;给滑雪板打蜡|观众还投诉了：一半人说树皮要朝上，另一半说要朝下。
سنة 2013، تقريبا مليون نرويجي حضروا قسم من برنامج تلفزيون مدّته 12 ساعة عن ___.|حطب التدفئة|حطب/خشب/نار/مدفأة|زراعة البطاطا;المنارات;صناعة الجبنة;عمار حيط حجر;تشميع السكي|الناس اشتكت: نصّهم قالوا القشرة لازم تكون لفوق، ونصّهم قالوا لتحت.
#sandwich https://www.nasa.gov/missions/gemini/gemini-iii/fallout-from-the-unauthorized-gemini-iii-space-sandwich/
In 1965, the astronaut John Young secretly took ___ into space.|a corned beef sandwich|sandwich/burger|a deck of cards;a tiny bottle of whisky;a chess pawn;his lucky sock;a bag of jelly beans|It was hidden in his spacesuit. The crumbs got him into real trouble.
1965 schmuggelte der Astronaut John Young ___ ins All.|ein Sandwich mit Rindfleisch|sandwich/brot/semmel/brötchen|ein Kartenspiel;ein Fläschchen Whisky;einen Schachbauern;seine Glückssocke;eine Tüte Bonbons|Es steckte in seinem Raumanzug. Wegen der Krümel bekam er richtig Ärger.
En 1965, el astronauta John Young llevó a escondidas al espacio ___.|un sándwich de carne|sandwich/bocadillo/emparedado/torta|una baraja de cartas;una botellita de whisky;un peón de ajedrez;su calcetín de la suerte;una bolsa de caramelos|Lo escondió en su traje espacial. Las migas le causaron un buen lío.
1965年，宇航员约翰·杨偷偷把___带上了太空。|一个牛肉三明治|三明治/汉堡|一副扑克牌;一小瓶威士忌;一枚国际象棋的兵;自己的幸运袜子;一袋软糖|他把它藏在宇航服里。面包屑可让他惹了大麻烦。
سنة 1965، رائد الفضاء جون يونغ هرّب معه عالفضا ___.|سندويشة لحمة|سندويش/ساندويش|ورق شدّة;قنينة ويسكي صغيرة;بيدق شطرنج;جراب الحظ تبعه;كيس سكاكر|كانت مخبّاية ببدلته. الفتافيت عملت له مشكلة كبيرة.
#customs https://www.space.com/7044-moon-apollo-astronauts-customs.html
Back from the first Moon landing, the astronauts ___, just like other travelers.|signed a customs form|custom/declar/passport|got a parking ticket;stood in line for a taxi;missed their connecting flight;mailed postcards;had to pay for extra luggage|Under "cargo" it said: moon rock and moon dust samples.
Nach der ersten Mondlandung ging es den Astronauten wie anderen Reisenden: Sie ___.|unterschrieben ein Zollformular|zoll/pass/reisepass|bekamen einen Strafzettel;standen für ein Taxi an;kamen zu spät zum Anschluss;verschickten Postkarten;zahlten für Übergepäck|Unter "Fracht" stand: Proben von Mondgestein und Mondstaub.
Al volver de la primera llegada a la Luna, los astronautas ___, como cualquier viajero.|firmaron un formulario de aduana|aduana/pasaporte|recibieron una multa de aparcamiento;hicieron cola para un taxi;perdieron su vuelo de conexión;mandaron postales;pagaron exceso de equipaje|En "carga" ponía: muestras de roca y polvo lunar.
第一次登月回来后，宇航员们也和普通旅客一样___。|填了海关申报单|海关/申报/护照|收到了停车罚单;排队等出租车;错过了转机航班;寄了明信片;付了行李超重费|“货物”一栏写着：月球岩石和月球尘土样本。
بعد أول هبوط عالقمر، رواد الفضاء ___، متلهم متل أي مسافر.|مضوا ورقة جمارك|جمارك/جمرك/باسبور/جواز|أكلوا مخالفة وقوف;وقفوا بالدور لتكسي;راحت عليهم الطيارة التانية;بعتوا كروت بريدية;دفعوا عالوزن الزايد|تحت كلمة "حمولة" كتبوا: عيّنات حجر وغبار من القمر.
#ebay https://www.ebayinc.com/stories/news/meet-the-buyer-of-the-broken-laser-pointer/
The first thing ever sold on eBay, in 1995, was ___.|a broken laser pointer|laser/pointer|a used toothbrush;a signed baseball;a broken clock radio;a box of old stamps;a single chess piece|Somebody paid $14.83 for it.
Das Erste, was 1995 auf eBay verkauft wurde, war ___.|ein kaputter Laserpointer|laser|eine gebrauchte Zahnbürste;ein signierter Baseball;ein defekter Radiowecker;eine Kiste alter Briefmarken;eine einzelne Schachfigur|Jemand zahlte dafür 14,83 Dollar.
Lo primero que se vendió en eBay, en 1995, fue ___.|un puntero láser roto|laser/puntero|un cepillo de dientes usado;una pelota de béisbol firmada;un radio despertador estropeado;una caja de sellos viejos;una sola pieza de ajedrez|Alguien pagó 14,83 dólares por él.
1995年，eBay上卖出的第一件东西是___。|一支坏掉的激光笔|激光|一把用过的牙刷;一个签名棒球;一台坏掉的收音机闹钟;一盒旧邮票;一枚棋子|有人花了14.83美元买下它。
أول شي انباع على eBay سنة 1995 كان ___.|قلم ليزر مكسور|ليزر|فرشاية سنان مستعملة;طابة بيسبول موقّعة;راديو منبّه خربان;علبة طوابع قديمة;حجر شطرنج واحد|في حدا دفع فيه 14.83 دولار.
#floss https://www.guinnessworldrecords.com/world-records/630461-first-cotton-candy-candy-floss
In 1897, a candy maker invented the cotton candy machine together with ___.|a dentist|dentist/tooth|a sheep farmer;a hairdresser;his pillow salesman;a retired pirate;a wizard|His name was William Morrison. Nobody knows what his patients thought.
1897 erfand ein Zuckerbäcker die Zuckerwattemaschine zusammen mit ___.|einem Zahnarzt|zahn|einem Schafzüchter;einer Friseurin;einem Kissenverkäufer;einem Piraten im Ruhestand;einem Zauberer|Er hieß William Morrison. Was seine Patienten dazu sagten, weiß man nicht.
En 1897, un confitero inventó la máquina de algodón de azúcar junto con ___.|un dentista|dentista/odontologo|un criador de ovejas;una peluquera;un vendedor de almohadas;un pirata jubilado;un mago|Se llamaba William Morrison. No sabemos qué opinaban sus pacientes.
1897年，一位糖果商和___一起发明了棉花糖机。|一位牙医|牙医/牙科|一位养羊人;一位理发师;一位卖枕头的;一位退休海盗;一位魔法师|他叫威廉·莫里森。不知道他的病人们怎么想。
سنة 1897، بيّاع سكاكر اخترع مكنة غزل البنات سوا مع ___.|دكتور سنان|سنان/أسنان/طبيب اسنان|مربّي غنم;كوافيرة;بيّاع مخدّات;قرصان متقاعد;ساحر|كان اسمه وليم موريسون. ما منعرف شو كان رأي مرضاه.
#bubble https://www.smithsonianmag.com/innovation/accidental-invention-bubble-wrap-180971325/
Its inventors first wanted to sell bubble wrap as ___.|wallpaper|wallpaper/wall|a shower curtain;a beach mat;a lampshade;a raincoat;a floor covering|Nobody wanted it on their walls.
Luftpolsterfolie sollte nach dem Plan ihrer Erfinder zuerst als ___ verkauft werden.|Tapete|tapete/wand|Duschvorhang;Strandmatte;Lampenschirm;Regenmantel;Bodenbelag|Niemand wollte sie an der Wand haben.
Sus inventores querían vender el plástico de burbujas primero como ___.|papel pintado|papel pintado/pared/tapiz|cortina de ducha;esterilla de playa;pantalla de lámpara;impermeable;revestimiento de suelo|Nadie lo quiso en sus paredes.
气泡膜的发明者最初想把它当成___来卖。|墙纸|墙纸/壁纸/墙|浴帘;沙滩垫;灯罩;雨衣;地垫|可惜没人想把它贴在墙上。
اللي اخترعوا ورق الفقاعات كان بدهم يبيعوه بالأول على إنه ___.|ورق حيطان|حيطان/حيط/جدران|برداية حمّام;حصيرة بحر;غطا لمبة;معطف مطر;فرش للأرض|ما حدا رضي يحطّه عالحيط.
#webcam https://www.guinnessworldrecords.com/world-records/114885-first-webcam
Computer scientists in Cambridge set up the world's first webcam to keep an eye on ___.|the coffee pot|coffee|the printer;a parking spot;the office plant;the candy machine;the elevator|They were tired of walking to an empty pot.
Informatiker in Cambridge bauten die erste Webcam der Welt, um ___ im Auge zu behalten.|die Kaffeekanne|kaffee|den Drucker;einen Parkplatz;die Büropflanze;den Süßigkeitenautomaten;den Aufzug|Sie wollten nicht mehr umsonst zur leeren Kanne laufen.
Unos informáticos de Cambridge montaron la primera webcam del mundo para vigilar ___.|la cafetera|cafe/cafetera|la impresora;una plaza de aparcamiento;la planta de la oficina;la máquina de chocolatinas;el ascensor|Estaban hartos de caminar hasta una cafetera vacía.
剑桥大学的计算机科学家装了世界上第一个网络摄像头，为的是盯着___。|咖啡壶|咖啡|打印机;一个停车位;办公室的盆栽;零食机;电梯|他们受够了白跑一趟却发现壶是空的。
علماء كمبيوتر بكامبريدج ركّبوا أول ويبكام بالعالم ليراقبوا ___.|إبريق القهوة|قهوة|الطابعة;موقف سيارة;زريعة المكتب;ماكينة الشوكولا;المصعد|زهقوا من المشي لعند إبريق فاضي.
#wheel https://www.smithsonianmag.com/science-nature/a-salute-to-the-wheel-31805121/
To show that the new system was silly, an Australian got a patent in 2001 for ___.|the wheel|wheel|the paper clip;the spoon;the door;the ladder;the campfire|He called it a "circular transportation facilitation device".
Um zu zeigen, wie albern die neuen Regeln waren, ließ sich ein Australier 2001 ___ patentieren.|das Rad|rad/räder|die Büroklammer;den Löffel;die Tür;die Leiter;das Lagerfeuer|Er nannte es "kreisförmige Vorrichtung zur Erleichterung des Transports".
Para mostrar lo absurdo del nuevo sistema, un australiano patentó en 2001 ___.|la rueda|rueda|el clip;la cuchara;la puerta;la escalera;la hoguera|La llamó "dispositivo circular para facilitar el transporte".
2001年，一个澳大利亚人为了证明新制度有多离谱，给___申请到了专利。|轮子|轮子/车轮/轮|回形针;勺子;门;梯子;篝火|他把它叫作“圆形运输辅助装置”。
لحتى يبيّن قدّيش النظام الجديد سخيف، أسترالي أخد سنة 2001 براءة اختراع بـ ___.|الدولاب|دولاب/عجل/عجلة|مشبك الورق;الملعقة;الباب;السلّم;نار المخيّم|سمّاه "جهاز دائري لتسهيل النقل".
#appendix https://www.mentalfloss.com/geography/residents-villa-las-estrellas-antarctica-required-appendectomy
Whoever wants to live in a certain Chilean village in Antarctica must first ___.|have their appendix taken out|appendix/appendec/operation/surgery|have their wisdom teeth pulled;pass a swimming test;learn to drive a snowmobile;write their will;learn to bake bread|Even the children. The nearest big hospital is about 1,000 kilometers away.
Wer in einem chilenischen Dorf in der Antarktis leben will, muss sich vorher ___.|den Blinddarm entfernen lassen|blinddarm/operier/operation|die Weisheitszähne ziehen lassen;einer Schwimmprüfung stellen;ans Steuer eines Schneemobils wagen;mit einem Testament absichern;das Brotbacken beibringen|Sogar die Kinder. Das nächste große Krankenhaus ist rund 1000 Kilometer weit weg.
Quien quiera vivir en cierto pueblo chileno de la Antártida, antes tiene que ___.|operarse del apéndice|apendice/operar/operacion|sacarse las muelas del juicio;aprobar un examen de natación;aprender a conducir una moto de nieve;escribir su testamento;aprender a hacer pan|También los niños. El hospital grande más cercano está a unos 1000 kilómetros.
想住进南极洲的一个智利小村，必须先___。|切掉阑尾|阑尾/盲肠/手术|拔掉智齿;通过游泳考试;学会开雪地摩托;写好遗嘱;学会烤面包|连孩子也一样。最近的大医院在大约1000公里外。
اللي بدّه يعيش بضيعة تشيلية بالقطب الجنوبي، لازم قبل ___.|يشيل الزايدة|زايدة/زائدة/عملية|يقلع ضراس العقل;ينجح بفحص سباحة;يتعلّم يسوق موتو تلج;يكتب وصيّته;يتعلّم يخبز|حتى الولاد. أقرب مستشفى كبير بعيد شي 1000 كيلومتر.
#penguin https://www.edinburghzoo.org.uk/news/major-general-sir-nils-olav-baron-bouvet-islands
Edinburgh Zoo is home to a major general of the Norwegian King's Guard. He is ___.|a penguin|penguin|a very serious tortoise;the man who sells ice cream;a llama;stuffed;132 years old|Major General Sir Nils Olav inspects his soldiers when they visit.
Im Zoo von Edinburgh lebt ein Generalmajor der norwegischen Königsgarde. Er ist ___.|ein Pinguin|pinguin|eine sehr ernste Schildkröte;der Eisverkäufer;ein Lama;ausgestopft;132 Jahre alt|Generalmajor Sir Nils Olav mustert seine Soldaten, wenn sie zu Besuch kommen.
En el zoo de Edimburgo vive un general de la Guardia Real noruega. Es ___.|un pingüino|pinguino|una tortuga muy seria;el vendedor de helados;una llama;de peluche;un señor de 132 años|El general Sir Nils Olav pasa revista a sus soldados cuando lo visitan.
爱丁堡动物园里住着挪威国王卫队的一位少将，他是___。|一只企鹅|企鹅|一只非常严肃的乌龟;卖冰淇淋的人;一头羊驼;标本;132岁的老人|尼尔斯·奥拉夫爵士少将会在士兵来访时检阅他们。
بحديقة حيوانات إدنبرة ساكن لواء بالحرس الملكي النرويجي. هو ___.|بطريق|بطريق|سلحفة جدّية كتير;بيّاع البوظة;لاما;محنّط;عمره 132 سنة|اللواء السير نيلز أولاف بيستعرض جنوده لما يزوروه.
#invasion https://www.cbsnews.com/news/swiss-accidentally-invade-liechtenstein
In 2007, 170 Swiss soldiers marched into the neighboring country of Liechtenstein because ___.|they got lost in the dark|got lost/get lost/getting lost/were lost/dark/wrong way/by mistake/by accident|a bridge had washed away;they followed the wrong marching band;they were chasing a runaway horse;someone wanted a birthday surprise;they had run out of water|Nobody in Liechtenstein noticed.
2007 marschierten 170 Schweizer Soldaten ins Nachbarland Liechtenstein ein, weil ___.|sie sich im Dunkeln verlaufen hatten|verlauf/verirr/dunkel/falsch/versehen|eine Brücke eingestürzt war;sie einer Blaskapelle folgten;sie ein Pferd einfangen wollten;jemand Geburtstag hatte;ihnen das Wasser ausgegangen war|In Liechtenstein hat es niemand gemerkt.
En 2007, 170 soldados suizos entraron en el país vecino de Liechtenstein porque ___.|se perdieron en la oscuridad|se perd/perdid/oscur/error/equivoc|se había caído un puente;siguieron a una banda de música;perseguían a un caballo;alguien cumplía años;se habían quedado sin agua|En Liechtenstein nadie se dio cuenta.
2007年，170名瑞士士兵开进了邻国列支敦士登，因为他们___。|在黑夜里迷了路|迷路/走错/黑/迷了路|要绕过一座塌了的桥;跟着一支军乐队走了;在追一匹跑掉的马;想给人一个生日惊喜;没有水喝了|列支敦士登根本没人发现。
سنة 2007، 170 جندي سويسري دخلوا على ليختنشتاين جارتهم لأنه ___.|ضاعوا بالعتمة|ضاع/ضيّع/عتمة/غلط/ليل|كان في جسر واقع;لحقوا فرقة موسيقية;كانوا عم يلحقوا حصان هربان;كان عيد ميلاد حدا;خلصت المي معهم|بليختنشتاين ما حدا انتبه.
#elves https://icelandmonitor.mbl.is/news/news/2015/03/18/elves_make_compromise_with_road_administration
In 2015, road builders in Iceland carefully moved a 70-ton rock, because people said it was ___.|a church for elves|elf/elves/fairy/fairies/church|a sleeping giant;the mayor's grandfather;an egg;in a bad mood;the best seat in the country|A woman who says she can talk to elves had asked for it.
2015 versetzten Straßenbauer in Island vorsichtig einen 70 Tonnen schweren Felsen. Er galt nämlich als ___.|Kirche der Elfen|elf/elfe/kirche/fee|schlafender Riese;Großvater des Bürgermeisters;Ei;ziemlich schlecht gelaunt;bester Sitzplatz des Landes|Eine Frau, die mit Elfen sprechen kann, wie sie sagt, hatte darum gebeten.
En 2015, unos obreros de Islandia movieron con cuidado una roca de 70 toneladas, porque decían que era ___.|una iglesia de elfos|elfo/duende/hada/iglesia|un gigante dormido;el abuelo del alcalde;un huevo;muy gruñona;el mejor asiento del país|Lo pidió una mujer que dice hablar con los elfos.
2015年，冰岛的修路工人小心翼翼地搬走了一块70吨的岩石，因为据说它是___。|精灵的教堂|精灵/教堂/仙|沉睡的巨人;市长的爷爷;一颗蛋;一块爱生气的石头;全国最好的座位|一位自称能和精灵说话的女士提出了这个请求。
سنة 2015، عمّال طرقات بآيسلندا نقلوا بكل حذر صخرة وزنها 70 طن، لأنه الناس قالت إنها ___.|كنيسة للجنّيات|جن/جنيات/كنيسة/عفاريت/أقزام|عملاق نايم;جدّ رئيس البلدية;بيضة;معصّبة;أحسن مقعد بالبلد|اللي طلبت هالشي مرا بتقول إنها بتحكي مع الجنّيات.
#thursday https://www.smithsonianmag.com/travel/illegal-in-iceland-180957521/
Until 1987, Icelandic television did something special every Thursday: it ___.|showed nothing at all|nothing/off/no program/no show/closed|showed only chess;broadcast everything without sound;showed only old films;let viewers read the news;spoke only in rhyme|People were supposed to go out and meet each other.
Bis 1987 machte das isländische Fernsehen donnerstags etwas Besonderes: Es ___.|zeigte überhaupt nichts|nichts/kein/pause/schalte|zeigte nur Schach;sendete alles ohne Ton;zeigte nur alte Filme;ließ Zuschauer die Nachrichten lesen;sprach nur in Reimen|Die Leute sollten ausgehen und sich treffen.
Hasta 1987, la televisión islandesa hacía algo especial los jueves: ___.|no emitía nada|nada/no emit/apag/cerra|solo ponía ajedrez;emitía todo sin sonido;solo ponía películas viejas;dejaba leer las noticias a los espectadores;hablaba solo en verso|La idea era que la gente saliera y se viera.
1987年以前，冰岛电视台每到星期四就会___。|什么都不播|不播/停播/没有节目/什么都没|只播国际象棋;播节目时关掉声音;只放老电影;让观众来念新闻;全部用押韵的话播报|为的是让大家出门见见朋友。
لحد سنة 1987، التلفزيون بآيسلندا كان كل خميس يعمل شي مميّز: كان ___.|ما يعرض ولا شي|ولا شي/ما يعرض/مسكّر/يسكّر/مطفي|يعرض شطرنج بس;يبثّ بلا صوت;يعرض أفلام قديمة بس;يخلّي المشاهدين يقروا الأخبار;يحكي بالقافية بس|الفكرة إنه الناس تطلع وتشوف بعضها.
#heels https://www.npr.org/2009/05/18/104239042/heels-food-banned-from-ancient-greek-sites
To protect the old stones, visitors to ancient sites in Greece may not wear ___.|high heels|heel/stiletto/pumps|sunglasses;togas;tap shoes;squeaky sandals;helmets|They also scraped 60 pounds of old chewing gum off one theater.
Zum Schutz der alten Steine dürfen Besucher antiker Stätten in Griechenland keine ___ tragen.|Stöckelschuhe|stöckel/absätz/absatz/high heel/pumps|Sonnenbrillen;Togas;Steppschuhe;quietschenden Sandalen;Helme|In einem Theater wurden außerdem 27 Kilo alter Kaugummi abgekratzt.
Para proteger las piedras, en los sitios antiguos de Grecia no se permite llevar ___.|tacones altos|tacon/tacones|gafas de sol;togas;zapatos de claqué;sandalias que chirrían;cascos|En un teatro también rasparon 27 kilos de chicle viejo.
为了保护古老的石头，游客在希腊古迹里不准穿戴___。|高跟鞋|高跟/细跟|墨镜;古罗马长袍;踢踏舞鞋;吱吱响的凉鞋;头盔|他们还从一座剧场刮下了27公斤旧口香糖。
لحماية الحجارة القديمة، بالمواقع الأثرية باليونان ممنوع الزوار يلبسوا ___.|كعب عالي|كعب|نضارات شمس;عباية رومانية;أحذية رقص;صنادل بتزقزق;خوذ|كمان كشطوا 27 كيلو علكة قديمة من مسرح واحد.
#trousers https://www.npr.org/sections/thetwo-way/2013/02/08/171084568/parisian-women-now-officially-allowed-to-wear-pants
Until 2013, an old rule said that women in Paris needed permission from the police to ___.|wear pants|pants/trouser/jeans|ride a bicycle;smoke in public;whistle in the street;wear a top hat;swim in the river|By 1909 there was one exception: riding a horse or a bicycle.
Bis 2013 stand noch in einer alten Regel, dass Frauen in Paris eine Erlaubnis der Polizei brauchten, um ___.|Hosen zu tragen|hose/jeans|Fahrrad zu fahren;öffentlich zu rauchen;auf der Straße zu pfeifen;einen Zylinder zu tragen;im Fluss zu schwimmen|Ab 1909 gab es eine Ausnahme: auf dem Pferd oder dem Fahrrad.
Hasta 2013, una vieja norma decía que las mujeres de París necesitaban permiso de la policía para ___.|llevar pantalones|pantalon/pantalones/jeans/vaqueros|montar en bicicleta;fumar en público;silbar por la calle;llevar sombrero de copa;nadar en el río|Desde 1909 había una excepción: ir a caballo o en bicicleta.
直到2013年，巴黎还有一条老规定：女性要___，必须得到警察许可。|穿裤子|裤子/长裤/牛仔裤|骑自行车;在公共场所抽烟;在街上吹口哨;戴大礼帽;在河里游泳|1909年起有个例外：骑马或骑自行车的时候。
لحد سنة 2013، كان في قانون قديم بيقول إنه المرا بباريس لازمها إذن من الشرطة لحتى ___.|تلبس بنطلون|بنطلون/بنطال/جينز|تركب بسكليت;تدخّن برّا;تصفّر بالشارع;تلبس برنيطة عالية;تسبح بالنهر|من سنة 1909 كان في استثناء: إذا راكبة حصان أو بسكليت.
#wizard https://www.irishtimes.com/news/world/asia-pacific/magic-while-it-lasted-official-wizard-of-new-zealand-loses-contract-after-23-year-spell-1.4701330
For 23 years, the city of Christchurch in New Zealand paid a man to be ___.|its official wizard|wizard/magician/sorcerer/merlin/warlock|its official hermit;its official clown;the town ghost;its official cloud watcher;king for the tourists|His job was "acts of wizardry and other wizard-like services".
23 Jahre lang bezahlte die Stadt Christchurch in Neuseeland einen Mann als ___.|offiziellen Zauberer|zauber/magier/hexer/merlin|offiziellen Einsiedler;offiziellen Clown;Stadtgespenst;offiziellen Wolkenbeobachter;König für die Touristen|Seine Aufgabe: "Zauberei und andere zaubererähnliche Dienste".
Durante 23 años, la ciudad neozelandesa de Christchurch pagó a un hombre por ser ___.|su mago oficial|mago/hechicero/brujo/merlin|su ermitaño oficial;su payaso oficial;el fantasma de la ciudad;su observador oficial de nubes;rey para los turistas|Su trabajo: "actos de magia y otros servicios propios de un mago".
整整23年，新西兰的基督城付钱请一个人当___。|官方巫师|巫师/魔法师/魔术师/法师|官方隐士;官方小丑;城里的鬼魂;官方看云员;给游客看的国王|他的工作是“施展魔法以及其他巫师类服务”。
لمدّة 23 سنة، مدينة كرايستشيرش بنيوزيلندا دفعت لزلمة لحتى يكون ___.|ساحر رسمي|ساحر/سحر/مشعوذ|ناسك رسمي;مهرّج رسمي;شبح المدينة;مراقب غيوم رسمي;ملك للسيّاح|شغله كان "أعمال سحر وغيرها من خدمات السحرة".
#geese https://www.thestar.com.my/news/world/2023/12/20/brazilian-039geese-agents039-honk-in-case-of-prison-break
A prison in Brazil has replaced its guard dogs with ___.|geese|goose/geese/ducks/swan|donkeys;peacocks;llamas;ostriches;wild pigs|They honk loudly as soon as anybody moves.
Ein Gefängnis in Brasilien hat seine Wachhunde ersetzt, und zwar durch ___.|Gänse|gans/gänse/enten/schwäne|Esel;Pfauen;Lamas;Strauße;Wildschweine|Sie schnattern laut los, sobald sich jemand bewegt.
Una cárcel de Brasil ha cambiado sus perros guardianes por ___.|gansos|ganso/oca/pato/cisne|burros;pavos reales;llamas;avestruces;jabalíes|Graznan muy fuerte en cuanto alguien se mueve.
巴西有座监狱不用看门狗了，改用___。|鹅|鹅/鸭|驴;孔雀;羊驼;鸵鸟;野猪|只要有人动一下，它们就大声叫。
سجن بالبرازيل شال كلاب الحراسة وحطّ محلّها ___.|وز|وز/وزات/بط/إوز|حمير;طواويس;لاما;نعام;خنازير برّية|بيصيروا يصيّحوا أول ما حدا يتحرّك.
#bearjail https://atlasobscura.com/articles/churchill-polar-bear-jail
The town of Churchill in Canada has a jail with 28 cells, just for ___.|polar bears|bear/polar|snowmen;bad singers;people who shovel badly;runaway shopping carts;noisy snowmobiles|They only get water. When the sea freezes over, they are let go.
Die Stadt Churchill in Kanada hat ein Gefängnis mit 28 Zellen, nur für ___.|Eisbären|bär/bären|Schneemänner;schlechte Sänger;faule Schneeschaufler;entlaufene Einkaufswagen;laute Motorschlitten|Es gibt nur Wasser. Wenn das Meer zufriert, dürfen sie gehen.
El pueblo de Churchill, en Canadá, tiene una cárcel con 28 celdas solo para ___.|osos polares|oso/polar|muñecos de nieve;malos cantantes;vecinos que no quitan la nieve;carritos de compra fugados;motos de nieve ruidosas|Solo les dan agua. Cuando el mar se congela, los sueltan.
加拿大丘吉尔镇有一座28间牢房的监狱，专门关___。|北极熊|熊|雪人;唱歌难听的人;不好好铲雪的人;逃跑的购物车;吵闹的雪地摩托|里面只给水喝。等海面结冰，就放它们走。
ضيعة تشرشل بكندا عندها سجن فيه 28 زنزانة، بس لـ ___.|الدببة القطبية|دب/دببة|رجال التلج;المغنيين البشعين;اللي ما بيجرفوا التلج;عربيات السوبرماركت الهربانة;الموتوسيكلات المزعجة|بيعطوهم بس مي. لما البحر يجلّد، بيطلعوا.
#tanks https://www.snopes.com/fact-check/british-tanks-for-tea/
Since 1945, British tanks have had a special device on board, so the crew never has to get out to ___.|make tea|tea/kettle/boil|say sorry;feed the ducks;check the cricket score;iron their shirts;water the flowers|It is called a boiling vessel, and it heats up meals too.
Seit 1945 haben britische Panzer ein besonderes Gerät an Bord. Niemand muss mehr aussteigen, um ___.|Tee zu kochen|tee/wasserkocher|sich zu entschuldigen;die Enten zu füttern;die Kricketergebnisse zu erfahren;Hemden zu bügeln;die Blumen zu gießen|Es kocht Wasser und macht auch das Essen warm.
Desde 1945, los tanques británicos llevan un aparato especial para que nadie tenga que salir a ___.|hacer té|te/tetera/infusion|pedir perdón;dar de comer a los patos;mirar los resultados del críquet;planchar camisas;regar las flores|Hierve agua y también calienta la comida.
1945年以来，英国坦克里都有一种特别的装置，这样士兵不用下车就能___。|泡茶|茶|道歉;喂鸭子;查板球比分;熨衬衫;浇花|它能烧开水，也能热饭。
من سنة 1945، الدبابات البريطانية فيها جهاز خاص، لحتى ما حدا يضطر ينزل كرمال ___.|يعمل شاي|شاي/إبريق|يعتذر;يطعمي البط;يشوف نتيجة الكريكت;يكوي قمصانه;يسقي الورد|بيغلي مي وبيسخّن الأكل كمان.
#monkeymen https://www.npr.org/sections/parallels/2014/08/05/337973461/india-makes-a-renewed-push-to-crack-down-on-monkey-business
To keep small monkeys away from government buildings, New Delhi hired 40 men to ___.|pretend to be bigger monkeys|monkey/ape/langur/gorilla/imitat|dress up as tigers;beat drums at dawn;throw water balloons;blow trumpets;plant thorny bushes|They walk around and make the calls of a bigger kind of monkey.
Um kleine Affen von den Regierungsgebäuden zu verscheuchen, stellte Neu-Delhi 40 Männer ein. Ihre Aufgabe: ___.|größere Affen nachmachen|affe/nachmach/nachahm/gorilla|sich als Tiger verkleiden;bei Sonnenaufgang trommeln;Wasserbomben werfen;Trompete blasen;Dornenbüsche pflanzen|Sie laufen herum und rufen wie eine größere Affenart.
Para alejar a los monos pequeños de los edificios del gobierno, Nueva Delhi contrató a 40 hombres para ___.|imitar a monos más grandes|mono/imitar/gorila/simio|disfrazarse de tigre;tocar tambores al amanecer;lanzar globos de agua;tocar la trompeta;plantar arbustos con espinas|Caminan por ahí y gritan como una especie de mono más grande.
为了赶走政府大楼附近的小猴子，新德里雇了40个人来___。|模仿大猴子|猴/模仿/猩猩|扮成老虎;天亮时敲鼓;扔水气球;吹小号;种带刺的灌木|他们四处走动，学一种更大的猴子叫。
لحتى يبعّدوا القرود الصغيرة عن مباني الحكومة، نيودلهي وظّفت 40 زلمة ___.|يقلّدوا قرود أكبر|قرد/قرود/يقلّد/غوريلا/سعدان/سعادين|يلبسوا متل نمورة;يدقّوا طبول الصبح;يكبّوا بالونات مي;ينفخوا بوق;يزرعوا شوك|بيمشوا وبيعملوا أصوات متل نوع قرود أكبر.
#crying https://time.com/90981/watch-these-adorable-babies-compete-in-a-crying-contest/
At an old festival in Japan, sumo wrestlers compete to make babies ___.|cry|cry/cries/crying/weep/scream|fall asleep;say "sumo";burp;laugh at a fish;bow|The loudest and longest cry wins. It's said to keep the babies healthy.
Bei einem alten Fest in Japan versuchen Sumoringer um die Wette, Babys ___ zu bringen.|zum Weinen|wein/heul/schrei|zum Einschlafen;zum Rülpsen;zum Verbeugen;zum Lachen über einen Fisch;zum Wort "Sumo"|Das lauteste und längste Weinen gewinnt. Es soll die Babys gesund halten.
En una antigua fiesta de Japón, luchadores de sumo compiten para ver qué bebé ___.|llora más|llor/grit|se duerme antes;dice "sumo";eructa más fuerte;se ríe de un pez;hace una reverencia|Gana el llanto más fuerte y más largo. Dicen que trae salud a los bebés.
在日本一个古老的节日上，相扑选手比赛谁能让宝宝___。|哭出来|哭|睡着;说出“相扑”;打嗝;对着鱼笑;鞠躬|哭得最响最久的宝宝获胜，据说能保佑健康。
بمهرجان قديم باليابان، مصارعين السومو بيتنافسوا مين بيخلّي البيبي ___.|يبكي|يبكي/بكي/يعيّط/يصرّخ|ينام;يقول سومو;يتكرّع;يضحك على سمكة;ينحني|البكي الأعلى والأطول بيربح. بيقولوا إنه بيجيب الصحة للبيبي.
#poems https://www.smithsonianmag.com/arts-culture/when-the-olympics-gave-out-medals-for-art-6878965/
Until 1948, you could win an Olympic medal for ___.|writing poems|poem/poet/writ/literature|juggling;whistling;baking bread;gardening;dancing the waltz|There were also medals for painting, music, and architecture.
Bis 1948 konnte man bei Olympia eine Medaille gewinnen, und zwar im ___.|Gedichteschreiben|gedicht/dicht/schreib/literatur/poesie|Jonglieren;Pfeifen;Brotbacken;Gärtnern;Walzertanzen|Es gab auch Medaillen für Malerei, Musik und Architektur.
Hasta 1948 se podía ganar una medalla olímpica por ___.|escribir poemas|poem/poesia/escrib/literatura|hacer malabares;silbar;hornear pan;cuidar un jardín;bailar el vals|También había medallas de pintura, música y arquitectura.
1948年以前，在奥运会上___也能赢得奖牌。|写诗|诗/写作/文学|抛球杂耍;吹口哨;烤面包;种花;跳华尔兹|当时绘画、音乐和建筑也有奖牌。
لحد سنة 1948، كان فيك تربح ميدالية أولمبية بـ ___.|كتابة الشعر|شعر/قصيدة/قصايد/كتابة|الخفّة بالطابات;الصفير;خبز الخبز;زراعة الورد;رقص الفالس|كان في كمان ميداليات للرسم والموسيقى والعمارة.
#organ https://www.classicfm.com/composers/cage/as-slow-as-possible-organ-chord-change/
In a church in Halberstadt, Germany, a very slow piece of organ music began in 2001. It will end in the year ___.|2640|2640|2601;2840;2222;3001;2401|Crowds come from far away whenever the sound changes. That's sometimes years apart.
In einer Kirche in Halberstadt begann 2001 ein sehr langsames Orgelstück. Es endet im Jahr ___.|2640|2640|2601;2840;2222;3001;2401|Wenn sich der Klang ändert, kommen Leute von weit her. Manchmal dauert das Jahre.
En una iglesia de Halberstadt, Alemania, empezó en 2001 una pieza de órgano muy lenta. Terminará en el año ___.|2640|2640|2601;2840;2222;3001;2401|Cuando cambia el sonido, viene gente de muy lejos. A veces pasan años entre un cambio y otro.
德国哈尔伯施塔特的一座教堂里，一首超慢的管风琴曲从2001年开始演奏，将在___年结束。|2640|2640|2601;2840;2222;3001;2401|每次换音，人们都从远方赶来。有时一等就是好几年。
بكنيسة بهالبرشتات بألمانيا، بلّشت سنة 2001 مقطوعة أورغ بطيئة كتير. رح تخلص سنة ___.|2640|2640|2601;2840;2222;3001;2401|كل ما يتغيّر الصوت، بتيجي ناس من بعيد. أوقات بتمرق سنين بين تغيير وتغيير.
#soup https://www.smithsonianmag.com/smart-news/how-the-vienna-vegetable-orchestra-performs-music-using-carrots-turnips-radishes-and-pumpkins-180986200/
After every concert, an orchestra in Vienna gives the audience something made from the leftovers of its instruments: ___.|soup|soup/stew/broth|bookmarks;candles;toothpicks;coasters;writing paper|They play carrots, cucumbers, and pumpkins, fresh for every show.
Nach jedem Konzert bekommt das Publikum eines Wiener Orchesters etwas, das aus den Resten der Instrumente gemacht ist: ___.|Suppe|suppe/eintopf/brühe|Lesezeichen;Kerzen;Zahnstocher;Untersetzer;Briefpapier|Gespielt wird auf Möhren, Gurken und Kürbissen, für jeden Auftritt frisch.
Después de cada concierto, una orquesta de Viena da al público algo hecho con las sobras de sus instrumentos: ___.|sopa|sopa/caldo/guiso|marcapáginas;velas;palillos;posavasos;papel de carta|Tocan zanahorias, pepinos y calabazas, frescos para cada función.
维也纳有个乐团，每次音乐会后都会用乐器剩下的边角料做成___，请观众享用。|汤|汤|书签;蜡烛;牙签;杯垫;信纸|他们演奏的是胡萝卜、黄瓜和南瓜，每场都用新鲜的。
بعد كل حفلة، في أوركسترا بفيينا بتعطي الجمهور شي معمول من بقايا آلاتها: ___.|شوربة|شوربة/مرق/يخنة|فواصل كتب;شمع;نكّاشات سنان;قواعد كبايات;ورق رسايل|بيعزفوا على جزر وخيار ويقطين، وكل حفلة خضرا جديدة.
#eiffel https://www.toureiffel.paris/en/news/history-and-culture/who-sold-eiffel-tower
In the 1920s, a con man in Paris managed to sell ___ to a scrap dealer.|the Eiffel Tower|eiffel/tower|the river;his own shadow;a rainbow;the president's bicycle;12 invisible trains|It wasn't his, of course. The buyer was too embarrassed at first to make a fuss.
In den 1920ern verkaufte ein Betrüger in Paris einem Schrotthändler ___.|den Eiffelturm|eiffel/turm|den Fluss;seinen eigenen Schatten;einen Regenbogen;das Fahrrad des Präsidenten;12 unsichtbare Züge|Er gehörte ihm natürlich nicht. Der Händler merkte es erst, als er bezahlt hatte.
En los años 20, un estafador consiguió vender en París a un chatarrero ___.|la Torre Eiffel|eiffel/torre|el río;su propia sombra;un arcoíris;la bicicleta del presidente;12 trenes invisibles|No era suya, claro. El comprador se dio cuenta después de pagar.
20世纪20年代，巴黎的一个骗子把___卖给了废铁商。|埃菲尔铁塔|埃菲尔/铁塔|塞纳河;自己的影子;一道彩虹;总统的自行车;12列隐形火车|那当然不是他的。废铁商付了钱才发现上当。
بعشرينات القرن الماضي، نصّاب بباريس باع لتاجر خردة ___.|برج إيفل|إيفل/ايفل/برج|النهر;خياله;قوس قزح;بسكليت الرئيس;12 قطار مخفي|أكيد ما كان إله. التاجر ما انتبه إلا بعد ما دفع.
#pizza https://www.rnz.co.nz/news/world/573556/ig-nobel-prizes-celebrate-pizza-eating-lizards-drunk-bats-and-garlic-flavoured-breast-milk
At a seaside resort in Togo, wild lizards steal food from the tourists. What they like best is ___.|four-cheese pizza|pizza/cheese|ripe mangoes;fried fish;chocolate cake;french fries;scrambled eggs|Scientists tested it. The lizards left the other kind of pizza alone.
In einem Badeort in Togo klauen wilde Echsen den Touristen das Essen. Am liebsten mögen sie ___.|Pizza mit vier Käsesorten|pizza/käse|reife Mangos;gebratenen Fisch;Schokoladenkuchen;Pommes frites;Rührei|Forscher haben es getestet. Andere Pizza ließen die Echsen liegen.
En una playa de Togo, unos lagartos salvajes roban comida a los turistas. Lo que más les gusta es ___.|la pizza de cuatro quesos|pizza/queso|los mangos maduros;el pescado frito;la tarta de chocolate;las patatas fritas;los huevos revueltos|Unos científicos lo probaron. La otra pizza ni la tocaron.
在多哥的一个海滨度假村，野生蜥蜴会偷游客的食物。它们最爱的是___。|四种芝士披萨|披萨/芝士/奶酪/比萨|熟芒果;炸鱼;巧克力蛋糕;薯条;炒鸡蛋|科学家做了测试，另一种披萨它们碰都不碰。
بمنتجع بحري بالتوغو، في سحالي بتسرق أكل السيّاح. أكتر شي بتحبّه ___.|بيتزا أربع أجبان|بيتزا/جبنة|المانجا المستوية;السمك المقلي;كاتو الشوكولا;البطاطا المقلية;البيض المقلي|علماء جرّبوا، والنوع التاني من البيتزا ما قرّبت عليه.
#leaves https://www.snopes.com/fact-check/dog-leaf-cookie/
At a school in Colombia, a dog saw children buying cookies. Now he buys his own and pays with ___.|leaves|leaf/leaves|sticks;stones;bones;bottle caps;flowers|He brings a leaf in his mouth and waits politely.
An einer Schule in Kolumbien sah ein Hund, wie Kinder Kekse kauften. Er kaufte sich dann auch welche und zahlte mit ___.|Blättern|blatt/blätter/laub|Stöckchen;Steinen;Knochen;Kronkorken;Blumen|Er brachte ein Blatt im Maul und wartete brav.
En una escuela de Colombia, un perro vio a los niños comprar galletas. Empezó a comprar también, y pagaba con ___.|hojas de árbol|hoja/hojas|palos;piedras;huesos;tapas de botella;flores|Llegaba con una hoja en la boca y esperaba con educación.
哥伦比亚一所学校里，有只狗看见孩子们买饼干，于是它也来买，用___付钱。|树叶|叶子/树叶/叶|小木棍;石头;骨头;瓶盖;花|它叼着一片叶子来，乖乖地等着。
بمدرسة بكولومبيا، كلب شاف الولاد عم يشتروا كعك. صار يشتري هو كمان، ويدفع بـ ___.|ورق شجر|ورق شجر/ورقة شجر/شجر/ورق|عيدان;حجار;عضام;غطيان قناني;ورود|كان ييجي بورقة بتمّه وينطر بكل أدب.
#ratcars https://magazine.richmond.edu/article/-/25752/i-taught-rats-to-drive-but-they-taught-me-to-enjoy-the-ride.html
Scientists in Virginia taught rats to ___. Some of them seemed to enjoy it.|drive tiny cars|driv/car/cars|ride skateboards;row tiny boats;swing on swings;push shopping carts;climb ropes to music|The first car was made from a cereal container. The reward was more cereal.
Forscher in Virginia brachten Ratten etwas bei: ___. Manchen machte es sichtlich Spaß.|winzige Autos fahren|auto/fahr/lenk|Skateboard rollen;kleine Boote rudern;auf Schaukeln schwingen;Einkaufswagen schieben;zu Musik an Seilen klettern|Das erste Auto war aus einer Müslidose. Zur Belohnung gab es Müsli.
Unos científicos de Virginia enseñaron a las ratas a ___. A algunas parecía gustarles.|conducir coches diminutos|conduc/coche/auto/carro/manej|montar en monopatín;remar en barquitos;columpiarse;empujar carretillas;trepar cuerdas con música|El primer coche era un envase de cereales. El premio eran más cereales.
美国弗吉尼亚州的科学家教会了老鼠___，有几只看起来还挺喜欢。|开小汽车|开车/汽车/车|玩滑板;划小船;荡秋千;推购物篮;跟着音乐爬绳子|第一辆车是用麦片盒做的，奖励也是麦片。
علماء بفرجينيا علّموا الفيران ___. وفي منهم بيّن عليهم مبسوطين.|يسوقوا سيارات صغيرة|سواقة/يسوق/سيارة/سيارات|يركبوا سكيتبورد;يجدّفوا بقوارب صغار;يلعبوا عالمرجيحة;يدفشوا عرباية;يطلعوا عالحبل مع الموسيقى|أول سيارة كانت من علبة كورن فليكس. والجايزة كانت كورن فليكس.
#mooloo https://www.npr.org/2021/09/15/1037387164/cows-pee-training-mooloo-nitrous-oxide-pollution
In 2021, researchers reported that they had taught young cows to ___.|use a toilet|toilet/potty/bathroom/loo/restroom/pee/latrine|open gates;ring a bell for food;walk backwards;come when called;use a shower|11 of 16 learned it, for a treat. It helps to keep the air clean.
2021 berichteten Forscher, dass sie jungen Kühen etwas beigebracht hatten: ___.|auf die Toilette gehen|toilette/klo/pinkel/wc|Tore öffnen;für Futter eine Glocke läuten;rückwärts gehen;auf Zuruf kommen;selbst duschen|11 von 16 lernten es, für eine Leckerei. Das hält die Luft sauber.
En 2021, unos investigadores contaron que habían enseñado a vacas jóvenes a ___.|usar el baño|baño/inodoro/retrete/orinal/pipi/orinar|abrir puertas;tocar una campana para comer;caminar hacia atrás;venir cuando las llaman;ducharse solas|11 de 16 lo aprendieron, por una golosina. Ayuda a mantener el aire limpio.
2021年，研究人员宣布他们教会了小牛___。|上厕所|厕所/马桶/尿/便|开栅栏门;摇铃要吃的;倒着走;一叫就来;自己淋浴|16头里有11头学会了，奖励是零食。这样空气会更干净。
سنة 2021، باحثين خبّروا إنهم علّموا عجول صغيرة ___.|تفوت عالحمّام|حمّام/حمام/تواليت/تبوّل|تفتح البوابات;تدقّ جرس لتاكل;تمشي لورا;تجي لما ينادولها;تتحمّم لحالها|11 من 16 تعلّموا، كرمال شي طيّب. هالشي بيخلّي الهوا أنضف.
#stilts https://www.snexplores.org/article/ants-stilts
To find out how desert ants find their way home, scientists gave some of them ___.|stilts|stilt|tiny backpacks;sunglasses;little wheels;hats;paint on their eyes|With longer legs, they walked too far. So ants seem to count their steps!
Um zu verstehen, wie Wüstenameisen nach Hause finden, gaben Forscher einigen von ihnen ___.|Stelzen|stelze|winzige Rucksäcke;Sonnenbrillen;kleine Räder;Hüte;Farbe auf die Augen|Mit längeren Beinen liefen sie zu weit. Ameisen zählen also wohl ihre Schritte!
Para saber cómo vuelven a casa las hormigas del desierto, unos científicos les pusieron a algunas ___.|zancos|zanco/zancos|mochilas diminutas;gafas de sol;ruedecitas;sombreros;pintura en los ojos|Con patas más largas, se pasaban de largo. ¡Parece que las hormigas cuentan sus pasos!
为了弄清沙漠蚂蚁怎么找到回家的路，科学家给一些蚂蚁装上了___。|高跷|高跷|迷你背包;墨镜;小轮子;帽子;遮眼的颜料|腿变长后它们走过了头。看来蚂蚁会数步子！
لحتى يعرفوا كيف نمل الصحرا بيرجع على بيته، علماء ركّبوا لكم نملة ___.|عكازات طويلة للإجرين|عكاز/عكازات/إجرين خشب/أرجل خشب|شناتي ضهر صغيرة;نضّارات شمس;دواليب صغيرة;برانيط;دهان على عيونهم|بإجرين أطول مشيوا زيادة. يعني النمل عالأغلب بيعدّ خطواته!
#goataccent https://www.qmul.ac.uk/media/news/2012/se/goat-kids-develop-accents.html
Researchers in London found that young goats pick up ___ from the goats they grow up with.|an accent|accent/dialect|a way of walking;a fear of dogs;a taste for flowers;a sense of rhythm;a favorite sleeping position|Goats from the same group sound more and more alike.
Forscher in London fanden heraus, dass junge Ziegen von ihren Freunden etwas übernehmen: ___.|den Akzent|akzent/dialekt/aussprache|die Art zu gehen;die Angst vor Hunden;die Vorliebe für Blumen;das Gefühl für Rhythmus;die Schlafposition|Ziegen aus einer Gruppe klingen sich immer ähnlicher.
Unos investigadores de Londres descubrieron que las cabras jóvenes copian de sus compañeras ___.|el acento|acento/dialecto|la forma de andar;el miedo a los perros;el gusto por las flores;el sentido del ritmo;la postura para dormir|Las cabras de un mismo grupo suenan cada vez más parecidas.
伦敦的研究人员发现，小山羊会从一起长大的同伴那里学到___。|口音|口音/方言/腔调|走路的样子;怕狗的毛病;爱吃花的习惯;节奏感;睡觉的姿势|同一群里的山羊，叫声会越来越像。
باحثين بلندن اكتشفوا إنه العنزات الصغار بتلقط من رفقاتها ___.|اللهجة|لهجة/لكنة|طريقة المشي;الخوف من الكلاب;حبّ الورد;حسّ الإيقاع;وضعية النوم|عنزات نفس المجموعة بيصير صوتهم يشبه بعضه أكتر وأكتر.
#frogeyes https://www.discovermagazine.com/frogs-use-their-eyes-to-push-food-down-while-swallowing-1818
When a frog swallows a cricket, it helps to push it down with ___.|its eyes|eye|its elbows;a gulp of air;a little hop;its chin;a sip of water|The eyes sink into the head and press on the food from above.
Wenn ein Frosch eine Grille schluckt, schiebt er nach, und zwar mit ___.|den Augen|auge|den Ellbogen;einem Schluck Luft;einem kleinen Hüpfer;dem Kinn;einem Schluck Wasser|Die Augen sinken in den Kopf und drücken von oben auf das Essen.
Cuando una rana se traga un grillo, lo empuja hacia abajo con ___.|los ojos|ojo|los codos;un trago de aire;un saltito;la barbilla;un sorbo de agua|Los ojos se hunden en la cabeza y aprietan la comida desde arriba.
青蛙吞下蟋蟀时，会用___帮忙往下推。|眼睛|眼|胳膊肘;一大口空气;小小一跳;下巴;一口水|它的眼睛会陷进脑袋里，从上面把食物往下压。
لما الضفدع يبلع صرصور، بيدفشه لجوّا بـ ___.|عيونه|عين/عيون|كواعه;بلعة هوا;نطّة صغيرة;دقنه;شفّة مي|عيونه بتغرق جوّا راسه وبتكبس الأكل من فوق.
#popcorn https://today.duke.edu/2016/04/popcornscentedbinturong
The binturong, a shaggy animal from the forests of Asia, smells like ___.|popcorn|popcorn/pop corn|peanut butter;wet dog;pine soap;burnt sugar;fresh bread|Its pee contains the same stuff that makes popcorn smell so good.
Der Binturong, ein zotteliges Tier aus den Wäldern Asiens, riecht nach ___.|Popcorn|popcorn|Erdnussbutter;nassem Hund;Kiefernseife;verbranntem Zucker;frischem Brot|In seinem Pipi ist derselbe Stoff, der Popcorn so gut riechen lässt.
El binturong, un animal peludo de los bosques de Asia, huele a ___.|palomitas de maíz|palomita/popcorn/pochoclo/crispeta/maiz|mantequilla de cacahuete;perro mojado;jabón de pino;azúcar quemado;pan recién hecho|Su pipí tiene la misma sustancia que hace que las palomitas huelan tan bien.
熊狸是一种生活在亚洲森林里的毛茸茸的动物，它闻起来像___。|爆米花|爆米花|花生酱;湿漉漉的狗;松木肥皂;烧焦的糖;新鲜面包|它的尿里有一种物质，正是爆米花香味的来源。
البنتورونغ، حيوان وبره طويل من غابات آسيا، ريحته متل ___.|البوشار|بوشار/فوشار/بوبكورن|زبدة الفستق;كلب مبلول;صابون صنوبر;سكّر محروق;خبز طازة|ببوله في نفس المادة اللي بتخلّي ريحة البوشار طيبة.
#octopunch https://www.smithsonianmag.com/smart-news/video-octopuses-sucker-punching-fish-180976629/
Octopuses sometimes hunt together with fish. Now and then, for no clear reason, an octopus will ___ one of them.|punch|punch/hit/slap/smack/box/whack|bite;hug;ride on;tickle;pinch|Scientists filmed it eight times in the Red Sea. Some of it looks like pure spite.
Kraken jagen manchmal zusammen mit Fischen. Ab und zu wird dabei ein Fisch ohne klaren Grund ___.|geboxt|boxt/geboxt/schlag/hau/geschlagen/gehauen|gebissen;umarmt;gekitzelt;gekniffen;festgehalten|Forscher filmten es achtmal im Roten Meer. Manchmal sah es nach purer Bosheit aus.
Los pulpos a veces cazan junto con los peces. De vez en cuando, sin razón clara, a un pez ___.|le dan un puñetazo|puñetazo/golpe/pega/puñet|lo muerden;lo abrazan;le hacen cosquillas;lo pellizcan;le escupen agua|Unos científicos lo filmaron ocho veces en el mar Rojo. A veces parecía pura maldad.
章鱼有时会和鱼一起捕猎。偶尔，它会毫无理由地___其中一条鱼。|揍|揍/打/拳|咬;拥抱;骑上;挠;掐|科学家在红海拍到了八次，有时看起来纯粹是故意使坏。
الأخطبوط أوقات بيصطاد سوا مع السمك. وكل فترة، بلا سبب واضح، ___ شي سمكة.|بيضرب بوكس|بوكس/بيضرب/ضرب/بيلكم/كف|بيعضّ;بيعبط;بيركب على;بيدغدغ;بيقرص|علماء صوّروها 8 مرات بالبحر الأحمر. أوقات بتبيّن نكاية وبس.
#cockatoo https://australian.museum/about/organisation/media-centre/cockatoos-learn-through-social-interaction/
Wild cockatoos in Sydney have learned something from each other: how to ___.|open garbage bins|bin/garbage/trash/rubbish/dumpster|untie shoelaces;ring doorbells;steal sunglasses;open mailboxes;unzip backpacks|By the end of 2019, it had spread to 44 suburbs.
Wilde Kakadus in Sydney haben sich etwas voneinander abgeschaut: ___.|Mülltonnen öffnen|müll/tonne|Schnürsenkel aufziehen;an Türen klingeln;Sonnenbrillen klauen;Briefkästen öffnen;Rucksäcke aufmachen|Ende 2019 konnten es die Vögel schon in 44 Stadtteilen.
Las cacatúas salvajes de Sídney han aprendido unas de otras a ___.|abrir los cubos de basura|basura/cubo/tacho/contenedor|desatar cordones;tocar el timbre;robar gafas de sol;abrir buzones;abrir mochilas|A finales de 2019 ya lo hacían en 44 barrios.
悉尼的野生凤头鹦鹉互相学会了___。|打开垃圾桶|垃圾|解鞋带;按门铃;偷墨镜;打开信箱;拉开背包拉链|到2019年底，这一招已经传到了44个城区。
طيور الكوكاتو البرّية بسيدني تعلّمت من بعضها كيف ___.|تفتح حاويات الزبالة|زبالة/حاوية/حاويات/قمامة|تفكّ شريط الحذا;تدقّ الجرس;تسرق نضّارات شمس;تفتح صناديق البريد;تفتح شناتي الضهر|آخر سنة 2019 كانت الحيلة وصلت على 44 حي.
#otters https://oceantoday.noaa.gov/seaotteranatomy
Sea otters have a pocket of loose skin under each arm. That's where they keep ___.|their favorite rocks|rock/stone/pebble|a spare fish head;their baby teeth;secrets;their car keys;a small towel|They use them to crack open shellfish.
Seeotter haben unter jedem Arm eine Tasche aus lockerer Haut. Darin bewahren sie ___ auf.|ihre Lieblingssteine|stein|einen Ersatzfischkopf;ihre Milchzähne;Geheimnisse;ihre Autoschlüssel;ein kleines Handtuch|Damit knacken sie Muscheln.
Las nutrias marinas tienen un bolsillo de piel debajo de cada brazo. Ahí guardan ___.|sus piedras favoritas|piedra/roca|una cabeza de pescado de repuesto;sus dientes de leche;secretos;las llaves del coche;una toallita|Las usan para abrir mariscos.
海獭的每条胳膊下面都有一个皮口袋，里面放着___。|最心爱的石头|石头/石|备用鱼头;自己的乳牙;小秘密;车钥匙;小毛巾|它们用石头敲开贝壳。
ثعالب البحر عندها جيبة من الجلد تحت كل إيد. فيها بتخبّي ___.|أحجارها المفضّلة|حجر/أحجار/احجار/صخر|راس سمكة احتياط;سنانها الحليب;أسرار;مفاتيح السيارة;منشفة صغيرة|بتستعملها لتكسر الصدف.
#herring https://www.practicalfishkeeping.co.uk/fishkeeping-news/farting-fish-research-wins-ig-nobel/
Researchers think that herring may talk to each other in the dark by ___.|farting|fart/toot/wind/gas/bubble|burping;grinding their teeth;humming;snoring;clicking their jaws|Tiny bubbles come out the back, with a high ticking sound.
Forscher glauben, dass Heringe sich im Dunkeln verständigen, und zwar durch ___.|Pupsen|pups/furz/blähung/blase|Rülpsen;Zähneknirschen;Summen;Schnarchen;Kieferklacken|Hinten kommen kleine Blasen heraus, und es tickt ganz hoch.
Unos investigadores creen que los arenques se comunican en la oscuridad ___.|tirándose pedos|pedo/gas/burbuja/flatul|eructando;rechinando los dientes;zumbando;roncando;chasqueando la mandíbula|Salen burbujitas por detrás, con un tictac muy agudo.
研究人员认为，鲱鱼在黑暗中可能靠___来交流。|放屁|屁/气泡|打嗝;磨牙;哼歌;打呼噜;敲下巴|小气泡从后面冒出来，还发出高高的滴答声。
باحثين بيعتقدوا إنه سمك الرنكة بيحكي مع بعضه بالعتمة عن طريق ___.|الضراط|ضراط/تضريط/غازات/فقاعات/ريح|التجشّؤ;صرير السنان;الهمهمة;الشخير;طقّ الفكّ|بتطلع فقاعات صغيرة من ورا مع صوت تكتكة عالي.
#cownames https://www.ncl.ac.uk/press/articles/archive/2012/01/names-give-cows-a-lotta-bottle.html
According to a British study, cows give more milk if they ___.|have a name|name/named|face north;can see a horse;sleep on their left side;wear a bell;live near water|258 liters more a year, to be exact.
Laut einer britischen Studie geben Kühe mehr Milch, wenn sie ___.|einen Namen haben|name|nach Norden schauen;ein Pferd sehen können;auf der linken Seite schlafen;eine Glocke tragen;nah am Wasser leben|Genau gesagt 258 Liter mehr im Jahr.
Según un estudio británico, las vacas dan más leche si ___.|tienen nombre|nombre|miran al norte;pueden ver un caballo;duermen sobre el lado izquierdo;llevan campana;viven cerca del agua|258 litros más al año, para ser exactos.
根据英国的一项研究，奶牛如果___，产奶会更多。|有自己的名字|名字/取名/起名|面朝北方;看得见马;向左侧睡;戴着铃铛;住在水边|准确地说，每年多258升。
حسب دراسة بريطانية، البقر بيعطي حليب أكتر إذا ___.|كان إله اسم|اسم/أسامي/اسماء|طلّع عالشمال;شاف حصان;نام على جنبه الشمال;لبس جرس;عاش حدّ المي|بالزبط 258 ليتر زيادة بالسنة.
#rhino https://alumni.cornell.edu/cornellians/rhinos-ig-nobel-prize
Vets who fly rhinos to safety by helicopter have found a good way to do it: they ___.|hang them upside down by the feet|upside/feet/foot/legs/hang|carry them in a giant net;play them rain sounds;cover them with wet towels;fly only at night;let them ride with a friend|It looks odd, but it's good for the rhinos' breathing.
Tierärzte, die Nashörner mit dem Hubschrauber in Sicherheit bringen, wissen, wie es gut geht: Sie ___.|hängen sie kopfüber an den Füßen auf|kopfüber/kopf nach unten/füße/füßen/beine/hängen|tragen sie in einem Riesennetz;spielen ihnen Regengeräusche vor;decken sie mit nassen Tüchern zu;fliegen nur bei Nacht;nehmen immer zwei zugleich mit|Es sieht komisch aus, aber so können Nashörner gut atmen.
Los veterinarios que salvan rinocerontes en helicóptero han encontrado una buena manera: ___.|los cuelgan de las patas, boca abajo|boca abajo/patas/cuelg/colg|los llevan en una red gigante;les ponen sonidos de lluvia;los cubren con toallas mojadas;vuelan solo de noche;los llevan de dos en dos|Se ve raro, pero así los rinocerontes respiran bien.
兽医用直升机把犀牛运到安全的地方时，发现一个好办法：___。|把犀牛倒吊起来|倒吊/倒挂/倒着/吊|用一张巨网兜着犀牛;给犀牛放下雨的声音;给犀牛盖湿毛巾;只在夜里飞;每次运两头作伴|看起来很怪，但这样犀牛呼吸更顺畅。
البياطرة اللي بينقلوا وحيد القرن بالهليكوبتر لاقوا طريقة منيحة: ___.|بيعلّقوه من إجريه بالمقلوب|بالمقلوب/إجريه/اجريه/رجلين/بيعلق|بيحملوه بشبكة كبيرة;بيسمّعوه صوت مطر;بيغطّوه بمناشف مبلولة;بيطيروا بس بالليل;بياخدوا تنين سوا|شكلها غريب، بس هيك بيتنفّس منيح.
#icesocks https://www.rnz.co.nz/news/national/14363/socks-over-shoes-keep-people-upright-on-ice
A study in New Zealand found that icy sidewalks feel less slippery if you wear ___.|socks over your shoes|sock|your shoes on the wrong feet;a heavy backpack;shoes without laces;slippers;shoes that are too small|The testers walked with more confidence, too.
Laut einer Studie aus Neuseeland rutscht man auf Glatteis weniger, wenn man ___ trägt.|Socken über den Schuhen|socke/strumpf/strümpfe|die Schuhe links und rechts vertauscht;einen schweren Rucksack;Schuhe ohne Schnürsenkel;Hausschuhe;zu kleine Schuhe|Die Testpersonen gingen auch viel mutiger.
Un estudio de Nueva Zelanda descubrió que uno resbala menos en el hielo si lleva ___.|calcetines por encima de los zapatos|calcetin/calcetines/media/medias|los zapatos en el pie contrario;una mochila pesada;zapatos sin cordones;zapatillas de casa;zapatos demasiado pequeños|Los que lo probaron también caminaban con más confianza.
新西兰的一项研究发现，在结冰的路上，如果___，就没那么滑了。|把袜子套在鞋外面|袜|把鞋子左右穿反;背一个很重的背包;穿没有鞋带的鞋;穿拖鞋;穿小一号的鞋|参加测试的人走起路来也更有信心。
دراسة بنيوزيلندا لاقت إنه الواحد بيزحط أقل عالجليد إذا لبس ___.|جرابات فوق الحذا|جراب/جرابات/كلسات|الحذا بالمقلوب;شنطة ضهر تقيلة;حذا بلا شريط;شحّاطة;حذا زغير عليه|اللي جرّبوها كمان مشيوا بثقة أكتر.
#zebracow https://www.the-scientist.com/zebra-cows-repel-flies-and-win-ig-nobel-prize-73483
Researchers in Japan found a trick to keep flies off cows: ___.|painting zebra stripes on them|zebra/stripe|playing bat sounds;painting big eyes on them;tying ribbons to their tails;spraying them with cold tea;covering them in mud|Flies seem to have trouble landing on stripes.
Forscher in Japan fanden einen Trick, um Fliegen von Kühen fernzuhalten: ___.|Zebrastreifen aufmalen|zebra/streifen|Fledermaustöne abspielen;große Augen aufmalen;Bänder an den Schwanz binden;kalten Tee aufsprühen;sie mit Schlamm einreiben|Fliegen haben es bei Streifen wohl schwer mit dem Landen.
Unos investigadores japoneses encontraron un truco para alejar las moscas de las vacas: ___.|pintarles rayas de cebra|cebra/raya|ponerles sonidos de murciélago;pintarles ojos grandes;atarles cintas en la cola;rociarlas con té frío;cubrirlas de barro|A las moscas parece costarles aterrizar sobre rayas.
日本研究人员发现了一个让苍蝇远离牛的妙招：___。|给牛画上斑马条纹|斑马/条纹|播放蝙蝠的声音;给牛画上大眼睛;在牛尾巴上系彩带;给牛喷冷茶;给牛涂满泥巴|苍蝇好像很难在条纹上降落。
باحثين باليابان لاقوا حيلة لتبعيد الدبّان عن البقر: ___.|يرسموا عليه خطوط متل الحمار الوحشي|خطوط/حمار وحشي/زيبرا/مخطط|يسمّعوه صوت وطاويط;يرسموا عليه عيون كبيرة;يربطوا شرايط بدنبه;يرشّوا عليه شاي بارد;يغطّوه بالطين|الدبّان ما بيعرف منيح يحطّ على الخطوط.
#skates https://americamagazine.org/faith/2021/11/18/catholic-christmas-venezuela-roller-skating-241863
In Caracas, Venezuela, there's a tradition of going to early Christmas mass ___.|on roller skates|skate/skating|in pajamas;barefoot;on donkeys;by bicycle;walking backwards|Streets were closed to cars so that everyone could get there safely.
In Caracas in Venezuela ist es Tradition, zur frühen Weihnachtsmesse ___ zu kommen.|auf Rollschuhen|rollschuh/inline/skate|im Schlafanzug;barfuß;auf Eseln;mit dem Fahrrad;rückwärts gehend|Dafür wurden sogar Straßen für Autos gesperrt.
En Caracas, Venezuela, es tradición ir a la misa temprana de Navidad ___.|en patines|patin/patines/patinando|en pijama;descalzos;en burro;en bicicleta;caminando hacia atrás|Hasta cerraban calles para que todos llegaran bien.
在委内瑞拉的加拉加斯，有个传统是___去参加圣诞早弥撒。|穿着轮滑鞋|轮滑/溜冰/旱冰/滑冰|穿着睡衣;光着脚;骑着驴;骑自行车;倒着走|为了让大家安全到达，有些街道还会禁止汽车通行。
بكاراكاس بفنزويلا، في تقليد إنهم يروحوا على قدّاس الميلاد بكّير ___.|عالسكيت|سكيت/زلاجات/باتيناج|بالبيجاما;حفيانين;عالحمير;عالبسكليت;ماشيين لورا|كانوا يسكّروا شوارع للسيارات لحتى الكل يوصل بالسلامة.
#plates https://www.sbs.com.au/news/article/from-eating-grapes-to-breaking-dishes-how-cultures-around-the-world-celebrate-the-new-year/jaox3ybk7
On New Year's Eve in Denmark, it means good luck if your friends come to your door and ___.|smash plates|plate/dish/crockery/china|ring cowbells;throw rice;pour water on the doorstep;sing out of tune;leave you a broom|The bigger the pile of broken dishes, the more luck you'll have.
Silvester in Dänemark: Es bringt Glück, wenn deine Freunde zu deiner Tür kommen und ___.|Teller zerschlagen|teller/geschirr|Kuhglocken läuten;Reis werfen;Wasser vor die Tür gießen;falsch singen;einen Besen dalassen|Je größer der Scherbenhaufen, desto mehr Glück.
En Nochevieja, en Dinamarca, trae suerte que tus amigos vengan a tu puerta y ___.|rompan platos|plato/vajilla|toquen cencerros;tiren arroz;echen agua en la entrada;canten desafinando;dejen una escoba|Cuanto más grande el montón de platos rotos, más suerte.
在丹麦的除夕夜，朋友来到你家门口___，代表好运。|摔盘子|盘子/碗/碟/餐具|摇牛铃;撒大米;往台阶上泼水;故意唱跑调;留下一把扫帚|碎盘子堆得越高，运气就越好。
ليلة راس السنة بالدنمارك، بيجيب الحظ إذا رفقاتك إجوا عبابك و___.|كسّروا صحون|صحن/صحون|دقّوا جراس بقر;كبّوا رز;كبّوا مي عالعتبة;غنّوا نشاز;تركوا مكنسة|كل ما كبرت كومة الصحون المكسّرة، كبر الحظ.
#suitcase https://www.euronews.com/2020/12/31/here-s-how-colombians-celebrate-new-year-s-eve
In Colombia, people who hope to travel a lot in the new year spend New Year's Eve ___.|walking around with a suitcase|suitcase/luggage/bag|wearing their shoes in bed;sleeping with a map under the pillow;writing postcards to themselves;burying a coin in the garden;standing on one leg|Some run once around the block with it.
Wer in Kolumbien im neuen Jahr viel reisen will, muss an Silvester ___.|mit einem Koffer herumlaufen|koffer/gepäck|die Schuhe im Bett anbehalten;mit einer Landkarte unterm Kissen schlafen;sich selbst Postkarten schreiben;eine Münze im Garten vergraben;auf einem Bein stehen|Manche rennen damit einmal um den Block.
En Colombia, quien quiere viajar mucho en el año nuevo, en Nochevieja tiene que ___.|pasear con una maleta|maleta/equipaje/valija|llevar los zapatos en la cama;dormir con un mapa bajo la almohada;escribirse postales;enterrar una moneda en el jardín;estar a la pata coja|Algunos dan una vuelta corriendo a la manzana con ella.
在哥伦比亚，希望新年里多旅行的人，会在除夕夜___。|拎着行李箱到处走|行李/箱子/旅行箱|穿着鞋睡觉;把地图放在枕头下睡觉;给自己写明信片;在院子里埋一枚硬币;单脚站着|有些人还会拎着箱子绕街区跑一圈。
بكولومبيا، اللي بدّه يسافر كتير بالسنة الجديدة، ليلة راس السنة لازم ___.|يمشي ومعه شنطة سفر|شنطة/شنتة/حقيبة|ينام بحذاه;ينام وتحت مخدّته خريطة;يكتب لحاله كروت بريدية;يدفن ليرة بالجنينة;يوقف على إجر وحدة|في ناس بيركضوا فيها دورة حول البناية.
#yulecat https://www.smithsonianmag.com/smart-news/each-christmas-icelands-yule-cat-takes-fashion-policing-extreme-180961420/
In an Icelandic legend, a giant cat comes at Christmas and eats every child who ___.|didn't get any new clothes|cloth/sock/sweater/dress|doesn't like fish;sings off key;peeks at the presents;is allergic to cats;goes to bed early|Children who had done their chores got new clothes and were safe.
In einer isländischen Sage kommt zu Weihnachten eine Riesenkatze und frisst jedes Kind, das ___.|nichts Neues zum Anziehen bekommen hat|anziehen/kleid/klamotte/pullover/socke|keinen Fisch mag;falsch singt;heimlich Geschenke anschaut;eine Katzenallergie hat;früh ins Bett geht|Wer bei der Arbeit geholfen hatte, bekam neue Kleider und war sicher.
En una leyenda islandesa, un gato gigante llega en Navidad y se come a los niños que ___.|no recibieron ropa nueva|ropa/calcetin/sueter/vestido|no quieren pescado;cantan mal;espían los regalos;tienen alergia a los gatos;se acuestan temprano|Los que habían ayudado en casa recibían ropa nueva y estaban a salvo.
在冰岛传说中，圣诞节会来一只巨猫，吃掉___的孩子。|没有收到新衣服|衣服/新衣/衣|不爱吃鱼;唱歌跑调;偷看礼物;对猫过敏;早早上床|做完家务的孩子会得到新衣服，就安全了。
بأسطورة من آيسلندا، بتيجي بسّة عملاقة عالميلاد وبتاكل كل ولد ___.|ما إجاه تياب جديدة|تياب/أواعي/ملابس/كنزة|ما بيحب السمك;بيغنّي نشاز;بيتلصّص عالهدايا;عنده حساسية من البسينات;بينام بكّير|الولاد اللي ساعدوا بالبيت كان ييجيهم تياب جديدة وكانوا بأمان.
#logpoop https://www.smithsonianmag.com/smart-news/catalonia-christmas-log-delivers-presents-unusual-way-180953736/
At Christmas in Catalonia, children sing and hit ___ with sticks until it "poops" presents.|a wooden log|log/wood/trunk/tree|a stuffed donkey;the tax collector;a giant potato;grandpa's armchair;a snow goose|The log wears a little hat and is kept warm under a blanket.
Zu Weihnachten singen Kinder in Katalonien und klopfen mit Stöcken auf ___, bis Geschenke herausgepupst kommen.|einen Holzklotz|holz/baum/klotz/stamm/scheit|einen Stoffesel;den Steuereintreiber;eine Riesenkartoffel;Opas Sessel;eine Schneegans|Der Klotz trägt eine Mütze und liegt warm unter einer Decke.
En Navidad, los niños de Cataluña cantan y golpean con palos ___ hasta que "caga" regalos.|un tronco de madera|tronco/madera/leño/arbol/tio|un burro de peluche;al recaudador de impuestos;una papa gigante;el sillón del abuelo;un ganso de nieve|El tronco lleva un gorro y una manta para no pasar frío.
圣诞节时，加泰罗尼亚的孩子们会一边唱歌一边用棍子敲打___，直到它“拉”出礼物。|一根木头|木头/木/树|毛绒驴;收税员;巨型土豆;爷爷的扶手椅;雪雁|木头还戴着小帽子，盖着毯子保暖。
بعيد الميلاد بكاتالونيا، الولاد بيغنّوا وبيضربوا ___ بالعصي لحتى "تعملها" هدايا.|خشبة|خشب/حطب/جذع/شجر|حمار محشي;جابي الضرايب;بطاطا عملاقة;كنباية جدّو;وزّة التلج|بيلبّسوها طاقية وبيغطّوها بحرام لتدفى.
#devil https://www.nationalgeographic.com/travel/article/el-colacho-baby-jumping-festival-murcia-spain
Since the 1620s, men dressed as the devil have jumped over ___ once a year in a Spanish village.|babies|baby/babies/infant/newborn/child|sleeping bulls;the mayor;a giant paella;piles of homework;their mothers-in-law|The babies lie on soft mattresses. It's meant to protect them.
In einem spanischen Dorf springen seit den 1620ern einmal im Jahr Männer im Teufelskostüm über ___.|Babys|baby/babys/säugling/kind|schlafende Stiere;den Bürgermeister;eine Riesenpaella;Berge von Hausaufgaben;ihre Schwiegermütter|Die Babys liegen weich auf Matratzen. Es soll sie beschützen.
Desde la década de 1620, en un pueblo español, hombres vestidos de diablo saltan una vez al año por encima de ___.|bebés|bebe/bebes/recien nacido/niño|toros dormidos;su alcalde;una paella gigante;montañas de deberes;sus suegras|Los bebés están tumbados en colchones blandos. Dicen que los protege.
从17世纪20年代起，西班牙一个村子里每年都有人扮成魔鬼，从___身上跳过去。|婴儿|婴儿/宝宝/小孩/孩子|睡着的公牛;村长;巨型海鲜饭;作业堆;丈母娘|婴儿躺在软软的垫子上，据说这样能保护他们。
من حوالي 400 سنة، بضيعة إسبانية، زلم لابسين متل الشيطان بينطّوا مرة بالسنة فوق ___.|بيبيات|بيبي/بيبيات/رضيع/رضّع/طفل/أطفال/ولاد|تيران نايمة;رئيس البلدية;باييلا عملاقة;كومة وظايف مدرسة;حمواتهم|البيبيات بيكونوا نايمين على فرشات طرية. بيقولوا إنه بيحميهم.
#strawgoat https://www.smithsonianmag.com/smart-news/50-years-swedish-city-has-celebrated-christmas-season-giant-straw-goat-180961259/
Every Christmas since 1966, the Swedish town of Gävle has put up a giant straw goat. In most years, somebody ___.|sets it on fire|fire/burn|milks it;steals its left horn;moves in;feeds it to a real goat;marries it|In its first 50 years, it burned down 35 times.
Seit 1966 stellt die schwedische Stadt Gävle zu Weihnachten eine riesige Ziege aus Stroh auf. In den meisten Jahren wird sie ___.|angezündet|zünd/brenn/brand/feuer/brannt|gemolken;um ein Horn erleichtert;heimlich bewohnt;an echte Ziegen verfüttert;geheiratet|In den ersten 50 Jahren brannte sie 35-mal ab.
Desde 1966, la ciudad sueca de Gävle pone cada Navidad una cabra gigante de paja. Casi todos los años, alguien ___.|le prende fuego|fuego/quem/incend/prend|la ordeña;le roba un cuerno;se muda dentro;se la da de comer a otra cabra;se casa con ella|En sus primeros 50 años ardió 35 veces.
1966年起，瑞典耶夫勒市每年圣诞节都会立起一只巨大的稻草山羊。大多数年份，都会有人___。|放火烧掉它|火/烧|给它挤奶;偷走它的左角;搬进去住;拿它喂真山羊;和它结婚|头50年里，它被烧了35次。
من سنة 1966، مدينة يافله بالسويد بتحطّ كل ميلاد عنزة عملاقة من القش. بأغلب السنين، في حدا ___.|بيحرقها|حرق/بيحرق/نار/بيولع|بيحلبها;بيسرق قرنها;بيسكن فيها;بيطعميها لعنزة حقيقية;بيتجوّزها|بأول 50 سنة انحرقت 35 مرة.
#spiderweb https://www.mentalfloss.com/holidays/christmas/why-eastern-europeans-hang-spider-webs-from-christmas-trees
In Ukraine, many people hang ___ on their Christmas tree for good luck.|spider webs|spider/web/cobweb|garlic;feathers;old keys;horseshoes;dried fish|In the story, spiders decorated a poor family's tree with silver and gold.
In der Ukraine hängen viele Leute ___ an den Weihnachtsbaum, weil das Glück bringt.|Spinnennetze|spinne/netz|Knoblauch;Federn;alte Schlüssel;Hufeisen;getrockneten Fisch|In der Sage schmücken Spinnen den Baum einer armen Familie mit Silber und Gold.
En Ucrania, mucha gente cuelga en su árbol de Navidad ___ para tener suerte.|telarañas|telaraña/araña|ajos;plumas;llaves viejas;herraduras;pescado seco|En la leyenda, unas arañas adornan el árbol de una familia pobre con plata y oro.
在乌克兰，很多人会在圣诞树上挂___，祈求好运。|蜘蛛网|蜘蛛|大蒜;羽毛;旧钥匙;马蹄铁;鱼干|传说中，蜘蛛用金丝银丝装点了穷人家的圣诞树。
بأوكرانيا، كتير ناس بيعلّقوا على شجرة الميلاد ___ كرمال الحظ.|شبك عنكبوت|عنكبوت/شبك|توم;ريش;مفاتيح قديمة;حدوات حصان;سمك مجفّف|بالقصة، العناكب زيّنت شجرة عيلة فقيرة بالفضة والدهب.
#sweep https://www.bremen.eu/legends-and-monuments
In Bremen, Germany, friends make you do something if you turn 30 and aren't married: ___.|sweep the cathedral steps|sweep/clean/steps/stairs/broom|polish the mayor's shoes;ring the church bells;roll a barrel through town;row across the river;sing on the market square|In front of everybody, of course.
Wer in Bremen 30 wird und nicht verheiratet ist, muss etwas tun: ___.|die Domtreppe fegen|feg/treppe/kehr/putz|dem Bürgermeister die Schuhe wienern;die Kirchenglocken läuten;ein Fass durch die Stadt rollen;über den Fluss rudern;auf dem Marktplatz singen|Natürlich vor allen Leuten.
En Bremen, Alemania, si cumples 30 y no te has casado, tus amigos te obligan a ___.|barrer las escaleras de la catedral|barr/escalera/limpi/escoba|lustrar los zapatos del alcalde;tocar las campanas de la iglesia;rodar un tonel por la ciudad;cruzar el río a remo;cantar en la plaza del mercado|Delante de todo el mundo, claro.
在德国不来梅，如果你满30岁还没结婚，朋友们就会让你___。|扫大教堂的台阶|扫/台阶/楼梯|给市长擦皮鞋;敲教堂的钟;推着木桶穿过全城;划船过河;在集市广场唱歌|当然是当着所有人的面。
ببريمن بألمانيا، إذا صار عمرك 30 وما تجوّزت، رفقاتك بيخلّوك ___.|تكنّس درج الكاتدرائية|تكنس/كنس/درج/تنضف/مكنسة|تلمّع حذا رئيس البلدية;تدقّ جراس الكنيسة;تدحرج برميل بالمدينة;تجدّف لآخر النهر;تغنّي بساحة السوق|أكيد قدّام كل الناس.
#worms https://www.guinnessworldrecords.com/world-records/most-worms-charmed
At a yearly world championship in an English village, each team has 30 minutes to ___.|get worms out of the ground|worm|build a scarecrow;stack hay bales;catch frogs;peel potatoes;find a hidden egg|The record is 567, held by a ten-year-old girl.
Bei einer Weltmeisterschaft in einem englischen Dorf haben alle 30 Minuten Zeit, um ___.|Würmer aus dem Boden zu locken|wurm/würmer|eine Vogelscheuche zu bauen;Heuballen zu stapeln;Frösche zu fangen;Kartoffeln zu schälen;ein verstecktes Ei zu finden|Den Rekord hält eine Zehnjährige: 567 Stück.
En un campeonato mundial en un pueblo inglés, cada equipo tiene 30 minutos para ___.|sacar lombrices de la tierra|lombri/gusano|construir un espantapájaros;apilar pacas de heno;atrapar ranas;pelar patatas;encontrar un huevo escondido|El récord es de una niña de diez años: 567.
英国一个村子每年都办世界锦标赛，每队有30分钟时间来___。|把蚯蚓引出地面|蚯蚓/虫|扎一个稻草人;堆干草垛;抓青蛙;削土豆皮;找一个藏起来的鸡蛋|纪录是567条，由一位十岁女孩保持。
ببطولة عالم كل سنة بضيعة إنكليزية، كل فريق معه 30 دقيقة لـ ___.|يطالع ديدان من الأرض|دود/ديدان|تعمل فزّاعة;ترصّ بالات تبن;تلقط ضفادع;تقشّر بطاطا;تلاقي بيضة مخبّاية|الرقم القياسي 567، مع بنت عمرها 10 سنين.
#phones https://csmonitor.com/2006/0830/p03s02-nbgn.html
For years, the Finnish town of Savonlinna held a world championship in throwing ___.|cell phones|phone/cell|sauna buckets;alarm clocks;wooden spoons;old radios;frozen fish|One winner's phone flew 292 feet.
Jahrelang gab es im finnischen Savonlinna eine Weltmeisterschaft im Weitwurf mit ___.|Handys|handy/telefon|Saunaeimer;Wecker;Holzlöffel;alte Radios;gefrorene Fische|Das Handy eines Siegers flog 89 Meter weit.
Durante años, la ciudad finlandesa de Savonlinna organizó un campeonato mundial de lanzamiento de ___.|teléfonos móviles|movil/telefono/celular|cubos de sauna;despertadores;cucharas de madera;radios viejas;pescados congelados|El teléfono de un ganador voló 89 metros.
芬兰的萨翁林纳市多年来都举办世界锦标赛，比谁___扔得远。|手机|手机/电话|桑拿木桶;闹钟;木勺;旧收音机;冻鱼|有位冠军的手机飞了89米。
لسنين، مدينة سافونلينا بفنلندا كانت تعمل بطولة عالم برمي ___.|الموبايلات|موبايل/تلفون/خليوي|سطول ساونا;منبّهات;ملاعق خشب;راديوهات قديمة;سمك مجلّد|موبايل واحد من الرابحين طار 89 متر.
#spacesmell https://www.space.com/16688-what-does-space-smell-like.html
Astronauts say that after a spacewalk, their suits smell like ___.|seared steak and hot metal|steak/meat/metal/beef/weld/burn|rotten eggs and salt;caramel and rain;wet dog and rust;chalk and vinegar;pine trees and smoke|One of them said it was a smell he'd never forget.
Astronauten erzählen, dass ihre Anzüge nach einem Ausflug ins All so riechen: nach ___.|gebratenem Steak und heißem Metall|steak/fleisch/metall/schweiß/verbrannt|faulen Eiern und Salz;Karamell und Regen;nassem Hund und Rost;Kreide und Essig;Kiefern und Rauch|Einer sagte, den Geruch vergisst er nie.
Los astronautas cuentan que, después de una caminata espacial, sus trajes huelen a ___.|filete asado y metal caliente|filete/carne/metal/bistec/quemado/soldad|huevos podridos y sal;caramelo y lluvia;perro mojado y óxido;tiza y vinagre;pinos y humo|Uno dijo que nunca olvidaría ese olor.
宇航员说，太空行走之后，宇航服闻起来像___。|煎牛排和热金属|牛排/肉/金属/焊/烧焦|臭鸡蛋和盐;焦糖和雨水;湿狗和铁锈;粉笔和醋;松树和烟|有位宇航员说，那味道他永远忘不了。
رواد الفضا بيقولوا إنه بعد المشي بالفضا، ريحة بدلاتهم بتصير متل ___.|ستيك مشوي ومعدن سخن|ستيك/لحم/لحمة/معدن/حديد/محروق|بيض فاسد وملح;كراميل ومطر;كلب مبلول وصدا;طبشور وخلّ;صنوبر ودخان|واحد منهم قال إنه ما بينسى هالريحة أبدا.
#peetax https://imperiumromanum.pl/en/curiosities/emperor-vespasians-urinary-tax
The Roman emperor Vespasian needed money, so he put a tax on ___.|pee|pee/urin/wee/toilet|yawning;sandals;long names;shade;bad poems|Pee from public toilets was used for washing clothes. "Money doesn't smell," he is supposed to have said.
Der römische Kaiser Vespasian brauchte Geld. Also erhob er eine Steuer auf ___.|Pipi|pipi/urin/pinkel/klo/toilette|Gähnen;Sandalen;lange Namen;Schatten;schlechte Gedichte|Mit Pipi aus den Toiletten wurde Wäsche gewaschen. "Geld stinkt nicht", soll er gesagt haben.
El emperador romano Vespasiano necesitaba dinero, así que puso un impuesto a ___.|la orina|orina/pipi/baño/pis|los bostezos;las sandalias;los nombres largos;la sombra;los malos poemas|La orina de los baños públicos se usaba para lavar ropa. "El dinero no huele", dicen que dijo.
罗马皇帝韦帕芗缺钱，于是开始对___收税。|尿|尿/厕所|打哈欠;凉鞋;长名字;树荫;烂诗|公共厕所的尿被用来洗衣服。据说他说过：“钱是不臭的。”
الإمبراطور الروماني فيسباسيان كان بدّه مصاري، فحطّ ضريبة على ___.|البول|بول/حمام/حمّام/تواليت|التتاوب;الصنادل;الأسامي الطويلة;الفيّ;الشعر البايخ|كانوا يستعملوا البول من الحمّامات العامة ليغسلوا التياب. بيقولوا إنه قال: "المصاري ما إلها ريحة".
#pennies https://webtest.parliament.uk/about/living-heritage/building/palace/big-ben/facts-figures
To make Big Ben's clock run a little faster, the clockmakers put ___ on the pendulum.|old pennies|penny/pennies/coin/coins/cent/money|a wedding ring;a drop of honey;candle wax;a silver spoon;chewing gum|One extra penny speeds it up by two fifths of a second a day.
Damit die Uhr von Big Ben etwas schneller geht, legen die Uhrmacher ___ auf das Pendel.|alte Pennys|penny/pennys/münze/münzen/geld/cent|einen Ehering;einen Tropfen Honig;Kerzenwachs;einen Silberlöffel;Kaugummi|Ein Penny mehr macht sie am Tag zwei Fünftelsekunden schneller.
Para que el reloj del Big Ben vaya un poco más rápido, los relojeros ponen ___ sobre el péndulo.|peniques viejos|penique/moneda/monedas/dinero|un anillo de boda;una gota de miel;cera de vela;una cuchara de plata;chicle|Un penique más lo adelanta dos quintos de segundo al día.
为了让大本钟走得快一点点，钟表师会在钟摆上放___。|旧便士硬币|便士/硬币/钱|一枚婚戒;一滴蜂蜜;蜡烛油;一把银勺;口香糖|多放一枚便士，一天就会快五分之二秒。
لحتى تمشي ساعة بيغ بن أسرع شوي، بيحطّوا عالرقّاص ___.|بنسات قديمة|بنس/بنسات/قرش/قروش/عملة/مصاري|محبس عرس;نقطة عسل;شمع;ملعقة فضة;علكة|كل بنس زيادة بيسرّعها خُمسين ثانية باليوم.
#savoycat https://atlasobscura.com/places/kaspar-the-savoy-cat
When exactly 13 people dine together at the Savoy hotel in London, the 14th chair can go to ___.|a wooden cat|cat/kitten|a portrait of the Queen;a teddy bear;the hotel's piano player;a wax butler;a stuffed owl|His name is Kaspar. He gets a napkin around his neck and a saucer of milk.
Wenn im Londoner Hotel Savoy genau 13 Leute zusammen essen, kann auf dem 14. Stuhl ___ sitzen.|eine Katze aus Holz|katze/kater|ein Porträt der Königin;ein Teddybär;der Pianist des Hotels;ein Butler aus Wachs;eine ausgestopfte Eule|Der Kater heißt Kaspar, trägt eine Serviette und bekommt ein Schälchen Milch.
Si justo 13 personas cenan juntas en el hotel Savoy de Londres, la silla 14 puede ser para ___.|un gato de madera|gato/felino|un retrato de la reina;un oso de peluche;el pianista del hotel;un mayordomo de cera;un búho disecado|Se llama Kaspar, lleva servilleta al cuello y le ponen un platito de leche.
在伦敦的萨沃伊酒店，如果正好13个人一起吃饭，第14把椅子可以让给___。|一只木头猫|猫|女王的画像;一只泰迪熊;酒店的钢琴师;一个蜡像管家;一只大象标本|它叫卡斯帕，脖子上围着餐巾，还有一小碟牛奶喝。
بأوتيل سافوي بلندن، إذا تعشّوا 13 شخص سوا، الكرسي رقم 14 ممكن يقعد عليه ___.|بسين خشب|بسين/بسة/قط/قطة|صورة الملكة;دبدوب;عازف بيانو الأوتيل;خادم من شمع;بومة محنّطة|اسمه كاسبار، بيلبّسوه فوطة وبيحطّوا له صحن حليب.
#peas https://atlasobscura.com/articles/what-did-people-use-before-alarm-clocks
Before everyone had an alarm clock, Mary Smith woke workers in London by ___.|shooting peas at their windows|pea/peas/shoot/shooter|walking a rooster past their doors;pulling a string tied to their toes;ringing a cowbell;throwing snowballs;playing the trombone|People paid her for it. Her daughter took over the job, and the pea shooter.
Als noch nicht jeder einen Wecker hatte, weckte Mary Smith Londoner Arbeiter so: Sie ___.|schoss Erbsen ans Fenster|erbse/erbsen/schoss/schießen/blasrohr|lief mit einem Hahn am Haus vorbei;zog an einer Schnur an ihrem Zeh;läutete eine Kuhglocke;warf Schneebälle;spielte Posaune|Sie wurde dafür bezahlt. Ihre Tochter übernahm später den Beruf.
Cuando no todos tenían despertador, Mary Smith despertaba a los obreros de Londres ___.|disparando guisantes a sus ventanas|guisante/arveja/chicharo/dispar|paseando un gallo por la calle;tirando de un hilo atado al pie;tocando un cencerro;lanzando bolas de nieve;tocando el trombón|Le pagaban por ello. Su hija heredó el oficio.
闹钟还没普及的时候，玛丽·史密斯靠___来叫醒伦敦的工人。|往窗户上射豌豆|豌豆/豆/射|牵着公鸡从门口走过;拉绑在脚趾上的绳子;摇牛铃;扔雪球;吹长号|这是她的工作，有人付钱。后来她女儿接了班。
قبل ما يكون عند الكل منبّه، ماري سميث كانت تفيّق عمّال لندن بإنها ___.|تنفخ بازيلا على شبابيكهم|بازيلا/بازلاء/حمص/حبوب|تمشّي ديك قدّام بوابهم;تشدّ خيط مربوط بإجرهم;تدقّ جرس بقر;تكبّ طابات تلج;تعزف ترومبون|كانوا يدفعوا لها، وبنتها كمّلت بالشغلة بعدها.
#gum https://si.edu/object/supermarket-scanner:nmah_892778
The first thing ever sold with a supermarket scanner, in Ohio in 1974, was a pack of ___.|chewing gum|gum|batteries;razor blades;bacon;light bulbs;birthday candles|It was sold at 8:01 in the morning on June 26.
Das Erste, was 1974 in Ohio über einen Supermarktscanner ging, war eine Packung ___.|Kaugummi|kaugummi/kaugummis|Batterien;Rasierklingen;Speck;Glühbirnen;Geburtstagskerzen|Das war am 26. Juni in einem Laden in der Stadt Troy.
Lo primero que se vendió con el escáner de un supermercado, en Ohio en 1974, fue un paquete de ___.|chicle|chicle/chicles/goma de mascar|pilas;cuchillas de afeitar;tocino;bombillas;velas de cumpleaños|Fue el 26 de junio, en la ciudad de Troy.
1974年，美国俄亥俄州一家超市第一次用扫描器卖出的东西是一包___。|口香糖|口香糖/泡泡糖|电池;刀片;培根;灯泡;生日蜡烛|那天是6月26日，地点是特洛伊市。
أول شي انباع على سكانر سوبرماركت، بأوهايو سنة 1974، كان علبة ___.|علكة|علكة/علكات/مستكة|بطاريات;شفرات حلاقة;لحم مدخّن;لمبات;شمعات عيد ميلاد|كان هالحكي ب 26 حزيران، بمدينة تروي.
#breaderase https://snopes.com/fact-check/bread-erase-pencil-marks/
Before there were rubber erasers, people often rubbed out pencil marks with ___.|bread crumbs|bread/crumb/crumbs|sheep's wool;candle wax;a slice of potato;rabbit fur;beach sand|Artists used a kneaded piece of bread for a long time after that, too.
Bevor es Radiergummis gab, rieb man Bleistiftstriche oft weg, und zwar mit ___.|Brotkrümeln|brot/krümel/semmel|Schafwolle;Kerzenwachs;einer Kartoffelscheibe;Kaninchenfell;Sand vom Strand|Auch danach nahmen Künstler noch lange ein geknetetes Stück davon.
Antes de que hubiera gomas de borrar, la gente solía borrar el lápiz con ___.|migas de pan|miga/migas/pan|lana de oveja;cera de vela;una rodaja de patata;piel de conejo;arena de playa|Los artistas siguieron usando un trozo amasado mucho después.
在橡皮出现以前，人们常用___来擦掉铅笔字。|面包屑|面包/馒头/屑|羊毛;蜡烛油;一片土豆;兔毛;沙子|后来很长一段时间，画家还会捏一块来用。
قبل ما يصير في محّايات، الناس كانت كتير تمحي قلم الرصاص بـ ___.|فتافيت خبز|خبز/فتافيت/فتات|صوف غنم;شمع;شقفة بطاطا;فرو أرنب;رمل|والرسّامين ضلّوا يستعملوا عجينته زمن طويل بعدها.
#pineapple https://www.ianvisits.co.uk/blog/2020/05/20/when-lononders-would-rent-pineapples-instead-of-eating-them/
Around 1800, Londoners who wanted to impress their dinner guests could rent ___ for one evening.|a pineapple|pineapple/fruit|a peacock;a poet;a suit of armor;a French butler;a chandelier|It was only for looking at, and went from party to party until it rotted.
Um 1800 konnten Londoner, die ihre Gäste beeindrucken wollten, für einen Abend ___ mieten.|eine Ananas|ananas/obst/frucht|einen Pfau;einen Dichter;eine Ritterrüstung;einen französischen Butler;einen Kronleuchter|Sie war nur zum Anschauen und ging von Fest zu Fest, bis sie faulte.
Hacia 1800, los londinenses que querían impresionar a sus invitados podían alquilar por una noche ___.|una piña|piña/anana/ananas/fruta|un pavo real;un poeta;una armadura;un mayordomo francés;una lámpara de araña|Era solo para mirarla, y pasaba de fiesta en fiesta hasta pudrirse.
1800年前后，想在客人面前显摆的伦敦人，可以租___用一个晚上。|一个菠萝|菠萝/凤梨/水果|一只孔雀;一位诗人;一套盔甲;一个法国管家;一盏水晶灯|只能看不能吃，一场接一场地借，直到烂掉。
حوالي سنة 1800، أهل لندن اللي بدّهم يبهروا ضيوفهم كان فيهم يستأجروا لليلة وحدة ___.|أناناسة|أناناس/أناناسة/فواكه|طاووس;شاعر;درع فارس;خادم فرنساوي;ثريّا|كانت بس للفرجة، وتنتقل من حفلة لحفلة لحتى تعفّن.
#tomatopills https://www.popsci.com/science/ketchup-history-medicine/
In 1835, Americans could buy pills that were said to cure all kinds of ills. They were made from ___.|tomatoes|tomato/tomatoes/ketchup|horseradish;seaweed;honeybees;burnt toast;oyster shells|The slogan went: Tomato pills will cure all your ills.
1835 konnte man in den USA Pillen kaufen, die gegen alles helfen sollten. Sie waren aus ___.|Tomaten|tomate/tomaten/ketchup|Meerrettich;Seetang;Honigbienen;verbranntem Toast;Austernschalen|Es gab sie in Apotheken und in Lebensmittelläden.
En 1835, en Estados Unidos se vendían píldoras que, según decían, lo curaban todo. Estaban hechas de ___.|tomate|tomate/tomates/ketchup/jitomate|rábano picante;algas;abejas;pan quemado;conchas de ostra|Se vendían en farmacias y en tiendas de comida.
1835年，美国人能买到一种号称包治百病的药丸，是用___做的。|番茄|番茄/西红柿/番茄酱|辣根;海带;蜜蜂;烤焦的面包;牡蛎壳|药店和杂货店里都有卖。
سنة 1835، بأميركا كان في حبوب بيقولوا إنها بتشفي من كل شي. كانت معمولة من ___.|بندورة|بندورة/طماطم/كاتشب|فجل حار;أعشاب بحر;نحل;خبز محروق;صدف|كانوا يبيعوها بالصيدليات وبالدكاكين.
#pigeonart https://pmc.ncbi.nlm.nih.gov/articles/PMC1334394/
Researchers in Japan taught pigeons to tell the difference between ___.|paintings by Monet and Picasso|monet/picasso/paint/painting/paintings/artist/artists|real and fake coins;identical twins;even and odd numbers;French and English;sugar and salt|When a Monet hung upside down, they had more trouble.
Forscher in Japan brachten Tauben bei, etwas zu unterscheiden: ___.|Bilder von Monet und Picasso|monet/picasso/bilder/gemälde/maler/kunst|echte und falsche Münzen;eineiige Zwillinge;gerade und ungerade Zahlen;Französisch und Englisch;Zucker und Salz|Hing ein Monet verkehrt herum, fiel es ihnen schwerer.
Unos investigadores japoneses enseñaron a las palomas a distinguir entre ___.|cuadros de Monet y de Picasso|monet/picasso/cuadro/cuadros/pintura/pintor/arte|monedas reales y falsas;gemelos idénticos;números pares e impares;francés e inglés;azúcar y sal|Si un Monet estaba boca abajo, les costaba más.
日本研究人员教会了鸽子分辨___。|莫奈和毕加索的画|莫奈/毕加索/画|真币和假币;双胞胎;单数和双数;法语和英语;糖和盐|莫奈的画倒过来放，它们就比较难认了。
باحثين باليابان علّموا الحمام يميّز بين ___.|لوحات مونيه وبيكاسو|مونيه/بيكاسو/لوحات/لوحة/رسم/رسّام|عملة حقيقية ومزيّفة;توم متطابقين;الأرقام الفردية والزوجية;الفرنساوي والإنكليزي;السكّر والملح|إذا كانت لوحة مونيه بالمقلوب، كان أصعب عليهم.
#sponges https://www.cbc.ca/1.7587838
In Shark Bay, Australia, a few dolphins put ___ on their noses before they search the sea floor for fish.|sponges|sponge/sponges|starfish;seaweed;coconut shells;jellyfish;old gloves|It works like a glove. Only about 30 of them do it, and they learned it from their mothers.
In der Shark Bay in Australien stülpen sich einige Delfine ___ über die Nase, bevor sie am Meeresboden Fische suchen.|Schwämme|schwamm/schwämme|Seesterne;Seetang;Kokosschalen;Quallen;alte Handschuhe|Das schützt wie ein Handschuh. Nur etwa 30 von ihnen machen das.
En Shark Bay, Australia, unos pocos delfines se ponen ___ en el hocico antes de buscar peces en el fondo.|esponjas|esponja/esponjas|estrellas de mar;algas;cocos vacíos;medusas;guantes viejos|Funciona como un guante. Solo lo hacen unos 30.
在澳大利亚的鲨鱼湾，有些海豚去海底找鱼之前，会在鼻子上套___。|海绵|海绵|海星;海草;椰子壳;水母;旧手套|就像戴了手套一样。只有大约30只会这么做。
بخليج القرش بأستراليا، كم دلفين بيحطّوا على منخارهم ___ قبل ما يدوّروا على سمك بقاع البحر.|إسفنج|إسفنج/اسفنج/سفنج|نجوم بحر;أعشاب بحر;قشر جوز هند;قناديل بحر;كفوف قديمة|بيشتغل متل الكفّ. بس شي 30 منهم بيعملوها.
#holywater https://www.mentalfloss.com/history/worlds-first-vending-machine-dispensed-holy-water
The first known vending machine, almost 2,000 years ago, took a coin and gave out a little ___.|holy water|water|olive oil;incense;honey;perfume;salt|Hero of Alexandria described it. The coin fell on a pan and opened a valve.
Der erste bekannte Automat gab vor fast 2000 Jahren für eine Münze ein wenig ___ aus.|Weihwasser|wasser|Olivenöl;Weihrauch;Honig;Parfüm;Salz|Heron von Alexandria hat ihn in einem Buch beschrieben.
La primera máquina expendedora conocida, hace casi 2000 años, daba a cambio de una moneda un poco de ___.|agua bendita|agua|aceite de oliva;incienso;miel;perfume;sal|La describió en un libro Herón de Alejandría.
已知最早的自动售货机出现在将近2000年前，投一枚硬币，就会流出一点___。|圣水|水|橄榄油;葡萄酒;蜂蜜;香油;牛奶|亚历山大的希罗在书里描述过它。
أول ماكينة بيع معروفة، من حوالي 2000 سنة، كنت تحطّ فيها قطعة عملة وتعطيك شوية ___.|مي مقدّسة|مي/مية/ماء|زيت زيتون;بخور;عسل;عطر;ملح|وصفها هيرون الإسكندراني بكتاب.
#woodpecker https://www.scrippsnews.com/science-and-tech/space/birds-pose-safety-threats-to-nasa-s-rockets
In 1995, the launch of a space shuttle had to be put off because of ___.|woodpeckers|woodpeck/bird/birds|a lost key;an alligator on the launch pad;a wasps' nest;mice in the wiring;a hungry raccoon|They had pecked dozens of holes in the big fuel tank.
1995 musste der Start eines Space Shuttles verschoben werden. Der Grund: ___.|Spechte|specht/vogel/vögel|ein verlorener Schlüssel;ein Alligator auf der Startrampe;ein Wespennest;Mäuse an den Kabeln;ein hungriger Waschbär|Sie hatten Dutzende Löcher in den großen Tank gehackt.
En 1995 hubo que aplazar el lanzamiento de un transbordador espacial por culpa de ___.|unos pájaros carpinteros|carpintero/pajaro/ave/aves|una llave perdida;un caimán en la pista;un nido de avispas;ratones en los cables;un mapache hambriento|Habían hecho decenas de agujeros en el gran tanque.
1995年，一架航天飞机不得不推迟发射，原因是___。|啄木鸟|啄木鸟/鸟|一把丢了的钥匙;发射台上的鳄鱼;一个马蜂窝;咬电线的老鼠;一只饿坏的浣熊|它们在巨大的燃料箱上啄了几十个洞。
سنة 1995، اضطرّوا يأجّلوا إطلاق مكّوك فضائي بسبب ___.|نقّار الخشب|نقار/نقّار/عصفور/عصافير/طير|مفتاح ضايع;تمساح على منصّة الإطلاق;عشّ دبابير;فيران بالأسلاك;راكون جوعان|نقر عشرات الجور بخزّان الوقود الكبير.
`;
const LANGS = ['en', 'de', 'es', 'zh', 'ar'];
const FACTS = {}; // name -> { src, en: { q, a, core, fake, more }, de: … }
for (const block of RAW.trim().split(/\n(?=#)/)) {
  const [head, ...rows] = block.split('\n'), [, id, src] = /^#(\w+) (\S+)$/.exec(head), f = FACTS[id] = { src };
  rows.forEach((r, i) => { const [q, a, core, fake, more] = r.split('|'); f[LANGS[i]] = { q, a, core: core.split('/'), fake: fake.split(';'), more }; });
}
  return { FACTS, LANGS, OFF };
  })();
  M.crumb = (function () {
// Crumb of Truth: everybody sees a strange but true sentence with a gap and makes something up for it. Then all the answers lie side by side with the real one among them, and everybody picks the one they believe.
// 2 points for finding the real one, 1 for everybody who falls for yours. No clock: it works live or across time zones over days. As soon as the last one has picked, the next sentence is open;
// each phone shows the solution of the one before in its own time (party/crumb.js), so nobody has to wait for that.
// What is real and who wrote what stay here until then: view() decides what each phone is told. The sentences are in crumbfacts.js.
const { FACTS, LANGS, OFF } = M.crumbfacts;
const { Names } = M.rude;
const DAY = 864e5, IDS = Object.keys(FACTS), rnd = (a, b) => a + Math.random() * (b - a);
const CT = { ROUNDS: { 3: 3, 5: 5, 8: 8 }, REAL: 2, FOOL: 1, LEAST: 5, MAX: 45, TRIES: 12 }; // LEAST: so many answers to choose from, at small tables ready-made ones fill up
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const who = (S, k) => S.P.find(p => p.k === k), inn = S => S.P.filter(p => p.in), human = p => p && !p.bot;

// ---- words. Nothing may give the real answer away by how it is written, so all answers go the same way: capitals, no article, no quotes, no full stop, no emoji
const ART = { en: /^(an?|the)\s+(?=\S)/i, de: /^(eine?[nmrs]?|der|die|das|den|dem|des)\s+(?=\S)/i, es: /^(una?|unos|unas|el|la|los|las)\s+(?=\S)/i, zh: /^一[只头位个条匹名架辆张座把支根罐撇艘双件道块片](?=.)/ };
const tidy = t => String(t ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufe0f_|"“”„«»¡¿!！]/g, ' ').replace(/\p{Extended_Pictographic}/gu, '').replace(/[’‘´`]/g, "'").replace(/^[\s.,:;?…。，、！？；：؟،؛'*-]+|[\s.,:;?…。，、！？；：؟،؛*-]+$/g, '').replace(/\s+/g, ' ').trim();
function look(t, l) { let s = tidy(t); if (ART[l]) s = s.replace(ART[l], ''); if (l === 'es') s = s.replace(/[áéíóúü]/gi, c => 'aeiouuAEIOUU'['áéíóúüÁÉÍÓÚÜ'.indexOf(c)]); return l === 'zh' || l === 'ar' ? s : s.toLocaleUpperCase(l); }
const bare = (t, l) => look(t, l).toLowerCase().replace(/ß/g, 'ss').normalize('NFKD').replace(/[\u0300-\u036f\u0640\u064b-\u065f]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function near(a, b) { // at most one letter wrong, missing, extra or swapped
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; if (i === a.length && i === b.length) return true;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}
const sing = w => w.length > 3 ? w.replace(/(?<=[^s])s$/, '') : w;
const same = (a, b, l) => { a = bare(a, l).replace(/ /g, ''); b = bare(b, l).replace(/ /g, ''); return sing(a) === sing(b) || (a.length > 7 && b.length > 7 && near(a, b)); }; // two people with the same idea
// is this the real answer, or so close that it would give it away?
function real(f, l, t) {
  const g = bare(t, l), W = g.split(' '); if (!g) return false; if (same(t, f[l].a, l) || same(t, f.en.a, 'en')) return true;
  return f[l].core.some(c => {
    c = bare(c, l); if (c.includes(' ')) return g.includes(c); if (l === 'zh') return g.includes(c); if (/^\d+$/.test(c)) return W.includes(c);
    if (l === 'ar') return W.some(w => [w, w.replace(/^[وفبلك]/, ''), w.replace(/^[وف]?[بلك]?ال/, ''), w.replace(/^[وف]?لل/, '')].some(v => v === c || c.length > 2 && v.startsWith(c) && v.length <= c.length + 3 || c.length > 3 && v.includes(c)));
    return W.some(w => w === c || w === c + 's' || w === c + 'es' || w === c + 'n' || w === c + 'en' || c.length > 3 && (w.startsWith(c) || l === 'de' && w.includes(c)) || c.length === 3 && l === 'de' && (w.startsWith(c) || w.endsWith(c)) && w.length <= c.length + 6 || c.length > 5 && near(w, c));
  });
}

// ---- the game
const fact = S => FACTS[IDS[S.D.q.i]][S.D.lang];
const need = S => S.phase !== 'play' ? [] : inn(S).filter(p => S.D.stage === 'write' ? !(S.D.W[p.k] || {}).t : S.D.V[p.k] === undefined).map(p => p.k); // who hasn't written, or picked, yet
const pending = S => need(S).some(k => who(S, k).bot);
function touch(S) { const B = need(S).filter(k => who(S, k).bot).map(k => S.D.B[k]); S.due = B.length ? Math.min(...B) : Date.now() + 3 * DAY; }
function think(S, from, to) { S.D.B = {}; for (const p of inn(S)) if (p.bot) S.D.B[p.k] = Date.now() + Math.round(rnd(from, to)); touch(S); } // when each computer will be done
function ask(S) { // the next sentence
  const D = S.D, i = S.F.shift(); D.q = { i, t: FACTS[IDS[i]][D.lang].q }; D.stage = 'write'; D.W = {}; D.O = []; D.V = {}; D.n++; S.used = [...(S.used || []), i].slice(-IDS.length); think(S, 5000, 14000);
}
const free = S => { const D = S.D, T = Object.values(D.W).flatMap(w => [w.t, w.idea]).filter(Boolean); return mix(fact(S).fake.filter(x => !T.some(t => same(t, x, D.lang)))); }; // ready-made answers nobody has used or been offered
function lay(S) { // all the answers side by side
  const D = S.D, f = fact(S), O = [];
  for (const p of inn(S)) { const t = (D.W[p.k] || {}).t; if (!t) continue; const o = O.find(o => same(o.t, t, D.lang)); if (o) o.by.push(p.k); else O.push({ t: look(t, D.lang), by: [p.k] }); }
  O.push({ t: look(f.a, D.lang), by: [], real: 1 }); const L = [...free(S), ...f.fake]; while (O.length < CT.LEAST && L.length) { const t = L.shift(); if (!O.some(o => same(o.t, t, D.lang))) O.push({ t: look(t, D.lang), by: [] }); }
  D.O = mix(O); D.stage = 'pick'; D.n++; think(S, 4000, 11000);
}
function solve(S) { // everybody has picked: the points, and on to the next one
  const D = S.D, f = fact(S), got = {}, O = D.O.map((o, i) => ({ ...o, v: inn(S).filter(p => D.V[p.k] === i).map(p => p.k) }));
  for (const o of O) { if (o.real) for (const k of o.v) got[k] = (got[k] || 0) + CT.REAL; else for (const k of o.by) if (o.v.length) got[k] = (got[k] || 0) + CT.FOOL * o.v.length; }
  for (const k in got) { const p = who(S, k); if (p) p.w += got[k]; } D.past.push({ i: D.q.i, t: D.q.t, a: f.a, more: f.more, O, got });
  if (D.past.length < D.of) return ask(S);
  D.stage = 'end'; D.n++; D.q = null; D.W = {}; D.O = []; D.V = {}; S.F = []; const b = Math.max(...S.P.map(p => p.w)), B = S.P.filter(p => p.in && p.w === b); S.phase = 'done'; S.win = b > 0 && B.length === 1 ? B[0].k : ''; S.due = Date.now() + 2 * DAY; // two days, so everybody far away can still see how it ended
}
const next = S => { if (need(S).length) return touch(S); if (S.D.stage === 'write') lay(S); else solve(S); };
// somebody here has a page that only speaks English (the public app since v0.74): then the table does too
const only = S => S.P.some(p => human(p) && p.on && (S.know && S.know[p.k] || {}).o);
// what most people at the table read. A tie: whoever sat down first
function tongue(S) { if (only(S)) return 'en'; const L = S.P.filter(p => human(p) && p.on).map(p => (S.know && S.know[p.k] || {}).l).filter(Boolean), n = l => L.filter(x => x === l).length; return L.slice().sort((a, b) => n(b) - n(a) || L.indexOf(a) - L.indexOf(b))[0] || 'en'; }
const bet = [.25, .4, .6]; // how often a computer finds the real one

const crumb = {
  stay: true, bots: true, pending, up: S => need(S).filter(k => human(who(S, k))),
  start(S, o) {
    if (S.P.length < 2) return false; const [n, l] = String(o || '').split('.'); for (const p of S.P) { p.in = true; p.w = 0; }
    const K = S.P.filter(human).map(p => new Set((S.know && S.know[p.k] || {}).s || [])), old = i => K.filter(s => s.has(i)).length * 2 + ((S.used || []).includes(i) ? 3 : 0); // first the ones that nobody here has seen
    const read = !l || !only(S) && Object.values(S.know || {}).some(x => x.l === l); // a language nobody here reads is left over from another table
    const lang = LANGS.includes(l) && read ? l : tongue(S), L = mix(IDS.map((_, i) => i).filter(i => !OFF.includes(IDS[i]) && FACTS[IDS[i]][lang])).sort((a, b) => old(a) - old(b)), of = CT.ROUNDS[n] || 5; S.F = L.slice(0, of);
    S.D = { id: Math.random().toString(36).slice(2, 8), lang, of, n: 0, stage: '', q: null, W: {}, O: [], V: {}, past: [], B: {}, turn: '' }; S.phase = 'play'; ask(S);
  },
  // what player k may see: the sentence, their own answer and pick, and of the others only who is done. The answers without who wrote them. Past sentences with everything
  view(S, k) {
    const { F, know, used, ...T } = S; if (S.phase === 'lobby') return { ...T, tongue: tongue(S), langs: only(S) ? {} : Object.fromEntries(S.P.filter(p => human(p) && know && know[p.k]).map(p => [p.k, know[p.k].l])) }; if (S.phase !== 'play') return T;
    const { B, ...D } = S.D, W = {}, V = {}; for (const q in D.W) { if (q === k) W[q] = { t: D.W[q].t || '', idea: D.W[q].idea || '' }; else if (D.W[q].t) W[q] = 1; } for (const q in D.V) V[q] = q === k ? D.V[q] : 1;
    return { ...T, D: { ...D, W, V, O: D.O.map(o => o.by.includes(k) ? { t: o.t, my: 1 } : { t: o.t }) } };
  },
  due(S, api) { // the computers write and pick
    const D = S.D, now = Date.now(), L = need(S).filter(k => who(S, k).bot && D.B[k] <= now + 30); if (!L.length) { touch(S); api.save(); return false; }
    for (const k of L) {
      if (D.stage === 'write') { const f = free(S); D.W[k] = { t: f[0] || fact(S).fake[Math.random() * 5 | 0] }; }
      else { const C = D.O.map((o, i) => i).filter(i => !D.O[i].by.includes(k)), r = D.O.findIndex(o => o.real), X = C.filter(i => i !== r); D.V[k] = Math.random() < bet[who(S, k).bot - 1] || !X.length ? r : X[Math.random() * X.length | 0]; }
    }
    next(S);
  },
  msg(S, p, m, api) {
    if (m.op === 'me') { // a phone says which language it reads and which sentences its player has already met
      if (S.phase !== 'lobby' || !LANGS.includes(m.l) || !Array.isArray(m.s)) return; S.know = Object.fromEntries(Object.entries(S.know || {}).filter(([k]) => who(S, k))); S.know[p.k] = { l: m.l, s: [...new Set(m.s.filter(i => Number.isInteger(i) && i >= 0 && i < IDS.length))], ...(m.o ? { o: 1 } : {}) }; return true;
    }
    if (m.op === 'saw') { const D = S.D; if (S.phase !== 'done' || !p.in || (D.saw ||= {})[p.k]) return; D.saw[p.k] = 1; return true; } // has watched the last solution: a new game doesn't have to wait for them
    const D = S.D, k = p.k; if (S.phase !== 'play' || !p.in || m.n !== D.n) return; const w = D.W[k] ||= {};
    if (m.op === 'write') {
      if (D.stage !== 'write') return; const t = tidy(String(m.t || '').slice(0, 200)).slice(0, CT.MAX).trim(); if (!bare(t, D.lang)) return api.say({ op: 'no', r: 'empty' });
      w.c = (w.c || 0) + 1; if (w.c > CT.TRIES) return api.say({ op: 'no', r: 'many' }); if (real(FACTS[IDS[D.q.i]], D.lang, t)) { api.save(); return api.say({ op: 'no', r: 'real' }); } // they know it now, and that is their luck. The others still need something to fall for
      if (Names.rude(t)) { api.save(); return api.say({ op: 'no', r: 'rude' }); }
      w.t = t; next(S); return true;
    }
    if (m.op === 'idea') { if (D.stage !== 'write' || w.t) return; if (!w.idea) { const f = free(S); if (!f.length) return api.say({ op: 'no', r: 'idea' }); w.idea = f[0]; api.save(); } return api.say({ op: 'idea', t: w.idea }); }
    if (m.op === 'undo') { if (D.stage === 'write' ? !w.t : D.V[k] === undefined) return; if (D.stage === 'write') delete w.t; else delete D.V[k]; touch(S); return true; }
    if (m.op === 'pick') { if (D.stage !== 'pick' || !Number.isInteger(m.i) || !D.O[m.i] || D.O[m.i].by.includes(k) || D.V[k] !== undefined) return; D.V[k] = m.i; next(S); return true; }
    // everybody we wait for is away: on without them. Without an answer or a pick they get no points this time
    if (m.op === 'pass') { const N = need(S), A = N.filter(q => human(who(S, q))); if (!A.length || A.length < N.length || A.includes(k) || A.some(q => who(S, q).on)) return; if (D.stage === 'write') lay(S); else solve(S); return true; }
  }
};
  return { crumb };
  })();
  M.spies = (function () {
// Café Spies: one-word clues for secret words. 2 or 3 play together, 4 to 8 in two teams. No clock: a game waits for days until somebody comes back.
// The secret words stay here. view() decides what each phone gets to see.
const { Names } = M.rude;
const WORDS = `Acorn Album Anchor Angel Ankle Apple Apron Arrow Attic Autumn Badge Baker Balloon Bandage Banjo Bark Barn Barrel Basket Bath Battery Beach Bean Beard Bell Bench Berry Bicycle Blanket Blizzard Block Blossom Board Boot Bottle Bowl Branch Brass Bread Brick Bridge Broom Brush Bubble Bucket Bulb Button Cabin Cable Camel Camera Candle Cane Canoe Captain Carpet Carrot Cartoon Castle Ceiling Cellar Chain Chalk Cherry Chest Chicken Chimney Choir Church Circle Circus Clay Cliff Clock Cloud Clown Coach Coast Coat Coconut Comb Comet Compass Concert Cookie Copper Corn Costume Cottage Cotton Couch Cousin Cradle Crane Crayon Cream Cricket Crown Crumb Crystal Curtain Cushion Dance Dawn Desert Desk Diamond Diary Dice Dinner Dish Doctor Donkey Door Dragon Drawer Dream Drill Drum Duck Dust Eagle Earring Easel Echo Elbow Elevator Engine Envelope Eraser Factory Fairy Farmer Feather Fence Ferry Fiddle Finger Fire Flag Flame Flood Floor Flour Flute Foam Forest Fork Fossil Fountain Frame Freckle Freezer Frost Garage Garden Garlic Gate Ghost Giant Ginger Glacier Glass Glove Glue Goat Gold Grape Grass Guitar Hail Hammer Hammock Harbor Harvest Hawk Hedge Helmet Hero Hill Hive Honey Hook Horn Horse Hotel House Iceberg Icicle Igloo Island Ivory Jacket Jar Jelly Jewel Judge Juice Jungle Kettle Key Kick King Kiss Kitchen Kite Kitten Knee Knight Knot Ladder Lake Lamp Lantern Laundry Leaf Leather Lemon Letter Library Lion Lizard Locker Log Lobster Lunch Magnet Mailbox Map Marble Market Mask Mattress Meadow Medal Melon Mermaid Microbe Mirror Mitten Money Monkey Moon Moss Motor Mountain Mouse Mud Muffin Museum Nail Napkin Necklace Needle Nest Net Newspaper Night Noodle Nurse Oak Oar Ocean Olive Onion Orange Orchard Oven Paddle Page Paint Pajamas Palm Pancake Paper Parade Parrot Pastry Path Peach Peanut Pearl Pebble Pencil Pepper Perfume Photo Piano Pickle Picnic Pie Pigeon Pillow Pilot Pine Pipe Pirate Pitcher Pizza Planet Plate Plug Pocket Poem Pond Popcorn Porch Postcard Potato Pottery Powder Present Prince Pumpkin Puppet Puzzle Quilt Rabbit Radio Rain Rainbow Raisin Razor Recipe Ribbon Rice Ring River Robot Rocket Roof Root Rope Rose Rubber Ruler Saddle Sailor Salad Salt Sand Sandal Satin Saw Scarf School Scissors Scooter Seal Seed Shadow Shampoo Shark Shelf Shell Shoulder Shovel Shower Signal Silk Silver Sink Skate Skeleton Sled Sleeve Slipper Smoke Snail Sneeze Snow Soap Sock Soda Soup Spark Spider Spoon Spring Squirrel Stable Stadium Stamp Star Statue Steam Stick Sting Stone Storm Stove Straw Stream String Suitcase Sugar Sunset Swamp Swan Sweater Swing Sword Syrup Table Tail Tailor Tape Teacher Tear Teapot Tent Thread Throne Thunder Ticket Tiger Tire Toast Toe Tomato Tongue Tooth Torch Towel Tower Toy Tractor Trail Train Treasure Tree Triangle Trophy Trumpet Trunk Tulip Tunnel Turkey Turtle Twin Umbrella Uncle Uniform Valley Vase Vault Velvet Vest Village Violin Volcano Wagon Waiter Wallet Walnut Watch Water Wave Wax Wedding Whale Wheel Whistle Wig Willow Wind Window Wing Winter Wizard Wolf Wood Wool Worm Wreath Yarn Yogurt Zebra Zipper Zoo`.split(' ').filter(w => w.length < 9);
const HOME = 'Vienna Waltz Mozart Strudel Tram Opera Danube Palace Indiana Hartford Golf Joker Grandma Sausage Emperor Coffee Schnapps Cake'.split(' '); // two of these in every game
const LIST = [WORDS, HOME];
const DAY = 864e5, mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const TURNS = { easy: 11, mid: 9, hard: 8 };
const bare = s => s.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase();
// what's wrong with a clue, or ''
function wrong(D, w) {
  if (Names.rude(w)) return 'Please pick another word';
  if (/\s/.test(w)) return 'Just one word, please'; if (!/^[\p{L}'’-]{2,20}$/u.test(w) || bare(w).length < 2) return 'Letters only, please'; const c = bare(w);
  for (let i = 0; i < 25; i++) if (!D.R[i]) { const b = bare(D.W[i]); if (b === c || (c.length > 2 && b.includes(c)) || c.includes(b)) return '“' + D.W[i] + '” is on the table, so that clue isn’t allowed'; } return '';
}
function sides(S) { const P = S.P.filter(p => p.on || S.phase !== 'lobby'), n = t => P.filter(p => p.t === t).length; for (const p of P) if (p.t !== 0 && p.t !== 1) p.t = n(0) <= n(1) ? 0 : 1; }
const inn = S => S.P.filter(p => p.in), who = (S, k) => S.P.find(p => p.k === k);
const team = (S, t) => inn(S).filter(p => p.t === t);
const giver = S => S.D.mode === 'co' ? S.D.giver : S.D.G[S.D.team];
const guessers = S => S.D.mode === 'co' ? inn(S).filter(p => p.k !== S.D.giver) : team(S, S.D.team).filter(p => p.k !== S.D.G[S.D.team]);
const up = S => S.phase !== 'play' ? [] : S.D.stage === 'clue' ? [giver(S)] : guessers(S).map(p => p.k); // who everybody is waiting for
const touch = S => { S.due = Date.now() + 3 * DAY; S.D.turn = S.D.stage === 'clue' ? giver(S) : ''; };
const over = (S, res) => { S.D.res = res; S.D.pick = {}; S.D.turn = ''; S.phase = 'done'; S.win = ''; S.due = Date.now() + 6e5; };
const open = (S, k) => S.D.K[k].some((x, i) => x === 'c' && !S.D.R[i]); // still has words to give clues for
const found = (D, t) => Object.values(D.R).filter(r => t === undefined ? r.t === 'c' : r.t === t).length;
function next(S, free) { // the clue is over
  const D = S.D; D.pick = {}; D.clue = null; D.stage = 'clue'; D.n++;
  if (D.mode === 'vs') { D.team = 1 - D.team; return touch(S); }
  if (!free && --D.left <= 0) return over(S, { ok: false, why: 'turns' }); const P = inn(S), i = P.findIndex(p => p.k === D.giver); for (let j = 1; j <= P.length; j++) { const p = P[(i + j) % P.length]; if (open(S, p.k)) { D.giver = p.k; break; } } touch(S);
}
const cafe = {
  stay: true, min: 2,
  start(S, o) {
    const P = S.P, vs = P.length > 3; if (P.length < 2) return false; if (vs) { sides(S); if ([0, 1].some(t => P.filter(p => p.t === t).length < 2)) return false; } for (const p of P) { p.in = true; p.w = 0; }
    const used = new Set(S.used || []), fresh = L => { const f = mix(L.filter(w => !used.has(w))); return f.length > 24 || L === HOME && f.length > 1 ? f : mix(L); }, W = mix([...fresh(HOME).slice(0, 2), ...fresh(WORDS).slice(0, 23)]); S.used = [...(S.used || []), ...W].slice(-250); const I = mix([...Array(25).keys()]);
    const D = S.D = { mode: vs ? 'vs' : 'co', W, K: {}, R: {}, no: {}, stage: 'clue', clue: null, hits: 0, pick: {}, log: [], n: 1, res: null };
    if (vs) {
      S.gave = S.gave || {}; D.team = Math.random() * 2 | 0; D.G = [0, 1].map(t => { const T = P.filter(p => p.t === t), v = T.filter(p => p.gv), q = mix(v.length ? v : T).sort((a, b) => (S.gave[a.k] || 0) - (S.gave[b.k] || 0))[0]; S.gave[q.k] = Date.now(); return q.k; });
      const k = Array(25).fill('n'); I.slice(0, 9).forEach(i => k[i] = D.team); I.slice(9, 17).forEach(i => k[i] = 1 - D.team); k[I[17]] = 'x'; D.K.all = k; D.tot = [0, 1].map(t => t === D.team ? 9 : 8);
    } else {
      D.lv = Object.hasOwn(TURNS, o) ? o : 'mid'; D.left = TURNS[D.lv]; const K = P.map(() => Array(25).fill('n')); // 15 words to find; some are known to two players
      if (P.length === 2) I.slice(0, 15).forEach((i, n) => { if (n < 9) K[0][i] = 'c'; if (n > 5) K[1][i] = 'c'; }); else I.slice(0, 15).forEach((i, n) => { if (n < 6) { K[n % 3][i] = 'c'; K[(n + 1) % 3][i] = 'c'; } else K[n % 3][i] = 'c'; });
      P.forEach((p, j) => { mix([...Array(25).keys()].filter(i => K[j][i] === 'n')).slice(0, P.length === 2 ? 3 : 2).forEach(i => K[j][i] = 'x'); D.K[p.k] = K[j]; }); D.giver = P[Math.random() * P.length | 0].k;
    }
    S.phase = 'play'; touch(S);
  },
  // what player k may see: their own list of secret words, or both teams' if they give the clues. After the game, everything
  view(S, k) { if (S.phase === 'lobby') { sides(S); return S; } const D = S.D, { used, gave, ...T } = S; if (S.phase === 'done') return T; const K = D.mode === 'co' ? D.K[k] : D.G.includes(k) && who(S, k).in ? D.K.all : null; return { ...T, D: { ...D, K: K ? { [D.mode === 'co' ? k : 'all']: K } : {} } }; },
  up,
  msg(S, p, m, api) {
    const D = S.D;
    if (S.phase === 'lobby') { sides(S); if (m.op === 'team') { const q = who(S, m.k); if (q) { q.t = 1 - q.t; q.gv = false; } return true; } if (m.op === 'gv') { const on = !p.gv; for (const q of S.P) if (q.t === p.t) q.gv = false; p.gv = on; return true; } return; }
    if (S.phase !== 'play' || !p.in) return; const g = giver(S), mine = guessers(S).some(q => q.k === p.k);
    if (m.op === 'clue') {
      if (D.stage !== 'clue' || p.k !== g || m.n !== D.n || !Number.isInteger(m.c) || m.c < 1 || m.c > 9) return; const w = String(m.w || '').trim(), bad = wrong(D, w); if (bad) return api.say({ op: 'bad', t: bad });
      D.clue = { w: w.toUpperCase(), c: m.c, k: p.k }; D.stage = 'guess'; D.hits = 0; D.n++; D.log.push({ ...D.clue, t: D.team, H: [] }); touch(S); return true;
    }
    if (m.op === 'pick') { if (D.stage !== 'guess' || !mine || !Number.isInteger(m.i) || m.i < 0 || m.i > 24 || D.R[m.i]) return; if (D.pick[p.k] === m.i) delete D.pick[p.k]; else D.pick[p.k] = m.i; return true; }
    if (m.op === 'stop') { if (D.stage !== 'guess' || !mine || m.n !== D.n || !D.log.at(-1).H.length) return; next(S); return true; }
    // somebody everybody waits for isn't here: a teammate takes over the clues, or the turn passes
    if (m.op === 'take') { if (D.mode !== 'vs' || D.stage !== 'clue' || p.t !== D.team || p.k === g || who(S, g).on || guessers(S).length < 2) return; D.G[D.team] = p.k; touch(S); return true; }
    if (m.op === 'skip') { if (m.n !== D.n || up(S).some(k => who(S, k).on)) return; next(S, true); return true; }
    if (m.op !== 'flip' || D.stage !== 'guess' || !mine || m.n !== D.n || !Number.isInteger(m.i) || m.i < 0 || m.i > 24 || D.R[m.i] || (D.no[m.i] || []).includes(g)) return;
    const i = m.i, t = (D.mode === 'co' ? D.K[g] : D.K.all)[i], ok = D.mode === 'co' ? t === 'c' : t === D.team; D.pick = {}; D.n++; D.last = { i, k: p.k, r: t === 'x' ? 'x' : ok ? 'ok' : t === 'n' ? 'n' : 'them', n: D.n }; D.log.at(-1).H.push([i, D.last.r]);
    if (D.mode === 'co') {
      if (t === 'n') { (D.no[i] ||= []).push(g); next(S); return true; } D.R[i] = { t, k: p.k }; if (t === 'x') { over(S, { ok: false, why: 'x' }); return true; }
      p.w++; D.hits++; if (found(D) === 15) over(S, { ok: true }); else if (!open(S, g)) next(S); else touch(S); return true;
    }
    D.R[i] = { t, k: p.k }; if (t === 'x') { over(S, { team: 1 - D.team, why: 'x' }); return true; } if (ok) { p.w++; D.hits++; }
    for (const s of [0, 1]) if (found(D, s) === D.tot[s]) { over(S, { team: s }); return true; }
    if (!ok || D.hits > D.clue.c) next(S); else touch(S); return true;
  }
};
  return { cafe };
  })();
  M.harbor = (function () {
const harbor = null;
  return { harbor };
  })();
  M.lane = (function () {
// Lemonade Lane: everyone runs a lemonade stand. Every morning they all choose in secret at the same time: a spot on the lane, a price, and maybe one of three helpers that work once a game.
// Then the weather comes, the ants come, and at each spot the cheapest stand sells first. No die and no turns: what counts is the forecast and what the others are up to.
// The numbers are also in party/lane.js (LN): a test compares the two
const DAY = 864e5, rnd = n => Math.random() * n | 0;
const LN = {
  CROWD: [[12, 6, 1], [9, 9, 2], [7, 7, 6], [4, 7, 9], [2, 5, 12]], // Pond, Kite Hill, Market, Bandstand, Tram Stop: ants in the sun, under clouds, in the rain
  FEW: [[8, 4, 1], [6, 6, 2], [5, 5, 4], [3, 5, 6], [2, 4, 8]], // the same with 2 or 3 players: there has to be a shortage, or it doesn't matter what the others do
  SPOTS: { 2: [0, 2, 4], 3: [0, 1, 3, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4] }, // by how many play
  PAY: [9, 6, 3], PRICE: 9, LOW: .5, // the most that anybody pays, by weather, and the highest price. The others pay less, down to LOW of that
  CUPS: 6, MORE: 2, TOP: 6, BAND: 5, FAIR: 6, RICH: 4, // cups a day. A spot without a stand has so many more ants the next day, up to TOP. The band brings BAND more, a fair FAIR more, and big spenders pay up to RICH more
  SKY: [[80, 15, 5], [55, 35, 10], [40, 20, 40], [20, 60, 20], [10, 30, 60], [5, 15, 80]], // the forecasts, in percent
  LAST: 3, // the last day is the Lemon Festival: everything counts so many times
  DAYS: { short: 5, mid: 7, long: 10 }, HELP: ['sign', 'jug', 'band']
};
const who = (S, k) => S.P.find(p => p.k === k), human = p => p && !p.bot, mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const crowd = (D, s, w) => LN[D.order.length < 4 ? 'FEW' : 'CROWD'][s][w] + D.more[s] + (D.fun.s === s && D.fun.t === 'fair' ? LN.FAIR : 0); // the ants at spot s in weather w
const pays = (D, s, w) => LN.PAY[w] + (D.fun.s === s && D.fun.t === 'rich' ? LN.RICH : 0); // the most that anybody pays there
const BAG = {};
const purses = (n, top) => (BAG[n + '/' + top] ||= Array.from({ length: n }, (_, i) => top - Math.floor((i + .5) * Math.ceil(top * (1 - LN.LOW)) / n))).slice(); // what each of n ants pays at most, evenly spread
const need = S => S.phase !== 'play' ? [] : S.D.order.filter(k => S.D.pick[k] === undefined); // who hasn't chosen yet
const pending = S => need(S).some(k => (who(S, k) || {}).bot), touch = (S, ms) => { S.due = Date.now() + (pending(S) ? ms : 3 * DAY); };

// one spot on one day. L: the stands there, [{k, p: price, x: helper}], Q: the ants' purses in the order they come. -> cups sold: {k: n}, and who bought where, one entry per ant ('' if nobody)
function sell(L, Q) {
  const cups = {}, sold = {}, line = L.slice().sort((a, b) => (b.x === 'sign') - (a.x === 'sign') || a.p - b.p); for (const a of L) { cups[a.k] = LN.CUPS * (a.x === 'jug' ? 2 : 1); sold[a.k] = 0; }
  const went = Q.map(q => { let best = null; for (const a of line) if (a.p <= q && sold[a.k] < cups[a.k]) { if (!best) best = a; else if (a.p === best.p && (a.x === 'sign') === (best.x === 'sign') && sold[a.k] < sold[best.k]) best = a; } if (!best) return ''; sold[best.k]++; return best.k; }); // the same price: they take turns
  return { sold, went };
}
const POT = {}, blend = (n, top) => POT[n + '/' + top] ||= purses(n, top).map((q, i) => [q, i * 7 % n]).sort((a, b) => a[1] - b[1]).map(a => a[0]); // the same ants in a mixed order, for the computers' guesses
const drawn = f => { let x = Math.random() * 100, w = 0; while (w < 2 && (x -= f[w]) >= 0) w++; return w; };
function morning(D) { const A = LN.SKY.map((_, i) => i).filter(i => i !== D.last), f = A[rnd(A.length)]; D.last = f; D.sky = LN.SKY[f].slice(); D.pick = {}; const L = D.spots.filter(s => s !== D.fun.s); D.fun = { s: L[rnd(L.length)], t: rnd(2) ? 'fair' : 'rich' }; }
function open(S) { // everybody has chosen: the weather, the ants, the coins. The phones play it back from D.ev
  const D = S.D, w = drawn(D.sky), x3 = D.day === D.days ? LN.LAST : 1, e = { t: 'day', day: D.day, sky: D.sky, w, x3, more: { ...D.more }, fun: D.fun, pick: D.pick, at: {}, sold: {}, got: {} };
  for (const s of D.spots) {
    const L = mix(D.order.filter(k => D.pick[k].s === s)).map(k => ({ k, ...D.pick[k] })), n = crowd(D, s, w) + LN.BAND * L.filter(a => a.x === 'band').length, r = sell(L, mix(purses(n, pays(D, s, w)))); e.at[s] = r.went;
    for (const a of L) { e.sold[a.k] = r.sold[a.k]; e.got[a.k] = r.sold[a.k] * a.p * x3; D.coin[a.k] += e.got[a.k]; if (a.x) D.help[a.k] = D.help[a.k].filter(h => h !== a.x); } D.more[s] = L.length ? 0 : Math.min(LN.TOP, D.more[s] + LN.MORE);
  }
  e.id = (D.ev ? D.ev.id : 0) + 1; D.ev = e; D.log.push({ day: e.day, w, got: e.got, pick: e.pick }); D.n++; if (D.day >= D.days) return finish(S); D.day++; morning(D); touch(S, 2500);
}
function finish(S) { const D = S.D; for (const p of S.P) p.w = D.coin[p.k] || 0; const P = S.P.filter(p => p.in).sort((a, b) => b.w - a.w); S.win = P[0] && (!P[1] || P[0].w > P[1].w) ? P[0].k : ''; S.phase = 'done'; S.due = Date.now() + 6e5; }
const next = S => { if (!need(S).length) open(S); };

// ---- computer players: level 0 to 2. They look at the forecast and guess where the others go, never at what was already chosen
function solo(D, s, p, x, w) { const n = crowd(D, s, w) + (x === 'band' ? LN.BAND : 0); return Math.min(LN.CUPS * (x === 'jug' ? 2 : 1), purses(n, pays(D, s, w)).filter(q => q >= p).length) * p; } // coins at a spot without anybody else
const fine = (D, s, p, x) => D.sky.reduce((a, c, w) => a + c / 100 * solo(D, s, p, x, w), 0);
function guess(T) { let x = Math.random() * T.sum; for (const o of T) if ((x -= o.v) <= 0) return o; return T[0]; }
function table(D, sharp) { const T = []; for (const s of D.spots) for (let p = 1; p <= LN.PRICE; p++) T.push({ s, p, v: Math.pow(fine(D, s, p, ''), sharp) }); T.sum = T.reduce((a, o) => a + o.v, 0); return T; }
// what sensible players would do today: start from the best spots without anybody else, then see a few times what still pays when m others think the same way
function sense(D, m, rounds) {
  let T = table(D, 4); const good = T.slice().sort((a, b) => b.v - a.v).slice(0, 24), sum = good.map(() => 0);
  for (let r = 1; r <= rounds; r++) {
    const W = Array.from({ length: 24 }, () => ({ w: drawn(D.sky), L: Array.from({ length: m }, (_, i) => { const o = guess(T); return { k: 'q' + i, s: o.s, p: o.p, x: '' }; }) }));
    good.forEach((o, i) => { let v = 0; for (const g of W) v += sell(mix(g.L.filter(a => a.s === o.s).concat({ k: 'me', p: o.p, x: '' })), blend(crowd(D, o.s, g.w), pays(D, o.s, g.w))).sold.me * o.p; sum[i] += v / 24; });
    T = good.map((o, i) => ({ s: o.s, p: o.p, v: Math.pow(sum[i] / r, 6) })); T.sum = T.reduce((a, o) => a + o.v, 0) || 1;
  }
  return T;
}
function choose(S, k, lv = who(S, k).bot - 1) {
  const D = S.D, T = lv ? sense(D, D.order.length - 1, lv === 1 ? 2 : 6) : table(D, 1.5); if (!lv) { const o = guess(T), h = D.help[k]; return { s: o.s, p: o.p, x: h.length && Math.random() < .25 ? h[rnd(h.length)] : '' }; }
  const LAST = D.log[D.log.length - 1], O = D.order.filter(q => q !== k), N = lv === 1 ? 12 : 90, W = Array.from({ length: N }, () => ({ w: drawn(D.sky), L: O.map(q => { let o = guess(T); const h = LAST && LAST.pick[q]; if (h && Math.random() < .35) o = { s: h.s, p: Math.max(1, h.p + rnd(3) - 1) }; return { k: q, s: o.s, p: o.p, x: D.help[q].length && Math.random() < .12 ? 'sign' : '' }; }) })), left = D.days - D.day, C = [], good = T.slice().sort((a, b) => b.v - a.v).slice(0, 18);
  for (const x of Math.random() < 1.2 * D.help[k].length / (left + 1) ? ['', ...D.help[k]] : ['']) for (const { s, p } of good) { let v = 0; for (const g of W) { const L = g.L.filter(a => a.s === s).concat({ k, p, x }), n = crowd(D, s, g.w) + (x === 'band' ? LN.BAND : 0); v += sell(L, blend(n, pays(D, s, g.w))).sold[k] * p; } C.push({ s, p, x, v: v / N }); }
  for (const c of C) if (c.x) c.v -= Math.min(9, left * (lv === 1 ? 1 : 2.5)); // a helper is worth keeping while there are days left
  C.sort((a, b) => b.v - a.v); const top = C.filter(c => c.v >= C[0].v * (lv === 1 ? .8 : .94)); return (({ s, p, x }) => ({ s, p, x }))(top[rnd(top.length)] || C[0]);
}

const lane = {
  stay: true, bots: true, max: 6, pending, rev: 1, // rev: pages that only know the first Lemonade Lane (a die and shops, until v0.69) can't sit down here
  mend(S) { // a table of that first game: the same people start this one
    if (S.phase === 'lobby' || S.D.v === 2) return false; if (S.phase === 'play' && S.P.length > 1) { lane.start(S, { 8: 'short', 16: 'long' }[S.D.rounds]); S.D.anew = 1; S.win = ''; } else { S.phase = 'lobby'; S.D = {}; S.win = ''; S.due = Date.now() + 6e5; } S.rung = ''; return true;
  }, up: S => need(S).filter(k => human(who(S, k))),
  start(S, o) {
    const P = S.P; if (P.length < 2 || P.length > 6) return false; for (const p of P) { p.in = true; p.w = 0; } const order = P.map(p => p.k), all = f => Object.fromEntries(order.map(k => [k, f()])), spots = LN.SPOTS[order.length];
    S.D = { v: 2, order, spots, day: 1, days: LN.DAYS[o] || LN.DAYS.mid, n: 1, sky: [], last: -1, more: Object.fromEntries(spots.map(s => [s, 0])), fun: { s: -1, t: '' }, pick: {}, coin: all(() => 0), help: all(() => LN.HELP.slice()), ev: null, log: [] }; morning(S.D); S.phase = 'play'; touch(S, 1500);
  },
  view(S, k) { if (S.phase !== 'play') return S; const D = S.D, pick = {}; for (const q in D.pick) pick[q] = q === k ? D.pick[q] : 1; return { ...S, D: { ...D, pick } }; }, // the others only see that somebody has chosen
  due(S) { if (!pending(S)) return touch(S); for (const k of need(S)) if (who(S, k).bot) S.D.pick[k] = choose(S, k); if (need(S).length) touch(S); else open(S); },
  msg(S, p, m) {
    const D = S.D, k = p.k; if (S.phase !== 'play' || m.n !== D.n || !p.in) return; const N = need(S), mine = N.includes(k);
    if (m.op === 'pass') { const A = N.filter(q => human(who(S, q))); if (mine || !A.length || A.some(q => who(S, q).on)) return; for (const q of A) D.pick[q] = { ...choose(S, q, 1), x: '' }; next(S); return true; } // everybody we wait for is away: somebody looks after their stands, without helpers
    if (m.op === 'undo') { if (D.pick[k] === undefined || !N.length) return; delete D.pick[k]; return true; }
    if (m.op !== 'open' || !mine || !D.spots.includes(m.s) || !Number.isInteger(m.p) || m.p < 1 || m.p > LN.PRICE || m.x && !D.help[k].includes(m.x)) return;
    D.pick[k] = { s: m.s, p: m.p, x: m.x || '' }; next(S); return true;
  }
};
  return { lane };
  })();
  M.doodle = (function () {
// Doodle Post: everybody draws a secret word at the same time, then guesses the others' drawings whenever they come by. No clock:
// a round waits until every drawing is posted and everybody has had their guesses, so it works live or across time zones over days.
// The secret words stay here. view() decides what each phone is told: your own word, and the others' only once you're done guessing it.
const WORDS = `Acorn Airplane Alligator Anchor Ant Apple Arrow Avocado Axe Backpack Balloon Banana Bandage Barn Basket Bat Bathtub Beach Bear Beard Bed Bee Bell Bench Bicycle Bird Blanket Boat Bone Book Boot Bottle Bow Bowl Box Bread Bridge Broom Brush Bubble Bucket Bus Butterfly Cactus Cake Camel Camera Candle Candy Cannon Car Carrot Castle Cat Caterpillar Chair Cheese Cherry Chicken Chimney Cloud Clock Clown Coat Coconut Comb Cookie Corn Cow Crab Crayon Crown Cupcake Deer Desk Diamond Dice Dinosaur Doctor Dog Dolphin Donkey Donut Door Dragon Drum Duck Eagle Ear Egg Elephant Envelope Eye Fan Feather Fence Fire Fish Flag Flower Fork Fox Frog Ghost Gift Giraffe Glasses Glove Goat Grapes Guitar Hammer Hand Hat Heart Hedgehog Helicopter Helmet Hippo Honey Horse House Iceberg Igloo Island Jacket Jellyfish Kangaroo Kettle Key King Kite Kitten Knife Ladder Ladybug Lamp Leaf Lemon Lighthouse Lion Lips Lizard Lobster Lock Map Mermaid Microphone Mitten Monkey Moon Mountain Mouse Mushroom Nest Nose Octopus Onion Orange Owl Paintbrush Palm Pancake Panda Parachute Parrot Peanut Pear Pencil Penguin Piano Pig Pillow Pineapple Pirate Pizza Planet Popcorn Potato Pumpkin Puppet Queen Rabbit Rain Rainbow Robot Rocket Rose Sailboat Sandwich Saw Scarf Scissors Shark Sheep Shell Ship Shoe Shovel Skateboard Skeleton Skunk Sled Snail Snake Snowman Sock Spider Spoon Squirrel Star Strawberry Submarine Sun Sunflower Swan Swing Sword Table Teapot Teddy Telephone Tent Tiger Toaster Tomato Toothbrush Tractor Train Treasure Tree Truck Trumpet Turtle Umbrella Unicorn Vase Violin Volcano Wagon Waterfall Watermelon Whale Wheel Window Witch Wizard Worm Zebra Zipper`.split(' ');
const { Names } = M.rude;
const DAY = 864e5, TRIES = 3, ROUNDS = { 1: 1, 2: 2, 3: 3 }, INK = 24000, STROKES = 400;
{ TRIES, INK };
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bare = s => String(s || '').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase();
const forms = s => s.length < 4 ? [s] : [s, ...(/[^S]S$/.test(s) ? [s.slice(0, -1)] : []), ...(/ES$/.test(s) ? [s.slice(0, -2)] : [])]; // cats, boxes, roses: the same as cat, box, rose
function near(a, b) { // at most one letter wrong, missing, extra or swapped
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; if (i === a.length && i === b.length) return true;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}
// is the guess the word? Forgiving: any case, a plural, one typo in a long word, or the word somewhere in a few words ("a big castle")
function right(word, guess) {
  const w = bare(word); return String(guess || '').split(/[\s,.!?]+/).concat([guess]).some(g => { g = bare(g); if (!g) return false; if (forms(g).some(x => forms(w).includes(x))) return true; return w.length >= 5 && near(g, w); });
}
// a stroke: color 0-9 (9 is the eraser), size 0-3, then points as 4 characters each (x and y, 0 to 1023 in two base-64 digits)
const STROKE = /^[0-9][0-3](?:[A-Za-z0-9_-]{4}){1,400}$/;
const inn = S => S.P.filter(p => p.in), who = (S, k) => S.P.find(p => p.k === k);
const art = (S, k) => S.D.A[k];
// has guesser g finished with drawing k: got it, gave up or out of tries
const fin = (a, g) => { const x = a.G[g]; return !!x && (x.ok > 0 || x.up || x.t.length >= TRIES); };
// who everybody is waiting for: whoever hasn't posted their drawing, and whoever has guessing left to do
const up = S => S.phase !== 'play' ? [] : inn(S).filter(p => { const a = art(S, p.k); if (a && !a.done) return true; return Object.keys(S.D.A).some(k => k !== p.k && S.D.A[k].L.length && !fin(S.D.A[k], p.k)); }).map(p => p.k);
const touch = S => { S.due = Date.now() + 3 * DAY; S.D.turn = ''; };
function deal(S) { // a new round: three words to choose from for everybody
  const D = S.D, used = new Set(S.used || []); let L = mix(WORDS.filter(w => !used.has(w))); if (L.length < inn(S).length * 3) L = mix(WORDS); D.A = {};
  inn(S).forEach((p, i) => { D.A[p.k] = { ch: L.slice(i * 3, i * 3 + 3), w: '', L: [], ink: 0, done: false, at: 0, G: {} }; }); S.used = [...(S.used || []), ...L.slice(0, inn(S).length * 3)].slice(-150); D.n++;
}
const pts = t => [0, 3, 2, 1][t] || 0;
function score(S) { for (const p of S.P) p.w = 0; for (const R of [...S.D.past, S.D.A]) for (const k in R) { const a = R[k]; for (const g in a.G) if (a.G[g].ok) { const q = who(S, g), d = who(S, k); if (q) q.w += pts(a.G[g].ok); if (d) d.w += 1; } } }
function check(S) { // is the round over? Then the next one, or the end
  const D = S.D; for (const k in D.A) { const a = D.A[k]; if (!a.done && a.L.length && inn(S).filter(p => p.k !== k).every(p => fin(a, p.k))) a.done = true; } // all of them have it: nothing more to draw
  score(S); if (up(S).length) return touch(S);
  D.past.push(Object.fromEntries(Object.entries(D.A).filter(([, a]) => a.done && a.L.length).map(([k, a]) => [k, { w: a.w, L: a.L, G: a.G }]))); D.rd++;
  if (D.rd > D.of) { D.A = {}; const b = Math.max(...S.P.map(p => p.w)), B = S.P.filter(p => p.in && p.w === b); S.phase = 'done'; S.win = b > 0 && B.length === 1 ? B[0].k : ''; S.due = Date.now() + 2 * DAY; D.turn = ''; return; } // two days, so everybody far away can still see how it ended
  deal(S); touch(S);
}
function guess(S, p, k, w) { // -> 'ok', 'no', or undefined if it doesn't count
  const a = art(S, k); if (!a || k === p.k || !a.w || !a.L.length || fin(a, p.k)) return; const g = String(w || '').trim().slice(0, 30); if (!bare(g)) return;
  const x = a.G[p.k] ||= { t: [], ok: 0, up: false }; if (right(a.w, g)) { x.ok = x.t.length + 1; return 'ok'; } if (x.t.some(t => bare(t) === bare(g))) return; x.t.push(g); return 'no';
}
const doodle = {
  stay: true, min: 2,
  start(S, o) {
    if (S.P.length < 2) return false; for (const p of S.P) { p.in = true; p.w = 0; } S.D = { of: ROUNDS[o] || 2, rd: 1, n: 0, A: {}, past: [], last: null, turn: '' }; deal(S); S.phase = 'play'; touch(S);
  },
  // what player k may see: the words they chose from and drew, and someone else's word once they've finished guessing it. After the game, everything
  view(S, k) {
    const { used, ...T } = S; if (S.phase !== 'play') return S.phase === 'done' ? T : S; const D = S.D, A = {};
    for (const q in D.A) { const a = D.A[q], mine = q === k, open = mine || fin(a, k); A[q] = { ...a, ch: mine ? a.ch : [], w: open ? a.w : '', n: a.w.length, G: Object.fromEntries(Object.entries(a.G).map(([g, x]) => [g, { t: x.t, ok: x.ok, up: x.up }])) }; }
    return { ...T, D: { ...D, A, past: D.past.map(R => Object.fromEntries(Object.entries(R).map(([q, a]) => [q, { w: a.w, G: a.G, L: [] }]))) } }; // earlier rounds without their drawings, to keep it small; they all come back at the end
  },
  up,
  msg(S, p, m, api) {
    const D = S.D; if (S.phase !== 'play' || !p.in) return; const a = art(S, p.k);
    if (m.op === 'pick') { if (!a || a.done || a.L.length || !Number.isInteger(m.i) || !a.ch[m.i]) return; a.w = a.ch[m.i]; touch(S); return true; }
    if (m.op === 'ink') { // a stroke, passed straight on so everybody can watch it being drawn
      if (!a || a.done || !a.w || typeof m.s !== 'string' || !STROKE.test(m.s) || a.ink + m.s.length > INK || a.L.length >= STROKES) return api.say({ op: 'full' });
      a.L.push(m.s); a.ink += m.s.length; touch(S); api.save(); api.tell({ op: 'ink', k: p.k, s: m.s, i: a.L.length - 1 }, true); return;
    }
    if (m.op === 'undo' || m.op === 'clear') { if (!a || a.done || !a.L.length) return; if (m.op === 'undo') a.ink -= a.L.pop().length; else { a.L = []; a.ink = 0; } return true; }
    if (m.op === 'post') { if (!a || a.done || !a.L.length) return; a.done = true; a.at = Date.now(); check(S); return true; }
    // everybody sees the wrong guesses, so none that are rude
    if (m.op === 'guess') { if (Names.rude(String(m.w || '').trim())) return api.say({ op: 'bad', t: 'Please pick another word' }); const r = guess(S, p, m.k, m.w); if (!r) return; D.last = { k: p.k, of: m.k, r, n: ++D.n }; if (r === 'ok' || fin(art(S, m.k), p.k)) check(S); else touch(S); return true; }
    if (m.op === 'pass') { const b = art(S, m.k); if (!b || m.k === p.k || !b.w || !b.L.length || fin(b, p.k)) return; (b.G[p.k] ||= { t: [], ok: 0, up: false }).up = true; D.last = { k: p.k, of: m.k, r: 'up', n: ++D.n }; check(S); return true; }
    // everybody the round waits for is away: go on without them. Their drawing is left out if it isn't posted, and their guesses are over
    if (m.op === 'skip') {
      const U = up(S); if (!U.length || U.includes(p.k) || U.some(k => who(S, k).on)) return;
      for (const k of U) { const b = art(S, k); if (b && !b.done) { if (b.L.length && b.w) b.done = true; else delete D.A[k]; } for (const q in D.A) if (q !== k && !fin(D.A[q], k) && D.A[q].w) (D.A[q].G[k] ||= { t: [], ok: 0, up: false }).up = true; }
      check(S); return true;
    }
  }
};
  return { doodle };
  })();
  M.sol = (function () {
// Double Solitaire: Klondike for two or more at once. Everybody has a deck of their own and seven piles; the piles in the middle are shared.
// Classic rules: build the shared piles up from Ace to King in one suit, your own piles down in alternating colors, only a King in an empty space,
// your stock one card at a time, as often as you like. Nobody waits for a turn: the table takes each move in the order it comes, so if two people
// go for the same spot, the first one gets it. It ends when someone has all 52 cards up, or when nobody can move any more. Most cards up wins.
// The table holds the decks. Phones are only told the cards that are face up, and how many are still in each stock.
// The rules are also in party/sol.js (fits, tableau): a test compares the two
const { human, rnd } = M.bots;

const MAXT = 30 * 6e4, EMPTY = 6e5, START = 3500;
const rank = c => c % 13, suit = c => (c / 13 | 0) % 4, owner = c => c / 52 | 0, red = c => suit(c) === 1 || suit(c) === 2; // suits: spades, hearts, diamonds, clubs. Ranks: 0 is the Ace, 12 the King
const top = a => a[a.length - 1];
const onF = (F, c) => F.length ? suit(top(F)) === suit(c) && rank(top(F)) === rank(c) - 1 : rank(c) === 0; // onto a shared pile
const onT = (P, c) => P.c.length ? P.u < P.c.length && red(top(P.c)) !== red(c) && rank(top(P.c)) === rank(c) + 1 : rank(c) === 12; // onto one of your piles
const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function deal(o) { // seat o: 7 piles of 1 to 7 cards, the top one face up, and the rest in the stock
  const d = mix(Array.from({ length: 52 }, (_, i) => o * 52 + i)), T = []; for (let i = 0; i < 7; i++) T.push({ c: d.splice(0, i + 1), u: i }); return { T, K: d, W: [] };
}
const fslot = (D, c) => { for (let i = 0; i < D.F.length; i++) if (onF(D.F[i], c)) return i; return -1; };
const flip = P => { if (P.u >= P.c.length && P.u > 0) P.u = P.c.length - 1; }; // the card under the last face-up one turns over by itself

// ---- what player k can usefully do now. Moves that only shift cards back and forth don't count: then they are stuck
// [card, 'f' or 't', pile]. And whether a card in the stock or waste could go somewhere, once it comes up
function moves(D, k) {
  const M = [], T = D.T[k], W = D.W[k], w = top(W);
  for (let i = 0; i < 7; i++) { const P = T[i]; if (P.c.length && fslot(D, top(P.c)) >= 0) M.push([top(P.c), 'f', -1]); }
  if (w !== undefined && fslot(D, w) >= 0) M.push([w, 'f', -1]);
  const kingFree = D.K[k].concat(W).some(c => rank(c) === 12) || T.some(P => P.u > 0 && P.u < P.c.length && rank(P.c[P.u]) === 12);
  for (let i = 0; i < 7; i++) {
    const P = T[i]; for (let j = P.u; j < P.c.length; j++) {
      const c = P.c[j], u = P.c[j - 1], why = j === P.u ? (P.u > 0 ? 'open' : rank(c) !== 12 && kingFree ? 'room' : '') : fslot(D, u) >= 0 ? 'up' : ''; if (!why) continue; // it turns a card over, makes room for a King, or lets the card under it go up
      // (uncovering a card for one from the stock gains nothing: that card could go where this run goes, its twin of the same color)
      for (let t = 0; t < 7; t++) if (t !== i && onT(T[t], c) && (T[t].c.length || why !== 'room')) { M.push([c, 't', t]); break; }
    }
  }
  if (w !== undefined) for (let t = 0; t < 7; t++) if (onT(T[t], w)) { M.push([w, 't', t]); break; }
  const later = D.K[k].concat(W.slice(0, -1)).some(c => fslot(D, c) >= 0 || T.some(P => onT(P, c)));
  return { M, later };
}
const stuck = (D, k) => { const m = moves(D, k); return !m.M.length && !m.later; };

// carry out a move of player k: card c to a shared pile ('f', i = -1: any that fits) or to pile i of their own ('t'). -> false if it can't be done
function play(S, k, c, to, i) {
  const D = S.D, T = D.T[k], W = D.W[k], p = S.P.find(x => x.k === k); if (!Number.isInteger(c) || owner(c) !== D.order.indexOf(k)) return false;
  let from = null, at = -1; if (top(W) === c) from = W; else for (const P of T) { const j = P.c.indexOf(c); if (j >= 0 && j >= P.u) { from = P; at = j; break; } } if (!from) return false;
  const run = from === W ? [c] : from.c.slice(at);
  if (to === 'f') { if (run.length !== 1) return false; if (!(i >= 0 && i < D.F.length && onF(D.F[i], c))) i = fslot(D, c); if (i < 0) return false; D.F[i].push(c); p.w++; }
  else if (to === 't') { if (!Number.isInteger(i) || i < 0 || i > 6 || T[i] === from || !onT(T[i], c)) return false; T[i].c.push(...run); }
  else return false;
  if (from === W) W.pop(); else { from.c.length = at; flip(from); }
  D.ev = { k, c, to, i, id: (D.ev ? D.ev.id : 0) + 1 }; D.last[k] = to === 't' ? [c, T.indexOf(from), D.F.flat().length] : null; return true;
}
function draw(D, k) { const K = D.K[k], W = D.W[k]; if (K.length) W.push(K.pop()); else if (W.length) { D.K[k] = W.reverse(); D.W[k] = []; } else return false; return true; }

// ---- computer players. Levels 0 to 2: how quickly they move, and how often an easy one turns a card when it could have played
const PACE = [[2600, 4200], [1600, 2600], [1000, 1600]];
function botMove(S, p) {
  const D = S.D, k = p.k, lv = p.bot - 1, { M, later } = moves(D, k), back = D.last[k], up = D.F.flat().length, ok = M.filter(m => !(back && back[2] === up && m[1] === 't' && m[0] === back[0] && m[2] === back[1])); // not straight back where it came from, unless the middle has changed since
  const f = ok.filter(m => m[1] === 'f'), t = ok.filter(m => m[1] === 't'), canDraw = D.K[k].length + D.W[k].length > 0;
  if (lv === 0 && canDraw && later && Math.random() < .3) return draw(D, k), 'd';
  const best = f.sort((a, b) => rank(a[0]) - rank(b[0]))[0] || t.find(m => top(D.W[k]) !== m[0]) || t[0]; if (best) return play(S, k, ...best) ? 'm' : '';
  if (later && canDraw) return draw(D, k), 'd'; return '';
}
const pace = (p, d) => rnd(...PACE[p.bot - 1]) * (d === 'd' ? .55 : 1);

function finish(S, now) {
  const P = S.P, b = Math.max(0, ...P.map(p => p.w)), B = P.filter(p => p.w === b), solo = P.length === 1; S.phase = 'done'; S.D.took = now - S.D.t0;
  S.win = solo ? (b === 52 ? P[0].k : '') : b && B.length === 1 ? B[0].k : ''; S.due = now + EMPTY; return true;
}
function check(S, now) { // -> true when it's over. Also who is stuck, and when the computers move next
  const D = S.D, A = S.P.filter(p => p.in); if (S.P.some(p => p.w === 52)) return finish(S, now);
  D.X = {}; for (const p of A) D.X[p.k] = stuck(D, p.k) ? 1 : 0;
  if (!A.length || A.every(p => D.X[p.k]) || now >= D.end - 20) return finish(S, now);
  const on = S.P.filter(p => p.on && human(p)); if (!A.some(human) && on.length && on.every(p => (D.skip || []).includes(p.k))) return finish(S, now); // only computers left, and everybody has seen enough
  for (const p of A) if (p.bot) { if (D.X[p.k]) delete D.B[p.k]; else if (!D.B[p.k]) D.B[p.k] = Math.max(now, D.t0) + pace(p); }
  S.due = Math.min(D.end, ...Object.values(D.B)); return false;
}
// what a phone is told: no face-down cards, and only the number of cards in each stock
const hide = D => ({ ...D, T: Object.fromEntries(Object.entries(D.T).map(([k, T]) => [k, T.map(P => ({ c: P.c.map((c, j) => j < P.u ? -1 : c), u: P.u }))])), K: Object.fromEntries(Object.entries(D.K).map(([k, K]) => [k, K.length])), B: undefined, last: undefined });
const view = S => S.phase === 'lobby' || !S.D.T ? S : { ...S, D: hide(S.D) };

const sol = {
  bots: true, max: 4, view,
  start(S) {
    const now = Date.now(), order = S.P.map(p => p.k), D = S.D = { t0: now + START, end: now + START + MAXT, order, T: {}, K: {}, W: {}, F: Array.from({ length: 4 * order.length }, () => []), X: {}, B: {}, last: {}, skip: [], ask: false, ev: null }; // ask: false, so the shared waiting-room code shows Skip to the end steadily
    order.forEach((k, o) => { const d = deal(o); D.T[k] = d.T; D.K[k] = d.K; D.W[k] = d.W; }); for (const p of S.P) { p.in = true; p.w = 0; } S.phase = 'play'; check(S, now);
  },
  msg(S, p, m, api) {
    const D = S.D, now = Date.now(), no = () => { api.say({ op: 'no' }); api.say({ op: 's', S: view(S), now }); }; // not possible (any more): that phone gets the table as it is
    if (S.phase !== 'play') return;
    if (m.op === 'skip') { if (S.P.some(q => q.in && human(q))) return; D.skip = [...new Set([...D.skip, p.k])]; check(S, now); return true; }
    if (!p.in) return;
    if (m.op === 'done') { p.in = false; check(S, now); return true; } // they have had enough: their cards stay as they are
    if (now < D.t0 - 200) return no();
    if (m.op === 'draw') { if (!draw(D, p.k)) return no(); D.last[p.k] = null; check(S, now); return true; }
    if (m.op === 'mv') { if (!play(S, p.k, m.c, m.to, m.to === 'f' && !Number.isInteger(m.i) ? -1 : m.i)) return no(); check(S, now); return true; }
  },
  due(S) {
    const D = S.D, now = Date.now(); if (check(S, now)) return;
    for (const p of S.P) { if (!p.bot || !p.in || !D.B[p.k] || D.B[p.k] > now + 20) continue; const r = botMove(S, p); delete D.B[p.k]; if (r) D.B[p.k] = now + pace(p, r); if (check(S, now)) return; }
    check(S, now);
  },
  enough(S) { if (S.phase === 'play') check(S, Date.now()); },
  left(S) { check(S, Date.now()); }
};
  return { owner, rank, red, sol, suit };
  })();
  M.heist = (function () {
// Picnic Heist: every player has a crew of ants at a picnic, and a bear is napping next to the blanket. Everyone chooses in secret at the same time: which dishes the ants go to, or home with what they carry.
// Most ants on a dish take the treat, a tie only gets crumbs. If the bear wakes up, everybody who is still there drops what they carry. Between picnics the sugar at home buys rooms for the anthill.
// The numbers are also in party/heist.js (HS): a test compares the two
const DAY = 864e5, rnd = n => Math.random() * n | 0;
const HS = { ANTS: 3, RISK: [0, 10, 20, 30, 45, 60, 80, 100], DAYS: { short: 2, mid: 3, long: 4 }, COST: { nest: 4, ladder: 3, pantry: 4, decoy: 3 } };
const who = (S, k) => S.P.find(p => p.k === k), human = p => p && !p.bot, sum = a => a.reduce((x, y) => x + y, 0);
const ants = (D, k) => HS.ANTS + (D.rooms[k].includes('nest') ? 1 : 0), risk = D => HS.RISK[Math.min(D.r, HS.RISK.length - 1)];
const treat = r => Math.min(8, 2 + rnd(4) + (r >> 1)), left = D => D.order.filter(k => !D.safe[k]); // who is still on the blanket
const dishes = n => n < 3 ? 3 : n < 5 ? 4 : 5;
const need = S => S.phase !== 'play' ? [] : (S.D.stage === 'go' ? left(S.D) : S.D.order).filter(k => S.D.pick[k] === undefined); // who hasn't chosen yet
const pending = S => need(S).some(k => (who(S, k) || {}).bot), alone = S => !need(S).some(k => human(who(S, k)));
const touch = (S, ms) => { S.due = Date.now() + (pending(S) ? ms : 3 * DAY); };

// the choices are in: everything happens at once. The phones play it back from D.ev
function go(S) {
  const D = S.D, L = left(D), out = L.filter(k => D.pick[k] !== 'home'), e = { t: 'go', day: D.day, r: D.r, dish: D.dish.slice(), pick: { ...D.pick }, home: {}, got: {}, won: [], woke: false, drop: {}, risk: risk(D) };
  for (const k of L) if (D.pick[k] === 'home') { e.home[k] = D.carry[k]; D.home[k] += D.carry[k]; D.carry[k] = 0; D.safe[k] = 1; }
  D.dish = D.dish.map((v, i) => {
    const m = Math.max(0, ...out.map(k => D.pick[k][i])); if (!m) { e.won.push(''); return v; } // nobody came: it stays
    const T = out.filter(k => D.pick[k][i] === m), up = T.filter(k => D.rooms[k].includes('ladder')), w = T.length === 1 ? T[0] : up.length === 1 ? up[0] : ''; const get = (k, n) => { D.carry[k] += n; (e.got[k] = e.got[k] || Array(D.dish.length).fill(0))[i] += n; };
    if (w) { get(w, v + (D.rooms[w].includes('pantry') ? 1 : 0)); e.won.push(w); return treat(D.r + 1); } for (const k of T) get(k, 1); e.won.push('='); return v;
  });
  if (out.length && Math.random() * 100 < e.risk) { e.woke = true; for (const k of out) { const keep = D.rooms[k].includes('decoy') ? Math.ceil(D.carry[k] / 2) : 0; e.drop[k] = D.carry[k] - keep; D.home[k] += keep; D.carry[k] = 0; D.safe[k] = 1; } }
  e.id = (D.ev ? D.ev.id : 0) + 1; D.ev = e; D.n++; D.r++; D.pick = {};
  if (left(D).length) return touch(S, 4200); if (D.day >= D.days) return finish(S); D.stage = 'hill'; touch(S, 3000);
}
function morning(S) { // the rooms are bought: the next picnic
  const D = S.D, e = { t: 'day', day: D.day + 1, buy: { ...D.pick }, id: D.ev.id + 1 }; for (const k of D.order) { const a = D.pick[k]; if (a !== 'save') { D.home[k] -= HS.COST[a]; D.rooms[k].push(a); } D.carry[k] = 0; }
  D.day++; D.r = 0; D.safe = {}; D.pick = {}; D.stage = 'go'; D.n++; D.ev = e; lay(D); touch(S, 2600);
}
const lay = D => { D.dish = Array.from({ length: dishes(D.order.length) }, () => treat(0)); };
function finish(S) { const D = S.D; for (const p of S.P) p.w = D.home[p.k] || 0; const P = S.P.filter(p => p.in).sort((a, b) => b.w - a.w); S.win = P[0] && (!P[1] || P[0].w > P[1].w) ? P[0].k : ''; S.phase = 'done'; S.due = Date.now() + 6e5; }
const next = S => { if (need(S).length) return; if (S.D.stage === 'go') go(S); else morning(S); };
const can = (D, k, a) => a === 'save' || Object.hasOwn(HS.COST, a) && !D.rooms[k].includes(a) && D.home[k] >= HS.COST[a];

// ---- computer players: level 0 to 2
function spread(n, W) { const a = W.map(() => 0); for (let i = 0; i < n; i++) { let x = Math.random() * sum(W), j = 0; while (j < W.length - 1 && (x -= W[j]) > 0) j++; a[j]++; } return a; } // n ants, more of them where W is bigger
function choose(S, k) {
  const D = S.D, lv = who(S, k).bot - 1, n = ants(D, k), W = D.dish.map(v => v * v), O = left(D).filter(q => q !== k), p = risk(D) / 100, C = D.carry[k], keep = D.rooms[k].includes('decoy') ? .5 : 0;
  if (!lv) return C && Math.random() < p * 1.3 + C / 60 - .05 ? 'home' : spread(n, D.dish.map(() => 1));
  // try some ways to send them against guesses of what the others do, and keep the best
  const stay = O.filter(() => Math.random() > p * .7), T = lv === 1 ? 5 : 16, G = Array.from({ length: lv === 1 ? 6 : 30 }, () => stay.map(q => spread(ants(D, q), W))); let best = null, top = -1;
  for (let t = 0; t < T; t++) { const a = spread(n, W); let s = 0; for (const g of G) for (let i = 0; i < a.length; i++) { if (!a[i]) continue; const m = Math.max(0, ...g.map(x => x[i])); s += a[i] > m ? D.dish[i] : a[i] === m ? D.rooms[k].includes('ladder') ? D.dish[i] * .8 : 1 : 0; } s /= G.length; if (s > top) { top = s; best = a; } }
  const risky = (C + top) * (1 - p * (1 - keep)), behind = D.day === D.days && Math.max(...O.concat(D.order.filter(q => q !== k)).map(q => D.home[q] + D.carry[q])) > D.home[k] + C ? 1.25 : 1;
  return C && risky * behind * (lv === 1 ? .8 + Math.random() * .5 : 1) < C ? 'home' : best;
}
function shop(S, k) { const D = S.D, lv = who(S, k).bot - 1, L = Object.keys(HS.COST).filter(a => can(D, k, a)); if (!L.length || Math.random() < [.4, .2, 0][lv]) return 'save'; if (lv < 2) return L[rnd(L.length)]; return D.day < D.days && ['nest', 'pantry', 'ladder', 'decoy'].find(a => L.includes(a) && (a === 'nest' || D.days - D.day > 1 || Math.random() < .5)) || 'save'; }

const heist = {
  stay: true, bots: true, max: 6, pending, up: S => need(S).filter(k => human(who(S, k))),
  start(S, o) {
    const P = S.P; if (P.length < 2 || P.length > 6) return false; for (const p of P) { p.in = true; p.w = 0; } const order = P.map(p => p.k), all = f => Object.fromEntries(order.map(k => [k, f()]));
    S.D = { order, day: 1, days: HS.DAYS[o] || HS.DAYS.mid, r: 0, n: 1, stage: 'go', dish: [], pick: {}, safe: {}, carry: all(() => 0), home: all(() => 0), rooms: all(() => []), ev: null }; lay(S.D); S.phase = 'play'; touch(S, 1500);
  },
  view(S, k) { if (S.phase !== 'play') return S; const D = S.D, pick = {}; for (const q in D.pick) pick[q] = q === k ? D.pick[q] : 1; return { ...S, D: { ...D, pick } }; }, // the others only see that somebody has chosen
  due(S) { // the computers choose
    const D = S.D; if (!pending(S)) return touch(S); for (const k of need(S)) if (who(S, k).bot) D.pick[k] = D.stage === 'go' ? choose(S, k) : shop(S, k); if (alone(S)) next(S); else touch(S);
  },
  msg(S, p, m) {
    const D = S.D, k = p.k; if (S.phase !== 'play' || m.n !== D.n || !p.in) return; const N = need(S), mine = N.includes(k);
    if (m.op === 'pass') { const A = N.filter(q => human(who(S, q))); if (mine || !A.length || A.some(q => who(S, q).on)) return; for (const q of A) D.pick[q] = D.stage === 'go' ? 'home' : 'save'; next(S); return true; } // everybody we wait for is away: their ants go home
    if (m.op === 'undo') { if (D.pick[k] === undefined || !N.length) return; delete D.pick[k]; return true; }
    if (!mine) return;
    if (m.op === 'home') { if (D.stage !== 'go' || !D.carry[k]) return; D.pick[k] = 'home'; }
    else if (m.op === 'send') { const a = m.a; if (D.stage !== 'go' || !Array.isArray(a) || a.length !== D.dish.length || !a.every(x => Number.isInteger(x) && x >= 0) || sum(a) !== ants(D, k)) return; D.pick[k] = a.slice(); }
    else if (m.op === 'buy') { if (D.stage !== 'hill' || !can(D, k, m.i)) return; D.pick[k] = m.i; } else return;
    next(S); return true;
  }
};
  return { heist };
  })();
  M.nertz = (function () {
// Nertz (also Pounce or Racing Demon): 2 to 6 at once, everybody with a deck of their own. 13 cards to get rid of (N, the last one face up), four piles of
// your own (T, down in alternating colors, any card in an empty space), the rest as a stock that is turned over three at a time (K, W), and the piles in the
// middle that everybody builds on (F, up from the Ace in one suit). Nobody waits for a turn: the table takes each move in the order it comes.
// Whoever has got rid of their 13 may call Nertz, which ends the round, or play on for more points. One point for every card in the middle, two off for
// every one of the 13 that is left. Rounds go on until somebody has 100 (or 50, or only one round).
// If nobody can play, every stock is turned over and its first card goes to the bottom. If that can't help either, the round is over.
// Moves have a number (q), and a phone is told how far the table got with its own (ack), so it can show them at once and never jumps back.
// The rules are also in party/nertz.js (between R and ER): a test compares the two
const { human, rnd } = M.bots;
const { rank, suit, owner, red } = M.sol;

const MAXT = 10 * 6e4, EMPTY = 6e5, START = 3500, NEXT = 15000, STUCK = 2600;
const top = a => a[a.length - 1];
const onF = (t, c) => t < 0 ? rank(c) === 0 : suit(t) === suit(c) && rank(t) === rank(c) - 1; // onto a shared pile with t on top (-1: empty)
const onT = (P, c) => !P.length || red(top(P)) !== red(c) && rank(top(P)) === rank(c) + 1; // onto one of your own piles
const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function deal(o) { const d = mix(Array.from({ length: 52 }, (_, i) => o * 52 + i)); return { N: d.splice(0, 13), T: d.splice(0, 4).map(c => [c]), K: d, W: [] }; } // seat o. The ends of N and K are their tops
const tip = F => F.length ? top(F) : -1, fslot = (D, c) => D.F.findIndex(F => onF(tip(F), c));

// ---- what player k can do that gets them anywhere
function turn(K, W) { if (!K.length) { if (!W.length) return false; K.push(...W.reverse()); W.length = 0; } for (let n = Math.min(3, K.length); n > 0; n--) W.push(K.pop()); return true; }
function reach(K, W) { // the cards that come up on top of the waste, going through the stock over and over
  const C = [], L = W.concat(K.slice().reverse()); for (let i = K.length; i > 0; i -= 3) C.push(K[Math.max(0, i - 3)]); for (let i = 2; i < L.length + 2; i += 3) C.push(L[Math.min(i, L.length - 1)]); return C;
}
const fits = (D, k, c) => fslot(D, c) >= 0 || D.T[k].some(P => (P.length || !D.N[k].length) && onT(P, c)); // a card from the stock: an empty space is for the 13 first
// [card, 'f' or 't', pile, what it's good for]
function moves(D, k) {
  const M = [], T = D.T[k], N = D.N[k], n = top(N), w = top(D.W[k]), gap = T.findIndex(P => !P.length), all = (c, not) => T.findIndex((P, i) => i !== not && P.length && onT(P, c)); let t;
  if (n !== undefined) { if (fslot(D, n) >= 0) M.push([n, 'f', -1, 'n']); if ((t = all(n)) >= 0) M.push([n, 't', t, 'n']); else if (gap >= 0) M.push([n, 't', gap, 'n']); }
  T.forEach((P, i) => {
    if (!P.length) return; if (fslot(D, top(P)) >= 0) M.push([top(P), 'f', -1, 'up']);
    if (N.length && (t = all(P[0], i)) >= 0) M.push([P[0], 't', t, 'room']); // makes an empty space for one of the 13
    for (let j = 1; j < P.length; j++) if (fslot(D, P[j - 1]) >= 0 && ((t = all(P[j], i)) >= 0 || (t = N.length ? -1 : gap) >= 0)) M.push([P[j], 't', t, 'open']); // lets the card under it go up
  });
  if (w !== undefined) { if (fslot(D, w) >= 0) M.push([w, 'f', -1, 'w']); if ((t = all(w)) >= 0 || !N.length && (t = gap) >= 0) M.push([w, 't', t, 'wt']); }
  return M;
}
const stuck = (D, k) => !moves(D, k).length && !reach(D.K[k], D.W[k]).some(c => fits(D, k, c));
function shifted(K, W, n) { const L = W.concat(K.slice().reverse()), r = L.length ? n % L.length : 0; return L.slice(r).concat(L.slice(0, r)).reverse(); } // the stock turned over, with its first n cards put to the bottom one after the other
const helps = (D, A) => { for (let n = 1; n < 35; n++) if (A.some(p => reach(shifted(D.K[p.k], D.W[p.k], n), []).some(c => fits(D, p.k, c)))) return n; return 0; };

// carry out a move of player k: card c (and everything on it) to a shared pile ('f', i = -1: any that fits) or to pile i of their own ('t')
function play(D, k, c, to, i) {
  const T = D.T[k], N = D.N[k], W = D.W[k]; if (!T || !Number.isInteger(c) || owner(c) !== D.order.indexOf(k)) return false;
  let from = null, at = -1; if (top(N) === c) from = N; else if (top(W) === c) from = W; else from = T.find(P => (at = P.indexOf(c)) >= 0); if (!from) return false; if (from === N || from === W) at = from.length - 1;
  if (to === 'f') { if (at !== from.length - 1) return false; if (!(i >= 0 && i < D.F.length && onF(tip(D.F[i]), c))) i = fslot(D, c); if (i < 0) return false; D.F[i].push(from.pop()); D.up[k]++; D.ev = { k, c, i, id: (D.ev ? D.ev.id : 0) + 1 }; return true; }
  if (to !== 't' || !Number.isInteger(i) || i < 0 || i > 3 || T[i] === from || !onT(T[i], c)) return false; T[i].push(...from.splice(at)); return true;
}

// ---- rounds
const PEOPLE = S => S.P.filter(p => p.on && human(p));
function round(S, now) { // deals to everybody who is here. Whoever comes later waits for the next one
  const D = S.D, L = S.P.filter(p => p.bot || p.on && !p.left).slice(0, 6), order = L.map(p => p.k);
  Object.assign(D, { round: D.round + 1, t0: now + START, end: now + START + MAXT, order, N: {}, T: {}, K: {}, W: {}, up: {}, F: Array.from({ length: 4 * order.length }, () => []), X: {}, B: {}, dry: {}, sh: null, shn: 0, hold: false, call: '', rs: [], ready: [], nx: 0, skip: [], ev: null });
  for (const p of S.P) p.in = false; L.forEach((p, o) => { p.in = true; const d = deal(o); D.N[p.k] = d.N; D.T[p.k] = d.T; D.K[p.k] = d.K; D.W[p.k] = d.W; D.up[p.k] = 0; }); check(S, now);
}
function finish(S, now, k) { // the round is over. k called Nertz, or nobody did
  const D = S.D; D.call = k || ''; D.rs = D.order.filter(x => S.P.some(p => p.k === x && !p.left)).map(x => ({ k: x, up: D.up[x], left: D.N[x].length, pts: D.up[x] - 2 * D.N[x].length })); D.sh = null; D.B = {}; D.took = now - D.t0;
  for (const r of D.rs) S.P.find(p => p.k === r.k).w += r.pts; D.hold = true; const P = S.P.filter(p => !p.left), b = Math.max(...P.map(p => p.w)), B = P.filter(p => p.w === b);
  if (D.to && b < D.to && PEOPLE(S).length) { D.ready = []; D.nx = 0; S.due = now + EMPTY; return true; }
  return over(S, now, B.length === 1 ? B[0].k : '');
}
function over(S, now, win) { S.phase = 'done'; S.win = win; S.due = now + EMPTY; return true; }
function ready(S, now) { // between rounds: on when everybody here is ready, or a little after the first one is
  const D = S.D, on = PEOPLE(S); if (!D.ready.length) return; if (on.length && on.every(p => D.ready.includes(p.k))) return round(S, now); if (!D.nx) D.nx = now + NEXT; S.due = D.nx;
}
function check(S, now) { // who is stuck, whether the round is over, and when the computers move next. -> true when it's over
  const D = S.D, A = S.P.filter(p => p.in && (p.bot || p.on)); if (now >= D.end - 20 || !S.P.some(p => p.in)) return finish(S, now, '');
  D.X = {}; for (const p of A) D.X[p.k] = stuck(D, p.k) ? 1 : 0;
  if (A.length && A.every(p => D.X[p.k])) {
    const done = A.find(p => !D.N[p.k].length); if (done) return finish(S, now, done.k); const n = helps(D, A); if (!n) return finish(S, now, '');
    if (!D.sh) D.sh = { at: Math.max(now, D.t0) + STUCK, n };
    else if (now >= D.sh.at - 20) { for (const p of A) { D.K[p.k] = shifted(D.K[p.k], D.W[p.k], n); D.W[p.k] = []; } D.shn++; D.sh = null; return check(S, now); }
  } else D.sh = null;
  for (const p of A) if (p.bot) { if (!D.N[p.k].length) D.B[p.k] = D.B[p.k] || now + rnd(500, 1300); else if (D.X[p.k]) delete D.B[p.k]; else if (!D.B[p.k]) D.B[p.k] = Math.max(now, D.t0) + pace(p); }
  S.due = Math.min(D.end, D.sh ? D.sh.at : Infinity, ...Object.values(D.B)); return false;
}

// ---- computer players. Levels 0 to 2: how quickly they move, and what they overlook
const PACE = [[3200, 5200], [2100, 3500], [1200, 2100]], pace = (p, d) => rnd(...PACE[p.bot - 1]) * (d ? .5 : 1);
const SEES = [{ n: .8, up: .6, w: .7, room: .25, open: 0, wt: .35 }, { n: .95, up: .85, w: .9, room: .75, open: .4, wt: .5 }, { n: 1, up: 1, w: 1, room: 1, open: .9, wt: .55 }];
function botMove(S, p) { // -> 'd' for a turn of the stock
  const D = S.D, k = p.k, n = top(D.N[k]), M = moves(D, k), rate = { n: 6, w: 4, up: 3, room: 5, open: 4, wt: 1 };
  const good = m => rate[m[3]] + (m[3] === 'n' && m[1] === 'f' ? 1 : 0) + (m[3] === 'wt' && n !== undefined && onT([m[0]], n) ? 4 : 0);
  const seen = D.dry[k] > 15; const L = M.filter(m => seen || Math.random() < (good(m) > 4.5 && m[3] === 'wt' ? SEES[p.bot - 1].n : SEES[p.bot - 1][m[3]])).sort((a, b) => good(b) - good(a)); if (L.length) return D.dry[k] = 0, play(D, k, ...L[0].slice(0, 3)), 'm';
  D.dry[k] = (D.dry[k] || 0) + 1; return turn(D.K[k], D.W[k]) ? 'd' : 'm'; // after turning cards for a while they look properly
}

// what a phone is told: its own cards, without the ones that lie face down, the tops in the middle, and how many of the 13 everybody has left
function view(S, k) {
  const D = S.D; if (!D.order) return S; const { order, N, T, K, W, F, up, X, B, dry, q, ...pub } = D, i = order.indexOf(k);
  return { ...S, D: { ...pub, order, F: F.map(tip), n: Object.fromEntries(order.map(x => [x, N[x].length])), ack: q[k] || 0, x: X[k] || 0, my: i < 0 ? null : { n: N[k].length, N: N[k].length ? top(N[k]) : -1, T: T[k], K: K[k].length, W: W[k] } } };
}
const nertz = {
  bots: true, max: 6, view,
  start(S, o) { if (S.P.length < 2) return false; S.D = { round: 0, to: o === '1' ? 0 : o === '50' ? 50 : 100, q: {}, ask: false }; for (const p of S.P) p.w = 0; S.phase = 'play'; round(S, Date.now()); }, // ask: false, so the shared waiting-room code shows Skip to the end steadily
  msg(S, p, m, api) {
    const D = S.D, now = Date.now(), no = () => { api.say({ op: 'no', q: m.q }); api.say({ op: 's', S: view(S, p.k), now }); }; if (S.phase !== 'play') return; // not possible (any more): that phone gets the table as it is
    if (m.op === 'next') { if (!D.hold) return; D.ready = [...new Set([...D.ready, p.k])]; ready(S, now); return true; }
    if (m.op === 'skip') { if (D.hold || S.P.some(q => q.in && human(q))) return; D.skip = [...new Set([...D.skip, p.k])]; if (PEOPLE(S).every(q => D.skip.includes(q.k))) finish(S, now, ''); return true; }
    if (Number.isInteger(m.q)) D.q[p.k] = m.q; if (D.hold || !p.in || now < D.t0 - 200) return no();
    if (m.op === 'draw' ? turn(D.K[p.k], D.W[p.k]) : m.op === 'mv' && play(D, p.k, m.c, m.to, m.i)) { check(S, now); return true; }
    if (m.op === 'call' && !D.N[p.k].length) { finish(S, now, p.k); return true; } return no();
  },
  due(S) {
    const D = S.D, now = Date.now(); if (D.hold) return void (D.nx && PEOPLE(S).length ? round(S, now) : over(S, now, '')); if (check(S, now)) return;
    for (const p of S.P) { if (!p.bot || !p.in || !D.B[p.k] || D.B[p.k] > now + 20) continue; delete D.B[p.k]; if (!D.N[p.k].length) return void finish(S, now, p.k); D.B[p.k] = now + pace(p, botMove(S, p) === 'd'); if (check(S, now)) return; }
  },
  enough(S) { if (S.phase === 'play') if (S.D.hold) ready(S, Date.now()); else check(S, Date.now()); }, // a phone is gone: nobody waits for its cards
  back(S) { if (S.phase === 'play' && !S.D.hold) check(S, Date.now()); },
  left(S) { if (!S.D.hold) check(S, Date.now()); }
};
  return { nertz };
  })();
  M.crawl = (function () {
// The ant version of Crazy Eights (also Mau-Mau), for 2 to 6: sixes are wild, because ants have six legs. Seven cards each, one deck for two or three and two decks for more, taking turns.
// On your turn you lay a trail: the first card has the suit or the number of the card on top, and every next one is the same number, or the next one up or down in its own suit.
// A six goes on anything, ends the trail, and its player picks the suit that goes on. A trail of three or more: you may give one of your cards to somebody.
// Can't or don't want to lay anything? Take one of the three crumbs, the open cards beside the pile. Whoever has no cards left ends the round.
// Every card left counts one, a six counts six. After the last round the fewest points win; a tie goes to whoever ended more rounds.
// It's a slow game (stay): the table waits for each turn. What others hold is secret, see view(). The rules (between R and ER) are also in party/crawl.js: a test compares the two
const DAY = 864e5, human = p => p && !p.bot, rnd = n => Math.random() * n | 0, who = (S, k) => S.P.find(p => p.k === k);
const SX = { HAND: 7, DECKS: n => n < 4 ? 1 : 2, CRUMBS: 3, GIFT: 3, SIX: 6, ROUNDS: { short: 1, mid: 3, long: 5 }, WAIT: 30000, PACE: 1700 };
/*R*/
const rank = c => c % 13, suit = c => (c / 13 | 0) % 4, six = c => c % 13 === 5; // ranks: 0 is the Ace, 12 the King
const starts = (top, call, c) => six(c) || (call >= 0 ? suit(c) === call : suit(c) === suit(top) || rank(c) === rank(top)); // call: the suit somebody picked with a six, or -1
const follows = (a, c) => !six(a) && (six(c) || rank(a) === rank(c) || suit(a) === suit(c) && Math.abs(rank(a) - rank(c)) === 1);
const points = H => H.reduce((n, c) => n + (six(c) ? 6 : 1), 0);
/*ER*/
const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const trail = (D, H, cs) => cs.length > 0 && new Set(cs).size === cs.length && cs.every((c, i) => H.includes(c) && (i ? follows(cs[i - 1], c) : starts(D.top, D.call, c)));

// ---- the table
const draw = D => { if (!D.K.length) { D.K = mix(D.L); D.L = []; } return D.K.length ? D.K.pop() : -1; }; // the cards under the top one are turned over when the deck is used up
const fill = D => { for (let i = 0; i < SX.CRUMBS; i++) if (!(D.C[i] >= 0)) D.C[i] = draw(D); };
const note = (D, e) => { D.ev = { id: (D.ev ? D.ev.id : 0) + 1, ...e }; if (e.t !== 'deal') D.did[e.k] = (D.did[e.k] && e.t === 'give' ? [D.did[e.k][0]] : []).concat(D.ev); D.n++; };
const pending = S => S.phase === 'play' && !human(who(S, S.D.turn)), touch = (S, ms) => { S.due = Date.now() + (pending(S) ? ms : 3 * DAY); };
function deal(S) {
  const D = S.D; D.K = mix(Array.from({ length: 52 * SX.DECKS(D.order.length) }, (_, i) => i)); D.L = []; D.H = {}; for (const k of D.order) D.H[k] = D.K.splice(0, SX.HAND); D.C = []; fill(D);
  const i = D.K.findIndex(c => !six(c)); D.top = D.K.splice(i, 1)[0]; D.lt = [D.top]; D.call = -1; D.give = ''; D.pass = 0; D.did = {}; D.know = Object.fromEntries(D.order.map(k => [k, []])); note(D, { t: 'deal', k: D.turn });
}
function end(S, out) { // the round is over: out has no cards left, or ('') nobody can go on
  const D = S.D; D.last = { round: D.round, out, rs: D.order.map(k => ({ k, H: D.H[k].slice(), pts: points(D.H[k]) })), ev: D.ev }; for (const r of D.last.rs) { who(S, r.k).w += r.pts; } if (out) D.outs[out]++;
  if (D.round >= D.rounds) { const P = S.P.filter(p => p.in).sort((a, b) => a.w - b.w || D.outs[b.k] - D.outs[a.k]), [a, b] = P; S.win = !b || a.w !== b.w || D.outs[a.k] !== D.outs[b.k] ? a.k : ''; S.phase = 'done'; D.give = ''; S.due = Date.now() + 6e5; return; }
  const most = Math.max(...S.P.filter(p => p.in).map(p => p.w)), T = D.order.filter(k => who(S, k).w === most); D.turn = T[rnd(T.length)]; // whoever is behind begins
  D.round++; D.seen = []; deal(S); touch(S, SX.WAIT);
}
function next(S, ms = SX.PACE) { const D = S.D; D.give = ''; D.turn = D.order[(D.order.indexOf(D.turn) + 1) % D.order.length]; touch(S, ms); }
const gone = (D, k, c) => { D.know[k] = D.know[k].filter(x => x !== c); };
function lay(S, k, cs, call) {
  const D = S.D, H = D.H[k], z = cs[cs.length - 1]; if (D.give || !trail(D, H, cs) || six(z) && ![0, 1, 2, 3].includes(call)) return false;
  for (const c of cs) gone(D, k, c); D.H[k] = H.filter(c => !cs.includes(c)); D.L.push(D.top, ...cs.slice(0, -1)); D.top = z; D.lt = cs; D.call = six(z) ? call : -1; D.pass = 0; note(D, { t: 'lay', k, cs, call: D.call });
  if (!D.H[k].length) end(S, k); else if (cs.length >= SX.GIFT) { D.give = k; touch(S, 1300); } else next(S, SX.PACE + cs.length * 150); return true;
}
function give(S, k, c, to) {
  const D = S.D; if (D.give !== k || to === k || !D.order.includes(to) || !D.H[k].includes(c)) return false; D.H[k] = D.H[k].filter(x => x !== c); D.H[to].push(c); gone(D, k, c); note(D, { t: 'give', k, to, c });
  if (!D.H[k].length) end(S, k); else next(S); return true;
}
function take(S, k, i) { // a crumb, or nothing if there are none left. Nobody lays anything a whole time round: the round is over
  const D = S.D; if (D.give) return false; const c = D.C[i]; if (c >= 0) { D.H[k].push(c); D.know[k].push(c); D.C[i] = -1; fill(D); D.pass = 0; note(D, { t: 'take', k, c, i }); next(S); return true; }
  if (D.C.some(x => x >= 0)) return false; D.pass++; note(D, { t: 'pass', k }); if (D.pass >= D.order.length) end(S, ''); else next(S); return true;
}

// ---- computer players: level 0 to 2. They only know what everybody can see: who took which crumb, and how many cards everybody has
function trails(D, H, max = 1500) { const A = []; const go = cs => { if (A.length >= max) return; A.push(cs); for (const c of H) if (!cs.includes(c) && follows(cs[cs.length - 1], c)) go(cs.concat(c)); }; for (const c of H) if (starts(D.top, D.call, c)) go([c]); return A; }
function chain(H) { // how many turns these cards need at least, roughly: groups in which every card leads to another
  const A = H.filter(c => !six(c)), seen = new Set(); let n = 0;
  for (const c of A) { if (seen.has(c)) continue; n++; const Q = [c]; seen.add(c); while (Q.length) { const a = Q.pop(); for (const b of A) if (!seen.has(b) && follows(a, b)) { seen.add(b); Q.push(b); } } } return n + (H.length - A.length) * .35;
}
const worth = (D, k, H, top, call, lv) => { // how good it is to be left with H, lower is better
  if (!H.length) return -50; const O = D.order.filter(q => q !== k), low = Math.min(...O.map(q => D.H[q].length)), sx = H.filter(six).length, plain = H.filter(c => !six(c)); let v = H.length + chain(H) * 1.3;
  if (lv < 2) return v; v -= sx * (low > 2 ? 1.1 : low > 1 ? -1 : -3); v -= plain.some(c => starts(top, call, c)) ? .7 : 0; // something to go on with
  const q = D.order[(D.order.indexOf(k) + 1) % D.order.length], K = D.know[q]; if (K.length) v += .25 * K.filter(c => starts(top, call, c)).length * (D.H[q].length < 4 ? 2 : 1); return v;
};
function choose(S, k, lv = who(S, k).bot - 1) { // -> ['lay', cards, suit] or ['take', i]
  const D = S.D, H = D.H[k]; let A = trails(D, H); if (lv === 1 && Math.random() < .35) A = A.filter(a => a.length < 3); // in a hurry: doesn't see the long ones
  if (A.length && !(lv === 0 && Math.random() < .12)) {
    if (lv === 0) { const B = A.filter(a => a.length < 3), L = B.filter(a => !six(a[a.length - 1])), a = (L.length ? L : B)[rnd((L.length ? L : B).length)]; return ['lay', a, best(H.filter(c => !a.includes(c)))]; }
    let b = null; for (const a of A) { const z = a[a.length - 1], R = H.filter(c => !a.includes(c)); for (const s of six(z) ? [0, 1, 2, 3] : [-1]) { let v = worth(D, k, R, z, s, lv) - (a.length >= SX.GIFT ? (R.length === 1 ? 50 : 1.4) : 0) + Math.random() * (lv === 1 ? 1.5 : .05); if (!b || v < b.v) b = { v, a, s }; } }
    if (lv === 2) { const t = pick(D, k, H, lv); if (t.i >= 0 && t.v + 1.2 < b.v) return ['take', t.i]; } return ['lay', b.a, b.s >= 0 ? b.s : 0];
  }
  return ['take', lv ? Math.max(0, pick(D, k, H, lv).i) : Math.max(0, D.C.findIndex(c => c >= 0))];
}
function pick(D, k, H, lv) { let b = { i: -1, v: 1e9 }; D.C.forEach((c, i) => { if (c < 0) return; const v = worth(D, k, H.concat(c), D.top, D.call, lv) + (six(c) ? -1.5 : 0) + Math.random() * .2; if (v < b.v) b = { i, v }; }); return b; }
const best = H => { const n = [0, 0, 0, 0]; for (const c of H) if (!six(c)) n[suit(c)]++; return n.indexOf(Math.max(...n)); };
function present(S, k, lv = who(S, k).bot - 1) { // what to give away, and to whom
  const D = S.D, H = D.H[k], O = D.order.filter(q => q !== k), low = Math.min(...O.map(q => D.H[q].length)); if (!lv) return [H[rnd(H.length)], O[rnd(O.length)]];
  const T = mix(O.slice()).sort((a, b) => lv < 2 || low < 3 ? D.H[a].length - D.H[b].length : who(S, a).w - who(S, b).w || D.H[a].length - D.H[b].length); let b = null; for (const c of H) { const v = worth(D, k, H.filter(x => x !== c), D.top, D.call, lv); if (!b || v < b[1]) b = [c, v]; } return [b[0], T[0]];
}
function bot(S, k, lv) { const D = S.D; if (D.give === k) { const [c, to] = present(S, k, lv); return give(S, k, c, to); } const m = choose(S, k, lv); return m[0] === 'lay' ? lay(S, k, m[1], m[2]) : take(S, k, m[1]); }

const crawl = {
  stay: true, bots: true, max: 6, pending, up: S => S.phase === 'play' && human(who(S, S.D.turn)) ? [S.D.turn] : [],
  start(S, o) {
    const P = S.P; if (P.length < 2 || P.length > 6) return false; for (const p of P) { p.in = true; p.w = 0; } const order = P.map(p => p.k);
    S.D = { order, round: 1, rounds: SX.ROUNDS[o] || SX.ROUNDS.mid, n: 0, turn: order[rnd(order.length)], outs: Object.fromEntries(order.map(k => [k, 0])), seen: order.slice(), ev: null, last: null }; S.phase = 'play'; deal(S); touch(S, 3200);
  },
  view(S, k) { // your own cards, and how many the others have. Who got which card as a present is between the two of them
    if (S.phase === 'lobby' || !S.D.H) return S; const D = S.D, hide = e => e && e.t === 'give' && e.k !== k && e.to !== k ? { ...e, c: -1 } : e, { K, L, know, ...d } = D;
    return { ...S, D: { ...d, H: undefined, my: D.H[k] || null, len: Object.fromEntries(D.order.map(q => [q, D.H[q].length])), deck: K.length + L.length, ev: hide(D.ev), last: D.last && { ...D.last, ev: hide(D.last.ev) }, did: Object.fromEntries(Object.entries(D.did).map(([q, A]) => [q, A.map(hide)])) } };
  },
  due(S) { if (!pending(S)) return touch(S); bot(S, S.D.turn); },
  msg(S, p, m) {
    const D = S.D, k = p.k; if (S.phase !== 'play' || !p.in) return;
    if (m.op === 'seen') { if (D.seen.includes(k) || m.round !== D.round) return; D.seen.push(k); if (pending(S) && D.ev.t === 'deal' && S.P.every(q => !q.on || !human(q) || D.seen.includes(q.k))) S.due = Math.min(S.due, Date.now() + 1500); return true; } // everybody has looked at the last round
    if (m.n !== D.n) return;
    if (m.op === 'for') { const q = who(S, D.turn); if (q.k === k || !human(q) || q.on) return; return bot(S, q.k, 1); } // the one everybody waits for is away: one turn is played for them
    if (D.turn !== k) return;
    if (m.op === 'lay') return Array.isArray(m.cs) && m.cs.length < 53 && lay(S, k, m.cs, m.s) || undefined;
    if (m.op === 'give') return give(S, k, m.c, m.to) || undefined;
    if (m.op === 'take') return take(S, k, [0, 1, 2].includes(m.i) ? m.i : 0) || undefined;
  }
};
  return { crawl };
  })();
  M.goban = (function () {
// The rules of Go, for the table (go.js) and for every phone: build.py puts this file into the page too (party/go.js, party/goschool.js).
// A board is a row of n × n numbers: 0 empty, 1 black, 2 white. Points count from the top left, row by row.
// The rules: no suicide, no position twice (superko), area scoring (stones and what they surround), and a bonus for White, who starts second.
const NB = {};
function near(n) { // the points next to each point
  if (!NB[n]) { NB[n] = []; for (let i = 0; i < n * n; i++) { const x = i % n, a = []; if (i >= n) a.push(i - n); if (x) a.push(i - 1); if (x < n - 1) a.push(i + 1); if (i < n * n - n) a.push(i + n); NB[n].push(a); } } return NB[n];
}
const KOMI = h => h ? .5 : 7.5; // with a head start for Black, only enough that there's no tie
const HMAX = n => n < 13 ? 5 : 9;
function stars(n) { // the dots on the board: corners, sides, and the middle
  const a = n < 13 ? 2 : 3, m = (n - 1) / 2, z = n - 1 - a, p = (x, y) => y * n + x; if (n < 9) return []; return n < 13 ? [p(a, a), p(z, a), p(a, z), p(z, z), p(m, m)] : [p(a, a), p(z, a), p(a, z), p(z, z), p(m, m), p(a, m), p(z, m), p(m, a), p(m, z)];
}
function ahead(n, h) { // where the stones of a head start go
  const a = n < 13 ? 2 : 3, m = (n - 1) / 2, z = n - 1 - a, p = (x, y) => y * n + x; if (h < 2) return []; const C = [p(z, a), p(a, z), p(z, z), p(a, a)], S = [p(a, m), p(z, m), p(m, a), p(m, z)], M = p(m, m);
  return h < 5 ? C.slice(0, h) : h === 5 ? C.concat(M) : h === 6 ? C.concat(S.slice(0, 2)) : h === 7 ? C.concat(S.slice(0, 2), M) : h === 8 ? C.concat(S) : C.concat(S, M);
}
function group(B, n, i) { // the stones connected with the one on i, and the open points next to them
  const N = near(n), c = B[i], s = [i], l = [], seen = {}; seen[i] = 1; for (let q = 0; q < s.length; q++) for (const j of N[s[q]]) { if (seen[j]) continue; if (B[j] === c) { seen[j] = 1; s.push(j); } else if (!B[j]) { seen[j] = 1; l.push(j); } } return { s, l };
}
function put(B, n, i, c) { // a stone of color c on i -> { B: the new board, took: the stones it captures }. null if it can't be there
  if (B[i]) return null; const R = B.slice(), took = []; R[i] = c; for (const j of near(n)[i]) if (R[j] === 3 - c) { const g = group(R, n, j); if (!g.l.length) for (const k of g.s) { R[k] = 0; took.push(k); } } if (!took.length && !group(R, n, i).l.length) return null; return { B: R, took };
}
// the whole game from its list of moves (-1: passed): the board, every position so far, how many stones each color has taken, whose move it is
function replay(n, h, M) {
  let B = Array(n * n).fill(0), c = 1; ahead(n, h).forEach(i => { B[i] = 1; }); if (h > 1) c = 2; const seen = new Set([B.join('')]), took = [0, 0, 0]; let last = []; for (const i of M) { last = []; if (i >= 0) { const r = put(B, n, i, c); if (!r) return null; B = r.B; took[c] += r.took.length; last = r.took; seen.add(B.join('')); } c = 3 - c; } return { B, seen, took, c, last };
}
function why(B, n, i, c, seen) { // why a stone can't go there: 'full', 'self' (no open point), 'ko' (the same board again). '' if it can
  if (B[i]) return 'full'; const r = put(B, n, i, c); return !r ? 'self' : seen && seen.has(r.B.join('')) ? 'ko' : '';
}
// who owns what. dead: stones that count as taken. -> own: 1, 2 or 0 (nobody's) for each point, s: stones, t: surrounded points (for [nobody, black, white])
function area(B, n, dead) {
  const N = near(n), R = B.slice(), own = R.map(() => 0), s = [0, 0, 0], t = [0, 0, 0], seen = {}; (dead || []).forEach(i => { R[i] = 0; });
  for (let i = 0; i < R.length; i++) { if (R[i]) { own[i] = R[i]; s[R[i]]++; continue; } if (seen[i]) continue; const q = [i]; let who = 0; seen[i] = 1; for (let k = 0; k < q.length; k++) for (const j of N[q[k]]) if (R[j]) who |= R[j]; else if (!seen[j]) { seen[j] = 1; q.push(j); } if (who === 3) who = 0; t[who] += q.length; q.forEach(j => { own[j] = who; }); }
  return { own, s, t };
}
// are all borders closed? -> how many points are left between two walls, nobody's so far. -1 if there's an open border, or hardly anything on the board yet
function closed(B, n) { const N = near(n), seen = {}; let b = 0, w = 0, mid = 0; for (let i = 0; i < B.length; i++) { if (B[i] === 1) b++; if (B[i] === 2) w++; if (B[i] || seen[i]) continue; const q = [i]; let who = 0; seen[i] = 1; for (let k = 0; k < q.length; k++) for (const j of N[q[k]]) if (B[j]) who |= B[j]; else if (!seen[j]) { seen[j] = 1; q.push(j); } if (who === 3) { if (q.length > 2) return -1; mid += q.length; } } return b >= n && w >= n ? mid : -1; }
  return { HMAX, KOMI, ahead, area, group, put, replay, why };
  })();
  M.go = (function () {
// Go for two, on 9 × 9, 13 × 13 or 19 × 19. The rules are in goban.js, which the phones have too. The table checks every stone, and at the end both have to agree which stones are lost.
// A computer's moves come from the phone of whoever plays against it (gobot.js), so the server never has to think: that phone sends them with as: 'bot'.
const { put, group, replay, why, area, KOMI, HMAX, ahead } = M.goban;
const DAY = 864e5, who = (S, k) => S.P.find(p => p.k === k), same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const touch = S => { S.D.n++; S.due = Date.now() + 7 * DAY; }, foe = (D, k) => k === D.b ? D.w : D.b, color = (D, k) => k === D.b ? 1 : 2;
const end = (S, win, how) => { S.D.how = how; S.D.stage = 'end'; S.D.turn = ''; S.win = win; S.phase = 'done'; S.due = Date.now() + 7 * DAY; S.seen = {}; };
function tally(D) { const a = area(D.B, D.z, D.dead || []); return { ...a, b: a.s[1] + a.t[1], w: a.s[2] + a.t[2] + D.komi }; }
function finish(S) { const D = S.D, t = tally(D); D.pts = { [D.b]: t.b, [D.w]: t.w }; for (const k in D.pts) who(S, k).w = D.pts[k]; end(S, t.b > t.w ? D.b : D.w, 'count'); }
function next(S) { S.D.turn = foe(S.D, S.D.turn); touch(S); }
function agree(S) { const D = S.D, b = S.P.find(p => p.in && p.bot); D.odd = false; if (b && D.ok[foe(D, b.k)]) { if (same(D.dead, D.guess || [])) D.ok[b.k] = 1; else { D.odd = true; D.ok = {}; } } if (D.ok[D.b] && D.ok[D.w]) finish(S); else touch(S); } // odd: the computer sees it differently

const go = {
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
  return { go };
  })();
  M.told = (function () {
// For a report: what a player has written and drawn at a table, so whoever reads the email can judge it. Only asked for by somebody who sits at the same table (party.js, saidBy()).
const PAL = ['#1d1d1f', '#d62e67', '#f28c28', '#ffc93c', '#2fae73', '#1d63c4', '#7738bd', '#8b4f1f', '#9aa5ab'], PAPER = '#fffdf7', SIZE = [7, 16, 32, 64], B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; // as in party/doodle.js
// a drawing from Doodle Post as a picture file
function svg(L) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="512" height="512"><rect width="1024" height="1024" fill="' + PAPER + '"/>' + L.map(s => {
    const n = i => B64.indexOf(s[i]) * 64 + B64.indexOf(s[i + 1]), P = []; for (let i = 2; i + 3 < s.length; i += 4) P.push(n(i) + ' ' + n(i + 2)); if (!P.length) return '';
    return '<path fill="none" stroke="' + (s[0] === '9' ? PAPER : PAL[+s[0]] || PAL[0]) + '" stroke-width="' + (SIZE[+s[1]] || 16) + '" stroke-linecap="round" stroke-linejoin="round" d="M' + P[0] + 'L' + (P.length > 1 ? P.slice(1) : P).join(' ') + '"/>';
  }).join('') + '</svg>';
}
function told(S, k) { // -> { words: [...], art: [svg, ...] }, the newest last
  const D = S.D || {}, words = [], art = [];
  if (S.g === 'cafe') for (const c of D.log || []) if (c.k === k) words.push(c.w);
  if (S.g === 'lid') for (const c of D.log || []) if (c.k === k) words.push(c.t);
  if (S.g === 'crumb') { for (const q of D.past || []) for (const o of q.O) if (o.by.includes(k)) words.push(o.t); const w = (D.W || {})[k]; if (w && w.t) words.push(w.t); }
  if (S.g === 'doodle') for (const R of [...(D.past || []), D.A || {}]) { if (R[k] && R[k].L.length) art.push(svg(R[k].L)); for (const q in R) words.push(...((R[q].G[k] || {}).t || [])); }
  return { words: words.slice(-20), art: art.slice(-3) };
}
  return { told };
  })();
  M.party = (function () {
// Games for a few people at once, one of these per table: the shared crossword, Sachertorte Stack, Ankeruhr Says, Spot the Difference and Wing by Wing (and, in their own files, Café Spies, Harbor & Hearth, Splash Brigade, Lemonade Lane, Doodle Post, Double Solitaire, Nertz, Crawly Sixes and Go).
// The table is the referee: it keeps the clock, whose turn it is and who was first. Phones show it and send what their player does.
const { moth } = M.moth;
const { Names } = M.rude;
const { newBot, human, aim, slip, look, rnd } = M.bots;
const { splash } = M.splash;
const { cake } = M.cake;
const { lid } = M.lid;
const { hatch } = M.hatch;
const { crumb } = M.crumb;
const { cafe } = M.spies;
const { harbor } = M.harbor;
const { lane } = M.lane;
const { doodle } = M.doodle;
const { sol } = M.sol;
const { heist } = M.heist;
const { nertz } = M.nertz;
const { crawl } = M.crawl;
const { go } = M.go;
const { told } = M.told;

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
const W = 360, BASE = 200;
function layerX(D, now) { // where the moving layer is: back and forth, a little beyond both edges
  const w = D.L[D.L.length - 1].w, lo = -.4 * w, len = W - .2 * w, v = Math.min(330, 114 + D.L.length * 4.3) / 1000, s = Math.max(0, now - D.t0) * v % (2 * len); const x = lo + (s < len ? s : 2 * len - s); return D.L.length % 2 ? x : W - w - x;
}
function drop(D, x) { // -> what happened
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
const gap = n => Math.max(280, 660 - n * 28), FIRST = 1400;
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
const FL = { BX: 100, R: 11, V: 150, X0: 420, SP: 210, PW: 62, GROUND: 540, STALE: 3000, MAXT: 9e5 };
const flapPassed = (D, t) => Math.max(0, Math.floor((FL.V * Math.max(0, t - D.t0) / 1000 + FL.BX - FL.R - FL.X0 - FL.PW) / FL.SP) + 1); // gates behind the bird at moment t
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
const GAMES = {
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

class Party extends DurableObject {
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
  return { GAMES, Party };
  })();
  function table(kind, code) {
    var id = kind + '.' + code; if (all[id]) return all[id];
    var kv = read(id), socks = new Set(), timer = null, obj, ctx = {
      storage: { kv: { get: function (k) { return copy(kv[k]); }, put: function (k, v) { kv[k] = copy(v); write(id, kv); }, delete: function (k) { delete kv[k]; write(id, kv); } }, deleteAll: async function () { kv = {}; clearTimeout(timer); write(id, null); delete all[id]; },
        getAlarm: async function () { return null; }, setAlarm: async function (t) { clearTimeout(timer); timer = setTimeout(function () { obj.alarm(); }, Math.max(0, Math.min(2e9, t - Date.now()))); } },
      acceptWebSocket: function (ws, tags) { ws.tags = tags || []; ws.home = socks; socks.add(ws); }, getWebSockets: function (t) { return Array.from(socks).filter(function (w) { return !t || w.tags.indexOf(t) >= 0; }); }, setWebSocketAutoResponse: function () {}, waitUntil: function () {}
    };
    obj = new (kind === 'race' ? M.race.Race : M.party.Party)(ctx, env); return all[id] = obj;
  }
  // games that wait for you: the crossword, Picnic Heist, Lemonade Lane, Crumb of Truth
  function waits(S) { var G = S && M.party.GAMES[S.g]; return !!G && S.phase === 'play' && !!(G.stay || G.keep); }
  A.local = {
    // like new WebSocket(...), but to the referee in this phone. g: the game, for a new table
    open: function (kind, me, code, g) {
      var line = { readyState: 0, onopen: null, onmessage: null, onclose: null }, ws = new Sock(line), obj = table(kind, code);
      line.send = function (m) { setTimeout(function () { if (ws.readyState === 1) obj.webSocketMessage(ws, m); }, 0); };
      line.close = function (c) { if (line.readyState > 1) return; line.readyState = 3; setTimeout(function () { if (ws.home) ws.home.delete(ws); if (ws.readyState !== 1) return; ws.readyState = 3; obj.webSocketClose(ws, c || 1000); }, 0); };
      pair = ws; obj.fetch({ url: 'http://local/' + kind + '?c=' + code + (g ? '&new=1&g=' + g : '') + '&r=99&app=tiny', headers: { get: function (h) { return h === 'x-player' ? me : null; } } }).then(function () { if (ws.readyState !== 1) return; line.readyState = 1; if (line.onopen) line.onopen(); }); return line;
    },
    has: function (code) { return !!all['party.' + code]; },
    drop: function (code) { var o = all['party.' + code]; if (!o) return; o.S = null; o.ctx.storage.deleteAll(); note(code, null); },
    // when the app starts: bring back the games that wait, tidy up the rest
    boot: function (f) {
      note = f; var L = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(KEY) === 0) L.push(k.slice(KEY.length)); }
      L.map(function (id) { return [id, read(id).S]; }).sort(function (a, b) { return ((b[1] || {}).due || 0) - ((a[1] || {}).due || 0); }).forEach(function (x, n) {
        if (n > 7 || x[0].indexOf('party.') || !waits(x[1])) return write(x[0], null); var o = table('party', x[0].slice(6)); o.S.P.forEach(function (p) { if (!p.bot) p.on = false; }); if (M.party.GAMES[o.S.g].pending && M.party.GAMES[o.S.g].pending(o.S)) o.save(); o.list();
      });
    }
  };
})();
