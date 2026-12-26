// HC Games server: accounts, private groups, and live tables.
// An account is a random id plus a secret kept on the phone: no email, no password. Only a hash of the secret is stored here.
// A group is one family or circle of friends. Everything in it (tables, wins, who is here) stays in it.
import { DurableObject } from 'cloudflare:workers';

const ABC = 'BCDFGHJKLMNPQRSTVWXZ23456789', DAY = 864e5;
const LIMITS = { members: 60, groups: 20, message: 100000, burst: 60, tokens: 10 };
const rnd = (n, abc = 'abcdefghijklmnopqrstuvwxyz0123456789') => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 256 - 256 % abc.length && s.length < n) s += abc[b % abc.length]; return s; };
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const clean = (s, n = 16) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const okKey = k => typeof k === 'string' && /^[a-z0-9][a-z0-9-]{1,23}$/.test(k);
class Bad extends Error { constructor(status, msg) { super(msg); this.status = status; } }

// ---------------------------------------------------------------- one per person
export class Account extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage.kv; }
  async create(id, name, pet) { if (this.kv.get('me')) throw new Error('taken'); this.kv.put('me', { id, name, pet, made: Date.now() }); this.kv.put('groups', []); return this.token(); }
  async token() { const s = rnd(40), all = this.kv.get('tokens') || []; all.push({ h: await sha(s), ts: Date.now() }); this.kv.put('tokens', all.slice(-LIMITS.tokens)); return this.kv.get('me').id + '.' + s; }
  async check(secret) { const h = await sha(secret), me = this.kv.get('me'); return me && (this.kv.get('tokens') || []).some(t => t.h === h) ? { ...me, groups: this.kv.get('groups') } : null; }
  rename(name, pet) { const me = { ...this.kv.get('me'), name, pet }; this.kv.put('me', me); return me; }
  addGroup(g) { const all = (this.kv.get('groups') || []).filter(x => x !== g); if (all.length >= LIMITS.groups) return false; all.push(g); this.kv.put('groups', all); return true; }
  dropGroup(g) { this.kv.put('groups', (this.kv.get('groups') || []).filter(x => x !== g)); }
  signOutOthers(secretHash) { this.kv.put('tokens', (this.kv.get('tokens') || []).filter(t => t.h === secretHash)); }
  async wipe() { await this.ctx.storage.deleteAll(); }
}

// ---------------------------------------------------------------- short codes that work once or for a while
export class Code extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage.kv; }
  async set(v, ms) { if (this.kv.get('v')) return false; this.kv.put('v', { ...v, until: Date.now() + ms }); await this.ctx.storage.setAlarm(Date.now() + ms); return true; }
  async use(kind) { const v = this.kv.get('v'); if (!v || v.kind !== kind || v.until < Date.now()) return null; await this.ctx.storage.deleteAll(); return v; }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

