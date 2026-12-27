// Sachertorte Stack: one cake, everybody adds a layer in turn. What the referee does with a layer is in server/src/party.js
(function () {
  var W = 360, LH = 22, cv, x, H = 540, cam = 0, fall = [], pops = [], flash = 0, seen = -1, held = null, glaze = 0;
  function layerX(D, now) { var w = D.L[D.L.length - 1].w, lo = -.4 * w, len = W - .2 * w, v = Math.min(330, 114 + D.L.length * 4.3) / 1000, s = Math.max(0, now - D.t0) * v % (2 * len), p = lo + (s < len ? s : 2 * len - s); return D.L.length % 2 ? p : W - w - p; }
  function hearts(p) { return p.in ? '<i>' + (p.hp > 1 ? '❤️❤️' : '❤️') + '</i>' : '<i>out</i>'; }
  Games.hearts = hearts;
  function size() { if (!cv) return; var b = cv.parentElement, d = Math.min(3, devicePixelRatio || 1), s = b.clientWidth / W; H = b.clientHeight / s; cv.width = b.clientWidth * d; cv.height = b.clientHeight * d; x.setTransform(d * s, 0, 0, d * s, 0, 0); }
  function yOf(i) { return H - 62 - i * LH; }
  function layer(l, t, w, i) { var g = x.createLinearGradient(0, t, 0, t + LH); g.addColorStop(0, i % 2 ? '#5a3322' : '#4f2c1d'); g.addColorStop(1, '#3c2014'); x.fillStyle = g; x.fillRect(l, t + 4, w, LH - 4); x.fillStyle = '#e7902f'; x.fillRect(l, t, w, 4); x.fillStyle = 'rgba(255,255,255,.06)'; for (var k = 6; k < w - 4; k += 11) x.fillRect(l + k, t + 9 + k * 7 % 7, 2, 2); }
  function dot(k, cx, cy, r) { var i = im(of(k).a); x.fillStyle = col(k); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); if (!i.complete || !i.naturalWidth) return; x.save(); x.beginPath(); x.arc(cx, cy, r - 1.4, 0, 7); x.clip(); x.drawImage(i, cx - r, cy - r, r * 2, r * 2); x.restore(); }
  function tap() { var D = S && S.D; if (st !== 'play' || D.turn !== ME || held || clock() < D.t0) return; held = { n: D.n, x: layerX(D, clock()), at: Date.now() }; send({ op: 'drop', n: D.n, x: held.x }); }
  Games.stack = {
    name: 'Sachertorte Stack', linger: 1900, first: 'x', how: 'One cake, and everyone adds a layer in turn. Tap when it lines up: whatever hangs over is sliced off. Miss the cake twice and you’re out. Last baker standing wins.',
    begin: function () { fall = []; pops = []; cam = 0; seen = S.D.n; held = null; glaze = 0; $('game').innerHTML = '<div class="say" id="who"></div><div id="stk"><canvas></canvas></div>'; cv = $('stk').firstChild; x = cv.getContext('2d'); size(); $('stk').addEventListener('pointerdown', function (e) { e.preventDefault(); tap(); }); },
    state: function (prev) {
      var D = S.D, L = D.last; if (held && (D.n !== held.n || st === 'done')) held = null;
      if (L && (D.n !== seen || (prev && prev.phase === 'play' && st === 'done'))) { seen = D.n; var y = L.i; if (L.r === 'miss') { fall.push({ x: L.x, w: L.w, i: y, vy: 0, dy: 0, r: 0, vr: .04 }); sfx('oops'); pops.push({ t: (L.k === ME ? 'You missed!' : of(L.k).name + ' missed!'), y: y, l: 1.3 }); } else if (L.r === 'cut') { fall.push({ x: L.x, w: L.w, i: y, vy: 0, dy: 0, r: 0, vr: L.left ? -.05 : .05 }); tone(330, 0, .22); } else { flash = 1; tone(660 + Math.min(8, L.run) * 60, 0, .3); pops.push({ t: L.run > 2 ? '✨ Perfekt! ×' + L.run : '✨ Perfekt!', y: y, l: 1 }); } if (D.turn === ME && st === 'play' && !D.solo) sfx('turn'); }
    },
    msg: function () {}, chip: hearts, score: function (p) { return p.w + (p.w === 1 ? ' layer' : ' layers'); }, result: function () { var n = S.D.L.length - 1; return (S.D.solo ? 'You stacked ' : 'The cake is ') + n + (n === 1 ? ' layer' : ' layers') + (S.D.solo ? '. ' : ' tall. ') + (n >= 40 ? 'Hotel-worthy. Serve it with a mountain of Schlagobers.' : n >= 20 ? 'Magnificent. Perfect with a Melange.' : n >= 10 ? 'A respectable Torte.' : 'More of a pancake, really.'); },
    frame: function (dt) {
      if (!cv) return; var D = S.D, now = clock(), k = dt * 60, me = D.turn === ME, w = $('who'), left = S.due - now; if (st === 'play') { count(D.n === 0 ? D.t0 : 0); var s = (me ? D.solo ? 'Tap to drop the layer' : 'Your turn: tap to drop' : of(D.turn).name + '’s turn') + (now > D.t0 && left < 6000 ? '<s style="transform:scaleX(' + Math.max(0, left / 6000).toFixed(3) + ')"></s>' : ''); if (w._h !== s) { w._h = s; w.innerHTML = s; w.className = 'say' + (me ? ' me' : ''); } } else { count(0); w.className = 'say'; w.textContent = 'The cake is done!'; w._h = ''; }
      if (held && Date.now() - held.at > 2500) held = null;
      x.clearRect(0, 0, W, H); x.fillStyle = '#f4e8d4'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(160,110,60,.10)'; for (var q = 0; q < W; q += 28) x.fillRect(q, 0, 12, H);
      cam += (Math.max(0, D.L.length * LH - H * .55) - cam) * (1 - Math.pow(.88, k)); x.save(); x.translate(0, cam); var py = yOf(0) + LH; x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.ellipse(W / 2, py + 14, W * .44, 16, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(W / 2, py + 8, W * .42, 15, 0, 0, 7); x.fill(); x.strokeStyle = '#c9a54a'; x.lineWidth = 2; x.beginPath(); x.ellipse(W / 2, py + 8, W * .36, 11, 0, 0, 7); x.stroke();
      D.L.forEach(function (l, i) { var y = yOf(i); if (y + cam > H + 30 || y + cam < -30) return; layer(l.x, y, l.w, i); if (l.k && !D.solo) dot(l.k, Math.min(W - 13, l.x + l.w + 14), y + LH / 2, 9.5); });
      if (st === 'done') { glaze = Math.min(1, glaze + .02 * k); var t = D.L[D.L.length - 1], ty = yOf(D.L.length - 1); x.fillStyle = '#2a140b'; x.fillRect(t.x - 2, ty - 6, t.w + 4, 8); for (var d = 0; d < t.w - 6; d += 14) x.fillRect(t.x + d, ty, 8, (12 + d * 13 % 17) * glaze); x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(t.x + t.w / 2, ty - 10, 10 * glaze, 0, 7); x.arc(t.x + t.w / 2 - 8, ty - 6, 7 * glaze, 0, 7); x.arc(t.x + t.w / 2 + 8, ty - 6, 7 * glaze, 0, 7); x.fill(); }
      else if (now > D.t0 - 500) { var X = held ? held.x : layerX(D, now), tw = D.L[D.L.length - 1].w, yy = yOf(D.L.length); layer(X, yy, tw, D.L.length); if (!D.solo) dot(D.turn, X + tw / 2, yy - 13, 12); }
      fall.forEach(function (f) { f.vy += .5 * k; f.dy += f.vy * k; f.r += f.vr * k; x.save(); x.translate(f.x + f.w / 2, yOf(f.i) + f.dy + LH / 2); x.rotate(f.r); layer(-f.w / 2, -LH / 2, f.w, f.i); x.restore(); }); fall = fall.filter(function (f) { return f.dy < H + 200; });
      pops.forEach(function (o) { o.l -= .013 * k; x.globalAlpha = Math.max(0, Math.min(1, o.l)); x.fillStyle = '#a8322d'; x.font = '800 23px Baloo'; x.textAlign = 'center'; x.fillText(o.t, W / 2, yOf(o.y) - 44 - (1 - o.l) * 26); x.globalAlpha = 1; }); pops = pops.filter(function (o) { return o.l > 0; }); x.restore();
      if (flash > 0) { x.fillStyle = 'rgba(255,240,200,' + flash * .35 + ')'; x.fillRect(0, 0, W, H); flash -= .06 * k; } x.fillStyle = '#3a1f14'; x.font = '800 44px Baloo'; x.textAlign = 'center'; x.fillText(D.L.length - 1, W / 2, 46);
    },
    resize: size, dbg: function () { return { tap: tap, X: function () { return layerX(S.D, clock()); } }; }
  };
  document.addEventListener('keydown', function (e) { if (G === Games.stack && (e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tap(); } });
})();
