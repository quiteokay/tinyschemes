// HC Games server: guests, saved accounts, live tables and win totals.
// A guest is a random id plus a secret kept on the phone, made without asking. Only a hash of the secret is stored here.
// Adding an email turns a guest into a saved account: the same email signs in on any phone or computer with a 6-digit code. No passwords.
// Everybody plays in one shared space ("main"), like before: people with a family link see each other's tables, others join with a code.
import { DurableObject } from 'cloudflare:workers';
import { Names } from './rude.js';
import { nudge, waits, pass } from './push.js';
export { Race } from './race.js'; // Tram Dash
export { Party } from './party.js'; // the other beta games

const DAY = 864e5, LIMITS = { message: 100000, burst: 80, tokens: 10, sockets: 5, kept: 5000, made: 60, guests: 60 }; // made: new tables per player and day, guests: new ones per network and hour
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
  // iPhones that want to hear about a turn (src/push.js): Apple's address for the phone, and whether it runs a test build
  phone(p, on) { const all = (this.kv.get('phones') || []).filter(x => x.t !== p.t); if (on) all.push({ t: p.t, dev: p.dev ? 1 : 0 }); this.kv.put('phones', all.slice(-5)); }
  phones(what) { const now = Date.now(), all = this.kv.get('phones') || [], last = this.kv.get('nudged') || {}; if (!all.length || now - (last[what] || 0) < 5000) return []; for (const w in last) if (now - last[w] > DAY) delete last[w]; last[what] = now; this.kv.put('nudged', last); return all; }
  save(x) { const me = { ...this.kv.get('me'), ...x }; this.kv.put('me', me); return me; }
  info() { return this.kv.get('me') || null; }
  async wipe() { await this.ctx.storage.deleteAll(); }
}
// ---------------------------------------------------------------- small records: one per email address (as a hash), per player and per network
export class Code extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage.kv; }
  // no more than n in this many ms
  async allow(n, ms) { const now = Date.now(), all = (this.kv.get('at') || []).filter(t => now - t < ms); if (all.length >= n) return false; all.push(now); this.kv.put('at', all); if (!this.kv.get('acct')) await this.ctx.storage.setAlarm(now + DAY); return true; }
  async make() { const now = Date.now(), last = this.kv.get('code'); if (last && now - last.ts < 30000) return null; if (!(await this.allow(6, 36e5))) return null; const c = rnd(6, '0123456789'); this.kv.put('code', { h: await sha(c), ts: now, tries: 0 }); return c; }
  async use(c, keep) { const v = this.kv.get('code'); if (!v || Date.now() - v.ts > 6e5 || v.tries >= 5) return false; if (await sha(c) !== v.h) { v.tries++; this.kv.put('code', v); return false; } if (!keep) this.kv.delete('code'); return true; }
  done() { this.kv.delete('code'); }
  // the pass for Apple's push service, the same one for 45 minutes
  async jwt() { let j = this.kv.get('jwt'); if (!j || Date.now() - j.ts > 27e5) { j = { t: await pass(this.env), ts: Date.now() }; this.kv.put('jwt', j); } return j.t; }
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
    this.sql.exec('CREATE TABLE IF NOT EXISTS hides (a TEXT, b TEXT, PRIMARY KEY (a, b))'); // player a doesn't want to meet player b any more
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  rows(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  // live connection. The Worker has already checked who this is
  async fetch(req) {
    const id = req.headers.get('x-id'), k = req.headers.get('x-player'), saved = req.headers.get('x-saved') === '1', app = req.headers.get('x-app') === '1', [client, server] = Object.values(new WebSocketPair()), old = this.ctx.getWebSockets(id); if (old.length >= LIMITS.sockets) old[0].close(4000, 'too many');
    this.ctx.acceptWebSocket(server, [id]); server.serializeAttachment({ id, k, saved, app, subs: [] }); server.send(JSON.stringify({ op: 'hi', k }));
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + DAY);
    return new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'hc' } });
  }
  may(a, t, o) { // what this player may write
    const m = /^(t|open|live|wins)\/([\w-]{1,24})$/.exec(t); if (!m) return false;
    if (m[1] === 'wins') return m[2] === a.k && (FAM.includes(a.k) || !!a.saved) && o !== null; if (!/^[A-Z]{4}$/.test(m[2])) return false;
    if (m[1] === 'live') return !!o && o.k === a.k;
    const now = this.rows('SELECT v FROM kept WHERE t=?', 't/' + m[2])[0], cur = now && JSON.parse(now.v), seated = S => !!S && Array.isArray(S.seats) && S.seats.some(s => s && s.k === a.k);
    if (m[1] === 'open') return o === null && !cur || seated(cur) || seated({ seats: ((o && o.seats) || []).map(s => ({ k: s && s[0] })) });
    if (o === null) return !cur || seated(cur);
    if (cur && !seated(cur) && this.apart(a.k, this.people(cur))) return false;
    if (typeof o !== 'object' || typeof o.code !== 'string' || o.code.slice(0, 4) !== m[2] || !Array.isArray(o.seats) || o.seats.length > 6 || !o.seats.every(s => s && (s.ai || okPlayer(s.k)))) return false;
    return cur && cur.code === o.code ? seated(cur) || seated(o) && cur.phase === 'lobby' : seated(o);
  }
  // an invitation on everybody's homepage: only what belongs there, in the right shape. null if it isn't one
  invite(o, c) {
    if (!o || typeof o !== 'object' || typeof o.code !== 'string' || !/^[A-Z]{4}\.[a-z0-9]{1,12}$/.test(o.code) || o.code.slice(0, 4) !== c || !Array.isArray(o.seats) || !o.seats.length || o.seats.length > 6) return null;
    const seats = o.seats.map(s => Array.isArray(s) && typeof s[0] === 'string' && /^[\w-]{1,24}$/.test(s[0]) ? [s[0], Names.nice(clean(s[1], 20) || 'Player'), /^[a-z]{1,12}$/.test(s[2]) ? s[2] : ''] : null), now = Date.now(); if (seats.includes(null)) return null;
    return { code: o.code, game: o.game === 'shanghai' ? 'shanghai' : 'golf', phase: ['lobby', 'tee', 'play', 'holeend'].includes(o.phase) ? o.phase : 'lobby', hole: Number.isInteger(o.hole) && o.hole >= 0 && o.hole < 20 ? o.hole : 0, seats, ts: Number.isFinite(o.ts) ? Math.min(o.ts, now) : now };
  }
  forgetWins(k) { this.sql.exec('DELETE FROM kept WHERE t=?', 'wins/' + k); }
  // "Hide player": two people of whom one has hidden the other never get to the same table. 'me' if it was this player, 'them' if it was somebody there
  hide(a, b, on) { if (on) { if (this.rows('SELECT count(*) n FROM hides WHERE a=?', a)[0].n < 500) this.sql.exec('INSERT OR IGNORE INTO hides VALUES (?,?)', a, b); } else this.sql.exec('DELETE FROM hides WHERE a=? AND b=?', a, b); }
  apart(k, others) { let r = ''; for (const x of this.rows('SELECT a,b FROM hides WHERE a=? OR b=?', k, k)) if (others.includes(x.a === k ? x.b : x.a)) { if (x.a === k) return 'me'; r = 'them'; } return r; }
  people(S) { return S && Array.isArray(S.seats) ? S.seats.filter(s => s && !s.ai).map(s => Array.isArray(s) ? s[0] : s.k) : []; }
  forget(k) { this.sql.exec('DELETE FROM hides WHERE a=?', k); }
  peek(c) { const x = this.rows('SELECT v FROM kept WHERE t=?', 't/' + c)[0]; return x ? x.v : ''; }
  // Who gets to see that a table exists? People who sit there and people who know its code. Everybody else only sees tables that aren't private, and the iPhone app never shows those of strangers
  sees(b, t, o) {
    if (!o || !this.mayRead(b, t)) return false; if (b.subs.includes(t)) return true; if (!b.subs.includes(t.replace(/\/.*/, '/+'))) return false; if (!/^(open|race|party)\//.test(t)) return true;
    return !b.app && !o.priv || this.people(o).includes(b.k);
  }
  spread(t, o, was) { // tell everybody who may know. Somebody who saw the table before but may not now hears that it is gone
    const out = JSON.stringify({ op: 'msg', t, o }), gone = JSON.stringify({ op: 'msg', t, o: null }), list = /^(open|race|party)\//.test(t);
    for (const s of this.ctx.getWebSockets()) { const b = s.deserializeAttachment(); if (!b) continue; const yes = list ? b.subs.includes(t) || this.sees(b, t, o) : (b.subs.includes(t) || b.subs.includes(t.replace(/\/.*/, '/+'))) && this.mayRead(b, t); if (yes || list && this.sees(b, t, was)) try { s.send(yes ? out : gone); } catch (e) {} }
  }
  here(k, t) { return this.ctx.getWebSockets().some(s => { const b = s.deserializeAttachment(); return !!b && b.k === k && b.subs.includes(t); }); }
  // Golf and Shanghai: somebody who isn't here is up, or a friend sat down at a table that waits
  call(c, was, o) {
    const g = o.game === 'shanghai' ? 'shanghai' : 'golf', old = waits(was), P = this.people(was); for (const k of waits(o)) if (!old.includes(k) && !this.here(k, 't/' + c)) this.ctx.waitUntil(nudge(this.env, k, { kind: 'turn', g, code: c }));
    if (was && was.code === o.code && o.phase === 'lobby') { const neu = o.seats.find(s => !s.ai && !P.includes(s.k)); if (neu) for (const k of P) if (k !== neu.k && !this.here(k, 't/' + c)) this.ctx.waitUntil(nudge(this.env, k, { kind: 'join', g, code: c, name: neu.name })); }
  }
  // a guest's own wins go only to that guest's devices, the family's only to the family
  mayRead(a, t) { const m = /^wins\/(.+)$/.exec(t); return !m || FAM.includes(m[1]) && FAM.includes(a.k) || m[1] === a.k; }
  // an older copy of a game must not replace a newer one
  older(a, b) { if (!a || a.code !== b.code) return false; for (const f of ['g', 'hole']) if ((a[f] || 0) !== (b[f] || 0)) return (b[f] || 0) < (a[f] || 0); return a.phase === b.phase && (b.n || 0) < (a.n || 0); }
  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > LIMITS.message) return ws.close(1009, 'too big');
    const r = this.rate.get(ws) || { n: 0, t: 0 }, now = Date.now(); if (now - r.t > 10000) { r.t = now; r.n = 0; } this.rate.set(ws, r); if (++r.n > LIMITS.burst) return ws.close(4008, 'too fast');
    let m; try { m = JSON.parse(msg); } catch (e) { return; } const a = ws.deserializeAttachment(); if (!a) return; if (!m || typeof m.t !== 'string' || m.t.length > 40) return;
    if (m.op === 'sub') { if (!/^((open|wins|race|party)\/(\+|[\w-]{1,24})|(t|live)\/[\w-]{1,24})$/.test(m.t) || (a.subs.length >= 20 && !a.subs.includes(m.t))) return; if (!a.subs.includes(m.t)) { a.subs.push(m.t); ws.serializeAttachment(a); }
      const c = /^(t|open|race|party)\/([A-Z]{4})$/.exec(m.t); if (c) { // asking for a table by its code. Nobody needs to try out dozens of them
        const x = this.rows('SELECT v FROM kept WHERE t=?', m.t)[0], P = x ? this.people(JSON.parse(x.v)) : []; if (!x) { if (now - (r.mt || 0) > 36e5) { r.mt = now; r.miss = 0; } if (++r.miss > 60) return ws.close(4008, 'too fast'); }
        const no = P.includes(a.k) ? '' : this.apart(a.k, P); if (no) { a.subs = a.subs.filter(t => t !== m.t); ws.serializeAttachment(a); if (no === 'me') ws.send(JSON.stringify({ op: 'no', t: m.t, why: 'hidden' })); return; } }
      const all = m.t.endsWith('/+') ? this.rows('SELECT t,v FROM kept WHERE substr(t,1,?)=?', m.t.length - 1, m.t.slice(0, -1)) : this.rows('SELECT t,v FROM kept WHERE t=?', m.t); for (const x of all) if (this.sees(a, x.t, JSON.parse(x.v))) ws.send('{"op":"msg","t":' + JSON.stringify(x.t) + ',"o":' + x.v + '}'); return; }
    if (m.op === 'off') { a.subs = a.subs.filter(t => t !== m.t); return ws.serializeAttachment(a); }
    if (m.op !== 'pub') return; let o = m.o === undefined ? null : m.o; const inv = o !== null && /^open\/(.*)$/.exec(m.t); if (inv) { o = this.invite(o, inv[1]); const T = o && this.peek(inv[1]); if (T) { const S = JSON.parse(T); if (S.code === o.code) { if (S.priv) o.priv = 1; if (S.phase !== 'lobby') o.up = waits(S); } } } if (inv && !o || !this.may(a, m.t, o)) return ws.send(JSON.stringify({ op: 'no', t: m.t }));
    if (o && m.t.startsWith('t/')) for (const s of o.seats) s.name = Names.nice(s.name);
    if (m.r && o !== null && !this.rows('SELECT 1 FROM kept WHERE t=?', m.t).length) { // nobody needs that many new tables
      if (m.t.startsWith('t/')) { this.sql.exec('INSERT INTO made VALUES (?,1) ON CONFLICT(k) DO UPDATE SET n=n+1', a.k); if (this.rows('SELECT n FROM made WHERE k=?', a.k)[0].n > LIMITS.made) return ws.send(JSON.stringify({ op: 'no', t: m.t })); }
      if (this.rows('SELECT count(*) n FROM kept')[0].n >= LIMITS.kept) return ws.send(JSON.stringify({ op: 'no', t: m.t })); }
    const row = /^(t|open)\//.test(m.t) && this.rows('SELECT v FROM kept WHERE t=?', m.t)[0], was = row ? JSON.parse(row.v) : null;
    if (m.r) { if (o === null) this.sql.exec('DELETE FROM kept WHERE t=?', m.t); else { const T = m.t.startsWith('t/'); if (T && was && was.priv && was.code === o.code) o.priv = 1; if (!T || !was || !this.older(was, o)) { this.sql.exec('INSERT OR REPLACE INTO kept VALUES (?,?,?)', m.t, JSON.stringify(o), now); if (T) this.call(m.t.slice(2), was, o); } } }
    this.spread(m.t, o, was);
  }
  // races that wait for players, told by the race itself. Phones can only read these
  note(t, o) {
    const x = this.rows('SELECT v FROM kept WHERE t=?', t)[0]; if (o === null) this.sql.exec('DELETE FROM kept WHERE t=?', t); else this.sql.exec('INSERT OR REPLACE INTO kept VALUES (?,?,?)', t, JSON.stringify(o), Date.now());
    this.spread(t, o, x ? JSON.parse(x.v) : null);
  }
  webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {} }
  async alarm() { this.sql.exec("DELETE FROM kept WHERE t NOT LIKE 'wins/%' AND ts<?", Date.now() - 21 * DAY); this.sql.exec('DELETE FROM made'); await this.ctx.storage.setAlarm(Date.now() + DAY); }
}

