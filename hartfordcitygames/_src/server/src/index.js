// HC Games server: guests, live tables and win totals.
// A guest is a random id plus a secret kept on the phone, made without asking. Only a hash of the secret is stored here.
// Everybody plays in one shared space ("main"), like before: people with a family link see each other's tables, others join with a code.
import { DurableObject } from 'cloudflare:workers';
export { Race } from './race.js'; // Tram Dash
export { Party } from './party.js'; // the other beta games

const DAY = 864e5, LIMITS = { message: 100000, burst: 80, tokens: 10, sockets: 5, kept: 5000 };
const FAM = ['mom', 'anthony', 'heidi', 'satia', 'ayman', 'lena', 'kim'], okPlayer = k => typeof k === 'string' && (FAM.includes(k) || /^g-[a-z]+-[a-z0-9]{4,8}$/.test(k));
const rnd = (n, abc = 'abcdefghijklmnopqrstuvwxyz0123456789') => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 256 - 256 % abc.length && s.length < n) s += abc[b % abc.length]; return s; };
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
class Bad extends Error { constructor(status, msg) { super(msg); this.status = status; } }

// ---------------------------------------------------------------- one per guest
export class Account extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage.kv; }
  async create(id, k) { if (this.kv.get('me')) throw new Error('taken'); this.kv.put('me', { id, k, made: Date.now() }); return this.token(); }
  async token() { const s = rnd(40), all = this.kv.get('tokens') || []; all.push({ h: await sha(s), ts: Date.now() }); this.kv.put('tokens', all.slice(-LIMITS.tokens)); return this.kv.get('me').id + '.' + s; }
  async check(secret) { const h = await sha(secret), me = this.kv.get('me'); return me && me.k && (this.kv.get('tokens') || []).some(t => t.h === h) ? me : null; }
  async wipe() { await this.ctx.storage.deleteAll(); }
}
// kept for sign-in codes by email, which come next
export class Code extends DurableObject { async alarm() { await this.ctx.storage.deleteAll(); } }

// ---------------------------------------------------------------- the shared space
export class Group extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.rate = new WeakMap();
    this.sql.exec('CREATE TABLE IF NOT EXISTS kept (t TEXT PRIMARY KEY, v TEXT, ts INTEGER)');
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  rows(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  // live connection. The Worker has already checked who this is
  async fetch(req) {
    const id = req.headers.get('x-id'), k = req.headers.get('x-player'), [client, server] = Object.values(new WebSocketPair()), old = this.ctx.getWebSockets(id); if (old.length >= LIMITS.sockets) old[0].close(4000, 'too many');
    this.ctx.acceptWebSocket(server, [id]); server.serializeAttachment({ id, k, subs: [] }); server.send(JSON.stringify({ op: 'hi', k }));
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + DAY);
    return new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'hc' } });
  }
  may(a, t, o) { // what this player may write
    const m = /^(t|open|live|wins)\/([\w-]{1,24})$/.exec(t); if (!m) return false;
    if (m[1] === 'wins') return m[2] === a.k && FAM.includes(a.k) && o !== null; if (!/^[A-Z]{4}$/.test(m[2])) return false;
    if (m[1] === 'live') return !!o && o.k === a.k;
    const now = this.rows('SELECT v FROM kept WHERE t=?', 't/' + m[2])[0], cur = now && JSON.parse(now.v), seated = S => !!S && Array.isArray(S.seats) && S.seats.some(s => s && s.k === a.k);
    if (m[1] === 'open') return !cur || seated(cur) || seated({ seats: ((o && o.seats) || []).map(s => ({ k: s && s[0] })) });
    if (o === null) return !cur || seated(cur);
    if (typeof o !== 'object' || typeof o.code !== 'string' || o.code.slice(0, 4) !== m[2] || !Array.isArray(o.seats) || o.seats.length > 6 || !o.seats.every(s => s && (s.ai || okPlayer(s.k)))) return false;
    return cur && cur.code === o.code ? seated(cur) || seated(o) && cur.phase === 'lobby' : seated(o);
  }
  // an older copy of a game must not replace a newer one
  older(a, b) { if (!a || a.code !== b.code) return false; for (const f of ['g', 'hole']) if ((a[f] || 0) !== (b[f] || 0)) return (b[f] || 0) < (a[f] || 0); return a.phase === b.phase && (b.n || 0) < (a.n || 0); }
  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > LIMITS.message) return ws.close(1009, 'too big');
    const r = this.rate.get(ws) || { n: 0, t: 0 }, now = Date.now(); if (now - r.t > 10000) { r.t = now; r.n = 0; } this.rate.set(ws, r); if (++r.n > LIMITS.burst) return ws.close(4008, 'too fast');
    let m; try { m = JSON.parse(msg); } catch (e) { return; } const a = ws.deserializeAttachment(); if (!a) return; if (!m || typeof m.t !== 'string' || m.t.length > 40) return;
    if (m.op === 'sub') { if (!/^(t|open|live|wins|race|party)\/(\+|[\w-]{1,24})$/.test(m.t) || (a.subs.length >= 20 && !a.subs.includes(m.t))) return; if (!a.subs.includes(m.t)) { a.subs.push(m.t); ws.serializeAttachment(a); }
      const all = m.t.endsWith('/+') ? this.rows('SELECT t,v FROM kept WHERE substr(t,1,?)=?', m.t.length - 1, m.t.slice(0, -1)) : this.rows('SELECT t,v FROM kept WHERE t=?', m.t); for (const x of all) ws.send('{"op":"msg","t":' + JSON.stringify(x.t) + ',"o":' + x.v + '}'); return; }
    if (m.op === 'off') { a.subs = a.subs.filter(t => t !== m.t); return ws.serializeAttachment(a); }
    if (m.op !== 'pub') return; const o = m.o === undefined ? null : m.o; if (!this.may(a, m.t, o)) return ws.send(JSON.stringify({ op: 'no', t: m.t }));
    if (m.r) { if (o !== null && this.rows('SELECT count(*) n FROM kept')[0].n >= LIMITS.kept) return; if (o === null) this.sql.exec('DELETE FROM kept WHERE t=?', m.t); else { const cur = m.t.startsWith('t/') && this.rows('SELECT v FROM kept WHERE t=?', m.t)[0]; if (!cur || !this.older(JSON.parse(cur.v), o)) this.sql.exec('INSERT OR REPLACE INTO kept VALUES (?,?,?)', m.t, JSON.stringify(o), now); } }
    const out = JSON.stringify({ op: 'msg', t: m.t, o }), star = m.t.replace(/\/.*/, '/+'); for (const s of this.ctx.getWebSockets()) { const b = s.deserializeAttachment(); if (b && (b.subs.includes(m.t) || b.subs.includes(star))) try { s.send(out); } catch (e) {} }
  }
  // races that wait for players, told by the race itself. Phones can only read these
  note(t, o) {
    if (o === null) this.sql.exec('DELETE FROM kept WHERE t=?', t); else this.sql.exec('INSERT OR REPLACE INTO kept VALUES (?,?,?)', t, JSON.stringify(o), Date.now());
    const out = JSON.stringify({ op: 'msg', t, o }); for (const s of this.ctx.getWebSockets()) { const b = s.deserializeAttachment(); if (b && b.subs.includes(t.replace(/\/.*/, '/+'))) try { s.send(out); } catch (e) {} }
  }
  webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {} }
  async alarm() { this.sql.exec("DELETE FROM kept WHERE t NOT LIKE 'wins/%' AND ts<?", Date.now() - 21 * DAY); await this.ctx.storage.setAlarm(Date.now() + DAY); }
}