// ---------------------------------------------------------------- one per group
export class Group extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.kv = ctx.storage.kv; this.rate = new WeakMap();
    this.sql.exec('CREATE TABLE IF NOT EXISTS member (id TEXT PRIMARY KEY, k TEXT UNIQUE, name TEXT, pet TEXT, owner INTEGER, ts INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS kept (t TEXT PRIMARY KEY, v TEXT, ts INTEGER)');
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  rows(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  member(id) { return this.rows('SELECT * FROM member WHERE id=?', id)[0] || null; }
  info(id) { const g = this.kv.get('g'), me = this.member(id); if (!g || !me) return null; return { id: g.id, name: g.name, k: me.k, owner: !!me.owner, invite: g.id + '-' + g.code, members: this.rows('SELECT k,name,pet,owner FROM member ORDER BY ts') }; }
  put(p, k, owner) { this.sql.exec('INSERT INTO member VALUES (?,?,?,?,?,?)', p.id, k, p.name, p.pet, owner ? 1 : 0, Date.now()); this.tell(); }
  freeKey(p) { return 'p-' + p.id.slice(0, 12); }
  create(id, name, p, k) { if (this.kv.get('g')) return null; this.kv.put('g', { id, name, code: rnd(10, ABC) }); this.put(p, k || this.freeKey(p), true); return this.info(p.id); }
  // code: the group's invite, or a personal one that reserves a player ("mom")
  join(code, p) {
    const g = this.kv.get('g'); if (!g) return 'gone'; if (this.member(p.id)) return this.info(p.id);
    const claims = this.kv.get('claims') || {}, c = claims[code]; if (!c && code !== g.code) return 'gone'; if (this.rows('SELECT count(*) n FROM member')[0].n >= LIMITS.members) return 'full';
    if (c) { if (this.rows('SELECT 1 FROM member WHERE k=?', c.k).length) return 'taken'; delete claims[code]; this.kv.put('claims', claims); this.put({ ...p, name: c.name || p.name }, c.k, false); } else this.put(p, this.freeKey(p), false);
    return this.info(p.id);
  }
  claim(id, k, name) { const me = this.member(id); if (!me || !me.owner) return 'owner'; if (this.rows('SELECT 1 FROM member WHERE k=?', k).length) return 'taken'; const all = this.kv.get('claims') || {}; for (const x in all) if (all[x].k === k) delete all[x]; const code = rnd(10, ABC); all[code] = { k, name }; this.kv.put('claims', all); return this.kv.get('g').id + '-' + code; }
  newInvite(id) { const me = this.member(id); if (!me || !me.owner) return null; const g = this.kv.get('g'); g.code = rnd(10, ABC); this.kv.put('g', g); return this.info(id); }
  rename(id, name, pet) { this.sql.exec('UPDATE member SET name=?, pet=? WHERE id=?', name, pet, id); this.tell(); }
  // leaves nothing of a person behind, and hands the group on if they owned it. Returns the account id of who left
  async remove(by, k) {
    const me = this.member(by), who = k ? this.rows('SELECT * FROM member WHERE k=?', k)[0] : me; if (!me || !who) return null; if (who.id !== by && !me.owner) return 'owner';
    this.sql.exec('DELETE FROM member WHERE id=?', who.id); this.sql.exec('DELETE FROM kept WHERE t=?', 'wins/' + who.k); for (const ws of this.ctx.getWebSockets(who.id)) { ws.serializeAttachment(null); ws.close(4003, 'removed'); }
    const left = this.rows('SELECT id,owner FROM member ORDER BY ts'); if (!left.length) { await this.ctx.storage.deleteAll(); return who.id; }
    if (!left.some(x => x.owner)) this.sql.exec('UPDATE member SET owner=1 WHERE id=?', left[0].id); this.tell(); return who.id;
  }
  tell() { const m = JSON.stringify({ op: 'members', o: this.rows('SELECT k,name,pet,owner FROM member ORDER BY ts') }); for (const ws of this.ctx.getWebSockets()) try { ws.send(m); } catch (e) {} }

  // live connection. The Worker has already checked who this is
  async fetch(req) {
    const id = req.headers.get('x-player'), me = this.member(id); if (!me) return new Response('not a member', { status: 403 });
    const [client, server] = Object.values(new WebSocketPair()); const old = this.ctx.getWebSockets(id); if (old.length >= 5) old[0].close(4000, 'too many');
    this.ctx.acceptWebSocket(server, [id]); server.serializeAttachment({ id, k: me.k, subs: [] });
    server.send(JSON.stringify({ op: 'hi', k: me.k, o: this.rows('SELECT k,name,pet,owner FROM member ORDER BY ts') }));
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + DAY);
    return new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'hc' } });
  }
  may(a, t, o) { // what this player may write
    const m = /^(t|open|live|wins)\/([\w-]{1,24})$/.exec(t); if (!m) return false;
    if (m[1] === 'wins') return m[2] === a.k && o !== null; if (!/^[A-Z]{4}$/.test(m[2])) return false;
    if (m[1] === 'live') return !!o && o.k === a.k;
    const now = this.rows('SELECT v FROM kept WHERE t=?', 't/' + m[2])[0], cur = now && JSON.parse(now.v), seated = S => !!S && Array.isArray(S.seats) && S.seats.some(s => s && s.k === a.k);
    if (m[1] === 'open') return !cur || seated(cur) || seated({ seats: ((o && o.seats) || []).map(s => ({ k: s && s[0] })) });
    if (o === null) return !cur || seated(cur);
    if (typeof o !== 'object' || typeof o.code !== 'string' || o.code.slice(0, 4) !== m[2] || !Array.isArray(o.seats) || o.seats.length > 6) return false;
    // people can be seated only if they belong to this group
    const ks = new Set(this.rows('SELECT k FROM member').map(r => r.k)); if (cur && cur.code === o.code) for (const s of cur.seats) if (s) ks.add(s.k); // someone who left the group stays seated, a robot plays for them
    if (!o.seats.every(s => s && (s.ai || ks.has(s.k)))) return false;
    return cur && cur.code === o.code ? seated(cur) || seated(o) && cur.phase === 'lobby' : seated(o);
  }
  // an older copy of a game must not replace a newer one
  older(a, b) { if (!a || a.code !== b.code) return false; for (const f of ['g', 'hole']) if ((a[f] || 0) !== (b[f] || 0)) return (b[f] || 0) < (a[f] || 0); return a.phase === b.phase && (b.n || 0) < (a.n || 0); }
  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > LIMITS.message) return ws.close(1009, 'too big');
    const r = this.rate.get(ws) || { n: 0, t: 0 }, now = Date.now(); if (now - r.t > 10000) { r.t = now; r.n = 0; } this.rate.set(ws, r); if (++r.n > LIMITS.burst) return ws.close(4008, 'too fast');
    let m; try { m = JSON.parse(msg); } catch (e) { return; } const a = ws.deserializeAttachment(); if (!a || !this.member(a.id)) return ws.close(4003, 'removed'); if (!m || typeof m.t !== 'string' || m.t.length > 40) return;
    if (m.op === 'sub') { if (!/^(t|open|live|wins)\/(\+|[\w-]{1,24})$/.test(m.t) || (a.subs.length >= 20 && !a.subs.includes(m.t))) return; if (!a.subs.includes(m.t)) { a.subs.push(m.t); ws.serializeAttachment(a); }
      const all = m.t.endsWith('/+') ? this.rows('SELECT t,v FROM kept WHERE substr(t,1,?)=?', m.t.length - 1, m.t.slice(0, -1)) : this.rows('SELECT t,v FROM kept WHERE t=?', m.t); for (const x of all) ws.send('{"op":"msg","t":' + JSON.stringify(x.t) + ',"o":' + x.v + '}'); return; }
    if (m.op === 'off') { a.subs = a.subs.filter(t => t !== m.t); return ws.serializeAttachment(a); }
    if (m.op !== 'pub') return; const o = m.o === undefined ? null : m.o; if (!this.may(a, m.t, o)) return ws.send(JSON.stringify({ op: 'no', t: m.t }));
    if (m.r) { if (o === null) this.sql.exec('DELETE FROM kept WHERE t=?', m.t); else { const cur = m.t.startsWith('t/') && this.rows('SELECT v FROM kept WHERE t=?', m.t)[0]; if (!cur || !this.older(JSON.parse(cur.v), o)) this.sql.exec('INSERT OR REPLACE INTO kept VALUES (?,?,?)', m.t, JSON.stringify(o), now); } }
    const out = JSON.stringify({ op: 'msg', t: m.t, o }), star = m.t.replace(/\/.*/, '/+'); for (const s of this.ctx.getWebSockets()) { const b = s.deserializeAttachment(); if (b && (b.subs.includes(m.t) || b.subs.includes(star))) try { s.send(out); } catch (e) {} }
  }
  webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {} }
  async alarm() { this.sql.exec("DELETE FROM kept WHERE t NOT LIKE 'wins/%' AND ts<?", Date.now() - 21 * DAY); if (this.kv.get('g')) await this.ctx.storage.setAlarm(Date.now() + DAY); }
}

