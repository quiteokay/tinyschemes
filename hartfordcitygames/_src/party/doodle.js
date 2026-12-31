// Doodle Post: everybody draws a secret word at once, then guesses the others' drawings whenever they like. The rules are in server/src/doodle.js:
// the table only tells a phone its own word, and someone else's once it has finished guessing it. Strokes are passed on as they're drawn.
(function () {
  var sel = '', pinned = false, menu = '', cv, x, Z = 300, cur = null, dirty = true, drawn = {}, pal = 0, pen = 1, rub = false, thumbs = {}, seenN = 0, rdWas = 0;
  var PAL = ['#1d1d1f', '#d62e67', '#f28c28', '#ffc93c', '#2fae73', '#1d63c4', '#7738bd', '#8b4f1f', '#9aa5ab'], PAPER = '#fffdf7', SIZE = [7, 16, 32, 64], TRIES = 3;
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function D() { return S.D; }
  function A(k) { return D().A && D().A[k]; }
  function ks() { return S.P.filter(function (p) { return p.in && A(p.k); }).map(function (p) { return p.k; }); } // this round's drawings, in seat order
  function fin(a, g) { var q = a.G[g]; return !!q && (q.ok > 0 || q.up || q.t.length >= TRIES); }
  function open(k) { var a = A(k); return k !== ME && a && a.L.length && !fin(a, ME); } // mine to guess
  function todo() { return ks().filter(open); }
  function up() { return st !== 'play' ? [] : S.P.filter(function (p) { if (!p.in) return false; var a = A(p.k); if (a && !a.done) return true; return ks().some(function (k) { return k !== p.k && A(k).L.length && !fin(A(k), p.k); }); }).map(function (p) { return p.k; }); }
  // a stroke: color, size, then 4 characters for each point
  function enc(c, z, P) { var s = '' + c + z; P.forEach(function (p) { var a = Math.max(0, Math.min(1023, Math.round(p[0]))), b = Math.max(0, Math.min(1023, Math.round(p[1]))); s += B64[a >> 6] + B64[a & 63] + B64[b >> 6] + B64[b & 63]; }); return s; }
  function dec(s) { var P = []; for (var i = 2; i + 3 < s.length; i += 4) P.push([B64.indexOf(s[i]) * 64 + B64.indexOf(s[i + 1]), B64.indexOf(s[i + 2]) * 64 + B64.indexOf(s[i + 3])]); return { c: +s[0], z: +s[1], P: P }; }
  function ink(g, o, upto) { // draws one stroke on context g (in 1024 units), its first upto points
    var P = o.P.slice(0, upto === undefined ? o.P.length : upto); if (!P.length) return; g.strokeStyle = g.fillStyle = o.c === 9 ? PAPER : PAL[o.c] || PAL[0]; g.lineWidth = SIZE[o.z] || 16; g.lineCap = g.lineJoin = 'round';
    if (P.length === 1) { g.beginPath(); g.arc(P[0][0], P[0][1], g.lineWidth / 2, 0, 7); g.fill(); return; }
    g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (var i = 1; i < P.length - 1; i++) g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); g.lineTo(P[P.length - 1][0], P[P.length - 1][1]); g.stroke();
  }
  function pts(a) { var n = 0; a.L.forEach(function (s) { n += (s.length - 2) / 4; }); return n; }
  function paint(g, L, upto) { g.fillStyle = PAPER; g.fillRect(0, 0, 1024, 1024); var left = upto === undefined ? 1e9 : upto; for (var i = 0; i < L.length && left > 0; i++) { var o = dec(L[i]); ink(g, o, Math.min(o.P.length, Math.ceil(left))); left -= o.P.length; } }
  function thumb(k, L) { // a small picture of a drawing, for the results
    var id = k + ':' + L.length + ':' + (L[0] || '').length; if (thumbs[id]) return thumbs[id]; var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'); g.scale(.25, .25); paint(g, L); return (thumbs[id] = c.toDataURL('image/jpeg', .85));
  }
  function size() { if (!cv) return; var b = $('dpw'), s = Math.max(120, Math.floor(Math.min(b.clientWidth, b.clientHeight))), d = Math.min(3, devicePixelRatio || 1); Z = s; cv.style.width = cv.style.height = s + 'px'; cv.width = cv.height = Math.round(s * d); x.setTransform(cv.width / 1024, 0, 0, cv.height / 1024, 0, 0); dirty = true; }
  function pick() { // the drawing to show: the one chosen, or the next thing to do
    var K = ks(); if (!K.length) { sel = ''; return; } if (pinned && K.indexOf(sel) >= 0) return; var a = A(ME);
    sel = a && !a.done ? ME : todo()[0] || (K.indexOf(sel) >= 0 ? sel : K.filter(function (k) { return k !== ME; })[0] || K[0]); pinned = false;
  }
  function choose(k) { sel = k; pinned = true; cur = null; dirty = true; draw(); }
  function names(K) { return list(K.map(function (k) { return of(k).name; })); }
  function status() {
    var a = A(ME), T1 = todo(), U = up().filter(function (k) { return k !== ME; });
    if (a && !a.w) return 'Your turn: pick a word to draw'; if (a && !a.done) return 'Draw your word, then post it'; if (T1.length) return T1.length === 1 ? 'One drawing to guess' : T1.length + ' drawings to guess';
    return U.length ? 'Waiting for ' + names(U) : '';
  }
  function tabs() {
    return ks().map(function (k) {
      var a = A(k), mine = k === ME, s = mine ? (a.done ? '✓' : '✏️') : !a.L.length ? '✏️' : fin(a, ME) ? (a.G[ME] && a.G[ME].ok ? '✓' : '·') : '?';
      return '<button data-t="' + esc(k) + '" class="' + (k === sel ? 'on' : '') + (open(k) ? ' new' : '') + '" style="--c:' + col(k) + '">' + face(of(k)) + '<span>' + esc(nm(k)) + '</span><i>' + s + '</i></button>';
    }).join('');
  }
  function wall(a, k) { // everybody's guesses on drawing k: the wrong ones, and a tick for the right ones
    var R = S.P.filter(function (p) { return p.k !== k && a.G[p.k] && (a.G[p.k].t.length || a.G[p.k].ok || a.G[p.k].up); }); if (!R.length) return '';
    return '<div class="dwl">' + R.map(function (p) { var q = a.G[p.k]; return '<div>' + face(p) + '<span translate="no">' + q.t.map(function (t) { return '<s>' + esc(t) + '</s>'; }).join(' ') + '</span>' + (q.ok ? '<b class="y">✓</b>' : q.up ? '<b>–</b>' : '') + '</div>'; }).join('') + '</div>';
  }
  function blanks(n) { var h = ''; for (var i = 0; i < n; i++) h += '<u></u>'; return '<div class="dbl" translate="no" aria-label="' + n + ' letters">' + h + '</div>'; }
  function mode() { var a = A(sel); if (!a) return 'none'; if (sel === ME) return !a.w ? 'pick' : !a.done ? 'draw' : 'mine'; return !a.L.length ? 'wait' : fin(a, ME) ? 'seen' : 'guess'; }
  function foot() {
    var a = A(sel), m = mode(), d = D(), h = '';
    if (m === 'pick') h = '<p class="dhi">Only you can see these words.</p>';
    else if (m === 'draw') h = '<div class="dwd">Draw <b translate="no">' + esc(a.w) + '</b></div><div class="dtl"><div class="dpl">' + PAL.map(function (c, i) { return '<button data-c="col" data-i="' + i + '" aria-label="Color ' + (i + 1) + '" class="' + (!rub && pal === i ? 'on' : '') + '" style="--p:' + c + '"></button>'; }).join('') + '</div><div class="dsz">' + [0, 1, 2].map(function (z) { return '<button data-c="pen" data-i="' + z + '" aria-label="' + ['Thin', 'Medium', 'Thick'][z] + '" class="' + (!rub && pen === z ? 'on' : '') + '"><i style="width:' + [6, 11, 18][z] + 'px;height:' + [6, 11, 18][z] + 'px"></i></button>'; }).join('') + '<button data-c="rub" aria-label="Eraser" class="' + (rub ? 'on' : '') + '">' + ERASER + '</button><button data-c="undo" aria-label="Undo"' + (a.L.length ? '' : ' disabled') + '>↶</button></div></div><div class="two"><button class="btn" data-c="post"' + (a.L.length ? '>Post it' : ' disabled>Draw something first') + '</button><button class="btn sec" data-c="clear"' + (a.L.length ? '' : ' disabled') + '>Start over</button></div>' + wall(a, sel); // the guesses come in while you draw
    else if (m === 'mine') { var n = S.P.filter(function (p) { return a.G[p.k] && a.G[p.k].ok; }).length; h = '<div class="dwd">You drew <b translate="no">' + esc(a.w) + '</b></div><p class="dhi">' + (n ? n === 1 ? '1 person got it' : n + ' people got it' : 'Nobody has got it yet') + '</p>' + wall(a, sel); }
    else if (m === 'wait') h = '<p class="dhi">' + (!of(sel).on ? of(sel).name + ' hasn’t drawn yet' : a.n ? of(sel).name + ' is drawing' : of(sel).name + ' is picking a word') + '</p>';
    else if (m === 'guess') { var q = a.G[ME] || { t: [] }, left = TRIES - q.t.length; h = blanks(a.n) + '<form id="dgf" class="dgf"><input id="dgi" maxlength="30" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="send" placeholder="What is it?" aria-label="Your guess"><button class="btn" type="submit">Guess</button></form><p class="dhi dgl"><span>' + (left === 1 ? 'Last guess' : left + ' guesses left') + '</span>' + (a.done ? '' : '<span>Still being drawn</span>') + '<button data-c="pass" class="lk">Give up</button></p>' + wall(a, sel); }
    else if (m === 'seen') { var r = a.G[ME] || {}, nx = todo()[0]; h = '<div class="dwd">' + (r.ok ? 'Right! It’s ' : 'It was ') + '<b translate="no">' + esc(a.w) + '</b></div><p class="dhi">' + (r.ok ? 4 - r.ok === 1 ? '+1 point' : '+' + (4 - r.ok) + ' points' : 'No points this time') + '</p>' + (nx ? '<button class="btn" data-c="next">Next drawing</button>' : '') + wall(a, sel); }
    return h;
  }
  var ERASER = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 15l9-9 7 7-7 7H8z"/><path d="M8.500 10.500l7 7M8 20h12"/></svg>';
  function over1() { // what lies on the paper: the words to pick from, or a note
    var a = A(sel), m = mode(); if (m === 'pick') return '<div class="dch"><h3>Pick a word to draw</h3>' + a.ch.map(function (w, i) { return '<button data-c="word" data-i="' + i + '" translate="no">' + esc(w) + '</button>'; }).join('') + '</div>';
    if (m === 'wait') return '<div class="dnt">' + face(of(sel)) + '</div>'; return '';
  }
  function draw() {
    if (!$('ddl') || st !== 'play') return; pick(); var d = D(), s = status(), e = $('dst'); if (e._h !== s) { e._h = s; e.textContent = s; } e.className = 'say' + (A(ME) && !A(ME).done || todo().length ? ' me' : ''); e.style.display = s ? '' : 'none';
    var r = '<span>Round ' + d.rd + ' of ' + d.of + '</span>'; if ($('drd')._h !== r) { $('drd')._h = r; $('drd').innerHTML = r; }
    var t = tabs(); if ($('dtab')._h !== t) { $('dtab')._h = t; $('dtab').innerHTML = t; }
    var o = over1(); if ($('dov')._h !== o) { $('dov')._h = o; $('dov').innerHTML = o; $('dov').className = o ? 'on' : ''; }
    var f = foot(), F = $('dft'), m = mode(); if (F._h !== f) { var typed = $('dgi') && F._m === m + sel ? $('dgi').value : '', had = document.activeElement === $('dgi'); F._h = f; F._m = m + sel; F.innerHTML = f; var g = $('dgi'); if (g) { g.value = typed; if (had) g.focus(); $('dgf').onsubmit = function (ev) { ev.preventDefault(); Games.doodle.act('guess'); }; } }
    cv.style.cursor = m === 'draw' ? 'crosshair' : ''; dirty = true;
  }
  // drawing with a finger
  function at(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1024, (e.clientY - r.top) / r.height * 1024]; }
  function down(e) { if (st !== 'play' || mode() !== 'draw' || cur) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} cur = { id: e.pointerId, c: rub ? 9 : pal, z: rub ? Math.min(3, pen + 1) : pen, P: [at(e)] }; dirty = true; }
  function move(e) { if (!cur || e.pointerId !== cur.id) return; e.preventDefault(); var E = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; (E.length ? E : [e]).forEach(function (q) { var p = at(q), l = cur.P[cur.P.length - 1]; if (Math.abs(p[0] - l[0]) + Math.abs(p[1] - l[1]) > 5) cur.P.push(p); }); dirty = true; }
  function lift(e) {
    if (!cur || e.pointerId !== cur.id) return; var c = cur, a = A(ME); cur = null; dirty = true; if (!a || mode() !== 'draw') return;
    for (var i = 0; i < c.P.length; i += 399) { var s = enc(c.c, c.z, c.P.slice(i ? i - 1 : 0, i + 399)); if (!send({ op: 'ink', s: s })) { toast('No connection. Try again.'); break; } a.L.push(s); } draw(); // pieces of 400 points at most
  }
  var HOW = '<p>Everybody gets <b>three secret words</b> and picks one to draw. You all draw at the same time, then guess each other’s drawings.</p><p>Type what you think it is. You get <b>three guesses</b> for each drawing: right the first time is 3 points, then 2, then 1. The artist gets 1 point for everyone who gets it.</p><p>No hurry: play together right now, or draw today and guess tomorrow. The next round starts when everyone is done.</p>';
  Games.doodle = {
    name: 'Doodle Post', stay: true, calm: function () { return !$('dcv') || mode() !== 'draw'; }, linger: 1800, first: '2', how: 'Everyone draws a secret word, then guesses the others’ drawings. 2 to 8 players. Play live, or draw today and guess tomorrow.',
    wait: function (on) { return on.length < 2 ? 'Waiting for one more' : ''; },
    lobby: function () { var o = opt || '2'; return '<div class="lvs">' + [['1', 'Quick', '1 drawing each'], ['2', 'Normal', '2 drawings each'], ['3', 'Long', '3 drawings each']].map(function (a) { return '<button data-o="' + a[0] + '" class="' + (a[0] === o ? 'on' : '') + '">' + a[1] + '<small>' + a[2] + '</small></button>'; }).join('') + '</div>'; },
    begin: function () {
      menu = ''; sel = ''; pinned = false; cur = null; drawn = {}; seenN = D().last ? D().last.n : 0; rdWas = D().rd;
      $('game').innerHTML = '<div id="ddl"><div id="drd"></div><div id="dst" class="say"></div><div id="dtab"></div><div id="dpw"><canvas id="dcv"></canvas><div id="dov"></div></div><div id="dft"></div></div>';
      cv = $('dcv'); x = cv.getContext('2d'); cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
      $('dtab').onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) choose(b.dataset.t); };
      $('ddl').onclick = function (e) { var b = e.target.closest('[data-c]'); if (b && !b.disabled) Games.doodle.act(b.dataset.c, b); };
      if (!keep('doodle.how', 0)) { put('doodle.how', 1); menu = 'how'; } size(); if (st === 'play') draw();
    },
    state: function (prev, back) {
      if (st !== 'play') { menu = menu === 'set' ? '' : menu; return; } var d = D(), l = d.last, was = prev && prev.phase === 'play' ? prev.D : null;
      if (l && l.n !== seenN) { seenN = l.n; if (was && !back) { if (l.of === ME && l.r === 'ok') { sfx('them'); toast(of(l.k).name + ' got your drawing!'); } else if (l.k === ME) { if (l.r === 'ok') sfx('got'); else { var a = A(l.of); sfx(a && fin(a, ME) ? 'oops' : 'them'); if (!(a && fin(a, ME))) toast('Not quite'); } if (A(l.of)) { sel = l.of; pinned = true; } } } } // stay with it, to see how it went
      if (d.rd !== rdWas) { rdWas = d.rd; pinned = false; sel = ''; drawn = {}; if (was && !back) { sfx('turn'); menu = 'recap'; } }
      if (was) for (var k in d.A) if (was.A[k] && was.A[k].L.length > d.A[k].L.length) drawn[k] = 0; // an undo or a fresh start: draw it again
      draw();
    },
    msg: function (m) {
      if (m.op === 'ink' && S && st === 'play') { var a = A(m.k); if (a && m.i === a.L.length) { a.L.push(m.s); draw(); } }
      if (m.op === 'bad') toast(m.t, 3000);
      if (m.op === 'full') { var b = A(ME); if (b && b.L.length) b.L.pop(); toast('This drawing is full. Post it, or undo a little.', 3000); draw(); }
    },
    chip: function (p) { return st === 'lobby' ? '' : '<i>' + p.w + '</i>'; },
    tapChip: function (k) { var p = of(k), a = A(k); if (st !== 'play') return toast(nm(k)); toast(a && !a.done ? (k === ME ? 'You’re still drawing' : p.name + ' is still drawing') : up().indexOf(k) >= 0 ? (k === ME ? 'You have drawings to guess' : p.name + ' is guessing') : (k === ME ? 'You’re all done this round' : p.name + ' is all done this round')); },
    won: function () { return S.win === ME; },
    over: function (back) {
      if (menu) return this.panel(); var P = S.P.filter(function (p) { return p.in; }).sort(function (a, b) { return b.w - a.w; }), w = S.win && of(S.win);
      return (w ? champ(w) : ant('ant')) + '<h2>' + (w ? S.win === ME ? 'You win!' : esc(w.name) + ' wins!' : 'It’s a tie!') + '</h2><div class="rk">' + P.map(function (p) { return '<div>' + face(p) + '<span>' + esc(nm(p.k)) + '</span><b>' + p.w + '</b></div>'; }).join('') + '</div><button class="btn" data-r="gal">See all the drawings</button><button class="btn sec" data-r="again">Play again</button>' + back;
    },
    panel: function () {
      var d = S && S.D, x2 = '<button class="btn pl" data-r="shut">Close</button>'; if (!menu || st === 'lobby') return '';
      if (menu === 'how') return '<h2>How to play</h2><div class="hw">' + HOW + '</div><button class="btn" data-r="shut">Got it</button>';
      if (menu === 'recap') { var R = d.past[d.past.length - 1] || {}; return '<h2>Round ' + (d.rd - 1) + ' is done</h2><div class="drc">' + Object.keys(R).map(function (k) { var a = R[k], G2 = Object.keys(a.G).filter(function (g) { return a.G[g].ok; }); return '<div>' + face(of(k)) + '<span><b translate="no">' + esc(a.w) + '</b><small>' + (k === ME ? 'You drew it' : of(k).name + ' drew it') + '</small><small>' + (G2.length ? 'Got it: ' + names(G2) : 'Nobody got it') + '</small></span></div>'; }).join('') + '</div><button class="btn" data-r="shut">' + (d.rd <= d.of ? 'On to round ' + d.rd : 'Close') + '</button>'; }
      if (menu === 'gal') return '<h2>All the drawings</h2><div class="dga">' + d.past.map(function (R2) { return Object.keys(R2).map(function (k) { var a = R2[k]; return '<figure><img alt="" src="' + thumb(k, a.L) + '"><figcaption>' + face(of(k)) + '<b translate="no">' + esc(a.w) + '</b></figcaption></figure>'; }).join(''); }).join('') + '</div><button class="btn" data-r="shut">Back to the results</button>';
      if (menu === 'set') { var U = up(), gone = st === 'play' && U.length && U.indexOf(ME) < 0 && U.every(function (k) { return !of(k).on; }); return '<h2>Settings</h2><div class="pick"><button data-r="how"><span>How to play</span></button><button data-r="snd" role="switch" aria-checked="' + sound + '"><span>Sound effects</span><s class="' + (sound ? 'on' : '') + '"></s></button>' + (gone ? '<button data-r="skip1"><span>Go on without them<small>' + esc(names(U)) + (U.length > 1 ? ' aren’t' : ' isn’t') + ' here right now</small></span></button>' : '') + '</div>' + x2; }
      return '';
    },
    gear: function () { if (st === 'lobby') return; menu = 'set'; panel(); }, shut: function () { menu = ''; panel(); },
    act: function (a, b) {
      var me = A(ME);
      if (a === 'word') { send({ op: 'pick', i: +b.dataset.i }); return; }
      if (a === 'col') { pal = +b.dataset.i; rub = false; return draw(); } if (a === 'pen') { pen = +b.dataset.i; rub = false; return draw(); } if (a === 'rub') { rub = !rub; return draw(); }
      if (a === 'undo') { if (me && me.L.length && send({ op: 'undo' })) { me.L.pop(); drawn[ME] = 0; draw(); } return; }
      if (a === 'clear') { if (me && me.L.length) ask(T('Start over? Your drawing will be wiped.'), 'Start over', function () { if (send({ op: 'clear' })) { me.L = []; drawn[ME] = 0; draw(); } }); return; }
      if (a === 'post') { if (me && me.L.length && !send({ op: 'post' })) toast('No connection. Try again.'); pinned = false; return; }
      if (a === 'guess') { var i = $('dgi'), w = i ? i.value.trim() : ''; if (!w) { toast('Type a guess first'); if (i) i.focus(); return; } if (!send({ op: 'guess', k: sel, w: w })) return toast('No connection. Try again.'); i.value = ''; return; }
      if (a === 'pass') { var kk = sel; ask(T('Give up on this one? You’ll see the word, with no points.'), 'Give up', function () { send({ op: 'pass', k: kk }); }); return; }
      if (a === 'next') { var n = todo()[0]; if (n) choose(n); return; }
      if (a === 'snd') { flip(); return panel(); } if (a === 'skip1') { menu = ''; send({ op: 'skip' }); return panel(); }
      if (a === 'shut') { menu = ''; return panel(); } menu = a === 'how' || a === 'gal' ? a : ''; panel();
    },
    resize: size,
    frame: function () { // draws the paper: the strokes so far, new ones drawn in bit by bit, and the line under your finger
      if (!cv || st !== 'play' || !sel) return; var a = A(sel); if (!a) return; var all = pts(a), k = sel, n = k === ME ? all : drawn[k] || 0; // somebody else's drawing comes in line by line, the first time too
      if (n < all) { n = Math.min(all, n + Math.max(2, (all - n) * .08)); dirty = true; } drawn[k] = n; if (!dirty) return; dirty = false;
      paint(x, a.L, k === ME ? undefined : n); if (cur && k === ME) ink(x, { c: cur.c, z: cur.z, P: cur.P });
    },
    dbg: function () { return { enc: enc, dec: dec, mode: mode, sel: function () { return sel; }, choose: choose, todo: todo, up: up }; }
  };
})();
