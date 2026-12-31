// Picnic Heist: the blanket, the dishes, the ants and the bear. The rules are on the server (server/src/heist.js); the numbers are the same here
(function () {
  var HS = { ANTS: 3, RISK: [0, 10, 20, 30, 45, 60, 80, 100], DAYS: { short: 2, mid: 3, long: 4 }, COST: { nest: 4, ladder: 3, pantry: 4, decoy: 3 } };
  var ROOM = { nest: ['Nursery', 'One more ant'], ladder: ['Ladder', 'You win ties'], pantry: ['Pantry', '1 more sugar for every treat'], decoy: ['Decoy', 'If the bear wakes up, you keep half'] };
  var AT = { 3: [[180, 190], [92, 318], [268, 318]], 4: [[92, 200], [268, 200], [92, 330], [268, 330]], 5: [[78, 190], [282, 190], [180, 256], [78, 334], [282, 334]] };
  var put1 = [], last = -1, menu = '', ph = 0, ev = null, tm = [], seenId = 0;
  function D() { return S.D; }
  function rooms(k) { return D().rooms[k] || []; }
  function crew(k) { return HS.ANTS + (rooms(k).indexOf('nest') >= 0 ? 1 : 0); }
  function risk(r) { return HS.RISK[Math.min(r, HS.RISK.length - 1)]; }
  function need() { var d = D(); return st !== 'play' ? [] : d.order.filter(function (k) { return (d.stage === 'hill' || !d.safe[k]) && d.pick[k] === undefined; }); }
  function plays() { return D().order.indexOf(ME) >= 0; }
  function mine() { return !ph && need().indexOf(ME) >= 0; }
  function sum(a) { return a.reduce(function (x, y) { return x + (y || 0); }, 0); }
  function cube(n, c) { return '<b class="cn' + (c ? ' ' + c : '') + '"><svg viewBox="0 0 20 20" aria-hidden="true">' + CUBE + '</svg>' + n + '</b>'; }
  var CUBE = '<path d="M10 1.500L18 5.500V14.500L10 18.500L2 14.500V5.500Z" fill="#fff" stroke="#7c93a6" stroke-width="1.600" stroke-linejoin="round"/><path d="M2 5.500L10 9.500L18 5.500M10 9.500V18.500" fill="none" stroke="#7c93a6" stroke-width="1.400" stroke-linejoin="round"/>';
  // ---- drawings
  var O = 'stroke="#27343b" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"';
  var FOOD = {
    2: '<path d="M-10 6Q-4-16 10-24Q8-8 12 8" fill="none" stroke="#3f8f46" stroke-width="3.500" stroke-linecap="round"/><path d="M10-24Q24-28 28-18Q16-12 10-24Z" fill="#5cb85c" ' + O + '/><circle cx="-11" cy="11" r="12" fill="#d8294f" ' + O + '/><circle cx="13" cy="13" r="12" fill="#e23b5f" ' + O + '/><path d="M-17 6q2-4 6-4M7 8q2-4 6-4" stroke="#ffb3c4" stroke-width="3" fill="none" stroke-linecap="round"/>',
    3: '<circle r="24" fill="#d99a4e" ' + O + '/><circle r="17" fill="#e8b067"/><g fill="#5b3420"><circle cx="-9" cy="-9" r="4"/><circle cx="8" cy="-12" r="3.500"/><circle cx="11" cy="4" r="4.500"/><circle cx="-4" cy="6" r="3.500"/><circle cx="-14" cy="3" r="3"/><circle cx="2" cy="15" r="3.500"/></g>',
    4: '<path d="M6-32L14-40" ' + O + '/><path d="M-4-14L8-34" stroke="#e8538a" stroke-width="5" stroke-linecap="round"/><path d="M-19-18H19L14 25H-14Z" fill="#e6f6ff" ' + O + '/><path d="M-17-8H17L13 23H-13Z" fill="#ffe066"/><rect x="-9" y="-3" width="9" height="9" rx="2" fill="#fff" opacity=".8"/><rect x="2" y="6" width="8" height="8" rx="2" fill="#fff" opacity=".8"/><circle cx="19" cy="-19" r="10" fill="#ffd22e" ' + O + '/><path d="M19-26V-12M12-19H26" stroke="#fff3b0" stroke-width="2"/>',
    5: '<path d="M-28 4L24-20L28-6V18H-28Z" fill="#ffd34f" ' + O + '/><path d="M-28 4L28-4" stroke="#27343b" stroke-width="2.600"/><g fill="#efaf23"><circle cx="-12" cy="11" r="5"/><circle cx="6" cy="6" r="4"/><circle cx="18" cy="12" r="4.500"/></g>',
    6: '<path d="M-27 0L22-18L27-4V20H-27Z" fill="#ffe3b8" ' + O + '/><path d="M-27 0L22-18L27-4Q20 4 14-2Q8 6 1 1Q-6 9-13 3Q-20 10-27 0Z" fill="#ff8fb3" ' + O + '/><path d="M-25 12H26" stroke="#d8294f" stroke-width="4"/><circle cx="8" cy="-19" r="7.500" fill="#d8294f" ' + O + '/>',
    7: '<path d="M-31-9A33 33 0 0 0 31-9Z" fill="#3a9a4a" ' + O + '/><path d="M-25-9A26 26 0 0 0 25-9Z" fill="#dff3c4"/><path d="M-22-9A23 23 0 0 0 22-9Z" fill="#f2506b"/><g fill="#27343b"><ellipse cx="-11" cy="-3" rx="2" ry="3.200"/><ellipse cx="0" cy="3" rx="2" ry="3.200"/><ellipse cx="11" cy="-3" rx="2" ry="3.200"/></g>',
    8: '<path d="M-29 2V20Q0 32 29 20V2Z" fill="#ffe3b8" ' + O + '/><path d="M-29 12Q0 24 29 12" stroke="#d8294f" stroke-width="4" fill="none"/><path d="M-29 0Q0-14 29 0Q30 8 24 9Q18 5 12 11Q6 6 0 13Q-6 6-12 11Q-18 5-24 9Q-30 8-29 0Z" fill="#fff" ' + O + '/><g fill="#d8294f" ' + O + '><circle cx="-14" cy="-5" r="6"/><circle cx="0" cy="-9" r="6.500"/><circle cx="14" cy="-5" r="6"/></g>'
  };
  function food(v) { return FOOD[Math.max(2, Math.min(8, v))]; }
  function ant(c, s) { return '<g transform="scale(' + (s || 1) + ')"><path d="M-3-1L-7-7M1-1L1-8M5-1L9-7M-3 1L-7 7M1 1L1 8M5 1L9 7M12-3L16-7M12 3L16 7" stroke="#27343b" stroke-width="1.800" stroke-linecap="round"/><ellipse cx="-7" rx="6.500" ry="5" fill="' + c + '" stroke="#27343b" stroke-width="1.600"/><ellipse cx="1.500" rx="4" ry="3.400" fill="' + c + '" stroke="#27343b" stroke-width="1.600"/><circle cx="9.500" r="4.600" fill="' + c + '" stroke="#27343b" stroke-width="1.600"/></g>'; }
  function bear(mood) { // 0 fast asleep, 1 stirring, 2 awake
    var B = '#a8713f', L = '#d9a873', up = mood === 2, s = '<g class="hbr b' + mood + '" transform="translate(180 92)"><ellipse cy="22" rx="150" ry="15" fill="#6fb257"/>';
    s += '<path class="bel" d="M-14 22C-20-34 28-50 70-44C122-38 140-4 134 22Z" fill="' + B + '" ' + O + '/><path d="M30 22C30-10 54-24 78-22C104-18 112 4 108 22Z" fill="' + L + '"/><ellipse cx="134" cy="10" rx="13" ry="15" fill="' + B + '" ' + O + '/><ellipse cx="136" cy="11" rx="6" ry="8" fill="' + L + '"/>';
    s += '<g class="hd" transform="translate(-52 ' + (up ? -26 : -2) + ')"><circle cx="-30" cy="-26" r="12" fill="' + B + '" ' + O + '/><circle cx="30" cy="-26" r="12" fill="' + B + '" ' + O + '/><circle cx="-30" cy="-26" r="5" fill="' + L + '"/><circle cx="30" cy="-26" r="5" fill="' + L + '"/><ellipse rx="42" ry="35" fill="' + B + '" ' + O + '/><ellipse cy="13" rx="20" ry="15" fill="' + L + '"/><ellipse cy="5" rx="8" ry="5.500" fill="#27343b"/>';
    if (up) s += '<circle cx="-16" cy="-9" r="8.500" fill="#fff" ' + O + '/><circle cx="16" cy="-9" r="8.500" fill="#fff" ' + O + '/><circle cx="-14" cy="-8" r="3.500" fill="#27343b"/><circle cx="14" cy="-8" r="3.500" fill="#27343b"/><path d="M-28-22L-10-19M28-22L10-19" ' + O + '/><ellipse cy="20" rx="8" ry="7" fill="#7a2036" ' + O + '/>';
    else s += '<path d="M-24-8Q-16-1-8-8" fill="none" ' + O + '/>' + (mood === 1 ? '<circle cx="16" cy="-8" r="7.500" fill="#fff" ' + O + '/><circle cx="16" cy="-5" r="3" fill="#27343b"/><path d="M7-10Q16-16 25-10L25-14Q16-20 7-14Z" fill="' + B + '"/><path d="M8-9H24" ' + O + '/>' : '<path d="M8-8Q16-1 24-8" fill="none" ' + O + '/>') + '<path d="M-7 18Q0 23 7 18" fill="none" ' + O + '/>';
    s += '<g transform="translate(' + (up ? '8 -42) rotate(14' : '-3 -30) rotate(-6') + ')"><ellipse rx="42" ry="9" fill="#f2cf73" ' + O + '/><path d="M-22-2Q-20-24 0-24T22-2Z" fill="#ffe08a" ' + O + '/><path d="M-22-4Q0 3 22-4" fill="none" stroke="#d62e67" stroke-width="6"/></g></g>';
    s += up ? '<g fill="' + B + '" ' + O + '><ellipse cx="-106" cy="6" rx="14" ry="17"/><ellipse cx="4" cy="6" rx="14" ry="17"/></g>' : '<g class="zz" fill="#fff" font-family="Baloo" font-weight="800" translate="no"><text x="-6" y="-40" font-size="16">z</text><text x="8" y="-54" font-size="22">z</text><text x="25" y="-66" font-size="28">Z</text></g>';
    return s + '</g>';
  }
  var ICON = { // the rooms
    nest: '<ellipse cx="20" cy="30" rx="17" ry="7" fill="#d9a873" ' + O + '/><ellipse cx="13" cy="21" rx="6" ry="8" fill="#fff" ' + O + '/><ellipse cx="27" cy="21" rx="6" ry="8" fill="#fff" ' + O + '/><ellipse cx="20" cy="18" rx="6.500" ry="9" fill="#fff8e0" ' + O + '/>',
    ladder: '<path d="M12 37L15 4M28 37L25 4M14 11H26M13.500 19H26.500M13 27H27" fill="none" stroke="#a8713f" stroke-width="4.500" stroke-linecap="round"/>',
    pantry: '<rect x="8" y="12" width="24" height="25" rx="5" fill="#ff9db5" ' + O + '/><rect x="6" y="5" width="28" height="8" rx="3" fill="#d62e67" ' + O + '/><g transform="translate(10 15)">' + CUBE + '</g>'
  };
  ICON.decoy = '<path d="M20 38V20" stroke="#a8713f" stroke-width="4" stroke-linecap="round"/><g transform="translate(18 15) rotate(-14)">' + ant('#e3c394', 1.35) + '</g>';
  function icon(a) { return '<svg viewBox="0 0 40 40" aria-hidden="true">' + ICON[a] + '</svg>'; }
  function tall() { var b = $('hbl'), w = b && b.clientWidth, h = b && b.clientHeight; return w && h ? Math.max(392, Math.min(560, Math.round(360 * h / w))) : 400; } // the picnic fills the space there is
  // ---- the scene. ph: 0 choosing, 1 the ants arrive, 2 who gets what, 3 the bear
  function scene() {
    var d = D(), e = ph ? ev : null, V = e ? e.dish : d.dish, H = tall(), big = 1 + Math.min(.2, (H - 392) / 600), P = AT[V.length].map(function (p) { return [p[0], 118 + (p[1] - 118) * (H - 132) / 260 + (H - 392) * .04]; }), woke = ph === 3 && e.woke, r = e ? e.r : d.r, R = risk(r), out = d.stage === 'hill' && !e;
    var s = '<svg id="hsv" viewBox="0 0 360 ' + H + '" role="group" aria-label="The picnic"' + (woke ? ' class="shk"' : '') + '><defs><pattern id="hgi" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#f4faff"/><path d="M0 0H22V44H0ZM0 0H44V22H0Z" fill="#6aaee8" opacity=".38"/></pattern><clipPath id="hcl"><circle r="10"/></clipPath></defs>';
    s += bear(woke ? 2 : R >= 45 ? 1 : 0) + '<path d="M24 118H336L354 ' + (H - 12) + 'Q180 ' + H + ' 6 ' + (H - 12) + 'Z" fill="url(#hgi)" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>';
    if (!out && st !== 'done' || e) s += '<g transform="translate(180 128)"><rect x="-62" y="-13" width="124" height="26" rx="13" fill="' + (R >= 45 ? '#d62e67' : R >= 20 ? '#e08a1e' : '#2f8f4e') + '"/><text class="hrk" y="5.500" text-anchor="middle">Wakes up: ' + R + '%</text></g>';
    if (out || st === 'done' && !e) return s + '</svg>';
    V.forEach(function (v, i) {
      var x = P[i][0], y = P[i][1], n = !e && plays() && !d.safe[ME] ? Array.isArray(d.pick[ME]) ? d.pick[ME][i] : d.pick[ME] ? 0 : put1[i] || 0 : 0, gone = e && ph >= 2 && e.won[i] && e.won[i] !== '=';
      s += '<g class="hds' + (mine() ? ' ok' : '') + '" data-i="' + i + '" transform="translate(' + x + ' ' + y.toFixed(1) + ') scale(' + big.toFixed(3) + ')"' + (mine() ? ' role="button" tabindex="0" aria-label="Dish worth ' + v + '"' : '') + '><ellipse cy="7" rx="50" ry="43" fill="#27343b" opacity=".13"/><ellipse rx="50" ry="44" fill="#fff" stroke="' + (n ? col(ME) : '#c5d3dd') + '" stroke-width="' + (n ? 5 : 3) + '"/><ellipse rx="38" ry="32" fill="#eef4f8"/><g class="hfd' + (gone ? ' gone' : '') + '" transform="translate(0 -3)"><g>' + food(v) + '</g></g>' +
        (gone ? '' : '<g transform="translate(36 -34)"><rect x="-21" y="-13" width="42" height="26" rx="13" fill="#27343b"/><g transform="translate(-17 -8) scale(.8)">' + CUBE + '</g><text class="hvl" x="9" y="6.500" text-anchor="middle" translate="no">' + v + '</text></g>') + '</g>';
      if (n) { s += '<g class="hmy" data-m="' + i + '" transform="translate(' + x + ' ' + (y + 42 * big).toFixed(1) + ')">'; for (var j = 0; j < n; j++) s += '<g transform="translate(' + ((j - (n - 1) / 2) * 31 - 2) + ' 0)">' + ant(col(ME), 1.05) + '</g>'; s += '</g>'; }
      if (e) { // who came here, and what they got
        var C = d.order.filter(function (k) { return Array.isArray(e.pick[k]) && e.pick[k][i]; }), top = Math.max.apply(0, C.map(function (k) { return e.pick[k][i]; }).concat(0)), w = Math.min(38, 104 / Math.max(1, C.length));
        C.forEach(function (k, j) {
          var got = e.got[k] && e.got[k][i], cx = x + (j - (C.length - 1) / 2) * w, lose = ph >= 2 && !got;
          s += '<g class="hcw' + (ph === 1 ? ' in' : '') + '" style="--x:' + (180 - cx).toFixed(0) + 'px;--y:' + (H + 20 - y).toFixed(0) + 'px;animation-delay:' + j * 70 + 'ms"><g transform="translate(' + cx.toFixed(1) + ' ' + (y + 40 * big).toFixed(1) + ')"' + (lose ? ' opacity=".45"' : '') + '><g transform="translate(-2 13)">' + ant(col(k), .85) + '</g><circle r="12.500" cy="-6" fill="' + col(k) + '"/><g transform="translate(0 -6)"><image href="' + pic(of(k).a) + '" x="-10" y="-10" width="20" height="20" clip-path="url(#hcl)"/></g><g transform="translate(11 -15)"><circle r="8" fill="' + (e.pick[k][i] === top ? '#ffc93c' : '#fff') + '" stroke="#27343b" stroke-width="1.500"/><text class="hct" y="4" text-anchor="middle" translate="no">' + e.pick[k][i] + '</text></g></g></g>';
          if (got && ph >= 2) s += '<g transform="translate(' + cx.toFixed(1) + ' ' + (y - 2).toFixed(1) + ')"><text class="hgt" text-anchor="middle" translate="no" style="animation-delay:' + i * 110 + 'ms;fill:' + col(k) + '">+' + got + '</text></g>';
        });
      }
    });
    return s + '</svg>';
  }
  function names(L) { return list(L.map(function (k) { return esc(of(k).name); })); }
  function status() {
    var d = D(), e = ev; if (st === 'done' && !ph) return '';
    if (ph === 1) { var H = Object.keys(e.home), O2 = H.filter(function (k) { return k !== ME; }); return H.indexOf(ME) >= 0 ? 'You ran home with ' + e.home[ME] : O2.length === 1 ? names(O2) + ' ran home' : O2.length ? O2.length + ' ran home' : 'Here they come!'; }
    if (ph === 2) { var g = e.got[ME] ? sum(e.got[ME]) : 0; return g ? 'You grabbed ' + g : Array.isArray(e.pick[ME]) ? 'You got nothing' : 'They grab what they can'; }
    if (ph === 3) return e.woke ? e.drop[ME] ? 'The bear woke up! You dropped ' + e.drop[ME] : 'The bear woke up!' : Object.keys(e.pick).some(function (k) { return e.pick[k] !== 'home'; }) ? 'Phew, he’s still asleep' : 'Everyone is home';
    if (d.stage === 'hill') return need().indexOf(ME) >= 0 ? 'Build a room' : 'Waiting for ' + names(need());
    if (mine()) { var n = crew(ME) - sum(put1); return n === 1 ? 'Tap a dish to send your last ant' : n ? 'Tap the dishes to send your ' + n + ' ants' : 'Ready? Send them, or run home'; }
    return d.safe[ME] && plays() ? 'You’re safe at home' : need().length ? 'Waiting for ' + names(need()) : '';
  }
  function awayAll() { var N = need().filter(function (k) { return !of(k).bot; }); return N.length && N.indexOf(ME) < 0 && N.every(function (k) { return !of(k).on; }); }
  function foot() {
    var d = D(), h = '', me = plays(); if (st === 'done') return ph ? '' : '<button class="btn" data-h="res">Results</button>';
    if (me && d.stage === 'go') {
      var c = d.carry[ME], n = crew(ME), a = ''; if (ph && ev) c = ph === 1 ? c - sum(ev.got[ME] || []) : ph === 2 || !ev.woke ? c : 0; if (ph && ph < 3 && ev.woke && Array.isArray(ev.pick[ME])) c = '…';
      if (mine()) for (var i = 0; i < n; i++) a += '<svg viewBox="-16 -10 34 20" class="' + (i < n - sum(put1) ? '' : 'off') + '">' + ant(col(ME)) + '</svg>';
      h += '<div class="hpk"><div><small>Carrying</small>' + cube(Math.max(0, c) || c === '…' ? c : 0) + '</div><div class="hat">' + a + '</div><div><small>At home</small>' + cube(d.home[ME]) + '</div></div>';
    } else if (me) h += '<div class="hpk"><div></div><div class="hat"></div><div><small>At home</small>' + cube(d.home[ME]) + '</div></div>';
    if (ph) return h + (d.stage === 'go' ? '<div class="two"><button class="btn sec" disabled>Run home</button><button class="btn" disabled>Send the ants</button></div>' : '');
    if (mine() && d.stage === 'go') return h + '<div class="two"><button class="btn sec" data-h="home"' + (d.carry[ME] ? '' : ' disabled') + '>Run home</button><button class="btn" data-h="send"' + (sum(put1) === crew(ME) ? '' : ' disabled') + '>Send the ants</button></div>';
    if (awayAll()) return h + '<button class="btn sec" data-h="pass">Go on without them</button>';
    return h + (me && d.pick[ME] !== undefined && need().length ? '<button class="btn sec" data-h="undo">Change my mind</button>' : '');
  }
  function draw() {
    if (!$('hei') || st === 'lobby') return; var q = function (id, h) { var e = $(id); if (e._h !== h) { e._h = h; e.innerHTML = h; } }, s = status();
    q('hbl', scene()); q('hsy', s); $('hsy').className = 'say' + (mine() ? ' me' : '') + (ph === 3 && ev.woke ? ' bad' : ''); $('hsy').style.visibility = s ? '' : 'hidden'; q('hft', foot());
  }
  function play(e) { // plays back what happened
    tm.forEach(clearTimeout); tm = []; ev = e; var go = function (p, at, f) { tm.push(setTimeout(function () { if (st === 'lobby') return; ph = p; if (f) f(); draw(); chips(); if (!p) panel(); }, at)); }, any = Object.keys(e.pick).some(function (k) { return e.pick[k] !== 'home'; });
    ph = 1; draw(); chips(); [0, 90, 180, 270].forEach(function (a) { tone(420 + a, a / 1000, .05, .05); });
    if (any) go(2, 1100, function () { if (e.got[ME]) sfx('got'); else tone(300, 0, .12, .08); });
    go(3, any ? 2500 : 900, function () { if (e.woke) { tone(110, 0, .5, .12, 'sawtooth'); tone(82, .1, .6, .12, 'sawtooth'); if (navigator.vibrate) navigator.vibrate(120); } else if (any && e.risk) tone(200, 0, .5, .05); });
    go(0, any ? e.woke ? 4600 : 3700 : 1900, function () { ev = null; put1 = []; last = -1; if (mine()) sfx('turn'); });
  }
  var HOW = '<p>A bear is napping, and his picnic is all yours. Everybody sends their ants to the dishes <b>in secret</b>.</p><p><b>Most ants</b> on a dish take the treat. If it’s a tie, you each get just 1 sugar.</p><p>What you carry isn’t safe until you <b>run home</b>. If the bear wakes up first, you drop it all!</p><p>Between picnics, spend sugar on rooms for your anthill. Most sugar at home wins.</p>';
  Games.heist = {
    name: 'Picnic Heist', stay: true, calm: true, bots: true, max: 6, linger: 5200, first: 'mid', how: 'Send your ants to steal the picnic, and run home before the bear wakes up. For 2 to 6 players. No hurry: the game waits for you.',
    wait: function (on) { return on.length < 2 ? 'Add a computer or a friend' : on.length > 6 ? 'At most 6 can play' : ''; },
    lobby: function () { var o = opt || 'mid'; return '<div class="lvs">' + [['short', 'Quick', 2], ['mid', 'Normal', 3], ['long', 'Long', 4]].map(function (a) { return '<button data-o="' + a[0] + '" class="' + (a[0] === o ? 'on' : '') + '">' + a[1] + '<small>' + a[2] + ' picnics</small></button>'; }).join('') + '</div>'; },
    begin: function () {
      tm.forEach(clearTimeout); tm = []; ph = 0; ev = null; put1 = []; last = -1; menu = ''; seenId = D().ev ? D().ev.id : 0; $('game').innerHTML = '<div id="hei"><div id="hsy" class="say"></div><div id="hbl"></div><div id="hft"></div></div>';
      $('hbl').onclick = function (e) { var m = e.target.closest('[data-m]'), g = e.target.closest('[data-i]'); if (m) Games.heist.back(+m.dataset.m); else if (g) Games.heist.tap(+g.dataset.i); }; $('hbl').onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('hbl').onclick(e); } };
      $('hft').onclick = function (e) { var b = e.target.closest('[data-h]'); if (b && !b.disabled) Games.heist.act(b.dataset.h, b); }; if (!keep('heist.how', 0)) { put('heist.how', 1); menu = 'how'; }
    },
    tap: function (i) { // one more ant to this dish. None left: the one placed last moves here
      if (!mine() || D().stage !== 'go') return; var n = crew(ME); if (sum(put1) >= n) { if (last === i || !put1[last]) return this.back(i); put1[last]--; } put1[i] = (put1[i] || 0) + 1; last = i; tone(500 + 90 * sum(put1), 0, .06, .07); draw();
    },
    back: function (i) { if (!mine() || !put1[i]) return; put1[i]--; last = -1; for (var j = 0; j < put1.length; j++) if (put1[j]) last = j; tone(380, 0, .06, .06); draw(); },
    state: function (prev, back) {
      var d = D(), e = d.ev, neu = e && e.id > seenId && !back && prev && prev.phase === 'play'; if (e) seenId = e.id;
      if (neu && e.t === 'go') return play(e);
      if (neu && e.t === 'day') { tm.forEach(clearTimeout); ph = 0; ev = null; put1 = []; last = -1; menu = ''; toast(d.day === d.days ? 'The last picnic!' : 'Picnic ' + d.day + ' of ' + d.days, 2200); if (mine()) sfx('turn'); }
      if (back) { tm.forEach(clearTimeout); ph = 0; ev = null; if (!prev || prev.D.n !== d.n) put1 = []; } draw();
    },
    msg: function () {}, resize: function () { draw(); },
    chip: function (p) {
      if (st === 'lobby' || !D().home) return ''; var d = D(); if (d.order.indexOf(p.k) < 0) return '👁'; var c = d.carry[p.k], h = d.home[p.k]; if (ph && ev && ev.home[p.k]) h = ph > 1 ? h : h - ev.home[p.k]; if (ph && ph < 3) c = 0;
      return '<span translate="no">' + h + (c ? '<small class="hcy">+' + c + '</small>' : '') + '</span>' + (!ph && st === 'play' && d.pick[p.k] !== undefined ? '<i class="hok">✓</i>' : '');
    },
    tapChip: function (k) { var d = D(), p = of(k); if (d.order.indexOf(k) < 0) return toast(p.name + ' is watching'); menu = 'who'; this.who = k; panel(); },
    score: function (p) { return p.w; }, result: function () { return 'Most sugar at home wins.'; },
    panel: function () {
      if (st === 'lobby') return ''; var d = D(), x = '<button class="btn pl" data-r="shut">Close</button>';
      if (menu === 'who') { var k = this.who, R = rooms(k); return '<h2>' + esc(nm(k)) + '</h2><div class="prc"><div><span>At home</span>' + cube(d.home[k]) + '</div><div><span>Carrying</span>' + cube(ph ? '…' : d.carry[k]) + '</div>' + R.map(function (a) { return '<div class="hrm">' + icon(a) + '<span>' + ROOM[a][0] + '<small>' + ROOM[a][1] + '</small></span></div>'; }).join('') + '</div>' + x; }
      if (menu === 'set') return '<h2>Settings</h2><div class="pick"><button data-r="how"><span>How to play</span></button>' + (LES ? '' : '<button data-r="learn"><span>Tutorial</span></button>') + '<button data-r="snd" role="switch" aria-checked="' + sound + '"><span>Sound effects</span><s class="' + (sound ? 'on' : '') + '"></s></button></div>' + x;
      if (menu === 'how') return '<h2>How to play</h2><svg class="hhw" viewBox="24 0 312 124" aria-hidden="true">' + bear(0) + '</svg><div class="hw">' + HOW + '</div><button class="btn" data-r="shut">Got it</button>';
      if (st === 'play' && d.stage === 'hill' && mine()) return '<h2>Your anthill</h2><p>You have ' + d.home[ME] + ' sugar at home. Build a room before the next picnic?</p><div class="hsh">' + Object.keys(ROOM).map(function (a) { var has = rooms(ME).indexOf(a) >= 0, no = d.home[ME] < HS.COST[a]; return '<button data-r="buy" data-i="' + a + '"' + (has || no ? ' disabled' : '') + '>' + icon(a) + '<span>' + ROOM[a][0] + '<small>' + ROOM[a][1] + '</small></span>' + (has ? '<b class="hok">✓</b>' : cube(HS.COST[a])) + '</button>'; }).join('') + '</div><button class="btn sec" data-r="buy" data-i="save">Save my sugar</button>';
      return '';
    },
    gear: function () { if (st === 'lobby') return; menu = 'set'; panel(); }, shut: function () { menu = ''; panel(); },
    act: function (a, b) {
      var n = D().n; if (a === 'send') { var A = D().dish.map(function (_, i) { return put1[i] || 0; }); send({ op: 'send', a: A, n: n }); } else if (a === 'home' || a === 'pass' || a === 'undo') send({ op: a, n: n }); else if (a === 'buy') { send({ op: 'buy', i: b.dataset.i, n: n }); tone(700, 0, .1, .09); }
      else if (a === 'res') { N.showAt = 0; panel(); } else if (a === 'how') { menu = a; panel(); } else if (a === 'snd') { flip(); panel(); } else if (a === 'shut') this.shut();
    },
    dbg: function () { return { ph: ph, put: put1, menu: menu, mine: mine() }; }
  };
})();