// ---------------------------------------------------------------- the front door
const at = (ns, name) => ns.get(ns.idFromName(name));
async function who(env, token) { const m = /^([a-z0-9]{16})\.([a-z0-9]{40})$/.exec(token || ''); if (!m) throw new Bad(401, 'sign in'); const p = await at(env.ACCOUNT, m[1]).check(m[2]); if (!p) throw new Bad(401, 'sign in'); if ((env.BLOCKED || '').split(/[\s,]+/).includes(p.k)) throw new Bad(403, 'This player can’t play here any more. Questions? games@tinyschemes.com'); return p; } // BLOCKED: a secret in Cloudflare with the ids of players who are out for good, from the reports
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
// the public app at tinyschemes.com has its own name
const titled = (b, s) => b.app === 'tiny' ? s.replace(/HC Games|Hartford City Games/g, 'TinySchemes') : s;
async function post(env, to, code, b) {
  const lang = String(b.lang), L = Object.hasOwn(MAIL, lang) ? lang : 'en', t = MAIL[L].map(s => titled(b, s));
  await send(env, { from: titled(b, 'Hartford City Games') + ' <games@tinyschemes.com>', to: [to], subject: t[0] + code, text: t[1] + '\n\n' + code + '\n\n' + t[2], html: '<div lang="' + L + '" dir="' + (L === 'ar' ? 'rtl' : 'ltr') + '" style="font:17px/1.5 sans-serif;color:#27343b;max-width:420px"><p>' + t[1] + '</p><p style="font-size:36px;font-weight:bold;letter-spacing:6px;margin:18px 0" dir="ltr">' + code + '</p><p style="color:#66737a;font-size:15px">' + t[2] + '</p></div>' });
}
const MINE = {
  me: async (env, b, p) => face(p),
  // step 1: send a code. The answer is the same whether or not the address is known
  async mail(env, b, p, req) {
    const e = address(b), ip = req.headers.get('cf-connecting-ip') || 'local'; if (!env.DEV && !(await at(env.CODE, 'ip:' + await sha(ip)).allow(15, 36e5)) || !(await at(env.CODE, 'by:' + p.id).allow(8, 36e5))) throw new Bad(429, 'Too many codes. Try again in an hour.');
    const c = await (await mailRec(env, e)).make(); if (!c) throw new Bad(429, 'A code was just sent. Wait a moment, then try again.'); await post(env, e, c, b); return env.DEV && !env.RESEND_KEY ? { ok: true, code: c } : { ok: true };
  },
  // step 2: the code. A new address saves this guest; a known one signs this phone in to the saved account
  async verify(env, b, p) {
    const e = address(b), rec = await mailRec(env, e); if (!(await rec.use(String(b.code || '').replace(/\D/g, ''), true))) throw new Bad(400, 'That code isn’t right, or it’s too old');
    const has = await rec.owner(), old = has && await at(env.ACCOUNT, has).info();
    if (old) { if (b.only && old.k !== b.only) throw new Bad(409, 'This email belongs to another player'); if (b.open && old.k !== p.k) return { ask: true }; await rec.done(); if (old.id === p.id) return { ...face(p), known: true }; const token = await at(env.ACCOUNT, old.id).token(); if (!p.email) { await at(env.CODE, 'player:' + p.k).drop(p.id); await at(env.ACCOUNT, p.id).wipe(); } return { ...face(old), token, known: true }; }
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
  // the iPhone app: where to send "It's your turn", or not any more
  async push(env, b, p) { if (typeof b.t !== 'string' || !/^[0-9a-f]{64,200}$/.test(b.t)) throw new Bad(400, 'Bad request'); await at(env.ACCOUNT, p.id).phone({ t: b.t, dev: !!b.dev }, b.on !== false); return { ok: true }; },
  async hide(env, b, p) { if (!okPlayer(b.k) || b.k === p.k) throw new Bad(400, 'Bad player'); await at(env.GROUP, 'main').hide(p.k, b.k, b.on !== false); return { ok: true }; },
  // somebody behaves badly: it comes to us by email, with the table as the server knows it (so nobody can make it up)
  async report(env, b, p, req) {
    if (!okPlayer(b.k) || b.k === p.k) throw new Bad(400, 'Bad player'); const why = { name: 'Rude name', clue: 'Rude clue', play: 'Unfair play', other: 'Something else' }[String(b.why)]; if (!why) throw new Bad(400, 'Bad request');
    const ip = req.headers.get('cf-connecting-ip') || 'local'; if (!(await at(env.CODE, 'rp:' + p.id).allow(10, 36e5)) || !env.DEV && (!(await at(env.CODE, 'rpip:' + await sha(ip)).allow(20, 36e5)) || !(await at(env.CODE, 'rpall').allow(60, DAY)))) throw new Bad(429, 'Too many messages. Try again later.');
    const c = /^[A-Z]{4}$/.test(b.code || '') ? b.code : '', T = c ? await at(env.GROUP, 'main').peek(c) || await at(env.PARTY, c).peek() || await at(env.RACE, c).peek() : '', name = clean(b.name, 20) || 'Player';
    const text = 'Reported player: ' + name + ' (' + b.k + ')\nWhy: ' + why + '\nTable: ' + (c || 'not given') + (b.g ? ' (' + clean(b.g, 12) + ')' : '') + '\nReported by: ' + Names.nice(clean(b.me) || 'Player') + ' (' + p.k + ')\n\n' + (String(b.text ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 500) || 'No message.') + '\n\n' + (T ? 'The table is attached.' : 'The table is closed already.') + '\nTo keep this player out for good, add ' + b.k + ' to the secret BLOCKED of the hc-games Worker in Cloudflare.';
    const o = { from: titled(b, 'HC Games') + ' report <feedback@tinyschemes.com>', to: ['games@tinyschemes.com'], subject: 'Report: ' + why + ', ' + name, text }; if (T) { const by = new TextEncoder().encode(T.slice(0, 90000)); let s = ''; for (let i = 0; i < by.length; i += 8192) s += String.fromCharCode(...by.subarray(i, i + 8192)); o.attachments = [{ filename: 'table.json', content: btoa(s) }]; }
    await send(env, o); return env.DEV && !env.RESEND_KEY ? { ok: true, sent: o } : { ok: true };
  },
  // for the same guest in the Home Screen app
  async pass(env, b, p) { const c = rnd(24); await at(env.CODE, 'pass:' + await sha(c)).lend(p.id); return { pass: c }; },
  async delete(env, b, p) { await at(env.CODE, 'player:' + p.k).drop(p.id); await at(env.GROUP, 'main').forget(p.k); if (p.email) { await (await mailRec(env, p.email)).drop(); await at(env.GROUP, 'main').forgetWins(p.k); } await at(env.ACCOUNT, p.id).wipe(); return { ok: true }; }
};
export default {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get('origin'), ok = from && ((env.ORIGINS || '').split(',').includes(from) || (env.DEV && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(from)));
    const h = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'origin' }; if (ok) { h['access-control-allow-origin'] = from; h['access-control-allow-headers'] = 'content-type,authorization'; h['access-control-max-age'] = '86400'; }
    const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: h });
    try {
      if (from && !ok) return say({ error: 'Not allowed from here' }, 403); if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
      if (['/ws', '/race', '/party'].includes(url.pathname)) {
        if (req.headers.get('upgrade') !== 'websocket') return say({ error: 'Live connection only' }, 426); const p = await who(env, (req.headers.get('sec-websocket-protocol') || '').split(',').map(s => s.trim())[1]);
        if (!p.mine && !FAM.includes(p.k) && await at(env.CODE, 'player:' + p.k).own(p.id)) await at(env.ACCOUNT, p.id).save({ mine: 1 }); // guests from before players had an owner
        const q = new Headers(req.headers); q.set('x-player', p.k); q.set('x-id', p.id); q.set('x-saved', p.email ? '1' : '0'); q.set('x-app', url.searchParams.get('app') === '1' ? '1' : '0'); // app: the iPhone app
        if (url.pathname !== '/ws') { const c = url.searchParams.get('c') || ''; if (!/^[A-Z]{4}$/.test(c)) throw new Bad(400, 'Bad code'); return at(url.pathname === '/race' ? env.RACE : env.PARTY, c).fetch(new Request(req, { headers: q })); }
        return at(env.GROUP, 'main').fetch(new Request(req, { headers: q }));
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
      if (url.pathname === '/') return say({ ok: true, name: 'HC Games', mail: !!env.RESEND_KEY || !!env.DEV }); throw new Bad(404, 'Not found');
    } catch (e) { return e instanceof Bad ? say({ error: e.message }, e.status) : (console.error(e), say({ error: 'Try again' }, 500)); }
  }
};
