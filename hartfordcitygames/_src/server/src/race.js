// Tram Dash races: one of these per race, and it is the referee. Phones steer their own character and tell the others where it hopped;
// the clock, who got a square first, who is out and who has won are all decided here.
import { DurableObject } from 'cloudflare:workers';
import { Names } from './rude.js';
import { newBot, human, racer, drive, mulOf, STARTS } from './bots.js';

export const RULES = { players: 8, squares: 5, ready: 4000, level: 60000, gap: 5000, empty: 600000, burst: 130 };
const COLS = 9, clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);

// who goes on after a level? Fewest squares are out, unless everybody left has the same. A phone that is gone at the end of a level is out too
export function judge(P, sq) {
  const act = P.filter(p => p.in), has = k => Object.values(sq).filter(x => x === k).length, n = act.map(p => has(p.k)), min = Math.min(...n), level = n.every(x => x === min);
  const out = act.filter((p, i) => !p.on || (!level && n[i] === min)).map(p => p.k); return { out, tie: level && !out.length, left: act.filter(p => !out.includes(p.k)).map(p => p.k) };
}

export class Race extends DurableObject {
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
