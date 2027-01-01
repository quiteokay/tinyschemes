// The tutorials of Picnic Heist, Lemonade Lane, Café Spies, Moth Ahoy and Crawly Sixes: a short practice game against Grandma (in the public app: Tiny), who also explains.
// It runs on this phone alone, by the real rules (RULES: the files from server/src, put into the page by build.py), so what people learn is what the game does.
// The table they came from stays connected all the time. If a game starts there, the tutorial makes way for it.
// A step: t: what the coach says. next: a button goes on, last: the final one. until: what has to happen, glow: where to tap (nothing else can be tapped). bots: what the coach plays, one after the other.
// rand: what the dice say in this step, 0 to 1. run: at the beginning of the step, after: once a move of yours is through
(function () {
  var RL = window.RULES, CO = 'gma', KEY = { cafe: 'cafe', heist: 'heist', lane: 'lane', moth: 'moth', crawl: 'crawl' }, REAL = /^(time|hi)$/, me, T, tick = 0, runs = 0;
  function D() { return T.D; }
  function local() { return G.dbg(); }
  function who(k) { return T.P.filter(function (p) { return p.k === k; })[0]; }
  function rule() { return RL[KEY[T.g]]; }
  function api() { return { say: function (o) { G.msg(o); }, save: function () {}, tell: function (o) { G.msg(JSON.parse(JSON.stringify(o))); }, list: function () {} }; }
  function feed() { // what the table would send to this phone
    var prev = S === LES.S ? null : S, V = rule().view; S = JSON.parse(JSON.stringify(V ? V(T, ME) : T)); st = S.phase; if (!prev) { var k = T.g + '.how', h = keep(k, 0); G.begin(); put(k, h); G.shut(); } G.state(prev, false); chips(); panel(); mark();
  }
  function play(k, m) { // a move, checked by the rules
    var s = LES.L[LES.i]; RL.rig.rand = s.rand === undefined ? .99 : s.rand; if (m.n === undefined) m.n = D().n;
    if (rule().msg(T, who(k), m, api()) !== true) return; if (k === ME && s.after) s.after(D()); feed();
  }
  function glows() { var s = LES.L[LES.i], g = typeof s.glow === 'function' ? s.glow() : s.glow; return !g ? [] : Array.isArray(g) ? g : [g]; }
  function mark() {
    if (!LES) return; var A = [], g = LES.busy ? [] : glows(); g.forEach(function (q) { [].push.apply(A, document.querySelectorAll(q)); }); [].forEach.call(document.querySelectorAll('.glow'), function (e) { if (A.indexOf(e) < 0) e.classList.remove('glow'); }); A.forEach(function (e) { e.classList.add('glow'); });
    var y = g.join(); if (y !== LES.at) { LES.at = y; if (A[0] && A[0].closest('#panel') && A[0].scrollIntoView && document.activeElement !== A[0]) A[0].scrollIntoView({ block: 'nearest' }); } fit();
  }
  function fit() { // the game gets the room that the coach leaves
    var c = $('coach'), h; if (!c) return; I18N.flush(); h = Math.round(c.getBoundingClientRect().bottom); if (h === LES.h) return; LES.h = h; $('panel').style.top = h + 'px'; if (G.resize) G.resize();
  }
  function step(i) {
    var s = LES.L[i], my = LES, n = 0, id = ++runs; LES.i = i; LES.t = Date.now(); LES.busy = !!s.bots; if (s.run) s.run();
    $('coach').innerHTML = '<img alt="" src="' + pic(CO) + '"><div role="status"><span>' + s.t + '</span><div class="f"><span>' + (i + 1) + ' of ' + LES.L.length + '</span>' + (s.last ? '' : '<button data-l="skip">Skip</button>') + (s.next || s.last ? '<button class="go" data-l="next">' + (s.last ? 'Let’s play' : 'Next') + '</button>' : '') + '</div></div>'; mark();
    (function go() { // her moves, one after the other
      if (!s.bots) return; setTimeout(function () { if (LES !== my || id !== runs) return; var b = s.bots[n]; if (typeof b === 'function') b = b(); if (b) play(CO, Object.assign({}, b)); if (++n < s.bots.length) go(); else setTimeout(function () { if (LES === my && id === runs) { LES.busy = false; LES.t = Date.now(); mark(); } }, s.hold || 0); }, n ? s.pace || 1300 : s.wait || 0);
    })();
  }
  function met() { var s = LES.L[LES.i]; return !LES.busy && !s.next && !s.last && (s.until ? s.until() : true); }
  function look() { if (!LES) return; if (T.g === 'moth') moor(); mark(); if (met() && Date.now() - LES.t > 500) step(LES.i + 1); }
  // only what glows can be tapped, and the coach. The gear opens its own menu, and that works as always
  function gate(e) {
    if (!LES || !LES.L || e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; var t = e.target, on = function (q) { return t.closest && t.closest(q); }; if (!t.closest || on('#coach,#ask,#x')) return; if (on('#snd')) { LES.side = true; return; }
    if (LES.side && $('panel').classList.contains('hid')) LES.side = false; if (LES.side && on('#panel') || t.tagName === 'CANVAS') return; var s = LES.L[LES.i]; if (!LES.busy && !met() && (glows().some(on) || s.free && on(s.free))) return void setTimeout(mark, 0);
    e.preventDefault(); e.stopPropagation(); if (!LES.busy && glows().length && !met() && on('button,[data-i],[data-h]')) toast('Not yet. Follow Grandma’s tip above.');
  }
  document.addEventListener('click', gate, true); document.addEventListener('keydown', gate, true);

  // ---- begin and end
  function begin() {
    if (S && !LES && Learn.more[S.g]) return Learn.more[S.g].go(); if (!S || LES || !LESSON[S.g]) return; me = of(ME); var g = S.g, c = me.c === 4 ? 1 : 4, e = document.createElement('div');
    T = { g: g, code: N.room, phase: 'lobby', win: '', P: [{ k: ME, name: me.name, a: me.a, c: me.c }, { k: CO, name: TINY ? 'Tiny' : 'Grandma', a: CO, c: c, bot: g === 'moth' ? 0 : 1 }].map(function (p) { p.on = true; p.in = true; p.w = 0; p.hp = 0; return p; }), D: {} };
    RL.rig.now = clock; RL.rig.rand = .99; LES = { S: S, L: LESSON[g], i: 0, h: 0, op: function (o) { play(ME, o); return true; }, real: real, stop: stop, mark: mark }; e.id = 'coach'; $('app').insertBefore(e, $('game')); $('app').classList.add('les');
    e.onclick = function (v) { var b = v.target.closest('[data-l]'); if (!b) return; if (b.dataset.l === 'skip') return stop(); if (LES.L[LES.i].last) { put('learn.' + g, 1); put(g + '.how', 1); return stop(); } if (!LES.busy) step(LES.i + 1); };
    SETUP[g](); feed(); step(0); clearInterval(tick); tick = setInterval(look, 120);
  }
  function real(m) { // the table this phone sits at goes on
    if (m.op !== 's') return; N.down = false; N.tries = 0; N.wait = 500; N.fresh = false; if (m.S.phase !== LES.S.phase) { stop(true); return heard(m); } LES.S = m.S;
  }
  function stop(quiet) { // back to where they came from
    if (!LES) return; clearInterval(tick); clearInterval(sea); S = LES.S; st = S.phase; LES = null; RL.rig.now = clock; var e = $('coach'); if (e) e.remove(); $('app').classList.remove('les'); $('panel').style.top = ''; $('toast').classList.remove('on'); $('game').innerHTML = ''; G.shut(); show('');
    if (st !== 'lobby') { G.begin(); G.state(null, true); } if (quiet) return; chips(); panel();
  }
  Learn = { more: {} /* games with lessons of their own (goschool.js): go, sub */, go: begin, has: function (g) { return !!Learn.more[g] || !!RL && !!LESSON[g] && !![].at && !!Object.hasOwn; } /* the rules are written for browsers since 2022 */, note: function (g) { // in the waiting room: an offer, and later just a button
    return !Learn.has(g) ? '' : keep('learn.' + g, 0) ? '<button class="btn pl" data-r="learn">' + (Learn.more[g] ? 'Lessons' : 'Tutorial') + '</button>' : '<div class="lrn"><img alt="" src="' + pic(CO) + '"><div><b>New to ' + Games[g].name + '?</b><small>' + (Learn.more[g] ? Learn.more[g].sub : 'Grandma teaches you in 2 minutes') + '</small></div><button class="go" data-r="learn">Learn</button><button data-r="nolearn" aria-label="No thanks">✕</button></div>';
  } };

  // ---- Picnic Heist
  function ants(i) { return local().put[i] || 0; }
  function place(A) { return function () { for (var i = 0; i < A.length; i++) if (ants(i) < A[i]) return '.hds[data-i="' + i + '"]'; return '#hft [data-h=send]'; }; } // the dishes one after the other, then the button
  function calm(n) { return function () { return D().n === n && !local().ph; }; }
  // ---- Lemonade Lane
  function dawn(d, sky) { d.sky = sky; d.fun = { s: -1, t: '' }; for (var i in d.more) d.more[i] = 0; } // a morning made for the lesson
  function shown() { return local().ph === 3; }
  function stall(s, p, x) { return function () { var l = local(); return l.spot !== s ? '#lbd [data-i="' + s + '"]' : l.price !== p ? '#lft [data-h=p][data-i="' + p + '"]' : x && l.help !== x ? '#lft [data-h=x][data-i="' + x + '"]' : '#lft [data-h=open]'; }; }
  // ---- Crawly Sixes. Every card is set, so the same things happen every time. 4: spades 0, hearts 1, diamonds 2, clubs 3, times 13, plus the number less 1
  var SX = { c4: 42, h8: 20, h9: 21, s9: 8, dk: 38, s6: 5, d2: 27, cj: 49, ca: 39, s3: 2, c8: 46, h4: 16 };
  function cards() { // the ones that glow, one after the other, and then the button
    var A = [].slice.call(arguments); return function () { var l = local(); for (var i = 0; i < A.length; i++) if (l.sel[i] !== A[i]) return '#sxh [data-c="' + A[i] + '"]'; return '#sxf [data-h=lay]'; };
  }
  function laid(n) { return function () { return D().H[ME].length === n && D().turn !== ME; }; }
  function turned() { return D().turn === ME; }
  // ---- Moth Ahoy. She steers or shines herself: there's no computer player in this game
  var POND = [{ s: [180], d: 226, R: [[180, 440, 24], [262, 330, 20], [96, 214, 20], [212, 176, 20]], A: [[108, 330]], G: [], Q: [], len: 700 }, { s: [130], d: 210, R: [[130, 446, 24], [250, 400, 20], [120, 250, 22], [282, 180, 20]], A: [[214, 320]], G: [], Q: [], len: 700 }];
  var WAY = [[176, 484], [186, 420], [214, 322], [204, 200], [210, 60]], sea = 0, w = null, simT = 0, sent = 0, lamp = null, wp = 0, lit = {};
  function launch(n) { // one of the two ponds, without a sunrise
    var d = D(), now = clock(); d.p = JSON.parse(JSON.stringify(POND[n])); d.stage = 'ready'; d.why = ''; d.how = ''; d.more = 0; d.ok = {}; d.turn = n ? ME : CO; d.K = null; [ME, CO].forEach(function (k) { RL.moth.msg(T, who(k), { op: 'ok', n: d.n }, api()); }); d.t0 = now; d.secs = 600; d.end = now + 6e5; d.at = now; w = null; lamp = null; wp = 0; lit = {}; clearInterval(sea); sea = setInterval(row, 40);
  }
  function moor() { var d = D(), now = clock(); if (d.stage === 'sail' && d.end - now < 3e5) { d.end = now + 6e5; feed(); } }
  function hyp(a, b, c, d) { return Math.sqrt((a - c) * (a - c) + (b - d) * (b - d)); }
  function course(b, l) { // the helm: towards the light, and around the rocks that the lamp has shown
    var a = [l[0], l[1]], X = l[0] - b.x, Y = l[1] - b.y, n = hyp(X, Y, 0, 0) || 1, near = 1e9; X /= n; Y /= n;
    D().p.R.forEach(function (o, i) { if (!lit[i]) return; var u = (o[0] - b.x) * X + (o[1] - b.y) * Y, v = (o[1] - b.y) * X - (o[0] - b.x) * Y, m = o[2] + 11 + 9; if (u < -4 || u > n + m || Math.abs(v) > m || u > near) return; near = u; var q = v > 0 ? -1 : 1; a = [o[0] - Y * q * (m + 7), o[1] + X * q * (m + 7)]; }); return a;
  }
  function row() { // her part, 25 times a second
    if (!LES || T.g !== 'moth') return; var d = D(), now = clock(), M = Games.moth.sim, L, a, ev = []; if (d.stage !== 'sail' || now < d.t0) return;
    if (d.turn === CO) {
      if (!w || now - simT > 400) { w = w || M.boat(d.B, d.Q); simT = now; } L = d.L[ME] && d.L[ME][2] ? [[d.L[ME][0], d.L[ME][1]]] : []; if (L[0]) d.p.R.forEach(function (o, i) { if (hyp(o[0], o[1], L[0][0], L[0][1]) < M.spot(1) + o[2] * .4) lit[i] = 1; });
      a = L[0] && hyp(L[0][0], L[0][1], w.x, w.y) < M.PO.M ? course(w, L[0]) : null; while (simT + 16 <= now) { simT += 16; ev = ev.concat(M.step(w, d.p, .016, (simT - d.t0) / 1000, L, M.spot(1), a, d.got)); }
      if (ev.length || now - sent > 120) { sent = now; play(CO, { op: 'b', t: Math.round(now), x: w.x, y: w.y, h: Math.atan2(Math.sin(w.h), Math.cos(w.h)), v: w.v, q: [], a: a || 0 }); }
      ev.forEach(function (e) { if (d.stage !== 'sail') return; if (e[0] === 'hit') { bump(CO); toast('Bump! Your light pulled us onto a rock', 2600); } else play(CO, e[0] === 'got' ? { op: 'got', i: e[1] } : { op: 'home' }); });
    } else {
      while (wp < WAY.length - 1 && hyp(d.B[0], d.B[1], WAY[wp][0], WAY[wp][1]) < 36 && (wp !== 2 || d.got[0])) wp++; if (wp > 2 && !d.got[0]) wp = 2;
      var W = WAY[wp], n = hyp(W[0], W[1], d.B[0], d.B[1]) || 1, f = Math.min(1, 74 / n), to = [d.B[0] + (W[0] - d.B[0]) * f, d.B[1] + (W[1] - d.B[1]) * f]; if (!lamp) lamp = to; lamp = [lamp[0] + (to[0] - lamp[0]) * .12, lamp[1] + (to[1] - lamp[1]) * .12]; // always a little ahead of the boat
      if (now - sent > 120) { sent = now; play(CO, { op: 'l', x: lamp[0], y: lamp[1], on: 1 }); }
    }
  }
  function bump(k) { D().hp = Math.max(2, D().hp); play(k, { op: 'hit' }); } // nobody sinks in here
  function gone(n) { return function () { return hyp(D().B[0], D().B[1], D().p.s[0], 558) > n; }; }
  function home() { return D().stage === 'end' && clock() - D().t1 > 1900; }

  // ---- how each practice game begins
  var SETUP = {
    heist: function () { RL.heist.start(T, 'short'); D().dish = [5, 3, 2]; },
    lane: function () { RL.lane.start(T, 'short'); },
    crawl: function () {
      RL.crawl.start(T, 'mid'); var d = D(), i; d.turn = ME; d.H[ME] = [SX.c4, SX.h8, SX.h9, SX.s9, SX.dk, SX.s6, SX.d2]; d.H[CO] = [SX.cj, SX.ca, SX.s3, 17, 24, 32, 18]; d.C = [35, SX.c8, 4]; d.top = SX.h4; d.lt = [SX.h4]; d.K = [];
      for (i = 0; i < 52; i++) if (d.H[ME].concat(d.H[CO], d.C, d.top).indexOf(i) < 0) d.K.push(i);
    },
    cafe: function () {
      RL.cafe.start(T, 'mid'); var d = D(), K = function (c, x) { return d.W.map(function (_, i) { return c.indexOf(i) >= 0 ? 'c' : x.indexOf(i) >= 0 ? 'x' : 'n'; }); }; d.W = 'Snow Lion Piano Bridge Lemon Castle Spoon Sled Clock Garden Robot Candle Tiger Violin Pizza Pirate Balloon Moon Ticket Pickle Train Guitar Pumpkin Key Map'.split(' ');
      d.K[ME] = K([1, 12, 2, 13, 21, 4, 14, 20, 24], [5, 10, 17]); d.K[CO] = K([0, 7, 8, 15, 16, 18, 4, 14, 20], [3, 10, 22]); d.giver = d.turn = CO;
    },
    moth: function () { RL.moth.start(T, '1'); launch(0); LES.op = function (o) { if (o.op === 'hit') { bump(ME); toast('Bump! Follow my light around the rock', 2600); return true; } play(ME, o); return true; }; }
  };
  function flips() { // the words she thinks of, whatever the clue was
    var c = D().clue, A = c && /^(MUSI|BAND|ORCH|CONC|INSTR|MELOD|SONG)/.test(c.w) ? [2, 13, 21] : [1, 12]; return A.slice(0, c ? c.c : 2).filter(function (i) { return !D().R[i]; });
  }
  function think() { return D().stage !== 'guess' ? null : flips().length ? { op: 'pick', i: flips()[0] } : { op: 'stop' }; }
  function turn() { var i = D().pick[CO]; return D().stage !== 'guess' || i === undefined ? null : { op: 'flip', i: i }; }
  var LESSON = {
    heist: [
      { t: 'A bear is napping, and his picnic is all ours! The number on a dish is how much <b>sugar</b> it’s worth.', next: 1 },
      { t: 'You have 3 ants. Tap the <b>cheese</b> twice to send 2 of them there.', glow: '.hds[data-i="0"]', until: function () { return ants(0) >= 2; } },
      { t: 'Now 1 ant to the <b>cookie</b>, and then tap <b>Send the ants</b>.', bots: [{ op: 'send', a: [1, 2, 0] }], glow: place([2, 1]), until: function () { return D().n === 2; }, after: function (d) { if (d.n === 2) d.dish = [6, 4, 2]; } },
      { t: 'All the ants arrive at the same time. Who gets what?', until: calm(2) },
      { t: '<b>Most ants</b> take the treat! You got the cheese, and I got the cookie. Now you’re carrying 5 sugar.', next: 1 },
      { t: 'This time I want the <b>cake</b> too. Send 2 ants there and 1 to the <b>lemonade</b>.', bots: [{ op: 'send', a: [2, 0, 1] }], glow: place([2, 1]), until: function () { return D().n === 3; }, after: function (d) { if (d.n === 3) d.dish = [6, 5, 3]; } },
      { t: 'We both sent 2 ants to the cake…', until: calm(3) },
      { t: 'A <b>tie</b>! We each get just 1 sugar, and the cake stays there. But the lemonade was all yours.', next: 1 },
      { t: 'Nothing is safe until you’re home, and the bear gets more restless every time. Tap <b>Run home</b>!', rand: 0, bots: [{ op: 'send', a: [1, 1, 1] }], glow: '#hft [data-h=home]', until: function () { return D().n === 4; } },
      { t: 'You’re on your way home. I stay for one more bite…', until: calm(4) },
      { t: 'He woke up, and I dropped everything! Your sugar is safe, and it buys rooms for your anthill. Take the <b>Nursery</b>: it gives you one more ant.', bots: [{ op: 'buy', i: 'save' }], glow: '#panel [data-r=buy][data-i=nest]', until: function () { return D().day === 2; } },
      { t: 'Now you have 4 ants! After the last picnic, whoever has the <b>most sugar at home</b> wins. You’re ready!', last: 1 }
    ],
    lane: [
      { t: 'Welcome to the lane! We each run a lemonade stand. At the top is the <b>forecast</b>: today it will probably be sunny.', run: function () { dawn(D(), [80, 15, 5]); feed(); }, next: 1 },
      { t: 'The numbers show how many ants come in each weather. In the sun, 8 come to the <b>Pond</b>. Tap it!', glow: '#lbd [data-i="0"]', until: function () { return local().spot === 0; } },
      { t: 'Now your price. The more you ask, the fewer ants buy. In the sun they pay up to 9 coins, so try <b>6</b>.', glow: '#lft [data-h=p][data-i="6"]', until: function () { return local().price === 6; } },
      { t: 'You can’t see what I pick, and I can’t see yours. Tap <b>Open my stand</b>.', rand: .5, bots: [{ op: 'open', s: 4, p: 2 }], glow: '#lft [data-h=open]', until: function () { return D().n === 2; }, after: function (d) { if (d.n === 2) dawn(d, [20, 60, 20]); } },
      { t: 'And now the weather, and the ants…', until: shown },
      { t: 'Sunshine! You sold all 6 cups. I picked the Tram Stop, and hardly anyone came. Tap <b>Next day</b>.', glow: '#lft [data-h=next]', until: function () { return !local().ph; } },
      { t: 'It will probably be cloudy, so the ants pay up to 6. Pick the <b>Market</b>, and ask for <b>5</b>.', rand: .5, bots: [{ op: 'open', s: 2, p: 4 }], glow: stall(2, 5), until: function () { return D().n === 3; }, after: function (d) { if (d.n === 3) dawn(d, [5, 15, 80]); } },
      { t: 'Oh, I picked the Market too…', until: shown },
      { t: 'At the same spot, <b>the cheapest sells first</b>. I asked for 4, so they all came to me. Guess what the others do!', glow: '#lft [data-h=next]', until: function () { return !local().ph; } },
      { t: 'Rain! The ants wait under a roof and pay up to 3. Pick the <b>Tram Stop</b> for <b>3</b>, and take the <b>Big sign</b> along.', rand: .5, bots: [{ op: 'open', s: 4, p: 2 }], glow: stall(4, 3, 'sign'), until: function () { return D().n === 4; } },
      { t: 'I’m at the Tram Stop too, and I’m cheaper…', until: shown },
      { t: 'But with the sign, <b>you</b> sold first! You have three helpers, and each works <b>once a game</b>.', glow: '#lft [data-h=next]', until: function () { return !local().ph; } },
      { t: 'A spot without a stand gets 2 more ants the next day. On the last day everything counts <b>three times</b>, and the most coins win. You’re ready!', last: 1 }
    ],
    crawl: [
      { t: 'Whoever gets rid of all their cards first ends the round. The card on the <b>pile</b> is the 4 of hearts.', next: 1 },
      { t: 'You start with the same <b>suit</b> or the same <b>number</b>. Tap your <b>4 of clubs</b>, and then lay it.', glow: cards(SX.c4), until: laid(6) },
      { t: 'My turn! I have a club, too: the jack.', wait: 900, hold: 500, bots: [{ op: 'lay', cs: [SX.cj] }], until: turned },
      { t: 'You have no clubs and no jack. So take one of the three <b>crumbs</b>: the <b>8 of clubs</b>.', glow: function () { return local().crumb === 1 ? '#sxf [data-h=take]' : '#sxc [data-i="1"]'; }, until: laid(7) },
      { t: 'And I lay another club.', wait: 900, hold: 500, bots: [{ op: 'lay', cs: [SX.ca] }], until: turned },
      { t: 'Now you can lay a whole <b>trail</b>! Start with the 8 of clubs. Then comes the 8 of hearts: the <b>same number</b>.', glow: function () { return local().sel[0] !== SX.c8 ? '#sxh [data-c="' + SX.c8 + '"]' : '#sxh [data-c="' + SX.h8 + '"]'; }, until: function () { return local().sel.length === 2; } },
      { t: 'Or the <b>next number in the same suit</b>, up or down: the 9 of hearts. Add the 9 of spades, and lay all four.', glow: cards(SX.c8, SX.h8, SX.h9, SX.s9), until: function () { return D().give === ME; } },
      { t: 'With a trail of <b>3 or more</b>, you also give a card away. Give me your <b>king</b>.', glow: function () { return local().pres === SX.dk ? '#sxf [data-h=give]' : '#sxh [data-c="' + SX.dk + '"]'; }, until: laid(2) },
      { t: 'Oh, thanks a lot. I lay a spade.', wait: 900, hold: 500, bots: [{ op: 'lay', cs: [SX.s3] }], until: turned },
      { t: 'Only 2 cards left! A <b>six</b> goes on anything, because ants have six legs. Tap it, and pick <b>diamonds</b>, since you have one.', glow: function () { return local().sel[0] === SX.s6 ? '#sxf [data-i="2"]' : '#sxh [data-c="' + SX.s6 + '"]'; }, until: laid(1) },
      { t: 'Diamonds? I have your king!', wait: 900, hold: 500, bots: [{ op: 'lay', cs: [SX.dk] }], until: turned },
      { t: 'It’s a diamond, so your last card fits. Lay it!', glow: cards(SX.d2), until: function () { return !!D().last; } },
      { t: 'You’re out of cards!', until: function () { return !!local().sum; } },
      { t: 'Every card I have left is 1 point, but a <b>six is 6</b>. So don’t keep them too long! After the last round, the fewest points win. You’re ready!', last: 1 }
    ],
    cafe: [
      { t: '<b>15 contacts</b> are hiding behind these words, and we look for them together. I know some of the secret words, and you know others.', next: 1 },
      { t: 'I go first. My clue is <b>WINTER, 2</b>: it fits 2 of my secret words.', next: 1, bots: [{ op: 'clue', w: 'WINTER', c: 2 }] },
      { t: 'Which words do I mean? Tap <b>Snow</b>, and then turn it over.', glow: function () { return D().pick[ME] === 0 ? '#cft [data-c=flip]' : '#cgr [data-i="0"]'; }, until: function () { return !!D().R[0]; } },
      { t: 'A <b>contact</b>! That means you can go on. Turn over <b>Sled</b> too.', glow: function () { return D().pick[ME] === 7 ? '#cft [data-c=flip]' : '#cgr [data-i="7"]'; }, until: function () { return !!D().R[7]; } },
      { t: 'Both found! A wrong word ends your turn, and if it’s the <b>Inspector</b>, we lose at once. So tap <b>Stop</b>.', glow: '#cft [data-c=stop]', until: function () { return D().giver === ME; } },
      { t: 'Now you give the clue. The <b>green</b> words are your secret ones, and I can’t see them. The black ones are the Inspector, so keep me away from those!', next: 1 },
      { t: '<b>Lion</b> and <b>Tiger</b> are both green. Which word fits the two of them? Tap <b>Give a clue</b>.', glow: '#cft [data-c=clue]', until: function () { return !!$('cw') && !$('panel').classList.contains('hid'); } },
      { t: 'Type <b>ZOO</b>, choose <b>2</b>, and tap <b>Give this clue</b>.', free: '#cw,#panel .nums button,#panel [data-r=say]', glow: function () { var c = $('cw'), n = document.querySelector('#panel .nums .on'); return !c || $('panel').classList.contains('hid') ? '#cft [data-c=clue]' : !c.value.trim() ? '#cw' : !n || n.dataset.i !== '2' ? '#panel .nums [data-i="2"]' : '#panel [data-r=say]'; }, until: function () { return D().stage === 'guess'; } },
      { t: 'Hmm, let me think…', wait: 1500, pace: 1200, hold: 900, bots: [think, turn, think, turn, think, turn, think] },
      { t: 'Good clue! If we find all 15 before the clues run out, we win. With 4 or more players, two teams race each other. You’re ready!', last: 1 }
    ],
    moth: [
      { t: 'It’s night on the pond. I <b>steer the boat</b>, and you <b>shine the lamp</b>.', next: 1 },
      { t: 'Hold your finger on the water, just ahead of the boat. That’s your light!', until: gone(24) },
      { t: 'The <b>moth</b> flies to your light and tows the boat along. No light, no ride! Lead us around the rock to the lost ant on the left.', until: function () { return !!D().got[0]; } },
      { t: 'Got it! Your light shows me the rocks, but it <b>always pulls the boat</b> too. So don’t rest it on a rock. Now lead us to the <b>dock</b> with the flag.', until: home },
      { t: 'Home safe! Now we swap: you <b>steer</b>, and I shine the lamp.', next: 1 },
      { t: 'Hold your finger where the boat should go. It only moves <b>towards my light</b>, so follow it.', run: function () { D().lv = 1; launch(1); feed(); }, until: gone(40) },
      { t: 'Go around the rocks and pick up the lost ant.', until: function () { return !!D().got[0]; } },
      { t: 'And now to the <b>dock</b> with the flag!', until: home },
      { t: 'You can do both! In the real game, be home <b>before sunrise</b>, and watch out: after 3 bumps the boat sinks. With more players, each lamp has its own part of the pond. You’re ready!', last: 1 }
    ]
  };
  /*T*/Learn.dbg = function () { return { T: T, LES: LES, glows: glows, met: met, LESSON: LESSON, WAY: WAY, w: w }; };/*ET*/
})();
