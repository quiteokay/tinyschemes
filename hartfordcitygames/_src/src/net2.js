// Our own server (see server/). Same functions as the relays in net.js. It makes this phone a guest by itself: a random id and secret, kept per player.
var Srv = (function () {
  'use strict';
  var L = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), URL0 = window.IOSAPP && IOSAPP.srv ? IOSAPP.srv : L ? new URLSearchParams(location.search).get('srv') : window.TINYSRV || 'https://hc-games.quiteokay.workers.dev';
  var me = '', A = null, subs = {}, onUp = [], started = false, ws = null, up = false, wait = 1000, rx = 0, timer = null, fails = 0, asleep = false;
  function store(v) { A = v; try { if (v) localStorage.setItem('golf.acct.' + me, JSON.stringify(v)); else localStorage.removeItem('golf.acct.' + me); } catch (e) {} }
  function read(k) { try { return JSON.parse(localStorage.getItem('golf.' + k) || 'null'); } catch (e) { return null; } }
  function ask(p, b) { return !URL0 ? Promise.reject(0) : fetch(URL0 + '/api/' + p, { method: 'POST', headers: A ? { authorization: 'Bearer ' + A.token } : {}, body: JSON.stringify(window.TINY ? Object.assign({ app: 'tiny' }, b) : b || {}) }); }
  function send(o) { try { if (ws && ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) {} }
  function match(f, t) { if (f === t) return true; var a = f.split('/'), b = t.split('/'); return a.length === b.length && a.every(function (x, i) { return x === '+' || x === b[i]; }); }
  function open() {
    clearTimeout(timer); if (ws) { ws.onclose = ws.onmessage = null; try { ws.close(); } catch (e) {} ws = null; } up = false; rx = Date.now();
    if (!A) return void ask('guest', { k: me, pass: read('pass') || undefined }).then(function (r) { if (r.status === 409 && api.taken) { api.taken(); throw 'taken'; } if (!r.ok) throw 0; return r.json(); }).then(function (j) { store({ id: j.id, token: j.token }); try { localStorage.removeItem('golf.pass'); if (j.email) localStorage.setItem('golf.mail.' + me, JSON.stringify(j.email)); } catch (e) {} open(); }).catch(function (e) { if (e !== 'taken') retry(); });
    // turned away again and again: does the server still know this guest?
    if (fails > 2) { fails = 0; return void ask('me').then(function (r) { if (r.status === 401) store(null); open(); }).catch(retry); }
    var w; fails++; try { w = ws = new WebSocket(URL0.replace(/^http/, 'ws') + '/ws' + (window.TINY ? '?app=tiny' : ''), ['hc', A.token]); } catch (e) { return retry(); }
    w.onmessage = function (m) {
      rx = Date.now(); if (m.data === 'pong') return; var o; try { o = JSON.parse(m.data); } catch (e) { return; }
      if (o.op === 'hi') { up = true; wait = 1000; fails = 0; Object.keys(subs).forEach(function (t) { send({ op: 'sub', t: t }); }); onUp.forEach(function (f) { f(); }); }
      else if (o.op === 'msg') for (var f in subs) if (match(f, o.t)) try { subs[f](o.o, o.t); } catch (e) {}
    };
    w.onclose = function (e) { up = false; if (e && e.code === 4010) { if (api.out) api.out(); return; } retry(); }; // 4010: locked out
  }
  function retry() { if (asleep) return; clearTimeout(timer); timer = setTimeout(open, wait + Math.random() * 500); wait = Math.min(60000, wait * 1.8); }
  var api = {
    // the iPhone app goes to the background: hang up at once, so the server knows and can send "It's your turn"
    sleep: function () { if (!started || asleep) return; asleep = true; clearTimeout(timer); up = false; if (ws) { ws.onclose = ws.onmessage = null; try { ws.close(); } catch (e) {} ws = null; } }, wake: function () { if (!asleep) return; asleep = false; wait = 1000; fails = 0; open(); },
    url: URL0, taken: null, out: null, rings: false, // taken: somebody else has this player already. rings: the server can send notifications
    start: function (k) {
      if (started || !URL0 || !k) return; started = true; me = k; try { A = JSON.parse(localStorage.getItem('golf.acct.' + me) || 'null'); } catch (e) {} open();
      setInterval(function () { if (!up) return; if (Date.now() - rx > 50000) open(); else send('ping'); }, 18000);
      if (window.TINYAPP) document.addEventListener('visibilitychange', function () { if (document.visibilityState !== 'hidden') return; clearTimeout(timer); up = false; if (ws) { ws.onclose = ws.onmessage = null; try { ws.close(); } catch (e) {} ws = null; } }); // say goodbye at once, so the server knows to ring when it's their turn
      document.addEventListener('visibilitychange', function () { if (!asleep && document.visibilityState === 'visible' && (!up || Date.now() - rx > 21000)) { wait = 1000; open(); } });
      addEventListener('online', function () { wait = 1000; if (!up && !asleep) open(); });
    },
    on: function (t, fn) { subs[t] = fn; if (up) send({ op: 'sub', t: t }); },
    off: function (t) { delete subs[t]; if (up) send({ op: 'off', t: t }); },
    pub: function (t, o, retain) { if (up) send({ op: 'pub', t: t, o: o, r: retain ? 1 : 0 }); },
    onUp: function (f) { onUp.push(f); }, up: function () { return up ? 1 : 0; }, ask: function (p, b) { return ask(p, b).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw { say: j.error || 'Try again' }; return j; }); }, function () { throw { say: 'No connection. Try again.' }; }); },
    ready: function () { return !!A; }, can: function () { return URL0 ? fetch(URL0 + '/').then(function (r) { return r.json(); }).then(function (j) { api.rings = !!j.push; return !!j.mail; }) : Promise.resolve(false); }, become: store, again: open, drop: function () { try { ws.close(); } catch (e) {} }
  }; return api;
})();
// Both at once: phones that haven't updated yet still play along, and if one way is down the other carries on. Copies that arrive twice are merged like any other
var Net = window.TINY ? Srv : {
  start: function (k) { Relay.start(); Srv.start(k); }, on: function (t, f) { Relay.on(t, f); Srv.on(t, f); }, off: function (t) { Relay.off(t); Srv.off(t); },
  pub: function (t, o, r) { Srv.pub(t, o, r); return Relay.pub(t, o, r); }, onUp: function (f) { Relay.onUp(f); Srv.onUp(f); }, up: function () { return Relay.up() + Srv.up(); }, drop: function () { Relay.drop(); Srv.drop(); }
};
