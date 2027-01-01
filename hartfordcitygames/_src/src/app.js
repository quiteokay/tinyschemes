(function () {
  'use strict';
  var VERSION = '__VER__', ART = '__ART__', E = function (S) { return S && S.game === 'shanghai' ? Shanghai : Golf; }, G = Object.assign({}, Golf, { act: function (S, i, m) { return E(S).act(S, i, m); }, merge: function (A, B) { return E(A).merge(A, B); }, settle: function (S) { return E(S).settle(S); }, start: function (S) { return E(S).start(S); }, valid: function (S) { return !!S && (!S.game || S.game === 'shanghai') && E(S).valid(S); }, think: function (S, i) { return E(S).think(S, i); } }), $ = function (id) { return document.getElementById(id); };
  var FAM = { mom: 'Mom', anthony: 'Anthony', heidi: 'Heidi', satia: 'Satia', ayman: 'Ayman', lena: 'Lena', kim: 'Kim' }, AI = { gma: ['Grandma', 'easy', 'Grandma'], gpa: ['Grandpa', 'hard', 'Grandpa'], tiny: ['Tiny', 'easy', 'Tiny'], schemer: ['Schemer', 'hard', 'Schemer'] };
  // the public app at tinyschemes.com: the same games without the family. build.py makes it from this file, with public/texts.json and public/style.css
  var PUB = !!window.TINY, FPET = { mom: 'rabbit', anthony: 'bear', heidi: 'fox', satia: 'cat', ayman: 'owl', lena: 'raccoon', kim: 'moose', gma: 'tiny', gpa: 'schemer' };
  var APP = PUB && !!window.TINYAPP; // inside the iPhone app: it has its own start screen, see ios/
  var IOS = window.IOSAPP || null; // the other iPhone app, the one in /ios/ of this repository (branch ios-app): see the end of this file
  function betaOn() { return PUB || get('beta', false); }
  var CFG = { golf: { name: 'Golf', unit: 'Hole', n: 9, go: 'Tee off!', tut: 'tutDone' }, shanghai: { name: 'Shanghai', unit: 'Round', n: 7, go: 'Deal the cards', tut: 'tutDone.sh' } };
  function gid(S) { return S && S.game === 'shanghai' ? 'shanghai' : 'golf'; }
  function cfg(S) { return CFG[gid(S || T)]; }
  function nOf(S) { return S.len || CFG[gid(S)].n; } // how many holes or rounds. len: only in somebody's very first game of Golf, see quickGame()
  var LINK = window.GOLF_ME || (FAM[get('fam', '')] ? get('fam', '') : null), saved = '', canMail = false, T = null, view = 'home', tut = null, sheetId = '', seenAt = {}, tables = {}, changed = 0, lastPub = 0, missT = 0, holeShown = '', downSince = 0, offline = false, gone = {}, moreSaves = false;
  var PETS = ['dog', 'cat', 'bear', 'rabbit', 'raccoon', 'owl', 'fox', 'moose'], OLD = { bunny: 'rabbit', panda: 'raccoon', koala: 'bear', frog: 'owl', penguin: 'moose' }, avm = get('avm', {}), CUTE = 'Waffles Pickles Biscuit Noodle Muffin Peanut Pudding Button Mochi Pancake Dumpling Sprout Nugget Bubbles Twinkle Pumpkin Cupcake Pretzel Jellybean Snickers Tater Pebbles Olive Cocoa Doodle Marbles Truffle Popcorn Clover Sunny'.split(' ');
  // computers: one Grandma, one Grandpa, and any of the animals. In the public app Tiny, Schemer and the ants in ants.js (BOTS), which go by the animals' keys
  // Tiny in different outfits. Until v0.58 people picked one of these or an animal in the public app, and keep it until they change it. Now they make their own ant there. Drawn by public/players.py
  var TINYS = { tinychef: 'Chef', tinyroyal: 'Royal', tinyspy: 'Spy', tinypilot: 'Pilot', tinypirate: 'Pirate', tinyastro: 'Astronaut', tinycowboy: 'Cowboy', tinyflower: 'Flowers' };
  function canBe(a) { return PETS.indexOf(a) >= 0 || TINYS.hasOwnProperty(a) || Ants.is(a); } // or an ant of their own, see ants.js
  PETS.forEach(function (p) { var n = PUB ? Ants.BOTS[p][0] : p[0].toUpperCase() + p.slice(1); AI[p] = [n, '', n]; });
  function get(k, d) { try { var v = localStorage.getItem('golf.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function put(k, v) { try { if (v === null) localStorage.removeItem('golf.' + k); else localStorage.setItem('golf.' + k, JSON.stringify(v)); } catch (e) {} }
  // every unfinished game has its own save, so one can never replace another
  function saves() { var a = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf('golf.g.') === 0) { var o = get(k.slice(5), null); if (o && G.valid(o.S)) a.push(o); } } } catch (e) {} return a.sort(function (x, y) { return y.t - x.t; }); }
  ['table', 'table.sh'].forEach(function (k) { var S = get(k, null); if (S && G.valid(S) && S.phase !== 'lobby' && S.phase !== 'done') put('g.' + S.code, { t: Date.now(), S: S }); if (S) put(k, null); });
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  // language: the phone's own unless picked in Settings. Text size: 0, 1 or 2
  var TILE = {}; [].forEach.call(document.querySelectorAll('#betat .tile'), function (e) { TILE[e.dataset.g || 'tram'] = e.outerHTML.replace(' id="tramt"', ''); }); // in English, for the copies on the start screen
  I18N.set(IOS && IOS.lang || get('lang', '') || I18N.phone());
  function sizes() { var z = get('size', 0), s = document.documentElement.style; s.setProperty('--f', [1, 1.16, 1.32][z]); s.setProperty('--ft', [1, 1.12, 1.24][z]); document.body.classList.toggle('big', z > 0); }
  sizes();
  // table color, only on this phone: [name, background, title shadow]
  var COLS = { green: ['Green', '#2b7d50', '#1d5a39'], blue: ['Blue', '#235a96', '#173e6a'], purple: ['Purple', '#5b3a94', '#3d2468'], red: ['Red', '#8f2b3d', '#641a29'], teal: ['Teal', '#17707a', '#0e4d55'], black: ['Black', '#1d2024', '#000'] };
  // what the table is made of. Also only on this phone, and separate from color and card design
  var SURF = { classic: 'Classic', 'family-oak': 'Family Oak', 'textured-glass': 'Textured Glass' };
  function curSurf() { var k = get('surf', 'classic'); return SURF[k] ? k : 'classic'; }
  function surfUrl(k) { return '/hartfordcitygames/img/surface-' + k + '.webp?v=' + ART; }
  function surface() { var k = curSurf(), s = document.documentElement.style; document.body.classList.toggle('tex', k !== 'classic'); document.body.classList.toggle('glass', k === 'textured-glass'); if (k === 'classic') s.removeProperty('--surf'); else { new Image().src = surfUrl(k); s.setProperty('--surf', 'url("' + surfUrl(k) + '")'); } }
  surface();
  function surfSheet() {
    var c = curSurf(), demo = [[5, 18, 31 + 0], [39 + 8, 39 + 9, 39 + 10, 39 + 11]]; sheet('surf', head('Table design') + '<div class="sfs">' + Object.keys(SURF).map(function (k) { return '<button data-a="surf" data-k="' + k + '" class="' + (k === c ? 'on' : '') + '" aria-pressed="' + (k === c) + '"><span class="sfd' + (k === 'classic' ? '' : ' t') + '"' + (k === 'classic' ? '' : ' style="background-image:url(' + surfUrl(k) + ')"') + '>' + demo.map(function (g) { return '<span class="mld"><span class="fan">' + g.map(function (x) { return pc(x, 'm'); }).join('') + '</span></span>'; }).join('') + '</span><b>' + SURF[k] + (k === c ? ' ✓' : '') + '</b></button>'; }).join('') + '</div>');
  }
  function curCol() { var k = get('col', PUB ? 'teal' : 'green'); return COLS[k] ? k : 'green'; }
  function colors() { var k = curCol(), c = PUB && view !== 'table' ? ['', '#fbf1dd', 'transparent'] : COLS[k], s = document.documentElement.style, m = document.querySelector('meta[name=theme-color]'); s.setProperty('--bg', c[1]); s.setProperty('--deep', c[2]); var dk = c[1] === '#1d2024'; s.setProperty('--sh', dk ? '255,255,255' : '0,0,0'); s.setProperty('--sk', dk ? '.62' : '1'); if (m) m.content = c[1]; }
  colors();
  var UA = navigator.userAgent, IPHONE = /iPhone|iPod/.test(UA), IPAD = /iPad/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  // Android: the browser offers its own install window; keep the offer for our button
  var ANDR = /Android/.test(UA), offer = null;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); offer = e; if (sheetId === 'inst') install(); });
  addEventListener('appinstalled', function () { offer = null; if (sheetId === 'inst') closeSheet(); toast('Installed! Open HC Games from your Home Screen', 6000); });
  function instGo() { var o = offer; if (!o) return install(); offer = null; o.prompt(); if (o.userChoice) o.userChoice.then(function (q) { if (q.outcome !== 'accepted' && sheetId === 'inst') install(); }); }
  var SA = !!IOS || navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  // the family can have another name and picture in the public app
  var me = LINK ? Object.assign({ k: LINK, name: FAM[LINK] }, window.TINY ? get('pubme', {}) : {}) : get('me', null) || guest(), led = get('ledger', {}), vol = get('vol', get('sound', true) ? 2 : 0), sound = vol > 0;
  if (PUB && !LINK && !get('picked', 0) && PETS.indexOf(me.a) >= 0) { me.a = any(Ants.READY)[1]; put('me', me); } // an animal by chance, from before the ants. One they chose stays
  if (!LINK && Names.rude(me.name)) { me.name = any(CUTE); put('me', me); } // picked before there was a filter
  var tap = window.PointerEvent ? 'click' : 'click';

  function any(a) { return a[Math.random() * a.length | 0]; }
  // no personal link: hand out a cute name and animal. ?p= carries them over when the page is added to the Home Screen
  function guest() {
    var q = new URLSearchParams(location.search), c = /^(g-[a-z]+-[a-z0-9]{4,8})\.(.{1,16})$/.exec(q.get('p') || ''), p = any(PETS), a = canBe(q.get('a')) ? q.get('a') : PUB ? any(Ants.READY)[1] : p; if (PETS.indexOf(a) >= 0) p = a;
    if (c) { put('picked', 1); if (/^[a-z0-9]{24}$/.test(q.get('h') || '')) put('pass', q.get('h')); if (q.get('b')) put('been', 1); } var g = c ? { k: c[1], name: c[2], a: q.get('a') ? a : petOf(c[1]) } : { k: 'g-' + p + '-' + Math.random().toString(36).slice(2, 8).padEnd(6, '0'), name: any(CUTE), a: a }; put('me', g); return g; // the animal in the id is what a version from before ants shows
  }

  // ---------------------------------------------------------------- pictures
  // a guest's animal: the one they picked, or else the one in their id
  function petOf(k) { var p = /^g-([a-z]+)-/.exec(k), a = p && (OLD[p[1]] || p[1]); return PETS.indexOf(a) >= 0 ? a : 'dog'; }
  function look(k) { if (PUB && FPET[k]) k = k === me.k && me.a || avm[k] || FPET[k]; return FAM[k] || AI[k] || canBe(k) || OLD[k] ? k : k === me.k && me.a ? me.a : avm[k] || petOf(k); }
  function img(a) { return Ants.is(a) ? Ants.url(a) : '/hartfordcitygames/img/av-' + a + '.webp?v=' + ART; }
  function pic(k) { return img(PUB && AI[k] && Ants.bot(k, T ? humans(T).map(function (s) { return look(s.k); }) : null) || look(k)); } // k: a player. A person who once picked the fox still is one, the computer called fox isn't
  // a computer's name goes with this app's pictures, also in a game from before v0.65 or from the family's app
  function named(S) { S.seats.forEach(function (s) { if (!s.ai || !Ants.BOTS.hasOwnProperty(s.k) || !AI[s.k]) return; var m = /^(.*?)( \d+)?$/.exec(s.name), n = AI[s.k][0]; if (m[1] !== n && (m[1] === Ants.BOTS[s.k][0] || m[1].toLowerCase() === s.k)) { s.name = ''; s.name = nm(S, n); } }); return S; }
  function learn(k, a) { if ((/^g-/.test(k) || PUB && FAM[k]) && k !== me.k && canBe(a) && avm[k] !== a) { avm[k] = a; put('avm', avm); } }
  function fullName(k, n) { return AI[k] ? n.replace(AI[k][0], AI[k][2]) : n; }
  function av(k, w) { return '<img class="av" alt="" src="' + pic(k) + '"' + (w ? ' style="width:' + w + 'px;height:' + w + 'px"' : '') + '>'; }
  var scoresFor = '';
  // the end of a round shows every hand the way its player had it. Only their own phone knows that order, so it tells the others.
  // It travels with the "computer plays for" notes (at 100 + seat), because phones on older versions pass those on untouched
  function tellOrd() {
    var i = mySeat(), q, r; if (!isSh(T) || T.tut || (T.phase !== 'holeend' && T.phase !== 'done') || i < 0 || !T.hands[i].length) return; r = T.g + '/' + T.hole; q = T.meta.cover[100 + i]; if (q && q.r === r) return;
    var l = []; for (var k in staged) l = l.concat(staged[k]); l = l.concat(sorted(T.hands[i].filter(function (c) { return l.indexOf(c) < 0; })));
    meta(function (m) { m.cover[100 + i] = { on: false, ts: Math.max(Date.now(), ((q || {}).ts || 0) + 1), r: r, l: l }; });
  }
  function handOf(S, j) { // computers, and people whose phone hasn't said: by number when the round is mostly sets, otherwise by suit. Jokers last
    var H = S.hands[j], q = S.meta.cover[100 + j]; if (!G.isAI(S, j) && q && q.r === S.g + '/' + S.hole && Array.isArray(q.l) && q.l.length === H.length && H.every(function (c) { return q.l.indexOf(c) >= 0; })) return q.l;
    var c = X.CON[S.hole - 1], suits = c.replace(/S/g, '').length >= c.replace(/R/g, '').length, v = function (x) { return X.rank(x) || 13; };
    return H.slice().sort(function (a, b) { var ja = X.joker(a), jb = X.joker(b); return ja - jb || (ja ? a - b : (suits ? X.suit(a) - X.suit(b) || v(a) - v(b) : v(a) - v(b) || X.suit(a) - X.suit(b)) || a - b); });
  }
  function robot(j) { return !!T && !T.seats[j].ai && !!T.meta.cover[j] && T.meta.cover[j].on; }
  function bot(j) { return robot(j) ? '<svg class="rb" viewBox="0 0 24 24" role="img" aria-label="A robot is playing"><circle cx="12" cy="12" r="12" fill="#fff"/><path d="M12 7V4.500" stroke="#27343b" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="4" r="1.6" fill="#d62e67"/><rect x="5" y="7" width="14" height="11.500" rx="3.4" fill="#5b8fd6" stroke="#27343b" stroke-width="1.6"/><circle cx="9.300" cy="12" r="1.700" fill="#fff"/><circle cx="14.700" cy="12" r="1.700" fill="#fff"/><path d="M9.500 15.600h5" stroke="#fff" stroke-width="1.500" stroke-linecap="round"/></svg>' : ''; }
  function cls(v) { return v === -5 ? 'ace' : v <= 3 ? 'lo' : v <= 6 ? 'md' : v <= 9 ? 'hi2' : 'bad'; }
  function num(v) { return v < 0 ? '−' + -v : '' + v; }
  function face(v, x, a) { return '<div class="card up ' + cls(v) + ' ' + (x || '') + '" ' + (a || '') + '><b>' + num(v) + '</b><img alt="" src="/hartfordcitygames/img/f' + v + '.webp?v=' + ART + '"></div>'; }
  function mc(v, x, a) { return v === null ? '<div class="mc ' + (x || '') + '" ' + (a || '') + '></div>' : '<div class="mc up ' + cls(v) + ' ' + (x || '') + '" ' + (a || '') + '>' + num(v) + '</div>'; }
  var I = {
    gear: '<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" stroke="currentColor" stroke-width=".9" stroke-linejoin="round"><path d="M9.9 4.6L10.2 1.6L13.8 1.6L14.1 4.6L15.8 5.3L18.1 3.3L20.7 5.9L18.7 8.2L19.4 9.9L22.4 10.2L22.4 13.8L19.4 14.1L18.7 15.8L20.7 18.1L18.1 20.7L15.8 18.7L14.1 19.4L13.8 22.4L10.2 22.4L9.9 19.4L8.2 18.7L5.9 20.7L3.3 18.1L5.3 15.8L4.6 14.1L1.6 13.8L1.6 10.2L4.6 9.9L5.3 8.2L3.3 5.9L5.9 3.3L8.2 5.3ZM15.4 12a3.4 3.4 0 1 0-6.8 0a3.4 3.4 0 1 0 6.8 0Z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5.5" y="4" width="4.5" height="16" rx="1.5"/><rect x="14" y="4" width="4.5" height="16" rx="1.5"/></svg>',
    dots: '<svg width="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="#eef1f4"/><g fill="#27343b"><circle cx="10" cy="17" r="2.4"/><circle cx="17" cy="17" r="2.4"/><circle cx="24" cy="17" r="2.4"/></g></svg>',
    lines: '<svg width="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="#eef1f4"/><path d="M10 12h14M10 17h14M10 22h14" stroke="#27343b" stroke-width="2.4" stroke-linecap="round"/></svg>',
    down: '<svg width="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="#e3e6ea"/><path d="M10.5 14l6.5 6.5 6.5-6.5" fill="none" stroke="#27343b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    share: '<svg width="32" viewBox="0 0 24 24" fill="none" stroke="#0a7aff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V2.5M8 6l4-3.5L16 6M7.5 10H5v11h14V10h-2.5"/></svg>',
    plus: '<svg width="32" viewBox="0 0 24 24" fill="none" stroke="#27343b" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
    add: '<span style="background:#0a7aff;color:#fff;border-radius:16px;padding:5px 12px;font-size:calc(15px*var(--f));font-weight:800">Add</span>'
  };

  // ---------------------------------------------------------------- sound
  // "ambient" plays along with music from other apps instead of stopping it. Set before any sound is made.
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
  var LOUD = [0, .07, .22, .55]; // off, low, medium, high
  var AC = null, MG = null, acOld = false, acSeen = null;
  // iPhones can leave the sound dead after a lock, a call or another app, even when it claims to be running.
  // So the first tap after coming back, or after the clock of the sound has stood still, starts a fresh one.
  function audioOn(fresh) {
    if (!sound) return;
    try {
      var now = performance.now();
      if (AC && acSeen && now - acSeen.at > 700) { if (AC.state !== 'running' || AC.currentTime === acSeen.t) acOld = true; acSeen = null; }
      if (AC && (acOld || fresh === true || AC.state === 'closed')) { var o = AC; AC = MG = acSeen = null; try { var c = o.close(); if (c && c.catch) c.catch(function () {}); } catch (e) {} }
      if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); MG = AC.createGain(); MG.gain.value = LOUD[vol]; MG.connect(AC.destination); acOld = false; }
      if (AC.state !== 'running') { var r = AC.resume(); if (r && r.catch) r.catch(function () {}); }
      if (!acSeen) acSeen = { at: now, t: AC.currentTime };
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState !== 'visible') acOld = true; });
  ['touchend', 'click', 'keydown'].forEach(function (e) { document.addEventListener(e, audioOn, true); });
  function tone(f, t, d, v, type) { var o = AC.createOscillator(), g = AC.createGain(), s = AC.currentTime + t; o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .012); g.gain.exponentialRampToValueAtTime(.0008, s + d); o.connect(g); g.connect(MG); o.start(s); o.stop(s + d + .02); }
  function swish(d, v, f) { var n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (var i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); var s = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .8; g.gain.value = v; s.connect(q); q.connect(g); g.connect(MG); s.start(); }
  // recorded card and golf sounds: [file, loudness]. Leveled to sit next to the chimes. Until one is loaded, or if it can't be, the built-in sound plays instead
  var CLIPS = { draw: ['card-draw', 2.8], disc: ['card-discard', 3.2], sort: ['card-sort', 2.2], deal: ['card-shuffle', 2.2], tap: ['putter-tap', 3], drop: ['cup-drop', 2.3], win: ['game-win', 1.9] }, OLDS = { draw: 'card', disc: 'put', sort: 'soft', deal: 'card', drop: 'cup' }, clipAt = {};
  function loadClips() {
    var O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O || !window.fetch) return;
    Object.keys(CLIPS).forEach(function (k) {
      fetch('/hartfordcitygames/snd/' + CLIPS[k][0] + '.mp3?v=' + ART).then(function (q) { if (!q.ok) throw 0; return q.arrayBuffer(); }).then(function (d) {
        new O(1, 1, 44100).decodeAudioData(d, function (f) { var a = f.getChannelData(0), i = 0; while (i < a.length && Math.abs(a[i]) < .012) i++; CLIPS[k][2] = f; CLIPS[k][3] = Math.max(0, i / f.sampleRate - .004); }, function () {}); // skips the silence at the start
      }).catch(function () {});
    });
  }
  function clip(n) {
    var q = CLIPS[n], now = performance.now(); if (!q || !q[2]) return false; if (now - (clipAt[n] || -999) < 70) return true; clipAt[n] = now;
    var o = AC.createBufferSource(), g = AC.createGain(); o.buffer = q[2]; if (n === 'draw' || n === 'disc' || n === 'sort') o.playbackRate.value = .96 + Math.random() * .08; g.gain.value = q[1]; o.connect(g); g.connect(MG); o.start(0, q[3]); return true;
  }
  function sfx(n) {
    if (!sound || !AC || AC.state !== 'running' || document.visibilityState !== 'visible') return;
    try {
      if (clip(n)) return; n = OLDS[n] || n;
      if (n === 'card') swish(.09, 1, 2400); else if (n === 'soft') swish(.07, .5, 2000); else if (n === 'tap') tone(1500, 0, .04, .3, 'triangle'); else if (n === 'put') { swish(.06, .9, 1300); tone(190, 0, .09, .35, 'triangle'); }
      else if (n === 'pair') { tone(660, 0, .16, .4); tone(990, .1, .28, .4); } else if (n === 'turn') { tone(784, 0, .14, .3); tone(1047, .12, .22, .3); }
      else if (n === 'cup') { [520, 430, 500, 390].forEach(function (f, i) { tone(f, i * .07, .08, .35 - i * .05, 'triangle'); }); tone(1046, .34, .4, .3); }
      else if (n === 'win') [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * .13, .32, .38, 'triangle'); });
      else if (n === 'end') [440, 554, 659].forEach(function (f, i) { tone(f, i * .11, .25, .3, 'triangle'); });
    } catch (e) {}
  }

  // ---------------------------------------------------------------- layout
  // sets and runs: overlap the cards a little more if they don't all fit, and show an arrow if some are still out of sight
  // one row as long as every card still shows enough of its number to read and tap
  function oneRow(n) { var big = document.body.classList.contains('big'), wd = document.body.classList.contains('wide'), W = wd ? Math.min(innerWidth / 2, 440) : Math.min(innerWidth, 560) - 24, pw = wd ? 54 : Math.min((W + 4) / 5.3, 76); return n < 6 || (W - pw) / (n - 1) >= (big ? 27 : 21.5); }
  // The two piles are at the bottom of the table, close to the hand. Sets and runs go in rows above them, then left and right of them.
  // If they don't fit even when small, the piles move to the right edge and the sets and runs scroll beside them.
  function around(m, W, H, pw) {
    var ks = [].slice.call(m.children), g = 6, h = ks.length ? ks[0].offsetHeight : 0, ph = pw * 1.4 + 22, pl = pw * 2 + 14 + 30, top = H - ph, seg = [], out = [];
    if (top < 0) return null; if (!ks.length) return out;
    var n = Math.floor((top + 2) / (h + g)), sd = Math.floor((ph + g) / (h + g)), y0 = top + (ph - sd * (h + g) + g) / 2, k; if (sd < 1 && h <= H) { sd = 1; y0 = H - h; }
    for (k = 0; k < n; k++) seg.push({ x: 0, y: k * (h + g), w: W }); if (n * (h + g) - g <= y0 - 2 || !n) for (k = 0; k < sd; k++) seg.push({ x: 0, y: y0 + k * (h + g), w: (W - pl) / 2 }, { x: (W + pl) / 2, y: y0 + k * (h + g), w: (W - pl) / 2 });
    seg.forEach(function (q) { q.u = 0; q.i = []; });
    for (k = 0; k < ks.length; k++) { var w = ks[k].offsetWidth, f = null; for (var z = 0; z < seg.length && !f; z++) if (seg[z].u + w <= seg[z].w + .5) f = seg[z]; if (!f) return null; f.i.push([k, w]); f.u += w + g; }
    seg.forEach(function (q) { var x = q.x + (q.w - q.u + g) / 2; q.i.forEach(function (a) { out[a[0]] = [x, q.y]; x += a[1] + g; }); }); return out;
  }
  function fitMelds() {
    var m = document.querySelector('#mid .mel'), p = m && m.parentNode, ms = $('mid').style; if (!m) return; m.classList.remove('cr'); p.classList.remove('dk', 'col'); [].forEach.call(m.children, function (e) { e.style.left = e.style.top = ''; });
    var H = m.clientHeight - 12, W = m.clientWidth - 12, big = Math.min(parseFloat(document.documentElement.style.getPropertyValue('--pw')) || 69, 76, (H - 22) / 1.4), tr = [[big, 32], [big * .84, 28], [Math.min(big, 48), 28]], pos = null;
    if (big >= 40) for (var a = 0; a < 3 && !pos; a++) for (var z = 38; z >= tr[a][1] && !pos; z -= 2) { m.style.setProperty('--mp', z + 'px'); pos = around(m, W, H, tr[a][0]); if (pos) ms.setProperty('--dw', tr[a][0].toFixed(1) + 'px'); }
    if (pos) { pos.forEach(function (q, k) { var e = m.children[k].style; e.left = (q[0] + 6).toFixed(1) + 'px'; e.top = (q[1] + 6).toFixed(1) + 'px'; }); return more(); }
    p.classList.add('dk'); var dw = Math.min(52, (p.clientHeight - 36) / 2.8), col = dw >= 40; p.classList.toggle('col', col); ms.setProperty('--dw', Math.max(38, col ? dw : Math.min(50, (p.clientHeight - 24) / 1.4)).toFixed(1) + 'px'); var full = function () { return m.scrollHeight > m.clientHeight + 2; };
    for (z = 38; z >= 28; z -= 2) { m.style.setProperty('--mp', z + 'px'); if (!full()) break; } if (z < 28) { m.style.setProperty('--mp', '28px'); m.classList.add('cr'); } more();
  }
  if (window.ResizeObserver) new ResizeObserver(function () { if (T && view === 'table' && isSh(T)) fitMelds(); }).observe($('mid'));
  function more() { var m = document.querySelector('#mid .mel'); $('mid').classList.toggle('more', !!m && m.scrollHeight - m.scrollTop - m.clientHeight > 8); }
  document.addEventListener('scroll', function (e) { if (e.target.classList && e.target.classList.contains('mel')) more(); }, true);
  function bring(e) { if (e) e.scrollIntoView({ block: 'nearest' }); }
  function layout() {
    I18N.flush();
    var h = window.innerHeight, w = window.innerWidth, rs = document.documentElement.style;
    rs.setProperty('--appH', h + 'px');
    if (SA && !IOS && (IPHONE || IPAD)) { rs.setProperty('--drop', '14px'); if (IPHONE && w < h && Math.max(screen.width, screen.height) - h > 30) rs.setProperty('--sab', '0px'); else rs.removeProperty('--sab'); }
    document.body.classList.toggle('shv', !!T && view === 'table' && isSh(T)); var wide = w > h * 1.25 && h < 620; document.body.classList.toggle('wide', wide);
    if (!T || view !== 'table') return;
    var cs = getComputedStyle($('app')), H = h - parseFloat(cs.paddingTop) - ((+document.documentElement.style.getPropertyValue('--ft') || 1) - 1) * (wide ? 60 : 130), W = Math.min(w, wide ? 940 : 560), n = Math.max(1, T.seats.length - 1), sab = parseFloat(getComputedStyle($('mine')).paddingBottom) || 12;
    if (isSh(T)) { var A = H - 70 - 58 - 46 - sab, pw = wide ? Math.min(54, (H - 70 - 58 - 64) / 1.4, (W * .5) / 6.4) : Math.min((W - 20) / 5.3, 76, (A - 146) / (document.querySelectorAll('#mine .hr').length > 1 ? 2.55 : 2.1) / 1.4); rs.setProperty('--pw', Math.floor(pw) + 'px'); fitMelds(); return; }
    var areaW = wide ? W * .5 : W, R = 1.4, best = null;
    // four or five others: use two rows with bigger cards if my own cards stay big enough
    (n > 3 ? [n === 4 ? 2 : 3, n] : [n]).forEach(function (per) {
      if (best) return; var rows = Math.ceil(n / per), ow = Math.min(rows > 1 ? 150 : 168, (areaW - 16 - (per - 1) * 6) / per), mw = Math.min(rows > 1 ? 23 : 30, Math.floor((ow - 16 - 9) / 4)), mh = Math.round(mw * R), tight = ow < 92, oh = ((tight ? 66 : rows > 1 ? 47 : 54) + mh * 2 + 3) * rows + (rows - 1) * 5, cw, ch;
      if (wide) { ch = Math.min((H - 54 - 44 - 8 - sab) / 2, (H - 54 - oh - 70 - 34)); cw = Math.min(ch / R, (W * .5 - 44) / 4); }
      else { ch = (H - 54 - oh - 58 - 44 - 8 - sab - 30 - 22) / 3; cw = Math.min((W - 20 - 24) / 4, ch / R, 112); }
      if (rows === 1 || (cw >= 50 && !wide)) best = { ow: ow, mw: mw, mh: mh, tight: tight, cw: cw, rows: rows };
    });
    var cw = best.cw, ch, mw = best.mw, mh = best.mh; $('opps').classList.toggle('tight', best.tight); $('opps').classList.toggle('two', best.rows > 1); rs.setProperty('--ow', Math.floor(best.ow) + 'px');
    ch = cw * R; rs.setProperty('--cw', Math.floor(cw) + 'px'); rs.setProperty('--ch', Math.floor(ch) + 'px'); rs.setProperty('--mw', mw + 'px'); rs.setProperty('--mh', mh + 'px');
  }
  addEventListener('resize', layout); addEventListener('orientationchange', function () { setTimeout(layout, 300); });
  function backUrl(k) { return k === 'photo' ? get('photo', '') : '/hartfordcitygames/img/back-' + k + '.webp?v=' + ART; }
  function curBack() { var b = get('back', 'family'); return !BACKS[b] || (b === 'photo' && !get('photo', '')) ? PUB ? 'tiny' : 'family' : b; }
  function setBack() { if (curBack() !== 'photo') new Image().src = backUrl(curBack()); document.documentElement.style.setProperty('--back', 'url(' + backUrl(curBack()) + ')'); }
  // a new screen comes in from the right, going back from the left. Tables only fade in: the cards measure their places
  var DEEP = { home: 0, lobby: 1, table: 2 };
  function comeIn(id, c) { var e = $(id); e.classList.remove('fwd', 'bwd', 'fad', 'rise'); if (calm || Date.now() - landed < 600) return; void e.offsetWidth; e.classList.add(c); clearTimeout(e._en); e._en = setTimeout(function () { e.classList.remove(c); }, 420); }
  function show(v) { var was = view; view = v; appTell(); if (was !== v) setTimeout(function () { if (view === v) comeIn(v, v === 'table' ? 'fad' : DEEP[v] > DEEP[was] ? 'fwd' : 'bwd'); }, 0); if (PUB) colors(); ['home', 'lobby', 'table'].forEach(function (x) { $(x).classList.toggle('hid', x !== v); }); native(); if (v !== 'table') $('coach').classList.add('hid'); }
  // change only what is different, so pictures and pop-ups never blink
  function paint(el, html) { if (el._h === html && el.firstChild) return; el._h = html; var t = document.createElement('template'); t.innerHTML = html; blend(el, t.content); }
  function blend(a, b) {
    var x = a.firstChild, y = b.firstChild, nx, ny;
    while (y) { ny = y.nextSibling; if (!x) a.appendChild(y); else { nx = x.nextSibling; if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || x.nodeName === 'INPUT' || x.nodeName === 'CANVAS' || (x.namespaceURI !== 'http://www.w3.org/1999/xhtml')) a.replaceChild(y, x); else if (x.nodeType === 3) { if (x.data !== y.data) x.data = y.data; } else { var i, n, A = y.attributes, B = x.attributes; for (i = B.length - 1; i >= 0; i--) if (!y.hasAttribute(n = B[i].name)) x.removeAttribute(n); for (i = 0; i < A.length; i++) if (x.getAttribute(A[i].name) !== A[i].value) x.setAttribute(A[i].name, A[i].value); blend(x, y); } x = nx; } y = ny; }
    while (x) { nx = x.nextSibling; a.removeChild(x); x = nx; }
  }
  // translate a message, then show card names like K♠ as small cards in the suit's color
  function rich(t) { return esc(I18N.t(t)).replace(/(10|[2-9AJQK])([♠♥♦♣])\uFE0E?/g, function (_, k, s) { var n = '♠♥♦♣'.indexOf(s); return '<i class="cn s' + n + '" role="img" aria-label="' + k + ' of ' + ['spades', 'hearts', 'diamonds', 'clubs'][n] + '">' + k + '<i class="su' + n + '"></i></i>'; }).replace(/(<i class="cn[^>]*>[^<]*<i[^>]*><\/i><\/i>)([?!.,”“]+)/g, '<span class="nw1">$1$2</span>'); }
  var tt; function toast(m, ms) { tell({ kind: 'toast', t: I18N.t(String(m)) }); if (IOS && view === 'home' && !appWin()) IOS.post({ t: 'toast', m: I18N.t(String(m)), ms: ms || 2600 }); $('toast').innerHTML = rich(m); placeToast(); $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { $('toast').classList.remove('on'); }, ms || 2600); }
  // At the Shanghai table: on the free part of the table, so it doesn't hide the other players. With a full table: on the recent moves.
  function placeToast() {
    var t = $('toast'), st = t.style, p = document.querySelector('#mid .ptb'); st.top = st.left = st.maxWidth = ''; t.classList.remove('tny'); t.classList.toggle('tb', !!T && view === 'table' && !sheetId);
    if (!T || view !== 'table' || !isSh(T) || sheetId || !p) return;
    var R = p.getBoundingClientRect(), W = window.innerWidth, set = function (q, w) { st.left = q.left + q.width / 2 + 'px'; st.maxWidth = w + 'px'; };
    set(R, R.width - 16); t.classList.toggle('tny', t.offsetHeight > R.height - 8); var h = t.offsetHeight, end = p.classList.contains('dk') ? R.bottom : p.querySelector('.dps').getBoundingClientRect().top - 6, top = Math.max(R.top + 4, end - h - 6), low = R.top; p.querySelectorAll('.mld').forEach(function (m) { var q = m.getBoundingClientRect(); if (q.top < end) low = Math.max(low, q.bottom); });
    var g = document.querySelector('#mid .log'); if (low > top && g) { var q = g.getBoundingClientRect(); set(q, q.width); if (t.offsetHeight > q.height + 6) t.classList.add('tny'); h = t.offsetHeight; top = Math.min(q.top + (q.height - h) / 2, q.bottom - h); }
    st.top = top + 'px';
  }
  // fetch every picture soon after opening, so nothing shows up blank later. What this phone uses comes first.
  var kept = [];
  function preload() {
    loadClips();
    var I = '/hartfordcitygames/img/', nm = [], q = [], add = function (u) { if (u && q.indexOf(u) < 0) q.push(u); };
    if (curSurf() !== 'classic') add(surfUrl(curSurf())); if (curBack() !== 'photo') add(backUrl(curBack()));
    Object.keys(SURF).forEach(function (k) { if (k !== 'classic') add(surfUrl(k)); }); Object.keys(BACKS).forEach(function (k) { if (k !== 'photo') add(backUrl(k)); });
    (PUB ? ['tiny', 'schemer'].concat(COURT[10], COURT[11], COURT[12]) : Object.keys(FAM).concat(Object.keys(AI))).forEach(function (k) { nm.push('av-' + k); }); nm.push('joker', 'f-5'); for (var v = 0; v <= 12; v++) nm.push('f' + v);
    nm.forEach(function (n) { add(I + n + '.webp?v=' + ART); });
    var next = function () { var u = q.shift(); if (!u) return; var m = new Image(); kept.push(m); m.onload = function () { if (m.decode) m.decode().catch(function () {}); next(); }; m.onerror = next; m.src = u; };
    next(); next(); next(); next();
  }
  function sheet(id, html, lock) {
    var o = $('ov'), old = o.lastChild, was = sheetId, fresh = o.classList.contains('hid') && Date.now() - shut > 80, page = FULL[id] && (fresh || FULL[was]) && Date.now() - landed > 600; if (sheetId === 'inst' && id !== 'inst') carry(false);
    if (IOS && id !== was) o.classList.toggle('top1', view === 'home' && !appWin() && !(was === 'set' && FULL[id]) && id !== 'rone'); if (!was || id === 'set') under = null; else if (was === 'set' && FULL[id]) under = { el: old, y: old.scrollTop };
    if (old && sheetId === id) { var y = old.scrollTop; old._h = null; paint(old, html); old.scrollTop = y; } else o.innerHTML = '<div class="sheet' + (page ? id === 'set' && was ? ' bwd' : ' fwd' : fresh ? ' pop' : '') + '" id="sh-' + id + '">' + html + '</div>';
    puttStop();
    sheetId = id; locked = !!lock; native(); appTell(); o.classList.toggle('pop', fresh); o.classList.toggle('full', !!FULL[id]); o.classList.remove('hid'); o.onclick = function (e) { if (!lock && e.target === o) leave(); };
  }
  var shut = 0, locked = false, under = null; // under: Settings, when a page was opened from there. Back goes there first
  function dirty() { var i = $('gname'); return sheetId === 'name' && !!i && (nameSheet.a !== nameSheet.was || i.value.trim() !== me.name); }
  // the ✕ or the arrow, a tap next to the window or Android's Back: a new ant or name is not thrown away without asking
  function leave(then) {
    var go = function () { closeSheet(); if (then) then(); }, y; if (under && FULL[sheetId]) { y = under.y; (under.go || settings)(); $('ov').lastChild.scrollTop = y; return; } if (!dirty()) return go();
    ask(I18N.t('Save your changes?'), 'Save', nameGo, 'Don’t save', go);
  }
  function nameGo() { if (Names.rude($('gname').value)) { toast('Please pick another name', 3000); return $('gname').focus(); } rename($('gname').value.trim().slice(0, 12) || any(CUTE)); }
  // Android's Back button or gesture closes what is open, like the button on the screen would. Without this it closes the whole app
  var pushed = !!(history.state && history.state.away), popped = 0;
  function backKey() {
    edgeOn(); if (!ANDR || APP) return; var busy = sheetId || view !== 'home' || tab !== 'home' || !$('tram').classList.contains('hid');
    if (busy && !pushed) { pushed = true; try { history.pushState({ away: 1 }, ''); } catch (e) {} } else if (!busy && pushed) setTimeout(function () { if (pushed && !sheetId && view === 'home' && tab === 'home' && $('tram').classList.contains('hid')) { pushed = false; popped = Date.now(); history.back(); } }, 60);
  }
  addEventListener('popstate', function () { if (!ANDR || APP) return; if (Date.now() - popped < 700) { popped = 0; return; } pushed = false; stepBack(); backKey(); });
  function stepBack() {
    var q = $('ask'), t = $('tram'), d, x; if (q) return q.click();
    if (sheetId === 'pause') return goHome(); if (sheetId) { x = $('ov').lastChild.querySelector('[data-a=close]'); if (!locked) x ? x.click() : leave(); return; }
    if (!t.classList.contains('hid')) { try { d = t.querySelector('iframe').contentDocument; q = d.getElementById('ask'); x = q ? q.querySelector('.n') : t.querySelector('.opn:not(.gone)') ? null : d.querySelector('#x,#back'); } catch (e) {} return x ? x.click() : closeGame(); }
    if (view === 'home') { if (tab !== 'home') setTab('home'); return; } if (view === 'lobby') { leaveLobby(); return goHome(); } if (view === 'table') { if (tut) goHome(); else setPause(true); }
  }
  // Opened from the Home Screen of an iPhone or iPad there is no browser around the app, and iOS has no swipe of its own to go back: it only has one where the address changed, and here it never does.
  // So a strip along the edge takes the finger: left, in Arabic right. The page follows it, and stepBack() does what the button does. The strip is only there while canBack() says so, never over a game that is played by dragging
  var SWIPE = SA && (IPHONE || IPAD) && !APP, edge = null, tramE = 0, landed = 0, sw = null;
  // 0: nowhere to go. 1: the page goes with the finger. 2: it only gives a little, because a question comes first or it isn't a page of its own. The games say it themselves (edge() in party/core.js and Tram Dash)
  function canBack() {
    if ($('ask') || !$('gift').classList.contains('hid')) return 0;
    if (sheetId) return sheetId === 'pause' || dirty() ? 2 : locked || !$('ov').lastChild.querySelector('[data-a=close]') ? 0 : 1;
    return !$('tram').classList.contains('hid') ? tramE : view === 'lobby' ? 1 : 0;
  }
  function edgeOn() { if (edge) edge.classList.toggle('hid', !canBack()); }
  function swBegin() {
    var k = canBack(), o = $('ov'), e, u; if (!k) return false; e = sheetId ? o.lastChild : view === 'lobby' && $('tram').classList.contains('hid') ? $('lobby') : $('tram'); sw.k = k; sw.e = e; e.classList.remove('fwd', 'bwd', 'pop', 'rise');
    if (k === 1 && e === $('lobby')) { e.style.background = 'var(--bg)'; $('home').classList.remove('hid'); }
    if (k === 1 && sheetId && under && FULL[sheetId]) { u = sw.u = under.el; u.classList.remove('fwd', 'bwd', 'pop'); u.classList.add('und'); o.insertBefore(u, e); u.scrollTop = under.y; }
    if (k === 1) e.classList.add('drag'); return true;
  }
  function swMove(d) { var p; if (sw.k === 2) d = 60 * (1 - Math.exp(-d / 150)); sw.e.style.transform = 'translateX(' + d * sw.r + 'px)'; if (sheetId && sw.k === 1 && !sw.u) { p = Math.min(1, d / innerWidth); $('ov').style.backgroundColor = 'rgba(12,20,18,' + (.62 * (1 - p)).toFixed(3) + ')'; } }
  function swClean(z) { z.e.style.transform = z.e.style.transition = z.e.style.background = ''; z.e.classList.remove('drag'); $('ov').style.backgroundColor = ''; if (z.u && z.u.classList.contains('und')) { z.u.classList.remove('und'); if (z.u !== $('ov').lastChild) z.u.remove(); } $('home').classList.toggle('hid', view !== 'home'); edgeOn(); }
  function swEnd(yes) {
    var z = sw, ms = calm ? 0 : 230; sw = null; if (!z || !z.e) return; yes = yes && z.e.isConnected && canBack() === z.k; z.e.style.transition = 'transform ' + ms + 'ms cubic-bezier(.2,.8,.3,1)'; sw = { busy: 1 };
    var to = yes && z.k === 1 ? innerWidth + 20 : 0; z.e.style.transform = 'translateX(' + to * z.r + 'px)'; if (sheetId && z.k === 1 && !z.u) { $('ov').style.transition = 'background-color ' + ms + 'ms'; $('ov').style.backgroundColor = yes ? 'rgba(12,20,18,0)' : ''; }
    setTimeout(function () {
      var n = 0; $('ov').style.transition = ''; if (!yes || canBack() !== z.k) { sw = null; return swClean(z); } if (z.k === 1) landed = Date.now(); stepBack();
      (function wait() { if (z.e === $('tram') && z.k === 1 && !z.e.classList.contains('hid') && n++ < 15) return setTimeout(wait, 30); sw = null; swClean(z); })(); // a game says goodbye to its table first
    }, ms);
  }
  // a tap on the strip is meant for what lies under it
  function through(x, y, f) { edge.style.pointerEvents = 'none'; var e = document.elementFromPoint(x, y), w = window, r; edge.style.pointerEvents = ''; try { if (e && e.nodeName === 'IFRAME') { r = e.getBoundingClientRect(); w = e.contentWindow; x -= r.left; y -= r.top; e = w.document.elementFromPoint(x, y); } } catch (q) { e = null; } if (e) f(e, w, x, y); }
  if (SWIPE) {
    edge = document.createElement('div'); edge.id = 'edge'; edge.className = 'hid'; edge.setAttribute('aria-hidden', 'true'); document.body.appendChild(edge);
    edge.addEventListener('touchstart', function (e) { e.preventDefault(); if (sw || e.touches.length > 1) return; var t = e.touches[0]; sw = { x: t.clientX, y: t.clientY, l: 0, r: document.documentElement.dir === 'rtl' ? -1 : 1, id: t.identifier, H: [] }; }, { passive: false });
    edge.addEventListener('touchmove', function (e) {
      e.preventDefault(); if (!sw || sw.busy) return; var t = [].filter.call(e.touches, function (q) { return q.identifier === sw.id; })[0], d, v; if (!t) return; d = (t.clientX - sw.x) * sw.r; v = t.clientY - sw.y;
      if (!sw.m) { if (Math.abs(d) < 8 && Math.abs(v) < 8) return; if (d > Math.abs(v)) sw.m = swBegin() ? 1 : 3; else { sw.m = 2; through(sw.x, sw.y, function (q, w) { while (q && q.nodeType === 1 && !(q.scrollHeight > q.clientHeight + 1 && /auto|scroll/.test(w.getComputedStyle(q).overflowY))) q = q.parentNode; sw.s = q && q.nodeType === 1 ? q : null; }); } }
      if (sw.m === 1) { d = Math.max(0, d - 8); sw.H.push([e.timeStamp, d]); if (sw.H.length > 6) sw.H.shift(); sw.d = d; swMove(d); } else if (sw.m === 2 && sw.s) { sw.s.scrollTop -= v - sw.l; sw.l = v; }
    }, { passive: false });
    edge.addEventListener('touchend', function (e) {
      if (!sw || sw.busy || [].some.call(e.touches, function (q) { return q.identifier === sw.id; })) return; var z = sw, h = z.H[0], v;
      if (z.m === 1) { v = (z.d - h[1]) / Math.max(1, e.timeStamp - h[0]); return swEnd(z.d > innerWidth * .36 || (z.d > 28 && v > .3)); } sw = null;
      if (!z.m) through(z.x, z.y, function (q, w, x, y) { if (/^(INPUT|TEXTAREA)$/.test(q.nodeName)) q.focus(); q.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, view: w, clientX: x, clientY: y })); });
    });
    edge.addEventListener('touchcancel', function () { if (sw && sw.m === 1) swEnd(false); else if (sw && !sw.busy) sw = null; });
  }
  function closeSheet() { under = null; if (sheetId === 'inst') carry(false); if (sheetId) shut = Date.now(); sheetId = ''; appTell(); $('ov').classList.add('hid'); $('ov').innerHTML = ''; if (T && view === 'table') draw(); native(); }
  function head(t, x) { return '<div class="top">' + (x ? '' : BKB) + '<h2>' + t + '</h2>' + (x ? '<button class="cl" data-a="close" aria-label="Close">✕</button>' : '') + '</div>'; }
  var BKB = '<button class="bkb" data-a="close" aria-label="Back">' + BACK_I + '</button>', FULL = { people: 1, acct: 1, set: 1, rules: 1, log: 1, card: 1, wins: 1, backs: 1, inst: 1, surf: 1, rates: 1, rall: 1, rone: 1 };

  // ---------------------------------------------------------------- game state
  function mySeat() { return T ? T.seats.findIndex(function (s) { return s.k === me.k; }) : -1; }
  function humans(S) { return S.seats.filter(function (s) { return !s.ai; }); }
  function online() { return !!T && !T.tut && !T.alone && (humans(T).length > 1 || T.phase === 'lobby'); }
  function room(S) { return (S || T).code.split('.')[0]; }
  function paused() { return !!(T && T.meta.pause.on); }
  function away(k) { return k !== me.k && Date.now() - (seenAt[k] || 0) > 17000; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function save() { if (T && !T.tut && T.phase !== 'lobby') put('g.' + T.code, T.phase === 'done' ? null : { t: Date.now(), S: T }); }
  function publish() { if (!online()) return; lastPub = Date.now(); Net.pub('t/' + room(), T, true); announce(); }
  function announce() { if (!T || T.tut) return; if (T.phase === 'done') Net.pub('open/' + room(), null, true); else if (online()) Net.pub('open/' + room(), { f: T.meta.f ? 1 : undefined, code: T.code, game: gid(T), phase: T.phase, hole: T.hole, seats: T.seats.map(function (s) { return [s.k, s.name, s.a]; }), ts: Date.now() }, true); }
  function set(S, pub) {
    var prev = T; T = named(S); appTell(); S.seats.forEach(function (s) { learn(s.k, s.a); }); if (!S.tut) meet(S.seats.filter(function (s) { return !s.ai; }).map(function (s) { return [s.k, s.name, s.a]; })); if (APP && online() && prev && prev.phase === 'lobby' && S.phase !== 'lobby') tell({ kind: 'turns' }); if (!prev || G.cmp(prev, S) !== 0 || !same(prev.up, S.up)) changed = Date.now(); save(); if (pub) publish();
    if (S.phase === 'done') record(S); else if (S.phase !== 'holeend') puttStop(); if (PUB && !S.tut && S.phase !== 'lobby') going({ g: gid(S), on: S.phase !== 'done' && !paused(), at: S.hole, f: S.phase === 'done' });
    if (S.phase === 'lobby') { if (view !== 'lobby') show('lobby'); drawLobby(); }
    else { if (view === 'lobby') show('table'); if (view === 'table') draw(prev); }
  }
  var pubT = null;
  function receive(S) {
    if (!G.valid(S) || !T || T.tut || S.code !== T.code) return; var m = G.merge(T, S);
    if (!same(m, T)) set(m, false);
    if (!same(m, S) && !pubT) pubT = setTimeout(function () { pubT = null; publish(); }, 250 + Math.random() * 500);
  }
  function sit(S) { T = null; seenAt = {}; Net.start(me.k); set(S, false); Net.on('t/' + room(S), receive); Net.on('live/' + room(S), function (o) { if (o && typeof o.k === 'string') { var was = away(o.k); seenAt[o.k] = Date.now(); if (o.k !== me.k) versions(o.k, String(o.v || '0')); if (was && view === 'table') draw(); else if (was && view === 'lobby') drawLobby(); if (o.new && o.k !== me.k) { publish(); beat(); } } }); beat(true); publish(); }
  // phones on different versions can miss each other's moves in the history, so say so once
  var vers = {}, told = {};
  function versions(k, v) {
    var ch = vers[k] !== v; vers[k] = v; if (ch && view === 'lobby') drawLobby(); var s = T && T.seats.filter(function (x) { return x.k === k; })[0]; if (!s || told[k + v]) return;
    if (newer(VERSION, v)) { told[k + v] = 1; toast(s.name + '’s app needs an update', 5000); } else if (newer(v, VERSION)) { told[k + v] = 1; toast('Your app needs an update. You can do that on the home screen', 5000); }
  }
  function beat(n) { if (T && online() && document.visibilityState === 'visible') Net.pub('live/' + room(), { k: me.k, new: n ? 1 : 0, v: VERSION }); }
  function unsit() { puttStop(); if (T && !T.tut) { Net.off('t/' + room()); Net.off('live/' + room()); } T = null; }
  function code4() { var a = 'BCDFGHJKLMNPRSTVWXZ', s = ''; for (var i = 0; i < 4; i++) s += a[Math.random() * a.length | 0]; return s; }
  function newTable(game, empty) { // empty: without computers, because a friend is coming
    game = CFG[game] ? game : 'golf';
    if (tut) endTut(); unsit(); var S = (game === 'shanghai' ? Shanghai : Golf).lobby(code4() + '.' + Date.now().toString(36), me.k, me.name), mate = get(game === 'golf' ? 'mates' : 'mates.sh', game === 'golf' ? ['gma'] : ['gma', 'gpa']); if (me.a) S.seats[0].a = me.a; S.t0 = Date.now(); if (APP) S.meta.f = 1; if (IOS && newTable.alone) S.alone = 1; if (game === 'shanghai') S.meta.wait = { s: get('mayi', 5), ts: Date.now() };
    if (!empty) mate.forEach(function (k) { k = k.split(':'); addBot(S, k[0], k[1]); }); show('lobby'); sit(S);
  }
  function edit(fn) { var S = G.clone(T); if (fn(S) === false) return; S.n++; set(S, true); }
  function addBot(S, k, lv) { if (PUB && /^g[mp]a$/.test(k)) k = FPET[k]; if (!AI[k] || S.seats.length >= 6 || S.seats.some(function (s) { return s.k === k; })) return false; S.seats.push({ k: k, name: nm(S, AI[k][0]), ai: AI[k][1] || (lv === 'hard' ? 'hard' : 'easy') }); }
  // ---------------------------------------------------------------- the public app's three tabs: Home, Play and Friends
  // how many can play, whether one person can (alone or with computers), and whether the game waits, so nobody has to be there at the same time
  var GM = { lid: [2, 8, 0, 0], hatch: [2, 2, 0, 0], splash: [2, 8, 0, 0], moth: [2, 8, 0, 0], cake: [2, 8, 0, 0], flap: [1, 8, 1, 0], xw: [1, 8, 1, 1], heist: [2, 6, 1, 1], golf: [2, 6, 1, 1], shanghai: [2, 6, 1, 1], sol: [2, 4, 1, 0], nertz: [2, 6, 1, 0], crawl: [2, 6, 1, 1], lane: [2, 6, 1, 1], crumb: [2, 8, 1, 1], doodle: [2, 8, 0, 1], tram: [1, 8, 1, 0], cafe: [2, 8, 0, 1], spot: [1, 8, 1, 0], stack: [1, 8, 1, 0], says: [1, 8, 1, 0] };
  var tab = 'home', many = 0, slow = false, frs = null, peek = {}, CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 7.500V12.500L15 14.500" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/></svg>';
  function setTab(t) {
    var was = tab; tab = t; $('home').dataset.tab = t; [].forEach.call(document.querySelectorAll('#tabs button'), function (b) { var on = b.dataset.k === t; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    document.querySelector('#home .scroll').scrollTop = 0; if (t === 'friends') getPals(); if (was === 'play' && t !== was && (many || slow)) { many = 0; slow = false; filter(); } /* or a forgotten filter hides games */ if (t !== was) { drawHome(); var e = document.querySelector('#home .scroll'); e.classList.remove('fad'); void e.offsetWidth; e.classList.add('fad'); }
  }
  function corner() { var b = document.querySelector('#home .hero .ic'); b.classList.add('me'); b.setAttribute('aria-label', 'Profile'); paint(b, av(me.k, 46)); }
  // tried means it was really started once. Somebody who only looks at a waiting room and goes back still finds the game under "New to you"
  function played(g) { if (rt[g] && (rt[g].m || rt[g].at || rt[g].f) || get('begun', {})[g]) return true; for (var i in led) if ((led[i].g || 'golf') === g) return true; return false; }
  function tried(g) { var o = get('begun', {}); if (!o[g]) { o[g] = 1; put('begun', o); } }
  function tileOf(g) { return document.querySelector('#betat .tile' + (g === 'tram' ? '[data-a=tram]' : '[data-g="' + g + '"]')); }
  // ---- somebody new: two big buttons at the top of Home, until a game has really started once. Then Home is as it always was, and "Play with a friend" is still on the empty Friends page
  function newcomer() {
    if (!PUB || LINK || get('been', 0) || get('mail.' + me.k, '')) return false;
    return ![led, rt, get('begun', {}), get('opened', {}), saves()].some(function (o) { return Object.keys(o).length; }) && !get('friends', []).some(function (f) { return f.n; });
  }
  function startCard() {
    var e = $('start'), on = newcomer(), pal = Ants.READY[me.a === Ants.READY[3][1] ? 4 : 3][1]; e.classList.toggle('hid', !on); if (!on) return paint(e, '');
    paint(e, '<button class="st1" data-a="quick"><img alt="" src="' + ant('golf') + '"><span><b>Play Tiny</b><small>' + (get(CFG.golf.tut, false) ? 'Three quick holes of Golf' : 'Learn Golf in 2 minutes, then play three quick holes') + '</small></span></button>' +
      '<button class="st2" data-a="withf"><span class="two2"><img class="av" alt="" src="' + pic(me.k) + '"><img class="av" alt="" src="' + img(pal) + '"></span><span><b>Play with a friend</b><small>Pick a game and send a link</small></span></button>');
  }
  // Play Tiny: the tutorial of Golf, then a game of three holes on this phone alone. Nobody can join it, so no phone with an older version ever has to understand it
  function quickStart() { if (get(CFG.golf.tut, false)) quickGame(); else startTut('golf', true); }
  function quickGame() {
    put(CFG.golf.tut, true); put('last', 'golf'); if (tut) endTut(); unsit(); var S = Golf.lobby(code4() + '.' + Date.now().toString(36), me.k, me.name); if (me.a) S.seats[0].a = me.a; S.t0 = Date.now(); S.len = 3; if (IOS) S.alone = 1; addBot(S, 'gma'); holeShown = ''; S = G.start(names(S)); show('table'); sit(S);
  }
  // Play with a friend: pick a game, its table opens, and the link goes out. First the games where nobody has to be there at the same time
  function friendSheet() {
    if (IOS) return IOS.post({ t: 'withf' }); // the app has its own
    var L = ['golf', 'crumb', 'heist', 'crawl', 'lane', 'doodle', 'shanghai', 'xw', 'cafe', 'flap', 'lid', 'splash', 'tram', 'moth', 'cake', 'sol', 'spot', 'hatch', 'nertz', 'stack', 'says'], row = function (w) { return '<div class="invg">' + L.filter(function (g) { return GM[g][3] === w; }).map(function (g) { return gameBtn(g, 'frgo'); }).join('') + '</div>'; };
    sheet('withf', head('Play with a friend', 1) + '<p>Pick a game. Then you send your friend the link.</p><h3 class="frh">' + CLOCK + 'Take turns, even days apart</h3>' + row(1) + '<h3 class="frh">Play at the same time</h3>' + row(0));
  }
  function gameBtn(g, a) { return '<button data-a="' + a + '" data-g="' + g + '"><img alt="" src="' + tileOf(g).querySelector('img').getAttribute('src') + '"><b>' + (g === 'tram' ? 'Tram Dash' : PN[g] || CFG[g].name) + '</b></button>'; }
  function newRow() { // games this player hasn't tried yet. Until they've met a friend here, the ones that work alone come first, and calm ones before the fast ones
    var alone = !Object.keys(get('met', {})).length && !palList().length, fresh = newcomer();
    var L = (alone ? ['crawl', 'lane', 'heist', 'crumb', 'golf', 'flap', 'tram', 'xw', 'sol', 'stack', 'spot', 'says', 'nertz', 'shanghai', 'lid', 'hatch', 'splash', 'doodle', 'moth', 'cake', 'cafe'] : ['crawl', 'nertz', 'lane', 'crumb', 'lid', 'hatch', 'heist', 'splash', 'golf', 'doodle', 'moth', 'tram', 'cake', 'flap', 'cafe', 'xw', 'sol', 'shanghai', 'stack', 'spot', 'says']).filter(function (g) { return !played(g) && !(fresh && g === 'golf'); }).slice(0, 6), k = L.join() + I18N.lang; $('newg').classList.toggle('hid', !L.length); if ($('newg')._k === k) return; $('newg')._k = k;
    $('newr').innerHTML = L.map(function (g) { return TILE[g]; }).join('');
  }
  function filter() {
    Object.keys(GM).forEach(function (g) { var m = GM[g]; tileOf(g).classList.toggle('hid', slow && !m[3] || many === 1 && !m[2] || many > 1 && (many < m[0] || many > m[1])); });
    [].forEach.call(document.querySelectorAll('#betat .grow'), function (r) { var none = !r.querySelector('.tile:not(.hid)'); r.classList.toggle('hid', none); r.previousElementSibling.classList.toggle('hid', none); r.scrollLeft = 0; });
    [].forEach.call(document.querySelectorAll('#filt button'), function (b) { var on = b.dataset.a === 'slow' ? slow : +b.dataset.k === many; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  }
  if (PUB) { Object.keys(GM).forEach(function (g) { var m = GM[g], h = '<i class="gm"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.500" r="4.500" fill="currentColor"/><path d="M3.500 21C3.500 10.500 20.500 10.500 20.500 21Z" fill="currentColor"/></svg><span translate="no">' + (m[0] == m[1] ? m[0] : m[0] + '–' + m[1]) + '</span>' + (m[3] ? CLOCK : '') + '</i>'; tileOf(g).insertAdjacentHTML('beforeend', h); TILE[g] = TILE[g].replace('</button>', h + '</button>'); }); }
  // ---- ratings. After a decent try a quiet card on Home asks for one to three stars, and a note if they like. Only Anthony sees them (server/src/plays.js)
  // rt: one entry per game. m: seconds played, at: how far, f: finished once, t: when it could first be asked, s: stars, x: asked and closed, q: the server doesn't know yet
  if (!get('lane2', 0)) { // Lemonade Lane was made anew in v0.73: on this phone it counts as a new game, with nothing asked or learned about the old one
    put('lane2', 1); ['p.lane.how', 'p.opt.lane', 'p.learn.lane'].forEach(function (k) { put(k, null); }); var oldR = get('rate', {}), oldO = get('opened', {}); if (oldR.lane) { delete oldR.lane; put('rate', oldR); } if (oldO.lane) { delete oldO.lane; put('opened', oldO); }
  }
  var rt = PUB ? get('rate', {}) : {}, play = null, rc = null, rest = false, rAll = null, MUTE = navigator.webdriver && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname), WEEK = 7 * 864e5; // MUTE: our own tests on the live site don't count
  function nameG(g) { return CFG[g] ? CFG[g].name : g === 'tram' ? 'Tram Dash' : PN[g] || ''; }
  function rtPut(g) { rt[g].q = 1; put('rate', rt); }
  // what a game says about itself: on (playing right now), at, f (over for this player)
  function going(o) {
    if (!GM[o.g]) return; if (o.on) tried(o.g); var r = rt[o.g], ch; if (!r) { if (!o.on) return; r = rt[o.g] = { m: 0, at: 0 }; ch = 1; } if (o.on && !play) play = {}; if (play) { play.g = o.g; play.on = o.on; }
    if (o.at > r.at) { r.at = o.at; rtPut(o.g); } if (o.f && !r.f && (play || GM[o.g][3])) { r.f = 1; ch = 1; } if (ch) { rtPut(o.g); rtSend(); }
  }
  setInterval(function () { if (!play || !play.on || document.visibilityState !== 'visible') return; var r = rt[play.g]; r.m += 5; if (r.m % 120 === 0) { rtPut(play.g); rtSend(); } else put('rate', rt); }, 5000);
  function rtSend() {
    if (MUTE || !PUB) return; Object.keys(rt).forEach(function (g) { var r = rt[g], j; if (!r.q || r.busy) return; j = { g: g, at: r.at, m: Math.floor(r.m / 60), f: r.f ? 1 : 0, s: r.s || 0 }; r.busy = 1; Srv.ask('play', j).then(function () { delete r.busy; if (j.at === r.at && j.f === (r.f ? 1 : 0) && j.s === (r.s || 0)) { delete r.q; put('rate', rt); } }, function () { delete r.busy; }); });
  }
  if (PUB) { Object.keys(rt).forEach(function (g) { delete rt[g].busy; }); Srv.onUp(rtSend); }
  // a decent try: over once and a minute played, or five minutes of a game that doesn't wait
  function decent(g) { var r = rt[g]; return !!r && (r.f && r.m >= 60 || !GM[g][3] && r.m >= 300); }
  function rateLeft() { if (!play) return; var g = play.g, r = rt[g]; play = null; rest = false; if (r) { if (decent(g) && !r.s && !r.x) r.t = Date.now(); rtPut(g); rtSend(); } if (rc && rt[rc.g].s) rc = null; }
  // one card at a time, the newest game first, at most two games a day, and a week after playing it isn't asked any more
  function ratePick() {
    var now = Date.now(), d = new Date().toDateString(), day = get('rday', {}), L; if (day.d !== d) day = { d: d, g: [] };
    L = Object.keys(rt).filter(function (g) { var r = rt[g]; return GM[g] && r.t && !r.s && !r.x && now - r.t < WEEK && (day.g.indexOf(g) >= 0 || day.g.length < 2); }).sort(function (a, b) { return rt[b].t - rt[a].t; }); if (!L.length) return '';
    if (day.g.indexOf(L[0]) < 0) { day.g.push(L[0]); put('rday', day); } return L[0];
  }
  function STAR(on) { return '<svg class="star' + (on ? ' on' : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.300L15 8.600 21.900 9.500 16.800 14.300 18.100 21.200 12 17.800 5.900 21.200 7.200 14.300 2.100 9.500 9 8.600Z"/></svg>'; }
  function stars(g, n) { return '<div class="rs" role="group" aria-label="' + nameG(g) + '">' + [1, 2, 3].map(function (i) { return '<button data-a="rstar" data-k="' + g + '" data-n="' + i + '" aria-pressed="' + (n === i) + '" aria-label="' + (i === 1 ? '1 star' : i + ' stars') + '">' + STAR(n >= i) + '</button>'; }).join('') + '</div>'; }
  function rateCard() {
    var e = $('ratec'), g; if (APP) return; if (!rc && tab === 'home' && view === 'home') { g = rest ? '' : ratePick(); if (g) rc = { g: g, n: 0, text: '' }; } appTell(); e.classList.toggle('hid', !rc); if (!rc) return paint(e, '');
    paint(e, gameArt(rc.g === 'tram' ? '' : rc.g) + '<div class="q"><b>How was ' + nameG(rc.g) + '?</b>' + stars(rc.g, rc.n) + '</div><button class="x" data-a="rx" aria-label="Close">✕</button>' + (rc.n ? '<div class="more"><textarea id="rtx" rows="2" maxlength="500" placeholder="Want to add anything? (optional)" aria-label="Want to add anything? (optional)"></textarea><button class="btn" data-a="rgo">Done</button><p>Only we see this. The other players don’t.</p></div>' : ''));
    if ($('rtx')) $('rtx').oninput = function () { rc.text = this.value; };
  }
  function rateStar(b) { var g = b.dataset.k, r = rt[g] = rt[g] || { m: 0, at: 0 }; r.s = +b.dataset.n; rtPut(g); rtSend(); if (rc && rc.g === g) { rc.n = r.s; rateCard(); } if (sheetId === 'rates') rates(); } // saved at once. The note is extra
  function rateOff() { rc = null; rest = true; rateCard(); }
  function rateNo() { if (!rc) return; if (!rc.n) { rt[rc.g].x = 1; put('rate', rt); } rateOff(); }
  function rateGo() {
    var t = rc && rc.text.trim(), b = document.querySelector('#ratec .btn'), thx = function () { rateOff(); toast('Thank you!', 2500); }; if (!rc) return; if (!t || MUTE) return thx(); b.disabled = true;
    Srv.ask('note', { g: rc.g, s: rc.n, text: t, v: VERSION, lang: I18N.lang }).then(function (r) { rateGo.dev = r.sent; thx(); }, function (e) { b.disabled = false; toast(e && e.say || 'Try again', 4500); });
  }
  // Profile: the stars I gave, and for one account the list of all games
  function rateMine() { return Object.keys(GM).filter(function (g) { return rt[g] && (rt[g].s || decent(g)); }); }
  function rateRows() {
    if (Date.now() - (rateRows.at || 0) > 2e4 && !MUTE && Srv.ready()) { rateRows.at = Date.now(); Srv.ask('ratings').then(function (r) { r.mine.forEach(function (x) { if (GM[x.g] && !(rt[x.g] && rt[x.g].s)) { rt[x.g] = rt[x.g] || { m: 0, at: 0 }; rt[x.g].s = x.s; } }); put('rate', rt); rAll = r.all || null; appTell(); if (sheetId === 'set') settings(); }).catch(function () {}); }
    return (rateMine().length ? '<button class="row" data-a="rates"><span>Your ratings<small>Change the stars you gave</small></span><em>›</em></button>' : '') + (rAll ? '<button class="row" data-a="rall" translate="no"><span>Everyone’s ratings<small>Only your account has this</small></span><em>›</em></button>' : '');
  }
  function rates() { sheet('rates', head('Your ratings') + '<p>Tap the stars to change them. Only we see them.</p>' + rateMine().map(function (g) { return '<div class="rrow">' + gameArt(g === 'tram' ? '' : g) + '<span class="m"><b>' + nameG(g) + '</b></span>' + stars(g, rt[g].s || 0) + '</div>'; }).join('')); }
  // for one person, so only in English
  var UNIT = { lid: 'Lock', moth: 'Level', splash: 'Level', cake: 'Level', hatch: 'Scene', crumb: 'Sentence', doodle: 'Round', lane: 'Day', lane1: 'Round', nertz: 'Round', crawl: 'Round', heist: 'Day', golf: 'Hole', shanghai: 'Round', tram: 'Level' }, MINS = { 0: 'Under 1 min', 1: '1 to 2 min', 3: '3 to 5 min', 6: '6 to 10 min', 11: 'Longer' };
  function rSum(o) { return o.s[0] + o.s[1] + o.s[2]; }
  function rAvg(o) { return (o.s[0] + 2 * o.s[1] + 3 * o.s[2]) / rSum(o); }
  function rQuit(o) { return o.n - o.fin - o.still; }
  function rLine(o) { var q = rQuit(o); return o.n ? '<small>' + o.n + ' tried, ' + o.fin + ' finished</small>' + (q > 1 && q * 2 >= o.n ? '<small class="stp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4H5V20H14M10 12H21M17 8L21 12 17 16"/></svg>' + q + ' stopped early</small>' : '') : '<small>Nobody else has tried it</small>'; }
  function rGet(g) { return rAll.G[g] || { n: 0, fin: 0, still: 0, s: [0, 0, 0], at: {}, m: {} }; }
  function rStars(s) { return '<i class="few" role="img" aria-label="' + s + (s === 1 ? ' star' : ' stars') + '">' + [1, 2, 3].map(function (j) { return STAR(s >= j); }).join('') + '</i>'; }
  function rMany(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  // every game, however few have rated it: the best average first, then the ones without stars
  function rateAll() {
    var G = rAll.G, you = rAll.you || {}, N = rAll.N || {}, val = function (g) { var o = rGet(g); return rSum(o) ? rAvg(o) : 0; }, ks = Object.keys(GM).concat('lane1').filter(function (g) { return G[g] || N[g] || you[g] !== undefined; }).sort(function (a, b) { return val(b) - val(a) || rSum(rGet(b)) - rSum(rGet(a)) || rGet(b).n - rGet(a).n; }), un = Object.keys(GM).filter(function (g) { return ks.indexOf(g) < 0; });
    sheet('rall', '<div translate="no" lang="en" dir="ltr">' + head('Everyone’s ratings') + '<p>' + (rAll.since ? 'Since ' + new Date(rAll.since).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) + '. ' : '') + 'Tap a game to read its notes. Your own plays and stars aren’t in the numbers.</p>' +
      (ks.some(val) ? '<div class="lgn"><span><i class="s3"></i>3 stars</span><span><i class="s2"></i>2 stars</span><span><i class="s1"></i>1 star</span></div>' : '') + ks.map(function (g) {
        var o = rGet(g), n = rSum(o); return '<button class="rrow" data-a="rone" data-k="' + g + '">' + gameArt(g === 'tram' ? '' : g) + '<span class="m"><b>' + nameG(g) + '</b>' + (n ? '<span class="dis" role="img" aria-label="' + o.s.map(function (c, i) { return c + ' with ' + rMany(i + 1, 'star'); }).join(', ') + '">' + [3, 2, 1].map(function (k) { var c = o.s[k - 1]; return c ? '<i class="s' + k + '" style="flex:' + c + '">' + c + '</i>' : ''; }).join('') + '</span>' : '') + rLine(o) + (you[g] ? '<small class="you">You gave ' + rStars(you[g]) + '</small>' : '') + (N[g] ? '<small class="nts">' + rMany(N[g], 'note') + '</small>' : '') + '</span>' + (n ? '<span class="avg"><span>' + rAvg(o).toFixed(1) + STAR(1) + '</span><small>' + rMany(n, 'rating') + '</small></span>' : '<span class="avg"><small>No ratings</small></span>') + '</button>';
      }).join('') + (un.length ? '<h3 class="rhd">Nobody has tried<small>' + un.map(nameG).join(', ') + '</small></h3>' : '') + '</div>');
  }
  function rateOne(g) {
    var o = rGet(g), q = rQuit(o), n = rSum(o), u = UNIT[g], X = u ? o.at : o.m, K = Object.keys(X).map(Number), top = Math.max.apply(null, K.concat(1)), S = [], w = Math.max.apply(null, o.s.concat(1)), wx = 1, el = $('ov').lastChild, y = el.scrollTop, set = under, my = (rAll.you || {})[g], i;
    if (u) { for (i = X[0] ? 0 : 1; i <= top; i++) if (top < 13 || X[i]) S.push([i ? u + ' ' + i : 'Not known', X[i] || 0]); } else [0, 1, 3, 6, 11].forEach(function (m) { S.push([MINS[m], X[m] || 0]); }); S.forEach(function (s) { wx = Math.max(wx, s[1]); });
    var bar = function (l, c, m) { return '<span>' + l + '</span><u class="' + (c ? 's2' : 'z') + '" style="width:' + c / m * 100 + '%"></u><s>' + c + '</s>'; };
    sheet('rone', '<div translate="no" lang="en" dir="ltr">' + head(nameG(g)) + '<div class="four"><div><b>' + o.n + '</b>tried</div><div><b>' + o.fin + '</b>finished</div><div><b>' + q + '</b>stopped</div><div><b>' + o.still + '</b>still at it</div></div>' +
      '<h3 class="rhd">' + (n ? rMany(n, 'rating') + ', ' + rAvg(o).toFixed(1) + ' on average' : 'No ratings yet') + (my ? '<small class="you">You gave ' + rStars(my) + ', not counted here</small>' : '') + '</h3>' + (n ? '<div class="hb">' + [3, 2, 1].map(function (k) { return bar(rStars(k), o.s[k - 1], w); }).join('') + '</div>' : '') +
      '<h3 class="rhd">Notes</h3><div id="rnotes"></div>' +
      (q ? '<h3 class="rhd">Where ' + (q === 1 ? '1 person' : q + ' people') + ' stopped<small>' + (u ? 'The furthest ' + u.toLowerCase() + ' they got to' : 'How long they had played') + '. Someone who hasn’t been back for 3 days counts as stopped.</small></h3><div class="hb">' + S.map(function (s) { return bar(s[0], s[1], wx); }).join('') + '</div>' : '') + '</div>');
    under = { el: el, y: y, go: function () { rateAll(); under = set; } }; rNotes(g);
  }
  // what people wrote about one game, the newest first. Always as plain text
  function rNotes(g) {
    var el = $('rnotes'), say = function (t, b) { el.innerHTML = '<p class="hint">' + t + '</p>' + (b ? '<button class="btn pl" data-a="rnag" data-k="' + g + '">Try again</button>' : ''); }, L = { en: 'English', de: 'German', es: 'Spanish', zh: 'Chinese', ar: 'Arabic' }; say('Loading…');
    Srv.ask('ratings', { g: g }).then(function (r) {
      if (!r.notes) throw 0; if (!r.notes.length) return say('Nobody has written anything yet. Notes from before December 31, 2026 are only in your email.');
      el.innerHTML = r.notes.map(function (x) { var d = new Date(x.ts); return '<div class="rnt"><p dir="auto">' + esc(x.t) + '</p><small>' + (x.s ? rStars(x.s) : '') + '<span>' + (x.me ? 'You, ' : '') + d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric', hour: 'numeric', minute: '2-digit' }) + '</span><span>' + esc((L[x.lang] ? L[x.lang] + ', ' : '') + 'v' + (x.v || '?')) + '</span></small></div>'; }).join('') + (r.notes.length > 199 ? '<p class="hint">These are the newest 200.</p>' : '');
    }).catch(function () { say('The notes couldn’t be loaded.', 1); });
  }
  // the people I've played with, from the server. The first time it also learns whom this phone remembers
  function getPals() {
    if (!PUB || !Srv.ready() || getPals.on) return; getPals.on = true; var told = get('told', 0); Srv.ask('friends', told ? {} : { met: Object.keys(get('met', {})).slice(0, 100) }).then(function (r) {
      getPals.on = false; if (!told) put('told', 1); frs = r.friends; put('friends', frs); if (get('bookd', 0)) sendBook(); else if (r.book) put('book', r.book); var m = get('met', {}); frs.forEach(function (f) { learn(f.k, f.a); if (!m[f.k] && f.name) m[f.k] = { n: f.name, a: f.a || '', t: f.ts }; }); put('met', m); if (view === 'home') pals();
    }).catch(function () { getPals.on = false; });
  }
  function days(f) { return f && f.n ? '<small>' + f.n + (f.n > 1 ? ' days' : ' day') + ' together</small>' : ''; }
  function palList() { var h = get('hid', {}), m = get('met', {}); return (frs || get('friends', [])).filter(function (f) { return !h[f.k] && (f.name || m[f.k]); }); }
  // favorites and groups: kept on the phone, and on the server for my other devices
  function book(f) { var o = get('book', null) || { fav: [], groups: [] }; if (f) { f(o); put('book', o); put('bookd', 1); sendBook(); if (view === 'home') pals(); } return o; }
  function sendBook() { var o = book(), t = JSON.stringify(o); Srv.ask('book', o).then(function () { if (JSON.stringify(book()) === t) put('bookd', null); }).catch(function () {}); } // not there yet? It goes along with the next look at my friends
  function isFav(k) { return book().fav.indexOf(k) >= 0; }
  function fav(k) { book(function (o) { var i = o.fav.indexOf(k); if (i >= 0) o.fav.splice(i, 1); else o.fav.push(k); }); whoSheet(k); }
  function callOf(k) { var n = nameOf(k), f; if (n === 'Someone') { f = palList().filter(function (x) { return x.k === k; })[0]; if (f && f.name) n = f.name; } return n; }
  function groups() { var L = palList().map(function (f) { return f.k; }); return book().groups.map(function (g, i) { return { i: i, n: g.n, m: g.m.filter(function (k) { return L.indexOf(k) >= 0; }) }; }); }
  function pile(ks) { return '<span class="pile">' + ks.slice(0, 3).map(function (k) { return av(k, 40); }).join('') + '</span>'; }
  function groupSheet(i, keep) { // make or change a group
    var g = i >= 0 ? groups()[i] : null, d = groupSheet.d = keep ? groupSheet.d : { i: i, n: g ? g.n : '', m: g ? g.m.slice() : [] };
    sheet('group', head(d.i >= 0 ? 'Change the group' : 'New group', 1) + '<label class="lab" for="grn">Name of the group</label><input id="grn" maxlength="20" autocomplete="off" placeholder="Game night" value="' + esc(d.n) + '"><div class="pickp">' + palList().map(function (f) { var on = d.m.indexOf(f.k) >= 0; return '<button class="seat" data-a="gmem" data-k="' + esc(f.k) + '" role="checkbox" aria-checked="' + on + '">' + av(f.k, 44) + '<span class="nm"><bdi translate="no">' + esc(callOf(f.k)) + '</bdi></span><i class="chk' + (on ? ' on' : '') + '"></i></button>'; }).join('') + '</div><button class="btn" data-a="gsave"' + (d.m.length ? '' : ' disabled') + '>Save</button>' + (d.i >= 0 ? '<button class="btn pl" data-a="gdel">Delete this group</button>' : '')); $('grn').oninput = function () { d.n = this.value; };
  }
  function groupMem(k) { var d = groupSheet.d, i = d.m.indexOf(k); if (i >= 0) d.m.splice(i, 1); else if (d.m.length >= 7) return toast('A table has 8 seats, so 7 friends at most'); else d.m.push(k); groupSheet(d.i, true); }
  function groupSave() { var d = groupSheet.d, n = $('grn').value.trim() || I18N.t('My group'); if (!d.m.length) return; book(function (o) { var g = { n: n, m: d.m }; if (d.i >= 0) o.groups[d.i] = g; else o.groups.push(g); }); closeSheet(); }
  function groupDel() { ask(I18N.t('Delete this group? Your friends stay on your list.'), 'Delete', function () { var i = groupSheet.d.i; book(function (o) { o.groups.splice(i, 1); }); closeSheet(); }); }
  // invite friends: pick a game that fits, the table opens, and the phone's share menu comes up with the invitation
  function inviteSheet(ks) {
    inviteSheet.ks = ks; var n = ks.length + 1, L = Object.keys(GM).filter(function (g) { return n >= GM[g][0] && n <= GM[g][1]; });
    sheet('invite', head('What do you want to play?', 1) + '<div class="invw">' + pile(ks) + '<span>with ' + esc(list(ks.map(function (k) { return { name: callOf(k) }; }))) + '</span></div><div class="invg">' + L.map(function (g) { return gameBtn(g, 'invgo'); }).join('') + '</div>');
  }
  function inviteGo(g, empty) {
    var code, t0; if (view !== 'home') goHome(); closeSheet(); sitDown(function () {
      t0 = Date.now(); if (CFG[g]) { put('last', g); newTable(g, empty); code = room(); } else tramOpen(code = code4(), g === 'tram' ? '' : g, true);
      var wait = setInterval(function () { var there = CFG[g] ? Srv.up() && Date.now() - t0 > 500 : (g === 'tram' ? races : parties)[code]; if (!there && Date.now() - t0 < 9000) return; clearInterval(wait); if (there && (CFG[g] ? T && room() === code : !$('tram').classList.contains('hid'))) shareInvite(g === 'tram' ? 'Tram Dash' : PN[g] || CFG[g].name, code); }, 120);
    }, 'Open the table');
  }
  function shareInvite(name, code) { // some phones only open the share menu right after a tap: then there is a button for it
    var x = inviteText(name, code), again = function () { sheet('send', head('Your table is open', 1) + '<p>Send the invite so they can find it.</p><button class="btn" data-a="sendinv">Send an invite</button>'); inviteGo.x = x; };
    if (!navigator.share) return again(); navigator.share({ text: x }).catch(function (e) { if (e && e.name === 'NotAllowedError') again(); });
  }
  function sendInvite() { var x = inviteGo.x; closeSheet(); if (navigator.share) navigator.share({ text: x }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(x).then(function () { toast('Copied. Paste it into a message.'); }); }
  function pals() {
    var L = palList(); appTell(); $('palp').classList.toggle('hid', !L.length); $('palno').classList.toggle('hid', !!L.length);
    var row = function (a, d, pic, n, s) { return '<div class="seat"><button class="wh" data-a="' + a + '" data-k="' + esc(d) + '">' + pic + '<span class="nm"><bdi translate="no">' + esc(n) + '</bdi>' + s + '</span></button><button class="btn sm" data-a="' + (a === 'who' ? 'inv1' : 'invg') + '" data-k="' + esc(d) + '">Invite</button></div>'; }, G = groups();
    paint($('pals'), L.slice().sort(function (a, b) { return isFav(b.k) - isFav(a.k); }).map(function (f) { learn(f.k, f.a); return row('who', f.k, '<span class="fv' + (isFav(f.k) ? ' on' : '') + '">' + av(f.k, 52) + '</span>', callOf(f.k), days(f)); }).join(''));
    $('grpp').classList.toggle('hid', !L.length); paint($('grps'), G.map(function (g) { return g.m.length ? row('gopen', g.i, pile(g.m), g.n, '<small>' + esc(list(g.m.map(function (k) { return { name: callOf(k) }; }))) + '</small>') : ''; }).join('') + '<button class="row newg" data-a="gnew"><span>+ New group</span></button>');
  }
  function animals() {
    var lv = get('petlv', 'easy'), used = T.seats.map(function (s) { return pic(s.k); });
    sheet('animals', head(PUB ? 'Add an ant' : 'Add an animal', 1) + '<div class="tabs">' + ['easy', 'hard'].map(function (l) { return '<button data-a="petlv" data-k="' + l + '" class="' + (l === lv ? 'on' : '') + '">' + (l === 'easy' ? 'Easy' : 'Hard') + '</button>'; }).join('') + '</div><div class="pets">' + PETS.map(function (p) { return '<button data-a="addp" data-k="' + p + '"' + (used.indexOf(pic(p)) >= 0 ? ' disabled' : '') + '>' + av(p) + '<b>' + AI[p][0] + '</b></button>'; }).join('') + '</div>');
  }
  function addMe(S) { if (S.seats.some(function (s) { return s.k === me.k; })) return true; if (humans(S).length >= 6) return false; if (S.seats.length >= 6) { var i = S.seats.findIndex(function (s) { return s.ai; }); if (i < 0) return false; S.seats.splice(i, 1); } S.seats.push({ k: me.k, name: nm(S, me.name), ai: null, a: me.a }); return true; }
  function codeJoin(id) { var e = $(id), v = e.value.trim(); if (!/^[a-z]{4}$/i.test(v)) { toast('The code has 4 letters'); return e.focus(); } e.blur(); if (id === 'hcode') e.value = ''; sitDown(function () { join(v); }); }
  function join(code) {
    code = code.toUpperCase().split('.')[0]; unsit(); Net.start(me.k); var both = ['race/' + code, 'party/' + code]; if (PUB && !races[code] && !parties[code]) { peek[code] = 1; both.forEach(function (t) { Srv.on(t, function () {}); }); } var best = null, done = false, look = setInterval(function () { if (done) { clearInterval(look); if (peek[code]) { both.forEach(Srv.off); setTimeout(function () { [races, parties].forEach(function (o) { if (o[code] && !o[code].seats.some(function (s) { return s[0] === me.k; })) delete o[code]; }); delete peek[code]; if (view === 'home' && !sheetId) drawHome(); }, 3000); } return; } if (races[code] || parties[code]) { done = true; clearTimeout(fail); wantDone(); Net.off('t/' + code); $('toast').classList.remove('on'); goHome(); betaOpen(parties[code] ? parties[code].g : 'tram', code); } }, 150); // the code may belong to a beta game
    Net.on('t/' + code, function (S) { if (!S) return; if (G.valid(S) && (!best || (S.t0 || 0) > (best.t0 || 0))) best = S; else if (best && S.code === best.code && G.valid(S)) best = G.merge(best, S); if (best && !done) { done = true; setTimeout(go, 900); } });
    var fail = setTimeout(function () { if (!done) { done = true; wantDone(); Net.off('t/' + code); toast('No table found with the code ' + code); goHome(); } }, 12000); toast('Finding the table…', 13000);
    function go() {
      clearTimeout(fail); wantDone(); var S = best; $('toast').classList.remove('on'); closeSheet();
      if (S.phase !== 'lobby' && !S.seats.some(function (s) { return s.k === me.k; })) { Net.off('t/' + code); toast('That game has already started', 3500); return goHome(); }
      if (S.phase === 'lobby') { S = G.clone(S); if (!S.seats.some(function (s) { return s.k === me.k; })) { if (!addMe(S)) { toast('That table is full'); return goHome(); } S.n++; } }
      show(S.phase === 'lobby' ? 'lobby' : 'table'); sit(S);
    }
  }
  function resume(c) { var o = get('g.' + c, null); if (!o || !G.valid(o.S)) { put('g.' + c, null); return goHome(); } show('table'); holeShown = ''; sit(o.S); }
  function noInvite() { Net.pub('open/' + room(), null, true); Net.pub('t/' + room(), null, true); }
  // leaving a table before the cards are dealt: take my name off, or close it if nobody else is there
  function leaveLobby() {
    if (!T || T.tut || T.phase !== 'lobby') return; var S = G.clone(T); S.seats = S.seats.filter(function (s) { return s.k !== me.k; }); S.n++;
    if (humans(S).length) { Net.pub('open/' + room(), { f: S.meta.f ? 1 : undefined, code: S.code, game: gid(S), phase: 'lobby', hole: 0, seats: S.seats.map(function (s) { return [s.k, s.name, s.a]; }), ts: Date.now() }, true); Net.pub('t/' + room(), S, true); } else noInvite();
    delete tables[room()]; unsit();
  }
  function act(a) { var i = mySeat(); if (i < 0 || paused()) return false; var S = G.act(T, i, a); if (!S) return false; set(S, true); return true; }
  function meta(fn) { var S = G.clone(T); fn(S.meta); set(G.settle(S), true); }
  function setPause(on) { meta(function (m) { m.pause = { on: on, by: me.name, ts: Math.max(Date.now(), m.pause.ts + 1) }; }); }
  function cover(i, on) { meta(function (m) { m.cover[i] = { on: on, ts: Math.max(Date.now(), ((m.cover[i] || {}).ts || 0) + 1) }; }); }
  function goHome() { if (tut) endTut(); unsit(); closeSheet(); show('home'); if (PUB) rateLeft(); drawHome(); }

  // everything that happens by itself: computers, heartbeats, waiting for people
  setInterval(function () {
    if (!T || view === 'home' || document.visibilityState !== 'visible') return; var now = Date.now(), i = mySeat();
    if (online() && now - (beat.t || 0) > 5000) { beat.t = now; beat(); if (T.phase === 'lobby' && now - lastPub > 20000) publish(); }
    if (T.phase === 'lobby') { if (i < 0 && now - changed > 700) edit(function (S) { return addMe(S); }); return; }
    if (i >= 0 && T.meta.cover[i] && T.meta.cover[i].on && !T.tut) { cover(i, false); toast('Welcome back, ' + me.name + '!'); }
    if (paused()) tkAt = now; if (T.tut || paused()) return;
    if (online() && now - missT > 2000) { missT = now; var m = missing(); if (m.length !== drawMsg.miss) { drawMsg(); if (sheetId === 'hole') holeSheet(); } }
    if (isSh(T)) return autoSh(now, i);
    if (T.phase !== 'play' || !G.isAI(T, T.turn) || (!online() && sheetId)) return;
    var rank = 0; for (var j = 0; j < i; j++) if (!T.seats[j].ai && !away(T.seats[j].k)) rank++;
    if (now - changed > (T.need === 'src' ? 1150 : 1000) + rank * 4000) { var S = G.act(T, T.turn, G.think(T, T.turn)); if (S) set(S, true); }
  }, 200);
  setInterval(function () {
    if (document.visibilityState !== 'visible' || Net.up()) downSince = 0; else downSince = downSince || Date.now(); var was = offline; offline = !!downSince && Date.now() - downSince > 6000; if (was === offline) return;
    if (view === 'home') drawHome(); else if (view === 'lobby') drawLobby(); else if (T) draw();
  }, 1000);
  function sub() { return '<small' + (offline && online() ? ' class="net">No connection, trying again…' : '>Scorecard ▾') + '</small>'; }
  function missing() { return T.seats.map(function (s, i) { return i; }).filter(function (i) { var s = T.seats[i]; if (G.isAI(T, i) || !away(s.k) || Date.now() - changed < 9000) return false; return T.phase === 'play' ? T.turn === i : T.phase === 'tee' ? G.bits(T.up[i]) < 2 : T.phase === 'holeend' ? !T.ready[i] : false; }); }

  // ---------------------------------------------------------------- win totals, shared between the family's phones
  function record(S) {
    if (S.tut || S.len) return; /* three holes would spoil the averages and best scores */ var id = S.code + '#' + S.g; if (led[id]) return;
    led[id] = { t: Date.now(), g: gid(S), p: S.seats.map(function (s, i) { return [s.k, s.name, G.total(S, i), s.ai ? 1 : 0]; }) }; put('ledger', led); shareLed(); appResult(S);
    if (APP) { var me1 = mySeat(), tot = S.seats.map(function (s, i) { return G.total(S, i); }); if (me1 >= 0) tell({ kind: 'result', g: gid(S), win: tot[me1] === Math.min.apply(null, tot), n: tot[me1], ppl: humans(S).length }); }
  }
  function okGame(g) { return g && typeof g.t === 'number' && Array.isArray(g.p) && g.p.length > 0 && g.p.length < 7 && g.p.every(function (p) { return Array.isArray(p) && /^[\w-]{1,24}$/.test(p[0]) && typeof p[1] === 'string' && p[1].length < 21 && Number.isFinite(p[2]); }); }
  function shareLed() { if (!FAM[me && me.k] && !saved) return; var ids = Object.keys(led).sort(function (a, b) { return led[b].t - led[a].t; }).slice(0, 300), o = {}; ids.forEach(function (i) { o[i] = led[i]; }); if (ids.length) (FAM[me.k] ? Net : Srv).pub('wins/' + me.k, o, true); }
  var ledT = null;
  function takeLed(o, t) { if (!o) return; var add = 0, k; for (k in o) if ((!led[k] || o[k] && o[k].m === 1 && !led[k].m) && k.length < 40 && okGame(o[k])) { led[k] = o[k]; add++; } if (add) { put('ledger', led); if (view === 'home') drawHome(); if (sheetId === 'wins') wins(); } if (t === 'wins/' + me.k && (add || Object.keys(led).length > Object.keys(o).length) && !ledT) ledT = setTimeout(function () { ledT = null; shareLed(); }, 1500); }
  function stats(fam, game) {
    var r = {}; Object.keys(led).sort(function (a, b) { return led[a].t - led[b].t; }).forEach(function (id) { var g = led[id]; if (game && (g.g || 'golf') !== game) return; var hum = g.p.filter(function (p) { return !p[3]; }); if (fam ? hum.length < 2 : hum.length !== 1) return; var min = Math.min.apply(null, g.p.map(function (p) { return p[2]; })); g.p.filter(function (p, i) { return !g.p.some(function (q, j) { return q[0] === p[0] && (q[2] < p[2] || (q[2] === p[2] && j < i)); }); }).forEach(function (p) { if (p[3] && fam) return; var s = r[p[0]] = r[p[0]] || { k: p[0], name: '', w: 0, n: 0, sum: 0, best: 999 }; s.name = AI[p[0]] ? AI[p[0]][2] : p[0] === me.k ? me.name : p[1]; s.n++; s.sum += p[2]; s.best = Math.min(s.best, p[2]); if (p[2] === min) s.w++; }); }); return r;
  }
  // people this player has shared a table with
  function mates() { var o = {}; o[me.k] = 1; for (var id in led) { var p = led[id].p; if (p.some(function (x) { return x[0] === me.k; })) p.forEach(function (x) { if (!x[3]) o[x[0]] = 1; }); } return o; }
  function wins(fam, game) {
    if (fam === undefined) fam = wins.fam !== false; wins.fam = fam; game = wins.g = game || (sheetId === 'wins' && wins.g) || (T && !T.tut ? gid(T) : wins.g || get('last', 'golf')); var r = stats(fam, game), kn = mates();
    var L = Object.keys(r).filter(function (k) { return kn[k] || AI[k]; }).map(function (k) { return r[k]; }).sort(function (a, b) { return b.w - a.w || a.sum / (a.n || 1) - b.sum / (b.n || 1); });
    var tb = function (a, on, t) { return '<button data-a="' + a + '" class="' + (on ? 'on' : '') + '">' + t + '</button>'; };
    sheet('wins', head('Win totals') + '<div class="tabs">' + tb('wg', game === 'golf', 'Golf') + tb('ws', game === 'shanghai', 'Shanghai') + '</div><div class="tabs">' + tb('wf', fam, 'Together') + tb('wc', !fam, 'With computers') + '</div>' + (L.length ? '<table><tr><th>Player</th><th>Wins</th><th>Played</th><th>Average</th><th>Best</th></tr>' + L.map(function (s) { return '<tr><td><span style="display:flex;align-items:center;gap:7px">' + av(s.k, 38) + esc(s.name) + '</span></td><td style="font:800 calc(24px*var(--f)) Baloo;color:#1c7b49">' + s.w + '</td><td>' + s.n + '</td><td>' + num(Math.round(s.sum / s.n)) + '</td><td>' + num(s.best) + '</td></tr>'; }).join('') + '</table>' : '<p>No games here yet. Finish a whole game and the winner shows up.</p>') + '<p style="font-size:calc(15px*var(--f));color:var(--mut);margin:12px 0 0">' + (fam ? 'Games with two or more people. ' : 'Games with one person and Grandma or Grandpa. ') + 'Lower scores are better. Totals are shared between your phones.</p>');
  }

  // ---------------------------------------------------------------- home
  function drawHome() {
    var h = '', st = stats(true), hid = get('hidden', []), now = Date.now(), mine = {};
    appTell(); paint($('hello'), av(me.k, 40) + 'Hi, ' + esc(me.name) + '!'); if (PUB) corner(); $('net').classList.toggle('hid', !offline);
    var sv = saves(); sv.forEach(function (o) { mine[o.S.code] = 1; }); (moreSaves ? sv : sv.slice(0, 3)).forEach(function (o) {
      var S = o.S, c = CFG[gid(S)], ot = S.seats.filter(function (s) { return s.k !== me.k; }), d = ' data-c="' + esc(S.code) + '"';
      h += '<div class="panel note">' + av(ot.length ? ot[0].k : me.k, 52) + '<div><b>' + c.name + '</b><small>' + c.unit + ' ' + S.hole + ' of ' + nOf(S) + ' with ' + esc(list(ot)) + '</small></div><button class="btn sm" data-a="resume"' + d + '>Continue</button><button class="x" data-a="drop"' + d + ' aria-label="Remove this game">✕</button></div>';
    });
    if (sv.length > 3 && !moreSaves) h += '<button class="btn pl" style="color:#fff;margin:-6px 0 8px" data-a="more">Show ' + (sv.length - 3) + ' more saved game' + (sv.length > 4 ? 's' : '') + '</button>';
    // invitations: one per player, the newest three, so a busy evening doesn't bury the games. The family sees each other first
    var hosts = {}, fam1 = function (r) { var q = tables[r].seats[0]; return !PUB && q && FAM[q[0]] ? 1 : 0; }, inv = Object.keys(tables).filter(function (r) { var t = tables[r]; return t.phase === 'lobby' && sees(t) && !mine[t.code] && hid.indexOf(t.code) < 0 && now - t.ts < 18e5; }).sort(function (a, b) { return fam1(b) - fam1(a) || tables[b].ts - tables[a].ts; }).filter(function (r) { var q = (tables[r].seats[0] || [])[0]; if (!q || hosts[q] || q === me.k) return false; return hosts[q] = 1; }).slice(0, 3);
    if (PUB || FAM[me.k]) Object.keys(tables).forEach(function (r) {
      var t = tables[r], c = CFG[t.game] || CFG.golf, mineSeat = t.seats.some(function (s) { return s[0] === me.k; }); if (mine[t.code] || hid.indexOf(t.code) >= 0) return;
      if (t.phase === 'lobby' ? inv.indexOf(r) < 0 : !mineSeat || now - t.ts > 30 * 864e5) return;
      var ppl = t.seats.filter(function (s) { return !AI[s[0]] && s[0] !== me.k; }); if (!ppl.length) return;
      h += '<div class="panel note" style="background:#fff0c2">' + av(ppl[0][0], 56) + '<div><b>' + esc((t.phase === 'lobby' ? String : I18N.names)(list(ppl.map(function (s) { return { name: s[1] }; })))) + (t.phase === 'lobby' ? (ppl.length > 1 ? ' want' : ' wants') + ' to play ' + c.name + '!' : '') + '</b><small>' + (t.phase === 'lobby' ? 'Tap to join the table' : 'Your ' + c.name + ' game, ' + c.unit.toLowerCase() + ' ' + (+t.hole || 1)) + '</small></div><button class="btn sm" data-a="join" data-c="' + esc(r) + '">' + (t.phase === 'lobby' ? 'Join' : 'Rejoin') + '</button><button class="x" data-a="hide" data-c="' + esc(t.code) + '" aria-label="Hide">✕</button></div>';
    });
    if (betaOn()) Object.keys(races).forEach(function (r) {
      var t = races[r], ppl = t.seats.filter(function (s) { return s[0] !== me.k; }); if (!ppl.length || now - t.ts > 36e5 || !sees(t)) return;
      h += '<div class="panel note" style="background:#fff0c2">' + av(ppl[0][0], 56) + '<div><b>' + esc(list(ppl.map(function (s) { return { name: s[1] }; }))) + (ppl.length > 1 ? ' want' : ' wants') + ' to play Tram Dash!</b><small>Tap to join the race</small></div><button class="btn sm" data-a="race" data-c="' + esc(r) + '">Join</button></div>';
    });
    Object.keys(parties).forEach(function (r) { // tables of the other beta games. A crossword I'm in stays here until it's solved, like a saved game
      var t = parties[r], play = t.phase === 'play', mineSeat = t.seats.some(function (s) { return s[0] === me.k; }), oth = t.seats.filter(function (s) { return s[0] !== me.k; }), on = oth.filter(function (s) { return s[3]; }), btn; if (!PN[t.g] || !sees(t) || hid.indexOf(t.code) >= 0 || (!betaOn() && !(mineSeat && play)) || (play && t.up && !mineSeat)) return; var turn = !!t.up && t.up.indexOf(me.k) >= 0;
      if (play ? !mineSeat && !on.length : !on.length || now - t.ts > 36e5) return; var who = on.length ? on : oth, f = who[0] || t.seats[0], nms = function (a) { return list(a.map(function (s) { return { name: s[1] }; })); }; btn = '<button class="btn sm" data-a="race" data-g="' + esc(t.g) + '" data-c="' + esc(r) + '">';
      h += '<div class="panel note"' + ((t.up && play ? turn : on.length) ? ' style="background:#fff0c2"' : '') + '>' + av(f[0], 56) + '<div>' + (play ? '<b><bdi translate="no">' + esc(PZ[t.id] || I18N.t(PN[t.g])) + '</bdi></b><small>' + (t.up ? turn ? 'It’s your turn' : 'The game goes on' : t.solved ? 'Solved!' : t.pct ? 'Crossword, ' + t.pct + '% done' : 'Crossword, just started') + '</small>' + (on.length && !t.up ? '<small>' + esc(nms(on)) + (on.length > 1 ? ' are' : ' is') + ' solving now</small>' : oth.length ? '<small>with ' + esc(nms(oth)) + '</small>' : '') : '<b>' + esc(nms(on)) + (on.length > 1 ? ' want' : ' wants') + ' to play ' + PN[t.g] + '!</b><small>Tap to join the table</small>') + '</div>' + btn + (play && mineSeat ? 'Continue' : 'Join') + '</button>' + (play ? '<button class="x" data-a="hide" data-c="' + esc(t.code) + '" aria-label="Hide">✕</button>' : '') + '</div>';
    });
    paint($('cards'), h);
    var kn = mates(), pal = Object.keys(st).filter(function (k) { return kn[k]; }).sort(function (a, b) { return st[b].w - st[a].w || st[b].n - st[a].n; }).slice(0, 6);
    $('winp').classList.toggle('hid', !Object.keys(led).some(function (i) { return led[i].p.some(function (x) { return x[0] === me.k; }); }));
    paint($('stand'), pal.length > 1 ? pal.map(function (k) { return '<div>' + av(k) + '<b>' + st[k].w + '</b><span>' + esc(st[k].name) + '</span></div>'; }).join('') : '<p style="grid-column:1/4;margin:0;text-align:left;color:var(--mut)">Play a game with someone and your wins show up here.</p>');
    if (PUB) { startCard(); rateCard(); newRow(); pals(); $('tabs').classList.toggle('dot', tab !== 'home' && !!document.querySelector('#cards .note[style]')); }
    $('betat').classList.toggle('hid', !betaOn());
    $('instb').classList.toggle('hid', SA || !(IPHONE || IPAD || /Android/.test(UA)));
    native();
  }
  function ant(g) { return '/app/ants/' + g + '.svg?v=' + VERSION; } // only the public app: Tiny, dressed for a game
  function list(a) { var n = a.map(function (s) { return s.name; }); return n.length < 3 ? n.join(' and ') : n.slice(0, -1).join(', ') + ', and ' + n[n.length - 1]; }

  // ---------------------------------------------------------------- lobby
  function drawLobby() {
    var S = T, hum = humans(S), full = S.seats.length >= 6;
    paint($('seats'), S.seats.map(function (s, i) { var off = !s.ai && away(s.k); return '<div class="seat">' + av(s.k, 50) + '<div class="nm"' + (PUB && !s.ai && s.k !== me.k ? ' role="button" data-a="who" data-k="' + esc(s.k) + '"' : '') + '>' + esc(fullName(s.k, s.name)) + '<small>' + (s.k === me.k ? 'You' : s.ai ? (s.ai === 'easy' ? 'Computer, easy' : 'Computer, hard') : off ? 'Joined, not here right now' : vers[s.k] && newer(VERSION, vers[s.k]) ? 'Needs an update: Settings, Check for updates' : 'Here!') + '</small></div>' + (s.k === me.k ? PUB ? '<button class="chg" data-a="name">Change</button>' : '' : '<button class="x" data-a="unseat" data-i="' + i + '" aria-label="Remove ' + esc(s.name) + '">✕</button>') + '</div>'; }).join(''));
    var has = function (k) { return S.seats.some(function (s) { return s.k === k; }); }; $('adde').classList.toggle('hid', has('gma')); $('addh').classList.toggle('hid', has('gpa')); $('adde').disabled = $('addh').disabled = $('adda').disabled = full; $('code').textContent = room();
    if (IOS) $('wait').parentNode.classList.toggle('hid', !!S.alone); var b = $('go'); b.disabled = S.seats.length < 2; b.textContent = S.seats.length < 2 ? 'Add someone to play with' : cfg().go;
    $('lname').textContent = cfg().name; if (PUB && $('lant').dataset.g !== gid(S)) { $('lant').dataset.g = gid(S); $('lant').src = ant(gid(S)); } paint($('learn'), get(cfg().tut, false) ? '' : '<div class="panel note">' + av('gma', 52) + '<div><b>New to ' + cfg().name + '?</b><small>Grandma teaches you in 2 minutes</small></div><button class="btn sm" data-a="tut" data-g="' + gid(S) + '">Learn</button><button class="x" data-a="tutno" aria-label="No thanks">✕</button></div>');
    $('wait').textContent = offline ? 'No connection right now, so nobody can see this table. Trying again…' : hum.length > 1 ? 'Everyone here? Any of you can start.' : IOS ? 'Send an invite, or tell them this code.' : PUB || FAM[me.k] ? 'Family sees your table when they open the app. Or send them an invite.' : 'Send an invite, or tell them this code.';
  }

  // ---------------------------------------------------------------- the table
  function draw(prev) {
    if (!T || view !== 'table') return; if (isSh(T)) return drawSh(prev); $('tb').classList.remove('sh'); var S = T, i = mySeat(); if (i < 0) i = 0; var L = S.last || {}, now = Date.now();
    var from = prev && prev !== S && L.t && (G.cmp(prev, S) !== 0 || !same(prev.up, S.up)) ? rects(prev) : null;
    var yours = S.phase === 'play' && S.turn === i && !paused();
    $('holet').innerHTML = 'Hole ' + S.hole + ' of ' + nOf(S) + sub();
    var N = S.seats.length, op = ''; for (var d = 1; d < N; d++) { var j = (i + d) % N, s = S.seats[j], h = G.seen(S, j), sc = G.score(h); op += '<div class="opp' + (S.phase === 'play' && S.turn === j ? ' on' : '') + (!s.ai && away(s.k) ? ' away' : '') + '"><div class="h"><span class="avb">' + av(s.k) + bot(j) + '</span><div>' + tag(s.name) + '<small>' + (S.phase === 'tee' && G.bits(S.up[j]) < 2 ? '…' : '<i>Total </i>' + num(G.total(S, j))) + '</small></div></div><div class="grid">' + h.map(function (v, p) { return mc(v, sc.cols.indexOf(p % 4) >= 0 ? 'pair' : '', 'data-r="c' + j + '-' + p + '"'); }).join('') + '</div></div>'; }
    paint($('opps'), op);
    var top = S.disc[S.disc.length - 1], src = yours && S.need === 'src', card = yours && S.need === 'card', flip = yours && S.need === 'flip', tee = S.phase === 'tee' && G.bits(S.up[i]) < 2 && !paused();
    paint($('mid'), '<div class="pile"><div class="card' + (src ? ' glow' : '') + '" data-r="deck" data-a="deck" role="button" aria-label="Draw from the deck"></div><div class="lb">Deck</div></div>' +
      '<div class="pile">' + (S.held ? face(S.held.c, '', 'data-r="held"') : '<div class="card none" data-r="held"></div>') + '<div class="lb">' + (S.held ? (S.turn === i ? 'Your card' : esc(S.seats[S.turn].name)) : '') + '</div></div>' +
      '<div class="pile">' + (top === undefined ? '<div class="card none" data-r="disc" data-a="disc"></div>' : face(top, src || card ? 'glow' : '', 'data-r="disc" data-a="disc" role="button" aria-label="Discard pile, ' + top + '"')) + '<div class="lb">Discard</div></div>');
    var hand = G.seen(S, i), sc2 = G.score(hand);
    paint($('mine'), '<div class="h">' + av(me.k) + esc(myName(S, i)) + '<span>This hole<i>' + num(sc2.total) + '</i></span><span style="margin-left:14px">Total<i>' + num(G.total(S, i)) + '</i></span></div><div class="grid">' + hand.map(function (v, p) { var a = 'data-r="c' + i + '-' + p + '" data-a="card" data-p="' + p + '" role="button" aria-label="' + (v === null ? 'Hidden card' : v) + '"', x = (v !== null && sc2.cols.indexOf(p % 4) >= 0 ? 'pair ' : '') + (card || ((flip || tee) && v === null) ? 'glow' : ''); return v === null ? '<div class="card ' + x + '" ' + a + '></div>' : face(v, x, a); }).join('') + '</div>');
    drawMsg(); layout(); if (from) animate(prev, from); if (tut) tutGlow();
    if (prev && prev !== S && yours && S.need === 'src' && (prev.turn !== S.turn || prev.phase !== 'play') && N > 1) setTimeout(function () { sfx('turn'); }, 420);
    after(prev);
  }
  function after(prev) { // pause cover, results
    var S = T;
    if (paused()) { if (sheetId !== 'pause') pauseSheet(); } else if (sheetId === 'pause') closeSheet();
    if (S.phase === 'holeend' || S.phase === 'done') { var key = S.g + '/' + S.hole + S.phase; if (sheetId === 'hole') holeSheet(); else if (holeShown !== key && !paused()) { holeShown = key; var wait = prev && prev.phase === 'play' ? isSh(S) ? 9000 : 3500 : 0; setTimeout(function () { if (scoresFor !== key && T && (T.g + '/' + T.hole + T.phase) === key && view === 'table') { scoresFor = key; holeSheet(true); } }, wait); } else if (!sheetId && holeShown === key && !prev) holeSheet(); }
    else if (sheetId === 'hole') closeSheet();
  }
  function drawMsg() {
    if (isSh(T)) return msgSh();
    if (!T || view !== 'table') return; var S = T, i = mySeat(), m = $('msg'), t = '', mine = false, h = ''; if (i < 0) return;
    var ms = online() && !S.tut ? missing() : []; drawMsg.miss = ms.length;
    if (tut) { m.className = 'hid'; return; } m.className = '';
    if (S.phase === 'tee') { mine = G.bits(S.up[i]) < 2; t = mine ? (G.bits(S.up[i]) ? 'Turn over one more card' : 'Turn over any two of your cards') : 'Waiting for the others to turn over two cards'; }
    else if (S.phase === 'play') {
      mine = S.turn === i;
      if (mine) { if (S.need === 'src') t = (S.out >= 0 ? 'Last turn! ' : 'Your turn: ') + 'tap the deck or the discard pile'; else if (S.need === 'card') { t = 'Tap a card to swap it, or'; h = '<button data-a="disc">' + (S.held.from === 'deck' ? 'Throw it away' : 'Put it back') + '</button>'; } else { t = 'Turn over one of your hidden cards'; if (G.bits(S.up[i]) === 7) h = '<button data-a="hold">Keep it hidden</button>'; } }
      else t = robot(S.turn) ? 'A robot is playing for ' + S.seats[S.turn].name : S.seats[S.turn].name + (S.out >= 0 ? ' has one last turn' : S.need === 'src' ? '’s turn' : ' is deciding');
    } else t = 'Hole finished';
    if (ms.length) { var a = ms[0]; mine = false; t = S.seats[a].name + ' has stepped away'; h = '<button data-a="cover" data-i="' + a + '">Computer plays for now</button>'; }
    m.classList.toggle('me', mine); m.classList.toggle('last', S.phase === 'play' && S.out >= 0 && !ms.length); m.innerHTML = '<span>' + esc(t) + '</span>' + h;
  }
  function el(r) { return document.querySelector('#table [data-r="' + r + '"]'); }
  function rects() { var o = {}; document.querySelectorAll('#table [data-r]').forEach(function (e) { o[e.dataset.r] = e.getBoundingClientRect(); }); if (dropAt) o['h' + dropAt.c] = dropAt.q; return o; }
  function fly(html, a, b, ms, then, flip) {
    if (!a || !b || !document.body.animate) { if (then) then(); return; } var w = document.createElement('div'); w.innerHTML = html; var e = w.firstChild; e.classList.add('fly'); e.style.cssText = 'left:' + b.left + 'px;top:' + b.top + 'px;width:' + b.width + 'px;height:' + b.height + 'px;--pw:' + b.width + 'px;--cw:' + b.width + 'px;--ch:' + b.height + 'px;transform-origin:0 0'; document.body.appendChild(e);
    var an = e.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + a.width / b.width + ',' + a.height / b.height + ')' }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1)' }); var d = 0, fin = function () { if (d++) return; e.remove(); then && then(); }; an.onfinish = fin; setTimeout(fin, ms + 120); return e;
  }
  function hideTill(r) { var e = el(r); if (!e) return function () {}; e.style.visibility = 'hidden'; return function () { e.style.visibility = ''; }; }
  function flipIn(r) { var e = el(r); if (e && e.animate) e.animate([{ transform: 'scaleX(.05)' }, { transform: 'scaleX(1)' }], { duration: 230, easing: 'ease-out' }); }
  function animate(prev, from) {
    var L = T.last || {}, to = rects(), seat = L.s, un, u2;
    if (L.t === 'deal') { dealt(); return; }
    if (L.t === 'draw' || L.t === 'take') { un = hideTill('held'); sfx('draw'); fly(L.t === 'draw' ? '<div class="card"></div>' : face(L.c), from[L.t === 'draw' ? 'deck' : 'disc'], to.held, 300, function () { un(); if (L.t === 'draw') flipIn('held'); }); }
    else if (L.t === 'put') {
      var r = 'c' + seat + '-' + L.p; un = hideTill(r); u2 = hideTill('disc'); fly(face(L.c), from.held, to[r], 330, function () { un(); sfx('disc'); if (!T) return; if (L.c === -5) shine(r); if (G.score(G.seen(T, seat)).cols.indexOf(L.p % 4) >= 0 && G.score(G.seen(prev, seat)).cols.indexOf(L.p % 4) < 0) sfx(L.c === -5 ? 'cup' : 'pair'); }); fly(face(L.o), from[r], to.disc, 380, u2);
    } else if (L.t === 'toss' || L.t === 'back') { un = hideTill('disc'); fly(face(L.c), from.held, to.disc, 280, function () { un(); sfx('disc'); }); }
    else if (L.t === 'turn' || L.t === 'flip') { flipIn('c' + seat + '-' + L.p); sfx('draw'); if (G.seen(T, seat)[L.p] === -5) setTimeout(function () { shine('c' + seat + '-' + L.p); sfx('cup'); }, 240); }
    else if (L.t === 'go') T.up.forEach(function (u, s) { for (var p = 0; p < 8; p++) if ((u & ~prev.up[s]) >> p & 1) flipIn('c' + s + '-' + p); });
    if (prev.phase === 'play' && T.phase !== 'play') { T.up.forEach(function (u, s) { for (var p = 0; p < 8; p++) if ((u & ~prev.up[s]) >> p & 1) flipIn('c' + s + '-' + p); }); puttSoon(); }
  }
  var dealKey = ''; function dealt() { var k = [T.code, T.g, T.hole].join('/'); if (k !== dealKey) { dealKey = k; sfx('deal'); } } // once for each deal
  function shine(k) { var e = el(k); if (!e || calm || !e.animate) return; e.animate([{ boxShadow: '0 0 0 0 rgba(255,201,60,1)' }, { boxShadow: '0 0 0 5px rgba(255,201,60,.95)', offset: .35 }, { boxShadow: '0 0 0 13px rgba(255,201,60,0)' }], { duration: 750, easing: 'ease-out' }); }
  // the last putt when a hole of Golf is over. Only for show: the scores come up on their own, and anything else that opens ends it
  var putt = null, puttKey = '';
  function puttStop() { if (!putt) return; var p = putt; putt = null; p.t.forEach(clearTimeout); if (p.e) p.e.remove(); $('mid').classList.remove('putting'); }
  function puttSoon() {
    var key = [T.code, T.g, T.hole].join('/'); if (key === puttKey || tut || document.visibilityState !== 'visible') return; puttKey = key; puttStop(); if (sheetId) return void setTimeout(function () { sfx('end'); }, 500);
    var p = putt = { t: [], e: null }, at = function (ms, f) { p.t.push(setTimeout(f, ms)); }, D = 750;
    at(D, function () {
      if (!T || view !== 'table' || sheetId || (T.phase !== 'holeend' && T.phase !== 'done')) return puttStop();
      var q = $('mid').getBoundingClientRect(), e = p.e = document.createElement('div'); e.className = 'putt' + (calm ? ' calm' : ''); e.setAttribute('aria-hidden', 'true'); e.style.cssText = 'left:' + q.left + 'px;top:' + q.top + 'px;width:' + q.width + 'px;height:' + q.height + 'px';
      e.innerHTML = '<div class="pg"><i class="pth"></i><i class="ptf"></i><i class="ptb0"></i><i class="pts">✦</i></div>'; document.body.appendChild(e); $('mid').classList.add('putting'); if (calm) sfx('drop');
    });
    if (calm) return at(D + 600, puttStop); at(D + 110, function () { sfx('tap'); }); at(D + 820, function () { sfx('drop'); }); at(D + 1400, puttStop);
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState !== 'visible') puttStop(); });
  addEventListener('resize', puttStop);

  // ================================================================ Shanghai table
  var RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SU = ['spades', 'hearts', 'diamonds', 'clubs'], SUG = ['♠\uFE0E', '♥\uFE0E', '♦\uFE0E', '♣\uFE0E'];
  var CROWD = ['jack', 'queen', 'king']; // the public app's own: public/court.js draws them
  var COURT = { 10: ['raccoon', 'fox', 'cat', 'owl'], 11: ['satia', 'mom', 'heidi', 'lena'], 12: ['ayman', 'anthony', 'moose', 'gpa'] }; if (PUB) { [10, 11, 12].forEach(function (r) { COURT[r] = ['a', 'b', 'c', 'd'].map(function (s) { return CROWD[r - 10] + s; }); }); }
  var jk = null, jk2 = null, pickd = [], staged = {}, stKey = '', fresh = {}, X = Shanghai;
  function isSh(S) { return !!S && S.game === 'shanghai'; }
  function cname(c) { return X.joker(c) ? 'joker' : RK[X.rank(c)] + SUG[X.suit(c)]; }
  function pc(c, cl, at) { // a playing card
    if (X.joker(c)) return '<div class="pc jk ' + (cl || '') + '" ' + (at || '') + '><b>★</b><img class="big" alt="Joker" src="/hartfordcitygames/img/joker.webp?v=' + ART + '"></div>';
    var r = X.rank(c), s = X.suit(c); return '<div class="pc ' + 's' + s + (r === 9 ? ' ten' : '') + ' ' + (cl || '') + '" ' + (at || '') + '><b>' + RK[r] + '</b><i class="su su' + s + '"></i>' + (COURT[r] ? '<img class="crt' + (r > 10 ? ' cr' : '') + '" alt="" src="' + img(COURT[r][s]) + '">' : '<i class="su mid su' + s + '"></i>') + '</div>';
  }
  function back(at, cl) { return '<div class="pc bk0 ' + (cl || '') + '" ' + (at || '') + '></div>'; }
  // my own order: { key: which round, l: card ids }. It lasts until Sort is tapped or a new round is dealt
  var ord = get('ord', null), drag = null, dragEnd = 0;
  function mine() { return ord && ord.key === stKey ? ord.l : null; }
  function sorted(h) {
    var o = mine(); if (o) return h.slice().sort(function (a, b) { return o.indexOf(a) - o.indexOf(b); });
    var byRun = get('sort', 'set') === 'run'; return h.slice().sort(function (a, b) { var ja = X.joker(a), jb = X.joker(b); if (ja !== jb) return ja ? 1 : -1; if (ja) return a - b; var ra = X.rank(a) || 13, rb = X.rank(b) || 13; return byRun ? X.suit(a) - X.suit(b) || ra - rb || a - b : ra - rb || X.suit(a) - X.suit(b) || a - b; });
  }
  function con() { return X.CON[T.hole - 1]; }
  function conText(k) { var c = X.CON[k], s = c.replace(/R/g, '').length, r = c.length - s, a = []; if (s) a.push(s + (s > 1 ? ' sets' : ' set')); if (r) a.push(r + (r > 1 ? ' runs' : ' run')); return a.join(' + '); }
  // cards parked in a box: a finished set or run, or the start of one
  function made(k, g) { return con()[k] === 'S' ? X.asSet(g) : X.asRun(g); }
  function begun(k, g) { var n = g.filter(function (x) { return !X.joker(x); }), seen = {}; return con()[k] === 'S' ? n.every(function (x) { return X.rank(x) === X.rank(n[0]); }) : n.every(function (x) { return X.suit(x) === X.suit(n[0]) && !seen[X.rank(x)] && (seen[X.rank(x)] = 1); }); }
  function shown(k, g) { var m = made(k, g); return m ? m.c : g.slice().sort(function (a, b) { return X.joker(a) - X.joker(b) || (X.rank(a) || 13) - (X.rank(b) || 13); }); }
  function park(k, cards) {
    var old = staged[k] || [], both = old.concat(cards), use = made(k, both) || begun(k, both) ? both : made(k, cards) || (cards.length > 1 && begun(k, cards)) ? cards.slice() : null;
    if (!use) { toast(con()[k] === 'S' ? 'A set is 3 or more of the same number. At least half must be real cards, not jokers.' : 'A run is 4 or more in a row of one suit. At least half must be real cards, not jokers.', 3800); return false; }
    staged[k] = use; pickd = []; sfx('sort'); return true;
  }
  function stagedAll() { var c = con(), m = []; for (var k = 0; k < c.length; k++) { if (!staged[k] || !made(k, staged[k])) return null; m.push(staged[k]); } return m; }
  function last7() { return T.hole === X.N; }
  // the boxes for sets and runs can be turned off. Then Lay down shows up by itself, and "Select other cards" brings them back for that turn
  var chooseK = '';
  function noBox() { return !T.tut && !get('boxes', true) && chooseK !== stKey; }
  function allIn() { var m = stagedAll(); return m && last7() && m.reduce(function (a, c) { return a + c.length; }, 0) !== T.hands[mySeat()].length ? null : m && X.act(T, mySeat(), { t: 'down', m: m }) ? m : null; }
  function tidy(i) { // forget picked and placed cards that are no longer in the hand
    var key = T.code + T.g + '/' + T.hole; if (key !== stKey) { stKey = key; staged = {}; pickd = []; fresh = {}; } var h = T.hands[i]; if (jk && (T.turn !== i || T.need !== 'play' || T.phase !== 'play' || h.indexOf(jk.c) < 0)) jk = null; if (jk2 && (T.turn !== i || T.need !== 'play' || T.phase !== 'play' || h.indexOf(jk2[0].c) < 0)) jk2 = null; pickd = pickd.filter(function (c) { return h.indexOf(c) >= 0; });
    if (mine()) { var l = ord.l.filter(function (c) { return h.indexOf(c) >= 0; }); h.forEach(function (c) { if (l.indexOf(c) < 0) l.push(c); }); if (l.join() !== ord.l.join()) { ord.l = l; keepOrd(); } }
    for (var k in staged) if (T.down[i] || !staged[k].every(function (c) { return h.indexOf(c) >= 0; })) delete staged[k];
  }
  function keepOrd() { if (T && !T.tut) put('ord', ord); }
  // Dragging a card in the hand. The card is lifted above the finger, an empty place opens where it will land, and the others slide aside.
  var LIFT = 50, calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches, dropAt = null;
  function handEls() { return [].slice.call(document.querySelectorAll('#mine .hr .pc')); }
  function slide(go) { // run a redraw, then let every card glide from where it was
    var old = {}; handEls().forEach(function (e) { old[e.dataset.c] = e.getBoundingClientRect(); }); go(); if (calm || !document.body.animate) return;
    var es = handEls(); es.forEach(function (e) { if (e._sl) { e._sl.cancel(); e._sl = null; } }); var now = es.map(function (e) { return e.getBoundingClientRect(); });
    es.forEach(function (e, k) { var o = old[e.dataset.c]; if (!o || e.classList.contains('dr')) return; var x = o.left - now[k].left, y = o.top - now[k].top; if (Math.abs(y) < 20) y = 0; if (Math.abs(x) < 1 && !y) return; e._sl = e.animate([{ translate: x + 'px ' + y + 'px' }, { translate: '0px 0px' }], { duration: 190, easing: 'cubic-bezier(.2,.8,.3,1)' }); });
  }
  function dragMove(x, y) {
    var rows = [].slice.call(document.querySelectorAll('#mine .hr')); if (!rows.length) return; var c = drag.c, box = rows.map(function (q) { return q.getBoundingClientRect(); });
    if (y < box[0].top - 45) return; var ri = rows.length > 1 && y > box[1].top ? 1 : 0, row = rows[ri], cs = [].slice.call(row.children), step = drag.w + 4;
    var at = function (e) { return e.offsetParent === row ? box[ri].left + e.offsetLeft : box[ri].left + e.offsetLeft - row.offsetLeft; };
    for (var k = 0; k + 1 < cs.length; k++) if (!cs[k].classList.contains('dr')) { step = at(cs[k + 1]) - at(cs[k]); break; }
    var first = rows[0].children.length, all = handEls().map(function (e) { return +e.dataset.c; }), was = all.indexOf(c), to = Math.max(0, Math.min(cs.length - 1, Math.round((x - drag.dx - at(cs[0])) / step))) + (ri ? first : 0);
    if (was < 0 || to === was) return; all.splice(was, 1); var l = sorted(T.hands[mySeat()]); l.splice(l.indexOf(c), 1); l.splice(to < all.length ? l.indexOf(all[to]) : l.indexOf(all[all.length - 1]) + 1, 0, c); ord = { key: stKey, l: l }; keepOrd(); slide(draw);
  }
  // what the card would be dropped on, besides the hand: a box, the discard pile, or a set or run on the table
  function dropOn(x, y) {
    var h = $('mine').getBoundingClientRect(); if (y > h.top && y < h.bottom && x > h.left) return null;
    var hit = function (a, b) { var e = document.elementFromPoint(a, b); return e && e.closest && e.closest('[data-a=slot],[data-a=disc],[data-a=meld]'); };
    return hit(x, y) || hit(x - drag.dx + drag.w / 2, y - drag.dy - LIFT + drag.h / 2);
  }
  function aim(t) { document.querySelectorAll('.aim').forEach(function (e) { if (e !== t) e.classList.remove('aim'); }); if (t) t.classList.add('aim'); document.body.classList.toggle('aiming', !!t); }
  document.addEventListener('pointerdown', function (e) {
    var b = e.isPrimary && !e.button && e.target.closest && e.target.closest('#mine [data-a=hc]'); if (!b || !isSh(T) || T.phase !== 'play' || paused() || drag) return;
    var q = b.getBoundingClientRect(); drag = { c: +b.dataset.c, id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - q.left, dy: e.clientY - q.top, w: q.width, h: q.height, g: null, tilt: 0 };
  });
  document.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return; var x = e.clientX, y = e.clientY; if (!drag.g) {
      if (Math.hypot(x - drag.x, y - drag.y) < 9) return; if (!T || !isSh(T) || T.phase !== 'play' || T.hands[mySeat()].indexOf(drag.c) < 0) { drag = null; return; }
      var g = drag.g = document.createElement('div'); g.className = 'fly ghost'; g.style.cssText = 'left:0;top:0;width:' + drag.w + 'px;height:' + drag.h + 'px;--pw:' + drag.w + 'px'; g.innerHTML = pc(drag.c, ''); document.body.appendChild(g); drag.lx = x; drag.up = 0;
      slide(draw); g.offsetWidth; drag.up = 1; drag.was = handEls().map(function (q) { return q.dataset.c; }).join(); sfx('sort');
    }
    if (!T || !isSh(T) || T.phase !== 'play' || T.hands[mySeat()].indexOf(drag.c) < 0) return dragStop();
    drag.g.style.transform = 'translate(' + (x - drag.dx) + 'px,' + (y - drag.dy) + 'px)';
    if (!calm) { drag.tilt = Math.max(-7, Math.min(7, drag.tilt * .8 + (x - drag.lx) * .35)); clearTimeout(drag.still); var d = drag; drag.still = setTimeout(function () { d.tilt = 0; tilt(d); }, 90); } drag.lx = x; tilt(drag);
    dragMove(x, y); aim(dropOn(x, y));
  });
  function tilt(d) { if (d.g) d.g.firstChild.style.transform = 'translateY(' + -LIFT + 'px) scale(1.14) rotate(' + d.tilt.toFixed(1) + 'deg)'; }
  // let go. The card settles into its place, or carries on from where it was dropped
  function dragStop(then) {
    if (!drag) return; var d = drag, g = d.g; clearTimeout(d.still); aim(null); drag = null; if (!g) return; dragEnd = Date.now(); var from = g.firstChild.getBoundingClientRect(); if (T && view === 'table') slide(draw);
    if (then) { dropAt = { c: d.c, q: from, t: Date.now() }; then(); dropAt = null; } else if (d.was !== handEls().map(function (q) { return q.dataset.c; }).join()) sfx('sort');
    var e = T && view === 'table' && el('h' + d.c); g.remove(); if (!e || calm || !e.animate) return;
    var q = e.getBoundingClientRect(), un = hideTill('h' + d.c); fly(pc(d.c, ''), from, q, 170, un);
  }
  ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function (e) {
    if (!drag || e.pointerId !== drag.id) return; var c = drag.c, sl = n === 'pointerup' && drag.g && dropOn(e.clientX, e.clientY); if (!sl) return dragStop();
    dragStop(function () {
      if (!T || !isSh(T) || T.phase !== 'play' || paused() || T.hands[mySeat()].indexOf(c) < 0) return; var a = sl.dataset.a;
      if (a === 'slot') { if (park(+sl.dataset.i, [c])) draw(); return; } // dropped on a box
      if (T.turn !== mySeat()) return toast('It’s ' + T.seats[T.turn].name + '’s turn'); if (T.need !== 'play') return toast('Take a card from the deck or the discard pile first');
      jk = jk2 = null; pickd = [c]; draw(); tapSh(a, sl);
    });
  }); });
  document.addEventListener('dragstart', function (e) { e.preventDefault(); });
  // the discard pile: the top card and up to three under it, each lying a little crooked, always the same way for the same card
  function lean(d, k) { var c = d[k]; return !k ? 'none' : 'translate(' + ((c * 53 + k * 7) % 13 - 6) * 1.2 + '%,' + ((c * 29 + k * 5) % 11 - 5) * .9 + '%) rotate(' + (((c * 37 + k * 11) % 15 - 7) || 4) + 'deg)'; }
  function heap(d, gl) {
    var n = d.length, h = ''; for (var k = Math.max(0, n - 4); k < n; k++) h += k < n - 1 ? '<i class="pc bl" style="transform:' + lean(d, k) + '"></i>' : pc(d[k], 'tp', 'data-r="dtop" style="transform:' + lean(d, k) + '"');
    return '<div class="dp' + (gl ? ' glow' : '') + (n ? '' : ' none') + '" data-r="disc" data-a="disc" role="button" aria-label="Discard pile">' + h + '</div>';
  }
  var askKey = '';
  function drawSh(prev) {
    var S = T, i = Math.max(0, mySeat()), L = S.last || {}, N = S.seats.length, moved = prev && prev !== S && isSh(prev) && G.cmp(prev, S) !== 0, from = moved ? rects() : null; tidy(i); mayClock();
    if (moved && prev.hole === S.hole) { if (L.s === i && (L.t === 'toss' || L.t === 'back')) fresh = {}; S.hands[i].forEach(function (c) { if (prev.hands[i].indexOf(c) < 0) fresh[c] = 1; }); }
    var on = S.phase === 'play' && !paused(), yours = on && S.turn === i, asks = yours ? X.asker(S) : -1, drawing = yours && S.need === 'draw' && !S.want && asks < 0, taking = yours && asks < 0 && S.need === 'draw' && S.want < 2 && S.fresh, act2 = yours && S.need === 'play', down = !!S.down[i], c = con(), nb; if (!act2 || down) chooseK = ''; nb = noBox(); if (nb) staged = {};
    $('tb').classList.add('sh');
    var op = ''; for (var d = 1; d < N; d++) { var j = (i + d) % N, s = S.seats[j]; op += '<button data-a="card9" class="so' + (S.phase === 'play' && S.turn === j ? ' on' : '') + (!s.ai && away(s.k) ? ' away' : '') + '"><div class="a" data-r="o' + j + '">' + av(s.k) + '<em>' + S.hands[j].length + '</em>' + (S.down[j] ? '<u>✓</u>' : '') + bot(j) + '</div>' + tag(s.name) + '</button>'; }
    paint($('opps'), op);
    var top = S.disc[S.disc.length - 1], dg = drag && drag.g ? [drag.c] : pickd, one = act2 && dg.length === 1, may = on && X.canMay(S, i) && S.may[i] === undefined;
    var fit = S.melds.map(function (_, k) { return !!(act2 && down) && (jk ? ways(jk.c).some(function (w) { return w.t === 'swap' && w.m === jk.m && w.to === k; }) : dg.some(function (x) { return ways(x).some(function (w) { return w.m === k; }); })); });
    var win = {}; if (S.phase !== 'play' && S.out >= 0) { var lt = turns()[0]; if (lt && lt.s === S.out) lt.a.forEach(function (e) { if (e[1] === 'down') win['m' + S.out] = 1; else if (e[1] === 'lay' || e[1] === 'swap') win[e[2]] = 1; }); }
    var log = tut ? '' : recent(down), slots = down ? '<div class="dn"><b>You’re down!</b>Add cards to any set or run.</div>' : '<div class="ct">You need ' + conText(S.hole - 1) + (last7() ? ', using every card' : '') + '</div><div class="sls">' + c.split('').map(function (t, k) { var g = staged[k]; return '<button class="sl' + (g ? made(k, g) ? ' ok' : ' part' : '') + (!g && pickd.length > 1 ? ' glow' : '') + '" data-a="slot" data-i="' + k + '">' + (g ? '<span class="fan">' + shown(k, g).map(function (x) { return pc(x, 'm'); }).join('') + '</span>' + (made(k, g) ? '' : '<small>' + (t === 'S' ? 'Set' : 'Run') + ', not finished</small>') : (t === 'S' ? 'Set<small>3 the same</small>' : 'Run<small>4 in a row</small>')) + '</button>'; }).join('') + '</div>';
    // the public table with the two piles in the middle, then the recent moves, and my boxes right above my hand
    var both = drawing && taking && !S.tut, dl = (one && S.hands[i].length > 1) || may || (taking && !both);
    paint($('mid'), '<div class="ptb">' + '<div class="mel">' + (S.melds.length ? S.melds.map(function (m, k) { return '<div class="mld' + (fit[k] ? ' glow' : '') + (jk && jk.m === k ? ' from' : '') + '" data-a="meld" data-i="' + k + '" data-r="m' + k + '">' + av(S.seats[m.o].k, 24) + '<span class="fan">' + m.c.map(function (x) { return pc(x, win[x] || win['m' + m.o] ? 'm win' : 'm'); }).join('') + '</span></div>'; }).join('') : '') + '</div><div class="dps' + (both ? ' on' : '') + '">' + back('data-r="deck" data-a="deck" role="button" aria-label="Draw from the deck"', 'dk0' + (drawing && !both ? ' glow' : '')) + heap(S.disc, dl) + '</div></div>' + (nb ? log + (down ? '' : '<div class="goal"><b>Round ' + S.hole + '</b><span>You need ' + conText(S.hole - 1) + (last7() ? ', using every card' : '') + '</span></div>') : (down && log ? '' : log) + (down && log ? log : '<div class="con">' + slots + '</div>')));
    var used = {}; for (var k in staged) staged[k].forEach(function (x) { used[x] = 1; }); var h = sorted(S.hands[i].filter(function (x) { return !used[x]; })), n = h.length, r1 = oneRow(n) ? n : Math.ceil(n / 2), row = function (a) { return '<div class="hr' + (drag && drag.g && a.indexOf(drag.c) >= 0 ? ' dg' : '') + '" style="--k:' + Math.max(1, a.length - 1) + ';--k2:' + Math.max(1, a.length - 2) + '">' + a.map(function (x) { return pc(x, (pickd.indexOf(x) >= 0 ? 'up ' : '') + (fresh[x] ? 'nw' : '') + (drag && drag.g && drag.c === x ? ' dr' : ''), 'data-a="hc" data-c="' + x + '" data-r="h' + x + '" role="button" aria-label="' + (X.joker(x) ? 'Joker' : RK[X.rank(x)] + ' of ' + SU[X.suit(x)]) + '"'); }).join('') + '</div>'; };
    paint($('mine'), '<div class="h">' + av(me.k) + '<div class="me">' + esc(myName(S, i)) + '<small>' + (offline && online() ? 'No connection, trying again…' : down ? 'You’re down' : 'May I? ' + (X.MAYI - S.buys[i]) + ' left') + '</small></div><button class="srt" data-a="sort">' + (mine() ? 'My order' : 'Sort: ' + (get('sort', 'set') === 'run' ? 'suits' : 'numbers')) + '</button><button class="ic" data-a="set" aria-label="Settings">' + $('bar').querySelector('[data-a=set]').innerHTML + '</button></div>' + (n ? row(h.slice(0, r1)) + (n > r1 ? row(h.slice(r1)) : '') : ''));
    if (moved && sheetId === 'log') logSheet();
    if (S.phase === 'holeend' || S.phase === 'done') setTimeout(tellOrd, 0);
    msgSh(); layout(); if (act2 && down && (pickd.length || jk)) { var gl = [].slice.call(document.querySelectorAll('.mld.glow')), bx = document.querySelector('.mel').getBoundingClientRect(); if (gl.length && !gl.some(function (g) { var q = g.getBoundingClientRect(); return q.top >= bx.top - 2 && q.bottom <= bx.bottom + 2; })) bring(gl[0]); }
    if (from && S.last && (S.last.t === 'lay' || S.last.t === 'swap')) bring(el('m' + (S.last.t === 'swap' && S.phase === 'play' ? S.last.to : S.last.m)));
    if (from) animSh(prev, from, i); if (tut) tutGlow();
    var nowAsks = asks < 0 ? '' : [S.code, S.g, S.hole, S.tk, asks].join('/'); if (nowAsks && nowAsks !== askKey && !S.tut) setTimeout(function () { sfx('turn'); }, 120); askKey = nowAsks;
    if (prev && prev !== S && yours && asks < 0 && S.need === 'draw' && !S.want && prev.turn !== S.turn) setTimeout(function () { sfx('turn'); }, 420);
    after(prev);
  }
  function ways(c) { return X.ways(T, mySeat(), c); }
  function stands(m, id, e) { var v = e > 0 ? m.lo + m.c.length : m.lo - 1; return RK[(v - 1) % 13] + SUG[m.s]; } // the card a joker would become at that end
  // do it, or ask which end of the run the joker should go on
  function go2(w) {
    jk2 = null; if (!w.length) return; var a = w[0]; if (w.length === 1) { jk = null; return moveSh(a); }
    jk2 = w; draw();
  }
  // ---- what just happened: moves grouped by turn, newest first
  function turns() { var g = [], L = (T && T.log) || []; L.forEach(function (e) { var p = g[g.length - 1]; if (!p || p.s !== e[0] || p.end || e[1] === 'may') g.push(p = { s: e[0], a: [] }); p.a.push(e); if (e[1] === 'toss' || e[1] === 'may' || e[1] === 'keep') p.end = 1; }); return g.reverse(); }
  function said(g) { // "drew a card, threw away 9♣"
    var n = 0, o = []; g.a.forEach(function (e) { var c = e[2] === undefined ? '' : cname(e[2]); if (e[1] === 'lay') { n++; var k = o.length - 1; if (n > 1) { o[k] = o[k] + ' ' + c; return; } } else n = 0; o.push(e[1] === 'take' ? 'picked up the ' + c : e[1] === 'back' ? 'put it back' : e[1] === 'draw' ? 'drew from the deck' : e[1] === 'may' ? '“May I?” got ' + c + ' + 2 cards' : e[1] === 'down' ? 'laid down' : e[1] === 'keep' ? 'kept the last card' : e[1] === 'lay' ? 'added ' + c : e[1] === 'swap' ? 'swapped ' + c + ' for a joker' : 'threw away ' + c); });
    return o.map(rich).join(', ');
  }
  function recent(tall) {
    var i = mySeat(), g = turns().filter(function (x) { return x.s !== i; }).slice(0, !document.body.classList.contains('big') && (tall ? innerWidth > 350 : innerHeight > 700) ? 2 : 1).reverse(); if (!g.length) return '';
    return '<button class="log" data-a="log" aria-label="Show recent moves">' + g.map(function (x) { return '<span class="lg1">' + av(T.seats[x.s].k, 24) + '<span>' + said(x) + '</span></span>'; }).join('') + '</button>';
  }
  function logSheet() { var g = turns().slice(0, 20).reverse(); sheet('log', head('Recent moves') + (g.length ? g.map(function (x) { return '<div class="lgr">' + av(T.seats[x.s].k, 38) + '<div><b>' + esc(x.s === mySeat() ? 'You' : T.seats[x.s].name) + '</b><span>' + said(x) + '</span></div></div>'; }).join('') : '<p>Nothing yet this round.</p>')); var o = $('sh-log'); if (o) o.scrollTop = o.scrollHeight; }
  function msgSh() {
    if (!T || view !== 'table') return; var S = T, i = mySeat(), m = $('msg'), t = '', h = '', mine = false, bar = ''; if (i < 0) return;
    if (tut && !steps()[tut.i].msg) { m.className = 'hid'; return; } var ms = online() && !S.tut ? missing() : []; drawMsg.miss = ms.length;
    if (S.phase === 'play') {
      var who = S.seats[S.turn].name, yours = S.turn === i, ask = X.canMay(S, i), top = S.disc[S.disc.length - 1];
      if (ask && S.may[i] === undefined) { mine = true; t = who + '’s turn. Want the ' + cname(top) + '?'; h = '<button class="go" data-a="mayi">May I?</button><button data-a="nope">No</button>'; if (!S.tut && Date.now() - tkAt < waitS(S) * 1000) bar = '<s style="animation-duration:' + waitS(S) + 's;animation-delay:-' + Math.max(0, (Date.now() - tkAt) / 1000).toFixed(1) + 's"></s>'; }
      else if (ask && S.may[i] === 1) { t = G.isAI(S, S.turn) ? 'You said “May I?”' : 'You asked ' + who + ' “May I?”'; if (!S.tut) h = '<button data-a="unmay">Cancel</button>'; }
      else if (!yours) t = S.want === 1 ? who + ' draws. Does anyone say “May I?”' : robot(S.turn) ? 'A robot is playing for ' + who : who + '’s turn';
      else if (S.need === 'draw' && X.asker(S) >= 0) { var by = X.asker(S); mine = true; t = S.seats[by].name + ': “May I have the ' + cname(top) + '?”'; h = '<button class="go" data-a="yesmay" data-i="' + by + '">Yes</button><button data-a="nomay">No, I’ll take it</button>'; }
      else if (S.need === 'draw') { mine = S.want < 2; if (S.want === 1 && !S.tut) bar = '<s style="animation-duration:' + waitS(S) + 's;animation-delay:-' + Math.max(0, (Date.now() - tkAt) / 1000).toFixed(1) + 's"></s>'; t = S.want === 1 && S.fresh ? 'Drawing soon, if nobody says “May I?” Or take the discard' : S.want ? 'One moment…' : 'Your turn: tap the deck' + (S.fresh ? ' or the discard pile' : ''); }
      else {
        mine = true; if (S.hands[i].length === 1) { t = 'Your last card has to go on the table'; if (X.stuck(S, i)) h = '<button data-a="keep">End turn</button>'; }
        else if (jk2) { t = 'What should the joker be?'; h = jk2.map(function (w, n) { var M = S.melds[w.t === 'swap' ? w.to : w.m]; return '<button class="cb" data-a="jkend" data-i="' + n + '">' + rich(stands(M, 0, w.e)) + '</button>'; }).join(''); }
        else if (jk) { t = 'You get the joker! Tap where to put it'; h = '<button data-a="jkno">Cancel</button>'; }
        else if (S.down[i]) t = pickd.length ? 'Tap a set or run to add it, or the discard pile' : 'Pick a card to add to the table or throw away';
        else if (allIn() || ((noBox() || (get('hints', true) && !pickd.length)) && X.plan(S, i))) { t = 'You have ' + conText(S.hole - 1) + '!'; h = '<button class="go" data-a="laydown">Lay down</button>'; }
        else if (stagedAll() || (get('hints', true) && !pickd.length && !last7() && X.ready(S.hands[i], con()))) t = last7() ? 'Every card has to be in a run. Add the rest, or throw one away' : 'Your last card wouldn’t fit anywhere, so you can’t lay down yet. Throw one away';
        else t = pickd.length === 1 ? 'Tap the discard pile to throw it away' : pickd.length ? noBox() ? 'Pick just one card to throw away' : 'Tap a box above to place these cards' : 'Pick a card to throw away';
        if (!h && !S.tut && !pickd.length && X.canBack(S, i)) h = '<button data-a="unback">Put it back</button>';
      }
    } else { t = S.out < 0 ? 'Round finished' : S.out === i ? 'You went out!' : S.seats[S.out].name + ' went out!'; h = '<button class="go" data-a="scores">See scores</button>'; }
    if (ms.length) { var a = ms[0]; mine = false; bar = ''; t = S.seats[a].name + ' has stepped away'; h = '<button data-a="cover" data-i="' + a + '">Computer plays for now</button>'; }
    m.className = (mine ? 'me' : '') + (h.indexOf('yesmay') > 0 ? ' askq' : ''); paint(m, '<span>' + rich(t) + '</span>' + h + bar);
  }
  function spot(r, to) { var q = to[r]; if (!q || r[0] !== 'o') return q; return { left: q.left + q.width / 2 - 14, top: q.top + q.height / 2 - 20, width: 28, height: 39 }; }
  var picked = {};
  function animSh(prev, from, i) {
    var L = T.last || {}, to = rects(), s = L.s, un, who = s === undefined ? '' : T.seats[s].name; if (L.t === 'deal') { dealt(); return; }
    var hr = s === i ? 'h' + L.c : 'o' + s;
    if (L.t === 'draw' || L.t === 'take' || L.t === 'may') {
      un = hideTill(s === i ? hr : 'x'); if (L.t === 'may') { sfx('pair'); toast(s === i ? 'Yes, you may! 2 extra cards for you' : who + ': “May I?” Got the ' + cname(L.c) + ' and 2 extra cards', 3000); } else sfx('draw');
      if (L.t === 'take' && s !== i) { picked = { s: s, t: Date.now(), x: who + (L.no === undefined ? '' : ' said no and') + ' picked up the ' + cname(L.c) }; toast(picked.x, 3000); }
      fly(L.t === 'draw' ? back() : pc(L.c), from[L.t === 'draw' ? 'deck' : 'disc'], spot(hr, to), 380, un);
    } else if (L.t === 'toss' || L.t === 'back') { if (L.t === 'back' && s !== i) toast(who + ' put the ' + cname(L.c) + ' back', 3000); un = hideTill('dtop'); var fw = fly('<div class="fw">' + pc(L.c) + '</div>', s === i ? from[hr] : spot(hr, from), to.disc, 380, function () { un(); sfx('disc'); }); if (fw) fw.firstChild.animate([{ transform: 'rotate(' + (s === i ? 10 : -24) + 'deg)' }, { transform: lean(T.disc, T.disc.length - 1) }], { duration: 380, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }); }
    else if (L.t === 'swap') { sfx('pair'); fly(pc(L.c, 'm'), s === i ? from[hr] : spot(hr, from), (function (q) { return q && { left: q.left + 28, top: q.top + 3, width: 28, height: 39 }; })(to['m' + L.m]), 340); if (s !== i) toast(who + ' swapped the ' + cname(L.c) + ' for a joker', 3000); }
    else if (L.t === 'keep') { if (s !== i) toast(who + ' kept one last card', 2200); }
    else if (L.t === 'lay') { fly(pc(L.c, 'm'), s === i ? from[hr] : spot(hr, from), (function (q) { return q && { left: q.right - 34, top: q.top + 3, width: 28, height: 39 }; })(to['m' + L.m]), 340, function () { sfx('disc'); }); }
    else if (L.t === 'down') { sfx('pair'); if (s !== i) toast(picked.s === s && Date.now() - picked.t < 3000 ? picked.x + ' and laid down!' : who + ' laid down!', 3000); var e = el('m' + (T.melds.length - 1)); if (e) e.scrollIntoView({ block: 'nearest' }); }
    if (prev.phase === 'play' && T.phase !== 'play') setTimeout(function () { sfx('end'); }, 450);
  }
  // the "May I?" counter starts the moment a card is thrown away
  var tkAt = 0, tkKey = '', asked = 0, askAt = 0;
  function waitS(S) { return (S.meta.wait && S.meta.wait.s) || S.wait || 5; }
  function mayClock() { var y = 0; for (var q in T.may) if (T.may[q] === 1) y++; if (y > asked) askAt = Date.now(); asked = y; var k = [T.code, T.g, T.hole, T.tk].join('/'); if (k !== tkKey) { tkKey = k; tkAt = Date.now(); } }
  function autoSh(now, i) {
    if (T.phase !== 'play') return; var ai = G.isAI(T, T.turn), rank = 0, a = null; if (!ai && T.turn !== i) return; if (!online() && sheetId && sheetId !== 'down') { tkAt = now; return; }
    if (ai) for (var j = 0; j < i; j++) if (!T.seats[j].ai && !away(T.seats[j].k)) rank++; var dt = now - changed - rank * 4000;
    if (!ai && X.asker(T) >= 0) return; // waiting for my yes or no
    if (T.want === 1) { var w = X.waiting(T, function (j) { return away(T.seats[j].k); }); var late = !ai && (!w.length || now - tkAt > waitS(T) * 1000 + 800); if ((late || dt > 500) && (!asked || now - askAt > 3000) && (!w.length || now - tkAt > waitS(T) * 1000 + rank * 4000)) a = { t: 'go' }; }
    else if (T.want === 2) { if (dt > 1500) a = { t: 'go' }; } else if (ai && dt > (T.need === 'draw' ? 1100 : 1000)) a = G.think(T, T.turn);
    if (a) { var S = G.act(T, T.turn, a); if (S) set(S, true); }
  }
  function moveSh(a) { if (tut) return tutAct(a); if (a.t === 'toss' && X.canBack(T, mySeat()) && a.c === T.last.c) a = { t: 'back' }; act(a); if (a.t === 'deck' && T && T.phase === 'play' && T.want === 1 && !paused()) autoSh(Date.now(), mySeat()); }
  function tapSh(a, b) {
    var S = T, i = mySeat(), yours = S.phase === 'play' && S.turn === i, c = +b.dataset.c, k = +b.dataset.i; if (paused() || S.phase !== 'play') return;
    if (a === 'hc') { if (Date.now() - dragEnd < 350) return; jk = jk2 = null; var at = pickd.indexOf(c); if (at >= 0) pickd.splice(at, 1); else { if (yours && S.need === 'play' && S.down[i]) pickd = []; pickd.push(c); } return draw(); }
    if (a === 'deck') { if (yours && X.asker(S) >= 0) toast('First answer ' + S.seats[X.asker(S)].name + ': yes or no'); else if (yours && S.need === 'draw' && !S.want) moveSh({ t: 'deck' }); else toast(!yours ? 'It’s ' + S.seats[S.turn].name + '’s turn' : S.want ? 'You’ll get a card in a moment' : 'You already have a new card'); return; }
    if (a === 'mayi' || (a === 'disc' && !yours && X.canMay(S, i) && S.may[i] === undefined)) return moveSh({ t: 'may', at: Date.now() }); if (a === 'nope') return moveSh({ t: 'pass' }); if (a === 'unmay') return moveSh({ t: 'unmay' }); if (a === 'unback') return moveSh({ t: 'back' }); if (a === 'yesmay') return moveSh({ t: 'yes', j: k }); if (a === 'nomay') return moveSh({ t: 'take' });
    if (a === 'disc') {
      if (!yours) return toast('It’s ' + S.seats[S.turn].name + '’s turn'); if (S.need === 'draw') { if (S.want > 1 || !S.fresh) return; return moveSh({ t: 'take' }); }
      if (S.hands[i].length === 1) return toast('You can’t throw away your last card. It has to go on the table', 3200);
      if (pickd.length !== 1) return toast(pickd.length ? 'Pick just one card to throw away' : 'First tap the card you want to throw away'); return moveSh({ t: 'toss', c: pickd[0] });
    }
    if (a === 'jkno') { jk = jk2 = null; return draw(); }
    if (a === 'jkend') { var pickw = jk2 && jk2[k]; jk = jk2 = null; if (pickw) moveSh(pickw); return; }
    if (a === 'keep') { if (yours) moveSh({ t: 'keep' }); return; }
    if (a === 'slot') {
      if (!pickd.length) { if (staged[k]) { delete staged[k]; draw(); } else toast(con()[k] === 'S' ? 'Pick cards of the same number, then tap here. You can finish the set later' : 'Pick cards of one suit, then tap here. You can finish the run later', 3400); return; }
      if (park(k, pickd)) draw(); return;
    }
    if (a === 'meld') { if (!yours || S.need !== 'play') return; if (!S.down[i]) return toast('Lay down your own ' + conText(S.hole - 1) + ' first'); jk2 = null; if (jk) { var to = ways(jk.c).filter(function (w) { return w.t === 'swap' && w.m === jk.m && w.to === k; }); return to.length ? go2(to) : toast('The joker can’t go there'); }
      if (!pickd.length) return toast(S.melds[k].c.some(X.joker) && S.melds[k].t === 'R' ? 'To take a joker, first tap the real card in your hand that it stands for' : 'First tap a card in your hand', 3400);
      var w = ways(pickd[0]).filter(function (x) { return x.m === k; }), sw = X.jokerAt(S.melds[k], pickd[0]) >= 0;
      if (w.length && w[0].t === 'swap') { jk = { c: pickd[0], m: k }; sfx('sort'); return draw(); }
      if (w.length) return go2(w);
      if (!sw && !X.fits(S.melds[k], pickd[0])) return toast('That card doesn’t fit there');
      if (S.hands[i].length !== 2) return toast('You can’t take that joker yet, because no set or run can take it', 3600);
      return toast('Then your last card, the ' + cname(S.hands[i].filter(function (x) { return x !== pickd[0]; })[0]) + ', would fit nowhere. Throw it away and keep this one', 4500);
    }
    if (a === 'laydown') { var m = allIn() || X.plan(S, i); if (!m) return; tapSh.m = m; sheet('down', '<h2>Lay these down?</h2>' + m.map(function (q, n) { return '<div class="dwn"><b>' + (con()[n] === 'S' ? 'Set' : 'Run') + '</b><span class="fan">' + (con()[n] === 'S' ? X.asSet(q) : X.asRun(q)).c.map(function (x) { return pc(x, 'm'); }).join('') + '</span></div>'; }).join('') + '<p style="font-size:calc(15px*var(--f));color:var(--mut);margin:12px 0 0">' + (last7() ? 'That’s all your cards, so this ends the game!' : 'Once you’re down you can add more cards to any set or run, but you can’t say “May I?” this round.') + '</p><button class="btn" data-a="downok">Lay down</button><button class="btn pl" data-a="choose">Select other cards</button>'); return; }
    if (a === 'downok') { closeSheet(); return moveSh({ t: 'down', m: tapSh.m }); }
  }
  function rulesSh() {
    var q = function (s) { return s.split(' ').map(function (x) { return x === '*' ? 52 : 'shdc'.indexOf(x[x.length - 1]) * 13 + RK.indexOf(x.slice(0, -1)); }); }, ex = function (s, t) { return '<div class="dwn"><span class="fan">' + q(s).map(function (x) { return pc(x, 'm'); }).join('') + '</span><div>' + t + '</div></div>'; };
    sheet('rules', head('Shanghai rules') + '<p>Seven rounds. In each one you lay down certain sets and runs, then get rid of your cards. The <b>lowest</b> total wins.</p>' + ex('7s 7h 7d', '<b>Set:</b> 3 or more of the same number') + ex('4h 5h 6h 7h', '<b>Run:</b> 4 or more in a row, same suit') + ex('Js Qs * As', '<b>Jokers</b> can be any card. At least half of each set or run must be real cards.') +
      '<h3 style="font-size:calc(23px*var(--f));margin:16px 0 6px">The rounds</h3><table>' + X.CON.map(function (_, k) { return '<tr><td>Round ' + (k + 1) + '</td><td>' + conText(k) + '</td><td style="text-align:right">' + X.DEAL[k] + ' cards</td></tr>'; }).join('') + '</table><p style="margin-top:12px">In round 7 you can only lay down when every card in your hand fits in your 3 runs. That ends the game, and everyone else counts all their cards.</p><p><b>Your turn:</b> take the top card from the deck or the discard pile. Then throw one card away. If you picked up a discard by accident, put it back and choose again.</p><p><b>Laying down:</b> once you have everything the round asks for, lay it all down on your turn. Drag cards to put your hand in any order, or into the boxes for sets and runs to set them aside. After that you can add cards to any set or run on the table, yours or anyone’s.</p><p><b>Taking a joker:</b> once you’re down, you can take a joker out of any run on the table by playing the real card it stands for. The joker must go straight back onto a set or run. It can even move to the end of the same run.</p>' +
      '<p><b>May I?</b> Want the discard when it isn’t your turn? Say “May I?” The player whose turn it is answers. If they say no, they take it themselves. If they say yes, you get it plus 2 extra cards from the deck, and they can choose the deck or the next discard. You can do this twice each round, until you lay down. If two people ask, the first one to ask is answered first.</p><p><b>The end of a round:</b> when someone has no cards left. Every turn ends by throwing a card away or by playing your very last card on the table. You can’t throw your last card away, so you can’t add cards if that leaves you with one that fits nowhere. Everyone else adds up the cards in their hand.</p><table><tr><td>2 to 9</td><td style="text-align:right">5 points</td></tr><tr><td>10, jack, queen, king</td><td style="text-align:right">10 points</td></tr><tr><td>Ace (high or low)</td><td style="text-align:right">25 points</td></tr><tr><td>Joker</td><td style="text-align:right">50 points</td></tr></table><p style="margin-top:12px">Two decks with jokers, or three decks for five or six players.</p><button class="btn" data-a="tut" data-g="shanghai">Show me with the tutorial</button>');
  }
  function qc(s) { return s === '*' ? 52 : 'shdc'.indexOf(s[s.length - 1]) * 13 + RK.indexOf(s.slice(0, -1)); }
  var SSTEPS = [
    { t: 'Shanghai has 7 rounds. In each one you collect certain <b>sets</b> and <b>runs</b>. The lowest total wins.', next: 1 },
    { t: 'A <b>set</b> is 3 or more of the same number. A <b>run</b> is 4 or more in a row in one suit. Round 1 needs <b>two sets</b>.', next: 1 },
    { t: 'You already have three kings and two 7s! A turn starts with a new card: tap the <b>deck</b>.', ok: function (a) { return a.t === 'deck'; }, glow: ['deck'] },
    { t: 'That queen doesn’t help. Every turn ends by throwing a card away: tap the <b>queen</b>, then the <b>discard pile</b>.', ok: function (a) { return a.t === 'toss' && a.c === qc('Qc'); }, glow: ['h' + (39 + 11), 'disc'] },
    { t: 'Now it’s my turn, dear…', bots: [[1, { t: 'deck' }], [1, { t: 'go' }], [1, { t: 'toss', c: 6 }]] },
    { t: 'I threw away a 7, and you need one! It’s Grandpa’s turn, but you can still ask. Tap <b>May I?</b>', ok: function (a) { return a.t === 'may'; }, glow: ['disc'], msg: 1 },
    { t: 'Yes, you may! You get the 7 plus <b>2 extra cards</b>. You can ask twice each round.', bots: [[2, { t: 'deck' }], [2, { t: 'go' }], [2, { t: 'deck' }], [2, { t: 'toss', c: 35 }]], hold: 2200 },
    { t: 'Your turn again. Tap the <b>deck</b>.', ok: function (a) { return a.t === 'deck'; }, glow: ['deck'] },
    { t: 'You have two sets: kings and 7s! Tap <b>Lay down</b>.', ok: function (a) { return a.t === 'down'; }, glow: [], msg: 1 },
    { t: 'Now you can add cards to anything on the table. Tap your last <b>king</b>, then the <b>set of kings</b>.', ok: function (a) { return a.t === 'lay' && X.rank(a.c) === 12 && !X.joker(a.c); }, glow: function () { return tutLay(function (c) { return !X.joker(c) && X.rank(c) === 12; }); } },
    { t: 'A <b>joker</b> can be any card! Tap it, then tap a <b>set</b>.', ok: function (a) { return a.t === 'lay' && X.joker(a.c); }, glow: function () { return tutLay(X.joker); } },
    { t: 'Cards left in your hand count against you, so get rid of them fast. Tap <b>any card</b>, then the <b>discard pile</b>.', ok: function (a) { return a.t === 'toss'; }, glow: ['disc'] },
    { t: 'The round ends when someone has no cards left. Everyone else adds up their hand: 2 to 9 count 5, 10 to king count 10, aces 25, and jokers 50.', next: 1 },
    { t: 'You’re ready! I play an easy game, but Grandpa has been at this for years.', next: 1, last: 1 }
  ];
  function tutLay(f) { var c = T.hands[0].filter(f)[0], o = c === undefined ? [] : ['h' + c]; T.melds.forEach(function (m, k) { if (c !== undefined && X.fits(m, c)) o.push('m' + k); }); return o; }
  function tutShState() {
    var S = X.lobby('TUTR.s', me.k, me.name); S.seats.push({ k: 'gma', name: 'Grandma', ai: 'easy' }, { k: 'gpa', name: 'Grandpa', ai: 'hard' }); S = X.start(S); S.tut = 1; S.turn = S.first = 0; S.buys = [0, 2, 2]; S.last = {};
    S.hands = ['Kh Ks Kd 7c 7h 4s 5s 9d 2c', '7s 3s 8c 10h Ah 6c 9s 4d Qd', '10d 5c 8h Jd 3c 9h As 6h Qs'].map(function (h) { return h.split(' ').map(qc); }); S.disc = [qc('8d')];
    S.deck = '9c 5h 10s 6s Ac Kc 2d 3h * 4h Qc'.split(' ').map(qc); return S;
  }

  // ---------------------------------------------------------------- results
  function holeSheet(first) {
    var S = T, i = mySeat(), done = S.phase === 'done', ord = S.seats.map(function (_, j) { return j; }).sort(function (a, b) { return G.total(S, a) - G.total(S, b); }), best = G.total(S, ord[0]), champs = ord.filter(function (j) { return G.total(S, j) === best; });
    var wait = S.seats.filter(function (s, j) { return !G.isAI(S, j) && !S.ready[j] && j !== i; }), keep = $('sh-hole') ? $('sh-hole').scrollTop : 0;
    var h = done ? '<div style="text-align:center">' + (PUB ? '<div class="duo">' : '') + av(S.seats[champs[0]].k, 118).replace('class="av"', 'class="av" id="champ"') + (PUB ? '<img class="chant" alt="" src="' + ant(gid(S)) + '"></div>' : '') + '<h2 style="margin:8px 0 4px">' + (champs.length > 1 ? 'It’s a tie!' : S.seats[champs[0]].k === me.k ? 'You win!' : esc(S.seats[champs[0]].name) + ' wins!') + '</h2><p style="color:var(--mut)">Final scores after ' + nOf(S) + ' ' + cfg().unit.toLowerCase() + 's. Lowest wins.</p></div>' : '<h2>' + cfg().unit + ' ' + S.hole + ' results</h2>';
    if (isSh(S)) h += ord.map(function (j) {
      var H = handOf(S, j);
      var say = '<small>' + (S.out === j ? 'Went out!' : H.length + (H.length > 1 ? ' cards left' : ' card left')) + '</small>';
      return '<div class="res shr' + (done && champs.indexOf(j) >= 0 ? ' win' : '') + '">' + av(S.seats[j].k) + '<div class="nm">' + esc(S.seats[j].name) + say + '</div><div class="pt">+' + S.scores[j][S.hole - 1] + '<small>this round</small></div><div class="pt">' + G.total(S, j) + '<small>total</small></div>' + (H.length ? '<div class="had" style="--n:' + Math.max(1, H.length - 1) + '"><span class="fan">' + H.map(function (x) { return pc(x, 'm'); }).join('') + '</span></div>' : '') + '</div>';
    }).join('');
    else h += ord.map(function (j) { var r = G.score(S.hands[j]), pt = S.scores[j][S.hole - 1]; return '<div class="res' + (done && champs.indexOf(j) >= 0 ? ' win' : '') + '">' + av(S.seats[j].k) + '<div class="nm">' + esc(S.seats[j].name) + '<small>' + (r.bonus ? 'Bonus ' + num(r.bonus) + '!' : r.cols.length ? r.cols.length + (r.cols.length > 1 ? ' pairs' : ' pair') : 'No pairs') + '</small></div><div class="grid">' + S.hands[j].map(function (v, p) { return mc(v, r.cols.indexOf(p % 4) >= 0 ? 'pair' : ''); }).join('') + '</div><div class="pt">' + num(pt) + '<small>this hole</small></div><div class="pt">' + num(G.total(S, j)) + '<small>total</small></div></div>'; }).join('');
    if (done && S.len) h += '<button class="btn" data-a="again">Play all 9 holes</button><button class="btn sec" data-a="withf">Play with a friend</button><button class="btn sec" data-a="card9">Scorecard</button><button class="btn pl" data-a="home">Home</button>';
    else if (done) h += '<button class="btn" data-a="again">Play again</button><button class="btn sec" data-a="card9">Scorecard</button><button class="btn sec" data-a="sharer">Share the result</button><button class="btn pl" data-a="wins">Win totals</button><button class="btn pl" data-a="home">Home</button>';
    else h += S.ready[i] ? '<button class="btn" disabled>Waiting for ' + esc(list(wait)) + '…</button>' + (wait.length && missing().length ? '<button class="btn sec" data-a="coverall">Go on without them for now</button>' : '') : '<button class="btn" data-a="ready">' + (S.hole === nOf(S) - 1 ? 'Last ' : 'Next ') + cfg().unit.toLowerCase() + '</button>';
    if (!done) h += '<button class="btn pl" data-a="card9">Scorecard</button>';
    var sh = $('sh-hole'); sheet('hole', h, true); if (sh) sh.scrollTop = keep;
    if (first) { if (done) { sfx('win'); if (S.seats[champs[0]].ai !== 'hard' || champs.indexOf(i) >= 0) confetti(champs.indexOf(i) >= 0 ? 160 : 70); } else if (S.scores[i] && S.scores[i][S.hole - 1] <= 0) { sfx('cup'); confetti(60); } }
  }
  function scorecard() {
    var S = T, h = '<table><tr><th>' + cfg().unit + '</th>' + S.seats.map(function (s) { return '<th>' + av(s.k) + '</th>'; }).join('') + '</tr>'; for (var k = 0; k < nOf(S); k++) h += '<tr><td>' + (k + 1) + (isSh(S) ? '<small style="display:block;font-size:calc(13px*var(--f));color:var(--mut)">' + conText(k) + '</small>' : '') + '</td>' + S.scores.map(function (a) { return '<td>' + (k < a.length ? num(a[k]) : '') + '</td>'; }).join('') + '</tr>';
    h += '<tr class="tot"><td>Total</td>' + S.seats.map(function (_, j) { return '<td>' + num(G.total(S, j)) + '</td>'; }).join('') + '</tr></table>'; sheet('card', head('Scorecard') + h);
  }
  function pauseSheet() { sheet('pause', '<div style="text-align:center"><h2>Game paused</h2><p>' + (T.meta.pause.by && T.meta.pause.by !== me.name ? esc(T.meta.pause.by) + ' paused the game. ' : '') + 'Take your time. The game is saved, so you can even close the app and come back another day.</p></div><button class="btn" data-a="unpause">Keep playing</button><button class="btn pl" data-a="home">Home</button>', true); }
  function shareText() { var S = T, o = S.seats.map(function (s, j) { return [G.total(S, j), s.name]; }).sort(function (a, b) { return a[0] - b[0]; }), tie = o.length > 1 && o[0][0] === o[1][0]; return (isSh(S) ? '🃏 Shanghai: ' : '⛳️ Golf: ') + (tie ? 'it’s a tie!' : o[0][1] + ' wins!') + '\n' + o.map(function (x, n) { return (n + 1) + '. ' + x[1] + ' ' + num(x[0]); }).join('\n'); }
  // text only: on an iPhone a link always opens Safari, which has its own separate saves, never the Home Screen app
  // one invite for everybody: the code for those who have the app, and a link for those who don't. The link lets them pick a name and brings them to this table
  function invite() {
    var x = inviteText(cfg().name, room());
    if (navigator.share) navigator.share({ text: x }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(x).then(function () { toast('Copied. Paste it into a message.'); });
  }
  function inviteText(name, code) {
    return I18N.t('Come play ' + name + ' with me! Already have HC Games on your Home Screen? Open it, tap “Join with a code” and enter ' + code + '.') + '\n\n' + I18N.t('Don’t have the web app yet? Play here:') + '\n\nhttps://tinyschemes.com/hartfordcitygames/?t=' + code;
  }
  function shareResult() { var t = shareText(); if (navigator.share) navigator.share({ text: I18N.t(t) }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(I18N.t(t)).then(function () { toast('Copied. Paste it into a message.'); }); }
  function confetti(n) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var c = $('fx'), x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, C = ['#f0447a', '#ffc93c', '#3d9bdc', '#4fc47a', '#fff', '#b48be0'], P = []; for (var i = 0; i < n; i++) P.push({ x: Math.random() * W, y: -Math.random() * H * .5, v: 2.5 + Math.random() * 3, s: 5 + Math.random() * 7, r: Math.random() * 6, w: Math.random() * 6, c: C[i % 6] });
    var t0 = 0; (function f(t) { t0 = t0 || t; x.clearRect(0, 0, W, H); var live = 0; P.forEach(function (p) { p.y += p.v; p.r += .1; p.x += Math.sin(p.r + p.w); if (p.y < H) live++; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2 * Math.abs(Math.cos(p.r)) + 1); x.restore(); }); if (live && t - t0 < 7000) requestAnimationFrame(f); else x.clearRect(0, 0, W, H); })(performance.now());
  }

  // ---------------------------------------------------------------- settings, rules, install
  function host() { return isSh(T) && !T.tut && mySeat() === 0; }
  function mayRow() {
    var at = isSh(T) && !T.tut; if (view !== 'home' && !at) return ''; var v = at ? waitS(T) : get('mayi', 5);
    if (at && !host()) return '<div class="row"><span>Time to say “May I?”<small>' + esc(T.seats[0].name) + ' can change this</small></span><em>' + v + ' seconds</em></div>';
    return '<div class="row"><span>Time to say “May I?”<small>Seconds</small></span><div class="tabs sec3">' + [5, 10, 15].map(function (s) { return '<button data-a="wait" data-s="' + s + '" class="' + (v === s ? 'on' : '') + '">' + s + '</button>'; }).join('') + '</div></div>';
  }
  // Settings: what everybody needs is always open, the rest folds. At a table only that game's group is there, already open
  var folds = {};
  function fold(k, t, html, open) { return '<button class="row fold" data-a="fold" data-k="' + k + '" aria-expanded="' + !!open + '"><span>' + t + '</span><em class="' + (open ? 'op' : '') + '">›</em></button>' + (open ? '<div class="fld">' + html + '</div>' : ''); }
  function toggle(a, t, sub, on) { return '<button class="row" data-a="' + a + '" role="switch" aria-checked="' + !!on + '"><span>' + t + '<small>' + sub + '</small></span><i class="tg' + (on ? ' on' : '') + '"></i></button>'; }
  function gameRows(g) {
    return (T && T.tut ? '' : '<button class="row" data-a="rules" data-g="' + g + '"><span>Rules</span><em>›</em></button><button class="row" data-a="tut" data-g="' + g + '"><span>Tutorial</span><em>›</em></button>') +
      (g !== 'shanghai' ? '' : toggle('boxes', 'Boxes for sets and runs', 'Off leaves more room on the table', get('boxes', true)) + toggle('hints', 'Hints', 'Tells you when you can lay down', get('hints', true)) + mayRow());
  }
  function settings() {
    var at = T && view !== 'home' ? gid(T) : '';
    var who = FAM[me.k] ? '' : '<button class="row" data-a="name"><span>Your player<small>Name and picture</small></span><em>' + esc(me.name) + ' ›</em></button>';
    var pro = PUB && !at && !IOS, mine1 = pro ? '<button class="prof" data-a="name"><span class="pw">' + av(me.k, 104) + '<i><svg viewBox="0 0 24 24" width="17" height="17" fill="#fff" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg></i></span><b translate="no">' + esc(me.name) + '</b><small>Change nickname and picture</small></button>' : '';
    var acc = saved ? '<button class="row" data-a="acct"><span>Your account<small class="nt">' + esc(saved) + '</small></span><em>›</em></button>' : canMail ? '<button class="row" data-a="save"><span>' + (PUB ? 'Save account or log in' : 'Save your account') + '<small>Keep your wins, play on any device</small></span><em>›</em></button>' + (PUB || T && view !== 'home' ? '' : '<button class="row" data-a="login"><span>Have an account? Log in</span><em>›</em></button>') : '';
    sheet('set', head(pro ? 'Profile' : 'Settings') + (pro ? mine1 + acc + rateRows() + '<h3 class="hidh">Settings</h3>' : '') + (isSh(T) && view === 'table' && !T.tut ? '<div class="now"><b>Round ' + T.hole + ' of 7</b><button class="btn sec" data-a="card9">Scorecard</button><button class="btn sec" data-a="pause">Pause</button></div>' : '') + '<div class="row cr1"><span>Sound effects<small>Off when your phone is on silent</small></span></div><div class="tabs vols">' + ['Off', 'Low', 'Medium', 'High'].map(function (n, k) { return '<button data-a="snd" data-k="' + k + '" class="' + (k === vol ? 'on' : '') + '">' + n + '</button>'; }).join('') + '</div>' +
      '<div class="row"><span>Text size</span><div class="tabs sec3 sz">' + [0, 1, 2].map(function (z) { return '<button data-a="size" data-k="' + z + '" class="' + (get('size', 0) === z ? 'on' : '') + '">A</button>'; }).join('') + '</div></div>' +
      (IOS || I18N.HAS.length < 2 ? '' : '<div class="row lgs"><span>Language</span><div class="tabs" translate="no">' + I18N.HAS.map(function (l) { return '<button data-a="lang" data-k="' + l + '" lang="' + l + '" class="' + (I18N.lang === l ? 'on' : '') + '">' + I18N.ALL[l] + '</button>'; }).join('') + '</div></div>') +
      (pro || IOS && !at ? '' : who + acc) +
      (pro ? '' : fold('look', 'Table and cards', '<div class="row cr1"><span>Table color</span><em>' + COLS[curCol()][0] + '</em></div><div class="cols">' + Object.keys(COLS).map(function (k) { return '<button data-a="col" data-k="' + k + '" class="' + (k === curCol() ? 'on' : '') + '" aria-label="' + COLS[k][0] + '" style="background:' + COLS[k][1] + '"></button>'; }).join('') + '</div>' +
        '<button class="row" data-a="surfs"><span>Table design</span><em>' + SURF[curSurf()] + ' ›</em></button>' +
        '<button class="row" data-a="backs"><span>Card design</span><em>' + BACKS[curBack()] + ' ›</em></button>', folds.look)) +
      ['golf', 'shanghai'].filter(function (g) { return !pro && (!at || g === at); }).map(function (g) { return fold(g + (at ? '!' : ''), CFG[g].name, gameRows(g), at ? !folds[g + '!'] : folds[g]); }).join('') +
      (at || PUB ? '' : toggle('beta', 'Beta games', 'Try games we’re still working on', get('beta', false))) +
      (SA ? '' : '<button class="row" data-a="inst"><span>Add to Home Screen</span><em>›</em></button>') +
      (T && view === 'table' && !T.tut ? '<button class="row" data-a="home"><span>Leave the table</span><em>Game is saved ›</em></button>' : '') +
      (pro && Object.keys(get('hid', {})).length ? '<button class="row" data-a="people"><span>Hidden players</span><em>›</em></button>' : '') +
      (canMail ? '<button class="row" data-a="fb"><span>Send feedback<small>A problem, an idea, a question</small></span><em>›</em></button>' : '') +
      '<div class="row"><span>Version</span><em>v' + VERSION + '</em></div>' + (APP ? '' : '<button class="btn sec" data-a="upd" id="upd">Check for updates</button>'));
  }
  // Tram Dash (beta): its own page, shown over the app. It races over our own server only, which is the referee
  var races = {}, parties = {}, PN = { xw: 'Crossword', stack: 'Sachertorte Stack', says: 'Ankeruhr Says', spot: 'Spot the Difference', cafe: 'Café Spies', flap: 'Wing by Wing', harbor: 'Harbor & Hearth', lane: 'Lemonade Lane', lane1: 'Lemonade Lane (the old one)', doodle: 'Doodle Post', sol: 'Double Solitaire' }, PZ = __PUZ__;
  function betaOpen(g, code) { if (g === 'tram') return tramOpen(code); tramOpen(code, g); }
  PN.splash = 'Splash Brigade';
  function warm() { var c = navigator.connection; if (!PUB || APP || !navigator.serviceWorker || !navigator.serviceWorker.controller || c && c.saveData) return; ['party', 'tram'].forEach(function (d) { fetch('/app/' + d + '/?embed=1&v=' + VERSION).catch(function () {}); }); }
  setTimeout(warm, 5000);
  function gameArt(g) { var i = document.querySelector('#betat .tile' + (g ? '[data-g="' + g + '"]' : '[data-a=tram]') + ' img'); return i ? '<img alt="" src="' + i.getAttribute('src') + '">' : ''; }
  function tramOpen(code, g, make) { // make: a new table with this code
    var loc = IOS && IOS.local && (tramOpen.alone || code && IOS.local.has(code)); window.TRAM = { local: loc ? IOS.local.open : null, alone: !!tramOpen.alone, friends: !!tramOpen.friends, learn: !!tramOpen.learn, g: g || '', k: me.k, name: me.name, a: look(me.k), snd: vol > 0, f: APP ? 1 : 0, srv: Srv.url, room: code || '', make: make ? 1 : 0, v: ART, lang: I18N.lang, edge: function (v) { tramE = v; tramOpen.said = 1; edgeOn(); } }; tramE = 1; tramOpen.said = 0;
    var o = $('tram'); setTimeout(native, 0); o.innerHTML = '<div class="opn"><button class="bkb" data-a="closeg" aria-label="Back">' + BACK_I + '</button>' + gameArt(g) + '<b>Connecting…</b></div><iframe title="' + (PN[g] || 'Tram Dash') + '" allow="autoplay; web-share; clipboard-write" src="/hartfordcitygames/' + (g ? 'party' : 'tram') + '/?embed=1&v=' + VERSION + '"></iframe>'; o.classList.remove('hid'); comeIn('tram', 'rise');
    // over the game until it is there, so there is always a way back. If it can't be loaded, say so instead of leaving an empty page
    var f = o.lastChild; f.onload = function () { if (!tramOpen.said) { tramE = 0; edgeOn(); } var d = null, w = o.querySelector('.opn'); if (w) { w.classList.add('gone'); setTimeout(function () { w.remove(); }, 200); } try { d = f.contentDocument.querySelector('#panel,#closeg'); f.contentWindow.focus(); } catch (e) {} if (!d) { closeGame(); toast('No connection. Try again.', 3500); } };
  }
  PN.cake = 'Cake Parade';
  PN.lid = 'Lidlocked';
  PN.hatch = 'Hatch Night';
  PN.crumb = 'Crumb of Truth';
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.target.id === 'hcode' || e.target.id === 'cin')) codeJoin(e.target.id); });
  addEventListener('message', function (e) { if (e.origin === location.origin && e.data === 'player' && PUB) nameSheet(); if (e.origin === location.origin && e.data === 'closeGame') closeGame(); var d = e.origin === location.origin && PUB && e.data; if (d && d.met) meet(d.met); if (d && d.who) whoSheet(d.who); if (d && d.go) going(d.go); if (d && d.turns) tell({ kind: 'turns' }); if (d && d.done) tell(Object.assign({ kind: 'result' }, d.done)); });
  PN.moth = 'Moth Ahoy';
  PN.heist = 'Picnic Heist';
  PN.nertz = 'Nertz';
  if (PUB) PN.crawl = 'Crawly Sixes';
  function closeGame() { $('tram').classList.add('hid'); $('tram').innerHTML = ''; appTell(); if (PUB) { rateLeft(); setTimeout(getPals, 1500); } if (view === 'home') { drawHome(); comeIn('home', 'bwd'); } else native(); }
  var BACKS = { family: 'Family', egypt: 'Egypt', throwback: 'Throwback', mom: 'Mom', petra: 'Petra', classic: 'Classic', corn: 'Corn', christmas: 'Christmas', photo: 'Your photo' }; if (PUB) BACKS = { tiny: 'Ants', classic: 'Classic', corn: 'Corn', christmas: 'Christmas', photo: 'Your photo' };
  function backs() {
    var b = curBack(), ph = get('photo', ''); sheet('backs', head('Card design') + '<div class="bk">' + Object.keys(BACKS).map(function (k) { return k === 'photo' && !ph ? '<button data-a="pick"><span class="plus">+</span>Your photo</button>' : '<button data-a="back" data-k="' + k + '" class="' + (k === b ? 'on' : '') + '"><img alt="" src="' + backUrl(k) + '">' + BACKS[k] + '</button>'; }).join('') + '</div>' +
      (ph ? '<button class="btn sec" data-a="pick">Choose a different photo</button><button class="btn pl" data-a="unphoto">Remove my photo</button>' : '') + '<p style="font-size:calc(15px*var(--f));color:var(--mut);margin:14px 0 0">Your photo stays on this phone. Only you see it.</p>');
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
  // the public app lets people look around and play first. It asks who they are when they sit down with others
  function sitDown(f, label) { if (!PUB || get('picked', 0)) return f(); nameSheet.go = label; nameSheet(true); nameSheet.go = ''; nameSheet.then = f; }
  function nameSheet(first) {
    nameSheet.then = null; first = first === true;
    var a = me.a || PUB && FPET[me.k] || petOf(me.k); nameSheet.a = nameSheet.was = a; nameSheet.first = !!first; put('picked', 1);
    if (PUB) return antSheet(first);
    sheet('name', head(first ? 'Pick your player' : 'Your player', 1) + '<div class="pets">' + PETS.concat(TINYS[a] ? Object.keys(TINYS) : Ants.is(a) ? [a] : []).map(function (p) { return '<button data-a="pet" data-k="' + p + '" class="' + (p === a ? 'on' : '') + '" aria-label="' + (Ants.is(p) ? 'Your player' : TINYS[p] || p[0].toUpperCase() + p.slice(1)) + '" aria-pressed="' + (p === a) + '">' + av(p) + '</button>'; }).join('') + '</div><label class="lab" for="gname">Your name</label><input id="gname" maxlength="12" autocomplete="off" value="' + esc(me.name) + '"><button class="btn" data-a="namego">' + (first ? want || PUB ? 'Join the table' : 'Let’s play' : 'Save') + '</button>' + (first && canMail ? '<button class="btn pl" data-a="login">Have an account? Log in</button>' : '<button class="btn pl" data-a="namernd">Surprise me with a name</button>'));
  }
  // the public app: everybody makes their own ant. Take a ready one and go, or change it part by part. The picture at the top shows it all the time
  var ATAB = [['Ants'], ['Color', 0], ['Background', 1], ['Hat', 2], ['Face', 3], ['In hand', 4]];
  function antSheet(first) {
    antSheet.t = 0; // Save stands at the top beside the ✕, where nothing can push it off the screen. Before joining a table, the way on is the big button at the bottom
    sheet('name', (first ? head('Pick your player', 1) : '<div class="top"><h2>Your player</h2><button class="dnb sv" data-a="namego"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4.500 12.500l5 5L19.500 7" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></svg>Save</button><button class="cl" data-a="close" aria-label="Close">✕</button></div>') + '<div class="mk"><div class="mkp"><img alt="" id="antp" src="' + img(nameSheet.a) + '"><button data-a="antrnd" aria-label="Surprise me"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="#fff"/><g fill="#d62e67"><circle cx="8" cy="8" r="1.9"/><circle cx="16" cy="8" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="8" cy="16" r="1.9"/><circle cx="16" cy="16" r="1.9"/></g></svg></button></div>' +
      '<div class="mkn"><label class="lab" for="gname">Nickname</label><input id="gname" maxlength="12" autocomplete="off" value="' + esc(me.name) + '">' + (first && canMail ? '<button data-a="login">Have an account? Log in</button>' : '<button data-a="namernd">Another one</button>') + '</div></div><div id="antt"></div><div id="antg"></div>' + (first ? '<button class="btn" data-a="namego">' + (nameSheet.go || 'Join the table') + '</button>' : ''));
    antDraw();
  }
  function antDraw() {
    var a = nameSheet.a, w = nameSheet.was, t = antSheet.t, q = Ants.parts(a), i = ATAB[t][1], one = function (act, k, on, label, inner, c) { return '<button data-a="' + act + '" data-k="' + k + '" class="' + (c ? 'sw' : '') + (on ? ' on' : '') + '"' + (c ? ' style="background:' + c + '"' : '') + ' aria-label="' + label + '" aria-pressed="' + on + '">' + inner + '</button>'; };
    if ($('antp').getAttribute('src') !== img(a)) { $('antp').src = img(a); $('antp').classList.remove('hop'); void $('antp').offsetWidth; $('antp').classList.add('hop'); }
    paint($('antt'), '<div class="tabs">' + ATAB.map(function (x, n) { return '<button data-a="antt" data-k="' + n + '" class="' + (n === t ? 'on' : '') + '" aria-pressed="' + (n === t) + '">' + x[0] + '</button>'; }).join('') + '</div>');
    paint($('antg'), '<div class="pets">' + (t ? Ants.PARTS[i].map(function (P, n) {
      var r = q.slice(); r[i] = n; return one('antpart', n, Ants.is(a) && q[i] === n, P[0], i < 2 ? '' : '<img class="av" alt="" src="' + Ants.url(Ants.key(r)) + '">', i < 2 ? P[1] : '');
    }).join('') : (Ants.READY.some(function (r) { return r[1] === w; }) ? [] : [['The one you have', w]]).concat(Ants.READY).map(function (r) { return one('pet', r[1], r[1] === a, r[0], '<img class="av" alt="" src="' + img(r[1]) + '">'); }).join('')) + '</div>');
  }
  function antPart(n) { var q = Ants.parts(nameSheet.a); q[ATAB[antSheet.t][1]] = n; nameSheet.a = Ants.key(q); antDraw(); }
  function pet(b) { nameSheet.a = b.dataset.k; if (PUB) return antDraw(); document.querySelectorAll('.pets button').forEach(function (e) { e.classList.toggle('on', e === b); e.setAttribute('aria-pressed', e === b); }); }
  function rename(n) {
    me.name = n; me.a = nameSheet.a; if (LINK) put('pubme', { name: n, a: me.a }); else put('me', me); closeSheet(); if (saved && !LINK) Srv.ask('profile', { name: n, pet: me.a }).catch(function () {}); if (view === 'home') { drawHome(); if (nameSheet.first) first(); if (window.TRAM && $('tram').lastChild && !$('tram').classList.contains('hid')) { TRAM.name = n; TRAM.a = look(me.k); $('tram').lastChild.contentWindow.postMessage('me', location.origin); } return; }
    if (T && T.phase === 'lobby') edit(function (S) { var s = S.seats[mySeat()]; if (!s) return false; s.name = n; s.a = me.a; names(S); }); else if (T) { draw(); toast('The others see your changes from your next game', 3200); }
  }
  function r4(n, vals, txt) { return '<div class="rule"><div class="grid" style="--n:' + n + '">' + vals.map(function (v) { return mc(v); }).join('') + '</div><div>' + txt + '</div></div>'; }
  function rules() {
    sheet('rules', head('Golf rules') + '<p>' + (T && T.len ? 'Your first game has three holes, later ones have nine.' : 'Nine holes.') + ' The <b>lowest</b> total score wins, just like real golf.</p><p><b>To start,</b> everyone gets 8 hidden cards in two rows of four and turns over any two.</p><p><b>On your turn,</b> take the top card from the deck or the discard pile:</p><p>• Swap it with any of your 8 cards, hidden or showing. The old card goes on the discard pile.<br>• If it came from the deck, you can throw it away instead and turn over one hidden card. With only one hidden card left, you may keep it hidden.</p><p><b>The end:</b> when someone has all 8 cards showing, everyone else gets one last turn. Then all cards are turned over and counted.</p><h3 style="font-size:calc(23px*var(--f));margin:16px 0 4px">Scoring</h3>' +
      r4(2, [3, 9, 6, 0], '<b>Every card counts its number.</b> This is 18.') + r4(1, [8, 8], '<b>Pair in a column: 0.</b> Two matching cards, one above the other, cancel out.') + r4(2, [8, 8, 8, 8], '<b>Two matching pairs of the same number: −10</b> bonus. Three pairs: −15. Four pairs: −20.') + r4(1, [-5], '<b>Hole-in-one: −5.</b> The best card. There are only four, and a pair of them does not cancel: it counts −10.') + r4(2, [-5, -5, -5, -5], '<b>All four holes-in-one,</b> stacked in two columns: −30.') +
      '<p style="margin-top:12px">The deck has 108 cards: eight of each number from 0 to 12, plus the four holes-in-one.</p><button class="btn" data-a="tut" data-g="golf">Show me with the tutorial</button>');
  }
  function barPic(v) { // a little drawing of Safari's bar with the right button ringed
    var ring = function (x) { return '<circle cx="' + x + '" cy="24" r="17" fill="none" stroke="#f0447a" stroke-width="4"/>'; }, ln = function (x) { return '<path d="M' + (x - 7) + ' 18.5h14M' + (x - 7) + ' 24h14M' + (x - 7) + ' 29.5h14" stroke="#27343b" stroke-width="2.4" stroke-linecap="round"/>'; };
    return '<svg class="sbar" viewBox="0 0 320 48" role="img" aria-label="Safari address bar"><rect x="1" y="1" width="318" height="46" rx="23" fill="#dfe5e9"/><circle cx="24" cy="24" r="18" fill="#fff"/><path d="M27 17l-7 7 7 7" fill="none" stroke="#27343b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="50" y="5" width="220" height="38" rx="19" fill="#fff"/><text x="165" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#27343b" font-family="Nun,sans-serif">tinyschemes.com</text><circle cx="296" cy="24" r="18" fill="#fff"/>' + ln(72) +
      (v >= 27 ? '<g fill="none" stroke="#27343b" stroke-width="2.2"><rect x="291" y="16" width="13" height="13" rx="3"/><path d="M288 20v9a3 3 0 0 0 3 3h9"/></g>' + ring(72) : '<g fill="#27343b"><circle cx="289" cy="24" r="2.3"/><circle cx="296" cy="24" r="2.3"/><circle cx="303" cy="24" r="2.3"/></g>' + ring(296)) + '</svg>';
  }
  function install(first) {
    var safari = /Safari\//.test(UA) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/.test(UA), v = +(/Version\/(\d+)/.exec(UA) || [0, 27])[1], n = 0, st = function (p, t) { n++; return '<div class="step"><div class="pic">' + p + '</div><div><b>' + n + '.</b> ' + t + '</div></div>'; }, h, menu = safari && IPHONE && v >= 26;
    if (IPHONE || IPAD) h = '<p>It gets its own icon and opens like an app. It takes a few taps:</p>' + (menu ? barPic(v) : '') +
      (menu ? (v >= 27 ? st(I.lines, 'Tap the <b>three lines</b> at the left of the address bar.') : st(I.dots, 'Tap the <b>three dots</b> at the right of the address bar.')) + st(I.share, 'Tap <b>Share</b>.') : st(I.share, 'Tap the <b>Share</b> button' + (safari ? IPAD ? ' at the top' : ' at the bottom of the screen' : ' by the web address') + '.')) +
      (v >= 26 ? st(I.down, 'Tap <b>View More</b>, if you see it.') : '') + st(I.plus, 'Scroll down and tap <b>Add to Home Screen</b>.') + (v >= 26 ? st('<i class="tg on"></i>', 'Leave <b>Open as Web App</b> switched on.') : '') + st(I.add, 'Tap <b>Add</b>. Then open Hartford City Games from your Home Screen.') +
      (menu ? '<p style="font-size:calc(15px*var(--f));color:var(--mut);margin:12px 0 0">Address bar shrunk? Tap it once to bring the buttons back. If you already see a Share button, tap that and skip to step 3.</p>' : '');
    else if (ANDR) {
      var last = function () { return st('<img alt="" src="/hartfordcitygames/img/icon-180.png?v=' + ART + '" style="width:38px;height:38px;border-radius:9px">', 'Open Hartford City Games from your Home Screen.'); }, intro = '<p>It gets its own icon and opens like an app.</p>';
      if (offer) h = intro + '<button class="btn" data-a="instgo">Install</button>';
      else if (/; wv\)|FBA[NV]|Instagram/.test(UA)) h = '<p>You’re inside another app, which can’t install games. Open this page in your browser first:</p>' + st(I.dots, 'Tap the <b>menu</b> in the corner of the screen.') + st(I.down, 'Tap <b>Open in Chrome</b> or <b>Open in browser</b>.') + st(I.plus, 'There, tap <b>Add to my Home Screen</b> again.');
      else if (/SamsungBrowser/.test(UA)) h = intro + st(I.down, 'Tap the <b>install icon</b> in the address bar and confirm. No icon? Open the <b>menu</b>, tap <b>Add page to</b> or <b>Add to</b>, then <b>Home screen</b>.') + last();
      else h = intro + st('<span class="vd">' + I.dots + '</span>', 'Tap the <b>three dots</b> next to the address bar.') + st(I.plus, 'Tap <b>Add to Home screen</b> or <b>Install</b>.') + st(I.down, 'If it asks, choose <b>Install</b>, not <b>Create shortcut</b>.') + last();
    }
    else h = '<p>On an iPhone, open this page in Safari, tap the three lines at the left of the address bar, then <b>Share</b>, then <b>Add to Home Screen</b>.</p><p>On Android, open the browser menu and tap <b>Add to Home screen</b> or <b>Install</b>.</p>';
    put('instSeen', 1); carry(true); sheet('inst', '<div class="top">' + (first ? '' : BKB) + '<img alt="" src="/hartfordcitygames/img/icon-180.png?v=' + ART + '" style="width:62px;height:62px;border-radius:15px"><h2 style="font-size:26px">Put Hartford City Games on your Home Screen</h2>' + (first ? '<button class="dnb" data-a="close">Later</button>' : '') + '</div>' + h, first);
  }
  // Home Screen apps start with empty storage, so while the install steps are open the address carries a guest's name and animal
  function carry(on) { if (FAM[me.k] || SA || ANDR) return; // on Android the app shares the browser's storage, and needs the manifest
    var m = document.querySelector('link[rel=manifest]'); if (on && m) m.remove(); try { history.replaceState(null, '', on ? '/hartfordcitygames/?p=' + encodeURIComponent(me.k + '.' + me.name) + (me.a ? '&a=' + me.a : '') + (PUB && !newcomer() ? '&b=1' : '') : '/hartfordcitygames/'); } catch (e) {}
    if (on && Srv.ready()) Srv.ask('pass').then(function (r) { if (sheetId === 'inst') history.replaceState(null, '', location.pathname + location.search + '&h=' + r.pass); }).catch(function () {}); } // the pass makes it the same player there, not a stranger with the same name
  function newer(a, b) { var x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (var i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; }
  function check(manual) {
    if (APP || IOS) return; // updates come with the app
    if (manual) $('upd').textContent = 'Checking…';
    fetch('/hartfordcitygames/version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!newer(j.version, VERSION)) { if (manual && $('upd')) $('upd').textContent = 'You have the latest version ✓'; return; }
      if (!manual && (view !== 'home' || sheetId || get('tried', '') === j.version)) return; put('tried', j.version); if (manual && $('upd')) $('upd').textContent = 'Updating to v' + j.version + '…'; save(); setTimeout(function () { location.replace(location.pathname + '?v=' + j.version + (want ? '&t=' + want : '') + (FAM[me.k] ? '' : '&p=' + encodeURIComponent(me.k + '.' + me.name) + (me.a ? '&a=' + me.a : ''))); }, 400);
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
    { t: 'Look out for the golden <b>hole-in-one</b> cards: they count <b>−5</b>! And two pairs of the same number earn a −10 bonus. After 9 holes, the lowest total wins.', q: 'Look out for the golden <b>hole-in-one</b> cards: they count <b>−5</b>! And two pairs of the same number earn a −10 bonus. Your first game has 3 holes, and the lowest total wins.', next: 1 },
    { t: 'You’re ready! I’m easy to beat, but watch out for Grandpa.', q: 'You’re ready! Three holes, just you and me.', next: 1, last: 1 }
  ]; // q: in somebody's first game, see quickStart()
  function steps() { return T && T.game === 'shanghai' ? SSTEPS : STEPS; }
  function startTut(g, quick) {
    g = CFG[g] ? g : gid(T); closeSheet(); leaveLobby(); if (T && !T.tut) { save(); unsit(); } if (g === 'shanghai') { ord = null; T = tutShState(); tut = { i: 0 }; show('table'); draw(); return tutStep(0); } if (T && !T.tut) { save(); unsit(); } var S = G.lobby('TUTR.x', me.k, me.name); S.seats.push({ k: 'gma', name: 'Grandma', ai: 'easy' }); S = G.start(S); S.tut = 1; S.first = S.turn = 0; S.phase = 'tee'; S.last = {}; S.held = null; S.need = 'src'; S.n = 0;
    S.hands = [[8, 3, 10, 6, 5, 12, 2, 7], [4, 9, 6, 11, 0, 7, 3, 5]]; S.up = [0, 9]; S.disc = [10]; S.deck = [4, 7, 2, 9, 6, 1, 12, 3, 5, 0, 11, 9, 1, 8];
    if (quick) S.len = 3; T = S; tut = { i: 0, q: quick }; show('table'); draw(); tutStep(0);
  }
  function tutStep(i) {
    if (!tut) return; tut.i = i; var s = steps()[i], my = tut; $('coach').classList.remove('hid'); $('coach').innerHTML = av('gma') + '<div><span>' + (my.q && s.q || s.t) + '</span><div class="f"><span>' + (i + 1) + ' of ' + steps().length + '</span>' + (s.last ? '' : '<button data-a="tutskip">Skip</button>') + (s.next ? '<button class="go" data-a="tutnext">' + (s.last ? 'Let’s play' : 'Next') + '</button>' : '') + '</div></div>';
    draw();
    var bots = s.bots || (s.gma && s.gma.map(function (a) { return [1, a]; })); if (bots) bots.forEach(function (q, n) { setTimeout(function () { if (tut !== my || tut.i !== i || !T || !T.tut) return; var S = G.act(T, q[0], q[1]); if (S) { S.tut = 1; set(S, false); } if (n === bots.length - 1) setTimeout(function () { if (tut === my) tutStep(i + 1); }, s.hold || 1000); }, 1700 + n * 1100); });
  }
  function tutGlow() { var s = steps()[tut.i], gl = typeof s.glow === 'function' ? s.glow() : s.glow; document.querySelectorAll('#table .glow').forEach(function (e) { e.classList.remove('glow'); }); (gl || []).forEach(function (r) { var e = el(r); if (e && !(r[0] === 'c' && T.phase === 'tee' && e.classList.contains('up'))) e.classList.add('glow'); }); var m = $('mid').getBoundingClientRect(), o = $('opps').getBoundingClientRect(), c = (I18N.flush(), $('coach')), hh = c.offsetHeight; if (isSh(T)) { var bt = $('tb').getBoundingClientRect().top + 4; c.style.top = bt + 'px'; $('opps').style.height = Math.max(70 * (+document.documentElement.style.getPropertyValue('--ft') || 1), hh + 10) + 'px'; fitMelds(); return; } c.style.top = Math.max(4, Math.min(o.top, m.top + (m.height - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ch')) - 24) / 2 - hh - 8)) + 'px'; }
  function tutAct(a) { var s = steps()[tut.i]; if (!s.ok) return; if (!s.ok(a)) { toast('Not yet. Follow Grandma’s tip above.'); return; } var S = G.act(T, 0, a); if (!S) return; if (S.want === 1 && a.t === 'deck') S = G.act(S, 0, { t: 'go' }); S.tut = 1; set(S, false); if (!s.until || s.until()) tutStep(tut.i + 1); }
  function endTut() { tut = null; $('opps').style.height = ''; T = null; $('coach').classList.add('hid'); }

  // ---------------------------------------------------------------- Mom's present
  function gift() {
    var g = $('gift'), s = ''; for (var i = 0; i < 26; i++) { var z = 4 + Math.random() * 7; s += '<i class="sf" style="left:' + Math.random() * 100 + '%;width:' + z + 'px;height:' + z + 'px;animation-duration:' + (6 + Math.random() * 7) + 's;animation-delay:-' + Math.random() * 12 + 's"></i>'; }
    g.innerHTML = s + '<h1>For Mom</h1><svg class="bx" data-a="unwrap" role="button" aria-label="Open the present" viewBox="0 0 200 200"><rect x="26" y="84" width="148" height="104" rx="8" fill="#fff8e9"/><rect x="16" y="58" width="168" height="36" rx="8" fill="#fff"/><path d="M88 58h24v130H88Z" fill="#f0b429"/><path d="M100 58C70 58 44 44 54 26s40 0 46 32c6-32 36-50 46-32s-16 32-46 32Z" fill="#ffc93c" stroke="#d99a10" stroke-width="4"/><circle cx="100" cy="56" r="11" fill="#f0b429"/><path d="M26 94h148v7H26Z" opacity=".08"/></svg><p>Tap the present to open it</p>'; g.classList.remove('hid');
  }
  function unwrap() { put('gift', 1); audioOn(); setTimeout(function () { sfx('win'); }, 150); confetti(170); $('gift').innerHTML = '<h1>Merry Christmas, Mom!</h1><div class="trio">' + av('anthony') + av('mom') + av('heidi') + '</div><p>Play with me and Heidi from anywhere, or practice with Grandma and Grandpa.</p><p style="font:800 calc(25px*var(--f)) Baloo;margin-top:0">Love, Anthony</p><button class="btn" data-a="ungift">Let’s play!</button>'; }

  // ---------------------------------------------------------------- taps
  document.addEventListener(tap, function (e) {
    var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; $('toast').classList.remove('on'); var a = b.dataset.a, S;
    if (/^(deck|disc|hc|keep|jkno|jkend|slot|meld|mayi|nope|unmay|unback|yesmay|nomay|laydown|downok)$/.test(a) && isSh(T)) return tapSh(a, b);
    if (a === 'deck' || a === 'disc' || a === 'card') {
      if (!T || paused()) return; S = T; var i = mySeat(), p = +b.dataset.p, mv = null;
      if (S.phase === 'tee') { if (a === 'card') mv = { t: 'flip', p: p }; } else if (S.phase === 'play' && S.turn === i) mv = S.need === 'src' ? (a === 'deck' ? { t: 'draw' } : a === 'disc' ? { t: 'take' } : null) : S.need === 'card' ? (a === 'card' ? { t: 'put', p: p } : a === 'disc' ? { t: 'toss' } : null) : a === 'card' ? { t: 'turn', p: p } : null;
      if (mv) { if (tut) tutAct(mv); else act(mv); } else if (!tut && S.phase === 'play') { if (S.turn !== i) toast('It’s ' + S.seats[S.turn].name + '’s turn'); else if (S.need === 'src') toast('Take a card from the deck or the discard pile first'); } return;
    }
    var F = {
      new: function () { put('last', b.dataset.g); newTable(b.dataset.g); }, resume: function () { resume(b.dataset.c); }, sort: function () { if (mine()) { ord = null; put('ord', null); } else put('sort', get('sort', 'set') === 'run' ? 'set' : 'run'); draw(); }, hints: function () { put('hints', !get('hints', true)); settings(); }, wait: function () { var v = +b.dataset.s; put('mayi', v); if (host()) meta(function (m) { m.wait = { s: v, ts: Math.max(Date.now(), ((m.wait || {}).ts || 0) + 1) }; }); settings(); }, home: goHome, close: function () { var go = sheetId === 'name' && nameSheet.first && (want || nameSheet.then); leave(go ? first : null); }, set: settings, rules: function () { (b.dataset.g === 'shanghai' ? rulesSh : rules)(); }, backs: backs, tut: function () { startTut(b.dataset.g); }, inst: function () { install(); }, wins: function () { wins(); }, wf: function () { wins(true); }, wc: function () { wins(false); }, wg: function () { wins(undefined, 'golf'); }, ws: function () { wins(undefined, 'shanghai'); }, name: nameSheet, pick: pick, cropok: cropOk, unphoto: function () { put('photo', null); if (get('back', '') === 'photo') put('back', 'family'); setBack(); backs(); }, namego: nameGo, pet: function () { pet(b); }, antt: function () { antSheet.t = +b.dataset.k; antDraw(); $('antg').scrollTop = 0; }, antpart: function () { antPart(+b.dataset.k); }, antrnd: function () { nameSheet.a = Ants.some(); antDraw(); }, namernd: function () { var n; do n = any(CUTE); while (n === $('gname').value); $('gname').value = n; }, upd: function () { check(true); },
      snd: function () { vol = +b.dataset.k; sound = vol > 0; put('vol', vol); if (MG) MG.gain.value = LOUD[vol]; if (sound) { audioOn(true); setTimeout(function () { sfx('pair'); }, 200); } settings(); }, back: function () { put('back', b.dataset.k); setBack(); backs(); },
      drop: function () { var o = get('g.' + b.dataset.c, null); S = o && o.S; var c = b.dataset.c, go = function () { put('hidden', get('hidden', []).concat(c).slice(-30)); if (S && humans(S).length > 1) { Net.start(me.k); T = S; cover(mySeat(), true); T = null; } put('g.' + c, null); drawHome(); }; if (!S) return go(); ask(I18N.t('Remove this game? ' + (humans(S).length > 1 ? 'The computer will play for you.' : 'It can’t be continued.')), 'Remove', go); },
      more: function () { moreSaves = true; drawHome(); }, save: saveSheet, fb: fbSheet, fbgo: fbSend, login: loginSheet, mailback: mailSheet, mailgo: mailGo, codego: codeGo, loginyes: function () { codeGo(true); }, mailsave: function () { logging = false; codeGo(); }, newguest: function () { nameSheet(true); }, acct: acctSheet, signout: function () { ask(I18N.t('Log out on this device?'), 'Log out', function () { mailRun(Srv.ask('signout'), function () { unsave(); }); }); }, acctdel: function () { ask(I18N.t('Delete your account? Your email and saved wins are deleted from our server. This can’t be undone.'), 'Delete', function () { mailRun(Srv.ask('delete'), function () { unsave(true); }); }); }, invite: invite, log: logSheet,
      closeg: closeGame, instgo: instGo, surfs: surfSheet, surf: function () { put('surf', b.dataset.k); surface(); surfSheet(); if (view === 'table') layout(); }, col: function () { put('col', b.dataset.k); colors(); settings(); }, lang: function () { put('lang', b.dataset.k); I18N.set(b.dataset.k); if (view === 'home') drawHome(); settings(); }, size: function () { put('size', +b.dataset.k); sizes(); settings(); layout(); },
      fold: function () { var k = b.dataset.k; folds[k] = !folds[k]; settings(); }, boxes: function () { put('boxes', !get('boxes', true)); settings(); }, choose: function () { chooseK = stKey; closeSheet(); }, beta: function () { put('beta', !get('beta', false)); settings(); drawHome(); }, tram: function () { tramOpen(); }, race: function () { var g = b.dataset.g || 'tram', c = b.dataset.c; sitDown(function () { betaOpen(g, c); }); }, party: function () { betaOpen(b.dataset.g); },
      rstar: function () { rateStar(b); }, rx: rateNo, rgo: rateGo, rates: rates, rall: rateAll, rone: function () { rateOne(b.dataset.k); }, rnag: function () { rNotes(b.dataset.k); }, people: people, who: function () { whoSheet(b.dataset.k); }, hidep: function () { hideP(b.dataset.k, true); closeSheet(); toast(nameOf(b.dataset.k) + ' is hidden now', 3500); }, showp: function () { hideP(b.dataset.k, false); people(); }, rep: function () { report(b.dataset.k); }, repgo: function () { reportGo(b.dataset.k, b.dataset.w); },
      hide: function () { put('hidden', get('hidden', []).concat(b.dataset.c).slice(-30)); drawHome(); }, join: function () { var c = b.dataset.c; sitDown(function () { join(c); }); }, tutno: function () { put(cfg().tut, true); drawLobby(); },
      codeb: function () { sheet('codes', head('Join with a code', 1) + '<p>Type the 4 letters shown on the other phone.</p><input id="cin" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABCD" style="text-transform:uppercase;letter-spacing:.2em"><button class="btn" data-a="cgo">Join</button>'); },
      inv1: function () { inviteSheet([b.dataset.k]); }, invg: function () { inviteSheet(groups()[+b.dataset.k].m); }, invgo: function () { inviteGo(b.dataset.g); }, sendinv: sendInvite, fav: function () { fav(b.dataset.k); }, gnew: function () { groupSheet(-1); }, gopen: function () { groupSheet(+b.dataset.k); }, gmem: function () { groupMem(b.dataset.k); }, gsave: groupSave, gdel: groupDel,
      tab: function () { setTab(b.dataset.k); }, many: function () { var n = +b.dataset.k; many = many === n ? 0 : n; filter(); }, slow: function () { slow = !slow; filter(); },
      cgo: function () { codeJoin('cin'); }, hgo: function () { codeJoin('hcode'); },
      adde: function () { edit(function (S) { return addBot(S, 'gma'); }); }, addh: function () { edit(function (S) { return addBot(S, 'gpa'); }); }, adda: animals, petlv: function () { put('petlv', b.dataset.k); animals(); }, addp: function () { var k = b.dataset.k, lv = get('petlv', 'easy'); closeSheet(); edit(function (S) { return addBot(S, k, lv); }); },
      unseat: function () { edit(function (S) { S.seats.splice(+b.dataset.i, 1); }); },
      leave: function () { leaveLobby(); goHome(); },
      go: function () { if (T.seats.length < 2) return; if (!PUB || humans(T).length < 2 || humans(T).length < T.seats.length) put(isSh(T) ? 'mates.sh' : 'mates', T.seats.filter(function (s) { return s.ai; }).map(function (s) { return s.k + ':' + s.ai; })); if (humans(T).length < 2) noInvite(); holeShown = ''; set(G.start(names(G.clone(T))), true); },
      pause: function () { if (tut) return; setPause(true); }, unpause: function () { setPause(false); }, card9: scorecard, scores: function () { scoresFor = T.g + '/' + T.hole + T.phase; holeSheet(true); }, hold: function () { act({ t: 'hold' }); }, ready: function () { act({ t: 'ready' }); },
      cover: function () { cover(+b.dataset.i, true); }, coverall: function () { missing().forEach(function (i) { cover(i, true); }); }, again: function () { holeShown = ''; closeSheet(); var S = G.clone(T), i = mySeat(); if (i >= 0) S.seats[i].name = me.name; delete S.len; set(G.start(names(S)), true); }, sharer: shareResult,
      tutnext: function () { if (steps()[tut.i].last) { if (tut.q) return quickGame(); var g = gid(T); put(CFG[g].tut, true); endTut(); newTable(g); } else tutStep(tut.i + 1); }, tutskip: function () { if (tut && tut.q) quickGame(); else goHome(); }, quick: quickStart, withf: friendSheet, frgo: function () { inviteGo(b.dataset.g, true); }, unwrap: unwrap, ungift: function () { $('gift').classList.add('hid'); $('gift').innerHTML = ''; first(); }
    };
    if (F[a]) F[a]();
  });
  function nm(S, n) { return Names.free(n, S.seats.map(function (s) { return s.name; })); }
  // everybody at the table gets a name of their own: the first one keeps it, the next is number 2
  function names(S) { S.seats.forEach(function (s, i) { s.name = Names.free(s.name, S.seats.slice(0, i).map(function (o) { return o.name; })); }); return S; }
  // for narrow places: a long name may be cut off, but never its number
  function tag(n) { var m = /^(.+) (\d+)$/.exec(n); return m ? '<b class="no"><span>' + esc(m[1]) + '</span><var>' + m[2] + '</var></b>' : '<b>' + esc(n) + '</b>'; }
  function myName(S, i) { var n = S.seats[i] ? S.seats[i].name : ''; return n.indexOf(me.name + ' ') === 0 ? n : me.name; }
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { layout(); beat(true); check(); } else save(); });
  addEventListener('pagehide', save);

  // ---------------------------------------------------------------- people (public app): who I've shared a table with, hiding and reporting
  // met: { player: { n: name, a: animal, t: when } }, hid: { player: name }. On this phone; the server keeps the hidden ones too, so they can't sit down here either
  function meet(L) {
    if (!PUB) return; var m = get('met', {}), ch = 0; L.forEach(function (q) { if (!q[0] || q[0] === me.k || AI[q[0]]) return; learn(q[0], q[2]); var o = m[q[0]]; if (!o || o.n !== q[1] || o.a !== (q[2] || '') || Date.now() - o.t > 36e5) { m[q[0]] = { n: String(q[1]).slice(0, 20), a: q[2] || '', t: Date.now() }; ch = 1; } });
    if (!ch) return; var ks = Object.keys(m).sort(function (a, b) { return m[b].t - m[a].t; }), o = {}; ks.slice(0, 100).forEach(function (k) { o[k] = m[k]; }); put('met', o);
  }
  // does this table belong on my home page? Not with hidden people, and not one I'm only looking up by its code. The server only tells us about tables of people we know
  function sees(t) {
    if (!PUB) return true; var who = t.seats.map(function (s) { return s[0]; }), h = get('hid', {}); if (who.indexOf(me.k) >= 0) return true; if (who.some(function (k) { return h[k]; })) return false; return !peek[String(t.code).slice(0, 4)];
  }
  function nameOf(k) { var m = get('met', {})[k], s = T && T.seats.filter(function (x) { return x.k === k; })[0]; return s ? s.name : m ? m.n : get('hid', {})[k] || 'Someone'; }
  function people() { // everybody I have hidden
    var m = get('met', {}), h = get('hid', {}), ks = Object.keys(h);
    sheet('people', head('Hidden players') + '<p>You and someone you hide won’t see each other’s tables any more, and can’t sit down together.</p>' + (ks.map(function (k) { if (m[k]) learn(k, m[k].a); return '<div class="seat">' + av(k, 44) + '<div class="nm"><bdi translate="no">' + esc(h[k]) + '</bdi></div><button class="chg" data-a="showp" data-k="' + esc(k) + '">Show again</button></div>'; }).join('') || '<p>You haven’t hidden anyone.</p>'));
  }
  function whoSheet(k) { var pal = PUB && view === 'home' && $('tram').classList.contains('hid') && palList().filter(function (f) { return f.k === k; })[0]; sheet('who', head('<bdi translate="no">' + esc(callOf(k)) + '</bdi>', 1) + '<div class="whop">' + av(k, 96) + '</div>' + (pal ? '<p class="whod">' + days(pal) + '</p><button class="btn" data-a="inv1" data-k="' + esc(k) + '">Invite to a game</button><button class="btn sec" data-a="fav" data-k="' + esc(k) + '" aria-pressed="' + isFav(k) + '">' + (isFav(k) ? '★ Favorite' : '☆ Add to favorites') + '</button>' : '') + '<button class="btn ' + (pal ? 'pl' : 'sec') + '" data-a="hidep" data-k="' + esc(k) + '">Hide this player</button><button class="btn pl" data-a="rep" data-k="' + esc(k) + '">Report this player</button>'); }
  function report(k) { sheet('rep', head('What’s wrong?', 1) + ['A rude name', 'Rude words', 'Spoils the game on purpose', 'Something else'].map(function (w) { return '<button class="btn sec" style="margin-top:10px" data-a="repgo" data-k="' + esc(k) + '" data-w="' + w + '">' + w + '</button>'; }).join('') + '<p style="margin-top:14px">We get an email and take a look. The player is hidden for you right away.</p>'); }
  function reportGo(k, w) { mailRun(Srv.ask('report', { k: k, name: nameOf(k), why: w, me: me.name, where: T ? gid(T) + ' ' + T.code : window.TRAM && !$('tram').classList.contains('hid') ? TRAM.g || 'tram' : 'home' }), function () { hideP(k, true, true); closeSheet(); toast('Thanks for telling us!', 3500); }); }
  function hideP(k, on, told) {
    var h = get('hid', {}); if (on) h[k] = nameOf(k); else delete h[k]; put('hid', h); if (!told) Srv.ask('hide', { k: k, off: on ? undefined : 1 }).catch(function () {});
    if (on && T && !T.tut && T.phase === 'lobby' && T.seats.some(function (s) { return s.k === k; })) edit(function (S) { S.seats = S.seats.filter(function (s) { return s.k !== k; }); }); if (view === 'home') drawHome();
  }
  Srv.out = function () { toast('You can’t play with others here any more. Questions? Write to games@tinyschemes.com', 12000); };

  // ---------------------------------------------------------------- the iPhone app around this page (ios/). It shows its own start screen while this page is on "home", with what this page says
  function tell(o) { if (APP) try { window.webkit.messageHandlers.app.postMessage(o); } catch (e) {} }
  var natT = 0; function native() { backKey(); if (APP && !natT) natT = setTimeout(function () { natT = 0; tell(front()); }, 40); }
  // a picture for the iPhone app: the address of a file in it, or somebody's own ant as a PNG (data:image/png;base64,…), because the app can't show a drawing. Empty until the PNG is ready, then it is told again
  var shots = {}; function shot(u) {
    if (!/^data:/.test(u)) return u.replace(/\?.*/, ''); if (shots[u] === undefined) { shots[u] = ''; var i = new Image(); i.onload = function () { try { var c = document.createElement('canvas'); c.width = c.height = 208; c.getContext('2d').drawImage(i, 0, 0, 208, 208); shots[u] = c.toDataURL('image/png'); native(); } catch (e) {} }; i.src = u; } return shots[u];
  }
  function front() {
    var txt = function (e, q) { var x = e.querySelector(q); return x ? x.textContent.trim() : ''; }, src = function (e) { var i = e.querySelector('img'); return i ? shot(i.getAttribute('src')) : ''; }, all = function (q) { return [].slice.call(document.querySelectorAll(q)); };
    return { kind: 'home', at: view === 'home' && !sheetId && $('tram').classList.contains('hid'), me: me.name, pic: shot(pic(me.k)), picked: !!get('picked', 0), email: saved, mail: canMail, push: canRing, lang: I18N.lang, vol: vol, v: VERSION,
      cards: all('#cards .panel').map(function (e, i) { var b = e.querySelector('.btn'), x = e.querySelector('.x'); return { i: i, t: txt(e, 'b'), s: [].slice.call(e.querySelectorAll('small')).map(function (s) { return s.textContent.trim(); }).join(' · '), b: b ? b.textContent.trim() : '', pic: src(e), hot: !!e.style.background, x: !!x }; }),
      tiles: all('#betat .tile').map(function (e) { return { g: e.dataset.g || 'tram', t: txt(e, 'b'), s: txt(e, 'small'), pic: src(e) }; }),
      stand: $('winp').classList.contains('hid') ? [] : all('#stand > div').map(function (e) { return { pic: src(e), n: txt(e, 'span'), w: +txt(e, 'b') || 0 }; }) };
  }
  var canRing = false;
  function device() { var d = get('ptok', null); if (APP && d && Srv.ready()) Srv.ask('push', { tok: d.t, env: d.e, lang: I18N.lang, off: d.off ? 1 : undefined }).catch(function () {}); }
  if (APP) { document.body.classList.add('app'); Srv.onUp(function () { device(); Srv.can().then(function (y) { canMail = y; canRing = !!Srv.rings; native(); }).catch(function () {}); }); window.TinyApp = {
    open: function (g) { if (CFG[g]) { put('last', g); newTable(g); } else if (g === 'tram') tramOpen(); else if (PN[g]) betaOpen(g); }, join: function (c) { goHome(); if (!$('tram').classList.contains('hid')) closeGame(); sitDown(function () { join(String(c)); }); },
    card: function (i, x) { var e = document.querySelectorAll('#cards .panel')[i], b = e && e.querySelector(x ? '.x' : '.btn'); if (b) b.click(); }, name: function () { nameSheet(); }, account: function () { if (saved) acctSheet(); else saveSheet(); }, login: loginSheet, people: people, feedback: fbSheet, wins: function () { wins(); }, settings: function () { settings(); },
    volume: function (v) { vol = v; sound = v > 0; put('vol', v); if (MG) MG.gain.value = LOUD[v]; }, device: function (t, e, off) { put('ptok', t ? { t: t, e: e, off: off ? 1 : 0 } : null); device(); }, refresh: function () { drawHome(); native(); }, front: front
  }; }

  // ---------------------------------------------------------------- a saved account: an email and a 6-digit code, no password
  var mailTo = '', mailBusy = false;
  function mailRun(p, done) { if (mailBusy) return; mailBusy = true; var b = document.querySelector('#ov .btn'); if (b) b.disabled = true; var end = function () { mailBusy = false; if (b) b.disabled = false; }; p.then(function (r) { end(); done(r); }, function (e) { end(); toast(e && e.say || 'Try again', 4500); }); }
  // two ways in: saving this player, or logging in to an account that exists
  var logging = false, newbie = false; // newbie: came from the very first screen
  function saveSheet() { logging = newbie = false; mailSheet(); }
  function loginSheet() { newbie = sheetId === 'name' && !!nameSheet.first; logging = true; mailSheet(); }
  function mailSheet() {
    sheet('save', head(logging ? 'Log in' : PUB ? 'Save account or log in' : 'Save your account', 1) + '<p>' + (logging ? 'Type the email you saved your account with. We’ll send you a code.' : PUB ? 'We email you a code, there’s no password. If the email already has an account, you’re logged in. If not, your player is saved with it.' : 'Get your name and wins back on a new phone, or play on your computer too. No password: we email you a code.') + '</p><label class="lab" for="mailin">Your email</label><input id="mailin" type="email" inputmode="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="99" style="font-size:20px" value="' + esc(mailTo) + '"><button class="btn" data-a="mailgo">Send me a code</button><p style="text-align:center;margin:14px 0 0;font-size:calc(15px*var(--f))"><a href="/hartfordcitygames/privacy/' + (I18N.lang === 'en' ? '' : '#' + I18N.lang) + '" target="_blank" rel="noopener" style="color:var(--mut)">What we store</a></p>');
  }
  function mailGo() { mailTo = ($('mailin') ? $('mailin').value : mailTo).trim(); if (!/^\S+@\S+\.\S+$/.test(mailTo)) return toast('That email address doesn’t look right', 3500); mailRun(Srv.ask('mail', { email: mailTo, lang: I18N.lang }), function (r) { mailGo.dev = r.code; if (sheetId === 'code6') toast('New code sent', 3000); codeSheet(); }); }
  function codeSheet() {
    sheet('code6', head('Check your email', 1) + '<p>We sent a 6-digit code to <b class="nt" style="overflow-wrap:anywhere">' + esc(mailTo) + '</b></p><label class="lab" for="c6">Code</label><input id="c6" inputmode="numeric" autocomplete="one-time-code" maxlength="7" style="letter-spacing:.2em"><button class="btn" data-a="codego">OK</button><button class="btn pl" data-a="mailgo">Send a new code</button><button class="btn pl" data-a="mailback">Use a different email</button><p style="text-align:center;color:var(--mut);margin:6px 0 0;font-size:calc(15px*var(--f))">Nothing there? Look in the spam folder.</p>');
    $('c6').oninput = function () { if (this.value.replace(/\D/g, '').length === 6) codeGo(); };
  }
  function codeGo(sure) {
    if (sheetId === 'code6') { var c = $('c6').value.replace(/\D/g, ''); if (c.length !== 6) return toast('The code has 6 digits', 3000); codeGo.c = c; }
    var shared = openGames().filter(function (o) { return humans(o.S).length > 1; });
    mailRun(Srv.ask('verify', { email: mailTo, code: codeGo.c, name: me.name, pet: me.a || '', only: window.GOLF_ME || '', login: logging, open: shared.length > 0 && sure !== true }), function (r) {
      if (r.none) return noAcct(); if (!r.ask) return codeIn(r, shared); sheet('openg', head('You have an unfinished game', 1) + '<p>Other people are still playing with you. If you log in now, the computer plays on in your place.</p><button class="btn" data-a="close">Finish it first</button><button class="btn sec" data-a="loginyes">Log in anyway</button>');
    });
  }
  // the code was right
  function codeIn(r, shared) {
    saved = r.email; put('mail.' + r.k, saved); if (!r.token) { Srv.again(); closeSheet(); setTimeout(shareLed, 3000); return toast('Saved! Use the same email on your other devices.', 5000); }
    // this phone now belongs to the saved player
    var wait = 0, n = 0; if (r.k !== me.k) { wait = moveGames(r, shared); n = moveWins(r); }
    try { localStorage.setItem('golf.acct.' + r.k, JSON.stringify({ id: r.id, token: r.token })); if (r.k !== me.k) localStorage.removeItem('golf.acct.' + me.k); } catch (e) {}
    if (FAM[r.k]) { if (!window.GOLF_ME) put('fam', r.k); put('gift', 1); } else { put('fam', null); put('me', { k: r.k, name: r.name, a: r.pet || petOf(r.k) }); put('picked', 1); }
    put('hi', n ? 2 : 1); setTimeout(function () { location.reload(); }, wait);
  }
  function noAcct() {
    sheet('noacct', head('No account with this email', 1) + '<p class="nt" style="font-weight:800;overflow-wrap:anywhere">' + esc(mailTo) + '</p><p>Maybe there’s a typo, or you used another address.</p><button class="btn" data-a="mailback">Try another email</button>' + (newbie ? '<button class="btn sec" data-a="newguest">Start as a new player</button>' : '<button class="btn sec" data-a="mailsave">Save my account with this email</button>'));
  }
  function openGames() { return saves().filter(function (o) { return o.S.phase !== 'done' && o.S.seats.some(function (s) { return s.k === me.k; }); }); }
  // a guest logs in: finished games count for the account from now on. "m" marks a moved game, so phones that know the old version take the new one
  function moveWins(r) {
    var n = 0, id; for (id in led) { var g = led[id]; if (!g.p.some(function (p) { return p[0] === me.k; }) || g.p.some(function (p) { return p[0] === r.k; })) continue; g = G.clone(g); g.p.forEach(function (p) { if (p[0] === me.k) { p[0] = r.k; p[1] = FAM[r.k] || r.name; } }); g.m = 1; led[id] = g; n++; }
    if (n) put('ledger', led); return n;
  }
  // games against the computer move along; in games with others the computer takes the old guest's seat
  function moveGames(r, shared) {
    if (T) { T = null; view = 'home'; } openGames().forEach(function (o) {
      if (humans(o.S).length > 1) return; o.S.seats.forEach(function (s) { if (s.k === me.k) { s.k = r.k; s.name = FAM[r.k] || r.name; } }); put('g.' + o.S.code, o);
    });
    shared.forEach(function (o) { T = o.S; cover(mySeat(), true); publish(); T = null; put('g.' + o.S.code, null); }); return shared.length ? 1200 : 0;
  }
  // feedback from Settings. What was typed stays if the sheet is closed or there's no connection
  var fbText = '', oops = [];
  addEventListener('error', function (e) { if (e.message) oops = oops.concat(String(e.message).slice(0, 200) + ' @' + (e.lineno || 0) + ':' + (e.colno || 0)).slice(-5); });
  addEventListener('unhandledrejection', function (e) { oops = oops.concat('promise: ' + String(e.reason && (e.reason.message || e.reason.say) || e.reason).slice(0, 200)).slice(-5); });
  function fbSheet() {
    sheet('fb', head('Send feedback', 1) + '<label class="lab" for="fbt">What happened, or what would you like?</label><textarea id="fbt" maxlength="3000" rows="5">' + esc(fbText) + '</textarea><label class="lab" for="fbm">Your email, if you’d like an answer</label><input id="fbm" type="email" inputmode="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="99" style="font-size:20px" value="' + esc(saved || mailTo) + '"><button class="btn" data-a="fbgo">Send</button><p style="color:var(--mut);margin:12px 0 0;font-size:calc(15px*var(--f))">' + (PUB ? 'We also get your nickname, app version, phone type, and your current or last game, so we can find the problem.' : 'We also get your name, app version, phone type, and your current or last game, so we can find the problem.') + '</p>');
    $('fbt').oninput = function () { fbText = this.value; };
  }
  function fbAsk(text, m) {
    // the table they're at, or the last one if that was today
    var last = saves()[0], S = T || (last && Date.now() - last.t < 864e5 ? last.S : null);
    return Srv.ask('feedback', { text: text, email: m, name: me.name, v: VERSION, lang: I18N.lang, where: (T ? 'at a table: ' : 'home, last game: ') + (S ? gid(S) + ' ' + S.code + ', ' + S.phase + ' ' + S.hole : 'none'), ua: UA + (SA ? ' (Home Screen app)' : '') + ' ' + innerWidth + 'x' + innerHeight, errs: oops.join('\n'), game: S ? JSON.stringify(S) : '' });
  }
  function fbSend() {
    var m = $('fbm').value.trim(); fbText = $('fbt').value; if (!fbText.trim()) return toast('Write something first', 3000); if (m && !/^\S+@\S+\.\S+$/.test(m)) return toast('That email address doesn’t look right', 3500);
    mailRun(fbAsk(fbText, m), function (r) { fbSend.dev = r.sent; fbText = ''; closeSheet(); toast('Thank you! Your message is on its way.', 4000); });
  }
  function acctSheet() { sheet('acct', head('Your account') + '<p class="nt" style="font-weight:800;overflow-wrap:anywhere">' + esc(saved) + '</p><p>On another phone or computer, open the game and log in with this email.</p><button class="btn sec" data-a="signout">Log out on this device</button><button class="btn pl" data-a="acctdel">Delete my account</button><p style="text-align:center;margin:8px 0 0;font-size:calc(15px*var(--f))"><a href="/hartfordcitygames/privacy/' + (I18N.lang === 'en' ? '' : '#' + I18N.lang) + '" target="_blank" rel="noopener" style="color:var(--mut)">What we store</a></p>'); }
  // back to being a guest on this phone. Someone with a personal link stays that person
  function unsave(gone) { put('mail.' + me.k, null); put('rate', null); try { localStorage.removeItem('golf.acct.' + me.k); } catch (e) {} if (!window.GOLF_ME && !gone) { put('fam', null); put('me', null); put('picked', null); put('ledger', null); saves().forEach(function (o) { put('g.' + o.S.code, null); }); } location.reload(); }
  function acctStart() {
    saved = get('mail.' + me.k, ''); if (get('hi', 0)) { var hi = get('hi', 0); put('hi', null); toast('Welcome back, ' + me.name + '!' + (hi === 2 ? ' Your wins came along.' : ''), 4500); }
    Srv.can().then(function (y) { canMail = y; canRing = !!Srv.rings; appTell(); native(); if (sheetId === 'name' && nameSheet.first) { var b = document.querySelector('#sh-name [data-a=namernd]'); if (b && y) { b.dataset.a = 'login'; b.textContent = I18N.t('Have an account? Log in'); } } if (sheetId === 'set') settings(); }).catch(function () {});
    if (!FAM[me.k]) Srv.on('wins/' + me.k, takeLed);
    if (saved) Srv.ask('me').then(function (r) { if (r.k !== me.k || !r.email) { saved = ''; put('mail.' + me.k, null); return; } saved = r.email; put('mail.' + me.k, saved); if (!FAM[me.k] && r.name && (r.name !== me.name || r.pet !== me.a)) { me.name = r.name; if (r.pet) me.a = r.pet; put('me', me); if (view === 'home') drawHome(); } }).catch(function (e) { if (e && e.say === 'sign in') { saved = ''; put('mail.' + me.k, null); } });
  }

  // ---------------------------------------------------------------- start
  // came here with a friend's invite link (?t=CODE): pick a player, then straight to that table
  var want = LINK ? '' : ((/^[A-Za-z]{4}$/.exec(new URLSearchParams(location.search).get('t') || '') || [''])[0]).toUpperCase();
  function wantDone() { if (!want) return; want = ''; try { history.replaceState(null, '', '/hartfordcitygames/'); } catch (e) {} }
  // somebody else already has this player (their phone was first): be a new one with the same name and picture
  Srv.taken = function () { if (FAM[me.k]) return; var a = me.a || petOf(me.k); put('me', { k: 'g-' + (PETS.indexOf(a) >= 0 ? a : petOf(me.k)) + '-' + Math.random().toString(36).slice(2, 8).padEnd(6, '0'), name: me.name, a: a }); put('pass', null); location.replace(location.pathname + (want ? '?t=' + want : '')); };
  function first() { var f = nameSheet.then; nameSheet.then = null; if (f) return f(); if (want && get('picked', 0)) return join(want); if (!LINK && !get('picked', 0) && (!PUB || want)) return nameSheet(true); if ((IPHONE || IPAD) && !SA && !PUB && !get('instSeen', 0)) install(true); }
  var wired = false;
  function boot2() {
    show('home'); drawHome(); Net.start(me.k); if (wired) return; wired = true;
    Net.on('open/+', function (o, t) { if (!o) { var q = t.slice(5); if (tables[q]) { gone[q] = tables[q].ts; delete tables[q]; if (view === 'home' && !sheetId) drawHome(); } return; } if ( typeof o.code === 'string' && Array.isArray(o.seats) && o.seats.length < 7 && o.seats.every(function (s) { return Array.isArray(s) && typeof s[0] === 'string' && typeof s[1] === 'string'; })) { var r = t.slice(5); if (!/^[A-Z]{4}$/.test(r)) return; if (gone[r] >= o.ts) return; o.seats.forEach(function (s) { learn(s[0], s[2]); }); if (tables[r]) tables[r].rx = Date.now(); if (tables[r] && tables[r].ts > o.ts) return; o.rx = Date.now(); tables[r] = o; if (view === 'home' && !sheetId) drawHome(); } });
    Srv.on('race/+', function (o, t) { var r = t.slice(5); if (!/^[A-Z]{4}$/.test(r)) return; if (!o || !Array.isArray(o.seats) || !o.seats.every(function (s) { return Array.isArray(s) && typeof s[0] === 'string' && typeof s[1] === 'string'; })) delete races[r]; else { o.seats.forEach(function (s) { learn(s[0], s[2]); }); races[r] = o; } if (view === 'home' && !sheetId) drawHome(); });
    Srv.on('party/+', function (o, t) { var r = t.slice(6); if (!/^[A-Z]{4}$/.test(r)) return; if (!o || !PN[o.g] || !Array.isArray(o.seats) || !o.seats.length || !o.seats.every(function (s) { return Array.isArray(s) && typeof s[0] === 'string' && typeof s[1] === 'string'; })) delete parties[r]; else { o.seats.forEach(function (s) { learn(s[0], s[2]); }); parties[r] = o; } if (view === 'home' && !sheetId) drawHome(); });
    Srv.onUp(function () { races = {}; for (var r in parties) if (!parties[r].local) delete parties[r]; });
    Net.on('wins/+', takeLed); var once = 0; Net.onUp(function () {
      // back after a break: drop invitations that were closed in the meantime
      if (Net.up() === 1) { var t0 = Date.now(); setTimeout(function () { if (!Net.up()) return; for (var r in tables) if (tables[r].rx < t0) delete tables[r]; if (view === 'home' && !sheetId) drawHome(); }, 6000); }
      if (T) { publish(); beat(true); } if (!once++) setTimeout(function () { shareLedIfNew(); }, 4000); });
  }
  function shareLedIfNew() { if (Object.keys(led).length && !ledT) shareLed(); }
  setInterval(function () { if (view === 'home' && me && !sheetId && document.visibilityState === 'visible') drawHome(); }, 15000);
  setBack(); layout();
  boot2(); acctStart(); if (LINK === 'mom' && !PUB && !SA && !get('gift', 0)) gift(); else first();
  setTimeout(check, 1500);
  // the ?v= of an update has done its job. Without it, coming back later can start from the copy saved on this phone
  try { var qv = new URLSearchParams(location.search); if (qv.has('v')) { qv.delete('v'); history.replaceState(null, '', location.pathname + (qv.toString() ? '?' + qv : '')); } } catch (e) {}
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/hartfordcitygames/sw.js', { scope: '/hartfordcitygames/' }).catch(function () {});
  // wait a moment for the part that saves pictures on this phone, then fetch them
  (function () { var went = 0, go = function () { if (!went) { went = 1; preload(); } }; if (navigator.serviceWorker && location.protocol === 'https:') { navigator.serviceWorker.ready.then(go); setTimeout(go, 1500); } else setTimeout(go, 200); })();
  // ---------------------------------------------------------------- inside the iPhone app (ios/). Its own start screen opens the games here with go(), and hears what is going on through post()
  function appWin() { var f = $('tram').classList.contains('hid') ? null : $('tram').lastChild; return f && f.contentWindow || null; }
  function appTell() { if (!IOS || appTell.t) return; appTell.t = setTimeout(function () { appTell.t = 0; if (!me) return; var s = appState(), j = JSON.stringify(s); if (j !== appTell.was) { appTell.was = j; IOS.post(s); } }, 40); }
  function appResult(S) { // a finished card game, for Game Center and the scores in the app
    if (!IOS || S.tut) return; var i = S.seats.findIndex(function (s) { return s.k === me.k; }); if (i < 0) return; var P = S.seats.map(function (_, j) { return G.total(S, j); });
    IOS.post({ t: 'result', id: S.code + '#' + S.g, g: gid(S), won: P[i] === Math.min.apply(null, P), alone: humans(S).length < 2, score: P[i], hard: S.seats.some(function (s) { return s.ai === 'hard'; }) });
  }
  // tables of people I know that still wait for players, like the invitations on the website's start screen
  function appOpen(hid) {
    var L = [], now = Date.now(), add = function (g, r, seats, ts, code) { var o = seats.filter(function (q) { return q[0] !== me.k && !AI[q[0]] && !/^cpu/.test(q[0]); }); if (o.length && o.length === seats.filter(function (q) { return !AI[q[0]] && !/^cpu/.test(q[0]); }).length && hid.indexOf(code) < 0) L.push({ id: code, g: g, code: r, with: o.map(function (q) { return appFace(q[0], q[1]); }), ts: ts }); };
    Object.keys(tables).forEach(function (r) { var t = tables[r]; if (t.phase === 'lobby' && now - t.ts < 18e5 && sees(t)) add(t.game === 'shanghai' ? 'shanghai' : 'golf', r, t.seats, t.ts, t.code); });
    Object.keys(races).forEach(function (r) { var t = races[r]; if (now - t.ts < 36e5 && sees(t)) add('tram', r, t.seats, t.ts, r); });
    Object.keys(parties).forEach(function (r) { var t = parties[r]; if (!t.local && t.phase === 'lobby' && now - t.ts < 36e5 && sees(t)) add(t.g, r, t.seats.filter(function (q) { return q[3]; }), t.ts, r); });
    return L.sort(function (a, b) { return b.ts - a.ts; }).slice(0, 5);
  }
  // card games that go on while I'm on the start screen: fetch what the others did, so it knows when it's my turn
  function appWatch(L) {
    if (T) return void (appWatch.on = {}); var on = appWatch.on = appWatch.on || {}; L.slice(0, 6).forEach(function (o) {
      var c = o.S.code, r = c.split('.')[0]; if (on[c] || o.S.alone || humans(o.S).length < 2) return; on[c] = 1;
      Net.on('t/' + r, function (S) { var q = get('g.' + c, null); if (T || !q || !S || S.code !== c || !G.valid(S) || S.phase === 'done' || G.cmp(S, q.S) <= 0) return; put('g.' + c, { t: q.t, S: S }); appTell(); });
    });
  }
  function appFace(k, n, ai, pic) { var a = pic || ai && Ants.bot(k) || look(k); if (ai && !pic && Ants.BOTS.hasOwnProperty(k)) n = AI[k][0]; appInk(a); return { k: k, name: n, a: a, ai: ai ? 1 : 0 }; }
  function appInk(a) { // somebody's own ant is a drawing, and the app's own screens can only show pictures: send it one, once
    var h = appInk.had = appInk.had || {}; if (h[a] || !Ants.is(a)) return; h[a] = 1; var i = new Image(); i.onload = function () { try { var c = document.createElement('canvas'); c.width = c.height = 312; c.getContext('2d').drawImage(i, 0, 0, 312, 312); IOS.post({ t: 'ant', a: a, png: c.toDataURL('image/png').split(',')[1] }); } catch (e) {} }; i.src = Ants.url(a);
  }
  function appState() {
    var met = get('met', {}), off = get('hid', {}), some = function (o, n) { return Object.keys(o).map(function (k) { if (met[k]) learn(k, met[k].a); return appFace(k, n(o[k])); }); };
    var w = appWin(), R = w && w.appRoom ? w.appRoom() : null, hid = get('hidden', []), L = [], had = {}, seats = function (a) { return a.filter(function (s) { return s[0] !== me.k; }).map(function (s) { if (!/^cpu/.test(s[0])) return appFace(s[0], s[1], !!AI[s[0]]); var p = { bot: 1, name: s[1], a: s[2] }; Ants.cast([p]); return appFace(s[0], p.name, 1, FPET[p.a] || p.a); }); };
    var ups = function (S) { var i = S.seats.findIndex(function (s) { return s.k === me.k; }); return i >= 0 && (S.phase === 'tee' ? G.bits(S.up[i]) < 2 : S.phase === 'play' ? S.turn === i : S.phase === 'holeend' && !S.ready[i]); };
    var mine = saves(); if (view === 'home' && Srv.up()) appWatch(mine); mine.forEach(function (o) { var S = o.S, r = S.code.split('.')[0], q = tables[r], fresh = q && q.code === S.code && q.up; had[S.code] = 1; L.push({ id: S.code, g: gid(S), at: S.hole, of: nOf(S), turn: fresh ? q.up.indexOf(me.k) >= 0 : ups(S), with: S.seats.filter(function (s) { return s.k !== me.k; }).map(function (s) { return appFace(s.k, s.name, s.ai); }), ts: o.t }); });
    Object.keys(tables).forEach(function (r) { var t = tables[r]; if (had[t.code] || hid.indexOf(t.code) >= 0 || t.phase === 'lobby' || !t.seats.some(function (s) { return s[0] === me.k; })) return; L.push({ id: t.code, join: r, g: t.game === 'shanghai' ? 'shanghai' : 'golf', at: t.hole || 1, of: CFG[t.game === 'shanghai' ? 'shanghai' : 'golf'].n, turn: !!t.up && t.up.indexOf(me.k) >= 0, with: seats(t.seats), ts: t.ts }); });
    Object.keys(parties).forEach(function (r) { var t = parties[r]; if (t.phase !== 'play' || !PN[t.g] || hid.indexOf(t.code) >= 0 || !t.seats.some(function (s) { return s[0] === me.k; })) return; L.push({ id: t.code, room: r, g: t.g, pct: t.pct || 0, solved: !!t.solved, name: t.id ? PZ[t.id] || '' : '', turn: !!t.up && t.up.indexOf(me.k) >= 0, alone: !!t.local, with: seats(t.seats), ts: t.ts }); });
    var at = R || (T ? { g: gid(T), code: T.alone || T.tut ? '' : room(), people: T.seats.filter(function (s) { return !s.ai && s.k !== me.k && !T.tut; }).map(function (s) { return appFace(s.k, s.name); }), play: T.phase !== 'lobby' } : null), pl = palList();
    return { t: 'state', me: appFace(me.k, me.name), picked: !!get('picked', 0), email: saved || '', canMail: canMail, canRing: canRing, offline: offline, hid: some(off, function (n) { return n; }), met: some(met, function (q) { return q.n; }).filter(function (p) { return !off[p.k]; }).sort(function (a, b) { return met[b.k].t - met[a.k].t; }).slice(0, 30), open: appOpen(hid), pals: pl.map(function (f) { learn(f.k, f.a); var p = appFace(f.k, callOf(f.k)); p.days = f.n || 0; p.fav = isFav(f.k) ? 1 : 0; return p; }).sort(function (a, b) { return b.fav - a.fav; }), groups: groups().map(function (g) { return { i: g.i, n: g.n, m: g.m }; }), played: Object.keys(GM).filter(played), fresh: newcomer(), taught: !!get(CFG.golf.tut, false), rate: rc ? { g: rc.g, n: rc.n } : null, rated: rateMine().length > 0, rall: !!rAll, ready: Ants.READY.map(function (r) { return r[1]; }), lang: I18N.lang, at: view === 'home' && !w ? sheetId ? 'sheet' : 'home' : 'game', bg: w ? R && R.play ? '#17707a' : '#fbf1dd' : view === 'table' ? COLS[curCol()][1] : '#fbf1dd', game: view === 'home' && !w ? null : at, cards: L.sort(function (a, b) { return b.turn - a.turn || b.ts - a.ts; }).slice(0, 12) };
  }
  // the app's own screens for the settings: what can be chosen, and what is
  function appLook() {
    var L = function (o) { return Object.keys(o).map(function (k) { return { k: k, n: I18N.t(Array.isArray(o[k]) ? o[k][0] : o[k]), c: Array.isArray(o[k]) ? o[k][1] : '' }; }); };
    return JSON.stringify({ vol: vol, size: get('size', 0), col: curCol(), surf: curSurf(), back: curBack(), boxes: get('boxes', true), hints: get('hints', true), mayi: get('mayi', 5), cols: L(COLS), surfs: L(SURF), backs: L(BACKS), photo: get('photo', '') });
  }
  function appOpt(k, v) {
    if (k === 'vol') { vol = +v; sound = vol > 0; put('vol', vol); if (MG) MG.gain.value = LOUD[vol]; if (sound) { audioOn(true); setTimeout(function () { sfx('pair'); }, 200); } }
    else if (k === 'size') { put('size', +v); sizes(); layout(); } else if (k === 'col') { put('col', v); colors(); } else if (k === 'surf') { put('surf', v); surface(); }
    else if (k === 'back') { put('back', v); setBack(); } else if (k === 'photo') { put('photo', v || null); if (v && get('photo', '')) put('back', 'photo'); setBack(); } else if (['boxes', 'hints', 'mayi'].indexOf(k) >= 0) put(k, v);
    return appLook();
  }
  if (IOS) {
    IOS.tell = appTell; IOS.ink = appInk; setTimeout(function () { Ants.READY.forEach(function (r) { appInk(r[1]); }); }, 100); delete PN.harbor; /* not in the app until its makeover */ Srv.onUp(function () { appWatch.on = {}; setTimeout(getPals, 300); }); 
    if (IOS.local) IOS.local.boot(function (r, o) { if (o) { o.local = 1; parties[r] = o; } else delete parties[r]; if (view === 'home') drawHome(); });
    // what the app can ask for. Answers 'ok' or what went wrong
    IOS.go = function (a, o) {
      o = o || {}; var say = function (p) { return p.then(function () { return 'ok'; }, function (e) { return I18N.t(e && e.say || 'Try again'); }); }, away = function () { var g = appWin(); if (g && g.appGone) g.appGone(); closeGame(); closeSheet(); if (T && T.phase === 'lobby') leaveLobby(); if (view !== 'home') goHome(); };
      if (a === 'new') { away(); if (CFG[o.g]) { put('last', o.g); newTable.alone = !!o.alone; newTable(o.g); } else { tramOpen.alone = !!o.alone; tramOpen.friends = !o.alone; tramOpen('', o.g === 'tram' ? '' : o.g); tramOpen.alone = tramOpen.friends = false; } }
      else if (a === 'learn') { away(); if (CFG[o.g]) { newTable.alone = true; startTut(o.g); } else { tramOpen.alone = tramOpen.learn = true; tramOpen('', o.g); tramOpen.alone = tramOpen.learn = false; } }
      else if (a === 'quick') { away(); quickStart(); } // the first game for somebody new
      else if (a === 'invite') { away(); newTable.alone = false; inviteGo(o.g, !!o.empty); }
      else if (a === 'friends') getPals();
      else if (a === 'fav') book(function (b) { var i = b.fav.indexOf(o.k); if (i >= 0) b.fav.splice(i, 1); else b.fav.push(o.k); });
      else if (a === 'group') book(function (b) { var g = { n: String(o.n || '').trim().slice(0, 20) || I18N.t('My group'), m: (o.m || []).slice(0, 7) }, i = o.i >= 0 && b.groups[o.i] ? +o.i : -1; if (!g.m.length) { if (i >= 0) b.groups.splice(i, 1); } else if (i >= 0) b.groups[i] = g; else b.groups.push(g); });
      else if (a === 'join') { away(); join(String(o.code || '')); }
      else if (a === 'card') { away(); if (o.room) tramOpen(o.room, o.g); else if (o.join) join(o.join); else resume(o.id); }
      else if (a === 'drop') { if (o.room && IOS.local && IOS.local.has(o.room)) IOS.local.drop(o.room); var s = get('g.' + o.id, null), S = s && s.S; put('hidden', get('hidden', []).concat(o.id).slice(-30)); if (S && humans(S).length > 1) { Net.start(me.k); T = S; cover(mySeat(), true); T = null; } put('g.' + o.id, null); drawHome(); }
      else if (a === 'home') { var w = appWin(); if (w && w.appQuit) w.appQuit(); else if (w) closeGame(); else away(); }
      else if (a === 'gear') { w = appWin(); if (w && w.appGear) w.appGear(); }
      else if (a === 'player') { away(); nameSheet(); } // the page where people build their ant
      else if (a === 'rate') { if (rc) rateStar({ dataset: { k: rc.g, n: o.n } }); } // the card on the app's Home (rateCard)
      else if (a === 'unrate') rateNo();
      else if (a === 'rated') { if (!rc) return 'ok'; if (!String(o.text || '').trim()) { rateOff(); return 'ok'; } return say(Srv.ask('note', { g: rc.g, s: rc.n, text: String(o.text).trim().slice(0, 500), v: VERSION, lang: I18N.lang })).then(function (r) { if (r === 'ok') rateOff(); return r; }); }
      else if (a === 'ratings') rateRows(); // asks the server which stars there are, when Profile opens
      else if (a === 'rates') { away(); rates(); }
      else if (a === 'rall') { away(); if (rAll) rateAll(); }
      else if (a === 'look') return appLook();
      else if (a === 'opt') return appOpt(o.k, o.v);
      else if (a === 'mail') { mailTo = String(o.email || '').trim(); if (!/^\S+@\S+\.\S+$/.test(mailTo)) return I18N.t('That email address doesn’t look right'); return say(Srv.ask('mail', { email: mailTo, lang: I18N.lang }).then(function (r) { mailGo.dev = r.code; })); }
      else if (a === 'code') { // saves this player, or logs in if the email has an account already
        if (o.sure) away(); var shared = openGames().filter(function (g) { return humans(g.S).length > 1; }), ask1 = 0; return say(Srv.ask('verify', { email: mailTo, code: String(o.code), name: me.name, pet: me.a || '', only: '', login: false, open: shared.length > 0 && !o.sure }).then(function (r) { if (r.ask) ask1 = 1; else codeIn(r, shared); })).then(function (r) { return ask1 ? 'ask' : r; }); }
      else if (a === 'signout' || a === 'acctdel') return say(Srv.ask(a === 'signout' ? 'signout' : 'delete')).then(function (r) { if (r === 'ok') { if (a === 'signout') IOS.post({ t: 'out' }); unsave(a === 'acctdel'); } return r; });
      else if (a === 'feedback') { var fm = String(o.email || '').trim(); if (fm && !/^\S+@\S+\.\S+$/.test(fm)) return I18N.t('That email address doesn’t look right'); return say(fbAsk(String(o.text || '').slice(0, 3000), fm)); }
      else if (a === 'me') { var n = String(o.name || '').trim().slice(0, 12); if (Names.rude(n)) return 'rude'; nameSheet.then = null; nameSheet.first = false; nameSheet.a = canBe(o.a) ? o.a : me.a; put('picked', 1); rename(n || me.name); }
      else if (a === 'sleep') { if (T) save(); w = appWin(); if (w && w.appSleep) w.appSleep(); if (!T || !online()) Srv.sleep(); }
      else if (a === 'wake') { Srv.wake(); }
      else if (a === 'push') return say(Srv.ask('push', { tok: o.token, env: o.dev ? 'dev' : 'live', lang: I18N.lang, off: o.on === false ? 1 : undefined }));
      else if (a === 'hide') return say(Srv.ask('hide', { k: o.k, off: o.on === false ? 1 : undefined })).then(function (r) { if (r === 'ok') { hideP(o.k, o.on !== false, true); appTell(); } return r; });
      else if (a === 'report') return say(Srv.ask('report', { k: o.k, name: o.name, why: o.why, words: o.text, where: [o.g, o.code].filter(Boolean).join(' '), me: me.name })).then(function (r) { if (r === 'ok') { hideP(o.k, true, true); appTell(); } return r; });
      else if (a === 'erase') return say(Srv.ask('delete')).then(function (r) { if (r === 'ok') { try { localStorage.clear(); } catch (e) {} IOS.post({ t: 'erased' }); location.reload(); } return r; });
      return 'ok';
    };
    appTell();
  }
  /*T*/window.__g = { get T() { return T; }, set: set, toast: toast, act: act, seat: mySeat, G: G, I18N: I18N, Relay: Relay, Srv: Srv, get code6() { return mailGo.dev; }, get fb() { return fbSend.dev; }, get rt() { return rt; }, get note() { return rateGo.dev; }, going: going, gone: rateLeft, get saved() { return saved; }, get led() { return led; }, Net: Net, get view() { return view; }, seen: seenAt };/*ET*/
})();
