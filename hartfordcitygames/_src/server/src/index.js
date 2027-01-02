// HC Games server: guests, saved accounts, live tables and win totals.
// A guest is a random id plus a secret kept on the phone, made without asking. Only a hash of the secret is stored here.
// Adding an email turns a guest into a saved account: the same email signs in on any phone or computer with a 6-digit code. No passwords.
// Everybody plays in one shared space ("main"), like before: people with a family link see each other's tables, others join with a code.
import { DurableObject } from 'cloudflare:workers';
import { Names } from './rude.js';
import { Plays, NAMES as GAME, LIST } from './plays.js';
import { Reports } from './reports.js';
import { Now, answer } from './now.js';
import { canPush, send as ring, waiting } from './push.js';
export { Race } from './race.js'; // Tram Dash
export { Party } from './party.js'; // the other beta games

const DAY = 864e5, LIMITS = { message: 100000, burst: 80, tokens: 10, sockets: 5, kept: 5000, made: 60, guests: 60 }; // made: new tables per player and day, guests: new ones per network and hour
const TEENY_DAYS = 30; // so long the admin page stays signed in without being used
const FAM = ['mom', 'anthony', 'heidi', 'satia', 'ayman', 'lena', 'kim'], okPlayer = k => typeof k === 'string' && (FAM.includes(k) || /^g-[a-z]+-[a-z0-9]{4,8}$/.test(k));
const rnd = (n, abc = 'abcdefghijklmnopqrstuvwxyz0123456789') => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 256 - 256 % abc.length && s.length < n) s += abc[b % abc.length]; return s; };
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const mailOk = e => /^[^\s@<>",;:()\\]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e) && e.length < 100, clean = (s, n = 12) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
class Bad extends Error { constructor(status, msg) { super(msg); this.status = status; } }

// ---------------------------------------------------------------- one per guest
export class Account extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage.kv; }
  async create(id, k) { if (this.kv.get('me')) throw new Error('taken'); this.kv.put('me', { id, k, made: Date.now(), mine: 1 }); return this.token(); }
  async token() { const s = rnd(40), all = this.kv.get('tokens') || []; all.push({ h: await sha(s), ts: Date.now() }); this.kv.put('tokens', all.slice(-LIMITS.tokens)); return this.kv.get('me').id + '.' + s; }
  async check(secret) { const h = await sha(secret), me = this.kv.get('me'); return me && me.k && (this.kv.get('tokens') || []).some(t => t.h === h) ? { ...me, hash: h } : null; }
  forget(h) { this.kv.put('tokens', (this.kv.get('tokens') || []).filter(t => t.h !== h)); }
  save(x) { const me = { ...this.kv.get('me'), ...x }; this.kv.put('me', me); return me; }
  info() { return this.kv.get('me') || null; }
  async wipe() { await this.ctx.storage.deleteAll(); }
}
// ---------------------------------------------------------------- small records: one per email address (as a hash), per player and per network
export class Code extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage.kv; }
  // no more than n in this many ms
  async allow(n, ms) { const now = Date.now(), all = (this.kv.get('at') || []).filter(t => now - t < ms); if (all.length >= n) return false; all.push(now); this.kv.put('at', all); if (!this.kv.get('acct')) await this.ctx.storage.setAlarm(now + DAY); return true; }
  async make(n = 6) { const now = Date.now(), last = this.kv.get('code'); if (last && now - last.ts < 30000) return null; if (!(await this.allow(6, 36e5))) return null; const c = rnd(n, '0123456789'); this.kv.put('code', { h: await sha(c), ts: now, tries: 0 }); return c; }
  async use(c, keep) { const v = this.kv.get('code'); if (!v || Date.now() - v.ts > 6e5 || v.tries >= 5) return false; if (await sha(c) !== v.h) { v.tries++; this.kv.put('code', v); return false; } if (!keep) this.kv.delete('code'); return true; }
  done() { this.kv.delete('code'); }
  owner() { return this.kv.get('acct') || null; }
  own(id) { const o = this.kv.get('acct'); if (o && o !== id) return false; this.kv.put('acct', id); return true; }
  async drop(id) { if (!id || this.kv.get('acct') === id) await this.ctx.storage.deleteAll(); }
  // a pass that works once: Safari and the Home Screen app don't share storage, so it takes a guest from one to the other
  async lend(id) { this.kv.put('for', id); await this.ctx.storage.setAlarm(Date.now() + 60 * DAY); }
  async take() { const id = this.kv.get('for') || null; await this.ctx.storage.deleteAll(); return id; }
  async alarm() { if (!this.kv.get('acct')) await this.ctx.storage.deleteAll(); }
}

