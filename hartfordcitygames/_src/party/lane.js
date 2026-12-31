// Lemonade Lane: the lane with its spots, the stands, the weather and the thirsty ants. The rules are on the server (server/src/lane.js); the numbers are the same here
(function () {
  var LN = { CROWD: [[12, 6, 1], [9, 9, 2], [7, 7, 6], [4, 7, 9], [2, 5, 12]], FEW: [[8, 4, 1], [6, 6, 2], [5, 5, 4], [3, 5, 6], [2, 4, 8]], PAY: [9, 6, 3], PRICE: 9, LOW: .5, CUPS: 6, MORE: 2, TOP: 6, BAND: 5, FAIR: 6, RICH: 4, LAST: 3, DAYS: { short: 5, mid: 7, long: 10 } };
  var NAME = ['Pond', 'Kite Hill', 'Market', 'Bandstand', 'Tram Stop'], SKY = ['Sun', 'Clouds', 'Rain'], HELP = { sign: ['Big sign', 'You sell first'], jug: ['More jugs', '12 cups'], band: ['Music', '5 more ants'] };
  var O = 'stroke="#27343b" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"', FUR = ['#8a5a3c', '#5b6470', '#b5543b', '#3f4a56', '#a9773f'];
  var spot = -1, price = 4, help = '', menu = '', whom = '', ph = 0, ev = null, tm = [], seen = 0, sold = {}, calmed = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; // ph: 0 choosing, 1 the stands open, 2 the weather and the ants, 3 what everybody got
  function D() { return S.D; }
  function plays() { return D().order.indexOf(ME) >= 0; }
  function need() { return st !== 'play' ? [] : D().order.filter(function (k) { return D().pick[k] === undefined; }); }
  function mine() { return !ph && need().indexOf(ME) >= 0; }
  function last() { return D().day >= D().days; }
  // ---- the same sums as on the server
  function base(s, w) { return LN[D().order.length < 4 ? 'FEW' : 'CROWD'][s][w]; }
  function crowd(s, w) { var d = D(); return base(s, w) + d.more[s] + (d.fun.s === s && d.fun.t === 'fair' ? LN.FAIR : 0); }
  function pays(s, w) { var f = D().fun; return LN.PAY[w] + (f.s === s && f.t === 'rich' ? LN.RICH : 0); }
  function solo(s, p, x, w) { var n = crowd(s, w) + (x === 'band' ? LN.BAND : 0), t = pays(s, w), c = 0; for (var i = 0; i < n; i++) if (t - Math.floor((i + .5) * Math.ceil(t * (1 - LN.LOW)) / n) >= p) c++; return Math.min(LN.CUPS * (x === 'jug' ? 2 : 1), c); }
  // ---- drawings
  function cn(n, c) { return '<b class="cn' + (c ? ' ' + c : '') + '" translate="no"><svg viewBox="0 0 20 20" aria-hidden="true">' + COIN + '</svg>' + n + '</b>'; }
  var COIN = '<circle cx="10" cy="10" r="9" fill="#ffc93c" stroke="#b8860b" stroke-width="2"/><circle cx="10" cy="10" r="5" fill="none" stroke="#b8860b" stroke-width="1.600"/>';
  var WX = ['<g stroke="#e08a1e" stroke-width="3" stroke-linecap="round"><path d="M20 3V7M20 33V37M3 20H7M33 20H37M8 8L10.800 10.800M29.200 29.200L32 32M32 8L29.200 10.800M10.800 29.200L8 32"/></g><circle cx="20" cy="20" r="9.500" fill="#ffc93c" stroke="#e08a1e" stroke-width="2.200"/>',
    '<path d="M11 31a8 8 0 0 1-.6-16 10.500 10.500 0 0 1 20-1.500A8.800 8.800 0 0 1 30 31Z" fill="#fff" stroke="#6d7f8b" stroke-width="2.400" stroke-linejoin="round"/>',
    '<path d="M11 24a7 7 0 0 1-.6-14 10 10 0 0 1 19.400-1.400A7.800 7.800 0 0 1 30 24Z" fill="#c3d3de" stroke="#54707f" stroke-width="2.400" stroke-linejoin="round"/><path d="M12 29L10 35M20 29L18 35M28 29L26 35" stroke="#2f86d6" stroke-width="3.200" stroke-linecap="round"/>'];
  function wx(w) { return '<svg viewBox="0 0 40 40" aria-hidden="true">' + WX[w] + '</svg>'; }
  var HI = { // the helpers
    sign: '<path d="M20 38V24" stroke="#8a6b43" stroke-width="4" stroke-linecap="round"/><path d="M4 6H29L37 15 29 24H4Z" fill="#ffd75e" ' + O + '/><path d="M10 15H25M20 10L25 15 20 20" fill="none" stroke="#d62e67" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    jug: '<path d="M29 14Q39 14 38 22T28 29" fill="none" stroke="#27343b" stroke-width="3"/><path d="M8 8H30L28 36H11Z" fill="#e6f6ff" ' + O + '/><path d="M9 16H29.500L27.800 34H11.500Z" fill="#ffe066"/><circle cx="17" cy="23" r="4" fill="#fff6c4" stroke="#e0b52b" stroke-width="1.600"/>',
    band: '<path d="M14 30V9L33 5V26" fill="none" stroke="#7738bd" stroke-width="4" stroke-linejoin="round"/><ellipse cx="10" cy="31" rx="6" ry="4.800" fill="#7738bd"/><ellipse cx="29" cy="27" rx="6" ry="4.800" fill="#7738bd"/>'
  };
  function hi(a) { return '<svg viewBox="0 0 40 40" aria-hidden="true">' + HI[a] + '</svg>'; }
  function tree(x, y, r, c) { return '<path d="M' + x + ' ' + y + 'v-' + r * 1.1 + '" stroke="#8a6b43" stroke-width="5" stroke-linecap="round"/><circle cx="' + x + '" cy="' + (y - r * 1.7) + '" r="' + r + '" fill="' + c + '"/><circle cx="' + (x - r * .35) + '" cy="' + (y - r * 2) + '" r="' + r * .45 + '" fill="#fff" opacity=".16"/>'; }
  var VIEW = [ // 360 x 110, seen from the bottom up
    '<rect width="360" height="110" fill="#bfe6f2"/><path d="M0 52Q90 34 180 48T360 44V110H0Z" fill="#8fd07c"/><ellipse cx="236" cy="66" rx="118" ry="19" fill="#4fb0d4"/><ellipse cx="236" cy="64" rx="112" ry="15" fill="#74c8e4"/><path d="M168 62h22M212 70h28M264 60h24" stroke="#fff" stroke-width="2.500" stroke-linecap="round" opacity=".7"/><path d="M334 72V38M342 74V46M326 74V48" stroke="#5b8f45" stroke-width="3" stroke-linecap="round"/><rect x="331.500" y="32" width="5" height="13" rx="2.500" fill="#8a5a3c"/><rect x="339.500" y="41" width="5" height="12" rx="2.500" fill="#8a5a3c"/>' + tree(22, 60, 15, '#4f9e4a'),
    '<rect width="360" height="110" fill="#c9ecf7"/><path d="M0 78Q70 20 170 46T360 34V110H0Z" fill="#7cc46a"/><path d="M0 86Q110 52 220 70T360 62V110H0Z" fill="#8fd07c"/><path d="M196 44Q214 30 236 22" fill="none" stroke="#27343b" stroke-width="1.300"/><path d="M236 4L250 18 238 34 226 20Z" fill="#e8538a"/><path d="M236 4L238 34M226 20L250 18" stroke="#fff" stroke-width="1.600"/><path d="M296 40Q306 30 318 30" fill="none" stroke="#27343b" stroke-width="1.300"/><path d="M318 14L330 26 320 40 309 28Z" fill="#ffc93c"/>',
    '<rect width="360" height="110" fill="#d8e9f0"/><rect y="62" width="360" height="48" fill="#e9dcc0"/><g><rect x="140" y="20" width="56" height="46" fill="#f2c6a0"/><path d="M134 22L168 2 202 22Z" fill="#c8553d"/><rect x="156" y="42" width="22" height="24" rx="3" fill="#8a5a3c"/></g><g><rect x="212" y="26" width="50" height="40" fill="#f7e3a8"/><path d="M208 26H266V18H208Z" fill="#2f86d6"/><rect x="220" y="38" width="14" height="14" fill="#a9d8ea"/><rect x="240" y="38" width="14" height="14" fill="#a9d8ea"/></g><g><rect x="278" y="16" width="60" height="50" fill="#cfe3b4"/><path d="M272 18L308 0 344 18Z" fill="#5b7a3a"/><rect x="288" y="34" width="14" height="14" fill="#a9d8ea"/><rect x="314" y="34" width="14" height="14" fill="#a9d8ea"/></g><rect x="10" y="30" width="60" height="36" fill="#f3d3da"/><path d="M4 32L40 12 76 32Z" fill="#a8487a"/>',
    '<rect width="360" height="110" fill="#cfe9e4"/><path d="M0 58Q120 46 360 54V110H0Z" fill="#86c878"/>' + tree(28, 62, 17, '#5aa555') + tree(338, 60, 17, '#4f9e4a') + '<g ' + 'stroke="#7a5a8f" stroke-width="2"><rect x="168" y="58" width="128" height="14" rx="3" fill="#f4ead7"/><path d="M178 58V28M206 58V28M258 58V28M286 58V28" stroke="#f4ead7" stroke-width="6"/><path d="M160 30Q200 26 232 2 264 26 304 30Z" fill="#9a6cc0"/></g><path d="M232 2V-6" stroke="#7a5a8f" stroke-width="3"/>',
    '<rect width="360" height="110" fill="#d5dfe6"/><rect y="66" width="360" height="44" fill="#c4b8a6"/><path d="M0 78H360M0 84H360" stroke="#8d8576" stroke-width="2.500"/><g><rect x="150" y="14" width="170" height="8" rx="4" fill="#1c6b62"/><path d="M162 22V68M308 22V68" stroke="#1c6b62" stroke-width="5"/><rect x="172" y="28" width="126" height="28" rx="3" fill="#eaf5f7" opacity=".85"/><path d="M178 62H292" stroke="#8a6b43" stroke-width="6" stroke-linecap="round"/></g><path d="M338 68V22" stroke="#54707f" stroke-width="4"/><circle cx="338" cy="18" r="10" fill="#ffc93c" stroke="#54707f" stroke-width="3"/><g><rect x="4" y="30" width="84" height="38" rx="8" fill="#d13b3b"/><rect x="12" y="37" width="20" height="14" rx="2" fill="#eaf5f7"/><rect x="38" y="37" width="20" height="14" rx="2" fill="#eaf5f7"/><rect x="64" y="37" width="16" height="14" rx="2" fill="#eaf5f7"/><circle cx="24" cy="69" r="6" fill="#4b4438"/><circle cx="68" cy="69" r="6" fill="#4b4438"/></g>'
  ];
  function view(s) { return '<svg class="lvw" viewBox="0 0 360 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + VIEW[s] + '</svg>'; }
  function bug(c) { return '<path d="M-3-1L-7-7M1-1L1-8M5-1L9-7M-3 1L-7 7M1 1L1 8M5 1L9 7M12-3L16-7M12 3L16 7" stroke="#27343b" stroke-width="1.700" stroke-linecap="round"/><ellipse cx="-7" rx="6.500" ry="5" fill="' + c + '" stroke="#27343b" stroke-width="1.400"/><ellipse cx="1.500" rx="4" ry="3.400" fill="' + c + '" stroke="#27343b" stroke-width="1.400"/><circle cx="9.500" r="4.600" fill="' + c + '" stroke="#27343b" stroke-width="1.400"/><circle cx="11" cy="-1.200" r="1.100" fill="#fff"/>'; }
  function stand(k, p, x) { // 50 wide, 62 high, standing on its middle
    var c = col(k), s = '<ellipse cy="0" rx="25" ry="4" fill="#27343b" opacity=".2"/><path d="M-20-44V0M20-44V0" stroke="#8a6b43" stroke-width="3.500"/><g clip-path="url(#lcl)"><circle cy="-32" r="13" fill="#fff"/><image href="' + pic(of(k).a) + '" x="-13" y="-45" width="26" height="26"/></g><rect x="-23" y="-20" width="46" height="20" rx="3" fill="#fff6e2" ' + O + '/>', i;
    s += '<g ' + O + '><path d="M-25-49L-20-61H20L25-49Z" fill="#fff6e2"/>'; for (i = 0; i < 5; i++) s += '<path d="M' + (-25 + i * 10) + '-49V-46A5 5 0 0 0 ' + (-15 + i * 10) + '-46V-49L' + (-12 + i * 8) + '-61H' + (-20 + i * 8) + 'Z" fill="' + (i % 2 ? '#fff6e2' : c) + '" stroke-width="1.400"/>';
    return s + '</g><g transform="translate(-18 -18.500) scale(.86)">' + COIN + '</g><text class="lpr" x="' + 9 + '" y="-4.500" text-anchor="middle" translate="no">' + p + '</text>' + (x ? '<g transform="translate(9 -72) scale(.56)"><circle cx="20" cy="20" r="23" fill="#fff" ' + O + '/>' + HI[x] + '</g>' : '');
  }
  // ---- the lane: one row for every spot
  function size() { var b = $('lbd'), n = D().spots.length, w = b && b.clientWidth || 360, h = b && b.clientHeight || 330; return [w, Math.max(34, (h - (n - 1) * 5) / n)]; }
  function place(s, Z) { // the stands at a spot, and where they stand
    var d = D(), P = ph ? ev.pick : {}, L = d.order.filter(function (k) { return P[k] && P[k].s === s; }); if (!ph) { var p = d.pick[ME]; if (p && p.s === s) P = { x: p }; else if (mine() && spot === s) P = { x: { s: s, p: price, x: help } }; else return []; P[ME] = P.x; L = [ME]; }
    var x0 = 128, w = Z[0] - x0 - 6, g = Math.min(66, w / L.length), k = Math.min(1.25, (Z[1] - 9) / 66, g / 51); return L.map(function (q, i) { return { k: q, p: P[q].p, h: P[q].x, x: x0 + w / 2 + (i - (L.length - 1) / 2) * g, z: k }; });
  }
  function over(s, Z) {
    var L = place(s, Z), H = Z[1] - 5, h = '<svg class="lov" width="' + Z[0] + '" height="' + Z[1] + '" aria-hidden="true"><defs><clipPath id="lcl"><circle cy="-32" r="13"/></clipPath></defs>';
    L.forEach(function (a) { h += '<g class="lsd' + (ph === 1 ? ' in' : '') + '" style="transform-origin:' + a.x + 'px ' + H + 'px"><g transform="translate(' + a.x.toFixed(1) + ' ' + H + ') scale(' + a.z.toFixed(3) + ')">' + stand(a.k, a.p, a.h) + (ph > 1 ? '<g transform="translate(' + (a.h ? -15 : 0) + ' -61)"><rect x="-15" y="-9" width="30" height="18" rx="9" fill="#27343b"/><path d="M-10-4H-3L-4 4H-9Z" fill="#ffe066"/><text class="lcu" x="5" y="4.500" text-anchor="middle" translate="no" data-c="' + esc(a.k) + '">' + (ph === 3 ? ev.sold[a.k] : sold[a.k] || 0) + '</text></g>' : '') + '</g>' +
      (ph === 3 ? '<g transform="translate(' + a.x.toFixed(1) + ' ' + (H - 26 * a.z).toFixed(1) + ')"><g class="lgo"><rect x="-23" y="-12" width="46" height="24" rx="12" fill="' + (ev.got[a.k] ? '#fff3cf' : '#e4e8ea') + '" stroke="' + col(a.k) + '" stroke-width="2.500"/><text class="lgt" y="6" text-anchor="middle" translate="no">+' + ev.got[a.k] + '</text></g></g>' : '') + '</g>'; });
    if (ph === 2) { // here they come. Buyers walk to their stand, the others turn round
      var A = ev.at[s], gap = Math.min(190, 1900 / Math.max(1, A.length)); A.forEach(function (k, i) { var a = L.filter(function (q) { return q.k === k; })[0], to = a ? a.x - 14 * a.z : 112 + (i * 37 % 60); h += '<g class="' + (a ? 'lby' : 'lno') + '" style="--x:' + to.toFixed(0) + 'px;animation-delay:' + (i * gap).toFixed(0) + 'ms"><g transform="translate(0 ' + (Z[1] - 7 - i % 3 * 3) + ')">' + bug(FUR[(i * 7 + s) % 5]) + '</g></g>'; });
    }
    return h + '</svg>';
  }
  function row(s, Z) {
    var d = D(), e = ph ? ev : null, f = e ? e.fun : d.fun, on = !ph && (mine() ? spot === s : d.pick[ME] && d.pick[ME].s === s), m = e ? e.more[s] : d.more[s], n = [0, 1, 2].map(function (w) { return base(s, w) + m + (f.s === s && f.t === 'fair' ? LN.FAIR : 0); });
    return '<button class="lrw' + (on ? ' on' : '') + (e && ph > 1 ? ' w' + e.w : '') + '" data-i="' + s + '"' + (ph ? ' tabindex="-1"' : ' aria-pressed="' + !!on + '"') + ' style="height:' + Z[1].toFixed(1) + 'px">' + view(s) + '<span class="ltx"><b>' + NAME[s] + '</b><span class="lnn" translate="no">' + (e && ph > 1 ? '<i>' + ANT + e.at[s].length + '</i>' : n.map(function (c, w) { return '<i>' + wx(w) + c + '</i>'; }).join('')) + '</span>' + (f.s === s ? '<em class="' + f.t + '">' + (f.t === 'fair' ? 'Fair: 6 more ants' : 'They pay 4 more') + '</em>' : '') + '</span>' + over(s, Z) + (e && ph > 1 && e.w === 2 ? '<span class="lrn2"></span>' : '') + '</button>';
  }
  var ANT = '<svg viewBox="-15 -10 33 20" aria-hidden="true">' + bug('#8a5a3c') + '</svg>';
  function sky() {
    var d = D(), e = ph ? ev : null, k = e ? e.sky : d.sky, x3 = (e ? e.day : d.day) >= d.days, w = e && ph > 1 ? e.w : -1; return '<span class="ldy">' + (x3 ? '<b>Last day</b><small>Everything ×3</small>' : '<b>Day ' + (e ? e.day : d.day) + '</b><small>of ' + d.days + '</small>') + '</span>' + [0, 1, 2].map(function (i) { return '<span class="lwx' + (w === i ? ' on' : w >= 0 ? ' off' : '') + '" aria-label="' + SKY[i] + '">' + wx(i) + '<span translate="no">' + (w === i ? '✓' : k[i] + '%') + '<small>' + '≤ ' + LN.PAY[i] + '<svg viewBox="0 0 20 20" aria-hidden="true">' + COIN + '</svg></small></span></span>'; }).join('');
  }
  function names(L) { return list(L.map(function (k) { return esc(of(k).name); })); }
  function awayAll() { var N = need().filter(function (k) { return !of(k).bot; }); return N.length && N.indexOf(ME) < 0 && N.every(function (k) { return !of(k).on; }); }
  function told() { // what the day was like for me
    var e = ev, n = e.sold[ME], g = e.got[ME]; if (ph === 1) return 'The stands are open!'; if (ph === 2) return ['The sun is out!', 'It’s cloudy', 'It’s raining!'][e.w]; if (n === undefined) return 'What a day!'; return !n ? 'Nobody bought from you' : n === 1 ? 'You sold 1 cup' : 'You sold ' + n + ' cups';
  }
  function foot() {
    var d = D(), h = ''; if (ph) return '<div class="lrs"><span>' + told() + '</span>' + (ph === 3 && ev.got[ME] !== undefined ? cn('+' + ev.got[ME]) : '') + '</div>' + (ph === 3 ? '<button class="btn" data-h="next">' + (st === 'done' && ev === d.ev ? 'Results' : 'Next day') + '</button>' : '<button class="btn sec" data-h="skip">Skip ahead</button>');
    if (st === 'done') return '<button class="btn" data-h="res">Results</button>';
    if (!plays()) return ''; if (!mine()) return '<div class="lrs"><span>' + (need().length ? 'Waiting for ' + names(need()) : '…') + '</span></div>' + (awayAll() ? '<button class="btn sec" data-h="pass">Go on without them</button>' : '') + '<button class="btn sec" data-h="undo">Change my mind</button>';
    h = '<div class="lpc" role="group" aria-label="Price">'; for (var i = 1; i <= LN.PRICE; i++) h += '<button data-h="p" data-i="' + i + '" class="' + (i === price ? 'on' : '') + '" aria-pressed="' + (i === price) + '" translate="no">' + i + '</button>'; h += '</div><div class="lhp">';
    Object.keys(HELP).forEach(function (a) { var has = d.help[ME].indexOf(a) >= 0; h += '<button data-h="x" data-i="' + a + '" class="' + (help === a ? 'on' : '') + '" aria-pressed="' + (help === a) + '"' + (has ? '' : ' disabled') + '>' + hi(a) + '<span>' + HELP[a][0] + '<small>' + (has ? HELP[a][1] : 'Used') + '</small></span></button>'; });
    h += '</div><div class="lpv">' + (spot < 0 ? '<span>Pick a spot and a price</span>' : '<span>If you’re alone there</span><span class="lps" translate="no">' + [0, 1, 2].map(function (w) { var c = solo(spot, price, help, w); return '<i>' + wx(w) + cn(c * price * (last() ? LN.LAST : 1)) + '</i>'; }).join('') + '</span>') + '</div>';
    return h + '<button class="btn" data-h="open"' + (spot < 0 ? ' disabled>Pick a spot' : '>Open my stand') + '</button>';
  }
  function draw(only) {
    if (!$('lan') || st === 'lobby' || !D().spots) return; var q = function (e, h) { if (e._h !== h) { e._h = h; e.innerHTML = h; } }; q($('lsk'), sky()); q($('lft'), foot()); I18N.flush(); var Z = size(), b = $('lbd'), L = D().spots; $('lan').className = 'ph' + ph + (mine() ? ' my' : '') + (Z[1] < 72 ? ' low' : '');
    if (b.children.length !== L.length) b.innerHTML = L.map(function () { return '<div></div>'; }).join(''); L.forEach(function (s, i) { q(b.children[i], row(s, Z)); });
  }
  // ---- plays back what happened
  function stop() { tm.forEach(clearTimeout); tm = []; }
  function after(ms, f) { tm.push(setTimeout(function () { if (st !== 'lobby') f(); }, ms)); }
  function play(e) {
    stop(); ev = e; sold = {}; ph = 1; menu = ''; if (st === 'done') N.showAt = Date.now() + 1e9; draw(); chips(); if (calmed) return after(900, end); [0, 90, 180].forEach(function (a) { tone(420 + a * 2, a / 1000, .07, .06); });
    after(1500, function () {
      ph = 2; draw(); if (e.w === 2) tone(160, 0, .7, .05, 'sawtooth'); else if (e.w === 0) { tone(784, 0, .12, .08); tone(988, .1, .2, .08); } var most = 0;
      Object.keys(e.at).forEach(function (s) { var A = e.at[s], gap = Math.min(190, 1900 / Math.max(1, A.length)); A.forEach(function (k, i) { most = Math.max(most, i * gap); if (k) after(i * gap + 850, function () { sold[k] = (sold[k] || 0) + 1; var t = [].filter.call(document.querySelectorAll('#lbd [data-c]'), function (x) { return x.dataset.c === k; })[0]; if (t) t.textContent = sold[k]; if (k === ME) tone(700 + sold[k] * 60, 0, .07, .09); }); }); }); after(most + 1700, end);
    });
  }
  function end() { stop(); if (ph === 3 || !ev) return; ph = 3; draw(); chips(); if (ev.got[ME]) sfx('got'); else tone(300, 0, .2, .08); }
  function onward() { // the next morning, or the result
    var over = st === 'done' && ev && D().ev && ev.id === D().ev.id; stop(); if (ev && !LES) put('lane.at', [N.room, ev.id]); ph = 0; ev = null; spot = -1; help = ''; draw(); chips();
    if (over) { if (S.win === ME) { sfx('win'); confetti(); } N.showAt = 0; } else if (D().ev && D().ev.id > seen) return show1(); else if (mine()) sfx('turn'); panel();
  }
  function show1() { seen = D().ev.id; play(D().ev); }
  var HOW = '<p>Everyone runs a lemonade stand. Each morning, look at the <b>forecast</b>, then pick a <b>spot</b> and a <b>price</b>. Nobody sees what the others pick.</p><p>Then the ants come. The number next to each weather is how many. In the sun they pay up to 9 coins, under clouds up to 6, and in the rain up to 3.</p><p>If there are more stands at one spot, <b>the cheapest sells first</b>. You have 6 cups a day.</p><p>A spot with no stand gets 2 more ants the next day. Your three <b>helpers</b> work once each. On the last day, everything counts <b>three times</b>.</p>';
  Games.lane = {
    name: 'Lemonade Lane', stay: true, calm: true, bots: true, max: 6, first: 'mid', how: 'Run a lemonade stand. Everyone secretly picks a spot and a price, then the weather and the ants decide. For 2 to 6 players. No hurry: the game waits for you.',
    wait: function (on) { return on.length < 2 ? 'Add a computer or a friend' : on.length > 6 ? 'At most 6 can play' : ''; },
    lobby: function () { var o = opt || 'mid'; return '<div class="lvs">' + [['short', 'Quick'], ['mid', 'Normal'], ['long', 'Long']].map(function (a) { return '<button data-o="' + a[0] + '" class="' + (a[0] === o ? 'on' : '') + '">' + a[1] + '<small>' + LN.DAYS[a[0]] + ' days</small></button>'; }).join('') + '</div>'; },
    begin: function () {
      stop(); ph = 0; ev = null; spot = -1; help = ''; menu = ''; var d = D(), at = keep('lane.at', []); $('game').innerHTML = '<div id="lan"><div id="lsk"></div><div id="lbd"></div><div id="lft"></div></div>'; seen = d.ev ? d.ev.id : 0; if (!LES && st === 'play' && d.ev && at[0] === N.room && at[1] < d.ev.id) this.missed = true;
      $('lbd').onclick = function (e) { var b = e.target.closest('[data-i]'); if (b) Games.lane.tap(+b.dataset.i); }; $('lft').onclick = function (e) { var b = e.target.closest('[data-h]'); if (b && !b.disabled) Games.lane.act(b.dataset.h, b); }; if (!keep('lane.how', 0)) { put('lane.how', 1); menu = 'how'; }
    },
    tap: function (s) { if (ph === 1 || ph === 2) return end(); if (!mine()) return; spot = s; tone(560, 0, .06, .07); draw(); },
    state: function (prev, back) {
      var d = D(), e = d.ev; if (!d.spots) return; if (this.missed) { this.missed = false; menu = ''; return show1(); } // they weren't here: first what happened
      if (prev && prev.D.day !== d.day && !ph) { spot = -1; help = ''; } if (help && plays() && d.help[ME].indexOf(help) < 0) help = '';
      if (e && e.id > seen) { if (ph) return draw(); return show1(); } draw();
    },
    msg: function () {}, resize: function () { draw(); }, later: function () { return !!ph; },
    chip: function (p) {
      var d = D(); if (st === 'lobby' || !d.coin) return ''; if (d.order.indexOf(p.k) < 0) return '👁'; var c = d.coin[p.k], L = d.log; if (ph) for (var i = L.length - 1; i >= 0 && (L[i].day > ev.day || L[i].day === ev.day && ph < 3); i--) c -= L[i].got[p.k] || 0; // not before they've seen it
      return '<span translate="no">' + c + '</span>' + (!ph && st === 'play' && d.pick[p.k] !== undefined ? '<i class="hok">✓</i>' : '');
    },
    tapChip: function (k) { if (ph === 1 || ph === 2) return; if (D().order.indexOf(k) < 0) return toast(of(k).name + ' is watching'); menu = 'who'; whom = k; panel(); },
    score: function (p) { return p.w; }, result: function () { return 'Most coins wins.'; },
    panel: function () {
      if (st === 'lobby' || !menu || ph && menu !== 'set' && menu !== 'how' && menu !== 'who') return ''; var d = D(), x = '<button class="btn pl" data-r="shut">Close</button>';
      if (menu === 'who') { // what they did so far: that's how you get to know them
        var L = d.log.filter(function (l) { return (!ph || l.day < ev.day || l.day === ev.day && ph === 3) && l.pick[whom]; }).reverse(); return '<h2>' + esc(nm(whom)) + '</h2><div class="lhw">' + Object.keys(HELP).map(function (a) { return '<span class="' + (d.help[whom].indexOf(a) < 0 ? 'off' : '') + '">' + hi(a) + '<small>' + HELP[a][0] + '</small></span>'; }).join('') + '</div><div class="llg">' + (L.length ? L.map(function (l) { var p = l.pick[whom]; return '<div>' + wx(l.w) + '<span>' + NAME[p.s] + '</span>' + (p.x ? hi(p.x) : '') + cn(p.p) + '<b translate="no">+' + l.got[whom] + '</b></div>'; }).join('') : '<p>Nothing yet. This is day 1.</p>') + '</div>' + x;
      }
      if (menu === 'set') return '<h2>Settings</h2><div class="pick"><button data-r="how"><span>How to play</span></button>' + (LES ? '' : '<button data-r="learn"><span>Tutorial</span></button>') + '<button data-r="snd" role="switch" aria-checked="' + sound + '"><span>Sound effects</span><s class="' + (sound ? 'on' : '') + '"></s></button></div>' + x;
      return '<h2>How to play</h2>' + (d.anew && d.day === 1 ? '<p class="lnw">Lemonade Lane is a new game now, so your table starts over with these rules.</p>' : '') + '<div class="hw">' + HOW + '</div><button class="btn" data-r="shut">Got it</button>';
    },
    gear: function () { if (st === 'lobby') return; menu = 'set'; panel(); }, shut: function () { menu = ''; panel(); },
    act: function (a, b) {
      var n = D().n; if (a === 'p') { price = +b.dataset.i; tone(420 + price * 40, 0, .06, .07); draw(); } else if (a === 'x') { help = help === b.dataset.i ? '' : b.dataset.i; tone(help ? 760 : 380, 0, .08, .07); draw(); }
      else if (a === 'open') { if (spot < 0) return; send({ op: 'open', s: spot, p: price, x: help, n: n }); tone(700, 0, .1, .09); } else if (a === 'undo') { var p = D().pick[ME]; if (p) { spot = p.s; price = p.p; help = p.x; } send({ op: a, n: n }); } else if (a === 'pass') send({ op: a, n: n });
      else if (a === 'skip') end(); else if (a === 'next') onward(); else if (a === 'res') { N.showAt = 0; panel(); } else if (a === 'how') { menu = a; panel(); } else if (a === 'snd') { flip(); panel(); } else if (a === 'shut') this.shut();
    },
    dbg: function () { return { ph: ph, spot: spot, price: price, help: help, menu: menu, mine: mine(), solo: solo, LN: LN }; }
  };
})();
