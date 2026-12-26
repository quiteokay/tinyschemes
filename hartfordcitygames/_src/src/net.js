// Online play: a tiny MQTT client that talks to several free public relays at once.
// Phones never connect to each other directly, so it works on any mix of Wi-Fi and mobile data.
var Relay = (function () {
  'use strict';
  var NS = 'tinyschemes-family-3m9x7d', q = new URLSearchParams(location.search).get('relay');
  var URLS = q && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? q.split(',') : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  var enc = new TextEncoder(), dec = new TextDecoder(), subs = {}, links = [], key = null, onUp = [], started = false, chain = Promise.resolve();
  var ready = crypto.subtle ? crypto.subtle.digest('SHA-256', enc.encode(NS + '/family')).then(function (h) { return crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']); }).then(function (k) { key = k; }).catch(function () {}) : Promise.resolve();
  function seal(o) { var iv = crypto.getRandomValues(new Uint8Array(12)); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(JSON.stringify(o))).then(function (c) { var u = new Uint8Array(12 + c.byteLength); u.set(iv); u.set(new Uint8Array(c), 12); return u; }); }
  function open(u) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12)).then(function (p) { return JSON.parse(dec.decode(p)); }); }
  function str(s) { var b = enc.encode(s), u = new Uint8Array(b.length + 2); u[0] = b.length >> 8; u[1] = b.length & 255; u.set(b, 2); return u; }
  function packet(type, parts) { var n = parts.reduce(function (a, p) { return a + p.length; }, 0), len = [], x = n; do { var d = x % 128; x = x / 128 | 0; len.push(x ? d | 128 : d); } while (x); var u = new Uint8Array(1 + len.length + n), o = 0; u[o++] = type; len.forEach(function (b) { u[o++] = b; }); parts.forEach(function (p) { u.set(p, o); o += p.length; }); return u; }
  function Link(url) {
    var L = { url: url, up: false, ws: null, wait: 1000, buf: new Uint8Array(0), rx: 0, pid: 1, timer: null };
    L.send = function (p) { try { if (L.ws && L.ws.readyState === 1) L.ws.send(p); } catch (e) {} };
    L.sub = function (t) { var id = L.pid = L.pid % 65535 + 1; L.send(packet(0x82, [new Uint8Array([id >> 8, id & 255]), str(NS + '/' + t), new Uint8Array([0])])); };
    L.open = function () {
      clearTimeout(L.timer); if (L.ws) { L.ws.onclose = L.ws.onmessage = L.ws.onopen = null; try { L.ws.close(); } catch (e) {} } L.up = false; L.buf = new Uint8Array(0);
      var ws; try { ws = L.ws = new WebSocket(url, 'mqtt'); } catch (e) { return L.retry(); } ws.binaryType = 'arraybuffer'; L.rx = Date.now();
      ws.onopen = function () { L.send(packet(0x10, [str('MQTT'), new Uint8Array([4, 2, 0, 40]), str('g' + Math.random().toString(36).slice(2, 14) + Date.now().toString(36))])); };
      ws.onmessage = function (m) { L.rx = Date.now(); var a = new Uint8Array(m.data), b = new Uint8Array(L.buf.length + a.length); b.set(L.buf); b.set(a, L.buf.length); L.buf = b; L.parse(); };
      ws.onclose = function () { L.up = false; L.retry(); };
    };
    L.retry = function () { clearTimeout(L.timer); L.timer = setTimeout(L.open, L.wait + Math.random() * 500); L.wait = Math.min(30000, L.wait * 1.8); };
    L.parse = function () {
      for (;;) {
        var b = L.buf; if (b.length < 2) return; var n = 0, m = 1, i = 1; for (;;) { if (i >= b.length) return; var d = b[i++]; n += (d & 127) * m; m *= 128; if (!(d & 128)) break; if (i > 5) return L.open(); }
        if (b.length < i + n) return; var type = b[0] >> 4, body = b.slice(i, i + n); L.buf = b.slice(i + n);
        if (type === 2) { if (body[1] === 0) { L.up = true; L.wait = 1000; Object.keys(subs).forEach(L.sub); onUp.forEach(function (f) { f(); }); } else { try { L.ws.close(); } catch (e) {} } }
        else if (type === 3) { var tl = body[0] << 8 | body[1], t = dec.decode(body.slice(2, 2 + tl)), qos = b[0] >> 1 & 3, pl = body.slice(2 + tl + (qos ? 2 : 0)); if (!pl.length || (pl.length > 12 && pl.length < 200000)) got(t.slice(NS.length + 1), pl); }
      }
    };
    return L;
  }
  function match(f, t) { if (f === t) return true; var a = f.split('/'), b = t.split('/'); return a.length === b.length && a.every(function (x, i) { return x === '+' || x === b[i]; }); }
  function got(t, pl) { chain = chain.then(function () { return pl.length ? open(pl) : null; }).then(function (o) { for (var f in subs) if (match(f, t)) subs[f](o, t); }).catch(function () {}); }
  function start() {
    if (started) return; started = true;
    ready.then(function () {
      if (!key) return; links = URLS.map(Link); links.forEach(function (L) { L.open(); });
      setInterval(function () { links.forEach(function (L) { if (!L.up) return; if (Date.now() - L.rx > 50000) L.open(); else L.send(new Uint8Array([0xC0, 0])); }); }, 18000);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') links.forEach(function (L) { if (!L.up || Date.now() - L.rx > 21000) { L.wait = 1000; L.open(); } }); });
      addEventListener('online', function () { links.forEach(function (L) { L.wait = 1000; if (!L.up) L.open(); }); });
    });
  }
  return {
    start: start,
    on: function (t, fn) { subs[t] = fn; links.forEach(function (L) { if (L.up) L.sub(t); }); },
    off: function (t) { delete subs[t]; links.forEach(function (L) { if (L.up) { var id = L.pid = L.pid % 65535 + 1; L.send(packet(0xA2, [new Uint8Array([id >> 8, id & 255]), str(NS + '/' + t)])); } }); },
    pub: function (t, o, retain) { return ready.then(function () { if (!key) return; return (o === null ? Promise.resolve(new Uint8Array(0)) : seal(o)).then(function (u) { var p = packet(0x30 | (retain ? 1 : 0), [str(NS + '/' + t), u]); links.forEach(function (L) { if (L.up) L.send(p); }); }); }); },
    onUp: function (f) { onUp.push(f); },
    up: function () { return links.filter(function (L) { return L.up; }).length; },
    drop: function () { links.forEach(function (L) { try { L.ws.close(); } catch (e) {} }); }
  };
})();
