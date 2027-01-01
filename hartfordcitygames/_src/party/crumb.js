// Crumb of Truth: a strange but true sentence with a bite taken out. Everybody makes something up for it, then picks the answer they believe. The rules are in server/src/crumb.js:
// the table never tells a phone what is real or who wrote what before everybody has picked. Each phone then shows the solution in its own time, the next sentence is already open behind it.
// The sentence and the answers stand at the top: with the keyboard open, everything needed to write has to fit above it.
(function () {
  var menu = '', draft = '', at = '', note = '', sel = -1, rv = null, seen = 0, idea = '', told = '', toldWs = null, big = 0, typing = false, from = 0;
  function D() { return S.D; }
  function esq(t) { return '<bdi translate="no">' + esc(t) + '</bdi>'; }
  // whom we wait for
  function up() { var d = D(); return st !== 'play' ? [] : S.P.filter(function (p) { return p.in && (d.stage === 'write' ? !(p.k === ME ? (d.W[ME] || {}).t : d.W[p.k]) : d.V[p.k] === undefined); }).map(function (p) { return p.k; }); }
  function names(K) { return list(K.map(function (k) { return of(k).name; })); }
  function mine() { return of(ME).in; }
  // the solutions this phone still has to show
  function pend() { var d = S && S.D; return !!(d && d.past && seen < d.past.length); }
  function saw(n) { seen = n; var o = keep('crumb.saw', []).filter(function (x) { return x[0] !== D().id; }); o.push([D().id, n]); put('crumb.saw', o.slice(-12)); }
  function met(i) { var o = keep('crumb.met', []); if (o.indexOf(i) < 0) { o.push(i); put('crumb.met', o); } }
  function pts(k) { var n = of(k).w || 0, d = D(); if (d && d.past) for (var i = seen + (rv && rv.done ? 1 : 0); i < d.past.length; i++) n -= d.past[i].got[k] || 0; return n; } // no score may tell how it went before the phone has shown it
  // the biscuit with the sentence. w: what stands in the gap, c: how it looks there
  function card(t, w, c) {
    var a = t.split('___'), l = t.length; return '<div class="cbi ' + (l > 105 ? 's' : l > 75 ? 'm' : '') + '" lang="' + D().lang + '" dir="' + (D().lang === 'ar' ? 'rtl' : 'ltr') + '" translate="no"><p>' + esc(a[0]) + '<span class="cgp ' + (c || '') + '">' + (w ? esc(w) : '?') + '</span>' + esc(a[1] || '') + '</p>' + '</div>';
  }
  function ticks() { var d = D(); return '<div class="crw">' + S.P.filter(function (p) { return p.in; }).map(function (p) { var ok = d.stage === 'write' ? d.W[p.k] && (p.k !== ME || d.W[ME].t) : d.V[p.k] !== undefined; return '<span class="' + (ok ? 'on' : '') + '">' + face(p) + '<i>✓</i></span>'; }).join('') + '</div>'; }
  function waiting() {
    var U = up(), K = U.filter(function (k) { return k !== ME; }), gone = K.length && U.indexOf(ME) < 0 && K.every(function (k) { return !of(k).on && !of(k).bot; });
    return ticks() + (K.length ? '<p class="chi">Waiting for ' + esc(names(K)) + '</p>' : '') + (gone ? '<button class="btn" data-c="pass">Go on without them</button>' : '');
  }
  function row(o, i, cls, sub, end) { return '<button class="cop ' + cls + '" data-i="' + i + '"><span><b lang="' + D().lang + '" dir="auto" translate="no">' + esc(o.t) + '</b>' + (sub || '') + '</span>' + (end || '') + '</button>'; }
  // ---- the solution of a sentence: first what people fell for, the answer that fooled the most last, then the real one, then what nobody picked
  function reveal() {
    var i = seen, R = D().past[i], A = R.O.map(function (o, n) { return n; }), v = function (n) { return R.O[n].v.length; };
    rv = { i: i, R: R, n: 0, done: false, tm: 0, real: A.filter(function (n) { return R.O[n].real; })[0], fell: A.filter(function (n) { return !R.O[n].real && v(n); }).sort(function (a, b) { return v(a) - v(b) || a - b; }), rest: A.filter(function (n) { return !R.O[n].real && !v(n); }).sort(function (a, b) { return R.O[b].by.length - R.O[a].by.length || a - b; }) }; met(R.i);
    if (LESS()) return finish(); rv.tm = setTimeout(step, 900);
  }
  function LESS() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function giggle() { [660, 784, 660, 784, 988].forEach(function (f, i) { tone(f, i * .11, .09, .07); }); }
  function step() {
    if (!rv) return; clearTimeout(rv.tm); var f = rv.fell.length; if (rv.n > f + 1) return; rv.n++;
    if (rv.n <= f) { giggle(); rv.tm = setTimeout(step, Math.max(1500, 2500 - f * 150)); } else if (rv.n === f + 1) { rv.done = true; sfx('got'); chips(); rv.tm = setTimeout(step, 1500); }
    draw(); show1(rv.n <= f ? rv.fell[rv.n - 1] : rv.real);
  }
  function finish(loud) { clearTimeout(rv.tm); if (loud && !rv.done) sfx('got'); rv.n = rv.fell.length + 2; rv.done = true; draw(); chips(); show1(rv.real); }
  function show1(i) { var e = $('cbd') && $('cbd').querySelector && $('cbd').querySelector('[data-i="' + i + '"]'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'center', behavior: LESS() ? 'auto' : 'smooth' }); }
  // the people who wrote or guessed an answer, each with the points they got for it
  function people(K, n, laugh) { return '<span class="cby">' + K.map(function (k) { var p = of(k); return '<i class="' + (k === ME ? 'me' : '') + (laugh ? ' lol' : '') + '"' + (TINY && k !== ME && !p.bot ? ' data-w="' + esc(k) + '"' : '') + '>' + face(p) + '<bdi>' + esc(p.name) + '</bdi>' + (n ? '<em>+' + n + '</em>' : '') + '</i>'; }).join('') + '</span>'; }
  function line(t, h) { return '<div class="cln"><small>' + t + '</small>' + h + '</div>'; }
  function told1(n, kind, now) { // one answer: what it says, who wrote it, who guessed it
    var o = rv.R.O[n], ha = { zh: '哈', ar: 'هه', es: 'ja' }[I18N.lang] || 'ha', w = kind === 'tru' ? '' : line('Written by', o.by.length ? people(o.by, o.v.length, now) : '<span class="cgm">the game</span>');
    return '<div class="cav ' + kind + (now ? ' now' : '') + '" data-i="' + n + '"><b class="cat" lang="' + D().lang + '" dir="auto" translate="no">' + esc(o.t) + '</b>' + (kind === 'tru' ? '<p class="cmo" lang="' + D().lang + '" dir="auto" translate="no">' + esc(rv.R.more) + '</p>' : '') + w + (kind === 'non' ? '' : line('Guessed by', o.v.length ? people(o.v, kind === 'tru' ? 2 : 0) : '<span class="cgm">nobody</span>')) + (now && kind === 'fel' ? '<span class="cha" aria-hidden="true" translate="no"><u>' + ha + '</u><u>' + ha + '</u><u>' + ha + '!</u></span>' : '') + '</div>';
  }
  function solved() {
    var R = rv.R, f = rv.fell.length, done = rv.done, me = R.got[ME] || 0, last = rv.i + 1 >= D().of && st === 'done';
    var h = '<h3 class="csc">' + (f ? 'Who fell for what?' : 'Nobody was fooled!') + '</h3>' + rv.fell.slice(0, rv.n).map(function (n, i) { return told1(n, 'fel', i === rv.n - 1); }).join('')
      + (rv.n > f ? '<h3 class="csc go">The real answer</h3>' + told1(rv.real, 'tru', rv.n === f + 1) : '') + (rv.n > f + 1 && rv.rest.length ? '<h3 class="csc">Nobody picked these</h3>' + rv.rest.map(function (n) { return told1(n, 'non'); }).join('') : '');
    return { top: card(R.t, done ? R.O[rv.real].t : '', done ? 'tru' : ''), body: '<div class="cls1">' + h + '</div>', foot: done ? '<p class="chi big">' + (!mine() ? '' : me ? me === 1 ? '+1 point' : '+' + me + ' points' : 'No points this time') + '</p><button class="btn" data-c="next">' + (last ? 'See the results' : 'Next') + '</button>' : '<button class="btn sec" data-c="fast">Skip</button>' };
  }
  function stage() {
    var d = D(), q = d.q, w = d.W[ME] || {}, v = d.V[ME], own;
    if (!mine()) return { top: card(q.t), body: ticks(), foot: '' };
    if (d.stage === 'write') {
      if (w.t) return { top: card(q.t, w.t, 'me'), body: '<h3 class="ch">Your answer is in</h3>' + waiting(), foot: '<button class="btn sec" data-c="undo">Change it</button>' };
      return { top: card(q.t), form: 1, body: '<p class="chi' + (note ? ' bad' : '') + '" id="cno" role="status">' + (note || 'Make up something the others will believe') + '</p><button class="lk cid" data-c="idea">Give me an idea</button>', foot: '' };
    }
    if (v !== undefined) sel = v;
    return { top: card(q.t, sel >= 0 && d.O[sel] ? d.O[sel].t : '', 'me'), body: '<div class="cls1">' + d.O.map(function (o, i) { own = o.my; return row(o, i, (own ? 'own' : '') + (i === sel ? ' on' : '') + (v !== undefined ? ' set' : ''), own ? '<small>Your own answer</small>' : ''); }).join('') + '</div>', foot: v !== undefined ? waiting() + '<button class="btn sec" data-c="undo">Change it</button>' : '<button class="btn" data-c="pick"' + (sel < 0 ? ' disabled>Which one is real?' : '>I believe this one') + '</button>' };
  }
  function put1(id, h) { var e = $(id); if (e._h !== h) { e._h = h; e.innerHTML = h; return true; } }
  function draw() {
    if (!$('crm') || st === 'lobby' || !S.D.of) return; var d = D(); if (pend() && !rv) reveal(); if (!rv && st !== 'play') return;
    var key = rv ? 'r' + rv.i : 's' + d.n; if (key !== at) { at = key; sel = -1; note = ''; big = 0; if (!rv && d.stage === 'write') { draft = ''; idea = ''; } var b = $('cbd'); b.scrollTop = 0; }
    var x = rv ? solved() : stage(), n = rv ? rv.i + 1 : d.past.length + 1; put1('cno1', '<span>Fact ' + n + ' of ' + d.of + '</span>'); put1('ctp1', x.top);
    var f = $('cfr'), has = !f.classList.contains('hid'); f.classList.toggle('hid', !x.form); if (x.form && !has) { $('cin').value = draft; $('cin').lang = d.lang; $('cin').dir = 'auto'; } else if (!x.form && has) { $('cin').blur(); }
    put1('cbd', x.body); put1('cft1', x.foot); $('cft1').classList.toggle('hid', !x.foot); $('crm').className = rv ? 'rv' : x.form ? 'wr' : ''; level();
  }
  function level() { // the biscuit is as tall as the longest answer makes it, so the list doesn't jump while you try them in the gap
    var c = $('ctp1'); if (rv || D().stage !== 'pick' || !c.querySelector) return void (c.style.minHeight = ''); if (big !== D().n + innerWidth) { big = D().n + innerWidth; var h = 0; c.style.minHeight = ''; D().O.forEach(function (o) { var g = c.querySelector('.cgp'), was = g.textContent; g.textContent = o.t; h = Math.max(h, c.offsetHeight); g.textContent = was; }); c.style.minHeight = h + 'px'; }
  }
  var ty; function type(on) { typing = on; clearTimeout(ty); if (on) $('app').classList.add('typing'); else ty = setTimeout(function () { $('app').classList.remove('typing'); }, 220); // a little later: a tap on a button must not find it moved away
    if (on || parent !== window) setTimeout(function () { try { window.scrollTo(0, 0); parent.scrollTo(0, 0); } catch (e) {} }, 60); }
  function post() { var t = $('cin').value.trim(); draft = $('cin').value; if (!t) return say('Write something first'); if (!send({ op: 'write', n: D().n, t: t })) return toast('No connection. Try again.'); }
  function say(t) { note = t; draw(); var e = $('cno'); if (e) { e.classList.remove('shk1'); void e.offsetWidth; e.classList.add('shk1'); } sfx('oops'); }
  var NO = { real: 'That’s too close to the real answer. Keep it to yourself and make up something else!', rude: 'Please keep it friendly', empty: 'Write something first', many: 'That was a lot of tries. Take an idea instead.', idea: 'No ideas left, this one is up to you' };
  var HOW = '<p>You get a <b>strange but true</b> sentence with a bite taken out. Everybody makes up something that could fit.</p><p>Then all the answers are shown, <b>with the real one among them</b>. Pick the one you believe.</p><p>Finding the real one is <b>2 points</b>. Everyone who falls for yours gives you <b>1 point</b>.</p><p>There’s no clock. Play together right now, or answer whenever you have a minute.</p>';
  function langs() { var o = {}; if (S.langs) for (var k in S.langs) o[S.langs[k]] = 1; return Object.keys(o).sort(); }
  function pickd() { var a = String(opt || '').split('.'), L = langs(); return { n: /^[358]$/.test(a[0]) ? a[0] : '5', l: L.length > 1 && L.indexOf(a[1]) >= 0 ? a[1] : '', L: L }; }
  Games.crumb = {
    name: 'Crumb of Truth', stay: true, calm: true, bots: true, first: '5', how: 'Fill the gap in a strange but true sentence. Fool the others, and find the real answer. 2 to 8 players, live or over days.',
    wait: function () { return S.P.length < 2 ? 'Add a computer or a friend' : ''; },
    lobby: function () {
      var me = keep('crumb.met', []).filter(function (i) { return i === (i | 0); }).slice(0, 400), k = I18N.lang + me.length; if (N.ws && (told !== k || toldWs !== N.ws)) { told = k; toldWs = N.ws; send({ op: 'me', l: I18N.lang, s: me, o: I18N.HAS.length < 2 ? 1 : undefined }); }
      var p = pickd(), l = p.l ? '.' + p.l : '', t = p.l || S.tongue; if (opt && opt !== p.n + l) opt = p.n + l;
      return '<div class="lvs">' + [['3', 'Quick'], ['5', 'Normal'], ['8', 'Long']].map(function (a) { return '<button data-o="' + a[0] + l + '" class="' + (a[0] === p.n ? 'on' : '') + '">' + a[1] + '<small>' + a[0] + ' facts</small></button>'; }).join('') + '</div>' + (p.L.length > 1 ? '<p class="cla">The sentences and answers are in</p><div class="lvs cll" translate="no">' + p.L.map(function (q) { return '<button data-o="' + p.n + '.' + q + '" class="' + (q === t ? 'on' : '') + '">' + (I18N.ALL[q] || q) + '</button>'; }).join('') + '</div>' : '');
    },
    begin: function () {
      if (rv) clearTimeout(rv.tm); menu = ''; draft = ''; at = ''; note = ''; sel = -1; rv = null; idea = ''; big = 0; var d = D(), o = keep('crumb.saw', []).filter(function (x) { return x[0] === d.id; })[0]; seen = o ? o[1] : Math.max(0, (d.past || []).length - 1); if (!o) saw(seen);
      $('game').innerHTML = '<div id="crm"><div id="cno1"></div><div id="ctp1"></div><form id="cfr" class="hid"><input id="cin" maxlength="45" autocomplete="off" autocorrect="on" autocapitalize="sentences" enterkeyhint="send" placeholder="Your answer" aria-label="Your answer"><button class="btn" type="submit">Send</button></form><div id="cbd"></div><div id="cft1"></div></div>';
      ['cno1', 'ctp1', 'cbd', 'cft1'].forEach(function (i) { $(i)._h = undefined; });
      $('cfr').onsubmit = function (e) { e.preventDefault(); post(); }; $('cin').oninput = function () { draft = this.value; if (note) { note = ''; draw(); } }; $('cin').onfocus = function () { type(true); }; $('cin').onblur = function () { type(false); };
      $('crm').onmousedown = function (e) { if (e.target.closest('#cfr .btn,.cid')) e.preventDefault(); }; // Send and the idea leave the keyboard where it is
      $('crm').onclick = function (e) {
        var w = e.target.closest('[data-w]'), b = e.target.closest('[data-c]'); if (w && rv && rv.done) return void parent.postMessage({ who: w.dataset.w }, location.origin); if (b) return b.disabled ? 0 : Games.crumb.act(b.dataset.c, b);
        if (rv && !rv.done) return step(); var i = e.target.closest('[data-i]'); if (i && !rv && st === 'play' && D().stage === 'pick' && D().V[ME] === undefined && mine()) { if (D().O[+i.dataset.i].my) return toast('That one is yours'); sel = +i.dataset.i; sfx('tick'); draw(); }
      };
      if (!keep('crumb.how', 0)) { put('crumb.how', 1); menu = 'how'; }
    },
    state: function (prev, back) {
      var d = D(), p = prev && prev.phase === 'play' ? prev.D : null; if (p && !back && st === 'play' && p.n !== d.n && d.stage === 'pick') sfx('turn');
      if (rv && rv.i >= d.past.length) rv = null; if (d.stage === 'write' && st === 'play' && (d.W[ME] || {}).t) { draft = d.W[ME].t; note = ''; } draw();
    },
    msg: function (m) { if (st !== 'play' || rv) return; if (m.op === 'no') say(NO[m.r] || NO.empty); if (m.op === 'idea') { draft = $('cin').value = m.t; note = ''; draw(); } },
    later: function () { return pend() || !!rv; },
    chip: function (p) { return st === 'lobby' ? '' : '<i>' + pts(p.k) + '</i>'; },
    tapChip: function (k) { if (st !== 'play' || rv) return toast(nm(k) + ': ' + (pts(k) === 1 ? '1 point' : pts(k) + ' points')); toast(up().indexOf(k) < 0 ? (k === ME ? 'You’re done, the others aren’t yet' : of(k).name + ' is done') : k === ME ? 'It’s your turn' : of(k).name + (D().stage === 'write' ? ' is still writing' : ' is still guessing')); },
    won: function () { return S.win === ME; },
    over: function (back) {
      if (menu) return this.panel(); if (pend() || rv) return '';
      var P = S.P.filter(function (p) { return p.in; }).sort(function (a, b) { return b.w - a.w; }), w = S.win && of(S.win), U = S.P.filter(function (p) { return p.in && p.on && !p.bot && p.k !== ME && !(S.D.saw || {})[p.k]; }).map(function (p) { return p.k; }), hold = U.length && Date.now() < from + 25000; // the others still watch the last solution
      return (w ? champ(w) : ant('ant')) + '<h2>' + (w ? S.win === ME ? 'You win!' : esc(w.name) + ' wins!' : 'It’s a tie!') + '</h2><div class="rk">' + P.map(function (p) { return '<div>' + face(p) + '<span>' + esc(nm(p.k)) + '</span><b>' + p.w + '</b></div>'; }).join('') + '</div><button class="btn" data-r="again"' + (hold ? ' disabled>Waiting for ' + esc(names(U)) : '>Play again') + '</button><button class="btn sec" data-r="all">See all the facts</button>' + back;
    },
    panel: function () {
      var d = S && S.D, x2 = '<button class="btn pl" data-r="shut">Close</button>'; if (!menu || st === 'lobby') return '';
      if (menu === 'how') return '<h2>How to play</h2><div class="hw">' + HOW + '</div><button class="btn" data-r="shut">Got it</button>';
      if (menu === 'all') return '<h2>All the facts</h2><div class="cal" translate="no" dir="' + (d.lang === 'ar' ? 'rtl' : 'ltr') + '" lang="' + d.lang + '">' + d.past.map(function (R) { var a = R.t.split('___'); return '<div>' + esc(a[0]) + '<b>' + esc(R.a) + '</b>' + esc(a[1] || '') + ' ' + esc(R.more) + '</div>'; }).join('') + '</div><button class="btn" data-r="shut">Back to the results</button>';
      if (menu === 'set') return '<h2>Settings</h2><div class="pick"><button data-r="how"><span>How to play</span></button><button data-r="snd" role="switch" aria-checked="' + sound + '"><span>Sound effects</span><s class="' + (sound ? 'on' : '') + '"></s></button></div>' + x2;
      return '';
    },
    gear: function () { if (st === 'lobby') return; menu = 'set'; panel(); }, shut: function () { menu = ''; panel(); },
    act: function (a) {
      var d = D();
      if (a === 'fast') return finish(true);
      if (a === 'next') { if (!rv || !rv.done) return; saw(rv.i + 1); rv = null; draw(); chips(); if (st === 'done' && !pend()) { from = Date.now(); send({ op: 'saw' }); if (this.won()) { sfx('win'); confetti(); } setTimeout(panel, 25100); panel(); } return; }
      if (a === 'pick') { if (sel < 0) return; if (!send({ op: 'pick', n: d.n, i: sel })) toast('No connection. Try again.'); return; }
      if (a === 'undo' || a === 'pass' || a === 'idea') { if (!send({ op: a, n: d.n })) toast('No connection. Try again.'); return; }
      if (a === 'snd') { flip(); return panel(); } if (a === 'shut') { menu = ''; return panel(); } menu = a === 'how' || a === 'all' ? a : ''; panel();
    },
    dbg: function () { return { up: up, rv: rv, seen: seen, pts: pts, sel: sel, finish: finish }; }
  };
})();
