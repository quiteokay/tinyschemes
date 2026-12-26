// Online play over our own server (see server/). Same functions as net.js, so the games don't know the difference.
// Needs golf.acct = { url, token, g }: where the server is, this phone's secret, and the group being played in.
var Net = (function () {
  'use strict';
  var A = null, subs = {}, onUp = [], onP = [], onO = [], started = false, ws = null, up = false, wait = 1000, rx = 0, timer = null;
  try { A = JSON.parse(localStorage.getItem('golf.acct') || 'null'); } catch (e) {}
  function send(o) { try { if (ws && ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) {} }
  function match(f, t) { if (f === t) return true; var a = f.split('/'), b = t.split('/'); return a.length === b.length && a.every(function (x, i) { return x === '+' || x === b[i]; }); }
  function open() {
    clearTimeout(timer); if (!A || !A.g) return; if (ws) { ws.onclose = ws.onmessage = ws.onopen = null; try { ws.close(); } catch (e) {} } up = false; rx = Date.now();
    var w; try { w = ws = new WebSocket(A.url.replace(/^http/, 'ws') + '/ws?g=' + A.g, ['hc', A.token]); } catch (e) { return retry(); }
    w.onmessage = function (m) {
      rx = Date.now(); if (m.data === 'pong') return; var o; try { o = JSON.parse(m.data); } catch (e) { return; }
      if (o.op === 'hi' || o.op === 'members') onP.forEach(function (f) { f(o.o); });
      if (o.op === 'hi') { up = true; wait = 1000; Object.keys(subs).forEach(function (t) { send({ op: 'sub', t: t }); }); onUp.forEach(function (f) { f(); }); }
      else if (o.op === 'msg') for (var f in subs) if (match(f, o.t)) try { subs[f](o.o, o.t); } catch (e) {}
    };
    w.onclose = function (e) { up = false; if (e.code !== 4003) retry(); else onO.forEach(function (f) { f(); }); };
  }
  function retry() { clearTimeout(timer); timer = setTimeout(open, wait + Math.random() * 500); wait = Math.min(30000, wait * 1.8); }
  function start() {
    if (started) return; started = true; open();
    setInterval(function () { if (!up) return; if (Date.now() - rx > 50000) open(); else send('ping'); }, 18000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && (!up || Date.now() - rx > 21000)) { wait = 1000; open(); } });
    addEventListener('online', function () { wait = 1000; if (!up) open(); });
  }
  return {
    start: start,
    on: function (t, fn) { subs[t] = fn; if (up) send({ op: 'sub', t: t }); },
    off: function (t) { delete subs[t]; if (up) send({ op: 'off', t: t }); },
    pub: function (t, o, retain) { if (up) send({ op: 'pub', t: t, o: o, r: retain ? 1 : 0 }); return Promise.resolve(); },
    onUp: function (f) { onUp.push(f); }, onPeople: function (f) { onP.push(f); }, onOut: function (f) { onO.push(f); }, up: function () { return up ? 1 : 0; }, drop: function () { try { ws.close(); } catch (e) {} }
  };
})();
