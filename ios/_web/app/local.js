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
  var env = { GROUP: { idFromName: function (n) { return n; }, get: function () { return { note: async function (t, o) { var m = /^party\/(.+)$/.exec(t); if (m) note(m[1], copy(o)); }, sits: async function () { return true; }, nudge: async function () {}, together: async function () {} }; } } };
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
    if (!(await this.env.GROUP.get(this.env.GROUP.idFromName('main')).sits(k, this.S ? this.S.P.filter(human).map(p => p.k).filter(x => x !== k) : []))) return no(4004, 'gone'); // locked out, or somebody here has hidden them
    if (!this.S && u.searchParams.get('new') !== '1') return no(4004, 'gone'); // closed while we were asking
    if (!this.S) this.S = { code, phase: 'lobby', lv: 0, t0: 0, due: Date.now() + RULES.empty, sq: {}, dry: 0, P: [], res: null, win: '' };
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
// Lemonade Lane, a short game of buying little shops and trading them. 16 spaces in a loop around the park, 12 shops in 4 colors, one die.
// A fixed number of rounds, so it never drags on: then whoever is worth the most wins. The table rolls, moves, charges and checks every buy and trade.
// The board and the prices are also in party/lane.js (LN): a test compares the two
const DAY = 864e5, rnd = n => Math.random() * n | 0, mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// spaces: 0 Sunrise (pass it for 3 coins), 4 Lucky Lemon (a card), 8 Picnic (a rest), 12 Block Party (everyone gives you a coin); the rest are shops, 3 of each color in a row
const LN = { SPACES: 16, START: 15, PAY: 3, PRICE: [3, 4, 5, 6], RENT: [[1, 2, 5], [1, 3, 6], [2, 4, 8], [2, 5, 10]], ROUNDS: { short: 8, mid: 12, long: 16 }, WAIT: 9e4, CARDS: 10 };
const color = i => i % 4 ? (i / 4 | 0) : -1, street = c => [c * 4 + 1, c * 4 + 2, c * 4 + 3], price = i => LN.PRICE[color(i)];
const who = (S, k) => S.P.find(p => p.k === k), inn = S => S.P.filter(p => p.in), human = p => p && !p.bot;
const mine = (D, k) => Object.keys(D.own).filter(i => D.own[i] === k).map(Number), whole = (D, k, c) => street(c).every(i => D.own[i] === k);
function rent(D, i) { const c = color(i), k = D.own[i], R = LN.RENT[c]; return !whole(D, k, c) ? R[0] : D.up[i] ? R[2] : R[1]; }
const worth = (D, k) => D.coin[k] + mine(D, k).reduce((a, i) => a + price(i) * (D.up[i] ? 2 : 1), 0);
const note = (D, e) => { D.ev = { ...e, a: D.a, id: (D.ev ? D.ev.id : 0) + 1 }; D.log.push(D.ev); if (D.log.length > 12) D.log.shift(); };
function pending(S) { // a computer is about to do something
  if (S.phase !== 'play') return false; const o = S.D.offer; if (o) return !!(who(S, o.to) || {}).bot || !!(who(S, o.k) || {}).bot; return !!(who(S, S.D.turn) || {}).bot;
}
const touch = (S, ms) => { S.due = Date.now() + (pending(S) ? ms || 1100 : 3 * DAY); };

