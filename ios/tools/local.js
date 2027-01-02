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
/*SERVER*/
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
