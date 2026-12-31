// Nertz: your 13 on the left, your four piles beside them, your stock at the bottom, and the piles in the middle that everybody builds on at once.
// The table holds the decks and decides who was first (server/src/nertz.js). A move shows at once: it gets a number and waits in Q until the table has
// got to it, and whatever the table says in the meantime is shown with the waiting moves on top. So nothing jumps back while others are playing.
// Cards this phone can't know yet (-1) lie face down until the table says what they are. Tap a card to send it where it fits, or drag it.
(function () {
  /*R*/
  var rank = function (c) { return c % 13; }, suit = function (c) { return (c / 13 | 0) % 4; }, owner = function (c) { return c / 52 | 0; }, red = function (c) { return suit(c) === 1 || suit(c) === 2; };
  var top = function (a) { return a[a.length - 1]; };
  var onF = function (t, c) { return t < 0 ? rank(c) === 0 : suit(t) === suit(c) && rank(t) === rank(c) - 1; };
  var onT = function (P, c) { return !P.length || red(top(P)) !== red(c) && rank(top(P)) === rank(c) + 1; };
  /*ER*/
  var RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SN = ['spades', 'hearts', 'diamonds', 'clubs'];
  var COURT = window.TINY ? { 10: ['jacka', 'jackb', 'jackc', 'jackd'], 11: ['queena', 'queenb', 'queenc', 'queend'], 12: ['kinga', 'kingb', 'kingc', 'kingd'] } : { 10: ['raccoon', 'fox', 'cat', 'owl'], 11: ['satia', 'mom', 'heidi', 'lena'], 12: ['ayman', 'anthony', 'moose', 'gpa'] };
  var Q = [], seq = 0, cw = 60, drag = null, said = null, until = 0;
  function D() { return S.D; }
  function my() { return D().my; }
  function playing() { var d = D(); return st === 'play' && !d.hold && of(ME).in && !!d.my && clock() >= d.t0 - 150; }
  function card(c, y, cl) {
    if (c < 0) return '<div class="cd bk" style="top:' + y + 'px;--c:' + col(ME) + '"></div>'; var r = rank(c), s = suit(c);
    return '<div class="cd s' + s + (r === 9 ? ' ten' : '') + (cl ? ' ' + cl : '') + '" data-c="' + c + '" role="img" aria-label="' + RK[r] + ' of ' + SN[s] + '" style="top:' + y + 'px;--o:' + col(D().order[owner(c)]) + '"><b translate="no">' + RK[r] + '</b><i class="su c' + s + '"></i>' +
      (COURT[r] ? '<img class="crt" alt="" src="' + pic(COURT[r][s]) + '">' : '<i class="su mid c' + s + '"></i>') + '</div>';
  }
  // ---- the rules, on this phone. where a card of mine is: { n: 1 } on the 13, { w: 1 } on the waste, { i: pile, j: place }, or null
  function where(c) { var m = my(); if (!m || !(c >= 0)) return null; if (m.N === c) return { n: 1 }; if (top(m.W) === c) return { w: 1 }; for (var i = 0; i < 4; i++) { var j = m.T[i].indexOf(c); if (j >= 0) return { i: i, j: j }; } return null; }
  function last(at) { return at.n || at.w || at.j === my().T[at.i].length - 1; }
  function fslot(c) { var F = D().F; for (var i = 0; i < F.length; i++) if (onF(F[i], c)) return i; return -1; }
  function ok(c, to, i) { var at = where(c); return !!at && (to === 'f' ? last(at) && fslot(c) >= 0 : i !== at.i && onT(my().T[i], c)); }
  // where a tap sends a card: to the middle if it can go, otherwise onto one of my piles. Cards from a pile only go to an empty space if that lets the one under them go up
  function dest(c) {
    var at = where(c), T = my().T, t; if (!at) return null; if (last(at) && fslot(c) >= 0) return ['f', fslot(c)];
    for (t = 0; t < 4; t++) if (t !== at.i && T[t].length && onT(T[t], c)) return ['t', t];
    if (at.j === undefined || at.j > 0 && fslot(T[at.i][at.j - 1]) >= 0) for (t = 0; t < 4; t++) if (!T[t].length) return ['t', t]; return null;
  }
  function apply(o) { // the same as the table does
    var d = D(), m = d.my, n; if (o.op === 'draw') { if (!m.K) { m.K = m.W.length; m.W = []; } for (n = Math.min(3, m.K); n > 0; n--) { m.K--; m.W.push(-1); } return; } if (o.op !== 'mv') return;
    var at = where(o.c), run = [o.c]; if (at.n) { m.n--; d.n[ME] = m.n; m.N = -1; } else if (at.w) m.W.pop(); else run = m.T[at.i].splice(at.j);
    if (o.to === 'f') d.F[onF(d.F[o.i], o.c) ? o.i : fslot(o.c)] = o.c; else m.T[o.i] = m.T[o.i].concat(run);
  }
  function can(o) { var m = my(); return o.op === 'mv' ? ok(o.c, o.to, o.i) : o.op === 'draw' ? m.K + m.W.length > 0 : true; }
  function tell(o) { o.q = ++seq; Q.push(o); send(o); }
  // ---- moving
  function still() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function el(c) { return $('nz') && $('nz').querySelector('.cd[data-c="' + c + '"]'); }
  function rects(cs) { return cs.map(function (c) { var e = el(c); return e && e.getBoundingClientRect(); }); }
  function fly(cs, R, ms) { // the cards are where they belong already, and come from where they were
    if (still()) return; cs.forEach(function (c, i) { var e = el(c), r = R[i], q; if (!e || !r || !e.animate) return; q = e.getBoundingClientRect(); e.animate([{ transform: 'translate(' + (r.left - q.left) + 'px,' + (r.top - q.top) + 'px) scale(' + r.width / q.width + ')', transformOrigin: '0 0', zIndex: 9 }, { transform: 'none', transformOrigin: '0 0', zIndex: 9 }], { duration: ms || 150, easing: 'cubic-bezier(.2,.8,.3,1)' }); });
  }
  function move(L, t, ms, gap) { if (still()) return; [].forEach.call(L, function (e, i) { if (e.animate) e.animate([{ transform: t, opacity: gap ? 0 : 1 }, { transform: 'none', opacity: 1 }], { duration: ms, delay: gap ? i * gap : 0, easing: 'ease-out', fill: 'backwards' }); }); }
  function shake(c) { sfx('oops'); var e = el(c); if (e && e.animate) e.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], 300); }
  function go(c, to, i, R) {
    if (!ok(c, to, i)) { draw(); return shake(c); } if (to === 'f' && !(i >= 0 && onF(D().F[i], c))) i = fslot(c); var at = where(c), cs = at.j === undefined ? [c] : my().T[at.i].slice(at.j), o = { op: 'mv', c: c, to: to, i: i }; R = R || rects(cs);
    apply(o); tell(o); if (to === 'f') tone(880 + rank(c) * 30, 0, .1, .09); else tone(520, 0, .05, .05); draw(); chips(); fly(cs, R);
  }
  function deal3() { if (!playing() || !can({ op: 'draw' })) return; var o = { op: 'draw' }; apply(o); tell(o); tone(1250, 0, .04, .05); draw(); move($('nw').children, 'translateX(-' + Math.round(cw * 1.1) + 'px)', 120); }
  // ---- how big the cards are: as big as the width allows, and small enough that a pile has room to grow. The middle takes as many rows as leaves the biggest cards
  function size() {
    var e = $('nz'); if (!e || !D().F) return; var flat = innerWidth > 640 && innerHeight < 480; $('app').classList.toggle('wide', flat); e.classList.toggle('flat', flat); // a phone on its side: the middle on the left, my cards on the right
    var W = flat ? (e.clientWidth - 26) / 2 : Math.min(e.clientWidth - 12, 560), H = (e.clientHeight || 500) - (flat ? 15 : 66), n = D().F.length, b = null;
    for (var r = 1; r < 5; r++) { var c = Math.ceil(n / r), f = Math.min(58, Math.floor((W - (c - 1) * 4) / c)), w = Math.min(88, Math.floor((W - 24) / 5), Math.floor((H - (flat ? 0 : r * (f * 1.4 + 4))) / 1.4 / 3.1)), v = Math.min(w, f * 1.45); if (flat && r * (f * 1.4 + 4) > H - 45) f = Math.floor(((H - 45) / r - 4) / 1.4), v = Math.min(w, f * 1.45); if (!b || v > b.v) b = { v: v, c: c, f: f, w: w }; }
    cw = Math.max(30, b.w); e.style.setProperty('--cw', cw + 'px'); e.style.setProperty('--fw', Math.max(22, Math.min(b.f, cw)) + 'px'); e.style.setProperty('--fc', b.c); draw();
  }
  function html(e, h) { if (e && e._h !== h) { e._h = h; e.innerHTML = h; } } // only what has changed, so nothing flickers and cards can finish flying
  function draw() {
    var d = D(), t = $('nt'); if (!t || !d || !d.F) return; var m = d.my, ch = Math.round(cw * 1.4), H, lift = drag && drag.on ? drag.cs : [], F = $('nf');
    if (F.children.length !== d.F.length) F.innerHTML = d.F.map(function (_, i) { return '<div class="slot" data-f="' + i + '"></div>'; }).join(''); H = t.clientHeight || ch * 2; // only now: the middle has its size
    d.F.forEach(function (c, i) { html(F.children[i], c < 0 ? '' : card(c, -2, rank(c) ? 'pl' : '')); });
    if (!m) { [].forEach.call(t.children, function (q) { html(q, ''); }); html($('nst'), ''); html($('nw'), ''); $('nst').className = 'slot'; $('nst').disabled = true; $('ncl').className = 'hid'; return; }
    html($('nn'), m.n ? '<div class="nst' + Math.min(3, m.n) + '">' + card(m.N, 0, lift.indexOf(m.N) >= 0 ? 'lift' : '') + '</div><div class="nct" translate="no">' + m.n + '</div>' : '<div class="slot nok">✓</div>');
    m.T.forEach(function (P, i) { var oy = P.length > 1 ? Math.max(Math.round(ch * .09), Math.min(Math.round(ch * .32), Math.floor((H - ch - 2) / (P.length - 1)))) : 0; html(t.children[i + 1], '<div class="slot"></div>' + P.map(function (c, j) { return card(c, j * oy, lift.indexOf(c) >= 0 ? 'lift' : ''); }).join('')); });
    var K = m.K, W = m.W, s = $('nst'); s.className = K ? 'cd bk' : W.length ? 'slot re' : 'slot'; s.style.setProperty('--c', col(ME)); html(s, K ? '<span>' + K + '</span>' : W.length ? '<span>↺</span>' : ''); s.disabled = !(K || W.length);
    html($('nw'), W.length ? W.slice(-3).map(function (c, i, a) { return '<div style="left:' + Math.round(i * cw * .3) + 'px">' + card(c, 0, (i < a.length - 1 ? 'un ' : '') + (i === a.length - 1 && lift.indexOf(c) >= 0 ? 'lift' : '')) + '</div>'; }).join('') : '');
    $('ncl').className = m.n || st !== 'play' || d.hold ? '' : 'go'; $('nz').classList.toggle('off', !playing());
  }
  function tip() {
    var d = D(), m = d.my, now = clock(), low = null; if (st !== 'play' || d.hold) return ['', 0]; if (!m || !of(ME).in) return ['You’re in from the next round.', 0];
    if (now < d.t0) return ['Get rid of your 13. Tap a card to play it, or drag it.', 0]; if (!m.n) return ['Your 13 are gone! Call Nertz, or keep scoring.', 1];
    if (d.sh) return ['Nobody can play. One card goes to the bottom of every deck.', 1]; if (d.x) return ['No moves left for you right now.', 1];
    d.order.forEach(function (k) { if (k !== ME && of(k).in && d.n[k] <= 3 && (!low || d.n[k] < d.n[low])) low = k; }); if (low) return [d.n[low] ? of(low).name + ' has ' + d.n[low] + ' left!' : of(low).name + ' has none left!', 1];
    if (d.round === 1 && now < d.t0 + 12000) return ['Aces start the piles in the middle.', 0]; if (d.round === 1 && now < d.t0 + 26000) return ['Your four piles go down in alternating colors.', 0];
    return [d.to ? 'Round ' + d.round + ', first to ' + d.to : 'Most points wins.', 0];
  }
  // ---- fingers. The stock turns as soon as it's touched; a card goes when the finger lifts, or follows it
  function wire() {
    var e = $('nz');
    e.addEventListener('pointerdown', function (v) {
      if (drag || !playing()) return; if (v.target.closest('#nst')) { v.preventDefault(); return deal3(); }
      var x = v.target.closest('.cd[data-c]'); if (!x || x.closest('#nf')) return; var c = +x.dataset.c, at = where(c); if (!at) return;
      drag = { c: c, cs: at.j === undefined ? [c] : my().T[at.i].slice(at.j), x0: v.clientX, y0: v.clientY, id: v.pointerId, on: false }; try { e.setPointerCapture(v.pointerId); } catch (z) {}
    });
    e.addEventListener('pointermove', function (v) {
      if (!drag || v.pointerId !== drag.id) return; var dx = v.clientX - drag.x0, dy = v.clientY - drag.y0;
      if (!drag.on) { if (Math.hypot(dx, dy) < 9) return; if (!where(drag.c)) { drag = null; return; } drag.on = true; var g = drag.g = document.createElement('div'); g.id = 'sgh'; g.style.setProperty('--cw', cw + 'px'); drag.cs.forEach(function (c) { var q = el(c); if (!q) return; var r = q.getBoundingClientRect(), n = q.cloneNode(true); n.style.left = r.left + 'px'; n.style.top = r.top + 'px'; g.appendChild(n); }); document.body.appendChild(g); draw(); }
      drag.g.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    });
    var up = function (v) {
      if (!drag || v.pointerId !== drag.id) return; var q = drag, R = null, to = null; drag = null; if (q.g) { R = [].map.call(q.g.children, function (n) { return n.getBoundingClientRect(); }); q.g.remove(); }
      if (v.type !== 'pointerup' || !playing() || !where(q.c)) return draw(); if (!q.on) { to = dest(q.c); return to ? go(q.c, to[0], to[1]) : shake(q.c); }
      var r = R[0], x = r ? r.left + r.width / 2 : v.clientX, a = [], C = $('nt').children; var M = $('nf').getBoundingClientRect(), up2 = $('nz').classList.contains('flat') ? v.clientX < M.right + 4 : v.clientY < M.bottom + 8 || r && r.top + r.height * .3 < M.bottom; if (up2) { var s = document.elementFromPoint(v.clientX, v.clientY), sl = s && s.closest('[data-f]'); if (ok(q.c, 'f')) return go(q.c, 'f', sl ? +sl.dataset.f : -1, R); }
      for (var i = 0; i < 4; i++) { var b = C[i + 1].getBoundingClientRect(); a.push([Math.min(Math.abs(b.left + b.width / 2 - x), Math.abs(b.left + b.width / 2 - v.clientX)), i]); } a.sort(function (m, n) { return m[0] - n[0]; }); // the nearest pile, or the one beside it if only that fits
      if (v.clientY < $('nb').getBoundingClientRect().top + 10) for (i = 0; i < 2; i++) if (a[i][0] < cw * (i ? .75 : .9) && ok(q.c, 't', a[i][1])) return go(q.c, 't', a[i][1], R);
      draw(); fly(q.cs, R, 200);
    };
    e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
    $('nst').onclick = function (v) { if (!v.detail) deal3(); }; // a keyboard
    $('ncl').onclick = function () { if (!playing()) return; if (my().n) return toast('Get rid of your 13 first.', 1600); tell({ op: 'call' }); };
  }
  function shout() { // somebody called: everybody sees it before the points come up
    var d = D(), e = $('ncd'); if (!e) return; until = Date.now() + 1900; drag = null; var g = $('sgh'); if (g) g.remove(); e.innerHTML = d.call ? face(of(d.call)) + '<b>Nertz!</b><span>' + esc(nm(d.call)) + '</span>' : '<b class="sm">Nobody can play any more</b>'; e.className = 'on';
    if (d.call) [523, 784, 1047, 1568].forEach(function (f, i) { tone(f, i * .08, .22, .13); }); else tone(330, 0, .4, .08); setTimeout(function () { e.className = ''; panel(); }, 1900);
  }
  function sign(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n); }
  function points(n) { return n < 0 ? '−' + -n : String(n); }
  Games.nertz = {
    name: 'Nertz', bots: true, max: 6, few: 0, linger: 1950, first: '100',
    how: 'Everybody plays at once, with a deck each. Get rid of your 13 cards, on your own four piles or on the shared ones in the middle. Then call Nertz! Every card in the middle is a point, every one of the 13 you still have costs two.',
    wait: function () { return S.P.length < 2 ? 'Add a computer or a friend' : S.P.length > 6 ? 'At most 6 can play' : ''; },
    lobby: function () { var o = opt || '100'; return '<div class="lvs">' + [['1', 'Quick', 'One round'], ['50', 'Normal', 'First to 50'], ['100', 'Long', 'First to 100']].map(function (a) { return '<button data-o="' + a[0] + '" class="' + (a[0] === o ? 'on' : '') + '">' + a[1] + '<small>' + a[2] + '</small></button>'; }).join('') + '</div>'; },
    begin: function () {
      $('game').innerHTML = '<div id="nz"><div class="say" id="nm"></div><div id="nf" aria-label="Shared piles"></div><div id="nt"><div id="nn" aria-label="Your 13"></div><div class="col"></div><div class="col"></div><div class="col"></div><div class="col"></div></div><div id="nb"><button id="nst" aria-label="Your stock"></button><div id="nw"></div><button id="ncl">Nertz!</button></div><div id="ncd"></div></div>';
      Q = []; said = null; drag = null; until = 0; wire(); size(); setTimeout(size, 60);
    },
    state: function (prev, back) {
      var d = D(), o = prev && prev.D, same = o && prev.phase === 'play' && o.round === d.round, e = d.ev, m0 = same && o.my, w0 = m0 && top(m0.W) === -1, n0 = m0 && m0.n && m0.N === -1; if (d.ack > seq) seq = d.ack; if (!same || back || d.hold) Q = [];
      Q = Q.filter(function (q) { return q.q > d.ack; }); Q = Q.filter(function (q) { if (!can(q)) return false; apply(q); return true; }); // what the table hasn't got to yet, on top
      if (!same || o.F.length !== d.F.length) { size(); setTimeout(size, 60); if (!d.hold && clock() < d.t0) move($('nt').querySelectorAll('.cd'), 'translateY(60px)', 260, 70); } else draw();
      if (w0 && d.my && top(d.my.W) >= 0) move($('nw').querySelectorAll('.cd'), 'rotateY(80deg)', 130); if (n0 && d.my && d.my.N >= 0) move($('nn').querySelectorAll('.cd'), 'rotateY(80deg)', 150);
      if (same && o.shn !== d.shn) { tone(700, 0, .06, .06); tone(500, .07, .06, .06); }
      if (same && e && e.k !== ME && (!o.ev || o.ev.id !== e.id)) { tone(660, 0, .07, .035); var q = $('nf').children[e.i]; q = q && q.firstChild; if (q && q.animate && !still()) q.animate([{ transform: 'scale(1.3)', boxShadow: '0 0 0 3px ' + col(e.k) + ',0 6px 14px rgba(0,0,0,.35)', zIndex: 3 }, { transform: 'none', zIndex: 3 }], { duration: 420, easing: 'ease-out' }); }
      if (same && !o.hold && (d.hold || st === 'done')) shout();
    },
    msg: function (m) { if (m.op !== 'no') return; var w = Q.filter(function (q) { return q.q === m.q; })[0]; Q = Q.filter(function (q) { return q.q !== m.q; }); if (w && w.op === 'mv' && w.to === 'f') { sfx('oops'); toast('Someone got there first!', 1300); } },
    chip: function (p) { var d = D(), n = d.n && d.n[p.k]; return n === undefined || !p.in ? points(p.w) : '<i class="nzc" aria-hidden="true"></i><span class="' + (n <= 3 ? 'hot' : '') + '">' + n + '</span>'; },
    score: function (p) { var r = (D().rs || []).filter(function (x) { return x.k === p.k; })[0]; return (r && D().to ? '<small class="nzp">' + sign(r.pts) + '</small>' : '') + points(p.w); },
    result: function () { var d = D(); return d.call ? esc(nm(d.call)) + ' called Nertz.' : ''; },
    panel: function () {
      var d = D(); if (st !== 'play' || !d.hold || Date.now() < until - 30) return ''; var mine = d.ready.indexOf(ME) >= 0;
      return '<h2>Round ' + d.round + ' is done</h2><p>First to ' + d.to + ' wins.</p><div class="rk nzr">' + S.P.filter(function (p) { return !p.left; }).sort(function (a, b) { return b.w - a.w; }).map(function (p) { var r = d.rs.filter(function (x) { return x.k === p.k; })[0]; return '<div>' + face(p) + '<span>' + esc(nm(p.k)) + (r ? '<small>' + r.up + ' up, ' + r.left + ' left</small>' : '') + '</span>' + (r ? '<em translate="no" class="' + (r.pts < 0 ? 'neg' : '') + '">' + sign(r.pts) + '</em>' : '') + '<b translate="no">' + points(p.w) + '</b></div>'; }).join('') +
        '</div><button class="btn" data-r="nznext"' + (mine ? ' disabled>Waiting for the others' : '>Next round') + '</button><button class="btn pl" data-r="quit">Back</button>';
    },
    act: function (a) { if (a === 'nznext') send({ op: 'next' }); },
    frame: function () { if (!$('nm') || !D().order) return; count(st === 'play' && !D().hold ? D().t0 : 0, 'Ready?'); var t = tip(), m = $('nm'); if (said !== t[0]) m.textContent = said = t[0]; m.classList.toggle('me', !!t[1]); if (playing() !== !$('nz').classList.contains('off')) draw(); },
    resize: size,
    dbg: function () { return { where: where, dest: dest, ok: ok, Q: Q, rules: { onF: onF, onT: onT } }; }
  };
})();
