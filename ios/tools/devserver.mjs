// The game server on this computer, for testing the app without Cloudflare: node ios/tools/devserver.mjs [port]
// It runs the real code in hartfordcitygames/_src/server/src. Only the parts of Cloudflare it uses are imitated here. Nothing is saved.
import http from 'node:http'; import crypto from 'node:crypto'; import path from 'node:path'; import { registerHooks } from 'node:module'; import { pathToFileURL, fileURLToPath } from 'node:url'; import { DatabaseSync } from 'node:sqlite';
registerHooks({ resolve: (s, c, next) => s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', shortCircuit: true } : next(s, c) });
const port = +(process.argv[2] || 8799), src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../hartfordcitygames/_src/server/src/index.js'), copy = v => v === undefined ? undefined : structuredClone(v);

// ---- a pair of connected sockets, like Cloudflare's
class Sock {
  constructor() { this.readyState = 1; this.q = []; }
  accept() {} serializeAttachment(v) { this.att = copy(v); } deserializeAttachment() { return copy(this.att === undefined ? null : this.att); }
  send(m) { if (this.readyState !== 1) throw new Error('closed'); this.out ? this.out(m) : this.q.push(['m', m]); }
  close(code = 1000, why = '') { if (this.readyState !== 1) return; this.readyState = 3; if (this.bye) this.bye(code, why); else this.q.push(['c', code, why]); if (this.home) this.home.delete(this); }
  flow(out, bye) { this.out = out; this.bye = bye; for (const [t, a, b] of this.q) t === 'm' ? out(a) : bye(a, b); this.q = []; }
}
globalThis.WebSocketPair = class { constructor() { const server = new Sock(); this[0] = server; this[1] = server; } }; // both ends are the same thing here: this file is the client's end
globalThis.WebSocketRequestResponsePair = class { constructor(a, b) { this.a = a; this.b = b; } };
const Real = globalThis.Response; globalThis.Response = class extends Real { constructor(b, i = {}) { super(b, i.status === 101 ? { ...i, status: 200 } : i); if (i.webSocket) this.webSocket = i.webSocket; } };

// ---- Durable Objects: one per name, in memory
function space(Cls, env) {
  const all = new Map();
  return { idFromName: n => n, get(name) {
    if (!all.has(name)) {
      const kv = new Map(), socks = new Map(); let db = null, timer = null, when = null, obj; const sql = { exec(q, ...a) { db ||= new DatabaseSync(':memory:'); if (/^\s*select|\breturning\b/i.test(q)) { const rows = db.prepare(q).all(...a).map(r => ({ ...r })); return { toArray: () => rows }; } db.prepare(q).run(...a); return { toArray: () => [] }; } };
      const alarm = t => { clearTimeout(timer); when = t; timer = setTimeout(() => { when = null; obj.alarm && obj.alarm(); }, Math.min(2 ** 31 - 1, Math.max(0, t - Date.now()))); timer.unref && timer.unref(); };
      const ctx = { storage: { kv: { get: k => copy(kv.get(k)), put: (k, v) => void kv.set(k, copy(v)), delete: k => kv.delete(k) }, sql, setAlarm: async t => alarm(t), getAlarm: async () => when, deleteAll: async () => { kv.clear(); clearTimeout(timer); when = null; } }, acceptWebSocket(ws, tags = []) { socks.set(ws, tags); ws.home = socks; ws.obj = obj; }, getWebSockets: t => [...socks].filter(([, g]) => !t || g.includes(t)).map(([w]) => w), setWebSocketAutoResponse(p) { ctx.auto = p; }, waitUntil: p => void Promise.resolve(p).catch(e => console.error(e)) };
      obj = new Cls(ctx, env); obj.__ctx = ctx; all.set(name, obj);
    }
    const obj = all.get(name); return new Proxy({}, { get: (_, f) => f === 'then' ? undefined : async (...a) => f === 'fetch' ? obj.fetch(...a) : copy(await obj[f](...a.map(copy))) });
  } };
}
const mod = await import(pathToFileURL(src)), env = { DEV: 1, ORIGINS: 'https://tinyschemes.com,tiny://app,https://android.tinyschemes.com', ...Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(APNS_|RESEND_|BLOCKED$|RATINGS_EMAIL$)/.test(k))) };
for (const [k, c] of Object.entries({ ACCOUNT: 'Account', GROUP: 'Group', CODE: 'Code', RACE: 'Race', PARTY: 'Party' })) env[k] = space(mod[c], env);