// ---------------------------------------------------------------- the shared space
export class Group extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.rate = new WeakMap();
    this.sql.exec('CREATE TABLE IF NOT EXISTS kept (t TEXT PRIMARY KEY, v TEXT, ts INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS made (k TEXT PRIMARY KEY, n INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS push (tok TEXT PRIMARY KEY, k TEXT, env TEXT, lang TEXT, ts INTEGER)'); // iPhones that want to know when it's their turn
    this.sql.exec('CREATE TABLE IF NOT EXISTS rung (k TEXT, code TEXT, ts INTEGER, PRIMARY KEY (k, code))'); // told once, and not again until they have been here
    this.sql.exec('CREATE TABLE IF NOT EXISTS hidden (a TEXT, b TEXT, PRIMARY KEY (a, b))'); // a doesn't want to see b
    this.sql.exec('CREATE TABLE IF NOT EXISTS banned (k TEXT PRIMARY KEY, ts INTEGER)');
    // who has played with whom, and on how many different days. a < b. Only counted when both really did something at the same table
    this.sql.exec('CREATE TABLE IF NOT EXISTS days (a TEXT, b TEXT, n INTEGER, ts INTEGER, PRIMARY KEY (a, b))'); this.sql.exec('CREATE INDEX IF NOT EXISTS daysb ON days (b)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS says (a TEXT, b TEXT, PRIMARY KEY (a, b))'); // a's phone says it has met b, from the time before we counted. It takes both
    this.sql.exec('CREATE TABLE IF NOT EXISTS folk (k TEXT PRIMARY KEY, name TEXT, a TEXT)'); this.sql.exec('CREATE TABLE IF NOT EXISTS acts (t TEXT, k TEXT, ts INTEGER, PRIMARY KEY (t, k))'); // who moved at a card table lately
    this.sql.exec('CREATE TABLE IF NOT EXISTS book (k TEXT PRIMARY KEY, v TEXT)'); // a player's favorites and groups. Nobody else sees them
    this.sql.exec('CREATE TABLE IF NOT EXISTS teeny (h TEXT PRIMARY KEY, who TEXT, ts INTEGER)'); // where Anthony's admin page is signed in, see TEENY below
    this.plays = new Plays(this.sql); // what people try, finish and like
    this.reps = new Reports(this.sql); // reports about players, only for Teeny
    this.now = new Now(this.sql); // games that are off, a message on Home, and old versions
    this.K = new Set(this.rows('SELECT a,b FROM days').map(r => r.a + ' ' + r.b));
    this.H = new Set(this.rows('SELECT a,b FROM hidden').map(r => r.a + ' ' + r.b)); this.out = new Set(this.rows('SELECT k FROM banned').map(r => r.k));
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  rows(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  // live connection. The Worker has already checked who this is
  async fetch(req) {
    const id = req.headers.get('x-id'), k = req.headers.get('x-player'), saved = req.headers.get('x-saved') === '1', [client, server] = Object.values(new WebSocketPair()), old = this.ctx.getWebSockets(id);
    if (this.out.has(k)) { server.accept(); server.close(4010, 'banned'); return new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'hc' } }); }
    this.sql.exec('DELETE FROM rung WHERE k=?', k); if (old.length >= LIMITS.sockets) old[0].close(4000, 'too many');
    this.ctx.acceptWebSocket(server, [id]); server.serializeAttachment({ id, k, saved, subs: [], tiny: new URL(req.url).searchParams.get('app') === 'tiny' }); server.send(JSON.stringify({ op: 'hi', k }));
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + DAY);
    return new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'hc' } });
  }
  may(a, t, o) { // what this player may write
    const m = /^(t|open|live|wins)\/([\w-]{1,24})$/.exec(t); if (!m) return false;
    if (m[1] === 'wins') return m[2] === a.k && (FAM.includes(a.k) || !!a.saved) && o !== null; if (!/^[A-Z]{4}$/.test(m[2])) return false;
    if (m[1] === 'live') return !!o && o.k === a.k;
    const now = this.rows('SELECT v FROM kept WHERE t=?', 't/' + m[2])[0], cur = now && JSON.parse(now.v), seated = S => !!S && Array.isArray(S.seats) && S.seats.some(s => s && s.k === a.k);
    if (m[1] === 'open') return o === null && !cur || seated(cur) || seated({ seats: ((o && o.seats) || []).map(s => ({ k: s && s[0] })) }) && (!cur || !!this.shown(a.k, t.replace('open/', 't/'), cur));
    if (o === null) return !cur || seated(cur);
    if (typeof o !== 'object' || typeof o.code !== 'string' || o.code.slice(0, 4) !== m[2] || !Array.isArray(o.seats) || o.seats.length > 6 || !o.seats.every(s => s && (s.ai || okPlayer(s.k)))) return false;
    if (!seated(cur) && cur && !this.shown(a.k, t, cur)) return false; // somebody at this table doesn't want to play with them
    return cur && cur.code === o.code ? seated(cur) || seated(o) && cur.phase === 'lobby' : seated(o);
  }
  // an invitation on everybody's homepage: only what belongs there, in the right shape. null if it isn't one
  invite(o, c) {
    if (!o || typeof o !== 'object' || typeof o.code !== 'string' || !/^[A-Z]{4}\.[a-z0-9]{1,12}$/.test(o.code) || o.code.slice(0, 4) !== c || !Array.isArray(o.seats) || !o.seats.length || o.seats.length > 6) return null;
    const seats = o.seats.map(s => Array.isArray(s) && typeof s[0] === 'string' && /^[\w-]{1,24}$/.test(s[0]) ? [s[0], Names.nice(clean(s[1], 20) || 'Player'), /^[a-z]{1,12}$/.test(s[2]) ? s[2] : ''] : null), now = Date.now(); if (seats.includes(null)) return null;
    return { ...(o.f ? { f: 1 } : {}), code: o.code, game: o.game === 'shanghai' ? 'shanghai' : 'golf', phase: ['lobby', 'tee', 'play', 'holeend'].includes(o.phase) ? o.phase : 'lobby', hole: Number.isInteger(o.hole) && o.hole >= 0 && o.hole < 20 ? o.hole : 0, seats, ts: Number.isFinite(o.ts) ? Math.min(o.ts, now) : now };
  }
  // no new card tables of a game that is off. Those that are there already go on
  resting(t, o) { return !!o && o.phase === 'lobby' && /^(t|open)\//.test(t) && this.now.rests(o.game === 'shanghai' ? 'shanghai' : 'golf') && !this.rows('SELECT 1 FROM kept WHERE t=?', t).length; }
  forgetWins(k) { this.sql.exec('DELETE FROM kept WHERE t=?', 'wins/' + k); }
  // a guest's own wins go only to that guest's devices, the family's only to the family
  // ---- hiding: whoever hides somebody doesn't see them any more, and the other way round
  apart(a, b) { return this.H.size > 0 && (this.H.has(a + ' ' + b) || this.H.has(b + ' ' + a)); }
  hide(a, b, on) { if (on) { if (this.rows('SELECT count(*) n FROM hidden WHERE a=?', a)[0].n >= 200) return false; this.sql.exec('INSERT OR IGNORE INTO hidden VALUES (?,?)', a, b); this.H.add(a + ' ' + b); } else { this.sql.exec('DELETE FROM hidden WHERE a=? AND b=?', a, b); this.H.delete(a + ' ' + b); } return true; }
  hides(a) { return this.rows('SELECT b FROM hidden WHERE a=?', a).map(r => r.b); }
  // may this player sit down with these? t: the table, remembered for a day, so that locking somebody out also gets them up from there
  sits(k, others, t) { const ok = !this.out.has(k) && !others.some(o => this.apart(k, o)); if (ok && t) this.sql.exec('INSERT OR REPLACE INTO acts VALUES (?,?,?)', t, k, Date.now()); return ok; }
  // what player k gets to see of something that lies around: tables of people they are apart from are simply not there
  shown(k, t, o) {
    if (!o || !this.H.size || !Array.isArray(o.seats)) return o; const t0 = t[0] === 't' && t[1] === '/', who = o.seats.map(s => t0 ? s && !s.ai && s.k : Array.isArray(s) && s[0]).filter(Boolean);
    return /^(t|open|race|party)\//.test(t) && !who.includes(k) && who.some(x => this.apart(k, x)) ? null : o;
  }
  // ---- people who know each other. A new day together: another date, and not just the same evening going past midnight
  knows(a, b) { return this.K.has(a < b ? a + ' ' + b : b + ' ' + a) || FAM.includes(a) && FAM.includes(b); }
  pair(a, b, n, now) { if (a > b) [a, b] = [b, a]; this.sql.exec('INSERT OR IGNORE INTO days VALUES (?,?,?,?)', a, b, n, now); this.K.add(a + ' ' + b); }
  together(L, now = Date.now(), sat) { // L: [player, name, animal] of everybody who is playing here right now. sat: only in the waiting room, so they know each other, but it isn't a day yet
    L = L.filter(p => okPlayer(p[0])); if (L.length < 2) return; for (const [k, name, a] of L) this.sql.exec('INSERT OR REPLACE INTO folk VALUES (?,?,?)', k, Names.nice(clean(name, 20) || 'Player'), /^[a-z]{1,12}$/.test(a) ? a : '');
    const day = t => Math.floor(t / DAY); for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) {
      const [a, b] = [L[i][0], L[j][0]].sort(); if (a === b) continue; const r = this.rows('SELECT n,ts FROM days WHERE a=? AND b=?', a, b)[0];
      if (!r) this.pair(a, b, sat ? 0 : 1, now); else if (sat) continue; else if (!r.n || day(now) !== day(r.ts) && now - r.ts > 8 * 36e5) this.sql.exec('UPDATE days SET n=n+1, ts=? WHERE a=? AND b=?', now, a, b);
    }
  }
  met(k, L) { for (const b of L.slice(0, 100)) if (okPlayer(b) && b !== k && !this.knows(k, b)) { this.sql.exec('INSERT OR IGNORE INTO says VALUES (?,?)', k, b); if (this.rows('SELECT 1 FROM says WHERE a=? AND b=?', b, k).length) this.pair(k, b, 0, Date.now()); } }
  friends(k) { return this.rows('SELECT CASE WHEN d.a=? THEN d.b ELSE d.a END k, d.n n, d.ts ts, f.name name, f.a a FROM days d LEFT JOIN folk f ON f.k = CASE WHEN d.a=? THEN d.b ELSE d.a END WHERE d.a=? OR d.b=? ORDER BY d.ts DESC LIMIT 200', k, k, k, k).filter(r => !this.apart(k, r.k)); }
  book(k, v) {
    if (v === undefined) { const r = this.rows('SELECT v FROM book WHERE k=?', k)[0]; return r ? JSON.parse(r.v) : null; }
    const ks = (a, n) => [...new Set(Array.isArray(a) ? a : [])].filter(x => okPlayer(x) && x !== k).slice(0, n), b = { fav: ks(v && v.fav, 100), groups: (Array.isArray(v && v.groups) ? v.groups : []).slice(0, 20).map(g => ({ n: clean(g && g.n, 20) || 'Group', m: ks(g && g.m, 7) })).filter(g => g.m.length) };
    this.sql.exec('INSERT OR REPLACE INTO book VALUES (?,?)', k, JSON.stringify(b)); return b;
  }
  // everybody only gets to hear of tables where somebody sits whom this player knows, and the family's app also of those with one of the family. Nobody sees strangers' tables: the privacy page and the stores' reviewers are told so. A code still opens any table
  near(a, t, o) { if (!/^(open|race|party)\//.test(t)) return true; const w = o && Array.isArray(o.seats) ? o.seats.map(s => s && s[0]) : []; return w.includes(a.k) || w.some(x => this.knows(a.k, x) || !a.tiny && FAM.includes(x)); }
  acted(t, o, k) { // a card table: whoever moved there in the last hours is playing together
    if (!o.seats.some(s => s.k === k)) return; const now = Date.now(), sat = o.phase === 'lobby', key = t + ' ' + k + ' ' + sat; this.A = this.A || new Map(); if (now - (this.A.get(key) || 0) < 6e5) return; if (this.A.size > 5000) this.A.clear(); this.A.set(key, now);
    this.sql.exec('INSERT OR REPLACE INTO acts VALUES (?,?,?)', t, k, now); const on = this.rows('SELECT k FROM acts WHERE t=? AND ts>?', t, now - 12 * 36e5).map(r => r.k); this.together(o.seats.filter(s => !s.ai && on.includes(s.k)).map(s => [s.k, s.name, s.a]), now, sat);
  }
  ban(k, on) { if (on) { this.sql.exec('INSERT OR REPLACE INTO banned VALUES (?,?)', k, Date.now()); this.out.add(k); for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.k === k) ws.close(4010, 'banned'); } } else { this.sql.exec('DELETE FROM banned WHERE k=?', k); this.out.delete(k); } return on ? this.rows("SELECT t FROM acts WHERE k=? AND (t LIKE 'party/%' OR t LIKE 'race/%')", k).map(r => r.t) : []; } // -> the tables they may still be sitting at, see lock()
  isOut(k) { return this.out.has(k); }
  // ---- reports, only for Teeny
  nick(k) { const r = this.rows('SELECT name FROM folk WHERE k=?', k)[0]; return r ? r.name : ''; }
  reported(o) { return this.reps.add(o); }
  reports() { return { reports: this.reps.all().map(r => ({ ...r, out: this.out.has(r.k) ? 1 : 0 })), out: this.rows('SELECT k,ts FROM banned ORDER BY ts DESC LIMIT 200').map(r => ({ ...r, name: this.nick(r.k) || this.reps.nameOf(r.k) })) }; }
  report(id) { const r = this.reps.one(id); return r && { ...r, now: this.nick(r.k), out: this.out.has(r.k) ? 1 : 0 }; }
  handled(id, on) { this.reps.handled(id, on); }
  settle(k) { this.reps.settle(k); }
  // ---- ratings
  play(k, o) { return this.plays.saw(k, o); }
  over(g, ks) { this.plays.over(g, ks); }
  rated(k) { return this.plays.mine(k); }
  ratings(not) { return this.plays.all(not); }
  wrote(k, o) { this.plays.note(k, o); }
  notes(g, own) { return this.plays.notes(g, own); }
  became(a, b) { this.plays.move(a, b); this.reps.move(a, b); }
  // ---- what Anthony has set for everybody, see now.js
  set() { return this.now.get(); }
  change(what, ...a) { return { bad: this.now[what](...a) || '', ...this.now.get() }; } // what: turn, tell or version
  rests(g) { return this.now.rests(g); }
  // ---- keys of the admin page: only hashes, each good until it hasn't been used for so many days
  teenyIn(h, who) { this.sql.exec('INSERT INTO teeny VALUES (?,?,?)', h, who, Date.now()); this.sql.exec('DELETE FROM teeny WHERE h NOT IN (SELECT h FROM teeny ORDER BY ts DESC, rowid DESC LIMIT 10)'); }
  teenyOk(h, who) { const r = this.rows('SELECT who,ts FROM teeny WHERE h=?', h)[0], now = Date.now(); if (!r || r.who !== who || now - r.ts > TEENY_DAYS * DAY) return false; if (now - r.ts > DAY) this.sql.exec('UPDATE teeny SET ts=? WHERE h=?', now, h); return true; }
  teenyOut(h) { this.sql.exec('DELETE FROM teeny WHERE h=?', h); }
  // ---- notifications
  device(k, tok, d) { this.sql.exec('DELETE FROM push WHERE tok=?', tok); if (!d) return; this.sql.exec('INSERT INTO push VALUES (?,?,?,?,?)', tok, k, d.env, d.lang, Date.now()); this.sql.exec('DELETE FROM push WHERE k=? AND tok NOT IN (SELECT tok FROM push WHERE k=? ORDER BY ts DESC LIMIT 5)', k, k); }
  forget(k) { this.plays.forget(k); this.reps.forget(k); this.sql.exec('DELETE FROM push WHERE k=?', k); this.sql.exec('DELETE FROM hidden WHERE a=? OR b=?', k, k); for (const T of ['days', 'says']) this.sql.exec(`DELETE FROM ${T} WHERE a=? OR b=?`, k, k); for (const r of this.rows('SELECT k,v FROM book WHERE instr(v,?)>0', '"' + k + '"')) if (r.k !== k) { const o = JSON.parse(r.v), no = a => a.filter(x => x !== k); this.book(r.k, { fav: no(o.fav), groups: o.groups.map(g => ({ n: g.n, m: no(g.m) })) }); } for (const T of ['folk', 'acts', 'book']) this.sql.exec(`DELETE FROM ${T} WHERE k=?`, k); for (const x of [...this.K]) if (x.split(' ').includes(k)) this.K.delete(x); for (const x of [...this.H]) if (x.split(' ').includes(k)) this.H.delete(x); }
  here(k) { return this.ctx.getWebSockets().some(ws => { const a = ws.deserializeAttachment(); return a && a.k === k; }); }
  async nudge(k, code, g) {
    if (!canPush(this.env) || this.here(k) || this.rows('SELECT 1 FROM rung WHERE k=? AND code=?', k, code).length) return; const D = this.rows('SELECT * FROM push WHERE k=?', k); if (!D.length) return;
    this.sql.exec('INSERT OR REPLACE INTO rung VALUES (?,?,?)', k, code, Date.now()); for (const d of D) if (!(await ring(this.env, d, code, g))) this.sql.exec('DELETE FROM push WHERE tok=?', d.tok);
  }
  mayRead(a, t) { const m = /^wins\/(.+)$/.exec(t); return !m || FAM.includes(m[1]) && FAM.includes(a.k) || m[1] === a.k; }
  // an older copy of a game must not replace a newer one
  older(a, b) { if (!a || a.code !== b.code) return false; for (const f of ['g', 'hole']) if ((a[f] || 0) !== (b[f] || 0)) return (b[f] || 0) < (a[f] || 0); return a.phase === b.phase && (b.n || 0) < (a.n || 0); }
  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > LIMITS.message) return ws.close(1009, 'too big');
    const r = this.rate.get(ws) || { n: 0, t: 0 }, now = Date.now(); if (now - r.t > 10000) { r.t = now; r.n = 0; } this.rate.set(ws, r); if (++r.n > LIMITS.burst) return ws.close(4008, 'too fast');
    let m; try { m = JSON.parse(msg); } catch (e) { return; } const a = ws.deserializeAttachment(); if (!a) return; if (!m || typeof m.t !== 'string' || m.t.length > 40) return;
    if (m.op === 'sub') { if (!/^((open|wins|race|party)\/(\+|[\w-]{1,24})|(t|live)\/[\w-]{1,24})$/.test(m.t) || (a.subs.length >= 20 && !a.subs.includes(m.t))) return; if (!a.subs.includes(m.t)) { a.subs.push(m.t); ws.serializeAttachment(a); }
      const all = m.t.endsWith('/+') ? this.rows('SELECT t,v FROM kept WHERE substr(t,1,?)=?', m.t.length - 1, m.t.slice(0, -1)) : this.rows('SELECT t,v FROM kept WHERE t=?', m.t); all.star = m.t.endsWith('/+'); for (const x of all) if (this.mayRead(a, x.t) && (!all.star || this.near(a, x.t, JSON.parse(x.v))) && (!this.H.size || this.shown(a.k, x.t, JSON.parse(x.v)))) ws.send('{"op":"msg","t":' + JSON.stringify(x.t) + ',"o":' + x.v + '}'); return; }
    if (m.op === 'off') { a.subs = a.subs.filter(t => t !== m.t); return ws.serializeAttachment(a); }
    if (m.op !== 'pub') return; let o = m.o === undefined ? null : m.o; const inv = o !== null && /^open\/(.*)$/.exec(m.t); if (inv) o = this.invite(o, inv[1]); if (inv && !o || !this.may(a, m.t, o) || a.tiny && this.resting(m.t, o)) return ws.send(JSON.stringify({ op: 'no', t: m.t }));
    if (o && m.t.startsWith('t/')) for (const s of o.seats) s.name = Names.nice(s.name);
    if (m.r && o !== null && !this.rows('SELECT 1 FROM kept WHERE t=?', m.t).length) { // nobody needs that many new tables
      if (m.t.startsWith('t/')) { this.sql.exec('INSERT INTO made VALUES (?,1) ON CONFLICT(k) DO UPDATE SET n=n+1', a.k); if (this.rows('SELECT n FROM made WHERE k=?', a.k)[0].n > LIMITS.made) return ws.send(JSON.stringify({ op: 'no', t: m.t })); }
      if (this.rows('SELECT count(*) n FROM kept')[0].n >= LIMITS.kept) return ws.send(JSON.stringify({ op: 'no', t: m.t })); }
    const was = this.old(m.t);
    if (m.r) { if (o === null) this.sql.exec('DELETE FROM kept WHERE t=?', m.t); else { const cur = m.t.startsWith('t/') && this.rows('SELECT v FROM kept WHERE t=?', m.t)[0]; if (!cur || !this.older(JSON.parse(cur.v), o)) this.sql.exec('INSERT OR REPLACE INTO kept VALUES (?,?,?)', m.t, JSON.stringify(o), now); } }
    this.spread(m.t, o, was); if (o && m.t.startsWith('t/')) this.acted(m.t, o, a.k); if (o && o.phase === 'done' && m.t.startsWith('t/')) this.plays.over(o.game === 'shanghai' ? 'shanghai' : 'golf', o.seats.filter(s => !s.ai).map(s => s.k)); if (o && m.r && m.t.startsWith('t/')) for (const k of waiting(o)) if (k !== a.k) this.ctx.waitUntil(this.nudge(k, m.t.slice(2), o.game === 'shanghai' ? 'shanghai' : 'golf'));
  }
  // to everybody who wants to know. Whoever shouldn't see it gets "nothing there"
  old(t) { if (!/^(open|race|party)\//.test(t)) return null; const r = this.rows('SELECT v FROM kept WHERE t=?', t)[0]; return r ? JSON.parse(r.v) : null; }
  spread(t, o, was) {
    const out = JSON.stringify({ op: 'msg', t, o }), none = JSON.stringify({ op: 'msg', t, o: null }), star = t.replace(/\/.*/, '/+');
    for (const s of this.ctx.getWebSockets()) { const b = s.deserializeAttachment(); if (b && (b.subs.includes(t) || b.subs.includes(star)) && this.mayRead(b, t)) { const all = b.subs.includes(t) || this.near(b, t, o); if (!all && !(was && this.near(b, t, was))) continue; try { s.send(all && this.shown(b.k, t, o) === o ? out : none); } catch (e) {} } }
  }
  // races that wait for players, told by the race itself. Phones can only read these
  note(t, o) {
    const was = this.old(t);
    if (o === null) this.sql.exec('DELETE FROM kept WHERE t=?', t); else this.sql.exec('INSERT OR REPLACE INTO kept VALUES (?,?,?)', t, JSON.stringify(o), Date.now());
    this.spread(t, o, was);
  }
  webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {} }
  async alarm() { this.sql.exec("DELETE FROM kept WHERE t NOT LIKE 'wins/%' AND ts<?", Date.now() - 21 * DAY); this.sql.exec('DELETE FROM made'); this.sql.exec('DELETE FROM acts WHERE ts<?', Date.now() - DAY); this.sql.exec('DELETE FROM rung WHERE ts<?', Date.now() - 7 * DAY); this.sql.exec('DELETE FROM teeny WHERE ts<?', Date.now() - TEENY_DAYS * DAY); this.plays.old(); this.reps.old(); await this.ctx.storage.setAlarm(Date.now() + DAY); }
}

