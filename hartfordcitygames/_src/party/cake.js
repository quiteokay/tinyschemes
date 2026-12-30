// Cake Parade: ants carry one long cake across a picnic blanket, and everybody leads the ants under their own part of it. All of it is drawn on one canvas.
// The table moves the cake (server/src/cake.js). This phone moves it too, by the same file, a little ahead: as far as a message needs to the table. So my own ants
// walk the moment my thumb does, and what comes from the table hardly ever has to correct anything. Bumps, lost slices and who is home: only the table says so.
(function () {
  var C = (function () {
    /*CAKEWALK*/
    return { W: W, R: R, HOME: HOME, STEP: STEP, TIP: TIP, LINK: LINK, LOOSE: LOOSE, LEVELS: LEVELS, TOP: TOP, things: things, at: at, gap: gap, room: room, walk: walk, still: function (T, X) { return !T.some(Boolean) && !X.some(function (o) { return o[6]; }); } };
  })();
  var cv, x, VW = 360, VH = 560, z = 1, INK = '#27343b', GOLD = '#ffc93c', PINK = '#d62e67', LEAD = 130, TOPBAR = 50;
  var sim = null, base = null, X = [], logs = {}, drags = {}, E = [], old = [], shown = [], cam = 0, menu = '', was = {}, crumbs = [], points = [], I = {}, moved = false, sentAt = 0, last = 0, beat = 0, tug = 0, near = {}, hopAt = 0, rt = 0;
  // breakfast, lunch, supper: the checks of the blanket, its edge, the grass, and what's over it all
  var DAY = [['rgba(226,74,96,.17)', '#e2596d', '#8fca6c', ''], ['rgba(43,120,200,.17)', '#3d86d0', '#86c56b', ''], ['rgba(118,82,190,.2)', '#7d5bc4', '#5ea277', 'rgba(60,30,110,.13)']];
  function D() { return S && S.D; }
  function day(lv) { return Math.min(2, (lv - 1) / 4 | 0); }
  function here(k) { return S.P.some(function (p) { return p.k === k && p.on; }); }
  function may(i) { return D().K[i] === ME || !here(D().K[i]); }
  function mineI() { var d = D(); return d && d.K ? d.K.indexOf(ME) : -1; }
  function live() { var d = D(); return st === 'play' && d.stage === 'walk' && !d.hold && clock() >= d.go; }
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }

  // ---- the same steps as at the table
  function lead() { return N.rtt < 1e8 ? Math.min(400, N.rtt) / 2 : 0; }
  function stepNow() { var d = D(); return d.hold || clock() < d.go ? d.q : Math.max(d.q, Math.floor((clock() + lead() - d.t0) / C.STEP)); }
  function orders(q) { for (var i in logs) { var L = logs[i], t = base.T[i]; for (var j = 0; j < L.length && L[j][0] < q; j++) t = L[j][1]; sim.T[i] = t; } } // what I've told my ants counts from the moment I did, whatever the table knows by now
  function copy(b) { return { q: b.q, P: b.P.map(function (p) { return p.slice(); }), T: b.T.slice(), F: b.F, M: 1e9 }; } // M: what moves doesn't touch the cake here, that's for the table to say
  function run(to) {
    if (C.still(sim.T.map(function (t, i) { return logs[i] ? null : t; }), X) && Object.keys(logs).every(function (i) { var L = logs[i], e = L[L.length - 1]; return !e[1] && e[0] < sim.q; })) { // everything stands still, and the table says nothing until somebody walks
      logs = {}; sim.T = sim.T.map(function () { return null; }); sim.q = Math.max(sim.q, to); base = copy(sim); old = sim.P; return;
    }
    to = Math.min(to, base.q + 50); while (sim.q < to) { orders(sim.q + 1); old = sim.P.map(function (p) { return p.slice(); }); C.walk(sim, X); }
  }
  function news(b) { // where the cake is, from the table: go on from there to now, and slide over if that is somewhere else
    var q = sim ? sim.q : b.q, P = sim && sim.P.length === b.P.length ? sim.P : b.P; base = b; for (var i in logs) { if (!may(i)) { delete logs[i]; continue; } var L = logs[i]; while (L.length > 1 && L[1][0] < b.q) L.shift(); if (L.length === 1 && !L[0][1] && L[0][0] < b.q - 30) delete logs[i]; }
    sim = copy(b); if (q > b.q) run(q); else old = sim.P; E = sim.P.map(function (p, i) { var e = E[i] || [0, 0]; return [e[0] + P[i][0] - p[0], e[1] + P[i][1] - p[1]]; });
  }
  function places(dt) { // where to draw everybody
    var d = D(), f = d.hold || !live() ? 1 : Math.max(0, Math.min(1, (clock() + lead() - d.t0) / C.STEP - sim.q)), k = Math.exp(-dt / .11);
    return sim.P.map(function (p, i) { var o = old[i] || p, e = E[i] || (E[i] = [0, 0]); e[0] *= k; e[1] *= k; return [o[0] + (p[0] - o[0]) * f + e[0], o[1] + (p[1] - o[1]) * f + e[1]]; });
  }

  // ---- thumbs: from wherever it's put down, a thumb leads its ants as far as it goes itself
  function pos(e) { var b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / z, (e.clientY - b.top) / z]; }
  function order(i, t, now) { var L = logs[i] || (logs[i] = []); L.push([sim.q, t]); if (L.length > 60) L.splice(0, 30); if (now !== false) say(i, t); }
  function say(i, t) { send(t ? { op: 'go', i: i, x: Math.round(t[0] * 10) / 10, y: Math.round(t[1] * 10) / 10, n: D().n } : { op: 'go', i: i, n: D().n }); }
  function down(e) {
    e.preventDefault(); if (!sim || st !== 'play' || D().stage !== 'walk' || D().hold) return; try { cv.setPointerCapture(e.pointerId); } catch (q) {} var p = pos(e), w = [p[0], p[1] + cam], i = mineI(), best = 36;
    sim.P.forEach(function (c, j) { var l = hyp(c[0] - w[0], c[1] - w[1]); if (D().K[j] !== ME && may(j) && l < best) { best = l; i = j; } }); for (var k in drags) if (drags[k].i === i) i = -1; drags[e.pointerId] = { i: i, p: p, p0: p, t: Date.now(), w: w, go: false, a: null, to: null, sent: 0 };
  }
  function grab(g) { g.a = [sim.P[g.i][0], sim.P[g.i][1]]; g.p0 = g.p; g.to = null; }
  function move(e) {
    var g = drags[e.pointerId]; if (!g) return; g.p = pos(e); if (!live()) { g.p0 = g.p; return; } if (g.i < 0 || !may(g.i)) return; if (!g.go) { if (hyp(g.p[0] - g.p0[0], g.p[1] - g.p0[1]) < 6 / z) return; g.go = true; g.a = sim.P[g.i].slice(); } if (sim.q < sim.F) return grab(g); // they see stars: start again from here
    var c = sim.P[g.i], t = [g.a[0] + g.p[0] - g.p0[0], g.a[1] + g.p[1] - g.p0[1]], l = hyp(t[0] - c[0], t[1] - c[1]); if (l > LEAD) { var n = [c[0] + (t[0] - c[0]) / l * LEAD, c[1] + (t[1] - c[1]) / l * LEAD]; g.a[0] += n[0] - t[0]; g.a[1] += n[1] - t[1]; t = n; } // no farther ahead than this, so turning round works at once
    g.to = [Math.max(C.R + 3, Math.min(C.W - C.R - 3, t[0])), Math.max(24, Math.min(C.LEVELS[D().lv - 1].H - 16, t[1]))]; g.new = true; moved = true; order(g.i, g.to, false);
  }
  function up(e) {
    var g = drags[e.pointerId]; if (!g) return; delete drags[e.pointerId]; if (!live()) return; if (g.go && g.i >= 0) { if (may(g.i)) order(g.i, null); return; }
    if (e.type !== 'pointercancel' && Date.now() - g.t < 500 && !points.some(function (p) { return p.k === ME && Date.now() - p.t < 400; })) { point(g.w[0], g.w[1]); send({ op: 'point', x: Math.round(g.w[0]), y: Math.round(g.w[1]), n: D().n }); } // a tap: "here!"
  }
  function point(a, b, k) { points.push({ x: a, y: b, k: k || ME, t: Date.now() }); tone(k ? 880 : 740, 0, .07, .05, 'sine'); }
  function post() { // tell the table, but not more often than it listens
    var now = Date.now(), L = Object.keys(drags).map(function (k) { return drags[k]; }).filter(function (g) { return g.go && g.to && g.i >= 0; }); if (!L.length || now - sentAt < 110) return;
    L.sort(function (a, b) { return a.sent - b.sent; }); var g = L.filter(function (g) { return g.new; })[0] || (now - L[0].sent > 500 ? L[0] : null); if (!g) return; g.new = false; g.sent = sentAt = now; say(g.i, g.to);
  }
  function regrab() { for (var k in drags) { var g = drags[k]; if (g.go && g.i >= 0 && sim) grab(g); g.new = false; } logs = {}; }

  // ---- drawing
  function rr(a, b, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); }
  function dot(a, b, r, c) { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  function ring(a, b, r, c, w) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); }
  function egg(a, b, r, q, c, t) { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, q, t || 0, 0, 7); x.fill(); }
  function bar(a, b, c, d, w, col) { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
  function txt(t, a, b, px, c, al, w, f) { t = T(t); x.direction = I18N.lang === 'ar' ? 'rtl' : 'ltr'; x.textAlign = al || 'center'; do x.font = '800 ' + px + 'px ' + (f || 'Nun') + ', system-ui, sans-serif'; while (w && x.measureText(t).width > w && (px -= .5) > 9); x.fillStyle = c; x.fillText(t, a, b); return x.measureText(t).width; }
  function img(n) { if (!I[n]) { I[n] = new Image(); I[n].src = n; } return I[n]; }
  function mug(k, a, b, r, off) { var i = im(of(k).a); dot(a, b, r, off ? '#8d979c' : col(k)); dot(a, b, r * .82, '#fff'); if (i.complete && i.naturalWidth) { x.save(); if (off) x.globalAlpha *= .45; x.beginPath(); x.arc(a, b, r * .82, 0, 7); x.clip(); x.drawImage(i, a - r * .82, b - r * .82, r * 1.64, r * 1.64); x.restore(); } }
  function bug(a, b, t, r, on, now) { // one little ant from above, r: how big, on: is it walking?
    x.save(); x.translate(a, b); x.rotate(t); x.strokeStyle = '#1d1d1f'; x.lineWidth = r * .22; x.lineCap = 'round'; x.beginPath(); for (var i = -1; i < 2; i++) for (var s = -1; s < 2; s += 2) { var w = on ? Math.sin(now / 45 + i * 2.1 + s) * r * .3 : 0; x.moveTo(i * r * .45, 0); x.lineTo(i * r * .75 + w, s * r * 1.05); } x.moveTo(r * 1.1, -r * .15); x.lineTo(r * 1.75, -r * .5); x.moveTo(r * 1.1, r * .15); x.lineTo(r * 1.75, r * .5); x.stroke();
    egg(-r * .85, 0, r * .72, r * .52, '#1d1d1f'); egg(0, 0, r * .42, r * .36, '#1d1d1f'); egg(r * .85, 0, r * .52, r * .48, '#1d1d1f'); egg(-r * .95, -r * .16, r * .24, r * .12, 'rgba(255,255,255,.4)'); x.restore();
  }
  // the things on the blanket, each as big as the table thinks it is
  var ROUND = {
    cup: function (r) { dot(0, 0, r, INK); dot(0, 0, r - 1.8, '#fff'); ring(0, 0, r - 4.500, '#3d86d0', 2); bar(0, 0, r * .62, -r * .62, 7.500, INK); bar(0, 0, r * .6, -r * .6, 4, '#fff'); dot(0, 0, r * .66, INK); dot(0, 0, r * .59, '#fff'); dot(0, 0, r * .48, '#b8692e'); egg(-r * .12, -r * .14, r * .2, r * .11, 'rgba(255,255,255,.45)', -.6); },
    plate: function (r) { dot(0, 0, r, INK); dot(0, 0, r - 2, '#fffdf6'); for (var i = 0; i < 20; i++) dot(Math.cos(i * Math.PI / 10) * (r - 7), Math.sin(i * Math.PI / 10) * (r - 7), 2.500, i % 2 ? '#1c8446' : GOLD); ring(0, 0, r * .7, '#e6dcc6', 2); [[-13, -9, .3], [14, -5, 2.300], [-1, 15, 4.300]].forEach(function (s) { x.save(); x.translate(s[0], s[1]); x.rotate(s[2]); x.lineJoin = 'round'; x.beginPath(); x.moveTo(-13, 9); x.lineTo(13, 9); x.lineTo(0, -13); x.closePath(); x.strokeStyle = INK; x.lineWidth = 4.500; x.stroke(); x.strokeStyle = '#d99c55'; x.lineWidth = 1.500; x.fillStyle = '#ffe9b8'; x.fill(); x.stroke(); bar(-9, 5.500, 9, 5.500, 2.500, '#6fbf4b'); x.restore(); }); },
    bowl: function (r) { dot(0, 0, r, INK); dot(0, 0, r - 2, '#f2864a'); dot(0, 0, r - 7, INK); dot(0, 0, r - 8, '#dff0c4'); for (var i = 0; i < 9; i++) { var a = i * 2.4, q = i ? 6 + i * 1.700 : 0; egg(Math.cos(a) * q, Math.sin(a) * q, 9, 5.500, i % 2 ? '#5fb548' : '#8bd05f', a); } [[8, -10], [-13, 3], [5, 12]].forEach(function (p) { dot(p[0], p[1], 5.500, INK); dot(p[0], p[1], 4.400, '#e23b3b'); }); [[-4, -13], [15, 5]].forEach(function (p) { ring(p[0], p[1], 4, '#fff', 2); }); },
    berry: function (r) { x.beginPath(); x.moveTo(0, r); x.bezierCurveTo(-r * 1.3, r * .2, -r * 1.05, -r * .8, 0, -r * .7); x.bezierCurveTo(r * 1.05, -r * .8, r * 1.3, r * .2, 0, r); x.fillStyle = '#e23b4e'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); [[-5, -2], [4, -3], [0, 3], [-3, 6.500], [4.500, 4]].forEach(function (p) { dot(p[0] * r / 13, p[1] * r / 13, 1.100, '#ffe27a'); }); for (var i = 0; i < 5; i++) { x.save(); x.translate(0, -r * .7); x.rotate(i * 1.257); egg(0, -r * .27, r * .15, r * .33, '#3f9b58'); x.restore(); } },
    muffin: function (r) { x.beginPath(); for (var i = 0; i < 32; i++) { var q = i % 2 ? r : r * .9; x.lineTo(Math.cos(i * Math.PI / 16) * q, Math.sin(i * Math.PI / 16) * q); } x.closePath(); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.lineJoin = 'round'; x.stroke(); dot(0, 0, r * .74, '#c98a45'); egg(-r * .2, -r * .25, r * .3, r * .17, 'rgba(255,255,255,.3)', -.6); [[5, -5], [-6, 4], [6, 6], [-3, -8]].forEach(function (p) { dot(p[0], p[1], 3.300, '#3b4a9b'); }); },
    orange: function (r, t) { x.rotate(t); dot(0, 0, r, INK); dot(0, 0, r - 2, '#ff9a2e'); for (var i = 0; i < 7; i++) dot(Math.cos(i * 2.4) * i * 2.200, Math.sin(i * 2.4) * i * 2.200, .9, 'rgba(160,70,0,.5)'); egg(6, -5, 6, 3, '#3f9b58', -.5); dot(1.500, -1.500, 2, '#6b4a1f'); egg(-r * .42, -r * .38, 4, 2.500, 'rgba(255,255,255,.55)', -.7); }
  };
  function puddles(L) { // spilled juice, one big spill where they touch
    if (!L.length) return; x.fillStyle = INK; var each = function (g, c, a, b) { L.forEach(function (o) { dot(o[1] + a, o[2] + b, o[5] * .82 + g, c); for (var i = 0; i < 7; i++) { var w = i * .898 + o[1], q = o[5] * (.27 + i * 5 % 7 * .018); dot(o[1] + a + Math.cos(w) * (o[5] - q), o[2] + b + Math.sin(w) * (o[5] - q), q + g, c); } }); }; each(-.5, '#a93a78', 0, 0); each(-3, '#ef86b4', 0, 0); each(-10, '#f6a5c8', -1, -2); L.forEach(function (o, i) { egg(o[1] - o[5] * .4, o[2] - o[5] * .42, 8, 4, 'rgba(255,255,255,.75)', -.6); dot(o[1] + o[5] * .35, o[2] + o[5] * .3, 2.500, 'rgba(255,255,255,.5)'); });
  }
  function longOne(o, c) { // forks, knives, bread and the straw, from one round end to the other
    var a = Math.atan2(c[3] - c[1], c[2] - c[0]), l = hyp(c[2] - c[0], c[3] - c[1]), r = o[5], i; x.save(); x.translate(c[0], c[1]); x.rotate(a); bar(0, 0, l, 0, 2 * r, INK);
    if (o[0] === 'bread') { bar(0, 0, l, 0, 2 * r - 4, '#d9953f'); bar(2, -4, l - 2, -4, 5, 'rgba(255,226,160,.6)'); for (i = 14; i < l - 4; i += 24) { bar(i - 3, 7, i + 5, -7, 4.500, '#ffe6b0'); bar(i - 1, 8, i + 7, -6, 1.200, '#a8651f'); } }
    else if (o[0] === 'spin') { bar(0, 0, l, 0, 2 * r - 3.500, '#fff'); x.save(); rr(-r + 2, -r + 1.800, l + 2 * r - 4, 2 * r - 3.600, r - 2); x.clip(); x.fillStyle = PINK; for (i = -8; i < l + 12; i += 18) { x.beginPath(); x.moveTo(i, r); x.lineTo(i + 9, r); x.lineTo(i + 14, -r); x.lineTo(i + 5, -r); x.fill(); } x.restore(); dot(l / 2, 0, 3.500, INK); }
    else { // cutlery: from the edge of the blanket, its handle first
      bar(0, 0, l, 0, 2 * r - 3.500, '#cfd8dd'); bar(2, -2, l - 2, -2, 1.800, '#fff'); if (o[0] === 'fork') { x.strokeStyle = INK; x.lineWidth = 1.800; x.lineCap = 'round'; for (i = -1; i < 2; i++) { x.beginPath(); x.moveTo(l + 4.500, i * 2.700); x.lineTo(l - 26, i * 2.700); x.stroke(); } bar(0, 0, l * .45, 0, 2 * r - 3.500, '#1c8446'); bar(2, -2, l * .45 - 2, -2, 1.800, 'rgba(255,255,255,.5)'); } else { bar(l * .42, 2.500, l, 2.500, 2, '#93a1a8'); bar(0, 0, l * .4, 0, 2 * r - 3.500, '#1d63c4'); bar(2, -2, l * .4 - 2, -2, 1.800, 'rgba(255,255,255,.5)'); }
    } x.restore();
  }
  function blanket(d, H, a, b, now) { // from a to b: what the screen shows
    var c = DAY[day(d.lv)], i; x.fillStyle = c[2]; x.fillRect(-60, a, C.W + 120, b - a); x.fillStyle = 'rgba(255,255,255,.22)'; for (i = Math.floor(a / 23); i < b / 23 + 1; i++) { var g = (i * 97 % 353 + 353) % 353, y = i * 23; if (y > C.HOME - 8 && y < H - 4) continue; x.beginPath(); x.moveTo(g, y); x.lineTo(g + 2, y - 7); x.lineTo(g + 4.500, y); x.lineTo(g + 8, y - 5); x.lineTo(g + 8, y + 1); x.fill(); }
    var t = C.HOME - 2, h = H - 12 - t; x.fillStyle = 'rgba(39,52,59,.16)'; x.fillRect(4, t + 5, C.W - 4, h + 2); x.strokeStyle = '#fffaf0'; x.lineWidth = 2; for (i = 6; i < C.W; i += 7) { x.beginPath(); x.moveTo(i, t + 2); x.lineTo(i - 1, t - 5); x.moveTo(i, t + h - 2); x.lineTo(i + 1, t + h + 6); x.stroke(); }
    x.fillStyle = '#fffaf0'; x.fillRect(2, t, C.W - 4, h); x.fillStyle = c[0]; for (i = 2; i < C.W - 4; i += 44.500) x.fillRect(i + 11, t, 22.250, h); for (i = 0; i * 44.500 < h; i++) if (t + i * 44.500 + 40 > a && t + i * 44.500 < b) x.fillRect(2, t + i * 44.500 + 11, C.W - 4, Math.min(22.250, h - i * 44.500 - 11)); x.strokeStyle = c[1]; x.lineWidth = 3; x.strokeRect(6.500, t + 4.500, C.W - 13, h - 9);
  }
  function hill(d, now, cheer) { // home: the anthill, with bunting
    var i, a = C.W / 2; egg(a, 60, 92, 15, 'rgba(39,52,59,.16)'); x.beginPath(); x.moveTo(a - 84, 60); x.quadraticCurveTo(a - 50, 50, a - 34, 14); x.quadraticCurveTo(a, -12, a + 34, 14); x.quadraticCurveTo(a + 50, 50, a + 84, 60); x.quadraticCurveTo(a, 74, a - 84, 60); x.fillStyle = '#c08a52'; x.fill(); x.strokeStyle = INK; x.lineWidth = 3; x.lineJoin = 'round'; x.stroke(); for (i = 0; i < 16; i++) dot(a - 58 + i * 53 % 117, 28 + i * 31 % 32, 1.800, i % 2 ? '#8a5c2e' : '#dcae78');
    x.beginPath(); x.moveTo(a - 17, 62); x.lineTo(a - 17, 42); x.arc(a, 42, 17, Math.PI, 0); x.lineTo(a + 17, 62); x.closePath(); x.fillStyle = '#3a2614'; x.fill(); x.stroke(); var w = img('/app/ants/cake.svg'), hop = cheer ? Math.abs(Math.sin(now / 160)) * 8 : 0; if (w.complete && w.naturalWidth) x.drawImage(w, a + 40, 6 - hop, 58, 58);
    [[6, a - 40], [a + 40, C.W - 6]].forEach(function (s, n) { x.strokeStyle = INK; x.lineWidth = 1.500; x.beginPath(); x.moveTo(s[0], n ? 8 : 2); x.quadraticCurveTo((s[0] + s[1]) / 2, 30, s[1], n ? 2 : 8); x.stroke(); for (i = 0; i < 6; i++) { var u = (i + .5) / 6, px = s[0] + (s[1] - s[0]) * u, py = (n ? 8 : 2) * (1 - u) * (1 - u) + 60 * u * (1 - u) + (n ? 2 : 8) * u * u, k = Math.sin(now / 300 + i + n * 3) * 1.500; x.beginPath(); x.moveTo(px - 8, py); x.lineTo(px + 8, py); x.lineTo(px + k, py + 15); x.closePath(); x.fillStyle = [PINK, GOLD, '#1d63c4', '#1c8446'][(i + n) % 4]; x.fill(); } });
  }
  function along(P, u) { // a place on the cake, 0 at the front, and which way it lies there
    var n = P.length - 1, i = Math.max(0, Math.min(n - 1, Math.floor(u))), f = u - i, a = P[i], b = P[i + 1], t = Math.atan2(b[1] - a[1], b[0] - a[0]), l = hyp(b[0] - a[0], b[1] - a[1]); var turn = function (j, w) { var p = P[j], q = P[j + 1], r = Math.atan2(q[1] - p[1], q[0] - p[0]) - t; while (r > Math.PI) r -= 2 * Math.PI; while (r < -Math.PI) r += 2 * Math.PI; t += r * w; };
    if (f < .25 && i > 0) turn(i - 1, .5 - f * 2); else if (f > .75 && i < n - 1) turn(i + 1, f * 2 - 1.5); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, t, l];
  }
  function slice(l, k) { // one slice, lying across: pink icing, cream, and something on top
    var w = C.R - 1.500; rr(-l / 2, -w, l, 2 * w, 3); x.fillStyle = INK; x.fill(); rr(-l / 2 + 1, -w + 1, l - 2, 2 * w - 2, 2.500); x.fillStyle = '#ffd98f'; x.fill(); x.fillStyle = '#ff8fb0'; rr(-l / 2 + 1, -w + 4, l - 2, 2 * w - 8, 2); x.fill(); x.fillStyle = '#fff6ea'; x.fillRect(-l / 2 + 1, -w + 3, l - 2, 1.800); x.fillRect(-l / 2 + 1, w - 4.800, l - 2, 1.800); if (k % 2) { dot(0, 0, 3.200, '#e23b4e'); dot(-1, -1, 1, 'rgba(255,255,255,.7)'); } else for (var i = 0; i < 3; i++) { x.fillStyle = ['#fff', GOLD, '#8fd3f5'][i]; x.fillRect(-1.500 + (i - 1) * 1.500, -4.500 + i * 3.600, 3, 1.500); }
  }
  function cakeOn(d, P, now, walks) {
    var n = P.length, lost = {}, i, u, a, k, l; d.gone.forEach(function (g) { lost[g[0]] = 1; }); var way = function () { x.beginPath(); P.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.lineCap = x.lineJoin = 'round'; };
    x.save(); x.translate(2, 5); way(); x.strokeStyle = 'rgba(39,52,59,.2)'; x.lineWidth = 2 * C.R + 2; x.stroke(); x.restore();
    P.forEach(function (p, j) { a = along(P, j); var w = walks[j], t = w ? Math.atan2(w[1], w[0]) : Math.sin(now / 700 + j * 2) * .25 - Math.PI / 2; for (var s = -1; s < 2; s += 2) for (var m = -1; m < 2; m += 2) { var o = m * 8.500, q = s * (C.R + 4); bug(p[0] + Math.cos(a[2]) * o - Math.sin(a[2]) * q, p[1] + Math.sin(a[2]) * o + Math.cos(a[2]) * q, t, 5.600, !!w, now + m * 40 + s * 70); } });
    way(); x.strokeStyle = INK; x.lineWidth = 2 * C.R + 1.500; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 2 * C.R - 1; x.stroke(); // the paper under it, with a frilly edge
    for (u = .06; u < n - 1; u += 7 / C.LINK[n]) { a = along(P, u); for (k = -1; k < 2; k += 2) dot(a[0] - Math.sin(a[2]) * k * (C.R - 1.500), a[1] + Math.cos(a[2]) * k * (C.R - 1.500), 2.600, '#fff'); }
    for (i = 0; i < d.full; i++) { a = along(P, (i + .5) / d.full * (n - 1)); l = Math.max(7, a[3] * (n - 1) / d.full - 1.300); x.save(); x.translate(a[0], a[1]); x.rotate(a[2]); if (lost[i]) { for (k = 0; k < 4; k++) dot((i * 7 + k * 5) % 9 - 4, (i * 5 + k * 7) % 17 - 8, 1.100, '#e0b469'); } else slice(l, i); x.restore(); }
    // which end is the front: a little flag
    a = along(P, 0); x.save(); x.translate(P[0][0] - Math.cos(a[2]) * (C.R - 1), P[0][1] - Math.sin(a[2]) * (C.R - 1)); bar(0, 0, 0, -22, 2.500, INK); x.beginPath(); x.moveTo(1, -22); x.quadraticCurveTo(9, -25 + Math.sin(now / 180) * 2, 17, -17); x.lineTo(1, -12); x.closePath(); x.fillStyle = GOLD; x.fill(); x.strokeStyle = INK; x.lineWidth = 1.800; x.stroke(); x.restore();
  }
  function heads(d, P, now) { // whose ants are whose
    var n = P.length, r = n < 4 ? 12.500 : n < 6 ? 11.500 : 10.500; P.forEach(function (p, j) { var k = d.K[j], me = k === ME, off = !here(k), hop = d.stage === 'home' ? Math.abs(Math.sin(now / 150 + j)) * 6 : 0; if (me) { if (!moved && live()) ring(p[0], p[1], r + 6 + (now / 45 % 16), 'rgba(255,201,60,' + (1 - now / 45 % 16 / 16) + ')', 3); dot(p[0], p[1] - hop, r + 4, INK); dot(p[0], p[1] - hop, r + 2.800, GOLD); } else dot(p[0], p[1] - hop, r + 1.200, INK); mug(k, p[0], p[1] - hop, r, off);
      if (sim.q < sim.F && d.hit) for (var i = 0; i < 3; i++) { var a = now / 170 + i * 2.094; x.save(); x.translate(p[0] + Math.cos(a) * (r + 7), p[1] - 4 + Math.sin(a) * (r + 2) * .55); x.fillStyle = GOLD; x.strokeStyle = INK; x.lineWidth = 1; x.beginPath(); for (var q = 0; q < 10; q++) x.lineTo(Math.sin(q * Math.PI / 5) * (q % 2 ? 2 : 4.500), -Math.cos(q * Math.PI / 5) * (q % 2 ? 2 : 4.500)); x.closePath(); x.fill(); x.stroke(); x.restore(); } }); // stars
  }
  function head(d) { // level, slices, cakes
    var a, i, left = d.full - (d.gone || []).length; x.fillStyle = 'rgba(11,52,58,.86)'; x.fillRect(0, 0, VW, TOPBAR); txt('Level ' + d.lv, 12, 32, 21, '#fff', 'left', VW * .23, 'Baloo');
    for (i = 0; i < 3; i++) { a = VW - 26 - (2 - i) * 25; x.globalAlpha = i < d.cakes ? 1 : .28; rr(a - 9, 15, 20, 20, 5); x.fillStyle = '#ffd98f'; x.fill(); rr(a - 9, 15, 20, 9, 4); x.fillStyle = '#ff8fb0'; x.fill(); dot(a + 1, 14, 3.500, '#e23b4e'); x.globalAlpha = 1; }
    if (!d.full) return; var l = VW * .27, r = VW - 92, w = (r - l) / d.full; for (i = 0; i < d.full; i++) { rr(l + i * w + .8, 11, w - 1.600, 15, Math.min(4, w / 3)); x.fillStyle = i < left ? '#ff8fb0' : 'rgba(255,255,255,.16)'; x.fill(); if (i < left) { x.fillStyle = '#ffd98f'; x.fillRect(l + i * w + 1.500, 20, w - 3, 4.500); } } a = l + d.need * w; x.fillStyle = GOLD; x.fillRect(a - 1.250, 7, 2.500, 23); x.beginPath(); x.moveTo(a - 5, 4); x.lineTo(a + 5, 4); x.lineTo(a, 11); x.fill(); // so much has to get home
    txt(left <= d.need ? 'No more bumps!' : 'Get home with at least ' + d.need, (l + r) / 2, 46, 12.500, left <= d.need ? '#ffb3c8' : '#fff', 'center', r - l + 26);
  }
  function hint(d, P, now) {
    if (st !== 'play' || d.hold) return ''; if (d.stage === 'home') return 'Hooray, the cake is home!'; if (d.stage === 'lost') return 'Oh no, too little cake left!'; if (d.stage !== 'walk') return ''; var i = mineI(), n = P.length, away = d.K.filter(function (k) { return !here(k); })[0];
    if (clock() < d.go - 2100 && !d.q) return 'This is where the cake has to go'; if (clock() < d.go) return i < 0 ? '' : i === 0 ? 'You lead the front, with the flag' : i === n - 1 ? 'You lead the back' : 'You lead a part in the middle'; if (sim.q < sim.F) return 'Bump! There goes a slice'; if (away) return of(away).name + ' is away. Anyone can lead their ants'; if (i < 0) return 'You’ll get ants of your own at the next level'; if (!moved) return 'Drag your thumb anywhere to lead your ants';
    if (tug && now - tug > 450) { var hi = C.LINK[n] * C.LOOSE[1] - 2, j = [i - 1, i + 1].filter(function (j) { return j >= 0 && j < n && hyp(P[j][0] - P[i][0], P[j][1] - P[i][1]) > hi; })[0]; if (j !== undefined) return 'It can’t stretch any more. Wait for ' + of(d.K[j]).name; } if (P[i][1] < C.HOME && P.some(function (p) { return p[1] > C.HOME; })) return 'You’re home. Make room for the others'; return '';
  }
  function draw(dt) { // everything, from the grass to the hint
    var d = D(), now = performance.now(), pn = Date.now(); x.setTransform(rt, 0, 0, rt, 0, 0); x.clearRect(0, 0, VW, VH); if (!d) return; if (!sim || !d.K) { head(d); return; } var H = C.LEVELS[d.lv - 1].H, P = shown = places(dt), n = P.length, i = mineI(), h = VH / z, t0 = TOPBAR / z, q = sim.q;
    // the screen follows the cake, and never loses my own part of it. Before a level starts it shows the anthill first, where everybody has to go
    var lo = 1e9, hi = -1e9; P.forEach(function (p) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }); var c = (lo + hi) / 2 - t0 - (h - t0) * .56; if (i >= 0) c = Math.max(P[i][1] - h * .84, Math.min(P[i][1] - t0 - h * .2, c)); c = Math.max(-t0 - 4, Math.min(H + 34 - h, c)); var early = d.stage === 'walk' && !d.q && clock() < d.go; if (early && clock() < d.go - 2100) c = -t0 - 4; if (h - t0 > H + 14) c = -t0 - (h - t0 - H) / 2; cam = was.cam === undefined ? c : cam + (c - cam) * (1 - Math.exp(-dt / (early ? .42 : .28))); was.cam = 1; var shake = d.hit && q - d.hit.q < 9 && q >= d.hit.q ? Math.sin(now / 13) * 3 : 0;
    x.save(); x.scale(z, z); x.translate((VW / z - C.W) / 2 + shake, -cam); var a = cam - 10, b = cam + h + 10, vis = function (o, c) { return Math.max(c[1], c[3]) + o[5] > a && Math.min(c[1], c[3]) - o[5] < b; }; blanket(d, H, a, b, now); if (a < 140) hill(d, now, d.stage === 'home');
    var f = live() ? Math.max(0, Math.min(1, (clock() + lead() - d.t0) / C.STEP - q)) : 0, Q = q + f; puddles(X.filter(function (o) { return o[0] === 'puddle'; }));
    X.forEach(function (o) { if (!o[6]) return; x.setLineDash([3, 8]); x.lineCap = 'round'; x.strokeStyle = 'rgba(39,52,59,.3)'; x.lineWidth = 2.500; x.beginPath(); if (o[0] === 'spin') x.arc(o[1], o[2], o[3] + o[5], 0, 7); else { x.moveTo(o[1], o[2]); x.lineTo(o[3], o[4]); } x.stroke(); x.setLineDash([]); }); // where things roll
    d.gone.forEach(function (g, j) { x.save(); x.translate(g[1] + (j * 37 % 11) - 5, g[2] + (j * 53 % 9) + 4); x.rotate(j * 1.7 + 1); x.globalAlpha = .92; slice(12, g[0]); x.restore(); for (var k = 0; k < 5; k++) dot(g[1] + (j * 31 + k * 17) % 33 - 16, g[2] + (j * 13 + k * 23) % 29 - 11, 1.500, '#d9a550'); });
    X.forEach(function (o, j) { if (o[0] === 'puddle') return; var c = C.at(o, Q); if (!vis(o, c)) return; var w = near[j] && pn - near[j] < 160 ? Math.sin(now / 17 + j) * 1.300 : 0; x.save(); x.translate(w, 0); if (ROUND[o[0]]) { egg(c[0] + 3, c[1] + 5, o[5], o[5] * .95, 'rgba(39,52,59,.18)'); x.translate(c[0], c[1]); ROUND[o[0]](o[5], o[6] ? (c[0] - o[1]) / o[5] : 0); } else { bar(c[0] + 2, c[1] + 5, c[2] + 2, c[3] + 5, 2 * o[5], 'rgba(39,52,59,.18)'); longOne(o, c); } x.restore(); });
    // where everybody's ants are headed
    var walks = P.map(function (p, j) { var t = sim.T[j]; if (!t || d.stage !== 'walk' || q < sim.F) return null; var u = t[0] - p[0], v = t[1] - p[1], l = hyp(u, v); if (l < 3) return null; x.setLineDash([1, 7]); bar(p[0], p[1], t[0], t[1], j === i ? 4 : 3, d.K[j] === ME ? '#fff' : col(d.K[j])); x.setLineDash([]); if (j === i) { dot(t[0], t[1], 7, INK); dot(t[0], t[1], 5.500, GOLD); } return [u, v]; });
    cakeOn(d, P, now, walks); heads(d, P, now); if (near.at && pn - near.at[2] < 160) for (var m = 0; m < 8; m++) { var g = m * Math.PI / 4 + .4, u = C.R + 3; bar(near.at[0] + Math.cos(g) * u, near.at[1] + Math.sin(g) * u, near.at[0] + Math.cos(g) * (u + 6), near.at[1] + Math.sin(g) * (u + 6), 2.500, GOLD); } if (DAY[day(d.lv)][3]) { x.fillStyle = DAY[day(d.lv)][3]; x.fillRect(-60, a, C.W + 120, h + 20); }
    crumbs = crumbs.filter(function (o) { o.t += dt; return o.t < o.l; }); crumbs.forEach(function (o) { var k = o.t / o.l; x.globalAlpha = 1 - k * k; dot(o.x + o.u * o.t, o.y + o.v * o.t + 90 * o.t * o.t, o.r, o.c); x.globalAlpha = 1; });
    points = points.filter(function (e) { return pn - e.t < 1700; }); points.forEach(function (e) { var a = (pn - e.t) / 1700, k = a % .5 * 2; x.globalAlpha = 1 - k; ring(e.x, e.y, 12 + 18 * k, col(e.k), 4); x.globalAlpha = Math.min(1, (1 - a) * 3); mug(e.k, e.x, e.y, 13); x.globalAlpha = 1; }); x.restore();
    P.forEach(function (p, j) { var y = (p[1] - cam) * z, px = (p[0] + (VW / z - C.W) / 2) * z; if (y > TOPBAR - 8 && y < VH + 8) return; var top = y < TOPBAR; y = top ? TOPBAR + 20 : VH - 74; dot(px, y, 15, INK); mug(d.K[j], px, y, 13.500, !here(d.K[j])); x.fillStyle = '#fff'; x.beginPath(); var s = top ? -1 : 1; x.moveTo(px - 6, y + s * 17); x.lineTo(px + 6, y + s * 17); x.lineTo(px, y + s * 24); x.fill(); }); // somebody the screen doesn't show
    head(d); var s = hint(d, P, pn); if (s) { x.font = '800 15.500px Nun, system-ui, sans-serif'; var w = Math.min(VW - 20, x.measureText(T(s)).width + 30); rr((VW - w) / 2, VH - 42, w, 32, 16); x.fillStyle = 'rgba(11,52,58,.88)'; x.fill(); txt(s, VW / 2, VH - 20.500, 15.500, '#fff', 'center', w - 22); }
  }
  // ---- what happens between two pictures
  function alive(d, P, dt) { // near misses, tugging, the drum
    var i = mineI(), pn = Date.now(), any = 0, t = i >= 0 && sim.T[i], n = P.length; for (var j = 0; j < n - 1; j++) for (var m = 0; m < 2; m++) { var r = C.room(X, sim.q, P[j][0], P[j][1], P[j + 1][0], P[j + 1][1], !!m); if (r[1] >= 0 && r[0] < C.TIP * .8) { if (!near[r[1]] || pn - near[r[1]] > 700) tone(1250, 0, .04, .035, 'sine'); near[r[1]] = pn; near.at = [P[j][0] + (P[j + 1][0] - P[j][0]) * r[2], P[j][1] + (P[j + 1][1] - P[j][1]) * r[2], pn]; } }
    sim.P.forEach(function (p, j) { var o = old[j]; if (o && hyp(p[0] - o[0], p[1] - o[1]) > .4) any++; }); var held = t && hyp(t[0] - sim.P[i][0], t[1] - sim.P[i][1]) > 8 && old[i] && hyp(sim.P[i][0] - old[i][0], sim.P[i][1] - old[i][1]) < .3; if (!held) tug = 0; else if (!tug) tug = pn;
    var b = Math.floor(clock() / 280); if (any && b !== beat && sim.q >= sim.F) { beat = b; var TUNE = [392, 0, 392, 440, 494, 0, 440, 0, 392, 0, 494, 0, 587, 0, 0, 0, 523, 0, 523, 494, 440, 0, 494, 0, 440, 392, 370, 0, 392, 0, 0, 0], f = TUNE[b % 32]; tone(b % 2 ? 130 : 98, 0, .05, .05, 'sine'); if (f && any > 1) tone(f, 0, .12, .035); } // the whole team walks: they whistle a march
  }
  function crash(d) { var h = d.hit; sfx('oops'); tone(140, 0, .18, .16, 'sine'); if (navigator.vibrate) try { navigator.vibrate(70); } catch (e) {} for (var i = 0; i < 26; i++) { var a = Math.random() * 6.3, v = 30 + Math.random() * 90; crumbs.push({ x: h.x, y: h.y, u: Math.cos(a) * v, v: Math.sin(a) * v - 40, r: 1.200 + Math.random() * 2.600, c: ['#ffd98f', '#ff8fb0', '#fff', '#e0b469'][i % 4], t: 0, l: .5 + Math.random() * .5 }); } }
  function size() { if (!cv) return; var e = cv.parentElement; rt = Math.min(3, devicePixelRatio || 1); VW = e.clientWidth; VH = e.clientHeight; z = Math.min(VW / C.W, 1.700); var w = Math.round(VW * rt), h = Math.round(VH * rt); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }

  // ---- words between the levels
  function pics() { // the rules in one picture
    if (I.how) return I.how; var c = document.createElement('canvas'), o = x, P = [[36, 74], [88, 92], [138, 62], [196, 58]]; c.width = 600; c.height = 300; x = c.getContext('2d'); x.scale(2.500, 2.500); rr(0, 0, 240, 120, 14); x.save(); x.clip(); x.translate(0, -160); blanket({ lv: 1 }, 700, 150, 290, 0); x.restore(); x.save(); x.translate(92, 34); ROUND.cup(22); x.restore(); x.save(); x.translate(166, 101); ROUND.berry(13); x.restore();
    var ds = sim; sim = { q: 1, F: 0, T: [] }; cakeOn({ lv: 1, gone: [[6, 0, 0]], full: 13 }, P, 400, [null, [1, .4], null, [1, -.2]]); sim = ds; P.forEach(function (p, i) { dot(p[0], p[1], 13.500, INK); dot(p[0], p[1], 12, ['#d3275f', '#1d63c4', '#1c8446', '#b85c00'][i]); dot(p[0], p[1], 8.500, '#fff'); }); x = o; return I.how = c.toDataURL();
  }
  var HOW = '<p>Bring the whole cake across the blanket to the <b>anthill</b> at the top.</p><p>Everyone leads the ants under <b>their own part</b> of the cake. Drag your thumb, and they follow. If only one of you walks, the cake stretches and stops.</p><p>Every bump knocks off <b>a slice</b>. Get home with enough cake to go on. You have <b>3 cakes</b> in all.</p>';
  function how() { return '<img class="ckp" alt="" src="' + pics() + '"><div class="hw">' + HOW + '</div>'; }
  function crewRow() { var d = D(); return '<div class="ckr">' + S.P.filter(function (p) { return p.on; }).map(function (p) { return '<span class="' + (d.ok[p.k] ? 'on' : '') + '">' + face(p) + '<i>✓</i></span>'; }).join('') + '</div>'; }
  function ready(t) { var d = D(), P = S.P.filter(function (p) { return p.on && !d.ok[p.k] && p.k !== ME; }); return crewRow() + '<button class="btn" data-r="ok"' + (d.ok[ME] ? ' disabled>' + (P.length === 1 ? 'Waiting for ' + esc(P[0].name) : 'Waiting for the others') : '>' + t) + '</button>'; }
  function cakes(n) { return n === 1 ? 'This is your last cake.' : 'You still have 2 cakes.'; }
  Games.cake = {
    name: 'Cake Parade', first: '1', how: 'Carry one long cake across the picnic blanket. Everyone leads the ants under their own part, so it takes all of you: 2 to 8 players.',
    wait: function (on) { return on.length < 2 ? 'Waiting for one more' : ''; },
    lobby: function () { var o = opt || '1'; return '<div class="lvs">' + [['1', 'Breakfast'], ['5', 'Lunch'], ['9', 'Supper']].map(function (a) { return '<button data-o="' + a[0] + '" class="' + (a[0] === o ? 'on' : '') + '">' + a[1] + '<small>Level ' + a[0] + '</small></button>'; }).join('') + '</div>'; },
    begin: function () {
      menu = ''; sim = base = null; logs = {}; drags = {}; E = []; was = {}; crumbs = []; points = []; moved = false; $('chips').style.display = 'none'; $('game').innerHTML = '<div id="cke"><canvas></canvas></div>'; cv = $('cke').firstChild; x = cv.getContext('2d');
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); img('/app/ants/cake.svg'); size();
    },
    resize: size,
    state: function (prev, again) {
      var d = D(), o = prev && prev.phase !== 'lobby' ? prev.D : null; if (!d.K) return; var fresh = was.n !== d.n; if (fresh) { was = { n: d.n }; X = C.things(d.lv, d.n0); sim = null; E = []; logs = {}; drags = {}; crumbs = []; near = {}; tug = 0; } if (st === 'done') menu = '';
      var bumped = !fresh && o && o.n === d.n && d.gone.length > o.gone.length; if (d.hold || d.stage !== 'walk') { logs = {}; drags = {}; } if (again && !fresh) sim = null; news({ q: d.q, P: d.P, T: d.T, F: d.F }); if (bumped || again) regrab(); if (bumped) { sim = copy(base); old = sim.P; crash(d); }
      if (d.stage === 'home' && o && o.n === d.n && o.stage === 'walk') { sfx('win'); confetti(); } if (d.stage === 'lost' && o && o.stage === 'walk') [392, 349, 311, 262].forEach(function (f, i) { tone(f, .25 + i * .2, .3, .1); }); if (d.stage === 'ready' && menu === 'how') menu = '';
      if (o && !again && d.stage === 'walk' && o.n === d.n) S.P.forEach(function (p) { var q = prev.P.filter(function (y) { return y.k === p.k; })[0]; if (q && q.on && !p.on && !d.hold && d.K.indexOf(p.k) >= 0) toast(p.name + ' is away', 2000); });
    },
    msg: function (m) { var d = D(); if (m.op === 'at' && d && d.n === m.n && d.stage === 'walk' && sim) { news({ q: m.q, P: m.P, T: m.T, F: base.F }); return; } if (m.op === 'point' && live() && typeof m.x === 'number' && typeof m.y === 'number') point(m.x, m.y, m.k); },
    chip: function () { return ''; }, score: function () { return ''; }, won: function () { return D().res && D().res.won; },
    frame: function (dt) {
      if (!cv || !D()) return; var d = D(), p = performance.now(); if (d.stage === 'walk' && !d.hold) count(d.go, 'Get ready'); else count(0); if (d.stage !== 'walk' && d.stage !== 'home' && d.stage !== 'lost' && p - last < 100) return; dt = Math.min(.1, (p - last) / 1000); last = p;
      if (sim && d.stage === 'walk' && !d.hold) { run(stepNow()); post(); } draw(dt); if (sim && live()) alive(d, shown, dt);
    },
    panel: function () {
      var d = D(), x1 = '<button class="btn pl" data-r="shut">Close</button>'; if (menu === 'set') return '<h2>Settings</h2><div class="pick"><button data-r="how"><span>How to play</span></button><button data-r="snd" role="switch" aria-checked="' + sound + '"><span>Sound effects</span><s class="' + (sound ? 'on' : '') + '"></s></button></div>' + x1;
      if (menu === 'how') return '<h2>How to play</h2>' + how() + '<button class="btn" data-r="shut">Got it</button>';
      if (d.hold) return '<h2>Waiting for a teammate</h2><p>The ants have put the cake down. Nobody can carry it alone.</p><button class="btn" data-r="invite">Send an invite</button><p style="margin:12px 0 0">Table code <span class="code" translate="no">' + N.room + '</span></p><button class="btn pl" data-r="quit">Back</button>';
      if (d.stage !== 'ready') return ''; if (d.why === 'new') return '<h2>How to play</h2>' + how() + ready('I’m ready');
      if (d.why === 'home') return '<h2>The cake is home!</h2><p>' + (d.got === d.full ? 'Not a single slice is missing.' : d.got + ' of ' + d.full + ' slices got there.') + '</p>' + ready('On to level ' + d.lv);
      if (d.why === 'nap') return '<h2>The ants fell asleep</h2><p>Nobody has moved for a while. The same level starts again, with a whole cake.</p>' + ready('I’m ready');
      return '<h2>Too many crumbs!</h2><p>' + cakes(d.cakes) + '</p>' + ready('Try again');
    },
    over: function (b) {
      if (menu) return this.panel(); var d = D(), r = d.res, n = r.cakes; return ant('ant') + '<h2>' + (r.won ? 'The parade is home!' : d.cakes < 1 ? 'No more cake' : 'The parade is over') + '</h2><p><span>' + (n < 1 ? 'No cake made it home this time.' : n === 1 ? 'You brought 1 cake home together.' : 'You brought ' + n + ' cakes home together.') + '</span>' + (n ? ' <span>' + r.slices + ' slices for the party!</span>' : '') + '</p><div class="wn">' + S.P.filter(function (p) { return p.in; }).map(function (p) { return face(p); }).join('') + '</div>' +
        (r.won ? '' : '<button class="btn" data-r="more"' + (S.P.filter(function (p) { return p.on; }).length < 2 ? ' disabled>Waiting for one more' : '>Try level ' + d.lv + ' again') + '</button>') + '<button class="btn' + (r.won ? '' : ' sec') + '" data-r="again">' + (r.won ? 'Play again' : 'Choose another level') + '</button>' + b;
    },
    gear: function () { if (st === 'lobby') return; menu = 'set'; panel(); }, shut: function () { menu = ''; panel(); },
    act: function (a) { if (a === 'ok') send({ op: 'ok', n: D().n }); else if (a === 'more') send({ op: 'more' }); else if (a === 'how') { menu = 'how'; panel(); } else if (a === 'snd') { flip(); panel(); } else if (a === 'shut') this.shut(); },
    dbg: function () { return { C: C, get sim() { return sim; }, get base() { return base; }, get shown() { return shown; }, get cam() { return cam; }, get z() { return z; }, get logs() { return logs; }, X: X, draw: draw, pics: pics, hint: function () { return hint(D(), shown, Date.now()); }, ROUND: ROUND, step: stepNow, mine: mineI }; }
  };
})();
