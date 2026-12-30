// Splash Brigade: everybody holds a few pipes, and together they lead the water from the hose to the pool. All of it is drawn on one canvas.
// The rules and the yards are on the server (server/src/splash.js); thru and run are the same here (a test compares them), to turn a pipe the right way round when it's laid
(function () {
  var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], TURNS = [2, 4, 1], STEP = 130, INK = '#27343b', GOLD = '#ffc93c', WET = '#2aa7e8';
  var cv, x, VW = 360, VH = 560, L = {}, sel = -1, drag = null, O = {}, points = [], menu = '', tick = 0, sang = 0, dirty = 1, was = {}, I = {}, last = 0;
  // the time of day: wall, its lines, two kinds of paving, the lawn
  var DAY = [['#9ad7e0', '#83c6d1', '#fffaf0', '#f6ebd0', '#93cf83'], ['#ffd27a', '#f2bd58', '#fffbee', '#f8eac4', '#a9d463'], ['#8d84cf', '#7a70bf', '#fff3e6', '#f1dfd0', '#63a888']];
  function D() { return S.D; }
  function thru(t, r, s) { return t === 2 ? (s + 2) % 4 : t === 0 ? (s % 2 === r ? (s + 2) % 4 : -1) : s === r ? (r + 1) % 4 : s === (r + 1) % 4 ? r : -1; }
  function run(d, Z) {
    var at = {}, u = d.a, v = 0, s = 0, path = []; Z.forEach(function (z) { if (z.at >= 0) at[z.at] = z; });
    for (;;) { if (v === d.H && u === d.b && s === 0) return { path: path, ok: true, at: -1 }; if (u < 0 || v < 0 || u >= d.W || v >= d.H) return { path: path, ok: false, at: -1 }; var c = v * d.W + u, z = at[c], o = z ? thru(z.t, z.r, s) : -1; if (o < 0) return { path: path, ok: false, at: c, side: s }; path.push([c, s, o]); u += DX[o]; v += DY[o]; s = (o + 2) % 4; }
  }
  // the pipes as this phone shows them: what I just did counts at once, until the table answers
  function Zs() { var now = Date.now(); return D().Z.map(function (z, i) { var o = O[i]; if (o && o.until < now) { delete O[i]; o = null; dirty = 1; } return o ? { t: z.t, k: z.k, at: o.at, r: o.r } : z; }); }
  function here(k) { return S.P.some(function (p) { return p.k === k && p.on; }); }
  function may(z) { return z.k === ME || !here(z.k); }
  function live() { return st === 'play' && D().stage === 'lay' && !D().hold; }
  function on() { return live() && clock() >= D().t0 && clock() < D().end; }
  function put1(i, at, r) { O[i] = { at: at, r: r, until: Date.now() + 900 }; dirty = 1; }
  // which way round fits best here: joined to the water first, then to other pipes, not against a wall
  function fit(t, c, i) {
    var d = D(), Z = Zs().filter(function (z, j) { return j !== i; }), f = run(d, Z), u = c % d.W, v = c / d.W | 0, best = 0, top = -99;
    for (var r = 0; r < TURNS[t]; r++) {
      var n = 0; for (var s = 0; s < 4; s++) if (thru(t, r, s) >= 0) {
        var a = u + DX[s], b = v + DY[s], e = b * d.W + a, q = 0; if (f.at === c && f.side === s) q = 9; else if (v === 0 && s === 0) q = u === d.a ? 3 : -3; else if (v === d.H - 1 && s === 2) q = u === d.b ? 3 : -3; else if (a < 0 || a >= d.W || d.X[e] !== undefined) q = -3;
        else { var z = Z.filter(function (y) { return y.at === e; })[0]; q = z ? thru(z.t, z.r, (s + 2) % 4) >= 0 ? 3 : -2 : Math.abs(a - d.b) + d.H - b < Math.abs(u - d.b) + d.H - v ? .2 : 0; } n += q;
      } if (n > top) { top = n; best = r; }
    } return best;
  }
  function lay(i, c) { var z = D().Z[i], r = fit(z.t, c, i); put1(i, c, r); sel = -1; send({ op: 'put', i: i, at: c, r: r, n: D().n }); tone(392, 0, .08, .11); tone(523, .05, .09, .08); }
  function turn(i) { var z = Zs()[i], r = (z.r + 1) % TURNS[z.t]; if (TURNS[z.t] < 2) return; put1(i, z.at, r); send({ op: 'turn', i: i, r: r, n: D().n }); tone(620, 0, .05, .07); }
  function back(i) { put1(i, -1, Zs()[i].r); send({ op: 'back', i: i, n: D().n }); tone(330, 0, .08, .08); }
  function point(c, k) { var now = Date.now(); if (!k) { if (points.some(function (p) { return p.k === ME && now - p.t < 350; })) return; send({ op: 'point', at: c, n: D().n }); } points.push({ c: c, k: k || ME, t: now }); tone(k ? 880 : 740, 0, .07, .05, 'sine'); }

  // ---- where everything goes
  function size() {
    if (!cv) return; var e = cv.parentElement, q = Math.min(3, devicePixelRatio || 1); VW = e.clientWidth; VH = e.clientHeight; if (cv.width !== Math.round(VW * q) || cv.height !== Math.round(VH * q)) { cv.width = Math.round(VW * q); cv.height = Math.round(VH * q); } x.setTransform(q, 0, 0, q, 0, 0); plot();
  }
  function plot() {
    dirty = 1; var d = D(); L = { slots: [], crew: [] }; if (!d || !d.Z) return; var m = 10, K = [], my = []; d.Z.forEach(function (z, i) { if (z.k === ME) my.push(i); else if (K.indexOf(z.k) < 0) K.push(z.k); });
    var per = K.length < 4 ? K.length : Math.ceil(K.length / 2), rows = K.length < 4 ? 1 : 2, w = (VW - 2 * m - 6 * (per - 1)) / per, y = 50, h = VH < 560 ? 30 : 34;
    K.forEach(function (k, j) { var row = j / per | 0, inRow = Math.min(per, K.length - row * per), x0 = m + (j % per) * (w + 6) + (per - inRow) * (w + 6) / 2, P = []; d.Z.forEach(function (z, i) { if (z.k === k) P.push(i); }); var s = Math.min(26, (w - 40) / P.length - 1); L.crew.push({ k: k, x: x0, y: y + row * (h + 5), w: w, h: h, s: s, P: P }); });
    var n = my.length, s = n ? Math.min(66, Math.max(52, VH * .1), (VW - 2 * m - 6 * (n - 1)) / n) : 0, sy = VH - s - 7, sx = (VW - n * s - 6 * (n - 1)) / 2; my.forEach(function (i, j) { L.slots.push({ i: i, x: sx + j * (s + 6), y: sy, s: s }); });
    L.hint = sy - 13; var top = y + rows * (h + 5) + 3, bot = sy - 27, c = Math.floor(Math.min((VW - 2 * m - 6) / d.W, (bot - top) / (d.H + 2.02), 84)); L.c = c; L.w = c * d.W; L.x = Math.round((VW - L.w) / 2); L.top = Math.round(top + (bot - top - c * (d.H + 2.02)) / 2); L.y = Math.round(L.top + c * .88);
  }
  function cellAt(px, py) { var d = D(), u = Math.floor((px - L.x) / L.c), v = Math.floor((py - L.y) / L.c); return u >= 0 && v >= 0 && u < d.W && v < d.H ? v * d.W + u : -1; }
  function mid(c) { return [L.x + (c % D().W + .5) * L.c, L.y + ((c / D().W | 0) + .5) * L.c]; }

  // ---- fingers: tap a pipe, then a square. Or drag it there
  function down(e) {
    e.preventDefault(); if (!on()) return; try { cv.setPointerCapture(e.pointerId); } catch (q) {} var b = cv.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top, Z = Zs(), i = -1, c; dirty = 1;
    L.slots.forEach(function (s) { if (px >= s.x - 3 && px < s.x + s.s + 3 && py >= s.y - 5) i = s.i; }); L.crew.forEach(function (w) { if (!here(w.k) && py >= w.y - 2 && py < w.y + w.h + 2) w.P.forEach(function (j, n) { var a = w.x + 36 + n * (w.s + 1); if (px >= a && px < a + w.s + 1) i = j; }); });
    if (i >= 0) { if (Z[i].at >= 0) return back(i); drag = { i: i, x: px, y: py, x0: px, y0: py, was: sel === i, id: e.pointerId, up: e.pointerType === 'touch' }; sel = i; tone(560, 0, .05, .06); return; }
    c = cellAt(px, py); if (c < 0) { sel = -1; return; } Z.forEach(function (z, j) { if (z.at === c) i = j; });
    if (i >= 0 && may(Z[i])) { drag = { i: i, c: c, x: px, y: py, x0: px, y0: py, id: e.pointerId, up: e.pointerType === 'touch' }; return; } if (i < 0 && D().X[c] === undefined && sel >= 0) return lay(sel, c); if (sel >= 0) return tone(180, 0, .12, .05, 'square'); point(c);
  }
  function move(e) { if (!drag || e.pointerId !== drag.id) return; var b = cv.getBoundingClientRect(); drag.x = e.clientX - b.left; drag.y = e.clientY - b.top; if (Math.abs(drag.x - drag.x0) + Math.abs(drag.y - drag.y0) > 10) drag.mv = true; dirty = 1; }
  function aim() { return drag && drag.mv ? cellAt(drag.x, drag.y - (drag.up ? L.c * .55 : 0)) : -1; }
  function free(c, i) { return c >= 0 && D().X[c] === undefined && !Zs().some(function (z, j) { return j !== i && z.at === c; }); }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return; var g = drag, c = aim(); drag = null; dirty = 1; if (!on() || e.type === 'pointercancel') return;
    if (!g.mv) { if (g.c !== undefined) turn(g.i); else if (g.was) sel = -1; return; } sel = -1; if (c === g.c) return; if (free(c, g.i)) lay(g.i, c); else if (g.c !== undefined && c < 0) back(g.i);
  }

  // ---- drawing
  function rr(a, b, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); }
  function dot(a, b, r, c) { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  function egg(a, b, r, q, c, t) { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, q, t || 0, 0, 7); x.fill(); }
  function txt(t, a, b, px, c, al, w, f) { t = T(t); x.direction = I18N.lang === 'ar' ? 'rtl' : 'ltr'; x.textAlign = al || 'center'; do x.font = '800 ' + px + 'px ' + (f || 'Nun') + ', system-ui, sans-serif'; while (w && x.measureText(t).width > w && (px -= .5) > 9); x.fillStyle = c; x.fillText(t, a, b); return x.measureText(t).width; }
  function img(n) { if (!I[n]) { I[n] = new Image(); I[n].onload = function () { dirty = 1; }; I[n].src = n; } return I[n]; }
  function end(s, q) { return [DX[s] * q, DY[s] * q]; }
  function track(s, o, q) { var a = end(s, q), b = end(o, q); x.beginPath(); x.moveTo(a[0], a[1]); if ((s + 2) % 4 === o) x.lineTo(b[0], b[1]); else { x.arcTo(0, 0, b[0], b[1], q * .62); x.lineTo(b[0], b[1]); } } // from one side of a square to another
  function long(s, o, q) { return (s + 2) % 4 === o ? 2 * q : q * (.76 + .62 * Math.PI / 2); }
  function tube(s, o, z, c, ends) { // a stretch of pipe, z: the size of its square
    var q = z / 2, w = z * .36; x.lineCap = 'butt'; x.lineJoin = 'round'; track(s, o, q); x.strokeStyle = INK; x.lineWidth = w + Math.max(2.4, z * .07); x.stroke(); track(s, o, q); x.strokeStyle = c; x.lineWidth = w; x.stroke();
    x.save(); x.translate(-z * .06, -z * .06); track(s, o, q - z * .1); x.strokeStyle = 'rgba(255,255,255,.38)'; x.lineWidth = z * .06; x.lineCap = 'round'; x.stroke(); x.restore();
    if (ends !== 0) [s, o].forEach(function (e) { x.save(); x.rotate(e * Math.PI / 2); rr(-z * .25, -q + z * .012, z * .5, z * .13, z * .03); x.fillStyle = GOLD; x.fill(); x.strokeStyle = INK; x.lineWidth = Math.max(1.2, z * .035); x.stroke(); x.restore(); });
  }
  function water(s, o, z, part, c, w) { x.save(); x.lineCap = 'butt'; track(s, o, z / 2); if (part < 1) x.setLineDash([long(s, o, z / 2) * part, z * 4]); x.strokeStyle = c; x.lineWidth = z * w; x.stroke(); x.restore(); }
  function pipe(t, r, a, b, z, c, W) { // W: {side it comes in: how far it is through, 0 to 1}, or none
    x.save(); x.translate(a, b); var wet = function (s, o) { var e = W && (W[s] !== undefined ? s : W[o] !== undefined ? o : -1); if (W && e >= 0) water(e, e === s ? o : s, z, W[e], W.dry ? 'rgba(255,255,255,.75)' : WET, W.dry ? .07 : .19); };
    if (t === 2) { tube(3, 1, z, c); wet(3, 1); tube(0, 2, z, c); wet(0, 2); } else { var s = r, o = t ? (r + 1) % 4 : r + 2; tube(s, o, z, c); wet(s, o); } x.restore();
  }
  function card(t, a, b, z, c) { var q = t === 1 ? z * .15 : 0; pipe(t, t ? 0 : 1, a - q, b + q, z, c); } // a pipe on its own, in the middle
  function icon(t) { // a pipe as a picture, for the rules
    var k = 'i' + t; if (!I[k]) { var c = document.createElement('canvas'), o = x; c.width = c.height = 120; x = c.getContext('2d'); card(t, 60, 60, 104, ['#d3275f', '#1d63c4', '#1c8446'][t]); x = o; I[k] = c.toDataURL(); } return I[k];
  }
  // what stands around in the yard, in a square of size z around the middle
  var THING = [
    function (z) { egg(0, z * .3, z * .36, z * .08, 'rgba(39,52,59,.16)'); [[-.19, .08, .2], [.19, .1, .2], [0, -.1, .25], [0, .14, .22]].forEach(function (o) { dot(o[0] * z, o[1] * z, o[2] * z + z * .03, '#1d5c38'); }); [[-.19, .08, .2], [.19, .1, .2], [0, -.1, .25], [0, .14, .22]].forEach(function (o) { dot(o[0] * z, o[1] * z, o[2] * z, '#3f9b58'); }); [[-.2, .02], [.06, -.17], [.22, .12], [-.02, .15]].forEach(function (o, i) { dot(o[0] * z, o[1] * z, z * .065, i % 2 ? '#fff' : '#ff8fb0'); dot(o[0] * z, o[1] * z, z * .026, GOLD); }); }, // a flowering bush
    function (z) { egg(0, z * .28, z * .4, z * .09, 'rgba(39,52,59,.16)'); x.lineWidth = z * .035; x.strokeStyle = INK; x.lineJoin = 'round'; [['#a9b6bd', [[-.36, .27], [-.33, .02], [-.12, -.2], [.12, -.13], [.2, .27]]], ['#c9d3d8', [[.02, .27], [.06, .06], [.22, -.02], [.36, .1], [.38, .27]]]].forEach(function (s) { x.beginPath(); s[1].forEach(function (p) { x.lineTo(p[0] * z, p[1] * z); }); x.closePath(); x.fillStyle = s[0]; x.fill(); x.stroke(); }); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineCap = 'round'; x.beginPath(); x.moveTo(-.22 * z, 0); x.lineTo(-.1 * z, -.1 * z); x.stroke(); }, // stones
    function (z) { x.strokeStyle = '#2f7d46'; x.lineWidth = z * .06; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, z * .2); x.lineTo(0, -z * .1); x.stroke(); for (var i = 0; i < 12; i++) { x.save(); x.translate(0, -z * .13); x.rotate(i * Math.PI / 6); egg(0, -z * .17, z * .052, z * .1, i % 2 ? '#ffb01f' : GOLD); x.restore(); } dot(0, -z * .13, z * .115, '#7a4a21'); dot(-z * .04, -z * .15, z * .018, INK); dot(z * .04, -z * .15, z * .018, INK); x.strokeStyle = INK; x.lineWidth = z * .02; x.beginPath(); x.arc(0, -z * .125, z * .04, .4, 2.74); x.stroke(); x.beginPath(); x.moveTo(-.2 * z, .12 * z); x.lineTo(.2 * z, .12 * z); x.lineTo(.14 * z, .37 * z); x.lineTo(-.14 * z, .37 * z); x.closePath(); x.fillStyle = '#e2723b'; x.fill(); x.lineWidth = z * .035; x.lineJoin = 'round'; x.stroke(); }, // a sunflower in a pot
    function (z) { egg(0, z * .31, z * .28, z * .07, 'rgba(39,52,59,.16)'); var C = ['#d62e67', '#fff', GOLD, '#fff', '#1d63c4', '#fff']; C.forEach(function (c, i) { x.beginPath(); x.moveTo(z * .06, -z * .08); x.arc(0, 0, z * .32, i * Math.PI / 3, (i + 1) * Math.PI / 3); x.closePath(); x.fillStyle = c; x.fill(); }); x.strokeStyle = INK; x.lineWidth = z * .035; x.beginPath(); x.arc(0, 0, z * .32, 0, 7); x.stroke(); dot(z * .06, -z * .08, z * .05, '#fff'); }, // a beach ball
    function (z) { egg(0, z * .3, z * .36, z * .07, 'rgba(39,52,59,.16)'); x.strokeStyle = INK; x.lineWidth = z * .035; x.beginPath(); x.arc(0, -z * .02, z * .22, Math.PI, 0); x.lineWidth = z * .1; x.stroke(); x.strokeStyle = '#c98a45'; x.lineWidth = z * .05; x.stroke(); rr(-z * .33, -z * .04, z * .66, z * .34, z * .06); x.fillStyle = '#d99c55'; x.fill(); x.strokeStyle = 'rgba(122,74,33,.45)'; x.lineWidth = z * .025; for (var i = 0; i < 5; i++) { x.beginPath(); x.moveTo((-.22 + i * .11) * z, z * .06); x.lineTo((-.22 + i * .11) * z, z * .28); x.stroke(); } rr(-z * .33, -z * .04, z * .66, z * .34, z * .06); x.strokeStyle = INK; x.lineWidth = z * .035; x.stroke(); x.save(); rr(-z * .33, -z * .04, z * .66, z * .15, z * .04); x.clip(); for (i = 0; i < 8; i++) for (var j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#d62e67'; x.fillRect((-.33 + i * .083) * z, (-.04 + j * .075) * z, z * .085, z * .077); } x.restore(); rr(-z * .33, -z * .04, z * .66, z * .15, z * .04); x.stroke(); }, // a picnic basket
    function (z) { egg(0, z * .33, z * .26, z * .06, 'rgba(39,52,59,.16)'); x.lineWidth = z * .035; x.strokeStyle = INK; x.lineJoin = 'round'; rr(-z * .19, z * .06, z * .38, z * .27, z * .09); x.fillStyle = '#1d63c4'; x.fill(); x.stroke(); dot(0, z * .0, z * .16, '#ffd9b5'); x.beginPath(); x.arc(0, 0, z * .16, 0, 7); x.stroke(); x.beginPath(); x.moveTo(-z * .17, z * .03); x.quadraticCurveTo(-z * .17, z * .27, 0, z * .29); x.quadraticCurveTo(z * .17, z * .27, z * .17, z * .03); x.quadraticCurveTo(0, z * .12, -z * .17, z * .03); x.fillStyle = '#fff'; x.fill(); x.stroke(); x.beginPath(); x.moveTo(-z * .21, -z * .05); x.quadraticCurveTo(-z * .08, -z * .15, z * .05, -z * .4); x.quadraticCurveTo(z * .15, -z * .18, z * .21, -z * .05); x.quadraticCurveTo(0, -z * .12, -z * .21, -z * .05); x.fillStyle = '#d62e67'; x.fill(); x.stroke(); dot(-z * .06, z * .0, z * .02, INK); dot(z * .06, z * .0, z * .02, INK); dot(0, z * .05, z * .034, '#f49a7a'); } // the gnome
  ];
  function hose(a, z, open, shake) { // the garden hose on the wall, its end hanging over the first square
    var b = L.y, h = z * .88; x.save(); x.translate(a + (shake ? Math.sin(Date.now() / 28) * z * .025 : 0), b - h); x.lineJoin = 'round'; x.strokeStyle = INK;
    x.save(); x.translate(0, h - z * .27); x.lineCap = 'butt'; x.lineWidth = z * .33; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, z * .27); x.stroke(); x.strokeStyle = '#2f9b63'; x.lineWidth = z * .26; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = z * .05; x.beginPath(); x.moveTo(-z * .06, 0); x.lineTo(-z * .06, z * .27); x.stroke(); x.restore();
    rr(-z * .2, h * .3, z * .4, z * .42, z * .1); x.fillStyle = '#c3ccd1'; x.fill(); x.strokeStyle = INK; x.lineWidth = Math.max(1.6, z * .04); x.stroke(); rr(-z * .24, h * .69, z * .48, z * .11, z * .03); x.fillStyle = GOLD; x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,.6)'; rr(-z * .13, h * .36, z * .07, z * .24, z * .03); x.fill();
    x.save(); x.translate(0, h * .27); x.rotate(open * Math.PI); for (var i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2 + .4); egg(0, -z * .13, z * .075, z * .1, INK); egg(0, -z * .13, z * .05, z * .072, '#d62e67'); x.restore(); } dot(0, 0, z * .085, INK); dot(0, 0, z * .055, '#ff7fa6'); x.restore(); x.restore();
  }
  function pool(a, z, full, now, cheer) { // full: 0 to 1
    var y = L.y + z * D().H, b = y + z * .66, rx = Math.min(z * 1.05, 78), ry = z * .4, i, n = 14, a0 = a, k; a = Math.max(L.x + rx, Math.min(L.x + L.w - rx, a)); k = a0 > a ? -1 : 1; x.save(); x.lineCap = 'butt'; var inlet = function () { x.save(); x.beginPath(); x.rect(a0 - z / 2, y, z, z); x.clip(); x.translate(a0, y); tube(0, 2, z * .9, '#c3ccd1', 0); rr(-z * .24, z * .25, z * .48, z * .12, z * .03); x.fillStyle = GOLD; x.fill(); x.strokeStyle = INK; x.lineWidth = Math.max(1.4, z * .035); x.stroke(); x.restore(); };
    egg(a, b + ry * .32, rx * 1.04, ry * .98, 'rgba(39,52,59,.2)'); egg(a, b, rx + z * .03, ry + z * .03, INK); for (i = 0; i < n; i++) { x.beginPath(); x.moveTo(a, b); x.ellipse(a, b, rx, ry, 0, i * Math.PI * 2 / n, (i + 1) * Math.PI * 2 / n); x.closePath(); x.fillStyle = i % 2 ? '#fff' : ['#d62e67', GOLD][i / 2 % 2 | 0]; x.fill(); } egg(a, b - z * .02, rx * .8, ry * .74, INK); egg(a, b - z * .02, rx * .77, ry * .7, '#e9dfca');
    if (full > 0) { x.save(); x.beginPath(); x.ellipse(a, b - z * .02, rx * .77, ry * .7, 0, 0, 7); x.clip(); egg(a, b + ry * .12 * (1 - full), rx * .78 * (.35 + .65 * full), ry * .72 * (.35 + .65 * full), WET); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = z * .035; for (i = -1; i < 2; i++) { x.beginPath(); for (var q = -8; q <= 8; q++) x.lineTo(a + q * rx * .06 + i * rx * .2, b + i * ry * .3 + Math.sin(q * .9 + now / 240 + i) * z * .025); x.stroke(); } x.restore(); }
    var ant = img('/app/ants/splash.svg'), hop = cheer ? Math.abs(Math.sin(now / 170)) * z * .16 : 0, w = z * .98; inlet(); if (ant.complete && ant.naturalWidth) { x.save(); x.beginPath(); x.rect(a - 2 * w, b - z * 1.4 - hop, 4 * w, z * 1.4 + hop + ry * .34); x.clip(); x.drawImage(ant, a + k * rx * .43 - w / 2, b - w * .84 - hop + z * .1, w, w); x.restore(); } x.restore();
  }
  function drops(a, b, z, t, n, dir) { // water flying, t: seconds since it began
    for (var i = 0; i < n; i++) { var p = (t * 1.5 + i / n) % 1, w = i * 2.399, ux = Math.cos(w) * .5 + DX[dir] * .55, uy = Math.sin(w) * .4 + DY[dir] * .4 - .5, r = z * 1.5 * p; x.globalAlpha = 1 - p * p; egg(a + ux * r, b + uy * r + z * 1.3 * p * p, z * .06 * (1.3 - p), z * .08 * (1.3 - p), i % 3 ? WET : '#9adcff'); } x.globalAlpha = 1;
  }
  function clockText(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return (s / 60 | 0) + ':' + ('0' + s % 60).slice(-2); }
  function head(d, now) {
    var ms = d.stage === 'lay' ? d.hold ? d.left : d.end - Math.max(now, d.t0) : d.stage === 'flow' && d.flow.ok ? d.spare * 1000 : 0, hot = d.stage === 'lay' && ms < 10500, i, a = VW / 2;
    txt('Level ' + d.lv, 12, 27, 23, '#fff', 'left', VW / 2 - 70, 'Baloo'); x.save(); if (hot && now > d.t0) { var k = 1 + .06 * (1 - (ms % 1000) / 1000); x.translate(a, 20); x.scale(k, k); x.translate(-a, -20); } rr(a - 46, 3, 92, 34, 17); x.fillStyle = hot ? '#d62e67' : '#fff8e9'; x.fill(); egg(a - 28, 22, 6.5, 7.5, hot ? '#fff' : WET); x.beginPath(); x.moveTo(a - 34, 20); x.lineTo(a - 28, 9); x.lineTo(a - 22, 20); x.fill(); txt(clockText(ms), a - 14, 28, 23, hot ? '#fff' : INK, 'left', 0, 'Baloo'); x.restore();
    for (i = 0; i < 3; i++) { var u = VW - 34 - (2 - i) * 29, dry = i < d.towels; x.globalAlpha = dry ? 1 : .35; rr(u, 6, 24, 28, 5); x.fillStyle = dry ? '#fff8e9' : 'rgba(255,255,255,.35)'; x.fill(); x.fillStyle = dry ? '#d62e67' : '#fff'; x.fillRect(u, 12, 24, 4); x.fillRect(u, 24, 24, 4); x.globalAlpha = 1; } // dry towels, folded
    var full = VW - 24, part = d.stage === 'lay' ? Math.max(0, Math.min(1, ms / (d.secs * 1000))) : 0; rr(12, 42, full, 4, 2); x.fillStyle = 'rgba(0,0,0,.2)'; x.fill(); if (part > 0) { rr(I18N.lang === 'ar' ? 12 + full * (1 - part) : 12, 42, full * part, 4, 2); x.fillStyle = hot ? '#ff8fb0' : GOLD; x.fill(); }
  }
  function crew(d, Z) { // the others: who holds what
    L.crew.forEach(function (w) {
      var p = of(w.k), away = !here(w.k), i = im(p.a); rr(w.x, w.y, w.w, w.h, 17); x.fillStyle = 'rgba(0,0,0,.18)'; x.fill(); if (away && live() && w.P.some(function (j) { return Z[j].at < 0; })) { x.strokeStyle = GOLD; x.lineWidth = 2.5; x.stroke(); }
      x.globalAlpha = away ? .5 : 1; dot(w.x + 17, w.y + w.h / 2, w.h / 2 - 2, col(w.k)); if (i.complete && i.naturalWidth) { var q = w.h / 2 - 4.5; x.save(); x.beginPath(); x.arc(w.x + 17, w.y + w.h / 2, q, 0, 7); x.clip(); x.drawImage(i, w.x + 17 - q, w.y + w.h / 2 - q, 2 * q, 2 * q); x.restore(); } x.globalAlpha = 1;
      w.P.forEach(function (j, n) { var z = Z[j], a = w.x + 36 + n * (w.s + 1), b = w.y + (w.h - w.s) / 2; if (z.at >= 0) { dot(a + w.s / 2, b + w.s / 2, 2.2, 'rgba(255,255,255,.4)'); return; } rr(a, b, w.s, w.s, w.s * .24); x.fillStyle = sel === j ? GOLD : '#fff8e9'; x.fill(); card(z.t, a + w.s / 2, b + w.s / 2, w.s * .82, col(w.k)); });
    });
  }
  function hand(d, Z) {
    L.slots.forEach(function (s) {
      var z = Z[s.i], m = s.s / 2, up = sel === s.i ? 6 : 0; if (z.at >= 0) { rr(s.x + 1, s.y + 1, s.s - 2, s.s - 2, 14); x.fillStyle = 'rgba(255,255,255,.12)'; x.fill(); x.setLineDash([5, 5]); x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 1.5; x.stroke(); x.setLineDash([]); if (live()) { x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(s.x + m - 7, s.y + m - 9); x.lineTo(s.x + m - 13, s.y + m - 3); x.lineTo(s.x + m - 7, s.y + m + 3); x.moveTo(s.x + m - 12, s.y + m - 3); x.lineTo(s.x + m + 5, s.y + m - 3); x.arc(s.x + m + 5, s.y + m + 3.5, 6.5, -Math.PI / 2, Math.PI / 2); x.lineTo(s.x + m - 3, s.y + m + 10); x.stroke(); } return; }
      rr(s.x, s.y + 4, s.s, s.s, 15); x.fillStyle = 'rgba(0,0,0,.22)'; x.fill(); if (up) { rr(s.x - 3.5, s.y - up - 3.5, s.s + 7, s.s + 7, 18); x.fillStyle = GOLD; x.fill(); } rr(s.x, s.y - up, s.s, s.s, 15); x.fillStyle = '#fff8e9'; x.fill(); if (!(drag && drag.mv && drag.i === s.i)) card(z.t, s.x + m, s.y + m - up, s.s * .76, col(ME));
    });
  }
  function hint(d, Z) {
    if (st !== 'play' || d.hold) return ''; if (d.stage === 'flow') return d.flow.ok ? 'Here comes the water!' : clock() < d.flow.t + d.flow.path.length * STEP ? 'Time’s up! The water is on' : 'Water everywhere!'; if (d.stage !== 'lay') return ''; var my = Z.filter(function (z) { return z.k === ME; }), away = Z.filter(function (z) { return z.at < 0 && !here(z.k); })[0];
    if (sel >= 0) return 'Now tap a square'; if (away) return of(away.k).name + ' is away. Anyone can use their pipes'; if (!my.length) return 'You’ll get pipes at the next level'; if (my.every(function (z) { return z.at >= 0; })) return 'Tap a pipe to turn it, or a square to point at it'; return my.some(function (z) { return z.at >= 0; }) ? 'Tap a pipe to turn it' : 'Tap one of your pipes, then a square';
  }
  function draw(now) {
    x.clearRect(0, 0, VW, VH); var d = D(); if (!d || !d.Z || !L.c) return; var Z = Zs(), z = L.c, C = DAY[Math.min(2, (d.lv - 1) / 5 | 0)], bw = L.w, by = L.y, u, v, i, f = d.flow, fl = d.stage === 'flow' ? f : null, wash = !fl && f && d.stage !== 'lay' ? f : fl, q = wash ? fl ? (now - f.t) / STEP : 1e6 : -1, len = wash ? wash.path.length : 0, m = 7;
    head(d, now); crew(d, Z);
    // the yard: the wall of the house, paving, the lawn with the pool
    x.save(); rr(L.x - m, L.top - 2, bw + 2 * m, z * (d.H + 2.02) + 4, 20); x.save(); x.clip(); x.fillStyle = C[4]; x.fillRect(L.x - m, L.top - 2, bw + 2 * m, z * (d.H + 3)); x.fillStyle = C[0]; x.fillRect(L.x - m, L.top - 2, bw + 2 * m, by - L.top + 2); x.fillStyle = C[1]; for (v = L.top + 6; v < by - 3; v += Math.max(7, z * .19)) x.fillRect(L.x - m, v, bw + 2 * m, 2);
    for (u = 0; u < d.W; u++) if (Math.abs(u - d.a) > 1 && (u - d.a) % 2 === 0) { var wx = L.x + (u + .5) * z, wy = L.top + z * .13; rr(wx - z * .25, wy, z * .5, z * .52, z * .06); x.fillStyle = '#fff'; x.fill(); x.fillStyle = d.lv > 10 ? '#ffe08a' : '#d9f1f7'; x.fillRect(wx - z * .19, wy + z * .06, z * .17, z * .4); x.fillRect(wx + z * .02, wy + z * .06, z * .17, z * .4); for (i = -1; i < 2; i++) dot(wx + i * z * .15, wy + z * .53, z * .075, ['#ff8fb0', GOLD, '#ff8fb0'][i + 1]); }
    x.fillStyle = C[2]; x.fillRect(L.x - m, by, bw + 2 * m, z * d.H); x.fillStyle = C[3]; for (v = 0; v < d.H; v++) for (u = 0; u < d.W; u++) if ((u + v) % 2) x.fillRect(L.x + u * z, by + v * z, z, z); x.fillStyle = 'rgba(39,52,59,.13)'; x.fillRect(L.x - m, by, bw + 2 * m, 4); x.fillStyle = 'rgba(255,255,255,.35)'; for (u = 0; u < 9; u++) { x.beginPath(); var gx = L.x + (u * 37 % 100) / 100 * bw, gy = by + z * (d.H + .25 + (u * 53 % 70) / 100); x.moveTo(gx, gy); x.lineTo(gx + 2.5, gy - 6); x.lineTo(gx + 5, gy); x.fill(); } x.restore(); x.restore();
    if (wash && !wash.ok && q > len) { var P = len ? mid(wash.path[len - 1][0]) : [L.x + (d.a + .5) * z, by], o = len ? wash.path[len - 1][2] : 2, g = fl ? Math.min(1, (q - len) * STEP / 1500) : 1; if (len) { P[0] += DX[o] * z / 2; P[1] += DY[o] * z / 2; } x.save(); rr(L.x - m, by, bw + 2 * m, z * (d.H + 1.15), 0); x.clip(); [[0, .3, 1.5, .75], [-.9, .55, .7, .35], [1, .1, .6, .32], [.4, .95, .8, .36]].forEach(function (e) { egg(P[0] + e[0] * z * g, P[1] + e[1] * z * g, z * e[2] * g, z * e[3] * g, 'rgba(42,167,232,.45)'); }); x.restore(); }
    for (var c in d.X) { P = mid(+c); x.save(); x.translate(P[0], P[1]); THING[d.X[c]](z * .96); x.restore(); }
    // how far the pipes reach: a fine line inside, and the next square blinks
    var r = run(d, Z), W = {}; if (wash) wash.path.forEach(function (s, i) { var a = Math.max(0, Math.min(1, q - i)); if (a > 0) (W[s[0]] || (W[s[0]] = {}))[s[1]] = a; }); else r.path.forEach(function (s) { (W[s[0]] || (W[s[0]] = { dry: 1 }))[s[1]] = 1; });
    var t = aim(); if (live() && r.at >= 0 && d.X[r.at] === undefined && !Z.some(function (e) { return e.at === r.at; })) { P = mid(r.at); x.globalAlpha = .7 + .3 * Math.sin(now / 260); x.setLineDash([z * .13, z * .1]); x.lineWidth = Math.max(2.5, z * .06); x.strokeStyle = WET; rr(P[0] - z * .4, P[1] - z * .4, z * .8, z * .8, z * .16); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; }
    if (drag && drag.mv && free(t, drag.i)) { P = mid(t); rr(P[0] - z / 2 + 1, P[1] - z / 2 + 1, z - 2, z - 2, z * .16); x.fillStyle = 'rgba(255,201,60,.55)'; x.fill(); }
    Z.forEach(function (e, i) { if (e.at < 0 || drag && drag.mv && drag.i === i) return; P = mid(e.at); pipe(e.t, e.r, P[0], P[1], z, col(e.k), W[e.at]); });
    var ms = d.end - now; hose(L.x + (d.a + .5) * z, z, wash ? Math.max(0, Math.min(1, (now - f.t + 600) / 600)) : 0, live() && now > d.t0 && ms < 10000); pool(L.x + (d.b + .5) * z, z, wash && wash.ok ? fl ? Math.max(0, Math.min(1, (q - len) * STEP / 1300)) : 1 : 0, now, wash && wash.ok && q > len);
    if (fl && q > 0 && q <= len + 20) { if (q > len) { if (fl.ok) drops(L.x + (d.b + .5) * z, by + z * (d.H + .45), z, (q - len) * STEP / 1000, 16, 0); else { P = len ? mid(fl.path[len - 1][0]) : [L.x + (d.a + .5) * z, by]; o = len ? fl.path[len - 1][2] : 2; drops(P[0] + (len ? DX[o] * z / 2 : 0), P[1] + (len ? DY[o] * z / 2 : 0), z, (q - len) * STEP / 1000, 26, o); } } }
    points = points.filter(function (e) { return Date.now() - e.t < 1700; }); points.forEach(function (e) { var a = (Date.now() - e.t) / 1700, w = im(of(e.k).a), k = a % .5 * 2; P = mid(e.c); x.globalAlpha = 1 - k; x.strokeStyle = col(e.k); x.lineWidth = 4; x.beginPath(); x.arc(P[0], P[1], z * (.25 + .4 * k), 0, 7); x.stroke(); x.globalAlpha = Math.min(1, (1 - a) * 3); dot(P[0], P[1], z * .27, col(e.k)); if (w.complete && w.naturalWidth) { x.save(); x.beginPath(); x.arc(P[0], P[1], z * .23, 0, 7); x.clip(); x.drawImage(w, P[0] - z * .23, P[1] - z * .23, z * .46, z * .46); x.restore(); } x.globalAlpha = 1; });
    hand(d, Z); var h = hint(d, Z); if (h) txt(h, VW / 2, L.hint, 15.5, '#fff', 'center', VW - 24);
    if (drag && drag.mv) { e = Z[drag.i]; t = aim(); pipe(e.t, free(t, drag.i) ? fit(e.t, t, drag.i) : e.at >= 0 ? e.r : e.t ? 0 : 1, drag.x, drag.y - (drag.up ? z * .55 : 0), z * 1.08, col(e.k)); } var e;
  }
  // ---- words between the levels
  var HOW = '<div class="pps"><img alt="" src="{0}"><img alt="" src="{1}"><img alt="" src="{2}"></div><p>Lead the water from the <b>hose</b> to the <b>pool</b> before it’s turned on.</p><p>Everyone holds a few pipes, and it takes <b>everybody’s</b> to get there. Tap one of yours, then a square. Tap it again to turn it.</p><p>Every flood costs a towel. You have <b>3 dry towels</b> in all.</p>';
  function how() { return '<div class="hw">' + HOW.replace(/\{(\d)\}/g, function (_, t) { return icon(+t); }) + '</div>'; }
  function crewRow() { var d = D(); return '<div class="rdy">' + S.P.filter(function (p) { return p.on; }).map(function (p) { return '<span class="' + (d.ok[p.k] ? 'on' : '') + '">' + face(p) + '<i>✓</i></span>'; }).join('') + '</div>'; }
  function ready(t) { var d = D(), P = S.P.filter(function (p) { return p.on && !d.ok[p.k] && p.k !== ME; }); return crewRow() + '<button class="btn" data-r="ok"' + (d.ok[ME] ? ' disabled>' + (P.length === 1 ? 'Waiting for ' + esc(P[0].name) : 'Waiting for the others') : '>' + t) + '</button>'; }
  function sec(n) { return n === 1 ? '1 second' : n + ' seconds'; }
  Games.splash = {
    name: 'Splash Brigade', first: '1', how: 'Everyone holds a few pipes. Together, lead the water from the hose to the pool before it’s turned on. It takes all of you: 2 to 8 players.',
    wait: function (on) { return on.length < 2 ? 'Waiting for one more' : ''; },
    lobby: function () { var o = opt || '1'; return '<div class="lvs">' + [['1', 'Morning'], ['6', 'Midday'], ['11', 'Evening']].map(function (a) { return '<button data-o="' + a[0] + '" class="' + (a[0] === o ? 'on' : '') + '">' + a[1] + '<small>Level ' + a[0] + '</small></button>'; }).join('') + '</div>'; },
    begin: function () {
      menu = ''; sel = -1; drag = null; O = {}; points = []; was = { n: D().n }; $('chips').style.display = 'none'; $('game').innerHTML = '<div id="spl"><canvas></canvas></div>'; cv = $('spl').firstChild; x = cv.getContext('2d');
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); img('/app/ants/splash.svg'); size();
    },
    resize: size,
    state: function (prev, again) {
      var d = D(), o = prev && prev.phase === 'play' ? prev.D : null; if (d.Z) for (var i in O) { var z = d.Z[i]; if (!z || z.at === O[i].at && z.r === O[i].r || O[i].at >= 0 && d.Z.some(function (y, j) { return j !== +i && y.at === O[i].at; })) delete O[i]; }
      if (was.n !== d.n) { was.n = d.n; sel = -1; drag = null; O = {}; points = []; sang = 0; tick = 0; } if (d.stage !== 'lay' || d.hold) { sel = -1; drag = null; } if (sel >= 0 && (!may(d.Z[sel]) || d.Z[sel].at >= 0)) sel = -1; if (drag && !may(d.Z[drag.i])) drag = null;
      if (o && o.Z && d.Z && o.n === d.n && !again) { if (d.Z.some(function (y, j) { return y.by !== ME && (y.at !== o.Z[j].at || y.r !== o.Z[j].r); })) tone(300, 0, .06, .07); S.P.forEach(function (p) { var q = prev.P.filter(function (y) { return y.k === p.k; })[0]; if (q && q.on && !p.on && d.stage === 'lay' && !d.hold && d.Z.some(function (y) { return y.k === p.k; })) toast(p.name + ' is away', 2000); }); }
      if (d.stage === 'ready' && menu === 'how') menu = ''; if (st === 'done') menu = ''; plot();
    },
    msg: function (m) { if (m.op === 'point' && live() && Number.isInteger(m.at) && m.at >= 0 && m.at < D().W * D().H) { point(m.at, m.k); dirty = 1; } },
    chip: function () { return ''; }, score: function () { return ''; }, won: function () { return D().res && D().res.won; },
    frame: function () {
      if (!cv || !D()) return; var d = D(), now = clock(), p = performance.now(), busy = d.stage === 'flow' || drag || points.length; if (d.stage === 'lay' && !d.hold) { count(d.t0, 'Get ready'); var s = Math.ceil((d.end - now) / 1000); if (now > d.t0 && s > 0 && s <= 10 && s !== tick) { tick = s; tone(s < 4 ? 1500 : 1150, 0, .06, .07); } } else count(0);
      if (d.stage === 'flow' && sang !== d.n && now > d.flow.t + d.flow.path.length * STEP) { sang = d.n; if (d.flow.ok) { sfx('win'); confetti(); } else { sfx('oops'); if (navigator.vibrate) try { navigator.vibrate(80); } catch (e) {} } }
      if (!dirty && !busy && p - last < 66) return; dirty = 0; last = p; draw(now);
    },
    panel: function () {
      var d = D(), x1 = '<button class="btn pl" data-r="shut">Close</button>'; if (menu === 'set') return '<h2>Settings</h2><div class="pick"><button data-r="how"><span>How to play</span></button><button data-r="snd" role="switch" aria-checked="' + sound + '"><span>Sound effects</span><s class="' + (sound ? 'on' : '') + '"></s></button></div>' + x1;
      if (menu === 'how') return '<h2>How to play</h2>' + how() + '<button class="btn" data-r="shut">Got it</button>';
      if (d.hold) return '<h2>Waiting for a teammate</h2><p>The water waits too. Nobody can do this alone.</p><button class="btn" data-r="invite">Send an invite</button><p style="margin:12px 0 0">Table code <span class="code" translate="no">' + N.room + '</span></p><button class="btn pl" data-r="quit">Back</button>';
      if (d.stage !== 'ready') return ''; if (d.why === 'new') return '<h2>How to play</h2>' + how() + ready('I’m ready');
      if (d.why === 'dry') return '<h2>Splash!</h2><p>' + (d.spare ? 'The pool is full, with ' + sec(d.spare) + ' to spare.' : 'The pool is full, at the very last moment!') + '</p>' + ready('On to level ' + d.lv);
      var same = S.P.filter(function (p) { return p.on; }).length === d.n0; return '<h2>Water everywhere!</h2><p><span>' + (d.towels === 1 ? 'This is your last dry towel.' : 'You still have 2 dry towels.') + '</span> <span>' + (same ? 'It’s the same yard again, with a little more time.' : 'There’s a new yard, because your team has changed.') + '</span></p>' + ready('Try again');
    },
    over: function (b) {
      if (menu) return this.panel(); var d = D(), r = d.res, n = r.pools; return ant('ant') + '<h2>' + (r.won ? 'Every pool is full!' : d.towels < 1 ? 'Out of dry towels' : 'The hose is off') + '</h2><p>' + (r.won ? 'You did it together, all the way to level 15.' : n < 1 ? 'The first pool stays empty this time.' : n === 1 ? 'You filled 1 pool together.' : 'You filled ' + n + ' pools together.') + '</p><div class="wn">' + S.P.filter(function (p) { return p.in; }).map(function (p) { return face(p); }).join('') + '</div>' +
        (r.won ? '' : '<button class="btn" data-r="more"' + (S.P.filter(function (p) { return p.on; }).length < 2 ? ' disabled>Waiting for one more' : '>Try level ' + d.lv + ' again') + '</button>') + '<button class="btn' + (r.won ? '' : ' sec') + '" data-r="again">' + (r.won ? 'Play again' : 'Choose another level') + '</button>' + b;
    },
    gear: function () { if (st === 'lobby') return; menu = 'set'; panel(); }, shut: function () { menu = ''; panel(); },
    act: function (a) { if (a === 'ok') send({ op: 'ok', n: D().n }); else if (a === 'more') send({ op: 'more' }); else if (a === 'how') { menu = 'how'; panel(); } else if (a === 'snd') { flip(); panel(); } else if (a === 'shut') this.shut(); },
    dbg: function () { return { L: L, thru: thru, run: run, fit: fit, Zs: Zs, down: down, move: move, up: up, draw: draw, mid: mid, icon: icon, get sel() { return sel; }, get drag() { return drag; }, THING: THING }; }
  };
})();
