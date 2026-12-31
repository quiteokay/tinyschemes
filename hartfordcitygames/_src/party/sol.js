// Double Solitaire: your own seven piles and stock, and the piles in the middle that everybody builds on at once. The table holds the decks and
// decides who was first (server/src/sol.js); this phone shows the cards that are face up and sends what its player does. A move shows at once
// and is put right if the table says no. Tap a card to send it where it fits, or drag it.
(function () {
  /*R*/
  var rank = function (c) { return c % 13; }, suit = function (c) { return (c / 13 | 0) % 4; }, owner = function (c) { return c / 52 | 0; }, red = function (c) { return suit(c) === 1 || suit(c) === 2; };
  var top = function (a) { return a[a.length - 1]; };
  var onF = function (F, c) { return F.length ? suit(top(F)) === suit(c) && rank(top(F)) === rank(c) - 1 : rank(c) === 0; };
  var onT = function (P, c) { return P.c.length ? P.u < P.c.length && top(P.c) >= 0 && red(top(P.c)) !== red(c) && rank(top(P.c)) === rank(c) + 1 : rank(c) === 12; };
  /*ER*/
  var RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SN = ['spades', 'hearts', 'diamonds', 'clubs'];
  var COURT = window.TINY ? { 10: ['jacka', 'jackb', 'jackc', 'jackd'], 11: ['queena', 'queenb', 'queenc', 'queend'], 12: ['kinga', 'kingb', 'kingc', 'kingd'] } : { 10: ['raccoon', 'fox', 'cat', 'owl'], 11: ['satia', 'mom', 'heidi', 'lena'], 12: ['ayman', 'anthony', 'moose', 'gpa'] };
  var cw = 48, ch = 67, drag = null, wait = 0, seen = 0, shk = -1, said = null;
  function D() { return S.D; }
  function mine() { return D().T[ME]; }
  function playing() { return st === 'play' && of(ME).in && mine() && clock() >= D().t0 - 150; }
  function whose(c) { return D().order[owner(c)]; }
  function name(c) { return RK[rank(c)] + ' of ' + SN[suit(c)]; }
  function face(c, y, cl) {
    var r = rank(c), s = suit(c); return '<div class="cd s' + s + (r === 9 ? ' ten' : '') + (cl ? ' ' + cl : '') + '" data-c="' + c + '" role="img" aria-label="' + name(c) + '" style="top:' + y + 'px;--o:' + col(whose(c)) + '"><b translate="no">' + RK[r] + '</b><i class="su c' + s + '"></i>' +
      (COURT[r] ? '<img class="crt" alt="" src="' + pic(COURT[r][s]) + '">' : '<i class="su mid c' + s + '"></i>') + '</div>';
  }
  function back(k, y) { return '<div class="cd bk" style="top:' + y + 'px;--c:' + col(k) + '"></div>'; }
  // where card c of mine is: { w: true } on the waste, { i: pile, j: place } in a pile, or null
  function where(c) { var d = D(); if (top(d.W[ME]) === c) return { w: true }; for (var i = 0; i < 7; i++) { var P = d.T[ME][i], j = P.c.indexOf(c); if (j >= 0 && j >= P.u) return { i: i, j: j }; } return null; }
  function fslot(c) { var F = D().F; for (var i = 0; i < F.length; i++) if (onF(F[i], c)) return i; return -1; }
  // where a tap sends a card: up to the middle if it can go, otherwise onto one of my piles (a King to an empty space only if that uncovers something)
  function dest(c) {
    var at = where(c), T = mine(); if (!at) return null; var last = at.w || at.j === T[at.i].c.length - 1;
    if (last && fslot(c) >= 0) return ['f', fslot(c)];
    for (var pass = 0; pass < 2; pass++) for (var t = 0; t < 7; t++) { if (t === at.i || !onT(T[t], c) || !T[t].c.length !== !!pass) continue; if (pass && !at.w && at.j === 0) continue; return ['t', t]; }
    return null;
  }
  function ok(c, to, i) { var at = where(c), T = mine(); if (!at) return false; if (to === 'f') return (at.w || at.j === T[at.i].c.length - 1) && fslot(c) >= 0; return i !== at.i && onT(T[i], c); }
  function apply(c, to, i) { // the same as the table does, at once on this phone
    var d = D(), at = where(c), W = d.W[ME], P = at.w ? null : d.T[ME][at.i], run = at.w ? [c] : P.c.slice(at.j);
    if (to === 'f') { if (!(i >= 0 && onF(d.F[i], c))) i = fslot(c); d.F[i].push(c); of(ME).w++; } else d.T[ME][i].c = d.T[ME][i].c.concat(run);
    if (at.w) W.pop(); else { P.c.length = at.j; if (P.u >= P.c.length && P.u > 0) P.u = P.c.length - 1; }
  }
  function go(c, to, i) {
    if (!ok(c, to, i)) { shake(c); return; } apply(c, to, i); wait = Date.now(); send({ op: 'mv', c: c, to: to, i: to === 'f' ? -1 : i });
    if (to === 'f') tone(880 + rank(c) * 30, 0, .1, .09); else tone(520, 0, .05, .05); draw(); chips();
  }
  function shake(c) { shk = c; sfx('oops'); draw(); setTimeout(function () { shk = -1; draw(); }, 420); }
  function size() {
    var e = $('sol'); if (!e) return; var W = Math.min(e.clientWidth - 12, 560), n = D().F.length, cols = n <= 8 ? n : Math.ceil(n / 2);
    cw = Math.min(76, Math.floor((W - 6 * 5) / 7)); ch = Math.round(cw * 1.4); var fw = Math.min(cw, Math.floor((W - (cols - 1) * 4) / cols));
    e.style.setProperty('--cw', cw + 'px'); e.style.setProperty('--fw', fw + 'px'); e.style.setProperty('--fc', cols); draw();
  }
  function draw() {
    var d = D(), e = $('stb'); if (!e || !d || !d.T) return; var T = d.T[ME] || [], H = e.clientHeight || 400, me = of(ME), can = playing();
    $('sf').innerHTML = d.F.map(function (F, i) { var c = top(F); return '<div class="slot" data-f="' + i + '">' + (c === undefined ? '' : face(c, -2, (c === seen ? 'pop ' : '') + (F.length > 1 ? 'pl' : ''))) + '</div>'; }).join('');
    var K = d.K[ME] || 0, W = d.W[ME] || [];
    $('sstk').className = K ? 'cd bk' : W.length ? 'slot re' : 'slot'; $('sstk').style.setProperty('--c', col(ME)); $('sstk').innerHTML = K ? '<span>' + K + '</span>' : W.length ? '<span>↺</span>' : ''; $('sstk').disabled = !can || !(K || W.length);
    $('wst').innerHTML = W.length ? (W.length > 1 ? '<div class="under">' + face(W[W.length - 2], 0) + '</div>' : '') + face(top(W), 0, shk === top(W) ? 'shk' : '') : '<div class="slot"></div>';
    var od = Math.round(ch * .13); e.innerHTML = T.map(function (P, i) {
      var up = P.c.length - P.u, oy = Math.max(Math.round(ch * .2), Math.min(Math.round(ch * .3), Math.floor((H - ch - P.u * od) / Math.max(1, up - 1)))), y = 0, h = '';
      for (var j = 0; j < P.c.length; j++) { var c = P.c[j]; h += j < P.u || c < 0 ? back(ME, y) : face(c, y, (drag && drag.on && drag.cs.indexOf(c) >= 0 ? 'lift ' : '') + (c === shk ? 'shk' : '')); y += j < P.u ? od : oy; }
      return '<div class="col" data-t="' + i + '">' + (P.c.length ? '' : '<div class="slot k"></div>') + h + '</div>';
    }).join('');
    var b = $('sdone'); b.disabled = st !== 'play' || !me.in; b.classList.toggle('stuck', !!(d.X && d.X[ME]) && me.in); $('sol').classList.toggle('off', !can);
  }
  function tip() {
    var d = D(), now = clock(), me = of(ME); if (st !== 'play') return ['', 0];
    if (now < d.t0) return ['Tap a card to play it, or drag it.', 0];
    if (!me.in) return ['You’re done. The others are still playing.', 0]; if (d.X && d.X[ME]) return ['No moves left for you right now.', 1];
    if (now < d.t0 + 9000) return ['Tap a card to play it, or drag it.', 0]; if (now < d.t0 + 20000) return ['Your piles go down in alternating colors. Kings go in empty spaces.', 0];
    return ['Most cards in the middle wins.', 0];
  }
  // dragging: the card and everything on it follow the finger
  function wire() {
    var e = $('sol');
    e.addEventListener('pointerdown', function (v) {
      if (drag || !playing()) return; var x = v.target.closest('.cd[data-c]'); if (!x || !e.contains(x) || x.closest('#sf')) return; var c = +x.dataset.c, at = where(c); if (!at) return;
      var cs = at.w ? [c] : mine()[at.i].c.slice(at.j); drag = { c: c, cs: cs, x0: v.clientX, y0: v.clientY, id: v.pointerId, on: false, els: cs.map(function (q) { return e.querySelector('.cd[data-c="' + q + '"]'); }) }; try { e.setPointerCapture(v.pointerId); } catch (z) {}
    });
    e.addEventListener('pointermove', function (v) {
      if (!drag || v.pointerId !== drag.id) return; var dx = v.clientX - drag.x0, dy = v.clientY - drag.y0;
      if (!drag.on) { if (Math.hypot(dx, dy) < 8) return; drag.on = true; var g = drag.g = document.createElement('div'); g.id = 'sgh'; g.style.setProperty('--cw', cw + 'px'); drag.els.forEach(function (q) { if (!q) return; var r = q.getBoundingClientRect(), n = q.cloneNode(true); n.style.left = r.left + 'px'; n.style.top = r.top + 'px'; g.appendChild(n); q.classList.add('lift'); }); document.body.appendChild(g); }
      drag.g.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    });
    var up = function (v) {
      if (!drag || v.pointerId !== drag.id) return; var q = drag; drag = null; if (q.g) q.g.remove(); q.els.forEach(function (x) { if (x) x.classList.remove('lift'); });
      if (!q.on) { if (v.type !== 'pointerup') return; var to = dest(q.c); return to ? go(q.c, to[0], to[1]) : shake(q.c); }
      if (v.type !== 'pointerup') return draw(); var x = v.clientX, y = v.clientY, f = $('sf').getBoundingClientRect(), r;
      if (y < f.bottom + 6) { var s = document.elementFromPoint(x, y), sl = s && s.closest('[data-f]'); return go(q.c, 'f', sl ? +sl.dataset.f : -1); }
      var C = [].slice.call(document.querySelectorAll('#stb .col')); for (var i = 0; i < C.length; i++) { r = C[i].getBoundingClientRect(); if (x >= r.left - 3 && x <= r.right + 3) return go(q.c, 't', i); }
      draw();
    };
    e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
    $('sstk').onclick = function () { if (!playing()) return; send({ op: 'draw' }); tone(1250, 0, .04, .05); };
    $('sdone').onclick = function () { if (st !== 'play' || !of(ME).in) return; if (D().X[ME]) return send({ op: 'done' }); ask(T('Stop playing? Your cards stay where they are.'), 'I’m done', function () { send({ op: 'done' }); }); };
  }
  Games.sol = {
    name: 'Double Solitaire', bots: true, max: 4, few: 0, linger: 1800,
    how: 'Classic solitaire with everyone at once. You each have your own cards and seven piles. The piles in the middle are shared: build them up from Ace to King in one suit. Most cards in the middle wins.',
    begin: function () {
      $('game').innerHTML = '<div id="sol"><div class="say" id="sm"></div><div id="sf" aria-label="Shared piles"></div><div id="sk"><button id="sstk" aria-label="Your stock"></button><div id="wst"></div><span></span><button id="sdone">I’m done</button></div><div id="stb"></div></div>';
      seen = 0; said = null; wire(); size(); setTimeout(size, 60);
    },
    state: function (prev) {
      var d = D(), e = d.ev, was = prev && prev.D && prev.D.ev;
      if (e && prev && prev.phase === 'play' && (!was || was.id !== e.id) && e.to === 'f') { seen = e.c; if (e.k !== ME) tone(660, 0, .07, .035); setTimeout(function () { if (seen === e.c) { seen = 0; draw(); } }, 700); }
      if (!prev || prev.phase !== 'play' || prev.D.F.length !== d.F.length) size(); else draw();
    },
    msg: function (m) { if (m.op === 'no') { sfx('oops'); var w = wait; wait = 0; toast(w && Date.now() - w < 4000 ? 'Someone got there first!' : 'That doesn’t fit there.', 1500); } },
    chip: function (p) { return p.w; }, score: function (p) { return p.w + ' cards'; },
    result: function () { var a = S.P.filter(function (p) { return p.w === 52; })[0]; return a ? esc(nm(a.k)) + ' got all 52 cards up!' : S.D.took >= 30 * 6e4 ? 'Time’s up.' : S.D.skip && S.D.skip.length ? '' : 'Nobody could move any more.'; },
    frame: function () { if (!$('sm') || !D().T) return; if (st === 'play') count(D().t0, 'Ready?'); var t = tip(), m = $('sm'); if (said !== t[0]) m.textContent = said = t[0]; m.classList.toggle('me', !!t[1]); if (playing() !== !$('sol').classList.contains('off')) draw(); },
    resize: size,
    dbg: function () { return { where: where, dest: dest, ok: ok, rules: { onF: onF, onT: onT } }; }
  };
})();
