// Café Spies: one-word clues for secret words. The server only sends the secret words this player may see
(function () {
  var menu = '', peek = false, look = false, num = 1, was = {}, TEAM = [['Melange', '#c22a58'], ['Mokka', '#1b5fbe']], SAFE = '#1c8446';
  var I = {
    c: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 20c0-9 3-13 7-13 2 0 2.500 1.500 4 1.500S26 7 28 7c4 0 7 4 7 13z" fill="currentColor"/><path d="M5 21.500c6-2.200 32-2.200 38 0-2 4-36 4-38 0z" fill="currentColor"/><path d="M10 29h11c0 6-2 8-5.500 8S10 35 10 29zM27 29h11c0 6-2 8-5.500 8S27 35 27 29zM20 30h8" fill="currentColor" stroke="currentColor" stroke-width="2.500" stroke-linejoin="round"/></svg>',
    n: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 20h24v9c0 6-4 9-9 9h-6c-5 0-9-3-9-9z" fill="currentColor"/><path d="M34 22h3.500a4.500 4.500 0 0 1 0 9H33M17 15c-2-3 2-4 0-7M26 15c-2-3 2-4 0-7M8 42h28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
    x: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="20" cy="18" r="11.500" fill="none" stroke="currentColor" stroke-width="4"/><path d="M28.500 26.500L41 39" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M20 19c-3-3-6-1-7.500 1.500 3 1.500 6 1 7.500-.5 1.500 1.500 4.500 2 7.500.5C26 18 23 16 20 19z" fill="currentColor"/></svg>'
  };
  function D() { return S.D; }
  function sz(w) { return Math.max(5, Math.min(8, Math.round(w.length + (w.match(/[mw]/gi) || []).length * .55))); } // m and w are wide
  function me() { return of(ME); }
  function plays() { return S.P.some(function (p) { return p.k === ME && p.in; }); }
  function vs() { return st === 'lobby' || !D().mode ? S.P.filter(function (p) { return p.on; }).length > 3 : D().mode === 'vs'; }
  function giver() { return D().mode === 'co' ? D().giver : D().G[D().team]; }
  function team(t) { return S.P.filter(function (p) { return p.in && p.t === t; }); }
  function guess() { return D().mode === 'co' ? S.P.filter(function (p) { return p.in && p.k !== giver(); }) : team(D().team).filter(function (p) { return p.k !== giver(); }); }
  function mine() { return st === 'play' && D().stage === 'guess' && guess().some(function (p) { return p.k === ME; }); }
  function turn() { return st === 'play' && D().stage === 'clue' && giver() === ME; }
  function up() { return D().stage === 'clue' ? [giver()] : guess().map(function (p) { return p.k; }); }
  function got(t) { var n = 0, R = D().R; for (var i in R) if (t === undefined ? R[i].t === 'c' : R[i].t === t) n++; return n; }
  function key() { return D().K.all || D().K[ME] || null; }
  function names(P) { return list(P.map(function (p) { return p.name; })); }
  function seesKey() { return D().mode === 'vs' ? !!D().K.all : !!key() && (peek || giver() === ME) && st === 'play'; }
  function shut(i) { return !!D().R[i] || (D().no[i] || []).indexOf(giver()) >= 0; }
  function status() {
    if (st !== 'play') return ''; var g = giver(), G1 = guess(), t = D().mode === 'vs' ? 'Team ' + TEAM[D().team][0] : '';
    if (D().stage === 'clue') return g === ME ? 'Your turn: give a clue' : (of(g).on ? of(g).name + ' is thinking of a clue' : 'Waiting for ' + of(g).name + '’s clue');
    if (mine()) return D().hits ? 'Right! Try another, or stop' : 'Which words fit the clue?'; if (g === ME) return names(G1) + (G1.length > 1 ? ' are' : ' is') + ' guessing'; return (t || names(G1)) + (t || G1.length < 2 ? ' is' : ' are') + ' guessing';
  }
  function draw() {
    if (!$('caf')) return; var d = D(), K = key(), show = seesKey(), end = st === 'done', my = d.pick[ME], h = '';
    var left = d.left - (d.res && d.res.ok ? 1 : 0); // the clue that won is used up, as the result says
    $('ctp').innerHTML = d.mode === 'co' ? '<span><b>' + got() + '</b> of 15 contacts</span><span><b>' + left + '</b> ' + (left === 1 ? 'clue left' : 'clues left') + '</span>' : TEAM.map(function (T, t) { return '<span class="tm' + (st === 'play' && d.team === t ? ' on' : '') + '" style="--c:' + T[1] + '">' + T[0] + '<b>' + (d.tot[t] - got(t)) + '</b>left</span>'; }).join('');
    $('cst').textContent = status() || (end ? 'Here’s where everyone was hiding' : ''); $('cst').className = 'say' + (turn() || mine() ? ' me' : ''); $('cst').style.display = $('cst').textContent ? '' : 'none';
    d.W.forEach(function (w, i) {
      var r = d.R[i], k = end ? (d.mode === 'vs' ? K && K[i] : (function () { var a = Object.keys(d.K).map(function (p) { return d.K[p][i]; }); return a.indexOf('c') >= 0 ? 'c' : a.indexOf('x') >= 0 ? 'x' : 'n'; })()) : show && K ? K[i] : '', t = r ? r.t : k, c = 'w l' + sz(w), col0 = '';
      if (t === 0 || t === 1) col0 = TEAM[t][1]; else if (t === 'c') col0 = SAFE; if (r) c += ' up ' + (t === 'x' ? 'x' : t === 'n' ? 'n' : 'c'); else if (k !== '' && k !== undefined) c += ' key ' + (k === 'x' ? 'x' : k === 'n' ? 'n' : 'c'); if (!r && shut(i) && st === 'play') c += ' no'; if (my === i) c += ' sel'; if (end) c += ' end'; if (d.last && d.last.i === i && was.n !== d.last.n) c += ' pop';
      var P = S.P.filter(function (p) { return d.pick[p.k] === i && p.k !== ME; }), N = (d.no[i] || []).length && !r;
      h += '<button class="' + c + '" data-i="' + i + '"' + (col0 ? ' style="--t:' + col0 + '"' : '') + (r || !mine() || shut(i) ? ' tabindex="-1"' : '') + ' aria-label="' + w + (r ? t === 'x' ? ', the Inspector' : t === 'n' ? ', a guest' : ', a contact' : '') + '">' + (r || k === 'x' || (k === 'c' || k === 0 || k === 1) ? I[t === 'x' ? 'x' : t === 'n' ? 'n' : 'c'] : '') + '<span>' + w + '</span>' + (N ? '<em>' + d.no[i].map(function (g) { return '<u title="Not one of ' + esc(of(g).name) + '’s" style="background:' + col(g) + '"></u>'; }).join('') + '</em>' : '') + (P.length ? '<i>' + P.map(function (p) { return face(p); }).join('') + '</i>' : '') + '</button>';
    });
    var g = $('cgr'); if (g._h !== h) { g._h = h; g.innerHTML = h; } if (d.last) was.n = d.last.n;
    var f = '', q = d.clue; if (q && st === 'play') f += '<div class="clu">' + face(of(q.k)) + '<b translate="no" class="' + (q.w.length > 11 ? 'lg' : '') + '">' + esc(q.w) + '</b><strong>' + q.c + '</strong></div>';
    if (turn()) f += '<button class="btn" data-c="clue">Give a clue</button>'; else if (mine()) f += '<div class="two"><button class="btn" data-c="flip"' + (my === undefined ? ' disabled>Tap a word' : '>Turn over “' + d.W[my] + '”') + '</button>' + (d.hits ? '<button class="btn sec" data-c="stop">Stop</button>' : '') + '</div>'; else if (end) f += '<button class="btn" data-c="res">Results</button>';
    f += '<div class="tools"><button data-c="log">Clues so far</button>' + (d.mode === 'co' && st === 'play' && K && giver() !== ME ? '<button data-c="peek" aria-pressed="' + peek + '" class="' + (peek ? 'on' : '') + '">My words</button>' : '') + '<button data-c="how">How to play</button></div>';
    var e = $('cft'); if (e._h !== f) { e._h = f; e.innerHTML = f; }
  }
  function words(K, t) { return D().W.filter(function (w, i) { return K && K[i] === t && !D().R[i]; }); }
  function myside() { return D().mode === 'co' ? 'c' : D().team; }
  var HOW = {
    co: '<p><b>15 contacts</b> are hiding behind the 25 words. Find them all together before the clues run out.</p><p>Each of you knows <b>different</b> secret words. When it’s your turn, give a clue of <b>one word</b> and say how many of your words it fits, like “winter, 3”. The others tap the words they think you mean.</p><p>A <b>contact</b>: keep going, or stop. A <b>guest</b>: the turn is over. The <b>Inspector</b>: you’re caught, and the game is lost!</p>',
    vs: '<p>Two teams look for their own contacts behind the 25 words. The first team to find all of theirs wins.</p><p>In each team, <b>one player knows the secret words</b> and gives clues: <b>one word</b>, and how many words it fits, like “winter, 3”. The rest of the team taps the words they think are meant, up to one more than the number.</p><p>Your <b>contact</b>: keep going, or stop. A <b>guest</b> or the other team’s contact: the turn is over. The <b>Inspector</b>: your team loses at once!</p>'
  };
  Games.cafe = {
    name: 'Café Spies', stay: true, calm: true, linger: 2300, first: 'mid', how: 'Give one-word clues so the others find the hidden spies. 2 or 3 play together, 4 to 8 in teams. No hurry: the game waits for you.',
    ppl: function () { return vs(); }, hue: function (k) { return S && vs() && TEAM[of(k).t] ? TEAM[of(k).t][1] : ''; }, tint: function (t) { return TEAM[t][1]; },
    wait: function (on) { return on.length < 2 ? 'Waiting for one more' : on.length > 3 && [0, 1].some(function (t) { return on.filter(function (p) { return p.t === t; }).length < 2; }) ? 'Each team needs two' : ''; },
    lobby: function () {
      if (!vs()) { var o = opt || 'mid'; return '<div class="lvs">' + [['easy', 'Relaxed', 11], ['mid', 'Normal', 9], ['hard', 'Tricky', 8]].map(function (a) { return '<button data-o="' + a[0] + '" class="' + (a[0] === o ? 'on' : '') + '">' + a[1] + '<small>' + a[2] + ' clues</small></button>'; }).join('') + '</div>'; }
      return '<div class="tms">' + TEAM.map(function (T, t) { return '<div style="--c:' + T[1] + '"><h3>Team ' + T[0] + '</h3>' + S.P.filter(function (p) { return p.t === t; }).map(function (p) { return '<button data-r="team" data-k="' + esc(p.k) + '" class="' + (p.on ? '' : 'off') + '">' + face(p) + '<span>' + esc(nm(p.k)) + (p.gv ? '<small>gives the clues</small>' : '') + '</span></button>'; }).join('') + '</div>'; }).join('') + '</div><p>Tap a name to switch teams.</p><button class="btn sec" data-r="gv">' + (me().gv ? 'Let somebody else give the clues' : 'I’d like to give the clues') + '</button>';
    },
    begin: function () { menu = ''; peek = false; look = false; num = 1; was = { n: D().last ? D().last.n : 0 }; $('game').innerHTML = '<div id="caf"><div id="ctp"></div><div id="cst" class="say"></div><div id="cgr" translate="no"></div><div id="cft"></div></div>'; $('cgr').onclick = function (e) { var b = e.target.closest('[data-i]'); if (b) Games.cafe.tap(+b.dataset.i); }; $('cft').onclick = function (e) { var b = e.target.closest('[data-c]'); if (b && !b.disabled) Games.cafe.act(b.dataset.c, b); }; if (!keep('cafe.how', 0)) { put('cafe.how', 1); menu = 'how'; } },
    tap: function (i) { if (!mine()) return; if (D().R[i]) return; if (shut(i)) return toast('That one isn’t ' + of(giver()).name + '’s'); tone(600, 0, .05, .05); send({ op: 'pick', i: i }); },
    state: function (prev, back) {
      var d = D(), l = d.last, o = prev && prev.phase === 'play' ? prev.D : null; if (o && l && (!o.last || o.last.n !== l.n)) { var w = '“' + d.W[l.i] + '”'; if (l.r === 'ok') { sfx('got'); toast(w + ': a contact!', 2000); } else if (l.r === 'x') { sfx('oops'); toast(w + ': the Inspector!', 2300); } else { sfx('them'); toast(w + (l.r === 'n' ? ': just a guest' : ': the other team’s contact'), 2300); } }
      var was1 = o && (o.stage === 'clue' ? (o.mode === 'co' ? o.giver : o.G[o.team]) === ME : o.guessing), now = turn() || mine(); d.guessing = mine(); if (now && !was1 && o && !back) setTimeout(function () { sfx('turn'); }, l && o.last !== l ? 500 : 0);
      if (menu === 'clue' && !turn()) menu = ''; if (o && o.n !== d.n && turn()) { num = 1; peek = false; } if (st === 'done' && prev && prev.phase === 'play') { menu = ''; look = false; } draw();
    },
    msg: function (m) { if (m.op === 'bad') toast(m.t, 3200); },
    chip: function (p) { return st !== 'lobby' && D().mode === 'vs' && D().G.indexOf(p.k) >= 0 ? '★' : p.in ? '' : '👁'; }, tapChip: function (k) { var p = of(k); toast(!p.in ? p.name + ' is watching' : D().mode === 'vs' ? nm(k) + ': Team ' + TEAM[p.t][0] + (D().G.indexOf(k) >= 0 ? ', gives the clues' : '') : nm(k) + (p.on || k === ME ? '' : ': not here right now')); },
    won: function () { var r = D().res; return D().mode === 'co' ? r.ok : me().t === r.team && plays(); },
    over: function (back) {
      if (menu) return this.panel(); if (look) return ''; var r = D().res, co = D().mode === 'co', h = co ? r.ok ? 'You did it!' : r.why === 'x' ? 'Caught!' : 'Out of clues' : 'Team ' + TEAM[r.team][0] + ' wins!';
      var t = co ? r.ok ? 'All 15 contacts found' + (D().left > 1 ? ', with ' + (D().left - 1) + (D().left > 2 ? ' clues' : ' clue') + ' to spare.' : ' with the very last clue!') : (r.why === 'x' ? 'You walked right into the Inspector. ' : '') + 'You found ' + got() + ' of 15 contacts.' : r.why === 'x' ? 'Team ' + TEAM[1 - r.team][0] + ' walked right into the Inspector.' : 'All of their contacts are found.';
      var P = co ? S.P.filter(function (p) { return p.in; }) : team(r.team); return ant('ant') + '<div class="wn">' + P.map(function (p) { return face(p); }).join('') + '</div><h2>' + h + '</h2><p>' + t + '</p><button class="btn" data-r="again">Play again</button><button class="btn sec" data-r="look">Look at the table</button>' + back;
    },
    panel: function () {
      if (!menu || st === 'lobby') return ''; var d = D(), x = '<button class="btn pl" data-r="shut">Close</button>';
      if (menu === 'clue') {
        var K = key(), T = words(K, myside()), B = words(K, 'x');
        return '<h2>Your clue</h2><div class="cin"><input id="cw" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" aria-label="Your clue" placeholder="One word"></div><p class="ask">How many words does it fit?</p><div class="nums">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].slice(0, Math.max(1, T.length)).map(function (n) { return '<button data-r="num" data-i="' + n + '" class="' + (n === num ? 'on' : '') + '">' + n + '</button>'; }).join('') + '</div><button class="btn" data-r="say">Give this clue</button><div class="mw"><b style="color:' + (d.mode === 'co' ? SAFE : TEAM[d.team][1]) + '">Find</b> ' + '<bdi translate="no">' + T.map(esc).join(', ') + '</bdi>' + (B.length ? '<br><b>Avoid</b> <bdi translate="no">' + B.map(esc).join(', ') + '</bdi>' : '') + '</div>' + x;
      }
      if (menu === 'log') return '<h2>Clues so far</h2>' + (d.log.length ? '<div class="lgs">' + d.log.map(function (l) { return '<div>' + face(of(l.k)) + '<span translate="no"><b>' + esc(l.w) + ' ' + l.c + '</b>' + (l.H.length ? '<small>' + l.H.map(function (h) { return '<i class="' + h[1] + '">' + (h[1] === 'ok' ? '✓ ' : h[1] === 'x' ? '✕ ' : '– ') + esc(d.W[h[0]]) + '</i>'; }).join(' ') + '</small>' : '') + '</span></div>'; }).reverse().join('') + '</div>' : '<p>No clues yet.</p>') + x;
      if (menu === 'set') {
        var gone = st === 'play' && plays() && up().every(function (k) { return k !== ME && !of(k).on; }), g = giver(), take = gone && d.mode === 'vs' && d.stage === 'clue' && me().t === d.team && team(d.team).length > 2;
        return '<h2>Settings</h2><div class="pick"><button data-r="how"><span>How to play</span></button>' + (LES ? '' : '<button data-r="learn"><span>Tutorial</span></button>') + '<button data-r="snd" role="switch" aria-checked="' + sound + '"><span>Sound effects</span><s class="' + (sound ? 'on' : '') + '"></s></button>' + (take ? '<button data-r="take"><span>Give the clues instead<small>' + esc(of(g).name) + ' isn’t here right now</small></span></button>' : '') + (gone ? '<button data-r="skip"><span>Skip this turn<small>' + esc(names(up().map(of))) + (up().length > 1 ? ' aren’t' : ' isn’t') + ' here right now</small></span></button>' : '') + '</div>' + x;
      }
      return '<h2>How to play</h2><div class="hw">' + HOW[d.mode] + '<div class="lgd"><span style="color:' + SAFE + '">' + I.c + 'Contact</span><span style="color:#8a6a45">' + I.n + 'Guest</span><span style="color:#27343b">' + I.x + 'Inspector</span></div></div><button class="btn" data-r="shut">Got it</button>';
    },
    gear: function () { if (st === 'lobby') return; menu = 'set'; panel(); }, shut: function () { if (menu === 'clue') return; menu = ''; panel(); },
    act: function (a, b) {
      var d = D(); if (a === 'clue') { menu = 'clue'; num = 1; panel(); var w = $('cw'); w.focus(); w.onkeydown = function (e) { if (e.key === 'Enter') Games.cafe.act('say'); }; return; }
      if (a === 'num') { num = +b.dataset.i; [].forEach.call(document.querySelectorAll('.nums button'), function (e) { e.classList.toggle('on', +e.dataset.i === num); }); return; }
      if (a === 'say') { var t = $('cw').value.trim(); if (!t) { toast('Type a word first'); return $('cw').focus(); } if (!send({ op: 'clue', w: t, c: num, n: d.n })) toast('No connection. Try again.'); return; }
      if (a === 'flip') { if (d.pick[ME] !== undefined) send({ op: 'flip', i: d.pick[ME], n: d.n }); return; } if (a === 'stop') return void send({ op: 'stop', n: d.n }); if (a === 'peek') { peek = !peek; return draw(); } if (a === 'res') { look = false; return panel(); }
      if (a === 'look') { look = true; return panel(); } if (a === 'team') return void send({ op: 'team', k: b.dataset.k }); if (a === 'gv') return void send({ op: 'gv' }); if (a === 'snd') { flip(); return panel(); } if (a === 'take' || a === 'skip') { menu = ''; send({ op: a, n: d.n }); return panel(); }
      menu = a === 'log' || a === 'how' ? a : ''; panel();
    },
    dbg: function () { return { sz: sz, turn: turn, mine: mine, giver: giver, key: key, draw: draw }; }
  };
})();