// ---- money. Short of coins: the bank buys back upgrades, then shops, for half. Still short: out of the game, and the shops go back on sale
function sell(S, k, need) {
  const D = S.D;
  while (D.coin[k] < need) {
    const M = mine(D, k).sort((a, b) => price(a) - price(b)), u = M.find(i => D.up[i]), i = u !== undefined ? u : M.filter(j => !whole(D, k, color(j))).concat(M)[0]; if (i === undefined) return;
    const c = Math.ceil(price(i) / 2); if (u !== undefined) delete D.up[i]; else delete D.own[i]; D.coin[k] += c; note(D, { t: 'sell', k, i, c, up: u !== undefined ? 1 : 0 });
  }
}
function charge(S, k, n, to) { // k pays n coins, to the bank or to player 'to'
  const D = S.D; if (n <= 0) return 0; sell(S, k, n); const paid = Math.min(n, D.coin[k]); D.coin[k] -= paid; if (to) D.coin[to] += paid;
  if (paid < n) { const p = who(S, k); p.in = false; for (const i of mine(D, k)) { delete D.own[i]; delete D.up[i]; } note(D, { t: 'out', k }); }
  return paid;
}
const others = (S, k) => inn(S).filter(p => p.k !== k).map(p => p.k);
function everyone(S, k) { let n = 0; for (const q of others(S, k)) n += charge(S, q, 1, k); return n; } // everyone gives k a coin
function move(S, k, n) { const D = S.D, from = D.pos[k], to = (from + n) % LN.SPACES; D.pos[k] = to; if (from + n >= LN.SPACES) { D.coin[k] += LN.PAY; return LN.PAY; } return 0; }
function land(S, k) {
  const D = S.D, i = D.pos[k], c = color(i);
  if (c >= 0) { const o = D.own[i]; if (o === undefined) D.buy = i; else if (o !== k) { const r = rent(D, i), paid = charge(S, k, r, o); note(D, { t: 'rent', k, to: o, i, c: paid }); } return; }
  if (i === 4) return card(S, k); if (i === 8) return note(D, { t: 'picnic', k }); if (i === 12) { const n = everyone(S, k); return note(D, { t: 'party', k, c: n }); }
}
// the Lucky Lemon cards; their words are in party/lane.js
function card(S, k) {
  const D = S.D, c = rnd(LN.CARDS); note(D, { t: 'card', k, c });
  if (c === 0) D.coin[k] += 3; else if (c === 1) charge(S, k, 2); else if (c === 2) D.coin[k] += 2; else if (c === 3) charge(S, k, 1); else if (c === 7) D.coin[k] += 1;
  else if (c === 6) everyone(S, k); else if (c === 8) charge(S, k, mine(D, k).length);
  else { const pay = c === 4 ? move(S, k, 3) : move(S, k, ((c === 5 ? 0 : 8) - D.pos[k] + LN.SPACES) % LN.SPACES || LN.SPACES); note(D, { t: 'hop', k, i: D.pos[k], pay }); land(S, k); }
}
function roll(S) {
  const D = S.D, k = D.turn, d = rnd(6) + 1; D.a++; D.n++; D.tried = false; const pay = move(S, k, d); note(D, { t: 'roll', k, d, i: D.pos[k], pay }); D.stage = 'act'; land(S, k);
  if (!over(S) && !who(S, k).in) return end(S); touch(S, 1900);
}
function over(S) { // one player left, or only computers: the end
  const A = inn(S); if (A.length > 1 && (A.some(human) || !S.P.some(human))) return false; finish(S); return true;
}
function finish(S) {
  const D = S.D, c = p => p.in ? D.coin[p.k] : -1; D.offer = null; for (const p of S.P) p.w = p.in ? worth(D, p.k) : 0; const P = S.P.slice().sort((a, b) => b.w - a.w || c(b) - c(a)); // the same worth: more coins wins
  S.win = P[0] && (!P[1] || P[0].w > P[1].w || c(P[0]) > c(P[1])) ? P[0].k : ''; S.phase = 'done'; S.due = Date.now() + 6e5;
}
function end(S) {
  const D = S.D, L = D.order, i = L.indexOf(D.turn); D.offer = null; D.buy = -1; D.a++; D.n++; D.stage = 'roll';
  for (let j = 1; j <= L.length; j++) { if (i + j === L.length) D.round++; const p = who(S, L[(i + j) % L.length]); if (p && p.in) { D.turn = p.k; break; } } // back at the first player: a new round
  if (D.round > D.rounds) return finish(S); touch(S);
}
function buy(S, k) { const D = S.D, i = D.buy; if (i < 0 || D.own[i] !== undefined || D.coin[k] < price(i)) return false; D.coin[k] -= price(i); D.own[i] = k; D.buy = -1; D.a++; note(D, { t: 'buy', k, i }); touch(S, 1300); return true; }
function upgrade(S, k, i) { const D = S.D; if (color(i) < 0 || D.own[i] !== k || D.up[i] || !whole(D, k, color(i)) || D.coin[k] < price(i)) return false; D.coin[k] -= price(i); D.up[i] = 1; D.a++; note(D, { t: 'up', k, i }); touch(S, 1300); return true; }
// a trade between whose turn it is (k) and one other player (to): shops and coins both ways
function fair(S, o) {
  const D = S.D, a = o.k, b = o.to, ok = (L, k) => Array.isArray(L) && L.length <= 12 && new Set(L).size === L.length && L.every(i => Number.isInteger(i) && D.own[i] === k);
  return ok(o.gs, a) && ok(o.ws, b) && Number.isInteger(o.gc) && Number.isInteger(o.wc) && o.gc >= 0 && o.wc >= 0 && o.gc <= D.coin[a] && o.wc <= D.coin[b] && o.gs.length + o.ws.length > 0;
}
function swap(S) {
  const D = S.D, o = D.offer; if (!fair(S, o)) { D.offer = null; touch(S); return true; }
  for (const i of o.gs) D.own[i] = o.to; for (const i of o.ws) D.own[i] = o.k; D.coin[o.k] += o.wc - o.gc; D.coin[o.to] += o.gc - o.wc; D.offer = null; D.a++; note(D, { t: 'swap', k: o.k, to: o.to, gs: o.gs, ws: o.ws, gc: o.gc, wc: o.wc }); touch(S); return true;
}
function refuse(S, back) { const D = S.D, o = D.offer; D.offer = null; D.a++; note(D, { t: back ? 'back' : 'no', k: o.k, to: o.to }); touch(S); return true; }

