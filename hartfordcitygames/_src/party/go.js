// Go: the board, aiming with a finger, hints, counting, and the computer's thinking. The rules (server/src/goban.js) and the computer (server/src/gobot.js) are the same files the server tests use
var Go = (function () {
  /*GOBAN*/
  /*GOBOT*/
  return { near: near, group: group, put: put, replay: replay, why: why, area: area, stars: stars, closed: closed, HMAX: HMAX, KOMI: KOMI, future: future, lost: lost, think: think };
})();
(function () {
  var ghost = -1, menu = '', look = false, view = null, zoomIn = false, seen = null, seenAt = '', job = 0, jobAt = '', over = null, overAt = '', was = {}, px = 20, fin = {}, two = 0, hold = null, goneT = 0;
  function D() { return S.D; }
  function foe() { return D().b === ME ? D().w : D().b; }
  function mine() { return D().b === ME ? 1 : 2; }
  function my() { return st === 'play' && D().stage === 'play' && D().turn === ME; }
  function inn() { return !!of(ME).in; }
  function half(x) { var n = Math.floor(x); return (n || x === n ? n : '') + (x > n ? '½' : ''); }
  function pl(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function hints() { return keep('go.hints', true); }
  function past() { var d = D(), k = d.M.length + '/' + d.n + '/' + d.z; if (d.seen) return new Set(d.seen); if (seenAt !== k || !seen) { seenAt = k; seen = Go.replay(d.z, d.h, d.M).seen; } return seen; }
  function no(i) { return Go.why(D().B, D().z, i, mine(), past()); }

  // ---- the picture. One step between two lines is 10 wide
  function at(i) { var n = D().z; return [i % n * 10 + 7, (i / n | 0) * 10 + 7]; }
  function side() { return D().z * 10 + 4; }
  function stone(i, c, k) { var p = at(i); return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.750" class="' + (c === 1 ? 'gob' : 'gow') + (k ? ' ' + k : '') + '"/>'; }
  function board() {
    var d = D(), n = d.z, L = side(), e = n * 10 - 3, s = '<rect x="0" y="0" width="' + L + '" height="' + L + '" rx="3.500" fill="#e9b765"/><path d="M0 ' + L * .22 + 'Q' + L * .4 + ' ' + L * .16 + ' ' + L + ' ' + L * .27 + 'M0 ' + L * .58 + 'Q' + L * .6 + ' ' + L * .66 + ' ' + L + ' ' + L * .55 + 'M0 ' + L * .86 + 'Q' + L * .5 + ' ' + L * .79 + ' ' + L + ' ' + L * .88 + '" fill="none" stroke="#dba650" stroke-width="' + L * .05 + '" opacity=".45"/><path d="', i, x;
    for (i = 0; i < n; i++) { x = i * 10 + 7; s += 'M7 ' + x + 'H' + e + 'M' + x + ' 7V' + e; } s += '" stroke="#7a5420" stroke-width=".550" fill="none"/>'; Go.stars(n).forEach(function (j) { var p = at(j); s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.250" fill="#7a5420"/>'; });
    var cnt = d.stage !== 'play' && d.dead && (d.how !== 'resign'), dead = {}, last = d.M[d.M.length - 1]; if (cnt) d.dead.forEach(function (j) { dead[j] = 1; });
    d.B.forEach(function (c, j) { if (c) s += stone(j, c, dead[j] ? 'god' : ''); }); if (goneT > Date.now()) d.last.forEach(function (j) { s += stone(j, D().M.length % 2 === (d.h ? 1 : 0) ? 1 : 2, 'gox'); });
    if (cnt || d.own) { var own = d.own || Go.area(d.B, n, d.dead || []).own; own.forEach(function (c, j) { if (!c || d.B[j] && !dead[j]) return; var p = at(j); s += '<rect x="' + (p[0] - 1.9) + '" y="' + (p[1] - 1.9) + '" width="3.800" height="3.800" rx=".8" class="' + (c === 1 ? 'got1' : 'got2') + '"/>'; }); }
    else if (last >= 0 && d.B[last]) { var q = at(last); s += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="2" fill="none" stroke="' + (d.B[last] === 1 ? '#ffc93c' : '#d62e67') + '" stroke-width="1.100"/>'; }
    (d.dots || []).forEach(function (j) { var p = at(j); s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.600" class="gdt"/>'; }); return s;
  }
  function marks() { // the stone that isn't placed yet, and groups in danger
    var s = '', d = D(), h = danger(); if (h) h.s.forEach(function (j) { var p = at(j); s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.700" class="' + (h.mine ? 'gwn' : 'gwn t') + '"/>'; });
    if (ghost >= 0 && my()) { var p = at(ghost), bad = no(ghost), L = side(); s += '<path d="M' + p[0] + ' 4V' + (L - 4) + 'M4 ' + p[1] + 'H' + (L - 4) + '" stroke="' + (bad ? '#c0234f' : '#fff8e9') + '" stroke-width=".9" opacity=".85"/>' + (bad ? '<path d="M' + (p[0] - 3) + ' ' + (p[1] - 3) + 'l6 6m0 -6l-6 6" stroke="#c0234f" stroke-width="1.900" stroke-linecap="round"/>' : stone(ghost, mine(), 'gog')); } return s;
  }
  // hints for beginners: the one group that matters most. s: its stones, go: the point
  function danger() {
    var d = D(); if (!hints() || !my() || d.les || ghost >= 0) return null; var c = mine(), A = null, B = null, done = {}; d.B.forEach(function (x, i) { if (!x || done[i]) return; var g = Go.group(d.B, d.z, i); g.s.forEach(function (j) { done[j] = 1; }); if (g.l.length !== 1 || no(g.l[0])) return; if (x === c) { if (!A || g.s.length > A.s.length) A = { s: g.s, l: g.l[0], mine: true }; } else if (!B || g.s.length > B.s.length) B = { s: g.s, l: g.l[0] }; });
    if (B && (!A || B.s.length >= A.s.length)) return B; if (A && (Go.put(d.B, d.z, A.l, c) ? Go.group(Go.put(d.B, d.z, A.l, c).B, d.z, A.l).l.length : 0) > 1) return A; return B;
  }
  function ended() { // does it look finished? Worked out once per move, with a few quick games
    var d = D(), k = S.code + d.n; if (overAt === k) return over; overAt = k; over = null; if (d.M.length < d.z * 2) return null; var f = Go.future(d.B, d.z, d.z > 13 ? 50 : 90), m; f.step(1e9); var L = Go.lost(d.B, d.z, f.own, Go.group), R = d.B.slice(); L.forEach(function (i) { R[i] = 0; }); m = Go.closed(R, d.z); if (m < 0) return null;
    var sure = R.every(function (c, i) { return !c || Math.abs(f.own[i]) > .55; }); over = sure ? { mid: m } : null; return over;
  }
  function tip() {
    var d = D(), n = esc(of(foe()).name), L = d.M.length, last = d.M[L - 1], h; if (d.les) return ghost >= 0 && my() ? why(no(ghost)) : '';
    if (st === 'done') return d.how === 'resign' ? '' : 'Squares show who owns each point. Faded stones were lost.';
    if (d.stage === 'count') return !d.dead ? '' : d.odd ? 'Take ' + n + '’s count, or play on and show that you’re right.' : d.ok[ME] ? '' : !inn() ? '' : Go.area(d.B, d.z, d.dead).t[0] > 3 ? Go.area(d.B, d.z, d.dead).t[0] + ' points belong to nobody, because both colors touch them. Is a stone there lost? Tap it, or play on.' : d.by && d.by !== ME && d.guess && d.dead.join() !== d.guess.join() ? n + ' changed which stones are lost. Is it right like this?' : !d.dead.length ? 'No lost stones found. If one can’t be saved, tap it.' : 'Faded stones can’t be saved, so they count as taken. Not right? Tap a group to change it.';
    if (my() && ghost >= 0) { var w = no(ghost); if (w) return why(w); var r = Go.put(d.B, d.z, ghost, mine()); if (r.took.length) return 'This takes ' + pl(r.took.length, 'stone') + '.'; if (hints()) { if (Go.group(r.B, d.z, ghost).l.length === 1) return 'Careful: that could be taken right away.'; } return ''; }
    if (d.by && d.back === L && L) return my() ? 'You’re playing on. Show which stones are safe or lost.' : 'The game goes on, to settle which stones are safe.';
    if (my() && last === -1 && L > d.back) return n + ' passed. If you pass too, the game ends and you count.';
    if (my() && hints()) { h = danger(); if (h) return h.mine ? (h.s.length > 1 ? 'These stones have' : 'This stone has') + ' one open point left. Add a stone there, or let ' + (h.s.length > 1 ? 'them' : 'it') + ' go.' : 'You can take ' + (h.s.length > 1 ? 'these ' + h.s.length + ' stones' : 'this stone') + ': one open point is left.'; if (L < 2) return 'Start near a corner, two or three lines in. Corners are the easiest to surround.'; h = ended(); if (h) return h.mid ? 'Only points between the walls are left. Each is worth one.' : 'All borders look closed. Nothing left to gain? Then pass.'; }
    if (!L) return d.h ? 'Black starts with ' + d.h + ' stones on the board.' : ''; if (last === -1) return d.turn === ME ? n + ' passed.' : ''; if (d.last.length) return (d.turn === ME ? n : 'You') + ' took ' + pl(d.last.length, 'stone') + '.'; return '';
  }
  function why(w) { return w === 'self' ? 'Not there: your stone would have no open points.' : w === 'ko' ? 'Ko: you can’t take back right away. Play somewhere else first.' : w === 'full' ? 'There’s a stone already.' : ''; }
  function status() {
    var d = D(), n = esc(of(d.turn).name); if (d.les) return ''; if (st === 'done') return S.win === ME ? 'You won' : esc(of(S.win).name) + ' won'; if (d.stage === 'count') return !d.dead ? 'Both passed. Looking for lost stones…' : d.odd ? esc(of(foe()).name) + ' sees it differently' : d.ok[ME] ? 'Waiting for ' + esc(of(foe()).name) + ' to agree' : inn() ? 'Both passed. Does this look right?' : 'They’re counting'; return my() ? 'Your turn, you’re ' + (mine() === 1 ? 'Black' : 'White') : of(d.turn).bot ? n + ' is thinking…' : n + '’s turn';
  }
  function dot(c) { return '<svg class="gsi" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" class="' + (c === 1 ? 'gob' : 'gow') + '"/></svg>'; }
  function tally() { var d = D(), a = Go.area(d.B, d.z, d.dead || []); return { a: a, b: a.s[1] + a.t[1], w: a.s[2] + a.t[2] + d.komi }; }
  function sums() { var d = D(), t; if (d.les && !d.sum || d.stage === 'play' || !d.dead || d.how === 'resign') return ''; t = tally(); return '<div class="gsm">' + [[d.b, 1, t.b], [d.w, 2, t.w]].map(function (x) { return '<div class="' + (x[2] === Math.max(t.b, t.w) ? 'up' : '') + '">' + dot(x[1]) + '<span>' + esc(nm(x[0])) + '</span><b>' + half(x[2]) + '</b></div>'; }).join('') + '</div>'; }
  function foot() {
    var d = D(), two = function (a, b) { return '<div class="two">' + a + b + '</div>'; }, b = function (k, t, c, x) { return '<button class="btn' + (c ? ' ' + c : '') + '" data-h="' + k + '"' + (x ? ' disabled' : '') + '>' + t + '</button>'; }; if (st === 'done') return b('res', 'Results');
    if (d.ask) return two(b('a0', d.ask[0], 'sec'), b('a1', d.ask[1], 'sec')); if (d.les && d.stage === 'play' && !my()) return ''; if (!inn()) return '';
    if (d.stage === 'count') return d.les || !d.dead ? '' : d.odd ? two(b('more', 'Play on', 'sec'), b('same', 'Use ' + esc(of(foe()).name) + '’s count')) : d.ok[ME] ? b('more', 'Play on instead', 'sec') : two(b('more', 'Play on', 'sec'), b('ok', 'Looks right'));
    var bad = ghost < 0 || !!no(ghost); if (!my()) return ''; return d.les === 'pass' ? b('pass', 'Pass') : d.les ? b('put', ghost < 0 ? 'Tap a point' : 'Place stone', '', bad) : two(b('pass', 'Pass', 'sec'), b('put', ghost < 0 ? 'Tap a point' : 'Place stone', '', bad));
  }
  function put1(id, h) { var e = $(id); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } }
  function draw() {
    if (!$('gob')) return; var s = status(), d = D(); $('gst').className = 'say' + (my() || d.stage === 'count' && inn() && !d.ok[ME] && st === 'play' ? ' me' : ''); $('gst').style.display = s ? '' : 'none'; put1('gst', s); put1('gsc', board()); put1('gsm', sums()); pen(); put1('gzm', zoomable() ? view || zoomIn ? BACKZ : ZOOM : ''); $('gzm').classList.toggle('on', zoomIn || !!view); $('gzm').setAttribute('aria-label', view || zoomIn ? 'Whole board' : 'Zoom in'); $('gzm').style.display = zoomable() ? '' : 'none'; size();
  }
  function pen() { put1('ggh', marks()); var t = zoomIn && !view ? 'Tap the part you want to see up close.' : tip(); put1('gtt', t); put1('gft', foot()); var l = $('glp').firstChild; if (l && hold && hold.aim) lens(); }
  var ZOOM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21M7.500 10.500h6M10.500 7.500v6"/></svg>', BACKZ = ZOOM.replace('M10.500 7.500v6', '');
  function zoomable() { return !D().les && D().z > 9; }
  function size() { // the board gets the largest square that fits
    var e = $('gbx'), L = side(), w; if (!e) return; w = Math.floor(Math.min(e.clientWidth, e.clientHeight)); if (w > 0) { $('gbd').style.width = $('gbd').style.height = w + 'px'; } px = w / L * 10; var v = view || { x: 0, y: 0, w: L }; $('gsv').setAttribute('viewBox', v.x.toFixed(2) + ' ' + v.y.toFixed(2) + ' ' + v.w.toFixed(2) + ' ' + v.w.toFixed(2)); $('gbd').classList.toggle('in', !!view);
  }
  function setView(cx, cy, w) { var L = side(); w = Math.max(74, w); if (w > L * .96) { view = null; } else view = { w: w, x: Math.max(0, Math.min(L - w, cx - w / 2)), y: Math.max(0, Math.min(L - w, cy - w / 2)) }; }
  function spot(x, y) { var r = $('gbd').getBoundingClientRect(), v = view || { x: 0, y: 0, w: side() }; return [v.x + (x - r.left) / r.width * v.w, v.y + (y - r.top) / r.height * v.w]; }
  function pointAt(x, y) { var p = spot(x, y), n = D().z, a = Math.round((p[0] - 7) / 10), b = Math.round((p[1] - 7) / 10); return a < -1 || b < -1 || a > n || b > n ? -1 : Math.max(0, Math.min(n - 1, b)) * n + Math.max(0, Math.min(n - 1, a)); }
  // ---- fingers. On the whole board a finger aims, and a lens shows what's under it. Up close a finger moves the board, and a tap aims. Two fingers zoom
  function down(e) {
    if (e.target.closest('#gzm')) return; fin[e.pointerId] = [e.clientX, e.clientY]; try { $('gbd').setPointerCapture(e.pointerId); } catch (x) {} var K = Object.keys(fin); if (K.length === 2 && zoomable()) { if (hold && hold.aim) { ghost = hold.was; } var a = fin[K[0]], b = fin[K[1]], v = view || { x: 0, y: 0, w: side() }; two = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, w: v.w, c: spot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }; hold = null; $('glp').innerHTML = ''; pen(); return; } if (K.length > 1) return;
    hold = { x: e.clientX, y: e.clientY, was: ghost, v: view && { x: view.x, y: view.y }, aim: !view && !zoomIn && my() }; if (hold.aim) aim(e);
  }
  function aim(e) { var i = pointAt(e.clientX, e.clientY); hold.fx = e.clientX; hold.fy = e.clientY; if (i < 0) return; if (i !== ghost) { ghost = i; tone(700, 0, .03, .03); } pen(); lens(); }
  function lens() { // what's under the finger, larger, above it
    if (px >= 30 || !hold || !hold.aim) return put1('glp', ''); var r = $('gbd').getBoundingClientRect(), p = at(ghost), w = 46, h = '<svg viewBox="' + (p[0] - w / 2) + ' ' + (p[1] - w / 2) + ' ' + w + ' ' + w + '"><rect x="-99" y="-99" width="500" height="500" fill="#17505a"/><use href="#gsc"/><use href="#ggh"/></svg>', e = $('glp'), x = Math.max(66, Math.min(r.width - 66, hold.fx - r.left)), y = hold.fy - r.top - 108; if (y < -30) { y = Math.max(40, hold.fy - r.top); x = x < r.width / 2 ? Math.min(r.width - 66, x + 124) : Math.max(66, x - 124); } e.style.left = x + 'px'; e.style.top = y + 'px'; put1('glp', h);
  }
  function move(e) {
    if (!fin[e.pointerId]) return; fin[e.pointerId] = [e.clientX, e.clientY]; var K = Object.keys(fin); if (two && K.length === 2) { var a = fin[K[0]], b = fin[K[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, w = Math.min(side(), two.w * two.d / d), r = $('gbd').getBoundingClientRect(), mx = ((a[0] + b[0]) / 2 - r.left) / r.width, my1 = ((a[1] + b[1]) / 2 - r.top) / r.height; w = Math.max(74, w); setView(two.c[0] + w * (.5 - mx), two.c[1] + w * (.5 - my1), w); zoomIn = false; draw(); return; }
    if (!hold) return; if (hold.aim) return aim(e); var dx = e.clientX - hold.x, dy = e.clientY - hold.y; if (!hold.pan && Math.hypot(dx, dy) > 9) hold.pan = true; if (hold.pan && view) { var q = view.w / $('gbd').getBoundingClientRect().width; setView(hold.v.x - dx * q + view.w / 2, hold.v.y - dy * q + view.w / 2, view.w); size(); }
  }
  function up(e) {
    if (!fin[e.pointerId]) return; delete fin[e.pointerId]; if (two) { if (!Object.keys(fin).length) { two = 0; draw(); } return; } var h = hold; hold = null; put1('glp', ''); if (!h) return; if (e.type === 'pointercancel') { ghost = h.was; return pen(); } if (h.aim) { pen(); told(); return; } if (h.pan) return;
    if (zoomIn && !view) { var p = spot(e.clientX, e.clientY); zoomIn = false; setView(p[0], p[1], 92); return draw(); } Games.go.tap(pointAt(e.clientX, e.clientY));
  }
  function told() { if (LES && LES.aimed) LES.aimed(ghost); }
  // ---- thinking, in small bites so the phone stays quick
  function work(key, j, done) { if (jobAt === key) return; jobAt = key; var id = ++job, t0 = Date.now(); (function go() { if (id !== job || !S || !G) return; if (j.step(14)) { setTimeout(function () { if (id === job && S) done(); }, Math.max(0, 650 - (Date.now() - t0))); } else setTimeout(go, 0); })(); }
  function think() {
    var d = D(), q, key; if (st !== 'play' || d.les || !inn()) { job++; jobAt = ''; return; } q = of(foe()); key = S.code + '/' + d.n + '/' + d.stage;
    if (d.stage === 'count' && !d.guess) { var f = Go.future(d.B, d.z, d.z > 13 ? 200 : 300); return work(key, f, function () { jobAt = ''; send({ op: 'guess', n: D().n, dead: Go.lost(d.B, d.z, f.own, Go.group) }); }); }
    if (d.stage === 'play' && q.bot && d.turn === q.k) { var r = Go.replay(d.z, d.h, d.M), L = d.M.length, J = Go.think({ B: d.B, n: d.z, c: r.c, komi: d.komi, last: L ? d.M[L - 1] : -1, passed: L > d.back && d.M[L - 1] === -1, seen: r.seen, lv: q.bot - 1, most: 3500, salt: Math.random() * 1e9 | 0, put: Go.put, group: Go.group, area: Go.area }); return work(key, J, function () { jobAt = ''; send(J.move < 0 ? { op: 'pass', as: 'bot', n: d.n } : { op: 'play', as: 'bot', i: J.move, n: d.n }); }); }
    job++; jobAt = '';
  }
  // ---- words
  var HOW = '<p>Take turns placing stones where the lines cross. Stones never move.</p><p><b>Surround</b> a stone or a connected group on every side along the lines, and it comes off the board.</p><p>You can’t place a stone where it has no open point, unless it takes something. And you can’t bring back the board as it was before <b>(ko)</b>.</p><p>When nothing is left to gain, both <b>pass</b>. Then every stone on the board and every empty point you surround is worth <b>one point</b>. White goes second and gets <b>7½ extra</b>.</p>';
  function unseen() { return S.P.filter(function (p) { return p.in && !p.bot && p.k !== ME && !(S.seen || {})[p.k]; }); }
  function table() { // how the points add up
    var d = D(), t = tally(), row = function (n, a, b, c) { return '<tr' + (c ? ' class="' + c + '"' : '') + '><th>' + n + '</th><td>' + a + '</td><td>' + b + '</td></tr>'; }; return '<table class="gtb"><tr><th></th><td>' + dot(1) + esc(nm(d.b)) + '</td><td>' + dot(2) + esc(nm(d.w)) + '</td></tr>' + row('Stones on the board', t.a.s[1], t.a.s[2]) + row('Points surrounded', t.a.t[1], t.a.t[2]) + row(d.h ? 'For breaking ties' : 'For going second', '–', half(d.komi)) + row('Total', half(t.b), half(t.w), 'tot') + '</table>';
  }
  function opts() { var m = /^(9|13|19)-(\d)-(.*)$/.exec(opt) || [0, '9', '0', ''], z = +m[1], h = Math.min(+m[2], Go.HMAX(z)), k = m[3]; if (h < 2) h = 0; if (!S.P.some(function (p) { return p.k === k; })) k = ME; return { z: z, h: h, k: k }; }
  function setOpt(o) { opt = o.z + '-' + o.h + '-' + (o.h ? o.k : ''); put('opt.go', opt); panel(); }

  Games.go = {
    name: 'Go', stay: true, bots: true, max: 2, first: '9-0-', how: 'Surround more of the board than the other player. Easy rules, endless ideas. For 2, and the game waits for you, even for days.',
    calm: function () { return !view && !my(); },
    lobby: function () {
      var o = opts(); return '<div class="lvs">' + [[9, 'Quick', '10 min'], [13, 'Medium', '30 min'], [19, 'Full', '1 hour +']].map(function (a) { return '<button data-r="gz" data-i="' + a[0] + '" class="' + (a[0] === o.z ? 'on' : '') + '">' + a[1] + '<small>' + a[0] + ' × ' + a[0] + '</small><small>' + a[2] + '</small></button>'; }).join('') + '</div>' +
        (S.P.length < 2 ? '' : '<div class="ghd"><span>Head start<small>' + (o.h ? 'Extra stones for the weaker player' : 'None, an even game') + '</small></span><button data-r="gh" data-i="-1" aria-label="Less"' + (o.h ? '' : ' disabled') + '>−</button><b>' + o.h + '</b><button data-r="gh" data-i="1" aria-label="More"' + (o.h >= Go.HMAX(o.z) ? ' disabled' : '') + '>+</button></div>' + (o.h ? '<div class="ghw">' + S.P.map(function (p) { return '<button data-r="gw" data-k="' + esc(p.k) + '" class="' + (p.k === o.k ? 'on' : '') + '" aria-pressed="' + (p.k === o.k) + '">' + face(p) + '<span>' + esc(nm(p.k)) + '</span></button>'; }).join('') + '</div>' : ''));
    },
    wait: function (on) { return on.length < 2 ? 'Add a computer or a friend' : opts().z > 9 && S.P.some(function (p) { return p.bot; }) ? 'Computers only play on 9 × 9' : ''; },
    resize: function () { if (!$('gob')) return; var w = innerWidth, h = innerHeight, row = w > 620 && w > h * 1.1; $('app').classList.toggle('wide', w > 620); $('gob').classList.toggle('row', row); size(); },
    begin: function () {
      ghost = -1; menu = ''; look = false; view = null; zoomIn = false; fin = {}; two = 0; hold = null; seen = null; overAt = ''; goneT = 0; was = {}; $('game').innerHTML = '<div id="gob"><div id="gbx"><div id="gbd"><svg id="gsv" role="group" aria-label="The board"><defs><radialGradient id="ggb" cx=".35" cy=".3" r=".8"><stop stop-color="#6a7178"/><stop offset=".55" stop-color="#2a2e32"/><stop offset="1" stop-color="#121416"/></radialGradient><radialGradient id="ggw" cx=".35" cy=".3" r=".9"><stop stop-color="#fff"/><stop offset=".7" stop-color="#f4f1e8"/><stop offset="1" stop-color="#d3cdbd"/></radialGradient></defs><g id="gsc"></g><g id="ggh"></g></svg><div id="glp"></div></div></div><div id="gsd"><div id="gst" class="say" role="status"></div><div id="gsm"></div><div id="gtp"><span id="gtt"></span><button id="gzm"></button></div><div id="gft"></div></div></div>';
      var e = $('gbd'); e.addEventListener('pointerdown', down); e.addEventListener('pointermove', move); e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); e.addEventListener('touchstart', function (v) { v.preventDefault(); }, { passive: false }); $('gft').onclick = function (v) { var b = v.target.closest('[data-h]'); if (b && !b.disabled) Games.go.act(b.dataset.h, b); }; $('gzm').onclick = function () { if (view || zoomIn) { view = null; zoomIn = false; } else zoomIn = true; draw(); }; this.resize();
    },
    tap: function (i) { // a tap on a point
      var d = D(); if (i < 0) return; if (d.stage === 'count' && st === 'play' && d.dead && inn()) { if (d.B[i] && !d.odd) { tone(440, 0, .06, .06); send({ op: 'mark', i: i, n: d.n }); } return; }
      if (!my()) return; ghost = ghost === i && !LES ? -1 : i; tone(700, 0, .03, .03); pen(); told();
    },
    state: function (prev, back) {
      var d = D(), o = prev && prev.phase === 'play' ? prev.D : null, neu = o && !back && o.M && o.M.length !== d.M.length, L = d.M[d.M.length - 1]; if (neu && L >= 0) { tone(d.M.length % 2 ? 520 : 470, 0, .05, .16); tone(190, 0, .07, .12); if (d.last.length) { goneT = Date.now() + 520; setTimeout(function () { if (st !== 'lobby' && $('gob')) draw(); }, 560); sfx('got'); } }
      if (!my() || !o || o.n !== d.n) ghost = -1; if (neu && view && !my()) { view = null; } if (neu) zoomIn = false; if (d.stage !== 'play' && o && o.stage === 'play') { view = null; zoomIn = false; }
      var now = st === 'play' && (my() || d.stage === 'count' && inn() && !!d.dead && !d.ok[ME]), b4 = was.now; was.now = now; if (now && !b4 && o && !back && !d.les) setTimeout(function () { sfx('turn'); }, 120); if (st === 'done') { menu = ''; if (!prev || prev.phase !== 'done') look = false; } draw(); think();
    },
    msg: function () {}, chip: function (p) { if (st === 'lobby') return ''; var d = D(); return !p.in ? '👁' : dot(p.k === d.b ? 1 : 2) + '<b>' + (d.les ? '' : d.took[p.k]) + '</b>'; },
    tapChip: function (k) { var p = of(k), d = D(); if (d.les) return; toast(!p.in ? p.name + ' is watching' : (k === ME ? 'You play ' : p.name + ' plays ') + (k === d.b ? 'Black' : 'White') + (k === ME ? ' and have taken ' : ' and has taken ') + pl(d.took[k], 'stone'), 2600); },
    score: function (p) { return half(p.w || 0); },
    over: function (back) {
      if (look) return ''; var d = D(), w = of(S.win), U = unseen(), g = d.how === 'resign' ? '' : half(Math.abs(d.pts[d.b] - d.pts[d.w])), lose = S.win === d.b ? d.w : d.b;
      return champ(w) + '<h2>' + (S.win === ME ? 'You win!' : esc(w.name) + ' wins!') + '</h2><p>' + (d.how === 'resign' ? (lose === ME ? 'You gave up this time.' : esc(of(lose).name) + ' gave up.') : 'By ' + g + (g === '1' || g === '½' ? ' point' : ' points') + ' on ' + d.z + ' × ' + d.z + '.') + '</p>' + (d.how === 'resign' ? '' : table()) + (U.length ? '<p class="gus">' + esc(U[0].name) + ' will see this next time they open the app.</p>' : of(ME).in ? '<button class="btn" data-r="again">Play again</button>' : '') + '<button class="btn sec" data-r="look">Look at the board</button>' + back;
    },
    panel: function () {
      if (LES && LES.sheet) return LES.sheet(); if (!menu || st === 'lobby') return ''; var x = '<button class="btn pl" data-r="shut">Close</button>';
      if (menu === 'set') return '<h2>Settings</h2><div class="pick"><button data-r="how"><span>How to play</span></button>' + (Learn && !LES ? '<button data-r="learn"><span>Lessons</span></button>' : '') + '<button data-r="hints" role="switch" aria-checked="' + hints() + '"><span>Hints<small>Stones in danger, and when to pass</small></span><s class="' + (hints() ? 'on' : '') + '"></s></button><button data-r="snd" role="switch" aria-checked="' + sound + '"><span>Sound effects</span><s class="' + (sound ? 'on' : '') + '"></s></button>' + (st === 'play' && inn() && !LES ? '<button data-r="resign"><span>Give up this game</span></button>' : '') + '</div>' + x;
      return '<h2>How to play</h2><div class="hw">' + HOW + '</div><button class="btn" data-r="shut">Got it</button>';
    },
    gear: function () { if (st === 'lobby') return; menu = 'set'; panel(); }, shut: function () { menu = ''; if (LES && LES.shut) LES.shut(); panel(); },
    act: function (a, b) {
      var d = D(), n = d && d.n, o;
      if (a === 'gz' || a === 'gh' || a === 'gw') { o = opts(); if (a === 'gz') { o.z = +b.dataset.i; o.h = Math.min(o.h, Go.HMAX(o.z)); } else if (a === 'gw') o.k = b.dataset.k; else { o.h += +b.dataset.i; if (o.h === 1) o.h = +b.dataset.i > 0 ? 2 : 0; } return setOpt(o); }
      if (a === 'put') { if (ghost >= 0 && my() && !no(ghost)) send({ op: 'play', i: ghost, n: n }); }
      else if (a === 'pass') { if (LES) return send({ op: 'pass', n: n }); var L = d.M.length, e = L > d.back && d.M[L - 1] === -1; ask(e ? 'Pass and count? You both passed then, so the game ends and the points are counted.' : 'Pass your turn? If ' + of(foe()).name + ' passes too, the game ends and you count.', 'Pass', function () { if (my() && D().n === n) send({ op: 'pass', n: n }); }); }
      else if (a === 'ok' || a === 'more' || a === 'same') send({ op: a, n: n }); else if (a === 'res') { look = false; N.showAt = 0; panel(); } else if (a === 'look') { look = true; panel(); draw(); }
      else if (a === 'resign') ask('Give up this game? ' + of(foe()).name + ' wins then.', 'Give up', function () { menu = ''; send({ op: 'resign' }); panel(); }); else if (a === 'how' || a === 'set') { menu = a; panel(); } else if (a === 'snd') { flip(); panel(); } else if (a === 'hints') { put('go.hints', !hints()); panel(); draw(); } else if (a === 'shut') this.shut(); else if (LES && LES.act) LES.act(a, b);
    },
    key: function (e) { if (!S || S.g !== 'go' || st === 'lobby' || !my() || !$('panel').classList.contains('hid')) return; var k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], n = D().z; if (k) { if (ghost < 0) ghost = (n * n - 1) / 2; else { var x = ghost % n + k[0], y = (ghost / n | 0) + k[1]; if (x >= 0 && y >= 0 && x < n && y < n) ghost = y * n + x; } e.preventDefault(); pen(); told(); } else if (e.key === 'Enter' && ghost >= 0 && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); this.act('put'); } },
    draw: draw, size: size,
    dbg: function () { return { ghost: ghost, menu: menu, view: view, px: px, tip: tip(), status: status(), danger: danger(), at: function (i) { var r = $('gbd').getBoundingClientRect(), p = at(i), v = view || { x: 0, y: 0, w: side() }; return [r.left + (p[0] - v.x) / v.w * r.width, r.top + (p[1] - v.y) / v.w * r.height]; } }; }
  };
  document.addEventListener('keydown', function (e) { if (G === Games.go) Games.go.key(e); });
})();
