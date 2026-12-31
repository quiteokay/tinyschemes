// Lemonade Lane: the lane around the park, the shops, the coins and the trades. The rules are on the server (server/src/lane.js); the board and the prices are the same here
(function () {
  var LN = { SPACES: 16, START: 15, PAY: 3, PRICE: [3, 4, 5, 6], RENT: [[1, 2, 5], [1, 3, 6], [2, 4, 8], [2, 5, 10]] };
  var HUE = ['#e8538a', '#2f86d6', '#2f9e52', '#ef8420'], NAME = ['Sunrise', 'Cupcake Corner', 'Jam Jar', 'Pie Palace', 'Lucky Lemon', 'Kite Hut', 'Bubble Stop', 'Ice Pop Shack', 'Picnic', 'Flower Cart', 'Herb Hollow', 'Pickle Place', 'Block Party', 'Bike Barn', 'Book Nook', 'Bread Basket'];
  var ICON = ['☀️', '🧁', '🍓', '🥧', '🍋', '🪁', '🫧', '🍦', '🧺', '💐', '🌿', '🥒', '🎉', '🚲', '📚', '🍞'];
  var CARD = ['A big tip! Get 3 coins', 'Rain shower. Pay 2 coins', 'Lemonade sale! Get 2 coins', 'Your cart has a flat. Pay 1 coin', 'A shortcut! Move ahead 3', 'Back to Sunrise', 'It’s your birthday! Everyone gives you a coin', 'You find a coin in the grass', 'Fresh paint: pay 1 coin for each shop you own', 'Off to the picnic'];
  var sel = -1, menu = '', tr = null, lit = 0, was = { id: 0, a: 0 }, RR = 158;
  function color(i) { return i % 4 ? (i / 4 | 0) : -1; } function street(c) { return [c * 4 + 1, c * 4 + 2, c * 4 + 3]; } function price(i) { return LN.PRICE[color(i)]; }
  function D() { return S.D; }
  function mine(k) { var a = []; for (var i in D().own) if (D().own[i] === k) a.push(+i); return a.sort(function (x, y) { return x - y; }); }
  function whole(k, c) { return street(c).every(function (i) { return D().own[i] === k; }); }
  function rent(i) { var c = color(i), R = LN.RENT[c], k = D().own[i]; return !whole(k, c) ? R[0] : D().up[i] ? R[2] : R[1]; }
  function worth(k) { return (D().coin[k] || 0) + mine(k).reduce(function (a, i) { return a + price(i) * (D().up[i] ? 2 : 1); }, 0); }
  function my() { return st === 'play' && D().turn === ME; }
  function free() { return my() && !D().offer; }
  function asked() { var o = D().offer; return st === 'play' && o && o.to === ME; }
  function coins(k) { return D().coin[k] || 0; }
  function canUp(i) { return free() && D().own[i] === ME && !D().up[i] && whole(ME, color(i)) && coins(ME) >= price(i); }
  function at(i, r) { var a = (i * 22.5 - 90) * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r]; }
  function cn(n, cls) { return '<b class="cn' + (cls ? ' ' + cls : '') + '"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#ffc93c" stroke="#b8860b" stroke-width="2"/><circle cx="10" cy="10" r="5" fill="none" stroke="#b8860b" stroke-width="1.600"/></svg>' + n + '</b>'; }
  function pill(i) { return '<span class="lpl" style="--h:' + HUE[color(i)] + '">' + ICON[i] + '<span>' + NAME[i] + '</span>' + (D().up[i] ? '⭐' : '') + '</span>'; }
  function die(n) { var P = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]; return '<g transform="translate(-21 -6)"><rect width="42" height="42" rx="10" fill="#fff8e9" stroke="#d9ceb6" stroke-width="2"/>' + P[n].map(function (p) { return '<circle cx="' + (11 + p % 3 * 10) + '" cy="' + (11 + (p / 3 | 0) * 10) + '" r="3.800" fill="#27343b"/>'; }).join('') + '</g>'; }
  function board() {
    var d = D(), e = d.ev, s = '<svg id="lmap" viewBox="-200 -200 400 400" role="group" aria-label="The lane"><defs><clipPath id="lcl"><circle r="13"/></clipPath></defs>';
    s += '<circle r="122" fill="#7cc46a"/><circle r="122" fill="none" stroke="#5fa251" stroke-width="5"/><ellipse cx="-34" cy="44" rx="40" ry="22" fill="#5fb7d8" stroke="#3f97b8" stroke-width="4"/><circle r="' + RR + '" fill="none" stroke="#efe2c2" stroke-width="64"/><circle r="' + RR + '" fill="none" stroke="#e0cfa6" stroke-width="2" stroke-dasharray="3 9"/>';
    s += '<text class="lrd" y="-62" text-anchor="middle">' + (d.round >= d.rounds ? 'Last round' : 'Round ' + d.round + ' of ' + d.rounds) + '</text><text y="-10" text-anchor="middle" font-size="40">🍋</text>' + (was.die ? '<g class="ldie" transform="translate(30 30)">' + die(was.die) + '</g>' : '');
    for (var i = 0; i < 16; i++) {
      var c = color(i), p = at(i, RR), o = d.own[i], on = d.buy === i && my() && !d.offer, k = 'lsp' + (on ? ' ok' : '') + (sel === i ? ' sel' : '') + (e && e.i === i && lit > Date.now() ? ' lit' : '');
      s += '<g class="' + k + '" data-i="' + i + '" transform="translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')"><circle class="ld" r="27" fill="' + (c < 0 ? '#ffd75e' : o !== undefined ? col(o) : '#fff8e9') + '" stroke="' + (c < 0 ? '#e0a92b' : HUE[c]) + '" stroke-width="' + (c < 0 ? 4 : 7) + '"/><text y="' + (c >= 0 && o === undefined ? 3 : 8) + '" text-anchor="middle" font-size="' + (c < 0 ? 26 : 22) + '">' + ICON[i] + '</text>' +
        (c >= 0 && o === undefined ? '<text class="lpr" y="20" text-anchor="middle">' + price(i) + '</text>' : '') + (d.up[i] ? '<text x="19" y="-14" text-anchor="middle" font-size="16">⭐</text>' : '') + '</g>';
    }
    var by = {}; d.order.forEach(function (k) { if (of(k).in) (by[d.pos[k]] = by[d.pos[k]] || []).push(k); });
    d.order.forEach(function (k) {
      if (!of(k).in) return; var L = by[d.pos[k]], j = L.indexOf(k), q = at(d.pos[k] + (j - (L.length - 1) / 2) * .42, 103);
      s += '<g class="ltk' + (k === d.turn ? ' now' : '') + '" style="transform:translate(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px)"><circle r="15" fill="' + col(k) + '"/><image href="' + pic(of(k).a) + '" x="-13" y="-13" width="26" height="26" clip-path="url(#lcl)"/></g>';
    });
    return s + '</svg>';
  }
  function you(k) { return k === ME; }
  function line(e) { // one thing that happened, in a few words
    var n = esc(of(e.k).name), t = e.to !== undefined ? esc(of(e.to).name) : '', s = NAME[e.i], h;
    if (e.t === 'roll') h = '<span>' + (you(e.k) ? 'You rolled a ' + e.d : n + ' rolled a ' + e.d) + '</span>' + (e.pay ? cn('+' + e.pay) : '');
    else if (e.t === 'hop') h = e.pay ? '<span>' + (you(e.k) ? 'You passed Sunrise' : n + ' passed Sunrise') + '</span>' + cn('+' + e.pay) : '';
    else if (e.t === 'rent') h = '<span>' + (you(e.k) ? 'You paid rent to ' + t : you(e.to) ? n + ' paid rent to you' : n + ' paid rent to ' + t) + '</span>' + cn((you(e.k) ? '−' : '+') + e.c, you(e.k) ? 'minus' : '');
    else if (e.t === 'buy') h = '<span>' + (you(e.k) ? 'You bought ' + s : n + ' bought ' + s) + '</span>';
    else if (e.t === 'up') h = '<span>' + (you(e.k) ? 'You upgraded ' + s : n + ' upgraded ' + s) + '</span>⭐';
    else if (e.t === 'card') h = '<span class="lcd">🍋 <span>' + CARD[e.c] + '</span></span>';
    else if (e.t === 'picnic') h = '<span>🧺 <span>Time for a picnic</span></span>';
    else if (e.t === 'party') h = '<span>🎉 <span>' + (you(e.k) ? 'Block party! Everyone gives you a coin' : 'Block party for ' + n + '!') + '</span></span>';
    else if (e.t === 'sell') h = '<span>' + (e.up ? you(e.k) ? 'You sold an upgrade to the bank' : n + ' sold an upgrade to the bank' : you(e.k) ? 'You sold ' + s + ' to the bank' : n + ' sold ' + s + ' to the bank') + '</span>' + cn('+' + e.c);
    else if (e.t === 'out') h = '<span>' + (you(e.k) ? 'You’re out of coins' : n + ' is out of coins') + '</span>';
    else if (e.t === 'swap') h = '<span>' + (you(e.k) ? 'You traded with ' + t : you(e.to) ? n + ' traded with you' : n + ' traded with ' + t) + '</span>';
    else if (e.t === 'no') h = '<span>' + (you(e.to) ? 'You said no thanks' : t + ' said no thanks') + '</span>';
    else if (e.t === 'back') h = '<span>' + (you(e.k) ? 'You took your offer back' : n + ' took the offer back') + '</span>';
    return h ? '<div>' + h + '</div>' : '';
  }
  function news() { var L = D().log, a = L.length ? L[L.length - 1].a : 0; return L.filter(function (e) { return e.a === a; }).slice(-3).map(line).join(''); }
  function status() {
    if (st !== 'play') return ''; var d = D(), n = esc(of(d.turn).name);
    if (d.offer) return my() ? 'Waiting for an answer' : asked() ? n + ' wants to trade' : n + ' is trading';
    return my() ? d.stage === 'roll' ? 'Your turn: roll the die' : d.buy >= 0 ? 'Buy it, trade or finish your turn' : 'Trade or finish your turn' : n + '’s turn';
  }
  function deal(o, mineSide) { // what one side of a trade gets: shops and coins
    var L = (mineSide ? o.gs : o.ws).map(pill), c = mineSide ? o.gc : o.wc; if (c) L.push(cn(c)); return L.join('') || '<span class="lno">Nothing</span>';
  }
  function foot() {
    var d = D(), o = d.offer, h = '', b = d.buy; if (st === 'done') return '<button class="btn" data-h="res">Results</button>';
    if (asked()) h = '<div class="ofr lof"><div><span>You get</span>' + deal(o, true) + '</div><div><span>You give</span>' + deal(o, false) + '</div></div><div class="two"><button class="btn" data-h="yes"' + (coins(ME) < o.wc ? ' disabled>You don’t have that' : '>Trade') + '</button><button class="btn sec" data-h="no">No thanks</button></div>';
    else if (my() && o) h = '<div class="ofr lof"><div><span>You give</span>' + deal(o, true) + '</div><div><span>You get</span>' + deal(o, false) + '</div></div><button class="btn sec" data-h="cancel">Take it back</button>';
    else if (my() && d.stage === 'roll') h = '<div class="two"><button class="btn sec" data-h="trade">Trade</button><button class="btn" data-h="roll">Roll the die</button></div>';
    else if (my()) h = (b >= 0 ? '<div class="lby">' + pill(b) + cn(price(b), coins(ME) < price(b) ? 'no' : '') + '<button class="btn" data-h="buy"' + (coins(ME) < price(b) ? ' disabled>Not enough coins' : '>Buy it') + '</button></div>' : '') + '<div class="two"><button class="btn sec" data-h="trade">Trade</button><button class="btn' + (b >= 0 ? ' sec' : '') + '" data-h="end">Finish turn</button></div>';
    else if (st === 'play' && of(ME).in && !of(d.turn).on && !of(d.turn).bot) h = '<button class="btn sec" data-h="pass">Skip this turn</button>';
    return h;
  }
  function me() {
    if (!of(ME).in) return ''; var M = mine(ME);
    return '<div class="lcn">' + cn(coins(ME)) + '</div><div class="lsh">' + (M.length ? M.map(function (i) { return '<button data-i="' + i + '" style="--h:' + HUE[color(i)] + '" aria-label="' + NAME[i] + '">' + ICON[i] + (D().up[i] ? '<i>⭐</i>' : '') + '</button>'; }).join('') : '<span>No shops yet</span>') + '</div>';
  }
  function put1(id, h) { var e = $(id); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } }
  function draw() {
    if (!$('lan')) return; put1('lbd', board()); var s = status(); $('lst').className = 'say' + (free() && st === 'play' || asked() ? ' me' : ''); $('lst').style.display = s ? '' : 'none'; put1('lst', s); put1('lnw', news()); put1('lme', me()); $('lme').style.display = of(ME).in ? '' : 'none'; put1('lft', foot());
  }
  // ---- the trade sheet: with whom, then shops and coins both ways
  function partners() { return D().order.filter(function (k) { return k !== ME && of(k).in; }); }
  function tradeRows(k, L, key) {
    return '<div class="ltg">' + (L.length ? L.map(function (i) { var on = tr[key].indexOf(i) >= 0; return '<button data-r="t' + key + '" data-i="' + i + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" style="--h:' + HUE[color(i)] + '">' + ICON[i] + '<span>' + NAME[i] + '</span>' + (D().up[i] ? '⭐' : '') + '</button>'; }).join('') : '<span class="lno">No shops</span>') + '</div>';
  }
  function step(key, max) { return '<div class="stp lstp">' + cn('') + '<button data-r="n' + key + '" data-i="-1" aria-label="Less"' + (tr[key] < 1 ? ' disabled' : '') + '>−</button><b>' + tr[key] + '</b><button data-r="n' + key + '" data-i="1" aria-label="More"' + (tr[key] >= max ? ' disabled' : '') + '>+</button></div>'; }
  function tradeOk() { return tr.to && tr.gs.length + tr.ws.length > 0 && tr.gc <= coins(ME) && tr.wc <= coins(tr.to); }
  function info(i) {
    var c = color(i), o = D().own[i], x = '<button class="btn pl" data-r="shut">Close</button>';
    if (c < 0) return '<div class="lhd" style="--h:#e0a92b">' + ICON[i] + '</div><h2>' + NAME[i] + '</h2><p>' + ['Pass Sunrise to get 3 coins.', '', '', '', 'Draw a Lucky Lemon card: good luck or bad.', '', '', '', 'Rest your feet. Nothing happens here.', '', '', '', 'Everyone gives you 1 coin.'][i] + '</p>' + x;
    var R = LN.RENT[c], row = function (t, v, on) { return '<div' + (on ? ' class="on"' : '') + '><span>' + t + '</span>' + cn(v) + '</div>'; }, now = o !== undefined ? (!whole(o, c) ? 0 : D().up[i] ? 2 : 1) : -1;
    return '<div class="lhd" style="--h:' + HUE[c] + '">' + ICON[i] + '</div><h2>' + NAME[i] + '</h2><p>' + (o === undefined ? 'For sale' : o === ME ? 'Yours' : 'Owned by ' + esc(of(o).name)) + '</p><div class="prc lrt">' + row('Price', price(i)) + row('Rent', R[0], now === 0) + row('Rent with all 3 of this color', R[1], now === 1) + row('Rent when upgraded', R[2], now === 2) + '</div>' +
      (o === ME && !D().up[i] ? '<button class="btn" data-r="up"' + (canUp(i) ? '>Upgrade for ' + price(i) + ' coins' : ' disabled>' + (!whole(ME, c) ? 'Get all 3 to upgrade' : !free() ? 'Upgrade on your turn' : 'Not enough coins')) + '</button>' : '') + x;
  }
  var HOW = '<p>Walk around the lane and buy the little shops you land on. When someone lands on your shop, they pay you rent.</p><p>Own all 3 shops of a color and their rent goes up. Then you can <b>upgrade</b> them for even more.</p><p>Trade shops and coins with the others on your turn. After the last round, whoever is worth the most wins: coins plus what their shops cost.</p>';
  Games.lane = {
    name: 'Lemonade Lane', stay: true, calm: true, bots: true, max: 4, linger: 2600, first: 'mid', how: 'Buy little shops, collect rent and trade. After the last round, whoever is worth the most wins. For 2 to 4 players. No hurry: the game waits for you.',
    wait: function (on) { return on.length < 2 ? 'Add a computer or a friend' : on.length > 4 ? 'At most 4 can play' : ''; },
    lobby: function () { var o = opt || 'mid'; return '<div class="lvs">' + [['short', 'Quick', 8], ['mid', 'Normal', 12], ['long', 'Long', 16]].map(function (a) { return '<button data-o="' + a[0] + '" class="' + (a[0] === o ? 'on' : '') + '">' + a[1] + '<small>' + a[2] + ' rounds</small></button>'; }).join('') + '</div>'; },
    resize: function () { $('app').classList.toggle('wide', innerWidth > 860 && innerHeight > 520); },
    begin: function () {
      this.resize(); sel = -1; menu = ''; was = { id: D().ev ? D().ev.id : 0, a: 0, die: 0 }; $('game').innerHTML = '<div id="lan"><div id="lst" class="say"></div><div id="lbd"></div><div id="lnw"></div><div id="lme"></div><div id="lft"></div></div>';
      $('lbd').onclick = function (e) { var g = e.target.closest('[data-i]'); if (g) Games.lane.tap(+g.dataset.i); }; $('lme').onclick = $('lbd').onclick;
      $('lft').onclick = function (e) { var b = e.target.closest('[data-h]'); if (b && !b.disabled) Games.lane.act(b.dataset.h, b); }; if (!keep('lane.how', 0)) { put('lane.how', 1); menu = 'how'; }
    },
    tap: function (i) { sel = i; menu = 'info'; tone(600, 0, .05, .05); draw(); panel(); },
    state: function (prev, back) {
      var d = D(), e = d.ev, o = prev && prev.phase === 'play' ? prev.D : null, neu = o && e && (!o.ev || o.ev.id !== e.id) && !back;
      var L = d.log.filter(function (x) { return x.id > was.id; }); L.forEach(function (x) { if (x.t === 'roll') was.die = x.d; }); if (!was.die && e) d.log.forEach(function (x) { if (x.t === 'roll') was.die = x.d; });
      if (neu) {
        lit = Date.now() + 1600; setTimeout(function () { if (st !== 'lobby') draw(); }, 1650); var t = L.map(function (x) { return x.t; });
        if (t.indexOf('roll') >= 0) sfx('tick'); if (L.some(function (x) { return (x.t === 'rent' || x.t === 'party') && (x.to === ME || x.t === 'party' && x.k === ME) || x.t === 'swap' && (you(x.k) || you(x.to)) || x.t === 'buy' && you(x.k) || x.t === 'card' && you(x.k) && [0, 2, 6, 7].indexOf(x.c) >= 0; })) setTimeout(function () { sfx('got'); }, 200);
        else if (L.some(function (x) { return x.t === 'rent' && you(x.k) || x.t === 'out'; })) setTimeout(function () { tone(260, 0, .22, .09); }, 200); else if (!t.length || t.indexOf('roll') < 0) tone(330, 0, .12, .1);
      }
      if (e) was.id = e.id; if (menu === 'trade' && (!free() || !tr || partners().indexOf(tr.to) < 0)) menu = ''; if (menu === 'info' && sel < 0) menu = '';
      var now = free() || asked(), b4 = was.now; was.now = now; if (now && !b4 && o && !back) setTimeout(function () { sfx('turn'); }, neu ? 450 : 0); if (st === 'done') menu = ''; draw();
    },
    msg: function () {}, chip: function (p) { return st === 'lobby' ? '' : p.in ? coins(p.k) : '👁'; },
    tapChip: function (k) { var p = of(k); toast(!p.in ? p.name + ' is watching' : nm(k) + ': worth ' + worth(k), 2600); },
    score: function (p) { return p.in ? p.w : '–'; }, result: function () { return 'Worth is coins plus what the shops cost.'; },
    panel: function () {
      if (!menu || st === 'lobby') return ''; var x = '<button class="btn pl" data-r="shut">Close</button>';
      if (menu === 'info' && sel >= 0) return info(sel);
      if (menu === 'trade') {
        var P = partners(), to = tr.to; return '<h2>Trade</h2><h3 class="lh3">Trade with</h3><div class="lwh">' + P.map(function (k) { return '<button data-r="to" data-k="' + esc(k) + '" class="' + (k === to ? 'on' : '') + '" aria-pressed="' + (k === to) + '">' + face(of(k)) + '<span>' + esc(of(k).name) + '</span></button>'; }).join('') + '</div>' +
          '<div class="trd"><h3>You give</h3>' + tradeRows(ME, mine(ME), 'gs') + step('gc', coins(ME)) + '<h3>You get</h3>' + tradeRows(to, mine(to), 'ws') + step('wc', coins(to)) + '</div><button class="btn" data-r="offer"' + (tradeOk() ? '>Offer this trade' : ' disabled>Pick a shop to trade') + '</button>' + x;
      }
      if (menu === 'log') return '<h2>What happened</h2><div class="llg">' + D().log.slice().reverse().map(line).join('') + '</div>' + x;
      if (menu === 'set') return '<h2>Settings</h2><div class="pick"><button data-r="log"><span>What happened</span></button><button data-r="how"><span>How to play</span></button>' + (LES ? '' : '<button data-r="learn"><span>Tutorial</span></button>') + '<button data-r="snd" role="switch" aria-checked="' + sound + '"><span>Sound effects</span><s class="' + (sound ? 'on' : '') + '"></s></button></div>' + x;
      return '<h2>How to play</h2><div class="hw">' + HOW + '<div class="prc">' + [0, 1, 2, 3].map(function (c) { return '<div><span>' + street(c).map(function (i) { return ICON[i]; }).join(' ') + '</span>' + cn(LN.PRICE[c]) + '</div>'; }).join('') + '</div></div><button class="btn" data-r="shut">Got it</button>';
    },
    gear: function () { if (st === 'lobby') return; menu = 'set'; panel(); }, shut: function () { menu = ''; sel = -1; draw(); panel(); },
    act: function (a, b) {
      var d = D(), n = d.n, i = b && +b.dataset.i;
      if (a === 'roll' || a === 'end' || a === 'buy' || a === 'pass') send({ op: a, n: n }); else if (a === 'cancel') send({ op: a }); else if (a === 'yes' || a === 'no') send({ op: a, id: d.offer && d.offer.id });
      else if (a === 'res') { N.showAt = 0; panel(); } else if (a === 'trade') { var P = partners(); tr = { to: tr && P.indexOf(tr.to) >= 0 ? tr.to : P[0], gs: [], ws: [], gc: 0, wc: 0 }; menu = a; panel(); }
      else if (a === 'to') { tr = { to: b.dataset.k, gs: tr.gs, ws: [], gc: tr.gc, wc: 0 }; panel(); } else if (a === 'tgs' || a === 'tws') { var L = tr[a.slice(1)], j = L.indexOf(i); if (j >= 0) L.splice(j, 1); else L.push(i); panel(); }
      else if (a === 'ngc' || a === 'nwc') { var k = a.slice(1); tr[k] = Math.max(0, Math.min(tr[k] + i, coins(k === 'gc' ? ME : tr.to))); panel(); }
      else if (a === 'offer') { if (tradeOk()) send({ op: 'offer', to: tr.to, gs: tr.gs, ws: tr.ws, gc: tr.gc, wc: tr.wc, n: n }); menu = ''; panel(); }
      else if (a === 'up') { if (canUp(sel)) send({ op: 'up', i: sel, n: n }); this.shut(); }
      else if (a === 'how' || a === 'log') { menu = a; panel(); } else if (a === 'snd') { flip(); panel(); } else if (a === 'shut') this.shut();
    },
    dbg: function () { return { sel: sel, menu: menu, tr: tr }; }
  };
})();