// ---- computer players: level 0 to 2
const KEEP = [0, 2, 1], owns = (D, k, c) => street(c).filter(i => D.own[i] === k).length;
function wants(D, k, lv, i) { // does computer k buy the shop at i?
  const c = color(i), left = D.coin[k] - price(i); if (left < 0) return false; if (!lv) return Math.random() < .7;
  return left >= KEEP[lv] || owns(D, k, c) === 2 || lv === 2 && street(c).some(j => D.own[j] !== undefined && D.own[j] !== k && owns(D, D.own[j], c) === 2) && left >= 0;
}
const toGrow = (D, k, lv) => { if (!lv && Math.random() < .5) return -1; const L = mine(D, k).filter(i => !D.up[i] && whole(D, k, color(i)) && D.coin[k] - price(i) >= KEEP[lv]).sort((a, b) => price(b) - price(a)); return L.length ? L[0] : -1; };
function shopValue(D, k, i, gain) { // what shop i is worth to k, getting it (gain) or giving it away
  const c = color(i), n = owns(D, k, c), base = price(i) * (D.up[i] ? 2 : 1); return gain ? base + (n === 2 ? 5 : n === 1 ? 1 : 0) : base + (n === 3 ? 6 : n === 2 ? 1 : 0);
}
function answer(D, k, lv, o) { // does computer k (o.to) take the offer?
  if (o.wc > D.coin[k]) return false; const get = o.gc + o.gs.reduce((a, i) => a + (lv ? shopValue(D, k, i, true) : price(i)), 0), give = o.wc + o.ws.reduce((a, i) => a + (lv ? shopValue(D, k, i, false) : price(i)), 0);
  const helps = lv ? o.ws.reduce((a, i) => a + (owns(D, o.k, color(i)) === 2 ? lv + 1 : 0), 0) : 0; // careful about handing someone their whole color
  return get - give - helps >= [0, 0, 1][lv];
}
function propose(S, k, lv) { // a computer with 2 of a color offers coins for the third
  const D = S.D;
  for (let c = 3; c >= 0; c--) {
    if (owns(D, k, c) !== 2) continue; const i = street(c).find(j => D.own[j] !== k && D.own[j] !== undefined); if (i === undefined) continue; const q = who(S, D.own[i]); if (!q || !q.in || (human(q) && !q.on)) continue;
    const gc = price(i) + lv + 2; if (D.coin[k] - gc < 1) continue; D.offer = { k, to: q.k, gs: [], ws: [i], gc, wc: 0, id: Date.now() }; D.a++; touch(S, human(q) ? LN.WAIT : 1500); return true;
  }
  return false;
}
function botAct(S) {
  const D = S.D, o = D.offer;
  if (o) { const q = who(S, o.to); if (q && q.bot) return answer(D, q.k, q.bot - 1, o) ? swap(S) : refuse(S); if (Date.now() >= o.id + LN.WAIT - 50) return refuse(S, true); S.due = o.id + LN.WAIT; return; }
  const p = who(S, D.turn); if (!p || !p.bot) return touch(S); const k = p.k, lv = p.bot - 1;
  if (D.stage === 'roll') { const g = lv ? toGrow(D, k, lv) : -1; if (g >= 0) return void upgrade(S, k, g); return roll(S); }
  if (D.buy >= 0 && wants(D, k, lv, D.buy)) return void buy(S, k); D.buy = -1;
  if (lv && !D.tried) { D.tried = true; if (propose(S, k, lv)) return; } const g = toGrow(D, k, lv); if (g >= 0) return void upgrade(S, k, g); end(S);
}

