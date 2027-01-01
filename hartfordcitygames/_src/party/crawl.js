// Crawly Sixes: everybody's cards at the top, then the crumbs, the pile with the trail I'm putting together, and my hand. The rules are on the server (server/src/crawl.js).
// Tap cards to put them in a row, then lay them all at once. That also works while the others are playing. Each phone looks at the end of a round in its own time (old, sum).
(function () {
  /*R*/
  var rank = function (c) { return c % 13; }, suit = function (c) { return (c / 13 | 0) % 4; }, six = function (c) { return c % 13 === 5; };
  var starts = function (top, call, c) { return six(c) || (call >= 0 ? suit(c) === call : suit(c) === suit(top) || rank(c) === rank(top)); };
  var follows = function (a, c) { return !six(a) && (six(c) || rank(a) === rank(c) || suit(a) === suit(c) && Math.abs(rank(a) - rank(c)) === 1); };
  var points = function (H) { return H.reduce(function (n, c) { return n + (six(c) ? 6 : 1); }, 0); };
  /*ER*/
  var RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SN = ['spades', 'hearts', 'diamonds', 'clubs'], SU = ['Spades', 'Hearts', 'Diamonds', 'Clubs'];
  var COURT = window.TINY ? { 10: ['jacka', 'jackb', 'jackc', 'jackd'], 11: ['queena', 'queenb', 'queenc', 'queend'], 12: ['kinga', 'kingb', 'kingc', 'kingd'] } : { 10: ['raccoon', 'fox', 'cat', 'owl'], 11: ['satia', 'mom', 'heidi', 'lena'], 12: ['ayman', 'anthony', 'moose', 'gpa'] };
  var GIFT = '<svg class="sxg" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" fill="#ffc93c"/><rect x="2.500" y="7" width="19" height="5" rx="1.500" fill="#ffdd80"/><path d="M12 7V21M12 7C8 7 6 2 9 2S12 5 12 7C12 5 12 2 15 2S16 7 12 7" fill="none" stroke="#d62e67" stroke-width="2.200" stroke-linecap="round"/></svg>';
  var sel = [], crumb = -1, pres = -1, fresh = -1, menu = '', seen = 0, old = null, sum = 0, last = null, tm = 0, sent = -1; // sent: the move that is on its way to the table. sel: my trail, crumb: the one I want to take, pres: the card to give away. old: the table as it was at the end of a round, sum: the points are up, last: what they are
  function D() { return old || S.D; }
  function still() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function name(c) { return RK[rank(c)] + ' of ' + SN[suit(c)]; }
  function mine() { return st === 'play' && !old && D().turn === ME && !!D().my; }
  function giving() { return mine() && D().give === ME; }
  function can(c) { var d = D(), n = sel.length; return sel.indexOf(c) < 0 && (n ? follows(sel[n - 1], c) : starts(d.top, d.call, c)); }
  function any() { return (D().my || []).some(function (c) { return starts(D().top, D().call, c); }); }
  function gone() { return D().C.every(function (c) { return c < 0; }); } // no crumbs left
  function sorted(H) { return H.slice().sort(function (a, b) { return six(a) - six(b) || [0, 1, 3, 2][suit(a)] - [0, 1, 3, 2][suit(b)] || rank(a) - rank(b) || a - b; }); } // black, red, black, red
  function pts(n) { return n === 1 ? '1 point' : n + ' points'; }
  // ---- drawings
  function card(c, cl, at, tag) {
    var r = rank(c), s = suit(c); return '<' + (tag || 'span') + ' class="cd s' + s + (r === 9 ? ' ten' : '') + (six(c) ? ' wil' : '') + (cl ? ' ' + cl : '') + '" data-c="' + c + '"' + (tag ? '' : ' role="img"') + ' aria-label="' + name(c) + '"' + (at ? ' style="' + at + '"' : '') + '><b translate="no">' + RK[r] + '</b><i class="su c' + s + '"></i>' +
      (COURT[r] ? '<img class="crt" alt="" src="' + pic(COURT[r][s]) + '">' : six(c) && window.TINY ? '<img class="crt" alt="" src="/app/ants/crawl.svg">' : '<i class="su mid c' + s + '"></i>') + '</' + (tag || 'span') + '>';
  }
  function mini(c) { return '<u class="m' + (suit(c) === 1 || suit(c) === 2 ? ' r' : '') + '" translate="no">' + RK[rank(c)] + '<i class="su c' + suit(c) + '"></i></u>'; }
  function did(k) { // what somebody did last, in tiny cards
    var A = D().did[k] || []; return A.map(function (e) { return e.t === 'lay' ? (e.cs.length > 3 ? '<em translate="no">+' + (e.cs.length - 2) + '</em>' : '') + e.cs.slice(e.cs.length > 3 ? -2 : -3).map(mini).join('') : e.t === 'take' ? '<small>took</small>' + mini(e.c) : e.t === 'give' ? GIFT : '<small>passed</small>'; }).join('');
  }
  function others() { var O = D().order, i = O.indexOf(ME); return i < 0 ? O : O.slice(i + 1).concat(O.slice(0, i)); }
  function rivals() {
    var d = D(); return others().map(function (k) { var p = of(k), n = d.len[k]; return '<button class="sxp' + (d.turn === k && (st === 'play' || old) ? ' on' : '') + (p.on ? '' : ' off') + '" data-k="' + esc(k) + '"><span class="sxa">' + face(p) + '<b class="' + (n < 3 ? 'hot' : '') + '" translate="no">' + n + '</b></span><span class="sxn">' + esc(p.name) + '</span><span class="sxd">' + did(k) + '</span></button>'; }).join('');
  }
  function middle() {
    var d = D(), t = d.lt.slice(-3), h = '<div id="sxc"><small>Crumbs</small><div>' + d.C.map(function (c, i) { return c < 0 ? '<span class="slot"></span>' : card(c, crumb === i ? 'pk' : '', '', 'button').replace('data-c', 'data-i="' + i + '" data-c'); }).join('') + '</div></div><div id="sxt"><small>' + (sel.length ? 'Your trail' : 'The pile') + '</small><div id="sxl">', n = t.length - 1 + sel.length, W = $('sxt') ? $('sxt').clientWidth : 200, w = Z.m, g = n ? Math.min(w * .5, (W - w - 4) / (n + (sel.length ? .5 : 0))) : 0, x = Z.tall ? Math.max(0, (W - w - g * ((t.length - 1) * .6 + (sel.length ? sel.length + .5 : 0))) / 2) : 2;
    t.forEach(function (c, i) { h += card(c, i < t.length - 1 ? 'und' : 'top', 'left:' + Math.round(x) + 'px'); if (i < t.length - 1) x += g * .6; });
    if (d.call >= 0) h += '<span class="sxs" style="left:' + Math.round(x + w * .5) + 'px" role="img" aria-label="' + SU[d.call] + '"><i class="su c' + d.call + '"></i></span>';
    sel.forEach(function (c, i) { x += i ? g : g * 1.5; h += card(c, 'my', 'left:' + Math.round(x) + 'px', 'button'); }); return h + '</div></div>';
  }
  var Z = { m: 54, h: 60, per: 7, step: 48, row: 60 };
  function size() { // how big the cards are: my hand in as few rows as it takes for every card to be easy to tap
    var e = $('sx'), d; if (!e || !(d = D()) || !d.len) return; var W = e.clientWidth - 16, H = e.clientHeight, n = Math.max(1, (d.my || []).length), b = null, low = H < 470; Z.tall = H > 640; e.classList.toggle('tall', Z.tall); // tall: the crumbs above the pile, and everything bigger
    Z.m = Z.tall ? Math.max(60, Math.min(100, Math.floor((H - 440) / 2.7))) : Math.max(42, Math.min(84, Math.floor((W - 24) / 6.1), Math.floor((H - 240) / 4.6))); var room = Z.tall ? H - Z.m * 1.4 * 1.76 - 312 : H - Z.m * 1.4 - (low ? 222 : 260);
    for (var r = 1; r < 5; r++) { var per = Math.ceil(n / r), w = Math.min(92, W / 4.2, room / 1.4 / (1 + (r - 1) * .6)), s = per > 1 ? Math.min(w + 5, (W - w) / (per - 1)) : 0; if (per > 1 && s < Math.max(31, w * .44)) { w = Math.min(w, s / .44); if (s < 31) continue; } if (!b || w > b.h * 1.06) b = { h: Math.floor(w), per: per, step: s, r: r }; }
    b = b || { h: 44, per: Math.ceil(n / 4), step: (W - 44) / Math.max(1, Math.ceil(n / 4) - 1), r: 4 }; Z.h = b.h; Z.per = b.per; Z.step = b.step; Z.r = b.r; Z.row = Math.floor(b.h * 1.4 * .6); e.style.setProperty('--mw', Z.m + 'px'); e.style.setProperty('--cw', Z.h + 'px'); draw();
  }
  function hand() {
    var d = D(); if (!d.my) return '<div class="sxw">You’re watching this one.</div>'; var H = sorted(d.my), g = giving(), my = mine(), h = ''; if (!H.length) return '';
    for (var r = 0; r * Z.per < H.length; r++) { var L = H.slice(r * Z.per, (r + 1) * Z.per), w = Z.h + (L.length - 1) * Z.step; h += '<div class="sxo" style="width:' + Math.ceil(w) + 'px;height:' + Math.round(Z.h * 1.4) + 'px;margin-top:' + (r ? Z.row - Math.round(Z.h * 1.4) : 0) + 'px">' + L.map(function (c, i) { var at = 'left:' + Math.round(i * Z.step) + 'px', s = sel.indexOf(c); return s >= 0 ? '<button class="slot" data-c="' + c + '" aria-label="Take back the ' + name(c) + '" style="' + at + '"></button>' : card(c, (g ? pres === c ? 'pk' : '' : can(c) ? my || sel.length ? 'fit' : '' : my || sel.length ? 'dim' : '') + (c === fresh ? ' new' : ''), at, 'button'); }).join('') + '</div>'; }
    return h;
  }
  function say() {
    var d = D(), t = d.turn, c = d.call >= 0 ? SU[d.call] + ' are next. ' : ''; if (old) return [last && last.out ? (last.out === ME ? 'You’re out of cards!' : esc(of(last.out).name) + ' is out of cards!') : 'Nobody can go on.', 1]; if (st !== 'play') return ['', 0];
    if (giving()) return ['A trail of ' + d.lt.length + '! Give a card away.', 1]; if (t !== ME) return [c + esc(of(t).name) + (d.give ? ' is giving a card away.' : '’s turn.'), 0];
    if (sel.length) return [six(sel[sel.length - 1]) ? 'A six! Pick the suit that goes on.' : sel.length > 2 ? 'Three or more: you can give a card away, too.' : 'Same number, or the next one in its suit?', 1];
    return [c + (any() ? 'Your turn!' : gone() ? 'Nothing fits.' : 'Nothing fits. Take a crumb.'), 1];
  }
  function foot() {
    var d = D(), t = d.turn, n = sel.length, wait = sent === S.D.n, B = function (h, l, off) { return '<button class="btn" data-h="' + h + '"' + (off || wait ? ' disabled' : '') + '>' + l + '</button>'; }; if (old || st !== 'play') return st === 'done' && !old ? B('res', 'Results') : ''; if (!d.my && t !== ME && !away()) return '';
    if (wait && (giving() || n && six(sel[n - 1]))) return B('', 'Just a moment…', 1);
    if (giving()) { var O = others(); return pres < 0 ? B('', 'Tap a card to give away', 1) : O.length < 2 ? B('give', 'Give it to ' + esc(of(O[0]).name)).replace('data-h', 'data-k="' + esc(O[0]) + '" data-h') : '<div class="sxb"><small>Who gets it?</small>' + O.map(function (k) { return '<button data-h="give" data-k="' + esc(k) + '">' + face(of(k)) + '<span>' + esc(of(k).name) + '</span></button>'; }).join('') + '</div>'; }
    if (!mine()) return away() ? '<button class="btn sec" data-h="for">Play this turn for ' + esc(of(t).name) + '</button>' : B('', n ? 'Ready when it’s your turn' : 'You can plan ahead', 1);
    if (n && six(sel[n - 1])) return '<div class="sxb su4">' + [0, 1, 3, 2].map(function (s) { return '<button data-h="lay" data-i="' + s + '" ><i class="su c' + s + '"></i><span>' + SU[s] + '</span></button>'; }).join('') + '</div>';
    return n ? B('lay', n > 1 ? 'Lay these ' + n + ' cards' : 'Lay this card') : crumb >= 0 ? B('take', 'Take the ' + name(d.C[crumb])) : gone() && !any() ? B('take', 'Pass') : B('', any() ? gone() ? 'Tap cards to lay' : 'Tap cards to lay, or a crumb' : 'Tap a crumb to take it', 1);
  }
  function away() { var p = of(D().turn); return st === 'play' && !old && p.k !== ME && !p.bot && !p.on; }
  function html(e, h) { if (e && e._h !== h) { e._h = h; e.innerHTML = h; } }
  function draw() {
    if (!$('sx') || st === 'lobby' || !D().len) return; var d = D(), y = say(); html($('sxi'), '<span>Round ' + d.round + ' of ' + d.rounds + '</span>' + (d.my || old ? '<span>You: ' + pts(old ? was() : of(ME).w) + '</span>' : '')); html($('sxr'), rivals()); $('sxr').style.setProperty('--n', others().length); html($('sxm'), middle()); html($('sxh'), hand()); html($('sxf'), foot()); html($('sxy'), y[0]); $('sxy').classList.toggle('me', !!y[1]); $('sx').classList.toggle('my', mine()); $('sx').classList.toggle('crb', mine() && !giving() && !sel.length && !any()); I18N.flush(); if (LES && LES.L) LES.mark(); // new cards: what glows, glows on
  }
  function was() { var r = last && last.rs.filter(function (q) { return q.k === ME; })[0]; return of(ME).w - (r ? r.pts : 0); }
  // ---- moving: cards come from where they were
  function spots() { var M = {}; [].forEach.call(document.querySelectorAll('#sx .cd[data-c]'), function (e) { M[e.dataset.c] = e.getBoundingClientRect(); }); return M; }
  function cell(k) { var e = [].filter.call(document.querySelectorAll('#sxr [data-k]'), function (x) { return x.dataset.k === k; })[0]; e = e && e.querySelector('img'); return e && e.getBoundingClientRect(); }
  function from(e, r, ms, wait) { if (!e || !r || !e.animate || still()) return; var q = e.getBoundingClientRect(); if (!q.width || Math.abs(q.left - r.left) + Math.abs(q.top - r.top) < 2) return; e.animate([{ transform: 'translate(' + (r.left - q.left) + 'px,' + (r.top - q.top) + 'px) scale(' + r.width / q.width + ')', transformOrigin: '0 0', zIndex: 9 }, { transform: 'none', transformOrigin: '0 0', zIndex: 9 }], { duration: ms || 200, delay: wait || 0, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }); }
  function ghost(h, a, b) { if (!a || !b || still()) return; var e = document.createElement('div'); e.className = 'sxz'; e.innerHTML = h; e.style.cssText = 'left:' + a.left + 'px;top:' + a.top + 'px;--cw:' + a.width + 'px'; document.body.appendChild(e); if (!e.animate) return e.remove(); var m = e.animate([{ transform: 'none' }, { transform: 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) scale(' + b.width / a.width + ')', opacity: .6 }], { duration: 420, easing: 'ease-in-out' }); m.onfinish = function () { e.remove(); }; setTimeout(function () { e.remove(); }, 700); }
  function redraw(f) { var M = spots(); f(); draw(); [].forEach.call(document.querySelectorAll('#sx .cd[data-c]'), function (e) { from(e, M[e.dataset.c], 170); }); }
  function show1(e, M) { // what somebody else just did
    if (e.t === 'lay' && e.k !== ME) { var L = document.querySelectorAll('#sxl .cd:not(.my)'), r = cell(e.k), i0 = Math.max(0, L.length - e.cs.length); [].forEach.call(L, function (c, i) { if (i >= i0) { from(c, r, 320, (i - i0) * 110); tone(480 + (i - i0) * 70, (i - i0) * .11, .07, .07); } }); }
    else if (e.t === 'take') { if (e.k !== ME) { ghost(card(e.c), M[e.c], cell(e.k)); tone(360, 0, .08, .06); } }
    else if (e.t === 'give' && e.to === ME) { fresh = e.c; draw(); from(document.querySelector('#sxh .cd[data-c="' + e.c + '"]'), cell(e.k), 420); toast(of(e.k).name + ' gave you the ' + name(e.c), 2600); tone(300, 0, .12, .08); tone(240, .1, .2, .08); }
    else if (e.t === 'give' && e.k !== ME) { ghost('<div class="cd bk" style="--c:' + col(e.k) + '"></div>', cell(e.k), cell(e.to)); tone(600, 0, .07, .06); }
  }
  // ---- the end of a round: first the last move, then everybody's cards
  function ending(prev, e) {
    last = S.D.last; var o = JSON.parse(JSON.stringify(prev.D)), M = spots(); if (e.t === 'lay') { o.lt = e.cs; o.top = e.cs[e.cs.length - 1]; o.call = e.call; o.len[e.k] -= e.cs.length; if (e.k === ME) o.my = o.my.filter(function (c) { return e.cs.indexOf(c) < 0; }); } else if (e.t === 'give') { o.len[e.k]--; o.len[e.to]++; if (e.k === ME) o.my = o.my.filter(function (c) { return c !== e.c; }); else if (e.to === ME) o.my.push(e.c); }
    o.turn = ''; o.give = ''; o.round = last.round; o.did[e.k] = [e]; old = o; clean(); if (st === 'done') N.showAt = Date.now() + 1e9; draw(); [].forEach.call(document.querySelectorAll('#sx .cd[data-c]'), function (q) { from(q, M[q.dataset.c], 170); }); show1(e, M); if (last.out) [523, 659, 784, 1047].forEach(function (f, i) { tone(f, .25 + i * .09, .2, .12); }); else tone(330, 0, .4, .08); clearTimeout(tm); tm = setTimeout(tally, 1700);
  }
  function tally() { if (!old && !last || st === 'lobby') return; sum = 1; menu = ''; panel(); (last.rs || []).forEach(function (r, i) { if (!still()) tone(420 + i * 60, .25 + i * .28, .07, .06); }); }
  function onward() {
    var over = st === 'done'; clearTimeout(tm); if (!LES) put('crawl.at', [N.room, last.round]); old = null; sum = 0; last = null; clean(); seen = S.D.ev ? S.D.ev.id : 0; if (over) { N.showAt = 0; if (S.win === ME) { sfx('win'); confetti(); } } else send({ op: 'seen', round: S.D.round });
    size(); if (!over) { dealt(); if (mine()) sfx('turn'); } chips(); panel();
  }
  function dealt() { if (!still()) [].forEach.call(document.querySelectorAll('#sxh .cd'), function (e, i) { if (e.animate) e.animate([{ transform: 'translateY(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: i * 55, easing: 'ease-out', fill: 'backwards' }); }); }
  function clean() { sel = []; crumb = -1; pres = -1; fresh = -1; }
  function valid() { // after every move: what I had planned, as far as it still works
    var d = D(), H = d.my || []; if (giving() || !H.length) sel = []; for (var i = 0; i < sel.length; i++) if (H.indexOf(sel[i]) < 0 || !(i ? follows(sel[i - 1], sel[i]) : starts(d.top, d.call, sel[i]))) { sel = sel.slice(0, i); break; } if (!mine() || giving()) crumb = -1; if (!giving() || H.indexOf(pres) < 0) pres = -1; if (H.indexOf(fresh) < 0) fresh = -1;
  }
  function shake(e) { sfx('oops'); if (e && e.animate && !still()) e.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 260); }
  function tap(c, e) { // one of my cards, in my hand or in the trail
    if (old || st !== 'play' || !D().my) return; fresh = -1; if (giving()) { pres = pres === c ? -1 : c; tone(560, 0, .05, .06); return draw(); }
    var i = sel.indexOf(c); if (i >= 0) { tone(420, 0, .05, .05); return redraw(function () { sel = sel.slice(0, i); }); }
    if (can(c)) { crumb = -1; tone(520 + sel.length * 60, 0, .05, .07); return redraw(function () { sel.push(c); }); }
    if (sel.length && starts(D().top, D().call, c)) { tone(520, 0, .05, .07); return redraw(function () { sel = [c]; }); } // a new trail instead
    shake(e); toast(sel.length ? six(sel[sel.length - 1]) ? 'A six ends the trail.' : 'The next card needs the same number, or has to be one up or down in the same suit.' : D().call >= 0 ? 'Start with ' + SN[D().call] + ', or a six.' : 'Start with the suit or number on the pile, or a six.', 2600);
  }
  var HOW = '<p>Get rid of your cards. On your turn, lay a <b>trail</b>: it starts with the <b>suit or number</b> on the pile. Each next card is the <b>same number</b>, or <b>one up or down in its suit</b>.</p><p><b>Sixes are wild</b>, because ants have six legs. A six goes on anything, ends the trail, and you pick the next suit.</p><p>A trail of <b>3 or more</b>? Then you also give one of your cards to anyone you like.</p><p>Nothing to lay, or nothing you want to? Take one of the three <b>crumbs</b>, and your turn is over.</p><p>The round ends when someone has no cards left. Every card you still have is 1 point, but <b>a six is 6</b>. After the last round, the <b>fewest points</b> win.</p>';
  function tbl(rs) { // everybody's cards and points after a round
    return '<div class="rk sxk">' + rs.map(function (r, i) { var p = of(r.k); return '<div style="animation-delay:' + (.15 + i * .28).toFixed(2) + 's">' + face(p) + '<span>' + esc(nm(r.k)) + '<i>' + (r.H.length ? sorted(r.H).slice(0, 12).map(mini).join('') + (r.H.length > 12 ? '<em translate="no">+' + (r.H.length - 12) + '</em>' : '') : 'No cards left!') + '</i></span><em translate="no" class="' + (r.pts ? '' : 'z') + '">+' + r.pts + '</em><b translate="no">' + p.w + '</b></div>'; }).join('') + '</div>';
  }
  Games.crawl = {
    name: 'Crawly Sixes', stay: true, calm: true, bots: true, max: 6, first: 'mid', how: 'Crazy Eights for ants: sixes are wild, because ants have six legs. Lay whole trails of cards and get rid of them all. For 2 to 6 players. No hurry: the game waits for you.',
    wait: function (on) { return on.length < 2 ? 'Add a computer or a friend' : on.length > 6 ? 'At most 6 can play' : ''; },
    lobby: function () { var o = opt || 'mid'; return '<div class="lvs">' + [['short', 'Quick', '1 round'], ['mid', 'Normal', '3 rounds'], ['long', 'Long', '5 rounds']].map(function (a) { return '<button data-o="' + a[0] + '" class="' + (a[0] === o ? 'on' : '') + '">' + a[1] + '<small>' + a[2] + '</small></button>'; }).join('') + '</div>'; },
    begin: function () {
      clearTimeout(tm); clean(); menu = ''; old = null; sum = 0; last = null; var d = S.D, at = keep('crawl.at', []); seen = d.ev ? d.ev.id : 0;
      $('game').innerHTML = '<div id="sx"><div id="sxi"></div><div id="sxr"></div><div class="say" id="sxy" role="status"></div><div id="sxm"></div><div id="sxh" aria-label="Your cards"></div><div id="sxf"></div></div>';
      if (!LES && d.last && (at[0] !== N.room || at[1] !== d.last.round) && d.order.indexOf(ME) >= 0) { if (at[0] === N.room || st === 'done') { last = d.last; this.missed = true; } }
      $('sx').onclick = function (e) { var b = e.target.closest('[data-h],[data-i],[data-c],[data-k]'); if (!b || b.disabled) return; var x = b.dataset; if (x.h !== undefined) return Games.crawl.act(x.h, b); if (x.k !== undefined) return Games.crawl.tapChip(x.k); if (x.i !== undefined) { if (!mine() || giving()) return toast(giving() ? 'First give one of your cards away.' : 'You can take a crumb when it’s your turn.'); return redraw(function () { sel = []; crumb = crumb === +x.i ? -1 : +x.i; tone(460, 0, .05, .06); }); } if (b.closest('#sxh') || b.classList.contains('my')) tap(+x.c, b); };
      if (!keep('crawl.how', 0)) { put('crawl.how', 1); menu = 'how'; } size(); setTimeout(size, 60); if (st === 'play' && d.ev && d.ev.t === 'deal' && !this.missed) dealt();
    },
    state: function (prev, back) {
      var d = S.D, e = d.ev; if (!d.len) return; if (back || d.n !== sent) sent = -1; if (this.missed) { this.missed = false; menu = ''; sum = 1; if (st === 'done') N.showAt = Date.now() + 1e9; return draw(); } // they weren't here at the end of a round
      if (old || sum) return; var o = prev && prev.D, M = spots(), my0 = o && o.turn === ME && !o.give;
      if (d.last && o && o.round && (!o.last || o.last.round !== d.last.round)) { if (back || !e || !o.len) { last = d.last; if (st === 'done') N.showAt = Date.now() + 1e9; clean(); size(); return tally(); } return ending(prev, d.last.ev); }
      valid(); size(); if (e && e.id > seen) { var far = e.id > seen + 1; seen = e.id; if (!far && o && o.len) { [].forEach.call(document.querySelectorAll('#sx .cd[data-c]'), function (q) { if (M[q.dataset.c]) from(q, M[q.dataset.c], 200); }); show1(e, M); } }
      if (mine() && !my0 && !giving() && prev) sfx('turn');
    },
    msg: function () {}, resize: size, later: function () { return !!old || !!sum; },
    chip: function (p) { var d = D(); return st === 'lobby' || !d.order ? '' : d.order.indexOf(p.k) < 0 ? '👁' : '<span translate="no">' + p.w + '</span>'; },
    tapChip: function (k) { var d = D(), p = of(k); if (d.order.indexOf(k) < 0) return toast(p.name + ' is watching'); var w = p.w; if (old && last) last.rs.forEach(function (r) { if (r.k === k) w -= r.pts; }); toast(p.name + ' has ' + (d.len[k] === 1 ? '1 card' : d.len[k] + ' cards') + ' and ' + pts(w)); },
    score: function (p) { return p.w; },
    over: function (back) {
      var P = S.P.filter(function (p) { return p.in || p.w; }).sort(function (a, b) { return (b.k === S.win) - (a.k === S.win) || a.w - b.w; }), w = S.win && of(S.win);
      return (w ? champ(w) : ant('ant')) + '<h2>' + (w ? S.win === ME ? 'You win!' : esc(w.name) + ' wins!' : 'It’s a tie!') + '</h2><p>' + (S.D.rounds > 1 && w && P[1] && P[1].w === w.w ? 'Same points, but more rounds won.' : 'Fewest points win.') + '</p><div class="rk">' + P.map(function (p) { return '<div>' + face(p) + '<span>' + esc(nm(p.k)) + '</span><b translate="no">' + p.w + '</b></div>'; }).join('') + '</div><button class="btn" data-r="again">Play again</button>' + back;
    },
    panel: function () {
      if (st === 'lobby') return ''; var x = '<button class="btn pl" data-r="shut">Close</button>';
      if (menu === 'set') return '<h2>Settings</h2><div class="pick"><button data-r="how"><span>How to play</span></button>' + (LES ? '' : '<button data-r="learn"><span>Tutorial</span></button>') + '<button data-r="snd" role="switch" aria-checked="' + sound + '"><span>Sound effects</span><s class="' + (sound ? 'on' : '') + '"></s></button></div>' + x;
      if (menu === 'how') return '<h2>How to play</h2><div class="hw">' + HOW + '</div><button class="btn" data-r="shut">Got it</button>';
      if (!sum || !last) return ''; var w = last.out && of(last.out), R = last.rs.slice().sort(function (a, b) { return of(a.k).w - of(b.k).w || a.pts - b.pts; }), end = last.round >= S.D.rounds;
      return (w ? face(w, 'win sxw1') : '') + '<h2>' + (w ? last.out === ME ? 'You’re out first!' : esc(w.name) + ' is out first!' : 'Nobody can go on') + '</h2><p>' + (S.D.rounds > 1 ? 'Round ' + last.round + ' of ' + S.D.rounds + '. ' : '') + 'The fewest points win.</p>' + tbl(R) + '<button class="btn" data-r="cwnext">' + (end ? 'Results' : 'Round ' + (last.round + 1)) + '</button>';
    },
    gear: function () { if (st === 'lobby' || sum) return; menu = 'set'; panel(); }, shut: function () { menu = ''; panel(); },
    act: function (a, b) {
      var n = S.D.n, go = a === 'lay' || a === 'take' || a === 'give' || a === 'for'; if (go && sent === n) return; if (go && N.ws && N.ws.readyState === 1 && !LES) { sent = n; setTimeout(function () { if (sent === n) { sent = -1; draw(); } }, 4000); } if (a === 'lay') { if (!mine() || !sel.length) return void (sent = -1); send({ op: 'lay', cs: sel.slice(), s: b.dataset.i === undefined ? -1 : +b.dataset.i, n: n }); tone(620, 0, .1, .09); tone(780, .07, .1, .07); } else if (a === 'take') send({ op: 'take', i: Math.max(0, crumb), n: n }); else if (a === 'give') send({ op: 'give', c: pres, to: b.dataset.k, n: n });
      else if (a === 'for') send({ op: 'for', n: n }); else if (a === 'cwnext') onward(); else if (a === 'res') { N.showAt = 0; panel(); } else if (a === 'how') { menu = a; panel(); } else if (a === 'snd') { flip(); panel(); } else if (a === 'shut') this.shut(); if (go) draw();
    },
    dbg: function () { return { sel: sel, crumb: crumb, pres: pres, old: old, sum: sum, sent: sent, last: last, can: can, mine: mine, giving: giving, Z: Z, rules: { starts: starts, follows: follows, points: points } }; }
  };
})();
