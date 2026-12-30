// Harbor & Hearth: the map, the cargo and the trades. The rules are on the server (server/src/harbor.js), COST and the map are the same here
(function () {
  var sel = -1, menu = '', tr = { g: 0, w: 4, gn: 1, wn: 1 }, was = {}, lit = 0, RN = ['wood', 'stone', 'grain', 'wool', 'copper'], CO = { near: [1, 1, 1, 1, 0], far: [2, 1, 1, 2, 0], town: [0, 2, 2, 0, 1] }, R = 50, W = R * Math.sqrt(3) / 2;
  // an archipelago around a lagoon. Games that began before it was drawn (no D.map) keep their old map
  var ISLES = [], OLD = []; [[-2, 0, 4], [-3, -1, 3], [-4, -2, 2, 4], [-3, 1, 3], [-4, -2, 0, 2], [-1, 1]].forEach(function (r, y) { r.forEach(function (x) { ISLES.push([x, y]); }); }); [3, 4, 5, 4, 3].forEach(function (n, y) { for (var x = 0; x < n; x++) OLD.push([x * 2 - n + 1, y]); });
  function at(i) { return (S.D.map ? ISLES : OLD)[i]; }
  var LAND = ['#4f9a5f', '#93a3ad', '#ecc152', '#a4d27c', '#cf8055'], EDGE = ['#3a7a49', '#74858f', '#cfa233', '#82b35b', '#ae633b'];
  // pictures, 40 x 40 around the middle
  var IC = [
    '<path d="M-3 12h6v7h-6z" fill="#7a4e2a"/><path d="M0-19L12-3H6L15 9H-15L-6-3H-12z" fill="#1f6b3a" stroke="#14502a" stroke-width="2" stroke-linejoin="round"/><path d="M0-14L6-6M-3 1l8 5" stroke="#4f9a5f" stroke-width="2.500" stroke-linecap="round"/>',
    '<path d="M-17 13L-14-3-4-13 8-11 16 1 17 13z" fill="#c9d2d8" stroke="#56646d" stroke-width="2.500" stroke-linejoin="round"/><path d="M-4-13L-1-2-14-3M-1-2L8-11M-1-2L5 13" fill="none" stroke="#8e9ca5" stroke-width="2" stroke-linejoin="round"/>',
    '<path d="M0 18V-4" stroke="#9a6a10" stroke-width="3" stroke-linecap="round"/><g fill="#ffdf7a" stroke="#9a6a10" stroke-width="1.800"><ellipse cx="0" cy="-14" rx="4" ry="6"/><ellipse cx="-7" cy="-7" rx="4" ry="6.500" transform="rotate(-32 -7 -7)"/><ellipse cx="7" cy="-7" rx="4" ry="6.500" transform="rotate(32 7 -7)"/><ellipse cx="-7" cy="3" rx="4" ry="6.500" transform="rotate(-32 -7 3)"/><ellipse cx="7" cy="3" rx="4" ry="6.500" transform="rotate(32 7 3)"/></g>',
    '<path d="M-17 15L6-9M18 13L-4-10" stroke="#8a6b43" stroke-width="2.800" stroke-linecap="round"/><circle cx="7" cy="-10" r="2.600" fill="#8a6b43"/><circle cx="-5" cy="-11" r="2.600" fill="#8a6b43"/><circle cy="3" r="12.500" fill="#f4a6c0" stroke="#a83a63" stroke-width="2.200"/><path d="M-10-3Q2-1 8 12M-12 5Q-3 5 2 15M-4-9Q9-5 12 5M9 10q9 1 8 7" fill="none" stroke="#a83a63" stroke-width="2" stroke-linecap="round"/>',
    '<g stroke="#7c3f1d" stroke-width="2.200" stroke-linejoin="round"><path d="M-18 15l3-11H-3l3 11z" fill="#e58a45"/><path d="M0 15L3 4h12l3 11z" fill="#d97835"/><path d="M-9 3L-6-8H6L9 3z" fill="#f7a869"/></g><path d="M-5-4H4M-14 8H-5M4 8h9" stroke="#ffe0c2" stroke-width="2.200" stroke-linecap="round"/><path d="M13-17l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill="#fff3c4"/>'
  ];
  var PIP = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  function ic(r, n) { return '<svg class="ri" viewBox="-20 -20 40 40" role="img" aria-label="' + RN[r] + '">' + IC[r] + '</svg>' + (n || ''); }
  function many(n, r) { return '<b class="mr">' + n + ic(r) + '</b>'; }
  function die(n) { return '<svg class="die" viewBox="0 0 40 40" role="img" aria-label="' + n + '"><rect x="2" y="2" width="36" height="36" rx="9" fill="#fff8e9" stroke="#d9ceb6" stroke-width="2"/>' + PIP[n].map(function (p) { return '<circle cx="' + (10 + p % 3 * 10) + '" cy="' + (10 + (p / 3 | 0) * 10) + '" r="3.600" fill="#27343b"/>'; }).join('') + '</svg>'; }
  function D() { return S.D; }
  function own(k) { var a = []; for (var i in D().O) if (D().O[i].k === k) a.push(+i); return a; }
  function pts(k) { return own(k).reduce(function (a, i) { return a + D().O[i].t; }, 0); }
  function my() { return st === 'play' && D().turn === ME; }
  function cargo() { var c = D().R[ME]; return Array.isArray(c) ? c : [0, 0, 0, 0, 0]; }
  function near(i, j) { var a = at(i), b = at(j), x = Math.abs(a[0] - b[0]), y = Math.abs(a[1] - b[1]); return y === 0 && x === 2 || y === 1 && x === 1; }
  function kind(i) { var o = D().O[i]; return o ? o.k === ME && o.t === 1 ? 'town' : '' : own(ME).some(function (j) { return near(i, j); }) ? 'near' : 'far'; }
  function can(C) { var c = cargo(); return C.every(function (n, r) { return c[r] >= n; }); }
  function asked() { var o = D().offer; return st === 'play' && o && !my() && of(ME).in && o.no.indexOf(ME) < 0; }
  function house(t, c) { return t === 2 ? '<g fill="' + c + '" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"><path d="M-22 11V-6l9-9 9 9v17z"/><path d="M0 11v-21l11-12 11 12v21z"/></g><g fill="#fff"><path d="M-16 11v-8h6v8zM7 11V2h8v9z"/><circle cx="11" cy="-7" r="2.800"/></g>' : '<path d="M-14 11V-5L0-18 14-5v16z" fill="' + c + '" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/><path d="M-4 11V1h8v10z" fill="#fff"/>'; }
  // every region is an island of its own: a round-ish coast, a little different each time
  function coast(r, i) { var p = [], n = 10; for (var a = 0; a < n; a++) { var q = r * (1 + .055 * Math.sin(i * 2.3 + a * 2.6) + .03 * Math.cos(i * 5.1 + a * 1.7)); p.push([Math.sin(a * 2 * Math.PI / n) * q, -Math.cos(a * 2 * Math.PI / n) * q]); }
    return p.map(function (c, k) { var d = p[(k + 1) % n]; return (k ? '' : 'M' + ((p[n - 1][0] + c[0]) / 2).toFixed(1) + ' ' + ((p[n - 1][1] + c[1]) / 2).toFixed(1)) + 'Q' + c[0].toFixed(1) + ' ' + c[1].toFixed(1) + ' ' + ((c[0] + d[0]) / 2).toFixed(1) + ' ' + ((c[1] + d[1]) / 2).toFixed(1); }).join('') + 'z'; }
  var SHORE = [], LAWN = []; for (var ci = 0; ci < 19; ci++) { SHORE.push(coast(R - 4, ci)); LAWN.push(coast(R - 11, ci)); }
  function pips(n, x, y) { return '<g transform="translate(' + x + ' ' + y + ')" role="img" aria-label="' + n + '"><rect x="-12" y="-12" width="24" height="24" rx="6" fill="#fff" stroke="#27343b" stroke-width="1.800"/>' + PIP[n].map(function (p) { return '<circle cx="' + (p % 3 - 1) * 6.4 + '" cy="' + ((p / 3 | 0) - 1) * 6.4 + '" r="2.500" fill="#27343b"/>'; }).join('') + '</g>'; }
  function map() {
    var d = D(), e = d.ev, now = lit > Date.now() && e && e.t === 'roll' ? e.d : 0, P = d.H.map(function (_, i) { return [at(i)[0] * W, at(i)[1] * R * 1.5]; }), s = '<svg id="hmap" viewBox="' + (d.map ? '-218 -52 436 482' : '-222 -56 444 412') + '" role="group" aria-label="The islands">', act = my() && (d.stage === 'act' && !d.offer);
    d.H.forEach(function (_, i) { for (var j = i + 1; j < 19; j++) if (near(i, j)) s += '<path d="M' + P[i].map(Math.round).join(' ') + 'L' + P[j].map(Math.round).join(' ') + '" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round" stroke-dasharray=".1 7"/>'; }); // a ferry between neighbors
    d.H.forEach(function (h, i) {
      var o = d.O[i], k = act ? kind(i) : '', on = my() && d.stage === 'found' ? !o : act && k && can(CO[k]), c = 'hx' + (on ? ' ok' : '') + (sel === i ? ' sel' : '') + (now === h.n && o ? ' lit' : '') + (e && e.i === i && was.id !== e.id ? ' pop' : '');
      s += '<g class="' + c + '" data-i="' + i + '" transform="translate(' + P[i][0].toFixed(1) + ' ' + P[i][1] + ')"><path d="' + SHORE[i] + '" transform="translate(0 5)" fill="#0c4650"/><path d="' + SHORE[i] + '" fill="#f6e3b4"/><path class="ld" d="' + LAWN[i] + '" fill="' + LAND[h.r] + '" stroke="' + EDGE[h.r] + '" stroke-width="2"/>' +
        (o ? '<g class="bd" transform="translate(0 -9) scale(1.100)">' + house(o.t, col(o.k)) + '</g><g transform="translate(-14 21) scale(.52)">' + IC[h.r] + '</g>' : '<g transform="translate(0 -12) scale(.95)">' + IC[h.r] + '</g>') + pips(h.n, o ? 13 : 0, o ? 22 : 23) + '</g>';
    }); return s + '</svg>';
  }
  function you(k) { return k === ME; }
  function news() { // what happened last, in a few words
    var e = D().ev, n, h = ''; if (!e) return ''; n = esc(of(e.k).name);
    if (e.t === 'roll') { var g = e.gain[ME] || []; h = '<span>' + (you(e.k) ? 'You rolled a ' + e.d : n + ' rolled a ' + e.d) + '</span>' + g.map(function (x, r) { return x ? '<b class="mr">+' + x + ic(r) + '</b>' : ''; }).join(''); }
    else if (e.t === 'found' || e.t === 'near') h = '<span>' + (you(e.k) ? 'You have a new hamlet' : n + ' has a new hamlet') + '</span>'; else if (e.t === 'far') h = '<span>' + (you(e.k) ? 'You sailed to a new island' : n + ' sailed to a new island') + '</span>'; else if (e.t === 'town') h = '<span>' + (you(e.k) ? 'Your hamlet is a town now' : n + ' has a new town') + '</span>';
    else if (e.t === 'market') h = '<span>' + (you(e.k) ? 'You went to the market' : n + ' went to the market') + '</span>' + many(3, e.g) + '<i>→</i>' + many(1, e.w); else if (e.t === 'swap') h = '<span>' + (you(e.k) ? 'You traded with ' + esc(of(e.to).name) : you(e.to) ? n + ' traded with you' : n + ' traded with ' + esc(of(e.to).name)) + '</span>' + many(e.gn, e.g) + '<i>⇄</i>' + many(e.wn, e.w); else if (e.t === 'none') h = '<span>' + (you(e.k) ? 'Nobody wants to trade' : '') + '</span>'; return h;
  }
  function status() {
    if (st !== 'play') return ''; var d = D(), n = esc(of(d.turn).name);
    if (d.offer) return my() ? 'Waiting for an answer' : asked() ? n + ' wants to trade' : n + ' is trading';
    if (d.stage === 'found') return my() ? own(ME).length ? 'Choose a region for your second hamlet' : 'Choose a region for your first hamlet' : n + ' is choosing a region';
    return my() ? d.stage === 'roll' ? 'Your turn: roll the die' : 'Build, trade or finish your turn' : n + '’s turn';
  }
  function cost(C) { var c = cargo(); return '<div class="cst">' + C.map(function (n, r) { return n ? '<b class="mr' + (c[r] < n ? ' no' : '') + '">' + n + ic(r) + '</b>' : ''; }).join('') + '</div>'; }
  function foot() {
    var d = D(), o = d.offer, c = cargo(), h = '', k; if (st === 'done') return '<button class="btn" data-h="res">Results</button>';
    if (asked()) h = '<div class="ofr"><span>You get</span>' + many(o.gn, o.g) + '<span>You give</span>' + many(o.wn, o.w) + '</div><div class="two"><button class="btn" data-h="yes"' + (c[o.w] < o.wn ? ' disabled>You don’t have that' : '>Trade') + '</button><button class="btn sec" data-h="no">No thanks</button></div>';
    else if (my() && o) h = '<div class="ofr">' + many(o.gn, o.g) + '<i>⇄</i>' + many(o.wn, o.w) + '</div><button class="btn sec" data-h="cancel">Take it back</button>';
    else if (my() && d.stage === 'found') h = '<button class="btn" data-h="found"' + (sel < 0 ? ' disabled>Tap a region' : '>Start here') + '</button>';
    else if (my() && d.stage === 'roll') h = '<button class="btn" data-h="roll">Roll the die</button>';
    else if (my() && sel >= 0 && (k = kind(sel))) h = cost(CO[k]) + '<div class="two"><button class="btn" data-h="build"' + (can(CO[k]) ? '' : ' disabled') + '>' + (k === 'town' ? 'Turn it into a town' : k === 'near' ? 'Build a hamlet' : 'Sail there and build') + '</button><button class="btn sec" data-h="unsel">Cancel</button></div>';
    else if (my()) h = '<div class="two"><button class="btn sec" data-h="trade">Trade</button><button class="btn" data-h="end">Finish turn</button></div>';
    else if (st === 'play' && of(ME).in && !of(d.turn).on && !of(d.turn).bot) h = '<button class="btn sec" data-h="pass">Skip this turn</button>';
    return h;
  }
  function put1(id, h) { var e = $(id); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } }
  function draw() {
    if (!$('hbr')) return; var d = D(), c = cargo(), e = d.ev, me = of(ME).in; put1('hsea', map() + (e && was.die ? '<div class="hdie">' + die(was.die) + '</div>' : ''));
    var s = status(); $('hst').className = 'say' + (my() || asked() ? ' me' : ''); $('hst').style.display = s ? '' : 'none'; put1('hst', s); put1('hnw', news()); $('hcg').style.display = me ? '' : 'none';
    put1('hcg', RN.map(function (n, r) { var g = lit > Date.now() && e && e.t === 'roll' && e.gain[ME] ? e.gain[ME][r] : 0; return '<div class="' + (c[r] ? '' : 'zero') + (g ? ' got' : '') + '">' + ic(r) + '<b>' + c[r] + '</b></div>'; }).join('')); put1('hft', foot()); if (e) was.id = e.id;
  }
  function pickRow(key) { var c = cargo(); return '<div class="tr5">' + RN.map(function (n, r) { return '<button data-r="t' + key + '" data-i="' + r + '" class="' + (tr[key] === r ? 'on' : '') + '" aria-label="' + n + '" aria-pressed="' + (tr[key] === r) + '">' + ic(r) + (key === 'g' ? '<small>' + c[r] + '</small>' : '') + '</button>'; }).join('') + '</div>'; }
  function step(key, max) { return '<div class="stp"><button data-r="n' + key + '" data-i="-1" aria-label="Less"' + (tr[key] < 2 ? ' disabled' : '') + '>−</button><b>' + tr[key] + '</b><button data-r="n' + key + '" data-i="1" aria-label="More"' + (tr[key] >= max ? ' disabled' : '') + '>+</button></div>'; }
  var HOW = '<p>Build on the islands. Every hamlet is worth <b>1 point</b>, every town <b>2</b>. The first to <b>8 points</b> wins.</p><p>First, everybody founds two hamlets. Then roll the die on your turn: every region with that number gives its owner one of its goods, a town gives two. This happens on everybody’s roll. The player who rolls also gets one random card.</p><p>Then build and trade as much as you like. Swap <b>3 for 1</b> at the market, or offer the others a trade.</p>';
  function price(k, t) { return '<div><span>' + t + '</span>' + cost(CO[k]).replace(/ no"/g, '"') + '</div>'; }
  Games.harbor = {
    name: 'Harbor & Hearth', stay: true, bots: true, max: 4, linger: 2600, how: 'Build harbors on the islands, gather goods and trade. First to 8 points wins. For 2 to 4 players. No hurry: the game waits for you.',
    wait: function (on) { return on.length < 2 ? 'Add a computer or a friend' : on.length > 4 ? 'At most 4 can play' : ''; },
    resize: function () { $('app').classList.toggle('wide', innerWidth > 860 && innerHeight > 520); },
    begin: function () {
      this.resize(); sel = -1; menu = ''; was = { id: D().ev ? D().ev.id : 0, die: 0 }; $('game').innerHTML = '<div id="hbr"><div id="hst" class="say"></div><div id="hsea"></div><div id="hnw"></div><div id="hcg"></div><div id="hft"></div></div>';
      $('hsea').onclick = function (e) { var g = e.target.closest('[data-i]'); if (g) Games.harbor.tap(+g.dataset.i); }; $('hft').onclick = function (e) { var b = e.target.closest('[data-h]'); if (b && !b.disabled) Games.harbor.act(b.dataset.h, b); }; if (!keep('harbor.how', 0)) { put('harbor.how', 1); menu = 'how'; }
    },
    tap: function (i) {
      var d = D(), o = d.O[i]; if (!my() || d.offer) return; if (d.stage === 'roll') return toast('Roll the die first'); if (d.stage === 'found' ? o : !kind(i)) return toast(o.k === ME ? 'This is a town already' : 'Somebody lives here already'); sel = sel === i ? -1 : i; tone(600, 0, .05, .05); draw();
    },
    state: function (prev, back) {
      var d = D(), e = d.ev, o = prev && prev.phase === 'play' ? prev.D : null, neu = o && e && (!o.ev || o.ev.id !== e.id) && !back;
      if (e && e.t === 'roll') was.die = e.d; if (neu) { if (e.t === 'roll') { lit = Date.now() + 1800; setTimeout(function () { if (st !== 'lobby') draw(); }, 1850); sfx('tick'); if ((e.gain[ME] || []).some(Boolean)) setTimeout(function () { sfx('got'); }, 180); } else if (e.t === 'swap' && (you(e.k) || you(e.to))) sfx('got'); else if (e.t !== 'none') tone(330, 0, .12, .1); }
      if (!my() || !o || o.n !== d.n || d.offer || neu && e.i === sel) sel = -1; if (menu === 'trade' && (!my() || d.stage !== 'act' || d.offer)) menu = ''; var now = my() && !d.offer || asked(), b4 = was.now; was.now = now; if (now && !b4 && o && !back) setTimeout(function () { sfx('turn'); }, neu ? 450 : 0); if (st === 'done') menu = ''; draw();
    },
    msg: function () {}, chip: function (p) { return st === 'lobby' ? '' : p.in ? pts(p.k) : '👁'; },
    tapChip: function (k) { var p = of(k), c = D().R[k], n = Array.isArray(c) ? c.reduce(function (a, b) { return a + b; }, 0) : c; toast(!p.in ? p.name + ' is watching' : nm(k) + ': ' + pts(k) + (pts(k) === 1 ? ' point, ' : ' points, ') + n + (n === 1 ? ' card' : ' cards'), 2600); },
    score: function (p) { return p.in ? pts(p.k) : '–'; },
    panel: function () {
      if (!menu || st === 'lobby') return ''; var x = '<button class="btn pl" data-r="shut">Close</button>', c = cargo();
      if (menu === 'trade') return '<h2>Trade</h2><div class="trd"><h3>You give</h3>' + pickRow('g') + '<h3>You get</h3>' + pickRow('w') + '</div><button class="btn mk" data-r="market"' + (c[tr.g] < 3 || tr.g === tr.w ? ' disabled' : '') + '><span>Market</span>' + many(3, tr.g) + '<i>→</i>' + many(1, tr.w) + '</button><div class="ask2"><h3>Or ask the others</h3><div>' + step('gn', Math.max(1, Math.min(9, c[tr.g]))) + ic(tr.g) + '<i>⇄</i>' + step('wn', 9) + ic(tr.w) + '</div></div><button class="btn sec" data-r="offer"' + (c[tr.g] < tr.gn || tr.g === tr.w ? ' disabled' : '') + '>Offer this trade</button>' + x;
      if (menu === 'set') return '<h2>Settings</h2><div class="pick"><button data-r="how"><span>How to play</span></button><button data-r="snd" role="switch" aria-checked="' + sound + '"><span>Sound effects</span><s class="' + (sound ? 'on' : '') + '"></s></button></div>' + x;
      return '<h2>How to play</h2><div class="hw">' + HOW + '<div class="prc">' + price('near', 'Hamlet next door') + price('far', 'Hamlet far away') + price('town', 'Hamlet to town') + '</div></div><button class="btn" data-r="shut">Got it</button>';
    },
    gear: function () { if (st === 'lobby') return; menu = 'set'; panel(); }, shut: function () { menu = ''; panel(); },
    act: function (a, b) {
      var d = D(), n = d.n, i = b && +b.dataset.i; if (a === 'found' || a === 'build') { if (sel >= 0) send({ op: a, i: sel, n: n }); } else if (a === 'roll' || a === 'end' || a === 'cancel' || a === 'pass') send({ op: a, n: n }); else if (a === 'yes' || a === 'no') send({ op: a, id: d.offer && d.offer.id }); else if (a === 'unsel') { sel = -1; draw(); }
      else if (a === 'res') { N.showAt = 0; panel(); } else if (a === 'trade') { var c = cargo(), m = c.indexOf(Math.max.apply(null, c)); tr = { g: m, w: tr.w === m ? (m + 1) % 5 : tr.w, gn: 1, wn: 1 }; menu = a; panel(); }
      else if (a === 'tg' || a === 'tw') { var k = a[1], q = k === 'g' ? 'w' : 'g'; if (tr[q] === i) tr[q] = tr[k]; tr[k] = i; tr.gn = Math.max(1, Math.min(tr.gn, cargo()[tr.g])); panel(); } else if (a === 'ngn' || a === 'nwn') { tr[a.slice(1)] += i; panel(); }
      else if (a === 'market') send({ op: a, g: tr.g, w: tr.w, n: n }); else if (a === 'offer') send({ op: a, g: tr.g, w: tr.w, gn: tr.gn, wn: tr.wn, n: n }); else if (a === 'how') { menu = 'how'; panel(); } else if (a === 'snd') { flip(); panel(); } else if (a === 'shut') this.shut();
    },
    dbg: function () { return { sel: sel, menu: menu }; }
  };
})();
