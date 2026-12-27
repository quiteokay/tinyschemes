// The shared crossword. Everybody writes in their own color, lighter in pencil
(function () {
  var Z = null, C = {}, H, W, cur = 0, dir = 0, pencil = keep('pencil', false), pend = {}, box = [], q = 0, them = {}, bad = {}, cells = [], words = [], at = {}, menu = '', seen = false, wide = false;
  function sol(i) { return Z.g[i / W | 0][i % W]; }
  function open(id) {
    Z = PUZZLES.filter(function (p) { return p.id === id; })[0]; if (!Z) return false; H = Z.g.length; W = Z.g[0].length; words = []; at = {}; var n = 0, b = function (r, c) { return r < 0 || c < 0 || r >= H || c >= W || Z.g[r][c] === '#'; }, a = 0, d = 0;
    for (var r = 0; r < H; r++) for (var c = 0; c < W; c++) { if (b(r, c)) continue; var A = b(r, c - 1) && !b(r, c + 1), D = b(r - 1, c) && !b(r + 1, c), x, L; if (A || D) n++; at[r * W + c] = at[r * W + c] || {}; if (A || D) at[r * W + c].n = n; if (A) { L = []; for (x = c; !b(r, x); x++) L.push(r * W + x); words.push({ d: 0, n: n, c: L, t: Z.a[a++] }); } if (D) { L = []; for (x = r; !b(x, c); x++) L.push(x * W + c); words.push({ d: 1, n: n, c: L, t: Z.d[d++] }); } }
    words.sort(function (x, y) { return x.d - y.d || x.n - y.n; }); words.forEach(function (w, i) { w.i = i; w.c.forEach(function (c) { at[c] = at[c] || {}; at[c][w.d] = w; }); }); return true;
  }
  function word(i, d) { var a = at[i]; return a && (a[d] || a[1 - d]); }
  function full(w) { return w.c.every(function (i) { return C[i]; }); }
  function total() { return Object.keys(at).length; }
  function pct() { return Math.floor(100 * Object.keys(C).length / total()); }
  function right() { for (var i in at) if (!C[i] || C[i][0] !== sol(+i)) return false; return true; }
  function size() {
    wide = innerWidth > 860 && innerHeight > 520; $('app').classList.toggle('wide', wide); var g = $('gw'); if (!g) return; $('kb').classList.toggle('hid', wide && matchMedia('(pointer: fine)').matches); $('gr').style.display = 'none'; var z = Math.floor(Math.min((g.clientWidth - 6 - W) / W, (g.clientHeight - 6 - H) / H) * 10) / 10; $('gr').style.display = ''; $('gr').style.setProperty('--z', z + 'px'); $('gr').style.gridTemplateColumns = 'repeat(' + W + ',' + z + 'px)'; $('gr').style.gridAutoRows = z + 'px';
  }
  function go(i, d) { if (!at[i]) return; cur = i; if (d !== undefined) dir = d; if (!at[cur][dir]) dir = 1 - dir; send({ op: 'cur', i: cur, d: dir }); put('xw.' + N.room, [cur, dir]); paint(); }
  function step(n) { var w = word(cur, dir), k = w.i, open = words.filter(function (x) { return !full(x); }); for (var j = 0; j < words.length; j++) { k = (k + n + words.length) % words.length; if (!open.length || !full(words[k])) break; } var t = words[k], f = t.c.filter(function (i) { return !C[i]; })[0]; go(f === undefined ? t.c[0] : f, t.d); }
  function edit(v) { v.forEach(function (x) { if (C[x[0]] && C[x[0]][3] && !x[3]) return; pend[x[0]] = q + 1; delete bad[x[0]]; if (x[1]) C[x[0]] = [x[1], ME, x[2] ? 1 : 0, x[3] ? 1 : 0]; else delete C[x[0]]; }); q++; var m = { op: 'c', v: v, q: q, pct: pct() }; box.push(m); send(m); if (right()) send({ op: 'solved' }); else if (Object.keys(C).length === total() && v[0][1]) toast('All filled in, but something isn’t right yet', 3000); }
  function type(l) {
    if (st !== 'play' || S.D.solved || menu) return; var w = word(cur, dir), k = w.c.indexOf(cur), had = !!C[cur]; edit([[cur, l, pencil ? 1 : 0]]); tone(520, 0, .04, .03);
    var nx = had ? w.c[k + 1] : w.c.slice(k + 1).filter(function (i) { return !C[i]; })[0]; if (nx !== undefined) return go(nx); if (!had && full(w) && !right()) return step(1); if (w.c[k + 1] !== undefined) return go(w.c[k + 1]); paint();
  }
  function back() { if (st !== 'play' || S.D.solved || menu) return; var w = word(cur, dir), k = w.c.indexOf(cur); if ((!C[cur] || C[cur][3]) && k > 0) { cur = w.c[k - 1]; } if (C[cur] && !C[cur][3]) edit([[cur, '', 0]]); go(cur); }
  function arrow(dr, dc) { var d = dr ? 1 : 0, r = cur / W | 0, c = cur % W; if (dir !== d && at[cur][d]) return go(cur, d); do { r += dr; c += dc; if (r < 0 || c < 0 || r >= H || c >= W) return; } while (!at[r * W + c]); go(r * W + c, d); }
  function paint() {
    if (!Z || !cells.length) return; var w = word(cur, dir), O = {}, OW = {}, cr = 0; S.P.forEach(function (p) { var t = them[p.k]; if (p.k === ME || !p.on || !t || t[0] < 0 || !at[t[0]]) return; O[t[0]] = p.k; word(t[0], t[1]).c.forEach(function (i) { OW[i] = p.k; }); });
    for (var i in at) { var e = cells[i], v = C[i], c = 'c'; i = +i; if (!S.D.solved) { if (w.c.indexOf(i) >= 0) c += ' w'; if (OW[i]) c += ' ow'; if (i === cur) c += ' cur'; if (O[i]) c += ' o'; } if (v && v[2]) c += ' pen'; if (v && v[3]) c += ' sh'; if (bad[i]) c += ' bad'; if (e.className !== c) e.className = c; if (e.lastChild.textContent !== (v ? v[0] : '')) e.lastChild.textContent = v ? v[0] : ''; var s = e.style; s.setProperty('--p', v ? (v[2] ? PENC : COLORS)[of(v[1]).c % 10] : ''); s.setProperty('--oc', O[i] ? col(O[i]) : ''); s.setProperty('--ot', OW[i] ? col(OW[i]) + '24' : ''); }
    $('ct').innerHTML = '<span><b>' + w.n + (w.d ? '↓' : '→') + '</b>' + esc(w.t) + ' <span style="opacity:.55">(' + w.c.length + ')</span></span>'; $('ct').className = w.t.length > 110 ? 'lg' : ''; $('pn').classList.toggle('on', pencil); if (wide) lists($('cl'), w);
  }
  function lists(e, w) { var h = [0, 1].map(function (d) { return '<div class="cls"><h3>' + (d ? 'Down' : 'Across') + '</h3>' + words.filter(function (x) { return x.d === d; }).map(function (x) { return '<button data-w="' + x.i + '" class="' + (x === w ? 'on' : full(x) ? 'f' : '') + '"><b>' + x.n + '</b><span>' + esc(x.t) + '</span></button>'; }).join('') + '</div>'; }).join(''); if (e._h === h) return; var Y = [].map.call(e.children, function (c) { return c.scrollTop; }); e._h = h; e.innerHTML = h; [].forEach.call(e.children, function (c, i) { c.scrollTop = Y[i] || 0; var o = c.querySelector('.on'); if (o && (o.offsetTop < c.scrollTop || o.offsetTop > c.scrollTop + c.clientHeight - 50)) c.scrollTop = o.offsetTop - 80; }); }
  function check(L) { var n = 0, any = 0; L.forEach(function (i) { if (!C[i]) return; any++; if (C[i][0] !== sol(i)) { bad[i] = 1; n++; } }); toast(!any ? 'Nothing to check yet' : n ? n + (n > 1 ? ' letters aren’t right' : ' letter isn’t right') : 'All good so far!', 2400); if (!n && any) sfx('got'); }
  Games.xw = {
    name: 'Crossword', stay: true, how: 'Solve it together, each in your own color. Come and go as you like: the puzzle waits for you.', first: 'princess',
    lobby: function () { var o = opt || this.first; return '<div class="pick sc">' + PUZZLES.map(function (p) { return '<button data-o="' + p.id + '" class="' + (p.id === o ? 'on' : '') + '"><span>' + esc(p.t) + '<small>' + (p.id === 'princess' ? 'The Princess Bride, by Anthony' : 'by ' + esc(p.by)) + '</small></span><small>' + p.g[0].length + ' × ' + p.g.length + '</small></button>'; }).join('') + '</div>'; },
    begin: function () {
      if (!open(S.D.id)) return; C = {}; pend = {}; box = []; bad = {}; them = {}; menu = ''; seen = !!S.D.solved; $('ttl').textContent = Z.t;
      $('game').innerHTML = '<div id="xw"><div id="lf"><div class="clue"><button id="pv" aria-label="Previous clue">‹</button><div id="ct"></div><button id="nx" aria-label="Next clue">›</button></div><div id="gw"><div id="gr"></div></div><div class="tools"><button id="pn">Pencil</button><button id="cs">Clues</button><button id="mn">Help</button></div><div class="kb" id="kb">' + ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map(function (r, i) { return '<div>' + r.split('').map(function (l) { return '<button data-l="' + l + '">' + l + '</button>'; }).join('') + (i === 2 ? '<button class="bs" data-l="" aria-label="Delete">⌫</button>' : '') + '</div>'; }).join('') + '</div></div><div id="cl"></div></div>';
      var h = ''; for (var i = 0; i < H * W; i++) h += at[i] ? '<div class="c" data-i="' + i + '"><u>' + (at[i].n || '') + '</u><b></b></div>' : '<div class="c b"></div>'; $('gr').innerHTML = h; cells = $('gr').children;
      $('gr').addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-i]'); if (!b) return; e.preventDefault(); var i = +b.dataset.i; go(i, i === cur ? 1 - dir : undefined); });
      $('kb').addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-l]'); if (!b) return; e.preventDefault(); b.dataset.l ? type(b.dataset.l) : back(); });
      $('pv').onclick = function () { step(-1); }; $('nx').onclick = function () { step(1); }; $('ct').onclick = function () { if (at[cur][1 - dir]) go(cur, 1 - dir); }; $('pn').onclick = function () { pencil = !pencil; put('pencil', pencil); paint(); }; $('cs').onclick = function () { menu = 'clues'; panel(); }; $('mn').onclick = function () { menu = 'help'; panel(); };
      $('cl').onclick = function (e) { var b = e.target.closest('[data-w]'); if (b) Games.xw.toWord(+b.dataset.w); };
      var k = keep('xw.' + N.room, null); cur = k && at[k[0]] ? k[0] : words[0].c[0]; dir = k ? k[1] : 0; if (!at[cur][dir]) dir = 1 - dir; size(); setTimeout(function () { size(); go(cur, dir); }, 60);
    },
    toWord: function (i) { var w = words[i], f = w.c.filter(function (c) { return !C[c]; })[0]; menu = ''; panel(); go(f === undefined ? w.c[0] : f, w.d); },
    state: function (prev, back) {
      if (!Z) return; C = JSON.parse(JSON.stringify(S.D.C)); for (var k in C) C[k] = C[k].slice(); box.forEach(function (m) { m.v.forEach(function (x) { if (x[1]) C[x[0]] = [x[1], ME, x[2] || 0, x[3] || 0]; else delete C[x[0]]; }); }); if (back) { box.forEach(send); send({ op: 'cur', i: cur, d: dir }); if (!S.D.solved && right()) send({ op: 'solved' }); }
      if (S.D.solved && !seen) { seen = true; menu = 'won'; sfx('win'); confetti(); } if (prev && prev.P.length < S.P.length) send({ op: 'cur', i: cur, d: dir }); paint();
    },
    msg: function (m) {
      if (m.op === 'cur') { them[m.k] = [m.i, m.d]; return paint(); } if (m.op !== 'c') return; if (m.k === ME) box = box.filter(function (b) { return b.q > m.q; });
      m.v.forEach(function (v) { var i = v[0]; if (v[1]) S.D.C[i] = v[1]; else delete S.D.C[i]; if (pend[i] && (m.k !== ME || pend[i] > m.q)) return; delete pend[i]; if (m.k !== ME) delete bad[i]; if (v[1]) C[i] = v[1]; else delete C[i]; }); paint(); if (m.k !== ME && right() && !S.D.solved) send({ op: 'solved' }); chips();
    },
    chip: function (p) { var n = 0; for (var i in C) if (C[i][1] === p.k && !C[i][3]) n++; return n; },
    tapChip: function (k) { if (k === ME) { menu = 'color'; panel(); } else if (them[k] && at[them[k][0]]) { toast(nm(k) + ': ' + (them[k][1] ? 'down' : 'across') + ' ' + word(them[k][0], them[k][1]).n); } },
    panel: function () {
      if (!Z || !menu) return ''; var x = '<button class="btn pl" data-r="shut">Close</button>';
      if (menu === 'clues') return '<div class="pick sc" style="max-height:66vh;display:block">' + [0, 1].map(function (d) { return '<div class="cls"><h3>' + (d ? 'Down' : 'Across') + '</h3>' + words.filter(function (w) { return w.d === d; }).map(function (w) { return '<button data-r="w" data-i="' + w.i + '" style="background:none;border:0;min-height:0;border-radius:0" class="' + (full(w) ? 'f' : '') + '"><b>' + w.n + '</b><span>' + esc(w.t) + '</span></button>'; }).join('') + '</div>'; }).join('') + '</div>' + x;
      if (menu === 'color') return '<h2>Your color</h2><p>Pencil is the lighter version.</p><div class="sw">' + COLORS.map(function (c, i) { return '<button data-r="col" data-i="' + i + '" aria-label="Color ' + (i + 1) + '" style="background:linear-gradient(135deg,' + c + ' 58%,' + PENC[i] + ' 58%)" class="' + (of(ME).c === i ? 'on' : '') + '"' + (S.P.some(function (p) { return p.k !== ME && p.c === i; }) ? ' disabled' : '') + '></button>'; }).join('') + '</div>' + x;
      if (menu === 'won') { var T = S.P.map(function (p) { return [p, Games.xw.chip(p)]; }).filter(function (a) { return a[1]; }).sort(function (a, b) { return b[1] - a[1]; }); return '<h2>You solved it!</h2><p>' + (T.length > 1 ? 'What a team.' : 'Every letter is right.') + '</p><div class="rk">' + T.map(function (a) { return '<div>' + face(a[0]) + '<span>' + esc(nm(a[0].k)) + '</span><b>' + a[1] + ' letters</b></div>'; }).join('') + '</div><button class="btn" data-r="shut">Look at the puzzle</button><button class="btn sec" data-r="again">Another puzzle</button>'; }
      return '<h2>Help</h2><div class="pick">' + (S.D.solved ? '<button data-r="again"><span>Another puzzle</span></button>' : [['ck1', 'Check this word'], ['ck2', 'Check the whole puzzle'], ['rv1', 'Show this letter'], ['rv2', 'Show this word']].map(function (a) { return '<button data-r="' + a[0] + '"><span>' + a[1] + '</span></button>'; }).join('')) + '<button data-r="colm"><span>Change your color</span></button><button data-r="invite"><span>Invite someone<small>Table code ' + N.room + '</small></span></button></div><p class="crd">“' + esc(Z.t) + '” by ' + esc(Z.by) + (Z.url ? ', Crossword Nexus. License: CC BY 4.0' + (Z.own ? ', ' + Z.own + (Z.own > 1 ? ' clues' : ' clue') + ' changed' : '') + '.' : '.') + '</p>' + x;
    },
    shut: function () { menu = ''; panel(); },
    act: function (a, b) {
      var w = word(cur, dir), show = function (L) { edit(L.filter(function (i) { return !(C[i] && C[i][3]); }).map(function (i) { return [i, sol(i), 0, 1]; })); }; if (a === 'w') return this.toWord(+b.dataset.i); if (a === 'col') send({ op: 'color', c: +b.dataset.i }); if (a === 'colm') { menu = 'color'; return panel(); }
      if (a === 'ck1') check(w.c); if (a === 'ck2') check(Object.keys(at).map(Number)); if (a === 'rv1' && !(C[cur] && C[cur][3])) show([cur]); if (a === 'rv2' && w.c.some(function (i) { return !(C[i] && C[i][3]); })) show(w.c); menu = ''; panel(); paint();
    },
    keys: function (e) { if (st !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return; var k = e.key; if (menu) { if (k === 'Escape') this.shut(); return; } if (/^[a-z]$/i.test(k)) type(k.toUpperCase()); else if (k === 'Backspace') back(); else if (k === 'Tab' || k === 'Enter') step(e.shiftKey ? -1 : 1); else if (k === ' ') { if (at[cur][1 - dir]) go(cur, 1 - dir); } else if (k === 'ArrowUp') arrow(-1, 0); else if (k === 'ArrowDown') arrow(1, 0); else if (k === 'ArrowLeft') arrow(0, -1); else if (k === 'ArrowRight') arrow(0, 1); else return; e.preventDefault(); },
    resize: function () { if (Z) { size(); paint(); } }, dbg: function () { return { C: C, cur: cur, dir: dir, words: words, type: type, go: go, sol: sol, box: box, back: back }; }
  };
  document.addEventListener('keydown', function (e) { if (G === Games.xw) G.keys(e); });
})();