// ---------------------------------------------------------------- the front door
const at = (ns, name) => ns.get(ns.idFromName(name));
async function who(env, token) { const m = /^([a-z0-9]{16})\.([a-z0-9]{40})$/.exec(token || ''); if (!m) throw new Bad(401, 'sign in'); const p = await at(env.ACCOUNT, m[1]).check(m[2]); if (!p) throw new Bad(401, 'sign in'); return p; }
const face = p => ({ id: p.id, k: p.k, name: Names.nice(p.name || ''), pet: p.pet || '', email: p.email || '' }), mailRec = async (env, e) => at(env.CODE, 'mail:' + await sha(e)), looks = b => ({ name: Names.nice(clean(b.name) || 'Player'), pet: /^[a-z]{2,10}$/.test(b.pet || '') ? b.pet : '' });
const address = b => { const e = String(b.email || '').trim().toLowerCase(); if (!mailOk(e)) throw new Bad(400, 'That email address doesn’t look right'); return e; };
const MAIL = {
  en: ['Your HC Games code: ', 'Type this code into Hartford City Games. It works for 10 minutes.', 'Didn’t ask for a code? Just ignore this email.'],
  de: ['Dein Code für HC Games: ', 'Gib diesen Code in Hartford City Games ein. Er gilt 10 Minuten.', 'Du hast keinen Code angefordert? Dann ignoriere diese E-Mail einfach.'],
  es: ['Tu código de HC Games: ', 'Escribe este código en Hartford City Games. Funciona durante 10 minutos.', '¿No pediste un código? Ignora este correo.'],
  zh: ['你的 HC Games 验证码：', '请在 Hartford City Games 中输入这个验证码，10 分钟内有效。', '没有请求过验证码？忽略这封邮件就好。'],
  ar: ['رمز HC Games تبعك: ', 'اكتب هالرمز بـ Hartford City Games. بيشتغل 10 دقايق.', 'ما طلبت رمز؟ ولا يهمك، تجاهل هالإيميل.']
};
async function send(env, o) {
  if (!env.RESEND_KEY) { if (env.DEV) return; throw new Bad(503, 'Emails aren’t set up yet'); }
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + env.RESEND_KEY, 'content-type': 'application/json' }, body: JSON.stringify(o) });
  if (!r.ok) { console.error('mail', r.status, (await r.text()).slice(0, 300)); throw new Bad(503, 'The email couldn’t be sent. Try again later.'); }
}
// links in reports only work with this seal, so nobody can lock out others by guessing
const seal = async (env, k) => (await sha('ban ' + k + ' ' + (env.RESEND_KEY || 'dev'))).slice(0, 32);
// The family, and the player of whoever Teeny belongs to. They can't be locked out, not by the link in an email either
const ownOf = async env => { const boss = bossOf(env), id = boss && await (await mailRec(env, boss)).owner(), me = id && await at(env.ACCOUNT, id).info(); return [...(me ? [me.k] : []), 'anthony']; }, safe = async (env, k) => FAM.includes(k) || (await ownOf(env)).includes(k);
// locks a player out, also from the tables they are sitting at right now, or lets them back in
async function lock(env, k, on) { const T = await at(env.GROUP, 'main').ban(k, on); await Promise.all(T.map(t => { const [w, c] = t.split('/'); return at(w === 'race' ? env.RACE : env.PARTY, c).kick(k).catch(e => console.error('kick', e.message)); })); }
async function banPage(req, env, url) {
  const k = url.searchParams.get('k') || '', page = (t, status = 200) => new Response('<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>TinySchemes</title><body style="font:18px/1.5 system-ui,sans-serif;max-width:420px;margin:60px auto;padding:0 20px;background:#fbf1dd;color:#27343b">' + t, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'" } });
  if (!okPlayer(k) || url.searchParams.get('s') !== await seal(env, k)) return page('<h2>This link doesn’t work</h2>', 403); const g = at(env.GROUP, 'main'); let out = await g.isOut(k); if (!out && await safe(env, k)) return page('<h2>This player can’t be locked out</h2><p>It’s you, or one of the family.</p>');
  if (req.method === 'POST') { await lock(env, k, !out); out = !out; if (out) await g.settle(k); } // a button, so that mail programs that look at links don't lock anybody out
  return page('<h2>' + (out ? 'Locked out' : 'Lock out this player?') + '</h2><p>Player <b>' + k + '</b> ' + (out ? 'can’t play with others any more.' : 'can play with others at the moment.') + '</p><form method="post"><button style="font:inherit;font-weight:bold;padding:12px 22px;border:0;border-radius:14px;background:#d62e67;color:#fff">' + (out ? 'Let them back in' : 'Lock out') + '</button></form>');
}
// the public app at tinyschemes.com has its own name
const titled = (b, s) => b.app === 'tiny' ? s.replace(/HC Games|Hartford City Games/g, 'TinySchemes') : s;
// The public app's email opens with "123456 is your TinySchemes verification code", the way most services write it, in the hope that Gmail offers to copy the code. Keep the code as six plain digits. Anthony's try of Jan 1, 2027: Google publishes no rules for it.
async function post(env, to, code, b) {
  const lang = String(b.lang), L = Object.hasOwn(MAIL, lang) ? lang : 'en', t = MAIL[L].map(s => titled(b, s)), first = b.app === 'tiny' && L === 'en' ? code + ' is your TinySchemes verification code' : '';
  const big = '<p style="font-size:36px;font-weight:bold;letter-spacing:6px;margin:18px 0" dir="ltr">' + code + '</p>', type = '<p>' + t[1] + '</p>', o = { from: titled(b, 'Hartford City Games') + ' <games@tinyschemes.com>', to: [to], subject: first || t[0] + code, text: (first ? first + '.\n\n' + t[1] : t[1] + '\n\n' + code) + '\n\n' + t[2], html: '<div lang="' + L + '" dir="' + (L === 'ar' ? 'rtl' : 'ltr') + '" style="font:17px/1.5 sans-serif;color:#27343b;max-width:420px">' + (first ? '<p>' + first + '.</p>' + big + type : type + big) + '<p style="color:#66737a;font-size:15px">' + t[2] + '</p></div>' };
  await send(env, o); return o;
}
const MINE = {
  me: async (env, b, p) => face(p),
  // step 1: send a code. The answer is the same whether or not the address is known
  async mail(env, b, p, req) {
    const e = address(b), ip = req.headers.get('cf-connecting-ip') || 'local'; if (!env.DEV && !(await at(env.CODE, 'ip:' + await sha(ip)).allow(15, 36e5)) || !(await at(env.CODE, 'by:' + p.id).allow(8, 36e5))) throw new Bad(429, 'Too many codes. Try again in an hour.');
    const c = await (await mailRec(env, e)).make(); if (!c) throw new Bad(429, 'A code was just sent. Wait a moment, then try again.'); const o = await post(env, e, c, b); return env.DEV && !env.RESEND_KEY ? { ok: true, code: c, sent: o } : { ok: true };
  },
  // step 2: the code. A new address saves this guest; a known one signs this phone in to the saved account
  async verify(env, b, p) {
    const e = address(b), rec = await mailRec(env, e); if (!(await rec.use(String(b.code || '').replace(/\D/g, ''), true))) throw new Bad(400, 'That code isn’t right, or it’s too old');
    const has = await rec.owner(), old = has && await at(env.ACCOUNT, has).info();
    if (old) { if (b.only && old.k !== b.only) throw new Bad(409, 'This email belongs to another player'); if (b.open && old.k !== p.k) return { ask: true }; await rec.done(); if (old.id === p.id) return { ...face(p), known: true }; const token = await at(env.ACCOUNT, old.id).token(); if (!p.email) { if (p.k !== old.k) await at(env.GROUP, 'main').became(p.k, old.k); await at(env.CODE, 'player:' + p.k).drop(p.id); await at(env.ACCOUNT, p.id).wipe(); } return { ...face(old), token, known: true }; }
    if (b.login) return { none: true }; // the code stays good, so the phone can go on and save with it
    if (p.email) throw new Bad(409, 'This account already has an email'); if (!(await at(env.CODE, 'player:' + p.k).own(p.id))) throw new Bad(409, 'This player is already saved with another email'); await rec.own(p.id); await rec.done(); return face(await at(env.ACCOUNT, p.id).save({ ...looks(b), email: e }));
  },
  // a message from Settings to us. Plain text only, the game as an attached file. Few enough a day that sign-in codes always get through
  async feedback(env, b, p, req) {
    const long = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, n), text = long(b.text, 3000); if (!text) throw new Bad(400, 'Write something first'); const back = b.email ? address(b) : '';
    const ip = req.headers.get('cf-connecting-ip') || 'local'; if (!(await at(env.CODE, 'fb:' + p.id).allow(5, 36e5)) || !env.DEV && (!(await at(env.CODE, 'fbip:' + await sha(ip)).allow(10, 36e5)) || !(await at(env.CODE, 'fball').allow(40, DAY)))) throw new Bad(429, 'Too many messages. Try again later.');
    const name = clean(b.name) || 'Player', info = [['Player', name + ' (' + p.k + ')'], ['Reply to', back || 'not given'], ['Version', clean(b.v, 10)], ['Where', clean(b.where, 60)], ['Phone', clean(b.ua, 300)], ['Language', clean(b.lang, 5)], ['Errors', long(b.errs, 1500) || 'none']], game = typeof b.game === 'string' && b.game.length < 80000 ? b.game : '';
    const o = { from: titled(b, 'HC Games') + ' feedback <feedback@tinyschemes.com>', to: ['games@tinyschemes.com'], subject: titled(b, 'HC Games') + ', ' + name + ': ' + clean(text.replace(/\s+/g, ' '), 60), text: text + '\n\n--\n' + info.map(x => x[0] + ': ' + x[1]).join('\n') + (game ? '\nThe game is attached.' : '') };
    if (back) o.reply_to = back; if (game) { const by = new TextEncoder().encode(game); let s = ''; for (let i = 0; i < by.length; i += 8192) s += String.fromCharCode(...by.subarray(i, i + 8192)); o.attachments = [{ filename: 'game.json', content: btoa(s) }]; }
    await send(env, o); return env.DEV && !env.RESEND_KEY ? { ok: true, sent: o } : { ok: true };
  },
  async profile(env, b, p) { return face(await at(env.ACCOUNT, p.id).save(looks(b))); },
  async signout(env, b, p) { if (!p.email) return { ok: true }; await at(env.ACCOUNT, p.id).forget(p.hash); return { ok: true }; },
  // for the same guest in the Home Screen app
  async pass(env, b, p) { const c = rnd(24); await at(env.CODE, 'pass:' + await sha(c)).lend(p.id); return { pass: c }; },
  // this iPhone wants to be told when it's the player's turn, or doesn't any more
  async push(env, b, p) { const tok = String(b.tok || '').toLowerCase(); if (!/^[0-9a-f]{64,200}$/.test(tok)) throw new Bad(400, 'Bad device'); await at(env.GROUP, 'main').device(p.k, tok, b.off ? null : { env: b.env === 'dev' ? 'dev' : 'live', lang: /^(en|de|es|zh|ar)$/.test(b.lang) ? b.lang : 'en' }); return { ok: true, on: canPush(env) }; },
  // players somebody doesn't want to see any more. Works both ways
  async hide(env, b, p) { const g = at(env.GROUP, 'main'); if (b.k !== undefined) { if (!okPlayer(b.k) || b.k === p.k) throw new Bad(400, 'Bad player'); if (!(await g.hide(p.k, b.k, !b.off))) throw new Bad(429, 'Try again later'); } return { hidden: await g.hides(p.k) }; },
  // everybody this player has played with, and on how many days. met: people the phone remembers from before we counted
  async friends(env, b, p) { const g = at(env.GROUP, 'main'); if (Array.isArray(b.met) && b.met.length) { if (!(await at(env.CODE, 'met:' + p.id).allow(5, DAY))) return { friends: await g.friends(p.k), book: await g.book(p.k) }; await g.met(p.k, b.met); } return { friends: await g.friends(p.k), book: await g.book(p.k) }; },
  async book(env, b, p) { return { book: await at(env.GROUP, 'main').book(p.k, { fav: b.fav, groups: b.groups }) }; },
  // ---- ratings, only in the public app. What this player has tried, how far they got and the stars they gave
  async play(env, b, p) { if (b.app !== 'tiny') return { ok: true }; if (!(await at(env.CODE, 'play:' + p.id).allow(300, DAY))) throw new Bad(429, 'Try again later'); if (!(await at(env.GROUP, 'main').play(p.k, b))) throw new Bad(400, 'Bad game'); return { ok: true }; },
  // the note is kept for the list of all games, and goes to games@ by email, twenty a day at most. Its own limits, so sign-in codes and feedback always get through
  async note(env, b, p, req) {
    const text = String(b.text ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 500); if (!text || !Object.hasOwn(GAME, b.g)) throw new Bad(400, 'Write something first'); const s = [1, 2, 3].includes(b.s) ? b.s : 0;
    const ip = req.headers.get('cf-connecting-ip') || 'local'; if (!(await at(env.CODE, 'note:' + p.id).allow(5, 36e5)) || !env.DEV && !(await at(env.CODE, 'noteip:' + await sha(ip)).allow(8, DAY)) || !(await at(env.CODE, 'noteall').allow(300, DAY))) throw new Bad(429, 'Too many messages. Try again later.');
    const v = clean(b.v, 10), lang = clean(b.lang, 5); await at(env.GROUP, 'main').wrote(p.k, { g: b.g, s, t: text, v, lang }); if (!(await at(env.CODE, 'notemail').allow(20, DAY))) return { ok: true };
    const o = { from: 'TinySchemes ratings <feedback@tinyschemes.com>', to: ['games@tinyschemes.com'], subject: '★'.repeat(s) + '☆'.repeat(3 - s) + ' ' + GAME[b.g] + ': ' + clean(text.replace(/\s+/g, ' '), 60), text: text + '\n\n--\nGame: ' + GAME[b.g] + '\nStars: ' + (s || 'none') + '\nVersion: ' + v + '\nLanguage: ' + lang };
    try { await send(env, o); } catch (e) { return { ok: true }; } // it's kept already, so nobody has to send it twice
    return env.DEV && !env.RESEND_KEY ? { ok: true, sent: o } : { ok: true };
  },
  // a player's own stars, and nobody else's. The list of all games is only in Teeny, see TEENY. Older versions of the app still look for it here and do without
  async ratings(env, b, p) { return { mine: await at(env.GROUP, 'main').rated(p.k) }; },
  // a report is kept for Teeny, and goes to games@ by email, with what that player wrote and drew at the table, and a link to lock them out. The player is hidden in any case. If it can't be kept, say so: nobody should think we have read it
  async report(env, b, p, req) {
    if (!okPlayer(b.k) || b.k === p.k) throw new Bad(400, 'Bad player'); const sorry = 'You won’t see this player any more, but the report didn’t reach us. Please write to games@tinyschemes.com'; await at(env.GROUP, 'main').hide(p.k, b.k, true);
    const ip = req.headers.get('cf-connecting-ip') || 'local'; if (!(await at(env.CODE, 'reports:' + p.id).allow(10, DAY)) || !env.DEV && !(await at(env.CODE, 'repip:' + await sha(ip)).allow(15, DAY)) || !(await at(env.CODE, 'reports').allow(30, DAY))) throw new Bad(429, sorry);
    const m = /^([a-z0-9]{1,12}) ([A-Z]{4})$/.exec(String(b.where || '')), saw = m && !['golf', 'shanghai', 'tram'].includes(m[1]) ? await at(env.PARTY, m[2]).saidBy(b.k, p.k).catch(() => null) : null;
    const g = (/^([a-z0-9]{1,12})(?: [A-Z]{4})?$/.exec(String(b.where || '')) || [])[1], id = await at(env.GROUP, 'main').reported({ k: b.k, name: clean(b.name, 20), why: clean(b.why, 40), note: clean(b.words, 400), g: Object.hasOwn(GAME, g || '') ? g : '', saw: !!saw, words: saw && saw.words, art: saw && saw.art, who: p.k, me: clean(b.me, 20) });
    const link = 'https://hc-games.quiteokay.workers.dev/ban?k=' + encodeURIComponent(b.k) + '&s=' + await seal(env, b.k), t = [['Player', clean(b.name, 20) + ' (' + b.k + ')'], ['Because of', clean(b.why, 40)], ['Game', clean(b.where, 60)], ['Note from the one who reported', clean(b.words, 400) || 'none'], ['What the player wrote at this table', saw && saw.words.length ? '\n  ' + saw.words.join('\n  ') : 'nothing'], ['Drawings', saw && saw.art.length ? saw.art.length + ', attached' : 'none'], ['Reported by', clean(b.me, 20) + ' (' + p.k + ')']].map(x => x[0] + ': ' + x[1]).join('\n');
    const o = { from: titled(b, 'HC Games') + ' reports <feedback@tinyschemes.com>', to: ['games@tinyschemes.com'], subject: 'Report: ' + clean(b.name, 20) + ', ' + clean(b.why, 40), text: t + '\n\nThe one who reported doesn’t see this player any more. Read it in Teeny, where you can also lock the player out or mark it as dealt with:\nhttps://teeny.tinyschemes.com/#report/' + id + '\n\nOr lock the player out for everybody right here:\n' + link + '\n' };
    if (saw && saw.art.length) o.attachments = saw.art.map((x, i) => ({ filename: 'drawing-' + (i + 1) + '.svg', content: btoa(x) }));
    try { await send(env, o); } catch (e) { return { ok: true }; } // it's in Teeny already
    return env.DEV && !env.RESEND_KEY ? { ok: true, sent: o } : { ok: true };
  },
  async delete(env, b, p) { await at(env.GROUP, 'main').forget(p.k); await at(env.CODE, 'player:' + p.k).drop(p.id); if (p.email) { await (await mailRec(env, p.email)).drop(); await at(env.GROUP, 'main').forgetWins(p.k); } await at(env.ACCOUNT, p.id).wipe(); return { ok: true }; }
};
// ---------------------------------------------------------------- Teeny, Anthony's admin page (teeny.tinyschemes.com, repository quiteokay/teeny)
// The page is public and holds no secret, so everything is decided here. It opens with a code sent to the address in the secret RATINGS_EMAIL, and to no other; without that secret it stays shut.
// Signing in there gives a key of its own, good for what is in TEENY and nothing else: it can't play, change or delete an account, and a player's sign-in doesn't open Teeny.
// It can switch games off and on, put a message on Home, and say which versions are old (now.js). Otherwise it only reads, except for reports: it can lock out a player somebody has reported (no one else, never the family or Anthony, and 30 a day at most), let players back in, and mark reports as dealt with.
const bossOf = env => String(env.RATINGS_EMAIL || '').trim().toLowerCase(), digits = c => String(c || '').replace(/\D/g, '');
async function teenyKey(env, req) { const m = /^Bearer ([a-z0-9]{40})$/.exec(req.headers.get('authorization') || ''), boss = bossOf(env), h = m && await sha(m[1]); if (!m || !boss || !(await at(env.GROUP, 'main').teenyOk(h, await sha(boss)))) throw new Bad(401, 'Sign in again'); return h; }
async function setNow(env, req, ...a) { await teenyKey(env, req); const { bad, ...r } = await at(env.GROUP, 'main').change(...a); if (bad) throw new Bad(400, bad); seen = null; return { ...r, games: LIST }; }
let seen = null; // what is set, kept here for some seconds: every phone asks, and it's the same for all
const TEENY = {
  // the answer is the same for every address, so nobody learns here which one it is. Eight digits, because this is the one door everybody may knock on
  async code(env, b, req, ctx) {
    const e = address(b), ip = req.headers.get('cf-connecting-ip') || 'local'; if (!env.DEV && !(await at(env.CODE, 'teenyip:' + await sha(ip)).allow(8, 36e5))) throw new Bad(429, 'Too many codes. Try again in an hour.');
    const c = await at(env.CODE, 'teeny:' + await sha(e)).make(8); if (!c) throw new Bad(429, 'A code was just asked for. Wait a moment, then try again.'); if (e !== bossOf(env)) return { ok: true };
    const o = { from: 'Teeny <games@tinyschemes.com>', to: [e], subject: c + ' is your Teeny verification code', text: c + ' is your Teeny verification code.\n\nType it into teeny.tinyschemes.com. It works for 10 minutes and opens your TinySchemes admin page.\n\nDidn’t ask for a code? Then somebody else typed your address. They can’t get in without the code, so just ignore this email.' };
    if (env.DEV && !env.RESEND_KEY) return { ok: true, code: c, sent: o }; ctx.waitUntil(send(env, o).catch(x => console.error('teeny mail', x.message))); return { ok: true }; // not waited for: a slower answer would give the address away
  },
  async open(env, b) {
    const e = address(b); if (!(await at(env.CODE, 'teeny:' + await sha(e)).use(digits(b.code))) || e !== bossOf(env)) throw new Bad(400, 'That code isn’t right, or it’s too old');
    const key = rnd(40); await at(env.GROUP, 'main').teenyIn(await sha(key), await sha(e)); return { key };
  },
  // all games, or with g what people wrote about one. Never who it was. Anthony's own plays and stars are left out of the numbers
  async ratings(env, b, req) {
    await teenyKey(env, req); const g = at(env.GROUP, 'main'), own = await ownOf(env);
    if (b.g !== undefined) { if (!Object.hasOwn(GAME, b.g)) throw new Bad(400, 'Bad game'); return { notes: await g.notes(b.g, own) }; } return { all: await g.ratings(own), games: LIST };
  },
  // all reports and who is locked out now, or with id one report in full
  async reports(env, b, req) {
    await teenyKey(env, req); const g = at(env.GROUP, 'main'); if (b.id === undefined) return { ...(await g.reports()), games: LIST };
    const r = Number.isInteger(b.id) && await g.report(b.id); if (!r) throw new Bad(404, 'This report is gone'); return { report: { ...r, safe: await safe(env, r.k) ? 1 : 0 }, games: LIST };
  },
  // lock out the player of a report. That settles everything reported about them
  async lock(env, b, req) {
    await teenyKey(env, req); const g = at(env.GROUP, 'main'), r = Number.isInteger(b.id) && await g.report(b.id); if (!r) throw new Bad(404, 'This report is gone'); if (await safe(env, r.k)) throw new Bad(403, 'This is you or one of the family. They can’t be locked out.');
    if (!r.out) { if (!(await at(env.CODE, 'teenylock').allow(30, DAY))) throw new Bad(429, 'That’s a lot of players for one day. Try again tomorrow.'); await lock(env, r.k, true); } await g.settle(r.k); return { ok: true };
  },
  async unlock(env, b, req) { await teenyKey(env, req); if (!okPlayer(b.k)) throw new Bad(400, 'Bad player'); await lock(env, b.k, false); return { ok: true }; },
  async handled(env, b, req) { await teenyKey(env, req); if (!Number.isInteger(b.id)) throw new Bad(400, 'Bad report'); await at(env.GROUP, 'main').handled(b.id, !!b.on); return { ok: true }; },
  // what is set for everybody: games that are off, the message on Home, old versions. Each call changes one thing and answers with all of it, so Teeny never shows a guess
  async now(env, b, req) { await teenyKey(env, req); return { ...(await at(env.GROUP, 'main').set()), games: LIST }; },
  switch: (env, b, req) => setNow(env, req, 'turn', b.g, b.on),
  say: (env, b, req) => setNow(env, req, 'tell', b.text, b.mins),
  version: (env, b, req) => setNow(env, req, 'version', b.app, b.v),
  async out(env, b, req) { await at(env.GROUP, 'main').teenyOut(await teenyKey(env, req)); return { ok: true }; }
};
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), from = req.headers.get('origin'), teeny = url.pathname.startsWith('/teeny/'), ok = from && (((teeny ? env.TEENY : env.ORIGINS) || '').split(',').includes(from) || (env.DEV && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(from)));
    const h = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'origin' }; if (ok) { h['access-control-allow-origin'] = from; h['access-control-allow-headers'] = 'content-type,authorization'; h['access-control-max-age'] = '86400'; }
    const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: h });
    try {
      if (url.pathname === '/ban' && ['GET', 'POST'].includes(req.method)) return await banPage(req, env, url);
      if (from && !ok) return say({ error: 'Not allowed from here' }, 403); if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
      if (['/ws', '/race', '/party'].includes(url.pathname)) {
        if (req.headers.get('upgrade') !== 'websocket') return say({ error: 'Live connection only' }, 426); const p = await who(env, (req.headers.get('sec-websocket-protocol') || '').split(',').map(s => s.trim())[1]);
        if (!p.mine && !FAM.includes(p.k) && await at(env.CODE, 'player:' + p.k).own(p.id)) await at(env.ACCOUNT, p.id).save({ mine: 1 }); // guests from before players had an owner
        const q = new Headers(req.headers); q.set('x-player', p.k); q.set('x-id', p.id); q.set('x-saved', p.email ? '1' : '0');
        if (url.pathname !== '/ws') { const c = url.searchParams.get('c') || ''; if (!/^[A-Z]{4}$/.test(c)) throw new Bad(400, 'Bad code'); return at(url.pathname === '/race' ? env.RACE : env.PARTY, c).fetch(new Request(req, { headers: q })); }
        return at(env.GROUP, 'main').fetch(new Request(req, { headers: q }));
      }
      if (url.pathname === '/now' && req.method === 'GET') { // no sign-in, and nothing about who asks is looked at or kept
        const t = Date.now(); if (!seen || env.DEV || t - seen.t > 1e4) seen = { t, N: await at(env.GROUP, 'main').set() }; return say(answer(seen.N, url.searchParams.get('app') || '', url.searchParams.get('v') || '', t));
      }
      if (teeny && req.method === 'POST') {
        const what = url.pathname.slice(7), text = await req.text(); if (text.length > 500) throw new Bad(413, 'Too long'); let b; try { b = JSON.parse(text || '{}'); } catch (e) { throw new Bad(400, 'Bad request'); }
        if (Object.hasOwn(TEENY, what)) return say(await TEENY[what](env, b || {}, req, ctx));
      }
      if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
        const what = url.pathname.slice(5), text = await req.text(); if (text.length > (what === 'feedback' ? 90000 : 2000)) throw new Bad(413, 'Too long'); let b; try { b = JSON.parse(text || '{}'); } catch (e) { throw new Bad(400, 'Bad request'); }
        if (what === 'guest') { if (!b || !okPlayer(b.k)) throw new Bad(400, 'Bad player');
          if (typeof b.pass === 'string' && b.pass.length < 50) { const id = await at(env.CODE, 'pass:' + await sha(b.pass)).take(), a = id && at(env.ACCOUNT, id), me = a && await a.info(); if (me && me.k === b.k) return say({ id, token: await a.token(), email: me.email || '' }); }
          if (!env.DEV && !(await at(env.CODE, 'new:' + await sha(req.headers.get('cf-connecting-ip') || 'local')).allow(LIMITS.guests, 36e5))) throw new Bad(429, 'Too many new players from here. Try again later.');
          // a player belongs to the first phone that has it: everybody at a table can see the id, so knowing it proves nothing. The family's links are meant to be shared
          const id = rnd(16); if (!FAM.includes(b.k) && !(await at(env.CODE, 'player:' + b.k).own(id))) throw new Bad(409, 'taken');
          return say({ id, token: await at(env.ACCOUNT, id).create(id, b.k) }); }
        const p = await who(env, (req.headers.get('authorization') || '').replace(/^Bearer /, ''));
        if (Object.hasOwn(MINE, what)) return say(await MINE[what](env, b || {}, p, req));
      }
      if (url.pathname === '/') return say({ ok: true, name: 'HC Games', mail: !!env.RESEND_KEY || !!env.DEV, push: canPush(env) }); throw new Bad(404, 'Not found');
    } catch (e) { return e instanceof Bad ? say({ error: e.message }, e.status) : (console.error(e), say({ error: 'Try again' }, 500)); }
  }
};