const make = (req, body) => { const h = new Headers(); for (const [k, v] of Object.entries(req.headers)) h.set(k, Array.isArray(v) ? v.join(', ') : v); return new Request('http://127.0.0.1:' + port + req.url, { method: req.method, headers: h, ...(body && body.length ? { body } : {}) }); };
// what Anthony sets in Teeny (server/src/now.js), without signing in: POST /dev/now with [["turn","moth",false],["tell","Back soon",10],["version","ios","9"]], or the same in SET when it starts
const set = async L => { for (const a of L) { const r = await env.GROUP.get('main').change(...a); if (r.bad) throw new Error(r.bad); } };
if (process.env.SET) { (await import(pathToFileURL(path.join(path.dirname(src), 'now.js')))).STORE.ios = 'https://apps.apple.com/app/id1'; await set(JSON.parse(process.env.SET)); }
const web = http.createServer(async (req, res) => { const b = []; for await (const c of req) b.push(c); if (req.url === '/dev/now') { await set(JSON.parse(Buffer.concat(b))); return res.end('ok'); } if (process.env.LOG) console.log(new Date().toISOString().slice(11, 19), req.method, req.url, 'origin:', req.headers.origin || '-'); const r = await mod.default.fetch(make(req, Buffer.concat(b)), env); res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); });
// ---- the little that is needed of the WebSocket protocol: text, ping and close
web.on('upgrade', async (req, sock) => {
  if (process.env.LOG) console.log('WS', req.url, 'origin:', req.headers.origin || '-'); const orig = make(req); orig.headers.set('upgrade', 'websocket'); let r; try { r = await mod.default.fetch(orig, env); } catch (e) { console.error(e); }
  if (!r || !r.webSocket) { sock.end('HTTP/1.1 ' + (r ? r.status : 500) + ' No\r\ncontent-length: 0\r\nconnection: close\r\n\r\n'); return; }
  const ws = r.webSocket, frame = (op, data) => { const b = Buffer.from(data), n = b.length, h = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([128 | op, 127, 0, 0, 0, 0]), Buffer.from([n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255])]); if (!sock.destroyed) sock.write(Buffer.concat([h, b])); };
  sock.write('HTTP/1.1 101 Switching Protocols\r\nupgrade: websocket\r\nconnection: Upgrade\r\nsec-websocket-accept: ' + crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\nsec-websocket-protocol: hc\r\n\r\n');
  let bye = false; ws.flow(m => frame(1, m), (code, why) => { bye = true; frame(8, Buffer.concat([Buffer.from([code >> 8, code & 255]), Buffer.from(why)])); setTimeout(() => sock.end(), 3000).unref(); }); // the other side hangs up first, as with the real server
  let buf = Buffer.alloc(0), parts = [], over = false; const obj = ws.obj, done = code => { if (over) return; over = true; if (ws.home) ws.home.delete(ws); ws.readyState = 3; if (obj && obj.webSocketClose) Promise.resolve(obj.webSocketClose(ws, code)).catch(e => console.error(e)); };
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]); for (;;) {
      if (buf.length < 2) return; let n = buf[1] & 127, o = 2; if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); o = 10; } const mask = buf[1] & 128; if (buf.length < o + (mask ? 4 : 0) + n) return;
      const k = mask ? buf.subarray(o, o + 4) : null; if (mask) o += 4; const p = Buffer.from(buf.subarray(o, o + n)); if (k) for (let i = 0; i < n; i++) p[i] ^= k[i & 3]; const op = buf[0] & 15, fin = buf[0] & 128; buf = buf.subarray(o + n);
      if (op === 8) { const c = n > 1 ? p.readUInt16BE(0) : 1005; if (!over && !bye) frame(8, p.subarray(0, 2)); done(c); // only one goodbye: Chrome takes a second one for a broken line, and the reason is lost
        sock.end(); return; } if (op === 9) { frame(10, p); continue; } if (op > 2) continue; parts.push(p); if (!fin) continue; const m = Buffer.concat(parts).toString(); parts = [];
      const auto = obj.__ctx.auto; if (auto && m === auto.a) { frame(1, auto.b); continue; } if (ws.readyState === 1) Promise.resolve(obj.webSocketMessage(ws, m)).catch(e => console.error(e));
    }
  }); sock.on('close', () => done(1006)); sock.on('error', () => done(1006));
});
// FRIEND=1: "Rosa" sits down at every new table of the party games, so that the app's tests aren't alone
if (process.env.FRIEND) web.on('upgrade', q => {
  const u = new URL(q.url, 'http://x'), c = u.searchParams.get('c'), here = '127.0.0.1:' + port; if (u.pathname !== '/party' || !u.searchParams.get('new')) return;
  setTimeout(async () => { const k = 'g-fox-' + crypto.randomBytes(3).toString('hex'), t = await (await fetch('http://' + here + '/api/guest', { method: 'POST', body: JSON.stringify({ k }) })).json(), w = new WebSocket('ws://' + here + '/party?c=' + c + '&g=' + u.searchParams.get('g'), ['hc', t.token]); w.onopen = () => w.send(JSON.stringify({ op: 'hi', n: 'Rosa', a: 'fox' }));
    w.onmessage = e => { const S = JSON.parse(e.data).S; if (S && S.g === 'hatch' && S.phase === 'play' && S.D.stage === 'ready' && S.D.K.includes(k) && !S.D.ok[k]) w.send(JSON.stringify({ op: 'ok', n: S.D.n })); }; }, 1500); // Hatch Night begins when both have read the story
});
web.listen(port, '127.0.0.1', () => console.log('game server on http://127.0.0.1:' + port));
