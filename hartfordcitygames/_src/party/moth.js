// Moth Ahoy: one steers a little boat over a dark pond, the others shine their lamps, and a moth tows the boat to the nearest light. All of it is drawn on one canvas.
// The ponds and the rules are on the server (server/src/moth.js). How the boat, the moth and the ducks move is only here (SIM): the phone of whoever steers works it out,
// tells the table where the boat is, and the others see that a moment later. The numbers in PO and spot, reach, logX are the same on both sides: a test compares them
(function () {
  /*SIM*/
  var PO = { W: 360, H: 600, BR: 11, V: 50, M: 120, X0: 34, X1: 326, Y0: 36, Y1: 566, GOT: 23, DOCK: 27, LOG: 24, LR: 8, DUCK: 15 };
  function spot(n) { return n < 2 ? 58 : n < 3 ? 52 : n < 4 ? 48 : 44; }
  function reach(i, n) { return n < 2 ? [0, 600] : n < 3 ? [[250, 600], [0, 350]][i] : [[375, 600], [165, 435], [0, 225]][i % 3]; }
  function logX(g, t) { return g[0] + g[2] * Math.sin(2 * Math.PI * t / g[3] + g[4]); }
  function hyp(a, b, c, d) { return Math.sqrt((a - c) * (a - c) + (b - d) * (b - d)); }
  function near(x, y, L) { var b = null, d = PO.M; L.forEach(function (l) { var e = hyp(x, y, l[0], l[1]); if (e < d) { d = e; b = l; } }); return b; } // the light the moth flies to: the nearest one it can see
  function boat(B, Q) { return { x: B[0], y: B[1], h: B[2], v: B[3], safe: 1.5, kick: 0, back: -1, q: Q.map(function (q) { return { x: q[0], y: q[1], on: q[2], lit: 0, rest: 0 }; }) }; }
  // one small step. w: the boat and the ducks, p: the pond, t: seconds since the start, L: where lamps shine, r: how big their light is, aim: where the finger points, got: who's aboard. -> what happened
  function step(w, p, dt, t, L, r, aim, got) {
    var ev = [], n = near(w.x, w.y, L), go = 0, a, d;
    if (aim && hyp(aim[0], aim[1], w.x, w.y) > 14) { a = Math.atan2(aim[1] - w.y, aim[0] - w.x) - w.h; a = Math.atan2(Math.sin(a), Math.cos(a)); w.h += Math.max(-2.7 * dt, Math.min(2.7 * dt, a)); }
    if (n) { d = hyp(n[0], n[1], w.x, w.y); if (d > 1) go = PO.V * Math.min(1, d / 30) * Math.max(0, Math.cos(Math.atan2(n[1] - w.y, n[0] - w.x) - w.h)); } // the string pulls, but the boat only goes where the bow points: turn away and it stops
    w.v += (go - w.v) * (1 - Math.exp(-dt * (go > w.v ? 2.2 : 2))); var s = w.v * dt; if (w.kick > 0) { w.kick -= dt; s = 80 * dt * w.back; }
    var x = w.x + Math.cos(w.h) * s, y = w.y + Math.sin(w.h) * s, hit = null;
    if (x < PO.X0 || x > PO.X1 || y < PO.Y0 || y > PO.Y1) { x = w.x; y = w.y; w.v = 0; } // the bank is soft: the boat just stops
    p.R.forEach(function (o) { var e = hyp(x, y, o[0], o[1]); if (e < o[2] + PO.BR && e < hyp(w.x, w.y, o[0], o[1])) { hit = hit || o; x = w.x; y = w.y; } });
    w.x = x; w.y = y; if (hit) { if (w.kick > 0) w.kick = 0; else if (t <= w.safe) { hit = null; w.v = 0; } }
    p.G.forEach(function (g) { var l = logX(g, t), c = Math.max(l - PO.LOG, Math.min(l + PO.LOG, w.x)); if (t > w.safe && hyp(c, g[1], w.x, w.y) < PO.LR + PO.BR) hit = hit || [c, g[1]]; });
    w.q.forEach(function (q) { // a duck: light on it for a moment wakes it, and then it swims after the light
      var b = null, m = 150; L.forEach(function (l) { var e = hyp(q.x, q.y, l[0], l[1]); if (e < m) { m = e; b = l; } }); q.rest = Math.max(0, q.rest - dt);
      if (!q.on) { q.lit = m < r + 6 && !q.rest ? q.lit + dt : Math.max(0, q.lit - dt); if (q.lit > .5) { q.on = 1; q.lit = 1.6; } }
      else { if (b) { q.lit = 1.6; if (m > 5) { q.x += (b[0] - q.x) / m * 31 * dt; q.y += (b[1] - q.y) / m * 31 * dt; } } else if ((q.lit -= dt) < 0) { q.on = 0; q.lit = 0; } }
      p.R.forEach(function (o) { var e = hyp(q.x, q.y, o[0], o[1]) || 1, f = o[2] + 14 - e; if (f > 0) { q.x += (q.x - o[0]) / e * f; q.y += (q.y - o[1]) / e * f; } });
      var e = hyp(q.x, q.y, w.x, w.y) || 1; if (e < PO.DUCK + PO.BR) { if (t > w.safe) hit = hit || [q.x, q.y]; q.x += (q.x - w.x) / e * 40 * dt; q.y += (q.y - w.y) / e * 40 * dt; if (q.on) { q.on = 0; q.lit = 0; q.rest = 3; } } q.x = Math.max(40, Math.min(320, q.x)); q.y = Math.max(60, Math.min(540, q.y));
    });
    if (hit && t > w.safe) { w.back = (w.x - hit[0]) * Math.cos(w.h) + (w.y - hit[1]) * Math.sin(w.h) > 0 ? 1 : -1; w.kick = .22; w.v = 0; w.safe = t + 1.7; ev.push(['hit', hit[0], hit[1]]); } // always back along its own way, never around the rock
    p.A.forEach(function (o, i) { if (!got[i] && hyp(o[0], o[1], w.x, w.y) < PO.GOT) ev.push(['got', i]); }); if (got.indexOf(0) < 0 && hyp(p.d, PO.Y0, w.x, w.y) < PO.DOCK) ev.push(['home']); return ev;
  }
  /*END*/
  var INK = '#1d1d1f', GOLD = '#ffc93c', LIGHT = '255,236,166', P0 = 22; // P0: how wide the bank is
  var cv, x, bg, dk, VW = 360, VH = 600, Q = 1, s = 1, ox = 0, oy = 0, I = {}, menu = '', was = {}, w = null, simT = 0, sent = 0, sentL = 0, finger = null, lamp = {}, B = [], seen = {}, ate = {}, fx = [], mo = { x: 0, y: 0 }, tick = 0, sang = 0, used = false, dark = 0, over1 = false, shake = 0, wheel = 0;
  function D() { return S.D; }
  function helm() { return D().turn === ME; }
  function mine() { return (D().K || []).indexOf(ME); }
  function live() { return st === 'play' && D().stage === 'sail' && !D().hold; }
  function on() { return live() && clock() >= D().t0 && clock() < D().end; }
  function img(n) { if (!I[n]) { I[n] = new Image(); I[n].src = n; } return I[n]; }

  // ---- where everything goes: 38 pixels for the clock, and under it the pond
  function size() {
    if (!cv) return; var e = cv.parentElement; Q = Math.min(3, devicePixelRatio || 1); VW = e.clientWidth; VH = e.clientHeight; cv.width = Math.round(VW * Q); cv.height = Math.round(VH * Q); s = Math.min(VW / PO.W, (VH - 38) / PO.H); ox = (VW - PO.W * s) / 2; oy = 38 + (VH - 38 - PO.H * s) / 2; paint();
  }
  function world(e) { // a finger on the pond. The light is a little above it, or the finger would cover what it shows
    var b = cv.getBoundingClientRect(), px = (e.clientX - b.left - ox) / s, py = (e.clientY - b.top - oy) / s; if (e.pointerType === 'touch' && !helm()) py -= 44 * Math.max(0, Math.min(1, (PO.H - py) / 90)); return [px, py];
  }
  function down(e) { e.preventDefault(); if (!live() || finger && finger.id !== e.pointerId) return; try { cv.setPointerCapture(e.pointerId); } catch (q) {} finger = { id: e.pointerId, p: world(e) }; if (!helm() && on()) tone(520, 0, .07, .05, 'sine'); point(); }
  function move(e) { if (!finger || e.pointerId !== finger.id) return; finger.p = world(e); point(); }
  function up(e) { if (!finger || e.pointerId !== finger.id) return; finger = null; point(); }
  function point() { // my lamp follows my finger, and goes out when I let go
    var i = mine(); if (i < 0) return; var l = lamp[ME] || (lamp[ME] = { x: 0, y: 0, sx: 0, sy: 0, on: 0, at: 0, r: 0 }), r = reach(i, D().K.length), is = finger && on() ? 1 : 0;
    if (is) { var X = Math.max(P0 - 4, Math.min(PO.W - P0 + 4, finger.p[0])), Y = Math.max(r[0], Math.min(r[1], Math.max(12, Math.min(PO.H - 12, finger.p[1])))); over1 = D().K.length > 1 && Math.abs(Y - Math.max(12, Math.min(PO.H - 12, finger.p[1]))) > 30; if (!l.on) { l.sx = X; l.sy = Y; } l.x = X; l.y = Y; used = true; } else over1 = false;
    var now = Date.now(), ch = is !== l.on; l.on = is; l.at = now; if (ch || is && now - sentL > 125 && (Math.abs(l.x - (l.px || 0)) + Math.abs(l.y - (l.py || 0)) > 1.5 || now - sentL > 850)) { sentL = now; l.px = l.x; l.py = l.y; send({ op: 'l', x: Math.round(l.x * 10) / 10, y: Math.round(l.y * 10) / 10, on: is, n: D().n }); }
  }
  // the lamps as this phone shows them: they swing, they don't jump
  function swing(dt) {
    for (var k in lamp) { var l = lamp[k]; if (k !== ME && l.on && Date.now() - l.at > 2600) l.on = 0; if ((D().K || []).indexOf(k) < 0) l.on = 0; var d = hyp(l.x, l.y, l.sx, l.sy), m = 460 * dt; if (d > m) { l.sx += (l.x - l.sx) / d * m; l.sy += (l.y - l.sy) / d * m; } else { l.sx = l.x; l.sy = l.y; } l.r = Math.max(0, Math.min(1, l.r + (l.on ? 7 : -7) * dt)); }
  }
  function lights() { var a = []; for (var k in lamp) if (lamp[k].on) a.push([lamp[k].sx, lamp[k].sy]); return a; }

  // ---- the boat. At the helm: work it out, step by step. Everybody else: where it was a moment ago, between two messages
  function sail(now) {
    var d = D(), ev = [], t; if (!w) { w = boat(d.B, d.Q); simT = Math.max(now, d.t0); w.safe = (simT - d.t0) / 1000 + 1.5; } if (now - simT > 400) simT = now - 20; var L = lights(), r = spot(d.K.length), aim = finger ? finger.p : null; if (aim) used = true;
    while (simT + 16 <= now && simT < d.end) { simT += 16; t = (simT - d.t0) / 1000; ev = ev.concat(step(w, d.p, .016, t, L, r, aim, d.got)); }
    var far = now - sent; if (ev.length || far > 125 && (w.v > .5 || w.kick > 0 || aim || w.q.some(function (q) { return q.on; })) || far > 700) { sent = now; send({ op: 'b', t: Math.round(now), x: w.x, y: w.y, h: Math.atan2(Math.sin(w.h), Math.cos(w.h)), v: w.v, q: w.q.map(function (q) { return [q.x, q.y, q.on]; }), a: aim, n: d.n }); }
    ev.forEach(function (e) { if (e[0] === 'hit') { send({ op: 'hit', n: d.n }); bump(e[1], e[2]); } else if (e[0] === 'got') { if (!ate[e[1]] || Date.now() - ate[e[1]] > 700) { ate[e[1]] = Date.now(); send({ op: 'got', i: e[1], n: d.n }); } } else if (!ate.home || Date.now() - ate.home > 700) { ate.home = Date.now(); send({ op: 'home', n: d.n }); } });
    return { x: w.x, y: w.y, h: w.h, v: w.v, q: w.q.map(function (q) { return [q.x, q.y, q.on]; }), a: aim };
  }
  function seenBoat(now) {
    var d = D(), t = now - 190, a = B[0], b = null; for (var i = 0; i < B.length; i++) { if (B[i].t <= t) a = B[i]; else { b = B[i]; break; } } if (!a) return { x: d.B[0], y: d.B[1], h: d.B[2], v: d.B[3], q: d.Q, a: 0 };
    if (!b || a === b) { var f = Math.max(0, Math.min(.2, (t - a.t) / 1000)) * a.v; return { x: a.x + Math.cos(a.h) * f, y: a.y + Math.sin(a.h) * f, h: a.h, v: a.v, q: a.q, a: a.a }; }
    var k = Math.max(0, Math.min(1, (t - a.t) / Math.max(1, b.t - a.t))), dh = Math.atan2(Math.sin(b.h - a.h), Math.cos(b.h - a.h)), m = function (p, q) { return p + (q - p) * k; }; return { x: m(a.x, b.x), y: m(a.y, b.y), h: a.h + dh * k, v: m(a.v, b.v), q: a.q.map(function (q, i) { var o = b.q[i] || q; return [m(q[0], o[0]), m(q[1], o[1]), o[2]]; }), a: b.a };
  }
  function bump(a, b) { fx.push({ k: 'drops', x: a, y: b, t: performance.now() }); shake = performance.now(); tone(140, 0, .22, .16, 'square'); tone(95, .05, .3, .12); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {} }

  // ---- drawing, in the pond's own size
  function dot(a, b, r, c) { x.fillStyle = c; x.beginPath(); x.arc(a, b, Math.max(0, r), 0, 7); x.fill(); }
  function egg(a, b, r, q, c, t) { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, q, t || 0, 0, 7); x.fill(); }
  function rr(a, b, c, d, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, c, d, r); else x.rect(a, b, c, d); }
  function txt(t, a, b, px, c, al, wide, f) { t = T(t); x.direction = I18N.lang === 'ar' ? 'rtl' : 'ltr'; x.textAlign = al || 'center'; do x.font = '800 ' + px + 'px ' + (f || 'Nun') + ', system-ui, sans-serif'; while (wide && x.measureText(t).width > wide && (px -= .5) > 9); x.fillStyle = c; x.fillText(t, a, b); }
  function rnd(i) { var a = Math.sin(i * 127.1 + 11.7) * 43758.5453; return a - Math.floor(a); } // always the same for the same number
  function stone(o, i, night) { // a rock with some moss, and a sleepy face
    var r = o[2], n = 9, k, a; x.save(); x.translate(o[0], o[1]); if (!night) egg(1, r * .2, r * 1.16, r * 1.04, 'rgba(16,70,92,.35)'); x.beginPath(); for (k = 0; k <= n; k++) { a = k / n * Math.PI * 2; var q = r * (.93 + .1 * rnd(i * 9 + k % n)); if (k) { var m = (k - .5) / n * Math.PI * 2, z = r * 1.07; x.quadraticCurveTo(Math.cos(m) * z, Math.sin(m) * z, Math.cos(a) * q, Math.sin(a) * q); } else x.moveTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath();
    if (night) { x.strokeStyle = '#9fc3dd'; x.lineWidth = 2; x.stroke(); x.fillStyle = 'rgba(120,165,205,.22)'; x.fill(); x.restore(); return; }
    x.fillStyle = '#aeb9bf'; x.fill(); x.lineWidth = 2.4; x.strokeStyle = INK; x.stroke(); x.save(); x.clip(); egg(-r * .15, -r * .75, r * 1.05, r * .62, '#cfd8dc'); egg(r * .55, r * .75, r * .9, r * .5, '#8f9ca4'); egg(-r * .5, -r * .95, r * .75, r * .42, '#6fae5b', -.4); egg(r * .1, -r * 1.0, r * .4, r * .24, '#86c26d'); x.restore();
    x.strokeStyle = INK; x.lineWidth = 1.7; x.lineCap = 'round'; x.beginPath(); x.arc(-r * .3, r * .06, r * .15, .25, 2.9); x.stroke(); x.beginPath(); x.arc(r * .3, r * .06, r * .15, .25, 2.9); x.stroke(); x.beginPath(); x.arc(0, r * .34, r * .1, .2, 2.94); x.stroke(); egg(-r * .52, r * .3, r * .13, r * .08, 'rgba(255,130,150,.6)'); egg(r * .52, r * .3, r * .13, r * .08, 'rgba(255,130,150,.6)'); x.restore();
  }
  function lily(a, b, r, t, c) { x.save(); x.translate(a, b); x.rotate(t); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, .3, 6); x.closePath(); x.fillStyle = c || '#63b45a'; x.fill(); x.strokeStyle = 'rgba(20,80,50,.45)'; x.lineWidth = 1.2; x.stroke(); for (var i = 1; i < 6; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(.3 + i * .95) * r * .8, Math.sin(.3 + i * .95) * r * .8); x.stroke(); } x.restore(); }
  function flower(a, b, r) { for (var i = 0; i < 6; i++) { x.save(); x.translate(a, b); x.rotate(i * Math.PI / 3); egg(0, -r * .6, r * .32, r * .58, i % 2 ? '#ffb3cb' : '#ff8fb0'); x.restore(); } dot(a, b, r * .3, GOLD); }
  function dock(a) { // planks at the top bank, with a flag
    x.save(); x.translate(a, 0); x.strokeStyle = INK; x.lineWidth = 2.2; [-20, 20].forEach(function (u) { rr(u - 3, 6, 6, 40, 2); x.fillStyle = '#8a5a33'; x.fill(); x.stroke(); }); for (var i = 0; i < 4; i++) { rr(-24, 4 + i * 9, 48, 8, 2); x.fillStyle = i % 2 ? '#d9a066' : '#c98d4f'; x.fill(); x.stroke(); } x.restore();
  }
  function flag(a, now, all) { x.save(); x.translate(a + 17, 38); x.strokeStyle = INK; x.lineWidth = 2.6; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -29); x.stroke(); var u = Math.sin(now / 300) * 2.5; x.beginPath(); x.moveTo(0, -29); x.quadraticCurveTo(10, -29 + u, 23, -21 + u); x.quadraticCurveTo(10, -18 + u, 0, -13); x.closePath(); x.fillStyle = all ? GOLD : '#ff8fb0'; x.fill(); x.lineWidth = 1.9; x.stroke(); x.restore(); }
  function canvas(a, b) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(a)); c.height = Math.max(1, Math.round(b)); return c; }
  function paint() { // everything that never moves, by daylight
    var d = S && D(); if (!cv || !d || !d.p) return; var p = d.p, i, o = x, k = s * Q; bg = canvas(PO.W * k, PO.H * k); x = bg.getContext('2d'); x.scale(k, k); x.fillStyle = '#2f9db4'; x.fillRect(0, 0, PO.W, PO.H);
    x.lineCap = 'round'; for (i = 0; i < 70; i++) { var a = 24 + rnd(i) * 312, b = 24 + rnd(i + 99) * 552, z = 8 + rnd(i + 7) * 12; x.strokeStyle = i % 3 ? 'rgba(255,255,255,.2)' : 'rgba(10,70,100,.18)'; x.lineWidth = 2; x.beginPath(); x.moveTo(a - z, b); x.quadraticCurveTo(a - z / 2, b - 4, a, b); x.quadraticCurveTo(a + z / 2, b + 4, a + z, b); x.stroke(); }
    var free = function (a, b, r) { return p.R.every(function (o) { return hyp(a, b, o[0], o[1]) > o[2] + r; }) && p.A.every(function (o) { return hyp(a, b, o[0], o[1]) > 26 + r; }) && p.G.every(function (g) { return Math.abs(g[1] - b) > 12 + r; }); };
    for (i = 0; i < 40; i++) { a = 30 + rnd(d.n * 3 + i) * 300; b = 40 + rnd(d.n * 5 + i + 50) * 520; z = 6 + rnd(i + 3) * 5; if (!free(a, b, z + 4)) continue; lily(a, b, z, rnd(i) * 6, i % 2 ? '#63b45a' : '#7cc466'); if (i % 4 === 0) flower(a + 1, b - 1, z * .8); }
    x.save(); x.translate(p.s[0], PO.H); x.strokeStyle = INK; x.lineWidth = 2.2; rr(-22, -30, 44, 34, 3); x.fillStyle = '#c98d4f'; x.fill(); x.stroke(); x.beginPath(); x.moveTo(-7, -30); x.lineTo(-7, 0); x.moveTo(8, -30); x.lineTo(8, 0); x.stroke(); x.restore();
    p.R.forEach(function (o, i) { stone(o, i); }); dock(p.d); x = o;
  }
  function log(g, t) { x.save(); x.translate(logX(g, t), g[1]); egg(0, 6, PO.LOG + 9, 8, 'rgba(16,70,92,.35)'); rr(-PO.LOG - 7, -8, PO.LOG * 2 + 14, 16, 8); x.fillStyle = '#9a6a3c'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.2; x.stroke(); x.strokeStyle = 'rgba(70,40,15,.5)'; x.lineWidth = 1.5; x.lineCap = 'round'; [[-18, -2, 14], [-2, 3, 16], [6, -3, 11]].forEach(function (l) { x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[0] + l[2], l[1]); x.stroke(); }); egg(PO.LOG + 2, 0, 4.5, 6.5, '#e0b67d'); x.strokeStyle = INK; x.lineWidth = 1.8; x.beginPath(); x.ellipse(PO.LOG + 2, 0, 4.5, 6.5, 0, 0, 7); x.stroke(); [[-13, 5], [-5, 4]].forEach(function (m) { rr(m[0] - 1.6, -12, 3.2, 6, 1); x.fillStyle = '#fff3dc'; x.fill(); x.beginPath(); x.ellipse(m[0], -12, m[1], m[1] * .72, 0, Math.PI, 0); x.closePath(); x.fillStyle = '#d62e67'; x.fill(); x.lineWidth = 1.6; x.stroke(); }); x.restore(); }
  function duck(q, now, left) {
    x.save(); x.translate(q[0], q[1] + Math.sin(now / 330 + q[0]) * .8); if (left) x.scale(-1, 1); egg(0, 9, 18, 7, 'rgba(16,70,92,.35)'); x.strokeStyle = INK; x.lineWidth = 2.2; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-17, -5); x.quadraticCurveTo(-13, 11, 2, 11); x.quadraticCurveTo(17, 11, 16, -1); x.quadraticCurveTo(8, -5, 2, -2); x.quadraticCurveTo(-8, 2, -17, -5); x.closePath(); x.fillStyle = '#fff8e9'; x.fill(); x.stroke(); egg(-2, 4, 7, 3.6, '#e9dfca', -.15);
    if (q[2]) { x.beginPath(); x.arc(10, -9, 8, 0, 7); x.fillStyle = '#2f9b63'; x.fill(); x.stroke(); x.beginPath(); x.moveTo(16.500, -11); x.lineTo(25, -8.500); x.lineTo(16.500, -5); x.closePath(); x.fillStyle = '#ffa52e'; x.fill(); x.stroke(); dot(12, -11, 2.7, '#fff'); dot(12.8, -11, 1.5, INK); }
    else { x.beginPath(); x.arc(3, -5, 8, 0, 7); x.fillStyle = '#2f9b63'; x.fill(); x.stroke(); x.beginPath(); x.arc(4.500, -5, 2.6, .2, 2.94); x.lineWidth = 1.7; x.stroke(); x.beginPath(); x.moveTo(-4.500, -5); x.lineTo(-12, -2); x.lineTo(-5, -.5); x.closePath(); x.fillStyle = '#ffa52e'; x.fill(); x.lineWidth = 1.8; x.stroke(); } x.restore();
  }
  function lost(o, now, i) { lily(o[0], o[1] + 6, 17, i + .6, '#7cc466'); var m = img('/app/ants/wave.svg'), h = Math.abs(Math.sin(now / 260 + i)) * 3; if (m.complete && m.naturalWidth) x.drawImage(m, o[0] - 16, o[1] - 19 - h, 32, 32); else dot(o[0], o[1] - 3 - h, 8, INK); }
  function shell(b, now, hp, crew, k) { // the walnut shell, whoever steers in it, and the ants aboard
    x.save(); x.translate(b.x, b.y); x.save(); x.rotate(b.h); if (b.v > 4) { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.6; x.lineCap = 'round'; [-1, 1].forEach(function (u) { x.beginPath(); x.moveTo(-12, u * 8); x.quadraticCurveTo(-20, u * 10, -24 - b.v * .12, u * 13); x.stroke(); }); }
    x.beginPath(); x.moveTo(19, 0); x.bezierCurveTo(12, -12, -4, -14, -13, -10); x.quadraticCurveTo(-18, 0, -13, 10); x.bezierCurveTo(-4, 14, 12, 12, 19, 0); x.closePath(); x.fillStyle = '#b5793f'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.4; x.lineJoin = 'round'; x.stroke(); x.beginPath(); x.moveTo(13, 0); x.bezierCurveTo(8, -8, -4, -9.500, -10.500, -7); x.quadraticCurveTo(-13.500, 0, -10.500, 7); x.bezierCurveTo(-4, 9.500, 8, 8, 13, 0); x.closePath(); x.fillStyle = '#6e4420'; x.fill();
    if (hp < 3) { x.strokeStyle = '#fff3dc'; x.lineWidth = 3; [[8, -8, .9], [2, 10.500, -.3]].slice(0, 3 - hp).forEach(function (c) { x.save(); x.translate(c[0], c[1]); x.rotate(c[2]); rr(-4.500, -2, 9, 4, 2); x.fillStyle = '#ffd9b5'; x.fill(); x.strokeStyle = INK; x.lineWidth = 1; x.stroke(); x.restore(); }); } x.restore(); // plasters
    var m = img('/app/ants/tiny.svg'), i; for (i = 0; i < crew; i++) { var a = b.h + Math.PI + (i % 2 ? .62 : -.62) * (1 + (i >> 1) * .9), q = 11 + (i >> 1) * 1.5; if (m.complete && m.naturalWidth) x.drawImage(m, Math.cos(a) * q - 7.500, Math.sin(a) * q - 9, 15, 15); else dot(Math.cos(a) * q, Math.sin(a) * q, 4, INK); }
    var p = of(k), f = im(p.a); dot(0, -1, 9.500, INK); dot(0, -1, 8.4, col(k)); if (f.complete && f.naturalWidth) { x.save(); x.beginPath(); x.arc(0, -1, 7, 0, 7); x.clip(); x.drawImage(f, -7, -8, 14, 14); x.restore(); } x.restore();
  }
  function wings(a, b, h, now, rest) { // the moth, seen from above
    x.save(); x.translate(a, b); x.rotate(h + Math.PI / 2); var f = rest ? .62 + .06 * Math.sin(now / 500) : .55 + .45 * Math.abs(Math.sin(now / 55)); x.strokeStyle = INK; x.lineJoin = 'round'; x.lineCap = 'round';
    [-1, 1].forEach(function (u) { x.save(); x.scale(u * f, 1); x.lineWidth = 1.7; x.beginPath(); x.moveTo(1, 1); x.quadraticCurveTo(13, 3, 11, 11); x.quadraticCurveTo(5, 13, 1, 4); x.closePath(); x.fillStyle = '#ff9db5'; x.fill(); x.stroke(); x.beginPath(); x.moveTo(1, -3); x.quadraticCurveTo(9, -14, 17, -10); x.quadraticCurveTo(18, 1, 1, 3); x.closePath(); x.fillStyle = '#fff3c4'; x.fill(); x.stroke(); dot(11, -6, 2.6, '#d62e67'); dot(11, -6, 1.1, '#fff3c4'); x.restore(); });
    egg(0, 0, 3.1, 7, '#8a5a33'); x.lineWidth = 1.4; x.beginPath(); x.ellipse(0, 0, 3.1, 7, 0, 0, 7); x.stroke(); dot(0, -7.500, 3.9, '#8a5a33'); x.beginPath(); x.arc(0, -7.500, 3.9, 0, 7); x.stroke(); dot(-1.7, -8.4, 1.5, '#fff'); dot(1.7, -8.4, 1.5, '#fff'); dot(-1.6, -8.8, .8, INK); dot(1.6, -8.8, .8, INK); [-1, 1].forEach(function (u) { x.beginPath(); x.moveTo(u * 1.5, -11); x.quadraticCurveTo(u * 3, -15, u * 6.500, -15.500); x.stroke(); }); x.restore();
  }
  // every lamp stands in its own little lighthouse on the bank: left and right in turn, from the bottom up
  function tower(i, n) { var y = n < 2 ? 300 : n < 3 ? [450, 150][i] : [500, 300, 100][i % 3] - (i > 5 ? 74 : 0); return [i % 2 !== (n < 2 ? 1 : 0) ? PO.W - 10 : 10, y]; }
  function lighthouse(i, n, k, lit, now) {
    var t = tower(i, n), c = col(k), p = of(k), f = im(p.a); x.save(); x.translate(t[0], t[1]); if (!p.on) x.globalAlpha = .45; egg(0, 25, 13, 4, 'rgba(0,0,0,.3)'); x.strokeStyle = INK; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-6, -6); x.lineTo(6, -6); x.lineTo(9, 25); x.lineTo(-9, 25); x.closePath(); x.fillStyle = '#fff8e9'; x.fill(); x.save(); x.clip(); x.fillStyle = c; x.fillRect(-10, 0, 20, 6); x.fillRect(-10, 13, 20, 6); x.restore(); x.stroke();
    if (lit) { var g = x.createRadialGradient(0, -11, 1, 0, -11, 19); g.addColorStop(0, 'rgba(' + LIGHT + ',.9)'); g.addColorStop(1, 'rgba(' + LIGHT + ',0)'); x.fillStyle = g; x.fillRect(-19, -30, 38, 38); } rr(-5.500, -16, 11, 10, 2); x.fillStyle = lit ? '#fff3b0' : '#5f7f94'; x.fill(); x.stroke(); x.beginPath(); x.moveTo(-8, -16); x.lineTo(0, -24); x.lineTo(8, -16); x.closePath(); x.fillStyle = c; x.fill(); x.stroke();
    dot(0, 33, 10.500, k === ME ? GOLD : INK); dot(0, 33, 9, c); if (f.complete && f.naturalWidth) { x.save(); x.beginPath(); x.arc(0, 33, 7.8, 0, 7); x.clip(); x.drawImage(f, -7.8, 25.2, 15.6, 15.6); x.restore(); } x.restore();
  }
  function bank() { // the grass around the water, and reeds
    x.save(); x.beginPath(); x.rect(-ox / s - 2, -oy / s - 2, VW / s + 4, VH / s + 4); var i, m = 26, a, b; x.moveTo(P0 + 20, P0); for (i = 1; i <= m; i++) { a = P0 + 20 + (PO.W - 2 * P0 - 40) * i / m; x.lineTo(a, P0 + Math.sin(i * 1.7) * 2.2); } x.quadraticCurveTo(PO.W - P0, P0, PO.W - P0, P0 + 20); for (i = 1; i <= 40; i++) { b = P0 + 20 + (PO.H - 2 * P0 - 40) * i / 40; x.lineTo(PO.W - P0 + Math.sin(i * 1.3) * 2.2, b); } x.quadraticCurveTo(PO.W - P0, PO.H - P0, PO.W - P0 - 20, PO.H - P0); for (i = m - 1; i >= 0; i--) { a = P0 + 20 + (PO.W - 2 * P0 - 40) * i / m; x.lineTo(a, PO.H - P0 + Math.sin(i * 1.9) * 2.2); } x.quadraticCurveTo(P0, PO.H - P0, P0, PO.H - P0 - 20); for (i = 39; i >= 0; i--) { b = P0 + 20 + (PO.H - 2 * P0 - 40) * i / 40; x.lineTo(P0 + Math.sin(i * 1.5) * 2.2, b); } x.quadraticCurveTo(P0, P0, P0 + 20, P0); x.closePath();
    x.fillStyle = '#1f5544'; x.fill('evenodd'); x.strokeStyle = '#3c8064'; x.lineWidth = 3; x.stroke(); for (i = 0; i < 46; i++) { a = i % 2 ? rnd(i) * 15 : PO.W - rnd(i) * 15; b = 14 + i * 12.7; x.strokeStyle = i % 3 ? '#2f7358' : '#4a9670'; x.lineWidth = 1.8; x.lineCap = 'round'; x.beginPath(); x.moveTo(a - 2, b); x.lineTo(a - 3.500, b - 5); x.moveTo(a + 1, b); x.lineTo(a + 1.500, b - 7); x.moveTo(a + 4, b); x.lineTo(a + 6, b - 4.500); x.stroke(); } x.restore();
  }
  function beam(i, n, l) { var t = tower(i, n), a = t[0], b = t[1] - 11, r = spot(n) * l.r, d = hyp(a, b, l.sx, l.sy), g = Math.atan2(l.sy - b, l.sx - a), q = d > r ? Math.acos(r / d) : 0; x.beginPath(); x.moveTo(a, b); if (q) { x.arc(l.sx, l.sy, r, g + Math.PI + q, g + Math.PI - q, false); } else x.arc(l.sx, l.sy, r, 0, 7); x.closePath(); }
  function each(f) { var K = D().K || []; K.forEach(function (k, i) { var l = lamp[k]; if (l && l.r > 0) f(l, i, K.length, k); }); }
  function night(b, day) { // the dark, with holes where there's light. One pixel for one unit of the pond: its edges are soft anyway
    if (!dk) dk = canvas(PO.W, PO.H); var o = x; x = dk.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, PO.W, PO.H); x.fillStyle = 'rgba(' + [10 + 70 * day | 0, 22 + 48 * day | 0, 52 + 50 * day | 0] + ',' + (1 - .35 * day) + ')'; x.fillRect(0, 0, PO.W, PO.H); x.strokeStyle = 'rgba(130,170,220,' + .13 * (1 - day) + ')'; x.lineWidth = 2; x.lineCap = 'round'; for (var i = 0; i < 34; i++) { var a = 40 + rnd(i + 20) * 280, c = 44 + i * 15.6 + rnd(i) * 9, z = 6 + rnd(i + 60) * 9; x.beginPath(); x.moveTo(a - z, c); x.quadraticCurveTo(a - z / 2, c - 3.5, a, c); x.quadraticCurveTo(a + z / 2, c + 3.5, a + z, c); x.stroke(); } x.globalCompositeOperation = 'destination-out';
    var hole = function (a, b, r, k, soft) { var g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(0,0,0,' + k + ')'); g.addColorStop(soft, 'rgba(0,0,0,' + k + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, 2 * r, 2 * r); };
    each(function (l, i, n) { x.fillStyle = 'rgba(0,0,0,.1)'; beam(i, n, l); x.fill(); hole(l.sx, l.sy, Math.max(1, spot(n) * l.r + 5), .97, .84); }); hole(b.x, b.y, 27, .5, .4); hole(mo.x, mo.y, 20, .4, .2); hole(D().p.d, 26, 40, .55, .45); hole(D().p.s[0], 590, 30, .3, .3); x.globalCompositeOperation = 'source-over'; x = o; x.drawImage(dk, 0, 0, PO.W, PO.H);
  }
  function lit(a, b, r) { var y = false; each(function (l, i, n) { if (l.r > .5 && hyp(a, b, l.sx, l.sy) < spot(n) + r) y = true; }); return y; }
  function draw(now) {
    var d = D(), p = d.p, sh = performance.now() - shake; x.setTransform(Q, 0, 0, Q, 0, 0); x.clearRect(0, 0, VW, VH); if (!p || !bg) return; var end = d.stage !== 'sail', t = ((end ? Math.min(d.t1 || now, now) : now) - d.t0) / 1000, all = d.got.indexOf(0) < 0, left = d.end - now;
    var b = live() && helm() ? now >= d.t0 && now < d.end ? sail(now) : { x: d.B[0], y: d.B[1], h: d.B[2], v: 0, q: d.Q, a: 0 } : seenBoat(now); if (end) b = { x: d.how === 'home' ? p.d : b.x, y: d.how === 'home' ? PO.Y0 + 16 : b.y, h: d.how === 'home' ? -Math.PI / 2 : b.h, v: 0, q: b.q, a: 0 };
    var want = end ? d.how === 'dawn' ? 1 : d.how === 'home' ? .6 : 0 : Math.max(0, Math.min(1, 1 - left / 22000)) * .75; dark += (want - dark) * .05; if (want < .02 && dark < .03) dark = 0;
    x.save(); x.translate(ox + (sh < 260 ? Math.sin(sh / 14) * 3 * (1 - sh / 260) : 0), oy); x.scale(s, s); x.save(); x.beginPath(); x.rect(P0 - 6, P0 - 8, PO.W - 2 * P0 + 12, PO.H - 2 * P0 + 16); x.clip(); x.drawImage(bg, 0, 0, PO.W, PO.H);
    p.A.forEach(function (o, i) { if (!d.got[i]) lost(o, now, i); }); p.G.forEach(function (g) { log(g, t); }); b.q.forEach(function (q) { duck(q, now, q[0] > b.x); });
    // the moth: ahead of the bow, on its string, towards the nearest light. Without one it sits down in the boat
    var L = lights(), n = end ? null : near(b.x, b.y, L), g = n ? Math.atan2(n[1] - b.y, n[0] - b.x) : b.h, e = n ? Math.min(40, Math.max(15, hyp(n[0], n[1], b.x, b.y))) : 13, bx = b.x + Math.cos(b.h) * 17, by = b.y + Math.sin(b.h) * 17, mx = b.x + Math.cos(g) * e, my = b.y + Math.sin(g) * e; if (hyp(mo.x, mo.y, mx, my) > 160) mo = { x: mx, y: my }; mo.x += (mx - mo.x) * .16; mo.y += (my - mo.y) * .16; if (n) mo.on = now;
    night(b, dark); var glow = function (k, on1) { if (on1) seen[k] = now; return Math.max(0, 1 - (now - (seen[k] || -1e9)) / 4200); };
    // what the lamps have shown stays with you for a few seconds
    p.R.forEach(function (o, i) { var y = lit(o[0], o[1], o[2] * .4), a = glow('r' + i, y); if (a > 0 && !y) { x.globalAlpha = a * .75; stone(o, i, true); x.globalAlpha = 1; } });
    // in the dark: logs make waves, ducks snore, and lost ants blink
    p.G.forEach(function (o, i) { var a = logX(o, t), v = logX(o, t + .1) > a ? -1 : 1; if (lit(a, o[1], 5)) return; x.strokeStyle = 'rgba(170,215,235,.34)'; x.lineWidth = 1.8; x.lineCap = 'round'; for (var k = 0; k < 3; k++) { x.beginPath(); x.arc(a + v * (PO.LOG - 8 + k * 9), o[1], 9, v > 0 ? -.8 : Math.PI - .8, v > 0 ? .8 : Math.PI + .8); x.stroke(); } });
    b.q.forEach(function (q, i) { if (q[2]) { if (!lit(q[0], q[1], 0)) { x.globalAlpha = .55; duck(q, now, q[0] > b.x); x.globalAlpha = 1; } return; } for (var k = 0; k < 3; k++) { var z = (now / 2600 + k / 3 + i * .3) % 1; x.globalAlpha = Math.sin(z * Math.PI) * .75; txt('z', q[0] + 6 + z * 13, q[1] - 10 - z * 22, 9 + z * 8, '#bfe0f2', 'center', 0, 'Baloo'); x.globalAlpha = 1; } });
    p.A.forEach(function (o, i) { if (d.got[i] || lit(o[0], o[1], -8)) return; var z = (now / 1000 + i * 1.7) % 5.2; if (z > 1.25) return; var h = z < .1 || z > .55 && z < .68 || z > 1.15 ? .25 : 1; egg(o[0] - 4.200, o[1] - 4, 2.5, 2.9 * h, '#fff'); egg(o[0] + 4.200, o[1] - 4, 2.5, 2.9 * h, '#fff'); });
    each(function (l, i, m, k) { beam(i, m, l); x.fillStyle = 'rgba(' + LIGHT + ',.19)'; x.fill(); x.beginPath(); x.arc(l.sx, l.sy, spot(m) * l.r, 0, 7); x.fillStyle = 'rgba(' + LIGHT + ',.1)'; x.fill(); x.strokeStyle = col(k); x.globalAlpha = .85; x.lineWidth = k === ME ? 3 : 2; x.stroke(); x.globalAlpha = 1; });
    if (dark > 0) { g = x.createLinearGradient(0, 0, 0, PO.H); g.addColorStop(0, 'rgba(255,170,120,' + dark * .5 + ')'); g.addColorStop(1, 'rgba(255,190,150,0)'); x.fillStyle = g; x.fillRect(0, 0, PO.W, PO.H); }
    // where whoever steers wants to go: everybody sees it
    if (b.a && !end) { var a0 = Math.max(P0 + 8, Math.min(PO.W - P0 - 8, b.a[0])), b0 = Math.max(P0 + 8, Math.min(PO.H - P0 - 8, b.a[1])); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1.8; x.setLineDash([3, 6]); x.beginPath(); x.moveTo(b.x + Math.cos(b.h) * 21, b.y + Math.sin(b.h) * 21); x.lineTo(a0, b0); x.stroke(); x.setLineDash([]); wheelAt(a0, b0, 8.5, '#fff'); }
    var sunk = end && d.how === 'sunk' ? Math.min(1, (now - d.t1) / 1300) : 0; if (sunk) { x.save(); x.translate(b.x, b.y); x.rotate(sunk * 1.1); x.scale(1 - sunk * .8, 1 - sunk * .8); x.translate(-b.x, -b.y); x.globalAlpha = 1 - sunk * .9; } shell(b, now, d.hp, d.got.filter(function (o) { return o; }).length, d.turn); if (sunk) { x.restore(); for (i = 0; i < 5; i++) { x.strokeStyle = 'rgba(255,255,255,' + (.7 * (1 - ((sunk * 2 + i * .2) % 1))) + ')'; x.lineWidth = 2; x.beginPath(); x.arc(b.x + (rnd(i) - .5) * 26, b.y - (sunk * 40 + i * 9) % 34, 2 + i, 0, 7); x.stroke(); } }
    if (!sunk) { x.strokeStyle = 'rgba(255,248,233,.85)'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo((bx + mo.x) / 2, (by + mo.y) / 2 + (n ? 1 : 5), mo.x, mo.y); x.stroke(); var gl = x.createRadialGradient(mo.x, mo.y, 2, mo.x, mo.y, 17); gl.addColorStop(0, 'rgba(255,220,240,.35)'); gl.addColorStop(1, 'rgba(255,220,240,0)'); x.fillStyle = gl; x.fillRect(mo.x - 17, mo.y - 17, 34, 34); wings(mo.x + (n ? Math.sin(now / 130) * 1.6 : 0), mo.y + (n ? Math.cos(now / 170) * 1.6 : 0), g0(n, b), now, !n); }
    fx = fx.filter(function (f) { return performance.now() - f.t < 900; }); fx.forEach(function (f) { var q = (performance.now() - f.t) / 900; x.globalAlpha = 1 - q; if (f.k === 'drops') for (var i = 0; i < 12; i++) { var a = i * .5236; dot(f.x + Math.cos(a) * 34 * q, f.y + Math.sin(a) * 26 * q - 26 * q * (1 - q) * 2, 3.4 * (1 - q * .6), i % 3 ? '#bfe9f5' : '#fff'); } else { x.strokeStyle = GOLD; x.lineWidth = 4 * (1 - q); x.beginPath(); x.arc(f.x, f.y, 12 + 34 * q, 0, 7); x.stroke(); } x.globalAlpha = 1; });
    var i = mine(); if (i >= 0 && d.K.length > 1 && !end) { g = reach(i, d.K.length); x.strokeStyle = col(ME); x.globalAlpha = over1 ? .95 : .4; x.lineWidth = over1 ? 2.6 : 1.6; x.setLineDash([2, 7]); x.lineCap = 'round'; g.forEach(function (y) { if (y > 30 && y < 570) { x.beginPath(); x.moveTo(P0 + 4, y); x.lineTo(PO.W - P0 - 4, y); x.stroke(); } }); x.setLineDash([]); x.globalAlpha = 1; }
    x.restore(); bank(); flag(p.d, now, all); if (all && !end) { x.strokeStyle = GOLD; x.globalAlpha = .55 + .45 * Math.sin(now / 200); x.lineWidth = 3; rr(p.d - 28, 1, 56, 46, 8); x.stroke(); x.globalAlpha = 1; } (d.K || []).forEach(function (k, i) { lighthouse(i, d.K.length, k, lamp[k] && lamp[k].on, now); }); x.restore();
    head(d, now); var h = hint(d, now, n); if (h) { x.font = '800 15px Nun, system-ui, sans-serif'; var tw = Math.min(VW - 24, x.measureText(T(h)).width + 26), hy = Math.min(VH - 6, oy + PO.H * s - 2); rr(VW / 2 - tw / 2, hy - 25, tw, 25, 12.5); x.fillStyle = 'rgba(12,32,40,.72)'; x.fill(); txt(h, VW / 2, hy - 7.5, 15, '#fff', 'center', tw - 18); }
  }
  function g0(n, b) { return n ? Math.atan2(n[1] - mo.y, n[0] - mo.x) : b.h; }
  function wheelAt(a, b, r, c) { x.save(); x.translate(a, b); x.strokeStyle = c; x.lineCap = 'round'; x.lineWidth = r * .24; x.beginPath(); x.arc(0, 0, r * .72, 0, 7); x.stroke(); for (var i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r * 1.15); x.stroke(); } dot(0, 0, r * .22, c); x.restore(); }
  function head(d, now) { // the level, the moon on its way to the morning, and the boats that are left
    var a = VW / 2, wide = Math.min(170, VW * .36), left = d.stage === 'sail' ? d.hold ? d.left : d.end - Math.max(now, d.t0) : d.end - (d.t1 || now), k = Math.max(0, Math.min(1, 1 - left / (d.secs * 1000))), hot = d.stage === 'sail' && left < 15500 && now > d.t0, rtl = I18N.lang === 'ar', x0 = a - wide / 2, X = function (q) { return rtl ? x0 + wide * (1 - q) : x0 + wide * q; }; txt('Level ' + d.lv, 12, 27, 21, '#fff', 'left', VW / 2 - wide / 2 - 20, 'Baloo');
    rr(x0 - 9, 6, wide + 18, 26, 13); var g = x.createLinearGradient(X(0), 0, X(1), 0); g.addColorStop(0, '#15244f'); g.addColorStop(.62, '#4a4a94'); g.addColorStop(.86, '#e893a8'); g.addColorStop(1, '#ffdca6'); x.fillStyle = g; x.fill(); if (hot) { x.strokeStyle = '#fff'; x.globalAlpha = .5 + .5 * Math.sin(now / 130); x.lineWidth = 2.5; x.stroke(); x.globalAlpha = 1; } for (var i = 0; i < 7; i++) dot(X(.05 + i * .085), 12 + (i * 7) % 13, 1, 'rgba(255,255,255,.7)'); dot(X(1) - (rtl ? -2 : 2), 19, 7.5, GOLD); for (i = 0; i < 8; i++) { x.save(); x.translate(X(1) - (rtl ? -2 : 2), 19); x.rotate(i * Math.PI / 4); rr(-1, -11.5, 2, 3, 1); x.fillStyle = GOLD; x.fill(); x.restore(); }
    var m = X(k * .9); dot(m, 19, 9, '#fff8e0'); dot(m - 3, 16.5, 1.8, '#e6dcb8'); dot(m + 3, 21, 1.4, '#e6dcb8'); dot(m + 1.5, 14.5, 1, '#e6dcb8');
    for (i = 0; i < 3; i++) { var u = VW - 21 - (2 - i) * 24, have = i < d.boats; x.globalAlpha = have ? 1 : .3; x.save(); x.translate(u, 19); x.beginPath(); x.moveTo(-10, -4); x.quadraticCurveTo(0, 0, 10, -4); x.quadraticCurveTo(9, 9, 0, 9); x.quadraticCurveTo(-9, 9, -10, -4); x.closePath(); x.fillStyle = have ? '#c98d4f' : '#fff'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.lineJoin = 'round'; x.stroke(); x.beginPath(); x.moveTo(-4, 1); x.lineTo(-3, 6); x.moveTo(4, 1); x.lineTo(3, 6); x.lineWidth = 1.3; x.stroke(); x.restore(); x.globalAlpha = 1; }
  }
  function hint(d, now, n) {
    if (st !== 'play' || d.hold) return ''; if (d.stage === 'end') return d.how === 'home' ? 'Everyone’s home safe!' : d.how === 'sunk' ? 'Glug, glug. There goes the boat' : 'The sun is up, and moths sleep by day'; if (d.stage !== 'sail' || now < d.t0) return ''; var out = d.got.filter(function (o) { return !o; }).length;
    if (helm()) { if (!used) return 'Hold your finger where the boat should go'; if (!n && now - (mo.on || d.t0) > 2200) return 'It’s dark here. The moth needs a light'; } else if (mine() >= 0) { if (!used) return 'Hold your finger on the pond to shine your lamp'; if (over1) return 'Your lamp doesn’t reach any farther'; } else return 'You’ll get a lamp at the next level';
    return out === 0 ? 'Everyone’s aboard. Now to the dock!' : out === 1 ? 'One lost ant to find' : out + ' lost ants to find';
  }

  // ---- words between the levels
  function pict() { // the whole idea in one picture: a lamp, the moth in its light, the boat on the string
    if (I.pic) return I.pic; var c = canvas(840, 270), o = x, now = 700; x = c.getContext('2d'); x.scale(3, 3); rr(0, 0, 280, 90, 16); x.save(); x.clip(); x.fillStyle = '#0f2748'; x.fillRect(0, 0, 280, 90); x.fillStyle = 'rgba(' + LIGHT + ',.5)'; x.beginPath(); x.moveTo(262, 22); x.lineTo(166, 12); x.lineTo(172, 82); x.closePath(); x.fill(); x.save(); x.beginPath(); x.arc(172, 47, 36, 0, 7); x.clip(); x.fillStyle = '#2f9db4'; x.fillRect(130, 0, 90, 90); lily(150, 26, 7, 1); stone([190, 61, 14], 2); x.fillStyle = 'rgba(' + LIGHT + ',.14)'; x.fillRect(130, 0, 90, 90); x.restore();
    x.strokeStyle = GOLD; x.lineWidth = 2.5; x.beginPath(); x.arc(172, 47, 36, 0, 7); x.stroke(); x.save(); x.translate(62, 49); x.scale(1.6, 1.6); x.translate(-62, -49); var k = ME; shell({ x: 62, y: 49, h: 0, v: 30 }, now, 3, 2, k); x.restore(); x.strokeStyle = '#fff8e9'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(90, 49); x.quadraticCurveTo(115, 53, 132, 46); x.stroke(); x.save(); x.translate(142, 45); x.scale(1.5, 1.5); wings(0, 0, 0, 80, false); x.restore(); x.save(); x.translate(262, 26); x.scale(1.35, 1.35); x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(-6, 3); x.lineTo(6, 3); x.lineTo(9, 40); x.lineTo(-9, 40); x.closePath(); x.fillStyle = '#fff8e9'; x.fill(); x.stroke(); x.fillStyle = '#d62e67'; x.fillRect(-6.5, 10, 13, 7); x.fillRect(-7.5, 25, 15, 7); rr(-5.500, -7, 11, 10, 2); x.fillStyle = '#fff3b0'; x.fill(); x.stroke(); x.beginPath(); x.moveTo(-8, -7); x.lineTo(0, -15); x.lineTo(8, -7); x.closePath(); x.fillStyle = '#d62e67'; x.fill(); x.stroke(); x.restore(); x.restore(); x = o; var f = im(of(ME).a), m = img('/app/ants/tiny.svg'), u = c.toDataURL(); if (f.complete && f.naturalWidth && m.complete && m.naturalWidth) I.pic = u; return u;
  }
  var NEW = { 6: '<p><b>New:</b> logs drift across the pond. Watch for their ripples.</p>', 11: '<p><b>New:</b> ducks sleep on the pond. Light wakes them, and then they swim after it.</p>' };
  function how() { var n = D().lv > 10 ? NEW[11] : D().lv > 5 ? NEW[6] : ''; return '<div class="hw"><img class="mpic" alt="" src="' + pict() + '"><p>It’s night on the pond. One of you <b>steers the boat</b>, everyone else <b>shines a lamp</b>.</p><p>A moth tows the boat, and moths fly to the <b>nearest light</b>. No light, no ride. So show the rocks, but don’t lead the moth onto them!</p><p>Pick up the lost ants and reach the dock <b>before sunrise</b>. After <b>3 bumps</b> the boat sinks. You have <b>3 boats</b> in all.</p>' + n + '</div>'; }
  function crewRow() { var d = D(); return '<div class="mrd">' + S.P.filter(function (p) { return p.on; }).map(function (p) { return '<span class="' + (d.ok[p.k] ? 'on' : '') + '">' + face(p) + (d.turn === p.k ? WHEEL : LAMP) + '<i>✓</i></span>'; }).join('') + '</div>'; }
  var WHEEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="6"/><path d="M12 2v20M3.300 7l17.400 10M3.300 17L20.700 7"/></svg>', LAMP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21h6l-1-11h-4zM9 10V6l3-3 3 3v4zM19 5l2.500-1M19 9l2.500 1M5 5L2.500 4M5 9l-2.500 1"/></svg>';
  function ready(t) {
    var d = D(), P = S.P.filter(function (p) { return p.on && !d.ok[p.k] && p.k !== ME; }), me = d.turn === ME; return '<p class="mwho">' + (me ? 'You steer this time' : esc(of(d.turn).name) + ' steers this time') + '</p>' + crewRow() + '<button class="btn" data-r="ok"' + (d.ok[ME] ? ' disabled>' + (P.length === 1 ? 'Waiting for ' + esc(P[0].name) : 'Waiting for the others') : '>' + t) + '</button>' + (me && !d.ok[ME] ? '<button class="btn sec" data-r="pass">I’d rather shine a lamp</button>' : '');
  }
  function sec(n) { return n === 1 ? '1 second' : n + ' seconds'; }
  Games.moth = {
    name: 'Moth Ahoy', first: '1', how: 'One of you steers a little boat in the dark. The others shine their lamps, and a moth tows the boat to the light. It takes at least two: 2 to 8 players.',
    wait: function (on) { return on.length < 2 ? 'Waiting for one more' : ''; },
    lobby: function () { var o = opt || '1'; return '<div class="lvs">' + [['1', 'Rocks'], ['6', 'Logs'], ['11', 'Ducks']].map(function (a) { return '<button data-o="' + a[0] + '" class="' + (a[0] === o ? 'on' : '') + '">' + a[1] + '<small>Level ' + a[0] + '</small></button>'; }).join('') + '</div>'; },
    begin: function () {
      menu = ''; w = null; finger = null; lamp = {}; B = []; seen = {}; ate = {}; fx = []; was = {}; dark = 0; $('game').innerHTML = '<div id="mth"><canvas></canvas></div>'; cv = $('mth').firstChild; x = cv.getContext('2d');
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); ['touchstart', 'contextmenu'].forEach(function (n) { cv.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); }); /* a finger that stays down must not open anything */ ['tiny', 'wave'].forEach(function (n) { img('/app/ants/' + n + '.svg'); }); size();
    },
    resize: size,
    state: function (prev, again) {
      var d = D(), o = prev && prev.phase === 'play' ? prev.D : null, i; if (was.n !== d.n) { was = { n: d.n }; w = null; finger = null; lamp = {}; B = []; seen = {}; ate = {}; fx = []; used = false; tick = 0; mo = { x: d.B ? d.B[0] : 0, y: d.B ? d.B[1] - 13 : 0, on: d.t0 }; paint(); }
      if (was.t0 !== d.t0 || was.turn !== d.turn || again) { was.t0 = d.t0; w = null; if (d.stage === 'sail' && was.turn && was.turn !== d.turn && o && o.n === d.n && o.stage === 'sail') { finger = null; used = false; toast(helm() ? 'You steer now' : of(d.turn).name + ' steers now', 2400); if (helm()) sfx('turn'); } was.turn = d.turn; } if (!live()) finger = null;
      if (d.stage === 'sail' && d.L) for (i in d.L) if (i !== ME && !lamp[i] && d.L[i][2]) lamp[i] = { x: d.L[i][0], y: d.L[i][1], sx: d.L[i][0], sy: d.L[i][1], on: 1, at: Date.now(), r: 0 }; if (o && o.n === d.n && o.K && d.K && o.K.join() !== d.K.join()) point();
      if (o && o.n === d.n && o.got && d.got) { d.got.forEach(function (g, i) { if (g && !o.got[i]) { fx.push({ k: 'ring', x: d.p.A[i][0], y: d.p.A[i][1], t: performance.now() }); sfx('got'); if (d.got.indexOf(0) < 0) setTimeout(function () { sfx('turn'); }, 350); } }); if (d.hp < o.hp && !helm()) bump(d.B[0], d.B[1]); }
      if (o && d.stage === 'end' && o.stage === 'sail') { if (d.how === 'home') { sfx('win'); confetti(); } else if (d.how === 'sunk') [330, 262, 196, 131].forEach(function (f, i) { tone(f, i * .16, .24, .1); }); else [523, 659, 587, 784].forEach(function (f, i) { tone(f, i * .14, .3, .07, 'sine'); }); }
      if (d.stage === 'ready' && menu === 'how') menu = ''; if (st === 'done') menu = '';
    },
    msg: function (m) {
      var d = D(); if (!live()) return; if (m.op === 'l' && m.k !== ME && Number.isFinite(m.x) && Number.isFinite(m.y)) { var l = lamp[m.k] || (lamp[m.k] = { x: m.x, y: m.y, sx: m.x, sy: m.y, on: 0, at: 0, r: 0 }); if (m.on && !l.on) { l.sx = m.x; l.sy = m.y; } l.x = m.x; l.y = m.y; l.on = m.on; l.at = Date.now(); }
      if (m.op === 'b' && !helm() && Number.isFinite(m.x) && Array.isArray(m.q)) { B.push({ t: m.t, x: m.x, y: m.y, h: m.h, v: m.v, q: m.q, a: m.a }); if (B.length > 14) B.shift(); d.B = [m.x, m.y, m.h, m.v]; d.Q = m.q; }
    },
    chip: function (p) { return D().turn === p.k ? WHEEL : LAMP; }, score: function () { return ''; }, won: function () { return D().res && D().res.won; },
    frame: function (dt) {
      if (!cv || !D()) return; var d = D(), now = clock(); if (live()) count(d.t0, helm() ? 'You steer' : 'You shine a lamp'); else count(0); if (!d.p) return x.clearRect(0, 0, cv.width, cv.height); swing(dt); if (live()) { if (finger) point(); var q = Math.ceil((d.end - now) / 1000); if (now > d.t0 && q > 0 && q <= 10 && q !== tick) { tick = q; tone(q < 4 ? 1500 : 1150, 0, .06, .06); } } draw(now);
    },
    panel: function () {
      var d = D(), x1 = '<button class="btn pl" data-r="shut">Close</button>'; if (menu === 'set') return '<h2>Settings</h2><div class="pick"><button data-r="how"><span>How to play</span></button><button data-r="snd" role="switch" aria-checked="' + sound + '"><span>Sound effects</span><s class="' + (sound ? 'on' : '') + '"></s></button></div>' + x1;
      if (menu === 'how') return '<h2>How to play</h2>' + how() + '<button class="btn" data-r="shut">Got it</button>';
      if (d.hold) return '<h2>Waiting for a teammate</h2><p>The moon waits too. Nobody can do this alone.</p><button class="btn" data-r="invite">Send an invite</button><p style="margin:12px 0 0">Table code <span class="code" translate="no">' + N.room + '</span></p><button class="btn pl" data-r="quit">Back</button>';
      if (d.stage !== 'ready') return ''; if (d.why === 'new') return '<h2>How to play</h2>' + how() + ready('I’m ready');
      if (d.why === 'home') return '<h2>Safe and sound!</h2><p>' + (d.spare ? 'Everyone’s home, ' + sec(d.spare) + ' before sunrise.' : 'Everyone’s home, just before sunrise!') + '</p>' + (NEW[d.lv] ? '<div class="hw">' + NEW[d.lv] + '</div>' : '') + ready('On to level ' + d.lv);
      return '<h2>' + (d.why === 'sunk' ? 'Glug, glug!' : 'Good morning!') + '</h2><p><span>' + (d.why === 'sunk' ? 'Three bumps were too many for this boat.' : 'The sun came up before you were home.') + '</span> <span>' + (d.boats === 1 ? 'This is your last boat.' : 'You still have 2 boats.') + '</span> <span>It’s the same pond again, with a little more time.</span></p>' + ready('Try again');
    },
    over: function (b) {
      if (menu) return this.panel(); var d = D(), r = d.res, n = r.ponds; return ant('ant') + '<h2>' + (r.won ? 'Every ant is home!' : d.boats < 1 ? 'No boats left' : 'The pond is quiet') + '</h2><p>' + (r.won ? 'You did it together, all the way to level 15.' : n < 1 ? 'The first pond wins this time.' : n === 1 ? 'You crossed 1 pond together.' : 'You crossed ' + n + ' ponds together.') + '</p><div class="wn">' + S.P.filter(function (p) { return p.in; }).map(function (p) { return face(p); }).join('') + '</div>' +
        (r.won ? '' : '<button class="btn" data-r="more"' + (S.P.filter(function (p) { return p.on; }).length < 2 ? ' disabled>Waiting for one more' : '>Try level ' + d.lv + ' again') + '</button>') + '<button class="btn' + (r.won ? '' : ' sec') + '" data-r="again">' + (r.won ? 'Play again' : 'Choose another level') + '</button>' + b;
    },
    gear: function () { if (st === 'lobby') return; menu = 'set'; panel(); }, shut: function () { menu = ''; panel(); },
    act: function (a) { if (a === 'ok') send({ op: 'ok', n: D().n }); else if (a === 'pass') send({ op: 'pass', n: D().n }); else if (a === 'more') send({ op: 'more' }); else if (a === 'how') { menu = 'how'; panel(); } else if (a === 'snd') { flip(); panel(); } else if (a === 'shut') this.shut(); },
    dbg: function () { return { PO: PO, down: down, move: move, up: up, at: function (a, b) { return [ox + a * s, oy + b * s]; }, get lamp() { return lamp; }, get w() { return w; }, get B() { return B; }, get size() { return { s: s, ox: ox, oy: oy }; }, seenBoat: seenBoat, lights: lights, pict: pict }; }
  };
})();
