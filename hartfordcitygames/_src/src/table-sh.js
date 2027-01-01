  // ================================================================ Shanghai table
  var RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SU = ['spades', 'hearts', 'diamonds', 'clubs'], SUG = ['♠\uFE0E', '♥\uFE0E', '♦\uFE0E', '♣\uFE0E'];
  var COURT = { 10: ['penguin', 'fox', 'cat', 'frog'], 11: ['satia', 'mom', 'heidi', 'lena'], 12: ['ayman', 'anthony', 'bear', 'gpa'] };
  var pickd = [], staged = {}, stKey = '', fresh = {}, X = Shanghai;
  function isSh(S) { return !!S && S.game === 'shanghai'; }
  function cname(c) { return X.joker(c) ? 'joker' : RK[X.rank(c)] + SUG[X.suit(c)]; }
  function pc(c, cl, at) { // a playing card
    if (X.joker(c)) return '<div class="pc jk ' + (cl || '') + '" ' + (at || '') + '><b>★</b><img class="big" alt="Joker" src="/family/img/joker.webp"></div>';
    var r = X.rank(c), s = X.suit(c); return '<div class="pc ' + (s === 1 || s === 2 ? 'rd' : 'bl') + (r === 9 ? ' ten' : '') + ' ' + (cl || '') + '" ' + (at || '') + '><b>' + RK[r] + '</b><i class="su su' + s + '"></i>' + (COURT[r] ? '<img class="crt' + (r > 10 ? ' cr' : '') + '" alt="" src="' + pic(COURT[r][s]) + '">' : '<i class="su mid su' + s + '"></i>') + '</div>';
  }
  function back(at, cl) { return '<div class="pc bk0 ' + (cl || '') + '" ' + (at || '') + '></div>'; }
  function sorted(h) {
    var byRun = get('sort', 'set') === 'run'; return h.slice().sort(function (a, b) { var ja = X.joker(a), jb = X.joker(b); if (ja !== jb) return ja ? 1 : -1; if (ja) return a - b; var ra = X.rank(a) || 13, rb = X.rank(b) || 13; return byRun ? X.suit(a) - X.suit(b) || ra - rb || a - b : ra - rb || X.suit(a) - X.suit(b) || a - b; });
  }
  function con() { return X.CON[T.hole - 1]; }
  function conText(k) { var c = X.CON[k], s = c.replace(/R/g, '').length, r = c.length - s, a = []; if (s) a.push(s + (s > 1 ? ' sets' : ' set')); if (r) a.push(r + (r > 1 ? ' runs' : ' run')); return a.join(' + '); }
  function stagedAll() { var c = con(), m = []; for (var k = 0; k < c.length; k++) { if (!staged[k]) return null; m.push(staged[k]); } return m; }
  function tidy(i) { // forget picked and placed cards that are no longer in the hand
    var key = T.code + T.g + '/' + T.hole; if (key !== stKey) { stKey = key; staged = {}; pickd = []; fresh = {}; } var h = T.hands[i]; pickd = pickd.filter(function (c) { return h.indexOf(c) >= 0; });
    for (var k in staged) if (T.down[i] || !staged[k].every(function (c) { return h.indexOf(c) >= 0; })) delete staged[k];
  }
  function drawSh(prev) {
    var S = T, i = Math.max(0, mySeat()), L = S.last || {}, N = S.seats.length, moved = prev && prev !== S && isSh(prev) && G.cmp(prev, S) !== 0, from = moved ? rects() : null; tidy(i);
    if (moved && prev.hole === S.hole) { if (L.s === i && L.t === 'toss') fresh = {}; S.hands[i].forEach(function (c) { if (prev.hands[i].indexOf(c) < 0) fresh[c] = 1; }); }
    var on = S.phase === 'play' && !paused(), yours = on && S.turn === i, drawing = yours && S.need === 'draw' && !S.want, act2 = yours && S.need === 'play', down = !!S.down[i], c = con();
    $('tb').classList.add('sh'); $('holet').innerHTML = 'Round ' + S.hole + ' of 7<small>Scorecard ▾</small>';
    var op = ''; for (var d = 1; d < N; d++) { var j = (i + d) % N, s = S.seats[j]; op += '<div class="so' + (S.phase === 'play' && S.turn === j ? ' on' : '') + (!s.ai && away(s.k) ? ' away' : '') + '"><div class="a" data-r="o' + j + '">' + av(s.k) + '<em>' + S.hands[j].length + '</em>' + (S.down[j] ? '<u>✓</u>' : '') + '</div><b>' + esc(s.name) + '</b><small>' + G.total(S, j) + ' points</small></div>'; }
    paint($('opps'), op);
    var top = S.disc[S.disc.length - 1], one = act2 && pickd.length === 1, may = on && X.canMay(S, i) && S.may[i] === undefined;
    var fit = act2 && down && pickd.length ? S.melds.map(function (m) { return pickd.some(function (x) { return X.fits(m, x); }); }) : [];
    var slots = down ? '<div class="dn"><b>You’re down!</b>Add cards to any set or run.</div>' : '<div class="ct">You need ' + conText(S.hole - 1) + '</div><div class="sls">' + c.split('').map(function (t, k) { var g = staged[k]; return '<button class="sl' + (g ? ' ok' : '') + (!g && pickd.length > 2 ? ' glow' : '') + '" data-a="slot" data-i="' + k + '">' + (g ? '<span class="fan">' + (t === 'S' ? X.asSet(g) : X.asRun(g)).c.map(function (x) { return pc(x, 'm'); }).join('') + '</span>' : (t === 'S' ? 'Set<small>3 the same</small>' : 'Run<small>4 in a row</small>')) + '</button>'; }).join('') + '</div>';
    paint($('mid'), '<div class="sp"><div class="pile">' + back('data-r="deck" data-a="deck" role="button" aria-label="Draw from the deck"', drawing ? 'glow' : '') + '<div class="lb">Deck</div></div><div class="pile">' + (top === undefined ? '<div class="pc none" data-r="disc" data-a="disc"></div>' : pc(top, (drawing && S.fresh) || one || may ? 'glow' : '', 'data-r="disc" data-a="disc" role="button" aria-label="Discard pile"')) + '<div class="lb">Discard</div></div><div class="con">' + slots + '</div></div>' +
      '<div class="mel">' + (S.melds.length ? S.melds.map(function (m, k) { return '<div class="md' + (fit[k] ? ' glow' : '') + '" data-a="meld" data-i="' + k + '" data-r="m' + k + '">' + av(S.seats[m.o].k, 24) + '<span class="fan">' + m.c.map(function (x) { return pc(x, 'm'); }).join('') + '</span></div>'; }).join('') : '<p>Sets and runs on the table show up here</p>') + '</div>');
    var used = {}; for (var k in staged) staged[k].forEach(function (x) { used[x] = 1; }); var h = sorted(S.hands[i].filter(function (x) { return !used[x]; })), n = h.length, r1 = n > 8 ? Math.ceil(n / 2) : n, row = function (a) { return '<div class="hr" style="--k:' + Math.max(1, a.length - 1) + '">' + a.map(function (x) { return pc(x, (pickd.indexOf(x) >= 0 ? 'up ' : '') + (fresh[x] ? 'nw' : ''), 'data-a="hc" data-c="' + x + '" data-r="h' + x + '" role="button" aria-label="' + (X.joker(x) ? 'Joker' : RK[X.rank(x)] + ' of ' + SU[X.suit(x)]) + '"'); }).join('') + '</div>'; };
    paint($('mine'), '<div class="h">' + av(me.k) + '<div class="me">' + esc(me.name) + '<small>May I? ' + (down ? 'not after laying down' : (X.MAYI - S.buys[i]) + ' left') + '</small></div><button class="srt" data-a="sort">Sort: ' + (get('sort', 'set') === 'run' ? 'suits' : 'numbers') + '</button><span>Total<i>' + G.total(S, i) + '</i></span></div>' + (n ? row(h.slice(0, r1)) + (n > r1 ? row(h.slice(r1)) : '') : ''));
    msgSh(); layout(); if (from) animSh(prev, from, i); if (tut) tutGlow();
    if (prev && prev !== S && yours && S.need === 'draw' && !S.want && prev.turn !== S.turn) setTimeout(function () { sfx('turn'); }, 420);
    after(prev);
  }
  function msgSh() {
    if (!T || view !== 'table') return; var S = T, i = mySeat(), m = $('msg'), t = '', h = '', mine = false, bar = ''; if (i < 0) return;
    if (tut && !steps()[tut.i].msg) { m.className = 'hid'; return; } var ms = online() && !S.tut ? missing() : []; drawMsg.miss = ms.length;
    if (S.phase === 'play') {
      var who = S.seats[S.turn].name, yours = S.turn === i, ask = X.canMay(S, i), top = S.disc[S.disc.length - 1];
      if (ask && S.may[i] === undefined) { mine = true; t = who + '’s turn. Want the ' + cname(top) + '?'; h = '<button class="go" data-a="mayi">May I?</button><button data-a="nope">No</button>'; if (S.want === 1 && !S.tut) bar = '<s style="animation-duration:' + (S.wait || 10) + 's;animation-delay:-' + Math.max(0, (Date.now() - changed) / 1000).toFixed(1) + 's"></s>'; }
      else if (ask && S.may[i] === 1) t = 'You said “May I?”';
      else if (!yours) t = S.want === 1 ? who + ' draws. Does anyone say “May I?”' : who + '’s turn';
      else if (S.need === 'draw') { mine = !S.want; t = S.want ? 'Checking if anyone says “May I?”' : 'Your turn: tap the deck' + (S.fresh ? ' or the discard pile' : ''); }
      else {
        mine = true; if (S.down[i]) t = pickd.length ? 'Tap a set or run to add it, or the discard pile' : 'Pick a card to add to the table or throw away';
        else if (stagedAll() || (get('hints', true) && !pickd.length && X.ready(S.hands[i], con()))) { t = 'You have ' + conText(S.hole - 1) + '!'; h = '<button class="go" data-a="laydown">Lay down</button>'; }
        else t = pickd.length === 1 ? 'Tap the discard pile to throw it away' : pickd.length ? 'Tap a box above to place these cards' : 'Pick a card to throw away';
      }
    } else t = 'Round finished';
    if (ms.length) { var a = ms[0]; mine = false; bar = ''; t = S.seats[a].name + ' has stepped away'; h = '<button data-a="cover" data-i="' + a + '">Computer plays for now</button>'; }
    m.className = mine ? 'me' : ''; paint(m, '<span>' + esc(t) + '</span>' + h + bar);
  }
  function spot(r, to) { var q = to[r]; if (!q || r[0] !== 'o') return q; return { left: q.left + q.width / 2 - 14, top: q.top + q.height / 2 - 20, width: 28, height: 39 }; }
  function animSh(prev, from, i) {
    var L = T.last || {}, to = rects(), s = L.s, un, who = s === undefined ? '' : T.seats[s].name; if (L.t === 'deal') { sfx('card'); return; }
    var hr = s === i ? 'h' + L.c : 'o' + s;
    if (L.t === 'draw' || L.t === 'take' || L.t === 'may') {
      un = hideTill(s === i ? hr : 'x'); if (L.t === 'may') { sfx('pair'); toast(s === i ? 'Yes, you may! 2 extra cards for you' : who + ': “May I?” (+2 cards)', 2400); } else sfx('card');
      fly(L.t === 'draw' ? back() : pc(L.c), from[L.t === 'draw' ? 'deck' : 'disc'], spot(hr, to), 380, un);
    } else if (L.t === 'toss') { un = hideTill('disc'); fly(pc(L.c), s === i ? from[hr] : spot(hr, from), to.disc, 330, function () { un(); sfx('put'); }); }
    else if (L.t === 'lay') { fly(pc(L.c, 'm'), s === i ? from[hr] : spot(hr, from), (function (q) { return q && { left: q.right - 34, top: q.top + 3, width: 28, height: 39 }; })(to['m' + L.m]), 340, function () { sfx('put'); }); }
    else if (L.t === 'down') { sfx('pair'); if (s !== i) toast(who + ' lays down!', 2000); var e = el('m' + (T.melds.length - 1)); if (e) e.scrollIntoView({ block: 'nearest' }); }
    if (prev.phase === 'play' && T.phase !== 'play') setTimeout(function () { sfx('end'); }, 450);
  }
  function autoSh(now, i) {
    if (T.phase !== 'play') return; var ai = G.isAI(T, T.turn), rank = 0, a = null; if (!ai && T.turn !== i) return; if (!online() && sheetId && sheetId !== 'down') return;
    if (ai) for (var j = 0; j < i; j++) if (!T.seats[j].ai && !away(T.seats[j].k)) rank++; var dt = now - changed - rank * 4000;
    if (T.want === 1) { var w = X.waiting(T, function (j) { return away(T.seats[j].k); }); if (dt > (w.length ? (T.wait || 10) * 1000 : 500)) a = { t: 'go' }; }
    else if (T.want === 2) { if (dt > 1500) a = { t: 'go' }; } else if (ai && dt > (T.need === 'draw' ? 1100 : 1000)) a = G.think(T, T.turn);
    if (a) { var S = G.act(T, T.turn, a); if (S) set(S, true); }
  }
  function moveSh(a) { if (tut) return tutAct(a); return act(a); }
  function tapSh(a, b) {
    var S = T, i = mySeat(), yours = S.phase === 'play' && S.turn === i, c = +b.dataset.c, k = +b.dataset.i; if (paused() || S.phase !== 'play') return;
    if (a === 'hc') { var at = pickd.indexOf(c); if (at >= 0) pickd.splice(at, 1); else { if (yours && S.need === 'play' && S.down[i]) pickd = []; pickd.push(c); } return draw(); }
    if (a === 'deck') { if (yours && S.need === 'draw' && !S.want) moveSh({ t: 'deck' }); else toast(!yours ? 'It’s ' + S.seats[S.turn].name + '’s turn' : S.want ? 'One moment…' : 'You already have a new card'); return; }
    if (a === 'mayi' || (a === 'disc' && !yours && X.canMay(S, i) && S.may[i] === undefined)) return moveSh({ t: 'may' }); if (a === 'nope') return moveSh({ t: 'pass' });
    if (a === 'disc') {
      if (!yours) return toast('It’s ' + S.seats[S.turn].name + '’s turn'); if (S.need === 'draw') { if (S.want) return; return moveSh({ t: 'take' }); }
      if (pickd.length !== 1) return toast(pickd.length ? 'Pick just one card to throw away' : 'First tap the card you want to throw away'); return moveSh({ t: 'toss', c: pickd[0] });
    }
    if (a === 'slot') {
      var isS = con()[k] === 'S', chk = isS ? X.asSet : X.asRun, old = staged[k] || []; if (!pickd.length) { if (staged[k]) { delete staged[k]; draw(); } else toast(isS ? 'Pick 3 or more cards of the same number, then tap here' : 'Pick 4 or more cards in a row of one suit, then tap here', 3200); return; }
      var both = old.concat(pickd), use = chk(both) ? both : chk(pickd) ? pickd.slice() : null; if (!use) return toast(isS ? 'A set is 3 or more of the same number. At least half must be real cards, not jokers.' : 'A run is 4 or more in a row of one suit. At least half must be real cards, not jokers.', 3800);
      staged[k] = use; pickd = []; sfx('put'); return draw();
    }
    if (a === 'meld') { if (!yours || S.need !== 'play') return; if (!S.down[i]) return toast('Lay down your own ' + conText(S.hole - 1) + ' first'); if (!pickd.length) return toast('First tap a card in your hand'); if (!X.fits(S.melds[k], pickd[0])) return toast('That card doesn’t fit there'); return moveSh({ t: 'lay', c: pickd[0], m: k }); }
    if (a === 'laydown') { var m = stagedAll() || X.ready(S.hands[i], con()); if (!m) return; tapSh.m = m; sheet('down', '<h2>Lay these down?</h2>' + m.map(function (q, n) { return '<div class="dwn"><b>' + (con()[n] === 'S' ? 'Set' : 'Run') + '</b><span class="fan">' + (con()[n] === 'S' ? X.asSet(q) : X.asRun(q)).c.map(function (x) { return pc(x, 'm'); }).join('') + '</span></div>'; }).join('') + '<p style="font-size:15px;color:var(--mut);margin:12px 0 0">Once you’re down you can add more cards to any set or run, but you can’t say “May I?” this round.</p><button class="btn" data-a="downok">Lay down</button><button class="btn pl" data-a="close">Let me choose myself</button>'); return; }
    if (a === 'downok') { closeSheet(); return moveSh({ t: 'down', m: tapSh.m }); }
  }
  function rulesSh() {
    var q = function (s) { return s.split(' ').map(function (x) { return x === '*' ? 52 : 'shdc'.indexOf(x[x.length - 1]) * 13 + RK.indexOf(x.slice(0, -1)); }); }, ex = function (s, t) { return '<div class="dwn"><span class="fan">' + q(s).map(function (x) { return pc(x, 'm'); }).join('') + '</span><div>' + t + '</div></div>'; };
    sheet('rules', head('Shanghai rules') + '<p>Seven rounds. In each one you lay down certain sets and runs, then get rid of your cards. The <b>lowest</b> total wins.</p>' + ex('7s 7h 7d', '<b>Set:</b> 3 or more of the same number') + ex('4h 5h 6h 7h', '<b>Run:</b> 4 or more in a row, same suit') + ex('Qs * As Js', '<b>Jokers</b> can be any card. At least half of each set or run must be real cards.').replace(/Qs \*/, '') +
      '<h3 style="font-size:23px;margin:16px 0 6px">The rounds</h3><table>' + X.CON.map(function (_, k) { return '<tr><td>Round ' + (k + 1) + '</td><td style="text-align:right">' + conText(k) + '</td></tr>'; }).join('') + '</table><p style="margin-top:12px">Everyone gets 11 cards each round.</p><p><b>Your turn:</b> take the top card from the deck or the discard pile. Then throw one card away.</p><p><b>Laying down:</b> once you have everything the round asks for, lay it all down on your turn. After that you can add cards to any set or run on the table, yours or anyone’s.</p>' +
      '<p><b>May I?</b> Want the discard when it isn’t your turn? Say “May I?” If the player whose turn it is doesn’t take it, you get it plus 2 extra cards from the deck. You can do this twice each round, until you lay down. If two people ask, the next in turn order gets it.</p><p><b>The end of a round:</b> when someone has no cards left. Everyone else adds up the cards in their hand.</p><table><tr><td>2 to 9</td><td style="text-align:right">5 points</td></tr><tr><td>10, jack, queen, king</td><td style="text-align:right">10 points</td></tr><tr><td>Ace (high or low)</td><td style="text-align:right">15 points</td></tr><tr><td>Joker</td><td style="text-align:right">20 points</td></tr></table><p style="margin-top:12px">Two decks with jokers, or three decks for five or six players.</p><button class="btn" data-a="tut" data-g="shanghai">Show me with the tutorial</button>');
  }
  function qc(s) { return s === '*' ? 52 : 'shdc'.indexOf(s[s.length - 1]) * 13 + RK.indexOf(s.slice(0, -1)); }
  var SSTEPS = [
    { t: 'Shanghai has 7 rounds. In each one you collect certain <b>sets</b> and <b>runs</b>. The lowest total wins.', next: 1 },
    { t: 'A <b>set</b> is 3 or more of the same number. A <b>run</b> is 4 or more in a row in one suit. Round 1 needs <b>two sets</b>.', next: 1 },
    { t: 'You already have three kings and two 7s! A turn starts with a new card: tap the <b>deck</b>.', ok: function (a) { return a.t === 'deck'; }, glow: ['deck'] },
    { t: 'That queen doesn’t help. Every turn ends by throwing a card away: tap the <b>queen</b>, then the <b>discard pile</b>.', ok: function (a) { return a.t === 'toss' && a.c === qc('Qc'); }, glow: ['h' + (39 + 11), 'disc'] },
    { t: 'Now it’s my turn, dear…', bots: [[1, { t: 'deck' }], [1, { t: 'go' }], [1, { t: 'toss', c: 6 }]] },
    { t: 'I threw away a 7, and you need one! It’s Grandpa’s turn, but you can still ask. Tap <b>May I?</b>', ok: function (a) { return a.t === 'may'; }, glow: ['disc'], msg: 1 },
    { t: 'Yes, you may! You get the 7 plus <b>2 extra cards</b>. You can ask twice each round.', bots: [[2, { t: 'deck' }], [2, { t: 'go' }], [2, { t: 'go' }], [2, { t: 'toss', c: 35 }]], hold: 2200 },
    { t: 'Your turn again. Tap the <b>deck</b>.', ok: function (a) { return a.t === 'deck'; }, glow: ['deck'] },
    { t: 'You have two sets: kings and 7s! Tap <b>Lay down</b>.', ok: function (a) { return a.t === 'down'; }, glow: [], msg: 1 },
    { t: 'Now you can add cards to anything on the table. Tap your last <b>king</b>, then the <b>set of kings</b>.', ok: function (a) { return a.t === 'lay' && X.rank(a.c) === 12 && !X.joker(a.c); }, glow: function () { return tutLay(function (c) { return !X.joker(c) && X.rank(c) === 12; }); } },
    { t: 'A <b>joker</b> can be any card! Tap it, then tap a <b>set</b>.', ok: function (a) { return a.t === 'lay' && X.joker(a.c); }, glow: function () { return tutLay(X.joker); } },
    { t: 'Cards left in your hand count against you, so get rid of them fast. Tap <b>any card</b>, then the <b>discard pile</b>.', ok: function (a) { return a.t === 'toss'; }, glow: ['disc'] },
    { t: 'The round ends when someone has no cards left. Everyone else adds up their hand: 2 to 9 count 5, 10 to king count 10, aces 15, and jokers 20.', next: 1 },
    { t: 'You’re ready! I play an easy game, but Grandpa has been at this for years.', next: 1, last: 1 }
  ];
  function tutLay(f) { var c = T.hands[0].filter(f)[0], o = c === undefined ? [] : ['h' + c]; T.melds.forEach(function (m, k) { if (c !== undefined && X.fits(m, c)) o.push('m' + k); }); return o; }
  function tutShState() {
    var S = X.lobby('TUTR.s', me.k, me.name); S.seats.push({ k: 'gma', name: 'Grandma', ai: 'easy' }, { k: 'gpa', name: 'Grandpa', ai: 'hard' }); S = X.start(S); S.tut = 1; S.turn = S.first = 0; S.buys = [0, 2, 2]; S.last = {};
    S.hands = ['Kh Ks Kd 7c 7h 4s 5s 9d 2c Jh 6d', '7s 3s 8c 10h Ah 6c 9s 4d Qd 2h Jc', '10d 5c 8h Jd 3c 9h As 6h Qs 4c 2s'].map(function (h) { return h.split(' ').map(qc); }); S.disc = [qc('8d')];
    S.deck = '9c 5h 10s 6s Ac Kc 2d 3h * 4h Qc'.split(' ').map(qc); return S;
  }