const lane = {
  stay: true, bots: true, max: 4, pending,
  start(S, o) {
    const P = S.P; if (P.length < 2 || P.length > 4) return false; const order = mix(P.map(p => p.k)); for (const p of P) { p.in = true; p.w = 0; }
    S.D = { order, turn: order[0], pos: Object.fromEntries(order.map(k => [k, 0])), coin: Object.fromEntries(order.map(k => [k, LN.START])), own: {}, up: {}, stage: 'roll', buy: -1, round: 1, rounds: LN.ROUNDS[o] || LN.ROUNDS.mid, n: 1, a: 1, offer: null, ev: null, log: [], tried: false };
    S.phase = 'play'; touch(S, 1800);
  },
  up: S => S.phase !== 'play' ? [] : S.D.offer ? [S.D.offer.to] : [S.D.turn],
  due(S) { if (pending(S)) botAct(S); else touch(S); },
  msg(S, p, m) {
    const D = S.D, k = p.k, my = D.turn === k, num = (x, a, b) => Number.isInteger(x) && x >= a && x <= b; if (S.phase !== 'play') return;
    if (m.op === 'pass') { const q = who(S, D.turn); if (!p.in || m.n !== D.n || q.on || q.bot) return; end(S); return true; } // whose turn it is isn't here
    if (!p.in) return;
    if (m.op === 'yes' || m.op === 'no') { if (!D.offer || D.offer.to !== k || m.id !== D.offer.id) return; return m.op === 'no' ? refuse(S) : swap(S); }
    if (!my) return;
    if (m.op === 'cancel') { if (!D.offer) return; return refuse(S, true); }
    if (D.offer || m.n !== D.n) return;
    if (m.op === 'roll') { if (D.stage !== 'roll') return; roll(S); return true; }
    if (m.op === 'up') return num(m.i, 0, 15) && upgrade(S, k, m.i);
    if (m.op === 'offer') { const q = who(S, m.to), o = { k, to: m.to, gs: m.gs, ws: m.ws, gc: m.gc, wc: m.wc, id: Date.now() }; if (!q || !q.in || q.k === k || !fair(S, o)) return; D.offer = o; D.a++; touch(S, 1500); return true; }
    if (D.stage !== 'act') return;
    if (m.op === 'buy') return buy(S, k);
    if (m.op === 'end') { end(S); return true; }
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
  return { sol };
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
  M.party = (function () {
// Games for a few people at once, one of these per table: the shared crossword, Sachertorte Stack, Ankeruhr Says, Spot the Difference and Flock Party (and, in their own files, Café Spies, Harbor & Hearth, Splash Brigade, Lemonade Lane, Doodle Post and Double Solitaire).
// The table is the referee: it keeps the clock, whose turn it is and who was first. Phones show it and send what their player does.
const { moth } = M.moth;
const { Names } = M.rude;
const { newBot, human, aim, slip, look, rnd } = M.bots;
const { splash } = M.splash;
const { cake } = M.cake;
const { hatch } = M.hatch;
const { cafe } = M.spies;
const { harbor } = M.harbor;
const { lane } = M.lane;
const { doodle } = M.doodle;
const { sol } = M.sol;
const { heist } = M.heist;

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

// ---- Flock Party: everybody flies the same course at the same moment, so all the birds are side by side. Each phone flies its own bird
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
  cafe, harbor, lane, doodle, sol, heist, hatch, // stay: a game that is under way waits for its players for 3 days. max: seats, if fewer than 8. pending: a computer has to do something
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
  splash // one team, and nobody can do it alone. enough: a phone is gone, back: somebody is here (again)
};

class Party extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage.kv; this.S = this.kv.get('S') || null; this.rate = new WeakMap(); this.run(); }
  run() { // a game in which things move by themselves: ten times a second, as long as it says so
    const S = this.S, G = S && GAMES[S.g]; if (this.timer || !G || !G.tick || S.phase !== 'play' || !G.busy(S)) return;
    this.timer = setTimeout(() => { this.timer = null; if (this.S === S && S.phase === 'play' && G.tick(S, this.api()) === true) this.push(); else this.run(); }, 100);
  }
  free() { const used = this.S.P.map(x => x.c); let c = 0; while (used.includes(c)) c++; return c; } // a color nobody has
  save() { this.kv.put('S', this.S); this.ctx.storage.setAlarm(this.S.due); }
  tell(o, not) { const m = JSON.stringify(o); for (const ws of this.ctx.getWebSockets()) if (ws !== not && ws.deserializeAttachment()) try { ws.send(m); } catch (e) {} }
  // everybody who did something here in the last hours has played together today. Told once per hour and group
  async mates(L, sat) {
    L = L.filter(p => p && human(p)); if (L.length < 2) return; const now = Date.now(), key = L.map(p => p.k).sort().join() + (sat ? ' sat' : ''); if (this.mk === key && now - this.mt < 36e5) return; this.mk = key; this.mt = now;
    await this.env.GROUP.get(this.env.GROUP.idFromName('main')).together(L.map(p => [p.k, p.name, p.a]), now, !!sat);
  }
  did(p) { const S = this.S, now = Date.now(); if (S.phase !== 'play') return; S.act = S.act || {}; S.act[p.k] = now; return this.mates(S.P.filter(x => now - (S.act[x.k] || 0) < 12 * 36e5)); }
  push() {
    this.save(); this.run(); const V = GAMES[this.S.g].view; if (!V) this.tell({ op: 's', S: this.S, now: Date.now() });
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
    const v = S.phase === 'over' ? null : S.phase === 'lobby' ? on.length ? { g: S.g, phase: 'lobby', seats: seats(on) } : null : G.keep && S.phase === 'play' && !(S.D.solved && !on.length) ? { g: S.g, phase: 'play', id: S.D.id, pct: Math.floor(S.D.pct / 10) * 10, solved: S.D.solved ? 1 : 0, seats: seats(S.P.filter(p => !p.left || wrote(S, p.k))) } : G.stay && S.phase === 'play' ? { g: S.g, phase: 'play', up: G.up(S), seats: seats(S.P.filter(p => p.in)) } : null;
    const key = v && JSON.stringify(v); if (key === this.told) return; this.told = key; await this.env.GROUP.get(this.env.GROUP.idFromName('main')).note('party/' + S.code, v && { ...v, ...(S.f ? { f: 1 } : {}), code: S.code, ts: Date.now() });
  }
  async fetch(req) {
    const k = req.headers.get('x-player'), u = new URL(req.url), code = u.searchParams.get('c'), g = u.searchParams.get('g'), [client, server] = Object.values(new WebSocketPair()), res = () => new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'hc' } });
    const no = (c, why) => { server.accept(); server.close(c, why); return res(); };
    if (!this.S && (u.searchParams.get('new') !== '1' || !Object.hasOwn(GAMES, g))) return no(4004, 'gone');
    if (!(await this.env.GROUP.get(this.env.GROUP.idFromName('main')).sits(k, this.S ? this.S.P.filter(human).map(p => p.k).filter(x => x !== k) : []))) return no(4004, 'gone'); // locked out, or somebody here has hidden them
    if (!this.S && u.searchParams.get('new') !== '1') return no(4004, 'gone'); // closed while we were asking
    if (!this.S) this.S = { code, g, phase: 'lobby', due: Date.now() + EMPTY, P: [], D: {}, win: '' };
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
    if (left) { p.left = true; if (S.phase === 'play' && !G.keep && p.in) { p.in = false; if (G.left) G.left(S, k); } else if (S.phase !== 'play') S.P = S.P.filter(x => x !== p); }
    if (G.turns) enough(S); else if (G.enough) G.enough(S);
    if (!S.P.some(x => x.on && human(x))) { const none = S.P.every(x => x.left || x.bot); if (S.phase === 'lobby') S.due = Date.now() + (none ? 0 : INVITED); else if (S.phase !== 'play') S.due = Math.min(S.due, Date.now() + (none ? 0 : EMPTY)); else if (!G.keep) { if (none) S.due = Date.now(), S.phase = 'done'; } else if (none && !Object.keys(S.D.C).length) S.due = Date.now(); else if (S.D.solved) S.due = Date.now() + DAY; }
    return this.push();
  }
  async webSocketClose(ws, code) { const a = ws.deserializeAttachment(); try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {} if (a) { ws.serializeAttachment(null); await this.gone(a.k, false); } }
  async webSocketError(ws) { const a = ws.deserializeAttachment(); if (a) { ws.serializeAttachment(null); await this.gone(a.k, false); } }
  async alarm() {
    const S = this.S; if (!S) return; if (Date.now() < S.due - 20) return this.ctx.storage.setAlarm(S.due); const G = GAMES[S.g];
    if (S.phase === 'play' && !G.keep && (!G.stay || G.pending && G.pending(S))) { if (S.D.ask) best(S); else if (G.due(S, this.api()) === false) return; return this.push(); }
    if (S.P.some(p => p.on && human(p))) { S.due = Date.now() + (S.phase === 'play' ? (G.keep ? 30 : 3) * DAY : EMPTY); return this.save(); }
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
  // games that wait for you: the crossword, Picnic Heist, Lemonade Lane
  function waits(S) { var G = S && M.party.GAMES[S.g]; return !!G && S.phase === 'play' && !!(G.stay || G.keep); }
  A.local = {
    // like new WebSocket(...), but to the referee in this phone. g: the game, for a new table
    open: function (kind, me, code, g) {
      var line = { readyState: 0, onopen: null, onmessage: null, onclose: null }, ws = new Sock(line), obj = table(kind, code);
      line.send = function (m) { setTimeout(function () { if (ws.readyState === 1) obj.webSocketMessage(ws, m); }, 0); };
      line.close = function (c) { if (line.readyState > 1) return; line.readyState = 3; setTimeout(function () { if (ws.home) ws.home.delete(ws); if (ws.readyState !== 1) return; ws.readyState = 3; obj.webSocketClose(ws, c || 1000); }, 0); };
      pair = ws; obj.fetch({ url: 'http://local/' + kind + '?c=' + code + (g ? '&new=1&g=' + g : ''), headers: { get: function (h) { return h === 'x-player' ? me : null; } } }).then(function () { if (ws.readyState !== 1) return; line.readyState = 1; if (line.onopen) line.onopen(); }); return line;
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