// ---------------------------------------------------------------- the front door
const at = (ns, name) => ns.get(ns.idFromName(name));
async function who(env, token) { const m = /^([a-z0-9]{16})\.([a-z0-9]{40})$/.exec(token || ''); if (!m) throw new Bad(401, 'sign in'); const p = await at(env.ACCOUNT, m[1]).check(m[2]); if (!p) throw new Bad(401, 'sign in'); return p; }
export default {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get('origin'), ok = from && ((env.ORIGINS || '').split(',').includes(from) || (env.DEV && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(from)));
    const h = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'origin' }; if (ok) { h['access-control-allow-origin'] = from; h['access-control-allow-headers'] = 'content-type,authorization'; h['access-control-max-age'] = '86400'; }
    const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: h });
    try {
      if (from && !ok) return say({ error: 'Not allowed from here' }, 403); if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
      if (['/ws', '/race', '/party'].includes(url.pathname)) {
        if (req.headers.get('upgrade') !== 'websocket') return say({ error: 'Live connection only' }, 426); const p = await who(env, (req.headers.get('sec-websocket-protocol') || '').split(',').map(s => s.trim())[1]);
        const q = new Headers(req.headers); q.set('x-player', p.k); q.set('x-id', p.id);
        if (url.pathname !== '/ws') { const c = url.searchParams.get('c') || ''; if (!/^[A-Z]{4}$/.test(c)) throw new Bad(400, 'Bad code'); return at(url.pathname === '/race' ? env.RACE : env.PARTY, c).fetch(new Request(req, { headers: q })); }
        return at(env.GROUP, 'main').fetch(new Request(req, { headers: q }));
      }
      if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
        const what = url.pathname.slice(5), text = await req.text(); if (text.length > 2000) throw new Bad(413, 'Too long'); let b; try { b = JSON.parse(text || '{}'); } catch (e) { throw new Bad(400, 'Bad request'); }
        if (what === 'guest') { if (!b || !okPlayer(b.k)) throw new Bad(400, 'Bad player'); const id = rnd(16); return say({ id, token: await at(env.ACCOUNT, id).create(id, b.k) }); }
        const p = await who(env, (req.headers.get('authorization') || '').replace(/^Bearer /, ''));
        if (what === 'me') return say({ id: p.id, k: p.k }); if (what === 'delete') { await at(env.ACCOUNT, p.id).wipe(); return say({ ok: true }); }
      }
      if (url.pathname === '/') return say({ ok: true, name: 'HC Games' }); throw new Bad(404, 'Not found');
    } catch (e) { return e instanceof Bad ? say({ error: e.message }, e.status) : (console.error(e), say({ error: 'Try again' }, 500)); }
  }
};
