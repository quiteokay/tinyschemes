// Ankeruhr Says: watch the parade together, then one player repeats it. Everybody hears and sees the taps
(function () {
  var SK = "#f2d2b6", INK = "#1d2420";
  function svg(b) { return '<svg viewBox="0 0 80 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + b + '</svg>'; }
  var FIGS = [
    { name: "Marcus Aurelius", f: 783.99, art: svg(
      '<path d="M12 100 Q14 66 40 62 Q66 66 68 100Z" fill="#f4efe3"/><path d="M22 66 Q40 84 60 100 L48 100 Q34 82 18 72Z" fill="#7a4a9e"/>' +
      '<circle cx="40" cy="38" r="18" fill="' + SK + '"/><path d="M24 42 Q26 62 40 64 Q54 62 56 42 Q50 52 40 52 Q30 52 24 42Z" fill="#8a6a4a"/>' +
      '<path d="M23 34 Q24 18 40 18 Q56 18 57 34 Q52 26 40 26 Q28 26 23 34Z" fill="#8a6a4a"/>' +
      '<g fill="#3d8257">' + [0, 1, 2, 3, 4, 5, 6].map(function (k) { var a = Math.PI * (1.05 + k * .15), x = 40 + 20 * Math.cos(a), y = 34 + 14 * Math.sin(a); return '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="5" ry="2.6" transform="rotate(' + (k * 26 - 70) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>'; }).join("") + '</g>' +
      '<circle cx="34" cy="38" r="2" fill="' + INK + '"/><circle cx="46" cy="38" r="2" fill="' + INK + '"/>') },
    { name: "Charlemagne", f: 987.77, art: svg(
      '<path d="M8 100 Q10 64 40 60 Q70 64 72 100Z" fill="#a8322d"/><path d="M8 100 Q10 70 26 64 L30 100Z" fill="#fff"/><path d="M72 100 Q70 70 54 64 L50 100Z" fill="#fff"/>' +
      '<circle cx="18" cy="84" r="1.6" fill="' + INK + '"/><circle cx="62" cy="88" r="1.6" fill="' + INK + '"/>' +
      '<circle cx="40" cy="38" r="17" fill="' + SK + '"/><path d="M23 40 Q22 76 40 80 Q58 76 57 40 Q50 52 40 52 Q30 52 23 40Z" fill="#f4f1ea" stroke="#ddd6c9"/>' +
      '<path d="M34 50 q6 4 12 0" stroke="#c9bfae" stroke-width="2" fill="none"/>' +
      '<path d="M24 26 L24 12 L31 20 L40 8 L49 20 L56 12 L56 26Z" fill="#e2c06a" stroke="#a87b1d" stroke-width="1.5"/><circle cx="40" cy="18" r="2.5" fill="#a8322d"/><circle cx="30" cy="22" r="1.8" fill="#3d6fb0"/><circle cx="50" cy="22" r="1.8" fill="#3d6fb0"/>' +
      '<circle cx="34" cy="38" r="2" fill="' + INK + '"/><circle cx="46" cy="38" r="2" fill="' + INK + '"/>') },
    { name: "Maria Theresa", f: 1174.66, art: svg(
      '<path d="M6 100 Q10 66 40 62 Q70 66 74 100Z" fill="#8fb4dc"/><path d="M28 64 Q40 74 52 64 L50 70 Q40 80 30 70Z" fill="#fff"/>' +
      '<path d="M40 66 L40 100" stroke="#e2c06a" stroke-width="3"/>' +
      '<path d="M20 42 Q16 18 40 14 Q64 18 60 42 Q62 56 54 60 L26 60 Q18 56 20 42Z" fill="#c9b9a6"/>' +
      '<circle cx="40" cy="40" r="16" fill="#f6dccb"/><circle cx="31" cy="46" r="3.5" fill="#f0a6a0" opacity=".7"/><circle cx="49" cy="46" r="3.5" fill="#f0a6a0" opacity=".7"/>' +
      '<path d="M26 26 Q40 14 54 26 Q48 22 40 22 Q32 22 26 26Z" fill="#b5a593"/>' +
      '<path d="M30 16 L33 8 L37 14 L40 6 L43 14 L47 8 L50 16Z" fill="#e2c06a" stroke="#a87b1d" stroke-width="1.2"/>' +
      '<circle cx="34" cy="40" r="2" fill="' + INK + '"/><circle cx="46" cy="40" r="2" fill="' + INK + '"/><path d="M36 49 q4 3 8 0" stroke="#a8322d" stroke-width="2" fill="none" stroke-linecap="round"/>') },
    { name: "Joseph Haydn", f: 1567.98, art: svg(
      '<path d="M10 100 Q12 66 40 62 Q68 66 70 100Z" fill="#2f4a7a"/><path d="M34 62 L40 78 L46 62Z" fill="#fff"/><path d="M36 64 Q40 72 44 64" fill="#fff" stroke="#ddd"/>' +
      '<circle cx="40" cy="38" r="17" fill="' + SK + '"/>' +
      '<path d="M22 36 Q20 16 40 16 Q60 16 58 36 Q54 24 40 24 Q26 24 22 36Z" fill="#f4f1ea"/>' +
      '<rect x="16" y="32" width="9" height="7" rx="3.5" fill="#f4f1ea" stroke="#ddd6c9"/><rect x="16" y="41" width="9" height="7" rx="3.5" fill="#f4f1ea" stroke="#ddd6c9"/>' +
      '<rect x="55" y="32" width="9" height="7" rx="3.5" fill="#f4f1ea" stroke="#ddd6c9"/><rect x="55" y="41" width="9" height="7" rx="3.5" fill="#f4f1ea" stroke="#ddd6c9"/>' +
      '<circle cx="34" cy="38" r="2" fill="' + INK + '"/><circle cx="46" cy="38" r="2" fill="' + INK + '"/><path d="M35 47 q5 4 10 0" stroke="#7a2a1a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<g fill="#e2c06a"><ellipse cx="66" cy="18" rx="3.5" ry="2.6"/><rect x="68.5" y="6" width="1.6" height="12"/><ellipse cx="72" cy="28" rx="3" ry="2.2"/><rect x="74" y="18" width="1.4" height="10"/></g>') }
  ];
  var tiles = [], seen = -1, upto = -1, waiting = 0, lastSay = '';
  function gap(n) { return Math.max(280, 660 - n * 28); }
  function bell(f, at) { [[1, 1], [2.76, .35], [5.4, .12]].forEach(function (p) { tone(f * p[0], at || 0, .9 / p[0] * 1.5, .17 * p[1], 'sine'); }); }
  function light(i, ms) { var e = tiles[i]; if (!e) return; clearTimeout(e._t); e.classList.add('lit'); bell(FIGS[i].f); e._t = setTimeout(function () { e.classList.remove('lit'); }, ms); }
  function tap(i) { var D = S && S.D; if (st !== 'play' || D.turn !== ME || clock() < end() || waiting >= D.seq.length || seen !== D.n) return; light(i, 230); send({ op: 'tap', i: i, n: D.n }); waiting = i === D.seq[waiting] ? waiting + 1 : 99; }
  function end() { return S.D.t0 + S.D.seq.length * gap(S.D.seq.length); }
  Games.says = {
    name: 'Ankeruhr Says', bots: true, linger: 1800, first: 'x', how: 'Vienna’s golden clock parades its figures. Watch the order, then take turns repeating it. It gets one longer each time. Two mistakes and you’re out. Last one standing wins.',
    begin: function () {
      $('game').innerHTML = '<div class="say" id="who"></div><div id="say"><div class="bridge" id="br"><div class="bld l"></div><div class="bld r"></div><div class="spn"></div><div class="fce"><b id="lv">1</b></div></div><div class="figs" id="fg">' + FIGS.map(function (a, i) { return '<button class="fig" data-i="' + i + '" style="--c:' + ['#b9a0d6', '#e2766f', '#8fc4e8', '#e0b25c'][i] + '"><span class="art">' + a.art + '</span><span class="nm">' + a.name + '</span></button>'; }).join('') + '</div></div>';
      tiles = [].slice.call(document.querySelectorAll('.fig')); $('fg').addEventListener('pointerdown', function (e) { var b = e.target.closest('.fig'); if (b) { e.preventDefault(); tap(+b.dataset.i); } }); seen = -1; lastSay = '';
    },
    state: function (prev) {
      var D = S.D, L = D.last; if (D.n === seen && !(prev && prev.phase === 'play' && st === 'done')) return; var first = seen < 0; seen = D.n; upto = clock() > D.t0 + 400 ? D.seq.length : -1; waiting = D.pos || 0; $('lv').textContent = D.seq.length;
      if (L && !first) { if (L.r === 'miss') { sfx('oops'); toast('Oje! It was ' + FIGS[L.want].name + '. ' + (of(L.k).in ? L.k === ME ? 'One chance left' : of(L.k).name + ' missed!' : L.k === ME ? 'You’re out' : of(L.k).name + ' is out'), 2300); $('fg').classList.remove('oops'); void $('fg').offsetWidth; $('fg').classList.add('oops'); } else if (L.k !== ME || D.solo) toast(['Wunderbar!', 'Perfekt!', 'Sehr gut!'][D.n % 3] + (L.k === ME ? '' : ' ' + of(L.k).name + ' got it'), 1200); else toast('Wunderbar!', 1200); }
      if (D.noon && st === 'play') setTimeout(function () { if (seen !== D.n) return; toast('Mittag! The noon parade', 1500); tiles.forEach(function (e, i) { setTimeout(function () { light(i, 330); }, i * 170); }); $('br').classList.remove('noon'); void $('br').offsetWidth; $('br').classList.add('noon'); }, 1300);
    },
    msg: function (m) { if (m.op === 'tap' && m.k !== ME && m.n === S.D.n) light(m.i, 230); },
    chip: function (p) { return Games.hearts(p); }, score: function (p) { return p.w + (p.w === 1 ? ' round' : ' rounds'); }, result: function () { var n = S.D.seq.length - 1; return S.D.solo ? 'You remembered ' + n + (n === 1 ? ' figure.' : ' figures.') : 'The parade got ' + S.D.seq.length + ' long.'; },
    frame: function () {
      var D = S.D, now = clock(), g = gap(D.seq.length), me = D.turn === ME, s, w = $('who'), left = S.due - now; if (st !== 'play') { count(0); if (w.textContent !== 'The clock has stopped') { w.className = 'say'; w.textContent = 'The clock has stopped'; } return; } count(D.n === 1 ? D.t0 : 0);
      var i = Math.floor((now - D.t0) / g); if (i > upto && i < D.seq.length && i >= 0) { upto = i; light(D.seq[i], g * .68); } var go = now >= end() && !D.ask; s = D.ask ? 'Only computers are left' : go ? (me ? 'Your turn!' : of(D.turn).name + '’s turn') + (left < 6000 && !of(D.turn).bot ? '<s style="transform:scaleX(' + Math.max(0, left / 6000).toFixed(3) + ')"></s>' : '') : 'Watch the parade… ' + (me ? 'you’re next' : D.solo ? '' : of(D.turn).name + ' is next'); if (s !== lastSay) { if (go && me && lastSay.indexOf('Your turn') < 0 && !D.solo) sfx('turn'); lastSay = s; w.innerHTML = s; w.className = 'say' + (me ? ' me' : ''); tiles.forEach(function (e) { e.classList.toggle('mine', go && me); }); }
    }, dbg: function () { return { tap: tap, ready: function () { return st === 'play' && S.D.turn === ME && clock() >= end() && seen === S.D.n && waiting < S.D.seq.length ? waiting : -1; } }; }
  };
})();