// ---------------------------------------------------------------- the front door
const at = (ns, name) => ns.get(ns.idFromName(name));
async function who(env, token) { const m = /^([a-z0-9]{16})\.([a-z0-9]{40})$/.exec(token || ''); if (!m) throw new Bad(401, 'sign in'); const p = await at(env.ACCOUNT, m[1]).check(m[2]); if (!p) throw new Bad(401, 'sign in'); return { ...p, hash: await sha(m[2]) }; }
const said = r => { const no = { gone: [404, 'This invite doesn’t work any more'], full: [409, 'This group is full'], taken: [409, 'Someone already plays as this person'], owner: [403, 'Only the person who made the group can do this'] }; if (r === null || r === undefined) throw new Bad(404, 'Not found'); if (no[r]) throw new Bad(...no[r]); return r; };
const API = {
  async account(env, b) { const id = rnd(16), name = clean(b.name) || 'Player', pet = okKey(b.pet) ? b.pet : 'dog'; return { id, token: await at(env.ACCOUNT, id).create(id, name, pet) }; },
  async device(env, b) { const v = await at(env.CODE, String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)).use('device'); if (!v) throw new Bad(404, 'This code doesn’t work any more'); return { id: v.id, token: await at(env.ACCOUNT, v.id).token() }; }
};
const MINE = {
  async me(env, b, p) { const gs = await Promise.all(p.groups.map(g => at(env.GROUP, g).info(p.id))); return { id: p.id, name: p.name, pet: p.pet, groups: gs.filter(Boolean) }; },
  async rename(env, b, p) { const name = clean(b.name) || p.name, pet = okKey(b.pet) ? b.pet : p.pet; await at(env.ACCOUNT, p.id).rename(name, pet); await Promise.all(p.groups.map(g => at(env.GROUP, g).rename(p.id, name, pet))); return { name, pet }; },
  async code(env, b, p) { for (let i = 0; i < 5; i++) { const c = rnd(8, ABC); if (await at(env.CODE, c).set({ kind: 'device', id: p.id }, 6e5)) return { code: c, minutes: 10 }; } throw new Bad(503, 'Try again'); },
  async signout(env, b, p) { await at(env.ACCOUNT, p.id).signOutOthers(p.hash); return { ok: true }; },
  async group(env, b, p) { if (p.groups.length >= LIMITS.groups) throw new Bad(409, 'Too many groups'); const g = rnd(8); const r = said(await at(env.GROUP, g).create(g, clean(b.name, 30) || 'My group', { id: p.id, name: p.name, pet: p.pet }, okKey(b.k) ? b.k : null)); await at(env.ACCOUNT, p.id).addGroup(g); return r; },
  async join(env, b, p) { const m = /^([a-z0-9]{8})-([A-Z0-9]{10})$/.exec(b.invite || ''); if (!m) said('gone'); if (p.groups.length >= LIMITS.groups && !p.groups.includes(m[1])) throw new Bad(409, 'Too many groups'); const r = said(await at(env.GROUP, m[1]).join(m[2], { id: p.id, name: p.name, pet: p.pet })); await at(env.ACCOUNT, p.id).addGroup(m[1]); return r; },
  async claim(env, b, p) { const g = one(p, b.g); if (!okKey(b.k)) throw new Bad(400, 'Bad player'); return { invite: said(await at(env.GROUP, g).claim(p.id, b.k, clean(b.name))) }; },
  async invite(env, b, p) { const r = await at(env.GROUP, one(p, b.g)).newInvite(p.id); return said(r || 'owner'); },
  async leave(env, b, p) { const g = one(p, b.g), id = said(await at(env.GROUP, g).remove(p.id, okKey(b.k) ? b.k : null)); await at(env.ACCOUNT, id).dropGroup(g); return { ok: true }; },
  async delete(env, b, p) { for (const g of p.groups) await at(env.GROUP, g).remove(p.id, null); await at(env.ACCOUNT, p.id).wipe(); return { ok: true }; }
};
const one = (p, g) => { if (!p.groups.includes(g)) throw new Bad(403, 'Not your group'); return g; };
export default {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get('origin'), ok = from && ((env.ORIGINS || '').split(',').includes(from) || (env.DEV && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(from)));
    const h = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'origin' }; if (ok) { h['access-control-allow-origin'] = from; h['access-control-allow-headers'] = 'content-type,authorization'; h['access-control-max-age'] = '86400'; }
    const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: h });
    try {
      if (from && !ok) return say({ error: 'Not allowed from here' }, 403); if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
      if (url.pathname === '/ws') {
        if (req.headers.get('upgrade') !== 'websocket') return say({ error: 'Live connection only' }, 426); const p = await who(env, (req.headers.get('sec-websocket-protocol') || '').split(',').map(s => s.trim())[1]), g = one(p, url.searchParams.get('g'));
        const q = new Headers(req.headers); q.set('x-player', p.id); return at(env.GROUP, g).fetch(new Request(req, { headers: q }));
      }
      const m = /^\/api\/([a-z]+)$/.exec(url.pathname); if (!m) return say({ ok: true, name: 'HC Games' }, url.pathname === '/' ? 200 : 404); if (req.method !== 'POST') return say({ error: 'POST only' }, 405);
      const text = await req.text(); if (text.length > 4000) return say({ error: 'Too big' }, 413); let b; try { b = text ? JSON.parse(text) : {}; } catch (e) { return say({ error: 'Bad request' }, 400); } if (!b || typeof b !== 'object') b = {};
      if (Object.hasOwn(API, m[1])) return say(await API[m[1]](env, b)); if (!Object.hasOwn(MINE, m[1])) return say({ error: 'Not found' }, 404);
      return say(await MINE[m[1]](env, b, await who(env, (req.headers.get('authorization') || '').replace(/^Bearer /, ''))));
    } catch (e) { if (e instanceof Bad) return say({ error: e.message }, e.status); console.error(e); return say({ error: 'Something went wrong' }, 500); }
  }
};
