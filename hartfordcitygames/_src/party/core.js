// What all the shared games have in common: the connection to their table, the players, the waiting room and the result
'use strict';
var $ = function (i) { return document.getElementById(i); }, TR = parent !== window && parent.TRAM || {}, ME = TR.k, S = null, Games = {}, G = null, st = 'lobby', LES = null, Learn = null; // LES: the tutorial that is open, Learn: how to open one (learn.js)
var COLORS = ['#d3275f', '#1d63c4', '#1c8446', '#b85c00', '#7738bd', '#0a7f89', '#8b4f1f', '#4b5863', '#a81c1c', '#5b7a00'], PENC = ['#ee96b3', '#8fb6ea', '#8fcaa4', '#e5b27c', '#bd9ce3', '#84c6cb', '#cda98a', '#a9b3bb', '#e09090', '#b3c77a'];
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
var T = I18N.t; if (TR.lang) I18N.set(TR.lang);
function of(k) { return (S ? S.P : []).filter(function (p) { return p.k === k; })[0] || { k: k, name: 'Someone', a: window.TINY ? 'antsahaaa' : 'dog', c: 7 }; }
function nm(k) { return k === ME ? 'You' : of(k).name; }
function col(k) { return G && G.hue && G.hue(k) || COLORS[of(k).c % 10]; }
var PUBA = { mom: 'rabbit', anthony: 'bear', heidi: 'fox', satia: 'cat', ayman: 'owl', lena: 'raccoon', kim: 'moose', gma: 'tiny', gpa: 'schemer' }; // the public app shows others instead of the family
function pic(a) { if (window.TINY && PUBA[a]) a = PUBA[a]; return Ants.is(a) ? Ants.url(a) : '/hartfordcitygames/img/av-' + (/^[a-z]{1,12}$/.test(a) ? a : 'dog') + '.webp' + (TR.v ? '?v=' + TR.v : ''); }
function face(p, c) { return '<img alt="" ' + (c ? 'class="' + c + '" ' : '') + 'src="' + pic(p.a) + '" style="--c:' + col(p.k) + '">'; }
var ims = {}; function im(a) { if (!ims[a]) { if (Ants.is(a)) ims[a] = Ants.image(a, function (o) { ims[a] = o; }); else { ims[a] = new Image(); ims[a].src = pic(a); } } return ims[a]; }
function list(a) { return a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1]; }
function keep(k, d) { try { var v = localStorage.getItem('golf.p.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
function put(k, v) { try { localStorage.setItem('golf.p.' + k, JSON.stringify(v)); } catch (e) {} }
var tt; function toast(m, ms) { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { $('toast').classList.remove('on'); }, ms || 1900); }

// ---- sound
var AC = null, sound = TR.snd !== false && keep('snd', true); function audio() { if (!sound) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running') AC.resume(); } catch (e) {} return AC; }
function tone(f, at, len, vol, type) { var a = audio(); if (!a || document.hidden) return; var t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain(); o.type = type || 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol || .14, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + (len || .2)); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + (len || .2) + .03); }
function sfx(n) { if (n === 'win') [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * .12, .32, .16); }); else if (n === 'turn') { tone(784, 0, .14); tone(1047, .12, .2); } else if (n === 'oops') { tone(196, 0, .5, .07, 'square'); tone(233, 0, .5, .06, 'square'); } else if (n === 'tick') tone(1300, 0, .05, .06); else if (n === 'got') { tone(880, 0, .12); tone(1319, .08, .28); } else if (n === 'them') tone(660, 0, .16, .07); }
function sndIcon() { if (G && G.gear) return; $('snd').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="#fff"/>' + (sound ? '<path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>') + '</svg>'; }
function flip() { sound = !sound; put('snd', sound); sndIcon(); if (sound) sfx('turn'); }
$('snd').onclick = function () { if (G && G.gear) G.gear(); else flip(); }; sndIcon(); document.addEventListener('pointerdown', audio, true);
function confetti() {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; var c = $('fx'), x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, C = ['#f0447a', '#ffc93c', '#3d9bdc', '#4fc47a', '#fff', '#b48be0'], P = [], t0 = 0; for (var i = 0; i < 130; i++) P.push({ x: Math.random() * W, y: -Math.random() * H * .5, v: 2.5 + Math.random() * 3, s: 5 + Math.random() * 7, r: Math.random() * 6, c: C[i % 6] });
  (function f(t) { t0 = t0 || t; x.clearRect(0, 0, W, H); var live = 0; P.forEach(function (p) { p.y += p.v; p.r += .1; if (p.y < H) live++; x.save(); x.translate(p.x + Math.sin(p.r) * 8, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }); if (live && t - t0 < 7000) requestAnimationFrame(f); else x.clearRect(0, 0, W, H); })(performance.now());
}

// ---- the table
var N = { room: TR.room || code4(), fresh: !TR.room || !!TR.make, off: Date.now() - performance.now(), rtt: 1e9, ws: null, wait: 500, tries: 0, end: 0, down: true, timer: 0 };
function code4() { var a = 'BCDFGHJKLMNPRSTVWXZ', s = ''; for (var i = 0; i < 4; i++) s += a[Math.random() * a.length | 0]; return s; }
function clock() { return performance.now() + N.off; }
function send(o) { console.log('SEND', JSON.stringify(o).slice(0,80), !!N.ws, N.ws && N.ws.readyState); if (LES && o.op !== 'time' && o.op !== 'hi') return LES.op(o); if (N.ws && N.ws.readyState === 1) { N.ws.send(JSON.stringify(o)); return true; } return false; }
function ping() { send({ op: 'time', c: performance.now() }); }
function connect() {
  clearTimeout(N.timer); var A = null, ws; try { A = JSON.parse(localStorage.getItem('golf.acct.' + ME) || 'null'); } catch (e) {}
  if (!TR.local && (!A || !TR.srv)) { N.tries++; panel(); N.timer = setTimeout(connect, 700); return; }
  try { ws = N.ws = TR.local ? TR.local('party', ME, N.room, N.fresh ? TR.g : '') : new WebSocket(TR.srv.replace(/^http/, 'ws') + '/party?c=' + N.room + '&g=' + TR.g + (N.fresh ? '&new=1' : '') + '&r=1' + (window.TINY ? '&app=tiny' : '') + (TR.f ? '&f=1' : ''), ['hc', A.token]); } catch (e) { return again(); }
  ws.onopen = function () { send({ op: 'hi', n: TR.name, a: TR.a }); N.rtt = 1e9; [0, 250, 600, 1200, 2500].forEach(function (d) { setTimeout(ping, d); }); };
  ws.onmessage = function (e) { var m; if (N.ws !== ws || !parent) return; try { m = JSON.parse(e.data); } catch (x) { return; } heard(m); };
  ws.onclose = function (e) { console.log('CLOSED', e.code, e.reason, N.ws === ws); if (N.ws !== ws) return; N.ws = null; if (e.code === 4001 || e.code === 4004 || e.code === 4005) { if (LES) LES.stop(true); N.end = e.code; N.why = e.reason; S = null; panel(); } else again(); };
  function again() { N.tries++; N.down = true; N.back = true; panel(); N.timer = setTimeout(connect, N.wait + Math.random() * 300); N.wait = Math.min(8000, N.wait * 1.7); }
}
document.addEventListener('visibilitychange', function () { console.log('VIS', document.hidden); if (document.hidden && window.TINYAPP && N.ws) { var w = N.ws; N.ws = w.onclose = w.onmessage = null; N.down = true; try { w.close(); } catch (e) {} } if (document.hidden || N.end) return; if (!N.ws) { N.wait = 500; connect(); } else ping(); });
addEventListener('online', function () { if (!N.ws && !N.end) { N.wait = 500; connect(); } }); setInterval(ping, 15000);
function heard(m) {
  if (m.op === 'time') { var now = performance.now(), d = now - m.c; if (d < N.rtt + 5) { N.rtt = d; N.off = m.now + d / 2 - now; } return; }
  if (LES) return LES.real(m); if (m.op !== 's') { if (S && G) G.msg(m); return; }
  var prev = S; if (N.rtt > 1e8) N.off = m.now - performance.now(); var back = N.down; N.down = false; N.tries = 0; N.wait = 500; N.fresh = false; S = m.S; if (window.TINY) Ants.cast(S.P); if (!G) { G = Games[S.g]; $('ttl').textContent = G.name; gear(); }
  st = S.phase; if (st !== 'lobby' && (!prev || prev.phase === 'lobby' || (prev.phase === 'done' && st === 'play'))) G.begin(); if (st !== 'lobby') G.state(prev, back);
  if (TINY && parent !== window) { var L = S.P.filter(function (p) { return !p.bot; }).map(function (p) { return [p.k, p.name, p.a]; }), j = JSON.stringify(L); if (j !== N.met) { N.met = j; parent.postMessage({ met: L }, location.origin); } if (G.stay && st === 'play' && prev && prev.phase === 'lobby' && L.length > 1) parent.postMessage({ turns: 1 }, location.origin); }
  if (TINY && parent !== window) going(prev);
  if (TINY && parent !== window && prev && prev.phase === 'play' && (st === 'done' || S.D.solved && !prev.D.solved)) parent.postMessage({ done: { g: S.g, win: G.won ? !!G.won() : S.win ? S.win === ME : !!S.D.solved || S.P.length === 1, n: of(ME).w || 0, ppl: S.P.filter(function (p) { return !p.bot; }).length } }, location.origin);
  if (prev && prev.phase === 'play' && st === 'done' && !(G.later && G.later())) { // later: this phone still has something to show first
    if (G.won ? G.won() : S.win === ME || (!S.win && S.P.length === 1)) { sfx('win'); confetti(); } else sfx('got'); N.showAt = Date.now() + (G.linger || 0); setTimeout(panel, G.linger || 0); }
  appResult(prev); chips(); panel();
}
// for the ratings (app.js): whether this player is playing, how far they are, and whether it's over for them. Said again only when it changes
var AT = { moth: 'lv', splash: 'lv', cake: 'lv', hatch: 'sc', doodle: 'rd', lane: 'day', nertz: 'round', crawl: 'round', heist: 'day' }, wasIn = false;
function going(prev) {
  var D = S.D, me = !!of(ME).in, on = st === 'play' && me && !D.solved && !D.hold, at = st === 'lobby' ? 0 : S.g === 'lid' ? Math.min(D.len, D.at + 1) : S.g === 'crumb' ? Math.min(D.of, (D.past || []).length + 1) : D[AT[S.g]] || 0; if (on || st === 'lobby') wasIn = on;
  var fin = st === 'done' ? me || wasIn : D.solved ? !!prev && !prev.D.solved || wasIn : st === 'play' && !me && wasIn && !G.stay, o = { g: S.g, on: on, at: at, f: fin }, j = JSON.stringify(o); if (j !== N.go) { N.go = j; parent.postMessage({ go: o }, location.origin); }
}
function gear() { if (!G.gear) return; $('snd').setAttribute('aria-label', 'Settings'); $('snd').innerHTML = GEAR; }
var GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M10.300 3h3.400l.6 2.500 1.900 1.100 2.500-.7 1.700 2.900-1.800 1.800v2.800l1.800 1.800-1.700 2.900-2.500-.7-1.900 1.100-.6 2.500h-3.400l-.6-2.500-1.900-1.100-2.500.7-1.700-2.900 1.800-1.800v-2.800L3.600 8.800l1.700-2.900 2.500.7 1.900-1.100z"/></svg>';
function chips() { var P = st === 'lobby' || !S ? [] : S.P.filter(function (p) { return !p.left || p.w || (G.stay && G.chip(p)); }), e = $('chips'); e.className = P.length > 5 ? 'many' : ''; e.innerHTML = P.map(function (p) { return '<button class="chip' + (S.D.turn === p.k && st === 'play' ? ' turn' : '') + (st === 'play' && !p.in ? ' out' : '') + (p.on ? '' : ' off') + '" data-k="' + esc(p.k) + '" style="--c:' + col(p.k) + '" title="' + esc(p.name) + '">' + face(p) + G.chip(p) + '</button>'; }).join(''); }
$('chips').onclick = function (e) { var b = e.target.closest('.chip'); if (b && G.tapChip) G.tapChip(b.dataset.k); };
var askAt = 0, opt = '', shown = '', LV = ['Easy', 'Medium', 'Hard'];
var TINY = window.TINY, HD = /^(<h2>[^]*?<\/h2>(?:<p>[^]*?<\/p>)?)/; // the public app: the waiting room is a cream page with Tiny dressed for the game
function ant(c) { return TINY ? '<img class="' + c + '" alt="" src="/app/ants/' + (S ? S.g : TR.g) + '.svg">' : ''; }
function champ(p) { return TINY ? '<div class="duo">' + face(p, 'win') + ant('chant') + '</div>' : face(p, 'win'); }
if (TINY) addEventListener('message', function (e) { if (e.origin === location.origin && e.data === 'me') send({ op: 'hi', n: TR.name, a: TR.a }); });
function show(h) { if (window.IOSAPP) setTimeout(IOSAPP.tell, 0); var e = $('panel'); if (!h) { shown = ''; e.classList.add('hid'); return; } if (h !== shown) { $('toast').classList.remove('on'); var o = e.querySelector('.pick.sc'), y = o ? o.scrollTop : 0; shown = h; var pre = !S || N.end || st === 'lobby', rm = TINY && pre; e.classList.toggle('room', !!rm); e.innerHTML = (pre ? '<button class="ic bck" data-r="quit" aria-label="Back">' + BACK_I + '</button>' : '') + (rm ? '<div>' + ant('ant') + h.replace(HD, '$1<div class="card">') + '</div></div>' : '<div class="card">' + h + '</div>'); o = e.querySelector('.pick.sc'); if (o) o.scrollTop = y; } e.classList.remove('hid'); }
function panel() {
  var back = '<button class="btn pl" data-r="quit">Back</button>';
  if (LES) return show(st === 'play' && G.panel ? G.panel() : '');
  if (N.end && N.why === 'off') return show('<h2>' + Games[TR.g].name + ' is taking a break</h2><p>Try another game for now.</p><button class="btn" data-r="quit">Back</button>'); // switched off in Teeny
  if (N.end) return show('<h2>' + (N.end === 4001 ? 'You’re playing on another device' : N.end === 4005 ? 'This table is full' : 'This table is closed') + '</h2><button class="btn" data-r="quit">Back</button>');
  if (!S) return show('<h2>Connecting…</h2>' + (N.tries > 3 ? '<p>Can’t reach the table right now. Trying again.</p>' : '')); if (N.down) { toast('Reconnecting…', 2500); if (st === 'play') return; }
  if (st === 'lobby') {
    var on = S.P.filter(function (p) { return p.on; }); opt = opt || keep('opt.' + S.g, '');
    return show('<h2>' + G.name + '</h2><p>' + G.how + '</p>' + (Learn && !keep('learn.' + S.g, 0) ? Learn.note(S.g) : '') + (G.ppl && G.ppl() ? '' : '<div class="ppl">' + S.P.map(function (p) { return p.bot ? '<button data-r="unbot" data-k="' + p.k + '" aria-label="Remove ' + esc(p.name) + '"><i>✕</i>' + face(p) + esc(p.name) + '<small>' + LV[p.bot - 1] + '</small></button>' : '<div class="' + (p.on ? '' : 'off') + '">' + (TINY && p.k !== ME ? '<button data-r="who" data-k="' + esc(p.k) + '">' + face(p) + esc(p.name) + '</button>' : TINY && p.k === ME ? '<button data-r="me" aria-label="Your player"><i class="ed"><svg viewBox="0 0 24 24" width="12" height="12" fill="#fff" style="vertical-align:-1px"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg></i>' + face(p) + esc(p.name) + '<small>You</small></button>' : face(p) + esc(nm(p.k))) + '</div>'; }).join('') + '</div>') + (G.bots && S.P.length < (G.max || 8) ? '<div class="cpu"><span>Add a computer</span>' + LV.map(function (l, i) { return '<button data-r="bot" data-i="' + i + '">' + l + '</button>'; }).join('') + '</div>' : '') + (G.lobby ? G.lobby() : '') + '<button class="btn" data-r="start"' + (G.wait && G.wait(on) ? ' disabled>' + G.wait(on) : '>' + (on.length < 2 ? 'Start alone' : 'Start')) + '</button>' + (TR.local ? '' : '<button class="btn sec" data-r="invite">Send an invite</button><p style="margin:12px 0 0">Table code <span class="code" translate="no">' + N.room + '</span></p>') + (Learn && keep('learn.' + S.g, 0) ? Learn.note(S.g) : ''));
  }
  if (st === 'done' && Date.now() >= (N.showAt || 0) - 30) {
    if (G.over) return show(G.over(back));
    var P = S.P.slice().sort(function (a, b) { return (b.k === S.win) - (a.k === S.win) || b.w - a.w; }), w = S.win && of(S.win), solo = S.P.length === 1;
    return show((w ? champ(w) : ant('ant')) + '<h2>' + (w ? S.win === ME ? 'You win!' : esc(w.name) + ' wins!' : solo ? 'Well done!' : 'It’s a tie!') + '</h2>' + (G.result ? '<p>' + G.result() + '</p>' : '') + (solo ? '' : '<div class="rk">' + P.map(function (p) { return '<div>' + face(p) + '<span>' + esc(nm(p.k)) + '</span><b>' + G.score(p) + '</b></div>'; }).join('') + '</div>') + '<button class="btn" data-r="again">Play again</button>' + back);
  }
  var D = S.D, few = st === 'play' && D && G.bots && !of(ME).in && S.P.filter(function (p) { return p.in; }).length > (G.few === 0 ? 0 : 1) && !S.P.some(function (p) { return p.in && !p.bot; }), sk = $('skip'), hid = !few || D.ask; if (sk.classList.contains('hid') !== hid) { sk.classList.toggle('hid', hid); if (G.resize) G.resize(); } var mine = few && (D.skip || []).indexOf(ME) >= 0; sk.disabled = mine; sk.textContent = mine ? 'Waiting for the others' : 'Skip to the end';
  if (few && D.ask) { if (!askAt) { askAt = Date.now() + 1700; setTimeout(panel, 1720); } if (Date.now() >= askAt) return show('<h2>Only computers are left</h2><p>Keep watching to see who wins, or skip to the end. Then whoever is doing best wins.</p><button class="btn" data-r="watch">Keep watching</button><button class="btn sec" data-r="skip"' + (mine ? ' disabled>Waiting for the others' : '>Skip to the end') + '</button>' + back); } else askAt = 0;
  show(G.panel ? G.panel() : '');
}
$('panel').onclick = function (e) {
  var b = e.target.closest('[data-r],[data-o]'); if (!b || b.disabled) { if (e.target === $('panel') && G && G.shut) G.shut(); return; } if (b.dataset.o) { opt = b.dataset.o; put('opt.' + S.g, opt); return panel(); } var a = b.dataset.r;
  if (a === 'me') parent.postMessage('player', location.origin); else if (a === 'who') parent.postMessage({ who: b.dataset.k }, location.origin); else if (a === 'quit') quit(); else if (a === 'learn') Learn.go(); else if (a === 'nolearn') { put('learn.' + S.g, 1); panel(); } else if (a === 'start') send({ op: 'start', o: opt || G.first || '' }); else if (a === 'again') send({ op: 'again' }); else if (a === 'watch' || a === 'skip') send({ op: a }); else if (a === 'bot') send({ op: 'bot', lv: +b.dataset.i }); else if (a === 'unbot') send({ op: 'unbot', k: b.dataset.k });
  else if (a === 'invite') { var x = T('Come play ' + G.name + ' with me! Already have HC Games on your Home Screen? Open it, tap “Join with a code” and enter ' + N.room + '.') + '\n\n' + T('Don’t have the web app yet? Play here:') + '\n\nhttps://tinyschemes.com/hartfordcitygames/?t=' + N.room; if (navigator.share) navigator.share({ text: x }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(x).then(function () { b.textContent = 'Copied! ✓'; }); }
  else if (G.act) G.act(a, b);
};
function quit() { if (LES) return LES.stop(); if (S && st === 'play' && !G.stay && of(ME).in && S.P.filter(function (p) { return p.in; }).length > 1) return ask(T('Leave the game? You’ll be out.'), 'Leave', out); out(); }
function out() { if (N.ws) { var w = N.ws; N.ws = null; w.onclose = null; try { if (w.readyState === 1) w.send('{"op":"leave"}'); else w.close(); } catch (e) {} } N.end = N.end || 1; clearTimeout(N.timer); if (parent !== window) parent.postMessage('closeGame', location.origin); }
$('x').onclick = quit; $('skip').onclick = function () { send({ op: 'skip' }); }; document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
var last = 0; (function loop(t) { var dt = Math.min(.1, (t - last) / 1000); last = t; if (S && G && G.frame && st !== 'lobby') G.frame(dt); edge(); requestAnimationFrame(loop); })(0);
// the swipe from the edge of the screen (app.js) asks what a way back would do right now. 1: the page goes with the finger. 2: only a little, a question or the waiting room comes next. 0: no swipe, only the button.
// While a game is played it's off, because a thumb that steers or drags must never end up outside. Games where nothing is dragged and nobody hurries say calm: true, or a function
var edgeWas = -1; function edge() {
  if (!TR.edge) return; var v = document.getElementById('ask') ? 0 : !S || N.end || st === 'lobby' ? 1 : LES ? G.calm === true ? 2 : 0 : st === 'done' ? shown ? 1 : 0 : G && (typeof G.calm === 'function' ? G.calm() : G.calm) ? 1 : 0;
  if (v !== edgeWas) { edgeWas = v; TR.edge(v); }
}
// ---- inside the iPhone app (see the end of src/app.js)
function appRoom() { return { g: TR.g, code: TR.local ? '' : N.room, play: (st !== 'lobby' || !!LES) && !!S && !N.end, gear: true, set: !!(G && G.gear), sound: sound, people: S && !LES ? S.P.filter(function (p) { return !p.bot && p.k !== ME; }).map(function (p) { var a = PUBA[p.a] || p.a || 'dog'; if (IOSAPP.ink) IOSAPP.ink(a); return { k: p.k, name: p.name, a: a }; }) : [] }; }
function appGone() { var w = N.ws; if (!w) return; N.ws = null; w.onclose = null; try { w.close(); } catch (e) {} } // the app shows something else without asking
function appQuit() { if (LES) LES.stop(true); quit(); }
if (TR.learn) (function () { var on = 0, t = setInterval(function () { if (N.end || !TR.learn) return clearInterval(t); if (!S || !Learn) return; if (!on) { on = 1; Learn.go(); IOSAPP.tell(); } else if (!LES) { clearInterval(t); quit(); } }, 60); })(); // opened from the app's button: only the tutorial, then home
function appGear() { if (LES) LES.side = true; $('snd').onclick(); IOSAPP.tell(); }
function appSleep() { if (TR.local || !N.ws || N.end || !G || !(G.stay || G.keep || st === 'lobby' || st === 'done')) return; var w = N.ws; N.ws = null; w.onclose = null; N.down = true; try { w.close(); } catch (e) {} } // connects again when the app comes back
function appResult(prev) { // a game has just ended here
  if (!window.IOSAPP || !prev || !S) return; var xw = S.g === 'xw' && prev.phase === 'play' && S.D.solved && !prev.D.solved; if (!xw && !(prev.phase === 'play' && st === 'done')) return; var p = of(ME), D = S.D; if (!xw && !p.in && !p.w && !p.t && S.win !== ME) return;
  IOSAPP.post({ t: 'result', id: N.room + '.' + Date.now(), g: S.g, won: xw || (G.won ? !!G.won() : S.win === ME), alone: S.P.filter(function (q) { return !q.bot; }).length < 2, score: S.g === 'stack' ? D.L.length - 1 : S.g === 'says' ? D.seq.length - 1 : p.w || 0, hard: S.P.some(function (q) { return q.bot === 3; }) });
}
// "3, 2, 1" before a game that starts for everybody at once
var bigWas = ''; function count(t0, text) { var n = Math.ceil((t0 - clock()) / 1000), h = n > 0 && n < 4 ? (text ? '<small>' + text + '</small>' : '') + n : ''; if (h !== bigWas) { bigWas = h; $('big').innerHTML = h; if (h) sfx('tick'); } return n > 0; }
