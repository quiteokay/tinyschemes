// Flappy Flock: up to 8 birds fly the same course at the same moment, side by side. Each phone flies its own bird and tells the table
// when it flaps and when it crashes; everybody else's bird is drawn from those flaps. The computers fly here too, from the same seed,
// so every phone sees them do the same. What the table does is in server/src/party.js (flap); the numbers in FL must match its FL
(function () {
  var FL = { BX: 100, R: 11, V: 150, X0: 420, SP: 210, PW: 62, GROUND: 540, G: 1700, FLAP: -470, VMAX: 620, CEIL: -20, Y0: 250, W: 360, H: 600, LAG: 120 };
  var cv, x, s = 1, VW = 360, VH = 600, oy = 0, C = [], seed = -1, F = {}, me = null, chk = 0, bots = {}, gone = {}, pops = [], seenPass = 0, auto = false, flapAt0 = 0;
  // ---- the course: the same pipes on every phone
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gap(i) { return Math.max(128, 176 - i * 1.2); }
  function pipe(i) {
    if (seed !== S.D.seed) { seed = S.D.seed; C = []; C.r = rng(seed); }
    while (C.length <= i) { var n = C.length, g = gap(n), lo = 60 + g / 2, hi = FL.GROUND - 50 - g / 2, prev = n ? C[n - 1].c : 300; C.push({ c: Math.max(lo, Math.min(hi, prev + (C.r() - .5) * 230)), g: g }); }
    return C[i];
  }
  function dist(t) { return FL.V * Math.max(0, t - S.D.t0) / 1000; }
  function passed(t) { return Math.max(0, Math.floor((dist(t) + FL.BX - FL.R - FL.X0 - FL.PW) / FL.SP) + 1); }
  function hit(d, y) { // does a bird at this height, this far along, touch a pipe or the ground?
    if (y + FL.R >= FL.GROUND) return true; var bx = d + FL.BX, i0 = Math.max(0, Math.floor((bx - FL.R - FL.X0 - FL.PW) / FL.SP));
    for (var i = i0; i <= i0 + 1; i++) {
      var px = FL.X0 + i * FL.SP; if (bx + FL.R <= px || bx - FL.R >= px + FL.PW) continue; var p = pipe(i), cx = Math.max(px, Math.min(bx, px + FL.PW)), top = p.c - p.g / 2, bot = p.c + p.g / 2;
      var ty = Math.min(y, top), by = Math.max(y, bot); if ((cx - bx) * (cx - bx) + (ty - y) * (ty - y) < FL.R * FL.R || (cx - bx) * (cx - bx) + (by - y) * (by - y) < FL.R * FL.R) return true;
    }
    return false;
  }
  // ---- a bird is where its last flap sends it: the same sum on every phone
  function yAt(f, t) { var q = Math.max(0, (t - f[0]) / 1000), s1 = (FL.VMAX - FL.FLAP) / FL.G, y = q <= s1 ? f[1] + FL.FLAP * q + FL.G * q * q / 2 : f[1] + FL.FLAP * s1 + FL.G * s1 * s1 / 2 + FL.VMAX * (q - s1); return Math.max(FL.CEIL, y); }
  function vyAt(f, t) { return Math.min(FL.VMAX, FL.FLAP + FL.G * Math.max(0, (t - f[0]) / 1000)); }
  function y0(k) { var i = S.P.findIndex(function (p) { return p.k === k; }), n = S.P.length; return FL.Y0 + (Math.max(0, i) - (n - 1) / 2) * 34; } // everybody starts at their own height, so nobody hides behind anybody
  function flaps(k) { return F[k] || (F[k] = [[S.D.t0, y0(k)]]); }
  function lastFlap(k, t) { var L = flaps(k), f = L[0]; for (var i = 0; i < L.length; i++) if (L[i][0] <= t) f = L[i]; return f; }
  function addFlap(k, f) { var L = flaps(k); if (L.some(function (g) { return g[0] === f[0]; })) return; L.push(f); L.sort(function (a, b) { return a[0] - b[0]; }); if (L.length > 10) L.shift(); }
  // ---- the computers: they aim for the middle of each gap, until the pipe they're meant to hit (S.D.B, from the table)
  var H = 1 / 120;
  function bot(k) {
    var b = bots[k]; if (!b) { b = bots[k] = { t: S.D.t0, y: y0(k), vy: FL.FLAP, r: rng(S.D.seed ^ (k.charCodeAt(3) * 7919)), aim: {}, dead: 0, last: S.D.t0 }; }
    return b;
  }
  function botTo(k, t) {
    var b = bot(k), B = S.D.B[k]; if (!B) return b;
    while (b.t + H * 1000 <= t) {
      b.t += H * 1000; if (b.dead) { b.vy = Math.min(FL.VMAX, b.vy + FL.G * H); b.y = Math.min(FL.GROUND - FL.R, b.y + b.vy * H); continue; }
      var d = dist(b.t), bx = d + FL.BX, i = Math.max(0, Math.floor((bx - FL.R - FL.X0 - FL.PW) / FL.SP) + 1), p = pipe(i), tg;
      if (i >= B.n) tg = p.c - p.g / 2 - 10; // the one it's meant to hit: too high
      else { if (b.aim[i] === undefined) { var lo = 84 - p.g / 2, hi = p.g / 2 - 19; b.aim[i] = lo + b.r() * (hi - lo); } tg = p.c + b.aim[i]; }
      if (b.y > tg && b.vy > 0) { b.vy = FL.FLAP; b.last = b.t; }
      b.vy = Math.min(FL.VMAX, b.vy + FL.G * H); b.y = Math.max(FL.CEIL, b.y + b.vy * H); if (hit(d, b.y)) { b.dead = b.t; b.dd = d; }
    }
    return b;
  }
  // ---- my bird
  function myY(t) { return yAt(lastFlap(ME, t), t); }
  function tap() {
    var D = S && S.D, now = clock(); if (st !== 'play' || !me || me.dead || now < D.t0) return; var f = [Math.round(now), Math.round(myY(now) * 10) / 10]; addFlap(ME, f); flapAt0 = performance.now(); send({ op: 'f', t: f[0], y: f[1] }); tone(760, 0, .07, .06, 'sine'); tone(1020, .03, .06, .04, 'sine');
  }
  function crash(t) { me.dead = t; me.dd = dist(t); me.y = myY(t); var n = passed(t); me.n = n; send({ op: 'dead', t: Math.round(t), s: n }); sfx('oops'); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {} }
  function size() { if (!cv) return; var b = cv.parentElement, d = Math.min(3, devicePixelRatio || 1), w = b.clientWidth, h = b.clientHeight; s = Math.min(w / FL.W, h / FL.H); if (h / (w / FL.W) >= FL.H) s = w / FL.W; VW = w / s; VH = h / s; oy = VH - FL.H; cv.width = w * d; cv.height = h * d; x.setTransform(d * s, 0, 0, d * s, 0, 0); }
  // ---- drawing
  function bird(k, y, ang, wing, alpha, dead, sx) {
    var p = of(k), i = im(p.a), r = 17, c = col(k); x.save(); x.globalAlpha = alpha; x.translate(sx, y + oy); x.rotate(ang);
    x.fillStyle = dead ? '#9aa3a8' : '#ffd23f'; x.beginPath(); x.ellipse(-15, 4 - wing * 5, 9, 5, -.4 - wing * .7, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1.5; x.stroke(); // the wing behind
    x.fillStyle = '#f08a24'; x.beginPath(); x.moveTo(r - 2, -4); x.lineTo(r + 9, 1); x.lineTo(r - 2, 6); x.fill(); // beak
    if (k === ME && !dead) { x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(0, 0, r + 3, 0, 7); x.fill(); } x.fillStyle = c; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); if (i.complete && i.naturalWidth) { x.save(); x.beginPath(); x.arc(0, 0, r - 2.5, 0, 7); x.clip(); x.drawImage(i, -r, -r, r * 2, r * 2); x.restore(); }
    if (dead) { x.fillStyle = 'rgba(80,90,95,.35)'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }
    x.fillStyle = dead ? '#c9cfd2' : '#ffe27a'; x.beginPath(); x.ellipse(-17, 8 - wing * 9, 9, 4.5, -.2 - wing * .9, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.3)'; x.stroke(); // the wing in front
    x.restore();
  }
  var tags = []; function tag(k, y, sx, a) { if (tags.some(function (t) { return Math.abs(t - y) < 17; })) return; tags.push(y); var n = T(k === ME ? 'You' : of(k).name); x.globalAlpha = a; x.font = '800 12px Nun, system-ui'; x.textAlign = 'right'; var w = x.measureText(n).width + 10, r = sx - 30; x.fillStyle = col(k); x.beginPath(); x.roundRect ? x.roundRect(r - w, y + oy - 8, w, 16, 8) : x.rect(r - w, y + oy - 8, w, 16); x.fill(); x.fillStyle = '#fff'; x.fillText(n, r - 5, y + oy + 4); x.globalAlpha = 1; }
  function scene(d) {
    var g = x.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#5fb7e8'); g.addColorStop(.75, '#bfe6f7'); g.addColorStop(1, '#e8f6fb'); x.fillStyle = g; x.fillRect(0, 0, VW, VH);
    x.fillStyle = 'rgba(255,255,255,.85)'; for (var i = -1; i < VW / 150 + 2; i++) { var cx = i * 150 - (d * .15 % 150), cy = oy + 70 + (i * 37 % 3) * 40 + (Math.floor(d * .15 / 150) + i) % 2 * 30; x.beginPath(); x.arc(cx, cy, 18, 0, 7); x.arc(cx + 20, cy - 8, 22, 0, 7); x.arc(cx + 42, cy, 17, 0, 7); x.fill(); }
    x.fillStyle = '#9ccf8a'; x.beginPath(); x.moveTo(0, FL.GROUND + oy); for (var h = -1; h <= VW / 40 + 2; h++) { var hx = h * 40 - (d * .4 % 40), k = Math.floor(d * .4 / 40) + h; x.lineTo(hx, FL.GROUND + oy - 34 - Math.abs(Math.sin(k * 1.7)) * 30); } x.lineTo(VW, FL.GROUND + oy); x.fill(); // far hills
    x.fillStyle = '#c9b48a'; for (var b = -1; b <= VW / 90 + 2; b++) { var bx = b * 90 - (d * .6 % 90), q = Math.floor(d * .6 / 90) + b, bh = 30 + q * 53 % 4 * 9; x.fillRect(bx, FL.GROUND + oy - bh, 44, bh); x.fillStyle = '#b39d72'; x.fillRect(bx - 3, FL.GROUND + oy - bh - 4, 50, 5); x.fillStyle = '#c9b48a'; } // a little town in the distance
    var i0 = Math.max(0, Math.floor((d - FL.X0 - FL.PW) / FL.SP)); for (var n = i0; n < i0 + VW / FL.SP + 2; n++) {
      var p = pipe(n), px = FL.X0 + n * FL.SP - d, t = p.c - p.g / 2 + oy, bt = p.c + p.g / 2 + oy, pg = x.createLinearGradient(px, 0, px + FL.PW, 0); if (px > VW || px + FL.PW < 0) continue;
      pg.addColorStop(0, '#4aa832'); pg.addColorStop(.35, '#7ad65a'); pg.addColorStop(1, '#3b8a27'); x.fillStyle = pg; x.fillRect(px, -5, FL.PW, t + 5); x.fillRect(px, bt, FL.PW, FL.GROUND + oy - bt);
      x.fillRect(px - 4, t - 22, FL.PW + 8, 22); x.fillRect(px - 4, bt, FL.PW + 8, 22); x.strokeStyle = '#2b641c'; x.lineWidth = 2; x.strokeRect(px - 4, t - 22, FL.PW + 8, 22); x.strokeRect(px - 4, bt, FL.PW + 8, 22); x.strokeRect(px, -5, FL.PW, t - 17); x.strokeRect(px, bt + 22, FL.PW, FL.GROUND + oy - bt - 22);
    }
    x.fillStyle = '#ded895'; x.fillRect(0, FL.GROUND + oy, VW, VH - FL.GROUND - oy); x.fillStyle = '#73bf2e'; x.fillRect(0, FL.GROUND + oy, VW, 12); x.fillStyle = '#5ea524'; for (var s2 = -1; s2 < VW / 24 + 2; s2++) { var sx = s2 * 24 - d % 24; x.beginPath(); x.moveTo(sx, FL.GROUND + oy + 12); x.lineTo(sx + 12, FL.GROUND + oy + 12); x.lineTo(sx + 6, FL.GROUND + oy); x.fill(); }
    x.fillStyle = 'rgba(160,140,80,.35)'; for (var s3 = -1; s3 < VW / 30 + 2; s3++) x.fillRect(s3 * 30 - d % 30, FL.GROUND + oy + 22, 14, 4);
  }
  function txt(t, y, size, c) { t = T(t); x.font = '800 ' + size + 'px Baloo, system-ui'; x.textAlign = 'center'; x.lineWidth = size / 6; x.strokeStyle = 'rgba(40,40,40,.55)'; x.strokeText(t, VW / 2, y); x.fillStyle = c || '#fff'; x.fillText(t, VW / 2, y); }
  Games.flap = {
    name: 'Flappy Flock', bots: true, few: 0, linger: 1800, how: 'Everyone flies the same course at the same time, side by side. Tap to flap through the gaps in the pipes. Hit a pipe or the ground and you’re out. The bird that gets the farthest wins.',
    begin: function () {
      F = {}; bots = {}; gone = {}; pops = []; seed = -1; auto = false; me = { dead: 0 }; chk = 0; seenPass = 0; $('game').innerHTML = '<div id="flp"><canvas></canvas></div>'; cv = $('flp').firstChild; x = cv.getContext('2d'); size();
      $('flp').addEventListener('pointerdown', function (e) { e.preventDefault(); tap(); }); Games.flap.state();
    },
    state: function (prev) {
      var D = S.D; for (var k in D.F) if (k !== ME || !F[k]) addFlap(k, D.F[k]); var mp = S.P.filter(function (p) { return p.k === ME; })[0];
      if (st === 'play' && mp && !mp.in && me && !me.dead) { me.dead = Math.min(clock(), mp.t || clock()); me.dd = dist(me.dead); me.y = myY(me.dead); me.n = mp.w; } // the table says I'm down (no flaps for a while)
      if (st === 'play' && mp && mp.in && me && me.dead && !prev) me.dead = 0;
      S.P.forEach(function (p) { if (!p.in && p.t && !gone[p.k] && st === 'play') { gone[p.k] = 1; if (p.k !== ME && prev && !p.bot) pops.push({ t: p.name + ' crashed!', l: 1.2 }); } });
    },
    msg: function (m) { if (m.op === 'f' && m.k !== ME && typeof m.t === 'number' && typeof m.y === 'number') addFlap(m.k, [m.t, m.y]); },
    chip: function (p) { return st === 'play' && p.in ? '' : p.w; }, score: function (p) { return p.w + (p.w === 1 ? ' pipe' : ' pipes'); },
    result: function () { var b = Math.max.apply(null, S.P.map(function (p) { return p.w; })); return (S.P.length === 1 ? 'You flew through ' + b + (b === 1 ? ' pipe' : ' pipes') + '. ' : 'The best flight: ' + b + (b === 1 ? ' pipe' : ' pipes') + '. ') + (b >= 50 ? 'You were born to fly.' : b >= 25 ? 'Soaring!' : b >= 10 ? 'Nice flying.' : b >= 3 ? 'Getting the hang of it.' : 'More of a chicken, really.'); },
    frame: function () {
      if (!cv) return; var D = S.D, now = clock(), play = st === 'play', early = play && count(D.t0, 'Get ready'), tr = now - FL.LAG, mp = S.P.filter(function (p) { return p.k === ME; })[0] || {};
      // my own crash, checked in small steps so a fast bird can't slip through a pipe
      if (play && now >= D.t0 && me && !me.dead && mp.in) { var from = Math.max(D.t0, chk || D.t0); for (var t = from; t <= now; t += 4) if (hit(dist(t), myY(t))) { crash(t); break; } chk = now; }
      if (auto && play && me && !me.dead && now >= D.t0) { var bx = dist(now) + FL.BX, i = Math.max(0, Math.floor((bx - FL.R - FL.X0 - FL.PW) / FL.SP) + 1), pp = pipe(i); if (myY(now) > pp.c + 22 && vyAt(lastFlap(ME, now), now) > 0) tap(); }
      var d = play ? dist(now) : (me && me.dd) || dist(Math.min(now, D.end)); scene(d);
      if (play && me && !me.dead && now >= D.t0) { var np = passed(now); if (np > seenPass) { seenPass = np; tone(1180, 0, .09, .07, 'sine'); tone(1570, .06, .12, .06, 'sine'); } }
      // everybody else first, a little see-through, then me on top
      var mine = null; tags = []; S.P.forEach(function (p) {
        var k = p.k, y, ang, wing, dd = 0, dead = false, f;
        if (now < D.t0) { y = y0(k) + Math.sin(now / 260 + k.length) * 7; ang = 0; wing = (Math.sin(now / 90) + 1) / 2; }
        else if (p.bot) { var b = botTo(k, now); y = b.y; dead = !!b.dead; dd = dead ? d - b.dd : 0; ang = Math.max(-.45, Math.min(1.3, b.vy / 520)); wing = Math.max(0, 1 - (b.t - b.last) / 220); }
        else {
          var at = k === ME ? now : tr; if (k === ME && me.dead) { dead = true; at = Math.min(now, me.dead + 2000); } else if (!p.in && p.t) { dead = true; at = Math.min(tr, p.t + 2000); }
          f = lastFlap(k, at); y = yAt(f, at); if (dead) { var td = k === ME ? me.dead : p.t, fy = yAt(lastFlap(k, td), td), q = Math.max(0, (at - td) / 1000); y = Math.min(FL.GROUND - FL.R, fy + 900 * q * q); dd = d - dist(td); } // a crashed bird tumbles to the ground and is left behind
          ang = dead ? Math.min(1.6, .4 + (at - (k === ME ? me.dead : p.t)) / 300) : Math.max(-.45, Math.min(1.3, vyAt(f, at) / 520)); wing = dead ? 0 : Math.max(0, 1 - (at - f[0]) / 220);
        }
        var sx = FL.BX - dd; if (sx < -30) return; var o = { k: k, y: y, ang: ang, wing: wing, dead: dead, sx: sx };
        if (k === ME) mine = o; else { bird(k, y, ang, wing, dead ? .45 : .62, dead, sx); if (!dead) tag(k, y, sx, .8); }
      });
      if (mine) { bird(ME, mine.y, mine.ang, mine.wing, 1, mine.dead, mine.sx); if (now < D.t0 && S.P.length > 1) tag(ME, mine.y, mine.sx, 1); }
      var sc = me && me.dead ? me.n : mp.in === false ? mp.w : passed(now); txt(String(sc || 0), oy + 64, 52);
      if (play && !early && now < D.t0 + 1600 && !(me && me.dead)) txt('Tap to flap!', oy + 300, 30, '#ffe27a');
      if (play && me && me.dead) { var left = S.P.filter(function (p) { return p.in; }); txt(me.n + (me.n === 1 ? ' pipe!' : ' pipes!'), oy + 230, 34, '#ffe27a'); if (left.length) txt(left.length === 1 ? 'Watching ' + (left[0].k === ME ? 'you' : left[0].name) + '…' : 'Watching the others…', oy + 270, 20); }
      pops.forEach(function (o, i) { o.l -= .012; x.globalAlpha = Math.max(0, Math.min(1, o.l)); txt(o.t, oy + 120 + i * 26, 20, '#ffd0d8'); x.globalAlpha = 1; }); pops = pops.filter(function (o) { return o.l > 0; });
    },
    resize: size,
    dbg: function () { return { flaps: function (k) { return (F[k] || []).length; }, tap: tap, auto: function (v) { auto = v !== false; }, y: function () { return myY(clock()); }, dead: function () { return me && me.dead; }, passed: function () { return passed(clock()); }, pipe: pipe, hit: hit, botTo: botTo, FL: FL }; }
  };
  document.addEventListener('keydown', function (e) { if (G === Games.flap && (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tap(); } });
})();
