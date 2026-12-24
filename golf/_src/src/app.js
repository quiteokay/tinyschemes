(function () {
  'use strict';
  var VERSION = '__VER__', G = Golf, $ = function (id) { return document.getElementById(id); };
  var FAM = { mom: 'Mom', anthony: 'Anthony', heidi: 'Heidi', satia: 'Satia', ayman: 'Ayman', lena: 'Lena' }, AI = { gma: ['Grandma', 'easy'], gpa: ['Grandpa', 'hard'] };
  var LINK = window.GOLF_ME || null, T = null, view = 'home', tut = null, sheetId = '', seenAt = {}, tables = {}, changed = 0, lastPub = 0, missT = 0, holeShown = '', busyAnim = 0;
  var PETS = ['fox', 'bunny', 'panda', 'koala', 'frog', 'penguin', 'cat', 'bear'], CUTE = 'Waffles Pickles Biscuit Noodle Muffin Peanut Pudding Button Mochi Pancake Dumpling Sprout Nugget Bubbles Twinkle Pumpkin Cupcake Pretzel Jellybean Snickers Tater Pebbles Olive Cocoa Doodle Marbles Truffle Popcorn Clover Sunny'.split(' ');
  function get(k, d) { try { var v = localStorage.getItem('golf.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function put(k, v) { try { if (v === null) localStorage.removeItem('golf.' + k); else localStorage.setItem('golf.' + k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var UA = navigator.userAgent, IPHONE = /iPhone|iPod/.test(UA), IPAD = /iPad/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  var SA = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  var me = LINK ? { k: LINK, name: FAM[LINK] } : get('me', null) || guest(), led = get('ledger', {}), sound = get('sound', true);
  var tap = window.PointerEvent ? 'click' : 'click';

  function any(a) { return a[Math.random() * a.length | 0]; }
  // no personal link: hand out a cute name and animal. ?p= carries them over when the page is added to the Home Screen
  function guest() {
    var c = /^(g-[a-z]+-[a-z0-9]{4,8})\.(.{1,16})$/.exec(new URLSearchParams(location.search).get('p') || ''), g = c ? { k: c[1], name: c[2] } : { k: 'g-' + any(PETS) + '-' + Math.random().toString(36).slice(2, 8).padEnd(6, '0'), name: any(CUTE) }; put('me', g); return g;
  }

  // ---------------------------------------------------------------- pictures
  function pic(k) { var p = /^g-([a-z]+)-/.exec(k); return '/golf/img/av-' + (FAM[k] || AI[k] ? k : p && PETS.indexOf(p[1]) >= 0 ? p[1] : 'guest') + '.webp'; }
  function av(k, w) { return '<img class="av" alt="" src="' + pic(k) + '"' + (w ? ' style="width:' + w + 'px;height:' + w + 'px"' : '') + '>'; }
  function cls(v) { return v === -5 ? 'ace' : v <= 3 ? 'lo' : v <= 6 ? 'md' : v <= 9 ? 'hi2' : 'bad'; }
  function num(v) { return v < 0 ? '−' + -v : '' + v; }
  function face(v, x, a) { return '<div class="card up ' + cls(v) + ' ' + (x || '') + '" ' + (a || '') + '><b>' + num(v) + '</b><img alt="" src="/golf/img/f' + v + '.webp"></div>'; }
  function mc(v, x, a) { return v === null ? '<div class="mc ' + (x || '') + '" ' + (a || '') + '></div>' : '<div class="mc up ' + cls(v) + ' ' + (x || '') + '" ' + (a || '') + '>' + num(v) + '</div>'; }
  var I = {
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.300l2.1 2.100M16.6 16.600l2.1 2.100M5.3 18.700l2.1-2.100M16.6 7.400l2.1-2.1"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5.5" y="4" width="4.5" height="16" rx="1.5"/><rect x="14" y="4" width="4.5" height="16" rx="1.5"/></svg>',
    dots: '<svg width="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="#eef1f4"/><g fill="#27343b"><circle cx="10" cy="17" r="2.4"/><circle cx="17" cy="17" r="2.4"/><circle cx="24" cy="17" r="2.4"/></g></svg>',
    lines: '<svg width="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="#eef1f4"/><path d="M10 12h14M10 17h14M10 22h14" stroke="#27343b" stroke-width="2.4" stroke-linecap="round"/></svg>',
    down: '<svg width="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="#e3e6ea"/><path d="M10.5 14l6.5 6.5 6.5-6.5" fill="none" stroke="#27343b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    share: '<svg width="32" viewBox="0 0 24 24" fill="none" stroke="#0a7aff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V2.5M8 6l4-3.5L16 6M7.5 10H5v11h14V10h-2.5"/></svg>',
    plus: '<svg width="32" viewBox="0 0 24 24" fill="none" stroke="#27343b" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
    add: '<span style="background:#0a7aff;color:#fff;border-radius:16px;padding:5px 12px;font-size:15px;font-weight:800">Add</span>'
  };

  // ---------------------------------------------------------------- sound
  var AC = null, MG = null;
  function audioOn() {
    if (!sound) return;
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
    try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); MG = AC.createGain(); MG.gain.value = .55; MG.connect(AC.destination); } if (AC.state !== 'running') AC.resume(); } catch (e) {}
  }
  ['touchend', 'click', 'keydown'].forEach(function (e) { document.addEventListener(e, audioOn, true); });
  function tone(f, t, d, v, type) { var o = AC.createOscillator(), g = AC.createGain(), s = AC.currentTime + t; o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .012); g.gain.exponentialRampToValueAtTime(.0008, s + d); o.connect(g); g.connect(MG); o.start(s); o.stop(s + d + .02); }
  function swish(d, v, f) { var n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (var i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); var s = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .8; g.gain.value = v; s.connect(q); q.connect(g); g.connect(MG); s.start(); }
  function sfx(n) {
    if (!sound || !AC || AC.state !== 'running' || document.visibilityState !== 'visible') return;
    try {
      if (n === 'card') swish(.09, 1, 2400); else if (n === 'put') { swish(.06, .9, 1300); tone(190, 0, .09, .35, 'triangle'); }
      else if (n === 'pair') { tone(660, 0, .16, .4); tone(990, .1, .28, .4); } else if (n === 'turn') { tone(784, 0, .14, .3); tone(1047, .12, .22, .3); }
      else if (n === 'cup') { [520, 430, 500, 390].forEach(function (f, i) { tone(f, i * .07, .08, .35 - i * .05, 'triangle'); }); tone(1046, .34, .4, .3); }
      else if (n === 'win') [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * .13, .32, .38, 'triangle'); });
      else if (n === 'end') [440, 554, 659].forEach(function (f, i) { tone(f, i * .11, .25, .3, 'triangle'); });
    } catch (e) {}
  }

  // ---------------------------------------------------------------- layout
  function layout() {
    var h = window.innerHeight, w = window.innerWidth, rs = document.documentElement.style;
    rs.setProperty('--appH', h + 'px');
    if (SA && (IPHONE || IPAD)) { rs.setProperty('--drop', '14px'); if (IPHONE && w < h && Math.max(screen.width, screen.height) - h > 30) rs.setProperty('--sab', '0px'); else rs.removeProperty('--sab'); }
    var wide = w > h * 1.25 && h < 620; document.body.classList.toggle('wide', wide);
    if (!T || view !== 'table') return;
    var cs = getComputedStyle($('app')), H = h - parseFloat(cs.paddingTop), W = Math.min(w, wide ? 940 : 560), n = Math.max(1, T.seats.length - 1), sab = parseFloat(getComputedStyle($('mine')).paddingBottom) || 12;
    var areaW = wide ? W * .5 : W, ow = Math.min(168, (areaW - 16 - (n - 1) * 6) / n), mw = Math.min(30, Math.floor((ow - 16 - 9) / 4)), mh = Math.round(mw * 1.4), tight = ow < 92, oh = (tight ? 66 : 54) + mh * 2 + 3, cw, ch, R = 1.4;
    $('opps').classList.toggle('tight', tight); rs.setProperty('--ow', Math.floor(ow) + 'px');
    if (wide) { ch = Math.min((H - 54 - 44 - 8 - sab) / 2, (H - 54 - oh - 70 - 34)); cw = Math.min(ch / R, (W * .5 - 44) / 4); }
    else { var left = H - 54 - oh - 58 - 44 - 8 - sab - 30 - 22; ch = left / 3; cw = Math.min((W - 20 - 24) / 4, ch / R, 112); }
    ch = cw * R; rs.setProperty('--cw', Math.floor(cw) + 'px'); rs.setProperty('--ch', Math.floor(ch) + 'px'); rs.setProperty('--mw', mw + 'px'); rs.setProperty('--mh', mh + 'px');
  }
  addEventListener('resize', layout); addEventListener('orientationchange', function () { setTimeout(layout, 300); });
  function backUrl(k) { return k === 'photo' ? get('photo', '') : '/golf/img/back-' + k + '.webp'; }
  function curBack() { var b = get('back', 'family'); return b === 'photo' && !get('photo', '') ? 'family' : b; }
  function setBack() { document.documentElement.style.setProperty('--back', 'url(' + backUrl(curBack()) + ')'); }
  function show(v) { view = v; ['home', 'lobby', 'table'].forEach(function (x) { $(x).classList.toggle('hid', x !== v); }); if (v !== 'table') $('coach').classList.add('hid'); }
  // change only what is different, so pictures and pop-ups never blink
  function paint(el, html) { if (el._h === html && el.firstChild) return; el._h = html; var t = document.createElement('template'); t.innerHTML = html; blend(el, t.content); }
  function blend(a, b) {
    var x = a.firstChild, y = b.firstChild, nx, ny;
    while (y) { ny = y.nextSibling; if (!x) a.appendChild(y); else { nx = x.nextSibling; if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || x.nodeName === 'INPUT' || x.nodeName === 'CANVAS' || (x.namespaceURI !== 'http://www.w3.org/1999/xhtml')) a.replaceChild(y, x); else if (x.nodeType === 3) { if (x.data !== y.data) x.data = y.data; } else { var i, n, A = y.attributes, B = x.attributes; for (i = B.length - 1; i >= 0; i--) if (!y.hasAttribute(n = B[i].name)) x.removeAttribute(n); for (i = 0; i < A.length; i++) if (x.getAttribute(A[i].name) !== A[i].value) x.setAttribute(A[i].name, A[i].value); blend(x, y); } x = nx; } y = ny; }
    while (x) { nx = x.nextSibling; a.removeChild(x); x = nx; }
  }
  var tt; function toast(m, ms) { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { $('toast').classList.remove('on'); }, ms || 2600); }
  function sheet(id, html, lock) {
    var o = $('ov'), old = o.firstChild, fresh = o.classList.contains('hid') && Date.now() - shut > 80; if (sheetId === 'inst' && id !== 'inst') carry(false);
    if (old && sheetId === id) { var y = old.scrollTop; old._h = null; paint(old, html); old.scrollTop = y; } else o.innerHTML = '<div class="sheet' + (fresh ? ' pop' : '') + '" id="sh-' + id + '">' + html + '</div>';
    sheetId = id; o.classList.remove('hid'); o.onclick = function (e) { if (!lock && e.target === o) closeSheet(); };
  }
  var shut = 0;
  function closeSheet() { if (sheetId === 'inst') carry(false); if (sheetId) shut = Date.now(); sheetId = ''; $('ov').classList.add('hid'); $('ov').innerHTML = ''; if (T && view === 'table') draw(); }
  function head(t) { return '<div class="top"><h2>' + t + '</h2><button class="cl" data-a="close" aria-label="Close">✕</button></div>'; }

  // ---------------------------------------------------------------- game state
  function mySeat() { return T ? T.seats.findIndex(function (s) { return s.k === me.k; }) : -1; }
  function humans(S) { return S.seats.filter(function (s) { return !s.ai; }); }
  function online() { return !!T && !T.tut && (T.phase === 'lobby' || humans(T).length > 1); }
  function room(S) { return (S || T).code.split('.')[0]; }
  function paused() { return !!(T && T.meta.pause.on); }
  function away(k) { return k !== me.k && Date.now() - (seenAt[k] || 0) > 17000; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function save() { if (T && !T.tut) put('table', T); }
  function publish() { if (!online()) return; lastPub = Date.now(); Net.pub('t/' + room(), T, true); announce(); }
  function announce() { if (!T || T.tut) return; if (T.phase === 'done') Net.pub('open/' + room(), null, true); else if (online()) Net.pub('open/' + room(), { code: T.code, phase: T.phase, hole: T.hole, seats: T.seats.map(function (s) { return [s.k, s.name]; }), ts: Date.now() }, true); }
  function set(S, pub) {
    var prev = T; T = S; if (!prev || G.cmp(prev, S) !== 0 || !same(prev.up, S.up)) changed = Date.now(); save(); if (pub) publish();
    if (S.phase === 'done') record(S);
    if (S.phase === 'lobby') { if (view !== 'lobby') show('lobby'); drawLobby(); }
    else { if (view === 'lobby') show('table'); if (view === 'table') draw(prev); }
  }
  var pubT = null;
  function receive(S) {
    if (!G.valid(S) || !T || T.tut || S.code !== T.code) return; var m = G.merge(T, S);
    if (!same(m, T)) set(m, false);
    if (!same(m, S) && !pubT) pubT = setTimeout(function () { pubT = null; publish(); }, 250 + Math.random() * 500);
  }
  function sit(S) { T = null; seenAt = {}; Net.start(); set(S, false); Net.on('t/' + room(S), receive); Net.on('live/' + room(S), function (o) { if (o && typeof o.k === 'string') { var was = away(o.k); seenAt[o.k] = Date.now(); if (was && view === 'table') draw(); else if (was && view === 'lobby') drawLobby(); if (o.new && o.k !== me.k) { publish(); beat(); } } }); beat(true); if (humans(S).length > 1 || S.phase === 'lobby') publish(); }
  function beat(n) { if (T && online() && document.visibilityState === 'visible') Net.pub('live/' + room(), { k: me.k, new: n ? 1 : 0 }); }
  function unsit() { if (T && !T.tut) { Net.off('t/' + room()); Net.off('live/' + room()); } T = null; }
  function code4() { var a = 'BCDFGHJKLMNPRSTVWXZ', s = ''; for (var i = 0; i < 4; i++) s += a[Math.random() * a.length | 0]; return s; }
  function newTable() {
    unsit(); var S = G.lobby(code4() + '.' + Date.now().toString(36), me.k, me.name), mate = get('mates', ['gma']); S.t0 = Date.now();
    mate.forEach(function (k) { if (AI[k]) S.seats.push({ k: k, name: AI[k][0], ai: AI[k][1] }); }); show('lobby'); sit(S);
  }
  function edit(fn) { var S = G.clone(T); if (fn(S) === false) return; S.n++; set(S, true); }
  function addMe(S) { if (S.seats.some(function (s) { return s.k === me.k; })) return true; if (humans(S).length >= 6) return false; if (S.seats.length >= 6) { var i = S.seats.findIndex(function (s) { return s.ai; }); if (i < 0) return false; S.seats.splice(i, 1); } S.seats.push({ k: me.k, name: me.name, ai: null }); return true; }
  function join(code) {
    code = code.toUpperCase().split('.')[0]; toast('Finding the table…', 7000); unsit(); Net.start(); var best = null, done = false;
    Net.on('t/' + code, function (S) { if (G.valid(S) && (!best || (S.t0 || 0) > (best.t0 || 0))) best = S; else if (best && S.code === best.code && G.valid(S)) best = G.merge(best, S); if (best && !done) { done = true; setTimeout(go, 900); } });
    var fail = setTimeout(function () { if (!done) { done = true; Net.off('t/' + code); toast('No table found with the code ' + code); goHome(); } }, 9000);
    function go() {
      clearTimeout(fail); var S = best; $('toast').classList.remove('on'); closeSheet();
      if (S.phase !== 'lobby' && !S.seats.some(function (s) { return s.k === me.k; })) { Net.off('t/' + code); toast('That game has already started', 3500); return goHome(); }
      if (S.phase === 'lobby') { S = G.clone(S); if (!S.seats.some(function (s) { return s.k === me.k; })) { if (!addMe(S)) { toast('That table is full'); return goHome(); } S.n++; } }
      show(S.phase === 'lobby' ? 'lobby' : 'table'); sit(S);
    }
  }
  function resume() { var S = get('table', null); if (!S || !G.valid(S)) { put('table', null); return goHome(); } show(S.phase === 'lobby' ? 'lobby' : 'table'); holeShown = ''; sit(S); }
  function act(a) { var i = mySeat(); if (i < 0 || paused()) return false; var S = G.act(T, i, a); if (!S) return false; set(S, true); return true; }
  function meta(fn) { var S = G.clone(T); fn(S.meta); set(G.settle(S), true); }
  function setPause(on) { meta(function (m) { m.pause = { on: on, by: me.name, ts: Math.max(Date.now(), m.pause.ts + 1) }; }); }
  function cover(i, on) { meta(function (m) { m.cover[i] = { on: on, ts: Math.max(Date.now(), ((m.cover[i] || {}).ts || 0) + 1) }; }); }
  function goHome() { if (tut) endTut(); unsit(); closeSheet(); show('home'); drawHome(); }

  // everything that happens by itself: computers, heartbeats, waiting for people
  setInterval(function () {
    if (!T || view === 'home' || document.visibilityState !== 'visible') return; var now = Date.now(), i = mySeat();
    if (online() && now - (beat.t || 0) > 5000) { beat.t = now; beat(); if (T.phase === 'lobby' && now - lastPub > 20000) publish(); }
    if (T.phase === 'lobby') { if (i < 0 && now - changed > 700) edit(function (S) { return addMe(S); }); return; }
    if (i >= 0 && T.meta.cover[i] && T.meta.cover[i].on && !T.tut) { cover(i, false); toast('Welcome back, ' + me.name + '!'); }
    if (T.tut || paused()) return;
    if (online() && now - missT > 2000) { missT = now; var m = missing(); if (m.length !== drawMsg.miss) drawMsg(); }
    if (T.phase !== 'play' || !G.isAI(T, T.turn) || (!online() && sheetId)) return;
    var rank = 0; for (var j = 0; j < i; j++) if (!T.seats[j].ai && !away(T.seats[j].k)) rank++;
    if (now - changed > (T.need === 'src' ? 1150 : 1000) + rank * 4000) { var S = G.act(T, T.turn, G.think(T, T.turn)); if (S) set(S, true); }
  }, 200);
  function missing() { return T.seats.map(function (s, i) { return i; }).filter(function (i) { var s = T.seats[i]; if (G.isAI(T, i) || !away(s.k) || Date.now() - changed < 9000) return false; return T.phase === 'play' ? T.turn === i : T.phase === 'tee' ? G.bits(T.up[i]) < 2 : T.phase === 'holeend' ? !T.ready[i] : false; }); }

  // ---------------------------------------------------------------- win totals, shared between the family's phones
  function record(S) {
    if (S.tut) return; var id = S.code + '#' + S.g; if (led[id]) return;
    led[id] = { t: Date.now(), p: S.seats.map(function (s, i) { return [s.k, s.name, G.total(S, i), s.ai ? 1 : 0]; }) }; put('ledger', led); shareLed();
  }
  function okGame(g) { return g && typeof g.t === 'number' && Array.isArray(g.p) && g.p.length > 0 && g.p.length < 7 && g.p.every(function (p) { return Array.isArray(p) && /^[\w-]{1,24}$/.test(p[0]) && typeof p[1] === 'string' && p[1].length < 21 && Number.isFinite(p[2]); }); }
  function shareLed() { if (!FAM[me && me.k]) return; var ids = Object.keys(led).sort(function (a, b) { return led[b].t - led[a].t; }).slice(0, 300), o = {}; ids.forEach(function (i) { o[i] = led[i]; }); if (ids.length) Net.pub('wins/' + me.k, o, true); }
  var ledT = null;
  function takeLed(o, t) { var add = 0, k; for (k in o) if (!led[k] && k.length < 40 && okGame(o[k])) { led[k] = o[k]; add++; } if (add) { put('ledger', led); if (view === 'home') drawHome(); if (sheetId === 'wins') wins(); } if (t === 'wins/' + me.k && (add || Object.keys(led).length > Object.keys(o).length) && !ledT) ledT = setTimeout(function () { ledT = null; shareLed(); }, 1500); }
  function stats(fam) {
    var r = {}; Object.keys(led).sort(function (a, b) { return led[a].t - led[b].t; }).forEach(function (id) { var g = led[id], hum = g.p.filter(function (p) { return !p[3]; }); if (fam ? hum.length < 2 : hum.length !== 1) return; var min = Math.min.apply(null, g.p.map(function (p) { return p[2]; })); g.p.forEach(function (p) { if (p[3] && fam) return; var s = r[p[0]] = r[p[0]] || { k: p[0], name: p[1], w: 0, n: 0, sum: 0, best: 999 }; s.name = p[1]; s.n++; s.sum += p[2]; s.best = Math.min(s.best, p[2]); if (p[2] === min) s.w++; }); }); return r;
  }
  // people this player has shared a table with
  function mates() { var o = {}; o[me.k] = 1; for (var id in led) { var p = led[id].p; if (p.some(function (x) { return x[0] === me.k; })) p.forEach(function (x) { if (!x[3]) o[x[0]] = 1; }); } return o; }
  function wins(fam) {
    if (fam === undefined) fam = wins.fam !== false; wins.fam = fam; var r = stats(fam), kn = mates();
    var L = Object.keys(r).filter(function (k) { return kn[k] || AI[k]; }).map(function (k) { return r[k]; }).sort(function (a, b) { return b.w - a.w || a.sum / (a.n || 1) - b.sum / (b.n || 1); });
    sheet('wins', head('Win totals') + '<div class="tabs"><button data-a="wf" class="' + (fam ? 'on' : '') + '">Together</button><button data-a="wc" class="' + (fam ? '' : 'on') + '">With computers</button></div>' + (L.length ? '<table><tr><th>Player</th><th>Wins</th><th>Played</th><th>Average</th><th>Best</th></tr>' + L.map(function (s) { return '<tr><td><span style="display:flex;align-items:center;gap:7px">' + av(s.k, 38) + esc(s.name) + '</span></td><td style="font:800 24px Baloo;color:#1c7b49">' + s.w + '</td><td>' + s.n + '</td><td>' + (s.n ? num(Math.round(s.sum / s.n)) : '–') + '</td><td>' + (s.n ? num(s.best) : '–') + '</td></tr>'; }).join('') + '</table>' : '<p>No games yet. Play all 9 holes and the winner shows up here.</p>') + '<p style="font-size:15px;color:var(--mut);margin:12px 0 0">' + (fam ? 'Games with two or more people. ' : 'Games with one person and Grandma or Grandpa. ') + 'Lower scores are better. Totals are shared between your phones.</p>');
  }

  // ---------------------------------------------------------------- home
  function drawHome() {
    var S = get('table', null), h = '', st = stats(true), hid = get('hidden', []), now = Date.now(); if (S && (!G.valid(S) || S.phase === 'done')) S = null;
    paint($('hello'), av(me.k, 40) + 'Hi, ' + esc(me.name) + '!');
    var mine = S ? S.code : '';
    if (S && S.phase !== 'lobby') h += '<div class="panel note">' + av(S.seats.filter(function (s) { return s.k !== me.k; }).map(function (s) { return s.k; })[0] || me.k, 52) + '<div><b>Your game</b><small>Hole ' + S.hole + ' of 9 with ' + esc(list(S.seats.filter(function (s) { return s.k !== me.k; }))) + '</small></div><button class="btn sm" data-a="resume">Continue</button><button class="x" data-a="drop" aria-label="Remove this game">✕</button></div>';
    if (FAM[me.k]) Object.keys(tables).forEach(function (r) {
      var t = tables[r], mineSeat = t.seats.some(function (s) { return s[0] === me.k; }); if (t.code === mine && S.phase !== 'lobby' || hid.indexOf(t.code) >= 0) return;
      if (t.phase === 'lobby' ? now - t.ts > 36e5 : !mineSeat || now - t.ts > 30 * 864e5) return;
      var ppl = t.seats.filter(function (s) { return !AI[s[0]] && s[0] !== me.k; }); if (!ppl.length) return;
      h += '<div class="panel note" style="background:#fff0c2">' + av(ppl[0][0], 56) + '<div><b>' + esc(ppl.map(function (s) { return s[1]; }).join(' and ')) + (t.phase === 'lobby' ? (ppl.length > 1 ? ' are' : ' is') + ' ready to play!' : '') + '</b><small>' + (t.phase === 'lobby' ? 'Tap to join the table' : 'Your game is on hole ' + (+t.hole || 1)) + '</small></div><button class="btn sm" data-a="join" data-c="' + esc(r) + '">' + (t.phase === 'lobby' ? 'Join' : 'Rejoin') + '</button><button class="x" data-a="hide" data-c="' + esc(t.code) + '" aria-label="Hide">✕</button></div>';
    });
    if (!get('tutDone', false)) h += '<div class="panel note">' + av('gma', 52) + '<div><b>New to the game?</b><small>Grandma will teach you in 2 minutes</small></div><button class="btn sm" data-a="tut">Learn</button><button class="x" data-a="tutno" aria-label="No thanks">✕</button></div>';
    paint($('cards'), h);
    var kn = mates(), pal = Object.keys(st).filter(function (k) { return kn[k]; }).sort(function (a, b) { return st[b].w - st[a].w || st[b].n - st[a].n; }).slice(0, 6);
    $('winp').classList.toggle('hid', !Object.keys(led).some(function (i) { return led[i].p.some(function (x) { return x[0] === me.k; }); }));
    paint($('stand'), pal.length > 1 ? pal.map(function (k) { return '<div>' + av(k) + '<b>' + st[k].w + '</b><span>' + esc(st[k].name) + '</span></div>'; }).join('') : '<p style="grid-column:1/4;margin:0;text-align:left;color:var(--mut)">Play a game with someone and your wins show up here.</p>');
    $('instb').classList.toggle('hid', SA || !(IPHONE || IPAD || /Android/.test(UA)));
  }
  function list(a) { var n = a.map(function (s) { return s.name; }); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; }

  // ---------------------------------------------------------------- lobby
  function drawLobby() {
    var S = T, hum = humans(S), full = S.seats.length >= 6;
    paint($('seats'), S.seats.map(function (s, i) { var off = !s.ai && away(s.k); return '<div class="seat">' + av(s.k, 50) + '<div class="nm">' + esc(s.name) + '<small>' + (s.k === me.k ? 'You' : s.ai ? (s.ai === 'easy' ? 'Computer, easy' : 'Computer, hard') : off ? 'Joined, not here right now' : 'Here!') + '</small></div>' + (s.k === me.k ? '' : '<button class="x" data-a="unseat" data-i="' + i + '" aria-label="Remove ' + esc(s.name) + '">✕</button>') + '</div>'; }).join(''));
    $('adde').disabled = $('addh').disabled = full; $('code').textContent = room();
    var b = $('go'); b.disabled = S.seats.length < 2; b.textContent = S.seats.length < 2 ? 'Add someone to play with' : 'Tee off!';
    $('wait').innerHTML = hum.length > 1 ? 'Everyone here? Any of you can start.' : FAM[me.k] ? 'To play together, ask the others to open Golf. Your table shows up on their screen.' : 'To play with someone, tell them this code.';
  }

  // ---------------------------------------------------------------- the table
  function draw(prev) {
    if (!T || view !== 'table') return; var S = T, i = mySeat(); if (i < 0) i = 0; var L = S.last || {}, now = Date.now();
    var from = prev && prev !== S && L.t && (G.cmp(prev, S) !== 0 || !same(prev.up, S.up)) ? rects(prev) : null;
    var yours = S.phase === 'play' && S.turn === i && !paused();
    $('holet').innerHTML = 'Hole ' + S.hole + ' of 9<small>Scorecard ▾</small>';
    var N = S.seats.length, op = ''; for (var d = 1; d < N; d++) { var j = (i + d) % N, s = S.seats[j], h = G.seen(S, j), sc = G.score(h); op += '<div class="opp' + (S.phase === 'play' && S.turn === j ? ' on' : '') + (!s.ai && away(s.k) ? ' away' : '') + '"><div class="h">' + av(s.k) + '<div><b>' + esc(s.name) + '</b><small>' + (S.phase === 'tee' && G.bits(S.up[j]) < 2 ? '…' : '<i>Total </i>' + num(G.total(S, j))) + '</small></div></div><div class="grid">' + h.map(function (v, p) { return mc(v, sc.cols.indexOf(p % 4) >= 0 ? 'pair' : '', 'data-r="c' + j + '-' + p + '"'); }).join('') + '</div></div>'; }
    paint($('opps'), op);
    var top = S.disc[S.disc.length - 1], src = yours && S.need === 'src', card = yours && S.need === 'card', flip = yours && S.need === 'flip', tee = S.phase === 'tee' && G.bits(S.up[i]) < 2 && !paused();
    paint($('mid'), '<div class="pile"><div class="card' + (src ? ' glow' : '') + '" data-r="deck" data-a="deck" role="button" aria-label="Draw from the deck"></div><div class="lb">Deck</div></div>' +
      '<div class="pile">' + (S.held ? face(S.held.c, '', 'data-r="held"') : '<div class="card none" data-r="held"></div>') + '<div class="lb">' + (S.held ? (S.turn === i ? 'Your card' : esc(S.seats[S.turn].name)) : '') + '</div></div>' +
      '<div class="pile">' + (top === undefined ? '<div class="card none" data-r="disc" data-a="disc"></div>' : face(top, src || card ? 'glow' : '', 'data-r="disc" data-a="disc" role="button" aria-label="Discard pile, ' + top + '"')) + '<div class="lb">Discard</div></div>');
    var hand = G.seen(S, i), sc2 = G.score(hand);
    paint($('mine'), '<div class="h">' + av(me.k) + esc(me.name) + '<span>Showing<i>' + num(sc2.total) + '</i></span><span style="margin-left:14px">Total<i>' + num(G.total(S, i)) + '</i></span></div><div class="grid">' + hand.map(function (v, p) { var a = 'data-r="c' + i + '-' + p + '" data-a="card" data-p="' + p + '" role="button" aria-label="' + (v === null ? 'Hidden card' : v) + '"', x = (v !== null && sc2.cols.indexOf(p % 4) >= 0 ? 'pair ' : '') + (card || ((flip || tee) && v === null) ? 'glow' : ''); return v === null ? '<div class="card ' + x + '" ' + a + '></div>' : face(v, x, a); }).join('') + '</div>');
    drawMsg(); layout(); if (from) animate(prev, from); if (tut) tutGlow();
    if (prev && prev !== S && yours && S.need === 'src' && (prev.turn !== S.turn || prev.phase !== 'play') && N > 1) setTimeout(function () { sfx('turn'); }, 420);
    // pause cover, results
    if (paused()) { if (sheetId !== 'pause') pauseSheet(); } else if (sheetId === 'pause') closeSheet();
    if (S.phase === 'holeend' || S.phase === 'done') { var key = S.g + '/' + S.hole + S.phase; if (sheetId === 'hole') holeSheet(); else if (holeShown !== key && !paused()) { holeShown = key; var wait = prev && prev.phase === 'play' ? 1900 : 0; setTimeout(function () { if (T && (T.g + '/' + T.hole + T.phase) === key && view === 'table') { holeSheet(true); } }, wait); } else if (!sheetId && holeShown === key && !prev) holeSheet(); }
    else if (sheetId === 'hole') closeSheet();
  }
  function drawMsg() {
    if (!T || view !== 'table') return; var S = T, i = mySeat(), m = $('msg'), t = '', mine = false, h = ''; if (i < 0) return;
    var ms = online() && !S.tut ? missing() : []; drawMsg.miss = ms.length;
    if (tut) { m.className = 'hid'; return; } m.className = '';
    if (S.phase === 'tee') { mine = G.bits(S.up[i]) < 2; t = mine ? (G.bits(S.up[i]) ? 'Turn over one more card' : 'Turn over any two of your cards') : 'Waiting for the others to turn over two cards'; }
    else if (S.phase === 'play') {
      mine = S.turn === i;
      if (mine) { if (S.need === 'src') t = (S.out >= 0 ? 'Last turn! ' : 'Your turn: ') + 'tap the deck or the discard pile'; else if (S.need === 'card') t = S.held.from === 'deck' ? 'Tap one of your cards to swap, or tap the discard pile to throw it away' : 'Tap one of your cards to swap'; else { t = 'Turn over one of your hidden cards'; if (G.bits(S.up[i]) === 7) h = '<button data-a="hold">Keep it hidden</button>'; } }
      else t = S.seats[S.turn].name + (S.out >= 0 ? ' has one last turn' : S.need === 'src' ? '’s turn' : ' is deciding');
    } else t = 'Hole finished';
    if (ms.length) { var a = ms[0]; mine = false; t = S.seats[a].name + ' has stepped away'; h = '<button data-a="cover" data-i="' + a + '">Computer plays for now</button>'; }
    m.classList.toggle('me', mine); m.innerHTML = '<span>' + esc(t) + '</span>' + h;
  }
  function el(r) { return document.querySelector('#table [data-r="' + r + '"]'); }
  function rects() { var o = {}; document.querySelectorAll('#table [data-r]').forEach(function (e) { o[e.dataset.r] = e.getBoundingClientRect(); }); return o; }
  function fly(html, a, b, ms, then, flip) {
    if (!a || !b || !document.body.animate) return then && then(); var w = document.createElement('div'); w.innerHTML = html; var e = w.firstChild; e.classList.add('fly'); e.style.cssText = 'left:' + b.left + 'px;top:' + b.top + 'px;width:' + b.width + 'px;height:' + b.height + 'px;--cw:' + b.width + 'px;--ch:' + b.height + 'px;transform-origin:0 0'; document.body.appendChild(e);
    var an = e.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + a.width / b.width + ',' + a.height / b.height + ')' }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1)' }); var d = 0, fin = function () { if (d++) return; e.remove(); then && then(); }; an.onfinish = fin; setTimeout(fin, ms + 120);
  }
  function hideTill(r) { var e = el(r); if (!e) return function () {}; e.style.visibility = 'hidden'; return function () { e.style.visibility = ''; }; }
  function flipIn(r) { var e = el(r); if (e && e.animate) e.animate([{ transform: 'scaleX(.05)' }, { transform: 'scaleX(1)' }], { duration: 230, easing: 'ease-out' }); }
  function animate(prev, from) {
    var L = T.last || {}, to = rects(), seat = L.s, un, u2;
    if (L.t === 'deal') { sfx('card'); return; }
    if (L.t === 'draw' || L.t === 'take') { un = hideTill('held'); sfx('card'); fly(L.t === 'draw' ? '<div class="card"></div>' : face(L.c), from[L.t === 'draw' ? 'deck' : 'disc'], to.held, 300, function () { un(); if (L.t === 'draw') flipIn('held'); }); }
    else if (L.t === 'put') {
      var r = 'c' + seat + '-' + L.p; un = hideTill(r); u2 = hideTill('disc'); fly(face(L.c), from.held, to[r], 330, function () { un(); sfx('put'); if (G.score(G.seen(T, seat)).cols.indexOf(L.p % 4) >= 0 && G.score(G.seen(prev, seat)).cols.indexOf(L.p % 4) < 0) sfx(L.c === -5 ? 'cup' : 'pair'); }); fly(face(L.o), from[r], to.disc, 380, u2);
    } else if (L.t === 'toss' || L.t === 'back') { un = hideTill('disc'); fly(face(L.c), from.held, to.disc, 280, function () { un(); sfx('put'); }); }
    else if (L.t === 'turn' || L.t === 'flip') { flipIn('c' + seat + '-' + L.p); sfx('card'); }
    else if (L.t === 'go') T.up.forEach(function (u, s) { for (var p = 0; p < 8; p++) if ((u & ~prev.up[s]) >> p & 1) flipIn('c' + s + '-' + p); });
    if (prev.phase === 'play' && T.phase !== 'play') { T.up.forEach(function (u, s) { for (var p = 0; p < 8; p++) if ((u & ~prev.up[s]) >> p & 1) flipIn('c' + s + '-' + p); }); setTimeout(function () { sfx('end'); }, 500); }
  }

  // ---------------------------------------------------------------- results
  function holeSheet(first) {
    var S = T, i = mySeat(), done = S.phase === 'done', ord = S.seats.map(function (_, j) { return j; }).sort(function (a, b) { return G.total(S, a) - G.total(S, b); }), best = G.total(S, ord[0]), champs = ord.filter(function (j) { return G.total(S, j) === best; });
    var wait = S.seats.filter(function (s, j) { return !G.isAI(S, j) && !S.ready[j] && j !== i; }), keep = $('sh-hole') ? $('sh-hole').scrollTop : 0;
    var h = done ? '<div style="text-align:center">' + av(S.seats[champs[0]].k, 118).replace('class="av"', 'class="av" id="champ"') + '<h2 style="margin:8px 0 4px">' + (champs.length > 1 ? 'It’s a tie!' : S.seats[champs[0]].k === me.k ? 'You win!' : esc(S.seats[champs[0]].name) + ' wins!') + '</h2><p style="color:var(--mut)">Final scores after 9 holes. Lowest wins.</p></div>' : '<h2>Hole ' + S.hole + ' results</h2>';
    h += ord.map(function (j) { var r = G.score(S.hands[j]), pt = S.scores[j][S.hole - 1]; return '<div class="res' + (done && champs.indexOf(j) >= 0 ? ' win' : '') + '">' + av(S.seats[j].k) + '<div class="nm">' + esc(S.seats[j].name) + '<small>' + (r.bonus ? 'Bonus ' + num(r.bonus) + '!' : r.cols.length ? r.cols.length + (r.cols.length > 1 ? ' pairs' : ' pair') : 'No pairs') + '</small></div><div class="grid">' + S.hands[j].map(function (v, p) { return mc(v, r.cols.indexOf(p % 4) >= 0 ? 'pair' : ''); }).join('') + '</div><div class="pt">' + num(pt) + '<small>this hole</small></div><div class="pt">' + num(G.total(S, j)) + '<small>total</small></div></div>'; }).join('');
    if (done) h += '<button class="btn" data-a="again">Play again</button><button class="btn sec" data-a="sharer">Share the result</button><button class="btn pl" data-a="wins">Win totals</button><button class="btn pl" data-a="home">Home</button>';
    else h += S.ready[i] ? '<button class="btn" disabled>Waiting for ' + esc(list(wait)) + '…</button>' + (wait.length && missing().length ? '<button class="btn sec" data-a="coverall">Go on without them for now</button>' : '') : '<button class="btn" data-a="ready">' + (S.hole === 8 ? 'Last hole' : 'Next hole') + '</button>';
    h += done ? '' : '<button class="btn pl" data-a="card9">Scorecard</button>';
    var sh = $('sh-hole'); sheet('hole', h, true); if (sh) sh.scrollTop = keep;
    if (first) { if (done) { sfx('win'); if (S.seats[champs[0]].ai !== 'hard' || champs.indexOf(i) >= 0) confetti(champs.indexOf(i) >= 0 ? 160 : 70); } else if (S.scores[i] && S.scores[i][S.hole - 1] <= 0) { sfx('cup'); confetti(60); } }
  }
  function scorecard() {
    var S = T, h = '<table><tr><th>Hole</th>' + S.seats.map(function (s) { return '<th>' + av(s.k) + '</th>'; }).join('') + '</tr>'; for (var k = 0; k < 9; k++) h += '<tr><td>' + (k + 1) + '</td>' + S.scores.map(function (a) { return '<td>' + (k < a.length ? num(a[k]) : '') + '</td>'; }).join('') + '</tr>';
    h += '<tr class="tot"><td>Total</td>' + S.seats.map(function (_, j) { return '<td>' + num(G.total(S, j)) + '</td>'; }).join('') + '</tr></table>'; sheet('card', head('Scorecard') + h);
  }
  function pauseSheet() { sheet('pause', '<div style="text-align:center"><h2>Game paused</h2><p>' + (T.meta.pause.by && T.meta.pause.by !== me.name ? esc(T.meta.pause.by) + ' paused the game. ' : '') + 'Take your time. The game is saved, so you can even close Golf and come back another day.</p></div><button class="btn" data-a="unpause">Keep playing</button><button class="btn pl" data-a="home">Home</button>', true); }
  function shareText() { var S = T, o = S.seats.map(function (s, j) { return [G.total(S, j), s.name]; }).sort(function (a, b) { return a[0] - b[0]; }), tie = o.length > 1 && o[0][0] === o[1][0]; return '⛳️ Golf: ' + (tie ? 'it’s a tie!' : o[0][1] + ' wins!') + '\n' + o.map(function (x, n) { return (n + 1) + '. ' + x[1] + ' ' + num(x[0]); }).join('\n'); }
  function shareResult() { var t = shareText(); if (navigator.share) navigator.share({ text: t }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('Copied. Paste it into a message.'); }); }
  function confetti(n) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var c = $('fx'), x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, C = ['#f0447a', '#ffc93c', '#3d9bdc', '#4fc47a', '#fff', '#b48be0'], P = []; for (var i = 0; i < n; i++) P.push({ x: Math.random() * W, y: -Math.random() * H * .5, v: 2.5 + Math.random() * 3, s: 5 + Math.random() * 7, r: Math.random() * 6, w: Math.random() * 6, c: C[i % 6] });
    var t0 = 0; (function f(t) { t0 = t0 || t; x.clearRect(0, 0, W, H); var live = 0; P.forEach(function (p) { p.y += p.v; p.r += .1; p.x += Math.sin(p.r + p.w); if (p.y < H) live++; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2 * Math.abs(Math.cos(p.r)) + 1); x.restore(); }); if (live && t - t0 < 7000) requestAnimationFrame(f); else x.clearRect(0, 0, W, H); })(performance.now());
  }

  // ---------------------------------------------------------------- settings, rules, install
  function settings() {
    sheet('set', head('Settings') + '<button class="row" data-a="snd"><span>Sound effects</span><i class="tg' + (sound ? ' on' : '') + '"></i></button>' +
      '<button class="row" data-a="backs"><span>Card design</span><em>' + BACKS[curBack()] + ' ›</em></button><button class="row" data-a="rules"><span>Rules</span><em>›</em></button><button class="row" data-a="tut"><span>Tutorial</span><em>›</em></button>' +
      (SA ? '' : '<button class="row" data-a="inst"><span>Add to Home Screen</span><em>›</em></button>') + (FAM[me.k] ? '' : '<button class="row" data-a="name"><span>Your name</span><em>' + esc(me.name) + ' ›</em></button>') +
      (T && view === 'table' && !T.tut ? '<button class="row" data-a="home"><span>Leave the table</span><em>Game is saved ›</em></button>' : '') +
      '<div class="row"><span>Version</span><em>v' + VERSION + '</em></div><button class="btn sec" data-a="upd" id="upd">Check for updates</button>');
  }
  var BACKS = { family: 'Family', egypt: 'Egypt', throwback: 'Throwback', mom: 'Mom', classic: 'Classic', photo: 'Your photo' };
  function backs() {
    var b = curBack(), ph = get('photo', ''); sheet('backs', head('Card design') + '<div class="bk">' + Object.keys(BACKS).map(function (k) { return k === 'photo' && !ph ? '<button data-a="pick"><span class="plus">+</span>Your photo</button>' : '<button data-a="back" data-k="' + k + '" class="' + (k === b ? 'on' : '') + '"><img alt="" src="' + backUrl(k) + '">' + BACKS[k] + '</button>'; }).join('') + '</div>' +
      (ph ? '<button class="btn sec" data-a="pick">Choose a different photo</button><button class="btn pl" data-a="unphoto">Remove my photo</button>' : '') + '<p style="font-size:15px;color:var(--mut);margin:14px 0 0">Your photo stays on this phone. Only you see it.</p>');
  }
  // choose a photo, then drag and zoom it into the card shape
  var crop = null;
  function pick() {
    var f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.style.display = 'none'; document.body.appendChild(f);
    f.onchange = function () { var file = f.files && f.files[0]; f.remove(); if (!file) return; toast('Opening your photo…', 8000); var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { $('toast').classList.remove('on'); cropper(im); }; im.onerror = function () { URL.revokeObjectURL(u); toast('That photo couldn’t be opened. Try another one.', 3500); }; im.src = u; }; f.click();
  }
  function cropper(im) {
    var W = im.naturalWidth, H = im.naturalHeight, bw = Math.min(220, (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--appH')) - 330) / 1.4), bh = bw * 1.4;
    crop = { im: im, W: W, H: H, bw: bw, bh: bh, min: Math.max(bw / W, bh / H), z: 1, x: W / 2, y: H * .45 };
    sheet('crop', '<h2 style="text-align:center">Fit your photo</h2><p style="text-align:center;color:var(--mut)">Drag to move it. Pinch or use the slider to zoom.</p><canvas id="cropc" style="width:' + bw + 'px;height:' + bh + 'px"></canvas><input type="range" id="cropz" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><button class="btn" data-a="cropok">Use this photo</button><button class="btn pl" data-a="backs">Cancel</button>', true);
    var c = $('cropc'), P = {}, last = 0; c.width = bw * 2; c.height = bh * 2; cropDraw(c);
    $('cropz').oninput = function () { crop.z = +this.value; cropDraw(c); };
    c.addEventListener('pointerdown', function (e) { if (e.isPrimary) P = {}; try { c.setPointerCapture(e.pointerId); } catch (x) {} P[e.pointerId] = [e.clientX, e.clientY]; last = 0; });
    c.addEventListener('pointermove', function (e) { var p = P[e.pointerId]; if (!p) return; var k = Object.keys(P), s = crop.min * crop.z, n = k.length; crop.x -= (e.clientX - p[0]) / s / n; crop.y -= (e.clientY - p[1]) / s / n; P[e.pointerId] = [e.clientX, e.clientY]; if (n === 2) { var a = P[k[0]], b = P[k[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (last) { crop.z = Math.max(1, Math.min(4, crop.z * d / last)); $('cropz').value = crop.z; } last = d; } cropDraw(c); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { c.addEventListener(n, function (e) { delete P[e.pointerId]; last = 0; }); });
  }
  function cropDraw(c) {
    var q = crop, s = q.min * q.z, w = q.bw / s, h = q.bh / s, x = c.getContext('2d'), k = c.width / 200; q.x = Math.max(w / 2, Math.min(q.W - w / 2, q.x)); q.y = Math.max(h / 2, Math.min(q.H - h / 2, q.y));
    x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(q.im, q.x - w / 2, q.y - h / 2, w, h, 0, 0, c.width, c.height);
    x.strokeStyle = '#fff6e3'; x.lineWidth = 5 * k; x.beginPath(); if (x.roundRect) x.roundRect(4 * k, 4 * k, 192 * k, 272 * k, 20 * k); else x.rect(4 * k, 4 * k, 192 * k, 272 * k); x.stroke();
  }
  function cropOk() { var c = document.createElement('canvas'); c.width = 360; c.height = 504; cropDraw(c); put('photo', c.toDataURL('image/jpeg', .86)); URL.revokeObjectURL(crop.im.src); crop = null; if (!get('photo', '')) { toast('There’s no room to save the photo on this phone', 3500); return backs(); } put('back', 'photo'); setBack(); backs(); }
  function nameSheet() { sheet('name', head('Your name') + '<div style="text-align:center;margin-bottom:12px">' + av(me.k, 96).replace('style="', 'style="margin:0 auto;') + '</div><input id="gname" maxlength="12" autocomplete="off" value="' + esc(me.name) + '" aria-label="Your name"><button class="btn" data-a="namego">Save</button><button class="btn pl" data-a="namernd">Surprise me</button>'); }
  function rename(n) {
    me.name = n; put('me', me); closeSheet(); if (view === 'home') return drawHome();
    if (T && T.phase === 'lobby') edit(function (S) { var s = S.seats[mySeat()]; if (!s) return false; s.name = n; }); else if (T) { draw(); toast('The others see your new name from your next game', 3200); }
  }
  function r4(n, vals, txt) { return '<div class="rule"><div class="grid" style="--n:' + n + '">' + vals.map(function (v) { return mc(v); }).join('') + '</div><div>' + txt + '</div></div>'; }
  function rules() {
    sheet('rules', head('Rules') + '<p>Nine holes. The <b>lowest</b> total score wins, just like real golf.</p><p><b>To start,</b> everyone gets 8 hidden cards in two rows of four and turns over any two.</p><p><b>On your turn,</b> take the top card from the deck or the discard pile:</p><p>• Swap it with any of your 8 cards, hidden or showing. The old card goes on the discard pile.<br>• If it came from the deck, you can throw it away instead and turn over one hidden card. With only one hidden card left, you may keep it hidden.</p><p><b>The end:</b> when someone has all 8 cards showing, everyone else gets one last turn. Then all cards are turned over and counted.</p><h3 style="font-size:23px;margin:16px 0 4px">Scoring</h3>' +
      r4(2, [3, 9, 6, 0], '<b>Every card counts its number.</b> This is 18.') + r4(1, [8, 8], '<b>Pair in a column: 0.</b> Two matching cards, one above the other, cancel out.') + r4(2, [8, 8, 8, 8], '<b>Two matching pairs of the same number: −10</b> bonus. Three pairs: −15. Four pairs: −20.') + r4(1, [-5], '<b>Hole-in-one: −5.</b> The best card. There are only four, and a pair of them does not cancel: it counts −10.') + r4(2, [-5, -5, -5, -5], '<b>All four holes-in-one,</b> stacked in two columns: −30.') +
      '<p style="margin-top:12px">The deck has 108 cards: eight of each number from 0 to 12, plus the four holes-in-one.</p><button class="btn" data-a="tut">Show me with the tutorial</button>');
  }
  function barPic(v) { // a little drawing of Safari's bar with the right button ringed
    var ring = function (x) { return '<circle cx="' + x + '" cy="24" r="17" fill="none" stroke="#f0447a" stroke-width="4"/>'; }, ln = function (x) { return '<path d="M' + (x - 7) + ' 18.5h14M' + (x - 7) + ' 24h14M' + (x - 7) + ' 29.5h14" stroke="#27343b" stroke-width="2.4" stroke-linecap="round"/>'; };
    return '<svg class="sbar" viewBox="0 0 320 48" role="img" aria-label="Safari address bar"><rect x="1" y="1" width="318" height="46" rx="23" fill="#dfe5e9"/><circle cx="24" cy="24" r="18" fill="#fff"/><path d="M27 17l-7 7 7 7" fill="none" stroke="#27343b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="50" y="5" width="220" height="38" rx="19" fill="#fff"/><text x="165" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#27343b" font-family="Nun,sans-serif">tinyschemes.com</text><circle cx="296" cy="24" r="18" fill="#fff"/>' + ln(72) +
      (v >= 27 ? '<g fill="none" stroke="#27343b" stroke-width="2.2"><rect x="291" y="16" width="13" height="13" rx="3"/><path d="M288 20v9a3 3 0 0 0 3 3h9"/></g>' + ring(72) : '<g fill="#27343b"><circle cx="289" cy="24" r="2.3"/><circle cx="296" cy="24" r="2.3"/><circle cx="303" cy="24" r="2.3"/></g>' + ring(296)) + '</svg>';
  }
  function install(first) {
    var safari = /Safari\//.test(UA) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/.test(UA), v = +(/Version\/(\d+)/.exec(UA) || [0, 27])[1], n = 0, st = function (p, t) { n++; return '<div class="step"><div class="pic">' + p + '</div><div><b>' + n + '.</b> ' + t + '</div></div>'; }, h, menu = safari && IPHONE && v >= 26;
    if (IPHONE || IPAD) h = '<p>Golf gets its own icon and opens like an app. It takes a few taps:</p>' + (menu ? barPic(v) : '') +
      (menu ? (v >= 27 ? st(I.lines, 'Tap the <b>three lines</b> at the left of the address bar.') : st(I.dots, 'Tap the <b>three dots</b> at the right of the address bar.')) + st(I.share, 'Tap <b>Share</b>.') : st(I.share, 'Tap the <b>Share</b> button' + (safari ? IPAD ? ' at the top' : ' at the bottom of the screen' : ' by the web address') + '.')) +
      (v >= 26 ? st(I.down, 'Tap <b>View More</b>, if you see it.') : '') + st(I.plus, 'Scroll down and tap <b>Add to Home Screen</b>.') + (v >= 26 ? st('<i class="tg on"></i>', 'Leave <b>Open as Web App</b> switched on.') : '') + st(I.add, 'Tap <b>Add</b>. Then open Golf from your Home Screen.') +
      (menu ? '<p style="font-size:15px;color:var(--mut);margin:12px 0 0">Address bar shrunk? Tap it once to bring the buttons back. If you already see a Share button, tap that and skip to step 3.</p>' : '');
    else h = '<p>On an iPhone, open this page in Safari, tap the three lines at the left of the address bar, then <b>Share</b>, then <b>Add to Home Screen</b>.</p><p>On Android, open the browser menu and tap <b>Add to Home screen</b> or <b>Install</b>.</p>';
    put('instSeen', 1); carry(true); sheet('inst', '<div class="top"><img alt="" src="/golf/img/icon-180.png" style="width:62px;height:62px;border-radius:15px"><h2 style="font-size:26px">Put Golf on your Home Screen</h2></div>' + h + '<button class="btn ' + (first ? 'sec' : '') + '" data-a="close">' + (first ? 'Later' : 'OK') + '</button>', first);
  }
  // Home Screen apps start with empty storage, so while the install steps are open the address carries a guest's name and animal
  function carry(on) { if (FAM[me.k] || SA) return; var m = document.querySelector('link[rel=manifest]'); if (on && m) m.remove(); try { history.replaceState(null, '', on ? '/golf/?p=' + encodeURIComponent(me.k + '.' + me.name) : '/golf/'); } catch (e) {} }
  function newer(a, b) { var x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (var i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; }
  function check(manual) {
    if (manual) $('upd').textContent = 'Checking…';
    fetch('/golf/version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!newer(j.version, VERSION)) { if (manual && $('upd')) $('upd').textContent = 'You have the latest version ✓'; return; }
      if (!manual && (view !== 'home' || sheetId || get('tried', '') === j.version)) return; put('tried', j.version); if (manual && $('upd')) $('upd').textContent = 'Updating to v' + j.version + '…'; save(); setTimeout(function () { location.replace(location.pathname + '?v=' + j.version + (FAM[me.k] ? '' : '&p=' + encodeURIComponent(me.k + '.' + me.name))); }, 400);
    }).catch(function () { if (manual && $('upd')) $('upd').textContent = 'No connection. Try again later.'; });
  }

  // ---------------------------------------------------------------- tutorial with Grandma
  var STEPS = [
    { t: 'Welcome! In Golf the <b>lowest</b> score wins. These are your 8 cards, all hidden.', next: 1 },
    { t: 'First, turn over two cards. Tap the <b>two glowing ones</b>.', ok: function (a) { return a.t === 'flip' && (a.p === 0 || a.p === 5); }, glow: ['c0-0', 'c0-5'], until: function () { return T.phase === 'play'; } },
    { t: 'An 8 and a 12. Each card adds its number to your score, so that’s a lot! Tap the <b>deck</b> to draw a card.', ok: function (a) { return a.t === 'draw'; }, glow: ['deck'] },
    { t: 'Another 8! Two <b>matching cards in a column</b> cancel to zero. Tap the glowing card under your 8 to swap it.', ok: function (a) { return a.t === 'put' && a.p === 4; }, glow: ['c0-4'] },
    { t: 'A pair! That column now counts 0. Now it’s my turn, dear…', gma: [{ t: 'draw' }, { t: 'toss' }, { t: 'turn', p: 2 }] },
    { t: 'Oops, I threw away a 1. Low cards are good! Tap the <b>discard pile</b> to take it.', ok: function (a) { return a.t === 'take'; }, glow: ['disc'] },
    { t: 'Swap it for your <b>12</b>. That saves 11 strokes.', ok: function (a) { return a.t === 'put' && a.p === 5; }, glow: ['c0-5'] },
    { t: 'Well played! My turn again…', gma: [{ t: 'draw' }, { t: 'toss' }, { t: 'turn', p: 7 }] },
    { t: 'Draw from the <b>deck</b> once more.', ok: function (a) { return a.t === 'draw'; }, glow: ['deck'] },
    { t: 'An 11 is no help. Tap the <b>discard pile</b> to throw it away.', ok: function (a) { return a.t === 'toss'; }, glow: ['disc'] },
    { t: 'When you throw a card away, you turn over one hidden card instead. Tap <b>any hidden card</b>.', ok: function (a) { return a.t === 'turn'; }, glow: ['c0-1', 'c0-2', 'c0-3', 'c0-6', 'c0-7'] },
    { t: 'When someone has all 8 cards showing, everyone else gets <b>one last turn</b>. Then we count up.', next: 1 },
    { t: 'Look out for the golden <b>hole-in-one</b> cards: they count <b>−5</b>! And two pairs of the same number earn a −10 bonus. After 9 holes, the lowest total wins.', next: 1 },
    { t: 'You’re ready! I’m easy to beat, but watch out for Grandpa.', next: 1, last: 1 }
  ];
  function startTut() {
    closeSheet(); put('tutDone', true); if (T && !T.tut) { save(); unsit(); } var S = G.lobby('TUTR.x', me.k, me.name); S.seats.push({ k: 'gma', name: 'Grandma', ai: 'easy' }); S = G.start(S); S.tut = 1; S.first = S.turn = 0; S.phase = 'tee'; S.last = {}; S.held = null; S.need = 'src'; S.n = 0;
    S.hands = [[8, 3, 10, 6, 5, 12, 2, 7], [4, 9, 6, 11, 0, 7, 3, 5]]; S.up = [0, 9]; S.disc = [10]; S.deck = [4, 7, 2, 9, 6, 1, 12, 3, 5, 0, 11, 9, 1, 8];
    T = S; tut = { i: 0 }; show('table'); draw(); tutStep(0);
  }
  function tutStep(i) {
    if (!tut) return; tut.i = i; var s = STEPS[i], my = tut; $('coach').classList.remove('hid'); $('coach').innerHTML = av('gma') + '<div>' + s.t + '<div class="f"><span>' + (i + 1) + ' of ' + STEPS.length + '</span>' + (s.last ? '' : '<button data-a="tutskip">Skip</button>') + (s.next ? '<button class="go" data-a="tutnext">' + (s.last ? 'Let’s play' : 'Next') + '</button>' : '') + '</div></div>';
    draw();
    if (s.gma) s.gma.forEach(function (a, n) { setTimeout(function () { if (tut !== my || tut.i !== i || !T || !T.tut) return; var S = G.act(T, 1, a); if (S) { S.tut = 1; set(S, false); } if (n === s.gma.length - 1) setTimeout(function () { if (tut === my) tutStep(i + 1); }, 1000); }, 1700 + n * 1100); });
  }
  function tutGlow() { var s = STEPS[tut.i]; document.querySelectorAll('#table .glow').forEach(function (e) { e.classList.remove('glow'); }); (s.glow || []).forEach(function (r) { var e = el(r); if (e && !(r[0] === 'c' && T.phase === 'tee' && e.classList.contains('up'))) e.classList.add('glow'); }); var m = $('mid').getBoundingClientRect(), o = $('opps').getBoundingClientRect(), c = $('coach'), hh = c.offsetHeight; c.style.top = Math.max(4, Math.min(o.top, m.top + (m.height - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ch')) - 24) / 2 - hh - 8)) + 'px'; }
  function tutAct(a) { var s = STEPS[tut.i]; if (!s.ok) return; if (!s.ok(a)) { toast('Try the glowing ' + (s.glow.length > 1 ? 'ones' : 'one')); return; } var S = G.act(T, 0, a); if (!S) return; S.tut = 1; set(S, false); if (!s.until || s.until()) tutStep(tut.i + 1); }
  function endTut() { tut = null; T = null; $('coach').classList.add('hid'); }

  // ---------------------------------------------------------------- Mom's present
  function gift() {
    var g = $('gift'), s = ''; for (var i = 0; i < 26; i++) { var z = 4 + Math.random() * 7; s += '<i class="sf" style="left:' + Math.random() * 100 + '%;width:' + z + 'px;height:' + z + 'px;animation-duration:' + (6 + Math.random() * 7) + 's;animation-delay:-' + Math.random() * 12 + 's"></i>'; }
    g.innerHTML = s + '<h1>For Mom</h1><svg class="bx" data-a="unwrap" role="button" aria-label="Open the present" viewBox="0 0 200 200"><rect x="26" y="84" width="148" height="104" rx="8" fill="#fff8e9"/><rect x="16" y="58" width="168" height="36" rx="8" fill="#fff"/><path d="M88 58h24v130H88Z" fill="#f0b429"/><path d="M100 58C70 58 44 44 54 26s40 0 46 32c6-32 36-50 46-32s-16 32-46 32Z" fill="#ffc93c" stroke="#d99a10" stroke-width="4"/><circle cx="100" cy="56" r="11" fill="#f0b429"/><path d="M26 94h148v7H26Z" opacity=".08"/></svg><p>Tap the present to open it</p>'; g.classList.remove('hid');
  }
  function unwrap() { put('gift', 1); audioOn(); setTimeout(function () { sfx('win'); }, 150); confetti(170); $('gift').innerHTML = '<h1>Merry Christmas, Mom!</h1><div class="trio">' + av('anthony') + av('mom') + av('heidi') + '</div><p>This is your very own game of Golf. Play with me and Heidi from anywhere, or practice with Grandma and Grandpa.</p><p style="font:800 25px Baloo;margin-top:0">Love, Anthony</p><button class="btn" data-a="ungift">Let’s play!</button>'; }

  // ---------------------------------------------------------------- taps
  document.addEventListener(tap, function (e) {
    var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var a = b.dataset.a, S;
    if (a === 'deck' || a === 'disc' || a === 'card') {
      if (!T || paused()) return; S = T; var i = mySeat(), p = +b.dataset.p, mv = null;
      if (S.phase === 'tee') { if (a === 'card') mv = { t: 'flip', p: p }; } else if (S.phase === 'play' && S.turn === i) mv = S.need === 'src' ? (a === 'deck' ? { t: 'draw' } : a === 'disc' ? { t: 'take' } : null) : S.need === 'card' ? (a === 'card' ? { t: 'put', p: p } : a === 'disc' ? { t: 'toss' } : null) : a === 'card' ? { t: 'turn', p: p } : null;
      if (mv) { if (tut) tutAct(mv); else act(mv); } else if (!tut && S.phase === 'play') { if (S.turn !== i) toast('It’s ' + S.seats[S.turn].name + '’s turn'); else if (S.need === 'src') toast('Take a card from the deck or the discard pile first'); } return;
    }
    var F = {
      new: newTable, resume: resume, home: goHome, close: closeSheet, set: settings, rules: rules, backs: backs, tut: startTut, inst: function () { install(); }, wins: function () { wins(); }, wf: function () { wins(true); }, wc: function () { wins(false); }, name: nameSheet, pick: pick, cropok: cropOk, unphoto: function () { put('photo', null); if (get('back', '') === 'photo') put('back', 'family'); setBack(); backs(); }, namego: function () { rename($('gname').value.trim().slice(0, 12) || any(CUTE)); }, namernd: function () { var n; do n = any(CUTE); while (n === $('gname').value); $('gname').value = n; }, upd: function () { check(true); },
      snd: function () { sound = !sound; put('sound', sound); if (sound) { audioOn(); setTimeout(function () { sfx('pair'); }, 120); } settings(); }, back: function () { put('back', b.dataset.k); setBack(); backs(); },
      drop: function () { if (!confirm('Remove this game? ' + (humans(get('table', { seats: [] })).length > 1 ? 'The computer will play for you.' : 'It can’t be continued.'))) return; S = get('table', null); put('hidden', get('hidden', []).concat(S.code).slice(-30)); if (humans(S).length > 1) { Net.start(); T = S; cover(mySeat(), true); T = null; } put('table', null); drawHome(); },
      hide: function () { put('hidden', get('hidden', []).concat(b.dataset.c).slice(-30)); drawHome(); }, join: function () { join(b.dataset.c); }, tutno: function () { put('tutDone', true); drawHome(); },
      codeb: function () { sheet('codes', head('Join with a code') + '<p>Type the 4 letters shown on the other phone.</p><input id="cin" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABCD" style="text-transform:uppercase;letter-spacing:.2em"><button class="btn" data-a="cgo">Join</button>'); },
      cgo: function () { var v = $('cin').value.trim(); if (/^[a-z]{4}$/i.test(v)) join(v); else toast('The code has 4 letters'); },
      adde: function () { edit(function (S) { if (S.seats.length >= 6) return false; S.seats.push({ k: 'gma', name: nm(S, 'Grandma'), ai: 'easy' }); }); }, addh: function () { edit(function (S) { if (S.seats.length >= 6) return false; S.seats.push({ k: 'gpa', name: nm(S, 'Grandpa'), ai: 'hard' }); }); },
      unseat: function () { edit(function (S) { S.seats.splice(+b.dataset.i, 1); }); },
      leave: function () { if (T) { var left = T.seats.filter(function (s) { return !s.ai && s.k !== me.k; }); if (left.length) { var s2 = G.clone(T); s2.seats = s2.seats.filter(function (s) { return s.k !== me.k; }); s2.n++; Net.pub('t/' + room(), s2, true); Net.pub('open/' + room(), { code: s2.code, phase: 'lobby', hole: 0, seats: s2.seats.map(function (s) { return [s.k, s.name]; }), ts: Date.now() }, true); } else Net.pub('open/' + room(), null, true); delete tables[room()]; } put('table', null); goHome(); },
      go: function () { if (T.seats.length < 2) return; put('mates', T.seats.filter(function (s) { return s.ai; }).map(function (s) { return s.k; })); if (humans(T).length < 2) Net.pub('open/' + room(), null, true); holeShown = ''; set(G.start(T), true); if (humans(T).length < 2) Net.pub('t/' + room(), null, true); },
      pause: function () { if (tut) return; setPause(true); }, unpause: function () { setPause(false); }, card9: scorecard, hold: function () { act({ t: 'hold' }); }, ready: function () { act({ t: 'ready' }); },
      cover: function () { cover(+b.dataset.i, true); }, coverall: function () { missing().forEach(function (i) { cover(i, true); }); }, again: function () { holeShown = ''; closeSheet(); var S = G.clone(T), i = mySeat(); if (i >= 0) S.seats[i].name = me.name; set(G.start(S), true); }, sharer: shareResult,
      tutnext: function () { if (STEPS[tut.i].last) { endTut(); newTable(); } else tutStep(tut.i + 1); }, tutskip: goHome, unwrap: unwrap, ungift: function () { $('gift').classList.add('hid'); first(); }
    };
    if (F[a]) F[a]();
  });
  function nm(S, n) { var c = S.seats.filter(function (s) { return s.name.indexOf(n) === 0; }).length; return c ? n + ' ' + (c + 1) : n; }
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { layout(); beat(true); check(); } else save(); });
  addEventListener('pagehide', save);

  // ---------------------------------------------------------------- start
  function first() { if ((IPHONE || IPAD) && !SA && !get('instSeen', 0)) install(true); }
  var wired = false;
  function boot2() {
    show('home'); drawHome(); Net.start(); if (wired) return; wired = true;
    Net.on('open/+', function (o, t) { if (o && typeof o.code === 'string' && Array.isArray(o.seats) && o.seats.length < 7 && o.seats.every(function (s) { return Array.isArray(s) && typeof s[0] === 'string' && typeof s[1] === 'string'; })) { var r = t.slice(5); if (!/^[A-Z]{4}$/.test(r)) return; if (tables[r] && tables[r].ts > o.ts) return; tables[r] = o; if (view === 'home' && !sheetId) drawHome(); } });
    Net.on('wins/+', takeLed); var once = 0; Net.onUp(function () { if (T) { publish(); beat(true); } if (!once++) setTimeout(function () { shareLedIfNew(); }, 4000); });
  }
  function shareLedIfNew() { if (Object.keys(led).length && !ledT) shareLed(); }
  setInterval(function () { if (view === 'home' && me && !sheetId && document.visibilityState === 'visible') drawHome(); }, 15000);
  setBack(); layout();
  boot2(); if (LINK === 'mom' && !SA && !get('gift', 0)) gift(); else first();
  setTimeout(check, 1500);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/golf/sw.js', { scope: '/golf/' }).catch(function () {});
  /*T*/window.__g = { get T() { return T; }, set: set, act: act, seat: mySeat, G: G, get led() { return led; }, Net: Net, get view() { return view; }, seen: seenAt };/*ET*/
})();
