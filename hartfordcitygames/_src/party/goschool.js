// The lessons of Go: seven short ones, each can be skipped, repeated, and come back to. Tiny explains, and the player places the stones, on the real board and by the real rules.
// They run on this phone alone. The table they came from stays connected, like in the other tutorials (learn.js). If a game starts there, the lesson makes way for it.
// A step: t: what Tiny says, B: the board (X you, O Tiny, * the right point, + a dot). One of: next, any (a stone anywhere), * in the board (a stone there), no: what Tiny says to other points, back: where Tiny then plays,
// deny: a point that isn't allowed, aim at it to see why, pass, mark (tap the lost stone), ask with right. ok: what Tiny says when it's done, then: where Tiny plays after that. own: show who owns what, sum: the points too
(function () {
  var TI = 'tiny', cur = 0, at = 0, list = false, solved = false, n = 1, t = 0;
  var L = [
    ['Catching stones', 'Surround them, and they’re yours', [
      { t: 'We take turns placing a stone <b>where two lines cross</b>. You’re Black, and you start. Tap any crossing, then tap <b>Place stone</b>.', B: ['.....', '.....', '.....', '.....', '.....'], any: 1, ok: 'That’s a move! Stones never walk around. Until you tap <b>Place stone</b>, you can change your mind.' },
      { t: 'My white stone has <b>4 open points</b> next to it, along the lines. It needs at least one to stay on the board.', B: ['.....', '..+..', '.+O+.', '..+..', '.....'], next: 1 },
      { t: 'You’ve closed three of them. Close the last one!', B: ['.....', '..X..', '.XO*.', '..X..', '.....'], no: 'My stone still has an open point, on its right.', ok: 'Caught! A stone without open points comes off the board.' },
      { t: 'At the edge there’s less room. My stone in the corner only ever had two open points. Catch it.', B: ['O*...', 'X....', '.....', '.....', '.....'], no: 'Look at the corner: one open point is left, next to my stone.', ok: 'Got it! Stones at the edge are easier to catch.' },
      { t: 'Stones next to each other along a line are <b>one group</b>, and they share their open points. Catch both!', B: ['.....', '.XX..', 'XOO*.', '.XX..', '.....'], no: 'Close the last open point that my two stones share.', ok: 'Both at once! A group is caught together, or not at all.' }
    ]],
    ['Staying safe', 'Run away, and stick together', [
      { t: 'Now I’m after you! Your stone has one open point left. Put a stone there, and the two become a group.', B: ['.....', '..O..', '.OX*.', '..O..', '.....'], no: 'Then I take your stone. Try the open point on its right.', back: [3, 2], ok: 'Safe for now! Together they have three open points.' },
      { t: 'If I play in the gap, your stones are two small groups. Close the gap first.', B: ['.......', '.......', '.OO.OO.', '.XX*XX.', '.OO.OO.', '.......', '.......'], no: 'Then I play in the gap, and you’re cut in two.', back: [3, 3], ok: 'Connected! All five belong together now.' },
      { t: 'Careful: a corner isn’t a line. Your two stones only touch <b>at a corner</b>, and I’ve closed one side. Which point joins them?', B: ['.....', '.XO..', '.*X..', '.....', '.....'], no: 'Not there. Then I close the other side, and they’re apart.', back: [1, 2], ok: 'Right. Now they’re one group of three.' },
      { t: 'One more rule: you can’t place a stone where it has <b>no open point</b>. See for yourself: tap the middle.', B: ['.....', '..O..', '.O.O.', '..O..', '.....'], deny: [2, 2], ok: 'See? It won’t let you. All four points next to it are mine.' },
      { t: '…unless your stone <b>catches something</b>. My three stones in the corner have one open point left. Go in!', B: ['*OX..', 'OOX..', 'XX...', '.....', '.....'], no: 'Go for the corner itself: it’s their last open point.', ok: 'You took all three, so now your stone has plenty of room.' }
    ]],
    ['Two eyes', 'How a group lives forever', [
      { t: 'You’ve closed my group in, and it has <b>one hole</b> inside. That’s called an eye. Play in it!', B: ['.......', '.XXXXX.', '.XOOOX.', '.XO*OX.', '.XOOOX.', '.XXXXX.', '.......'], no: 'The hole in the middle is my last open point.', ok: 'Eight stones at once! One eye isn’t enough to live.' },
      { t: 'This group of mine has <b>two eyes</b>. Try to play in one of them.', B: ['.......', 'XXXXXXX', 'XOOOOOX', 'XO.O.OX', 'XOOOOOX', 'XXXXXXX', '.......'], deny: [[2, 3], [4, 3]], ok: 'No room! You’d have to fill both eyes at once, and you only get one stone at a time. So this group lives <b>forever</b>.' },
      { t: 'Now it’s your group that’s closed in. Place one stone so that you have <b>two eyes</b>.', B: ['.......', 'OOOOOOO', 'OXXXXXO', 'OX.*.XO', 'OXXXXXO', 'OOOOOOO', '.......'], no: 'Then I play in the middle, and you only ever get one eye.', back: [3, 3], ok: 'Two eyes! Nobody can ever catch these stones.' }
    ]],
    ['The ko rule', 'No going round in circles', [
      { t: 'My stone in the middle has one open point left. Take it!', B: ['.....', '.XO..', 'XO*O.', '.XO..', '.....'], no: 'The open point is right next to my stone in the middle.', ok: 'Taken! But look: now your stone has only one open point, and I could take it right back.' },
      { t: 'You’d take, I’d take, you’d take, without end. So there’s the <b>ko rule</b>: a move can’t bring back the board as it was just before.', B: ['.....', '.XO..', 'X+XO.', '.XO..', '.....'], next: 1 },
      { t: 'Here I’ve just taken a stone of yours. Try to take mine back at once: tap the dot.', B: ['.....', '.OX..', 'O.OX.', '.OX..', '.....'], dots: [[1, 2]], was: ['.....', '.OX..', 'OX.X.', '.OX..', '.....'], deny: [1, 2], ok: 'Not right away! First you both have to play <b>somewhere else</b>.' },
      { t: 'So place a stone anywhere else.', B: ['.....', '.OX..', 'O.OX.', '.OX..', '.....'], was: ['.....', '.OX..', 'OX.X.', '.OX..', '.....'], any: 1, ok: 'And I play somewhere else too…', then: 1, keep: 1 },
      { t: 'The board is different now, so you may take it. Go on!', same: 1, want: [1, 2], no: 'Take my stone back: play next to it, in the gap.', ok: 'That’s ko. Often it’s about who finds the better move somewhere else.' }
    ]],
    ['Making territory', 'What the game is really about', [
      { t: 'You don’t win by catching stones. You win by <b>holding more of the board</b>: your stones, and the empty points that only you surround.', B: ['..XO...', '..XO...', '..XO...', '..XO...', '..XO...', '..XO...', '..XO...'], own: 1, next: 1 },
      { t: 'Count with me: Black has 7 stones and surrounds 14 points, so <b>21</b>. White has 7 stones and 21 points, so <b>28</b>.', B: ['..XO...', '..XO...', '..XO...', '..XO...', '..XO...', '..XO...', '..XO...'], own: 1, next: 1 },
      { t: 'There’s a gap between our walls. Close it before I walk in!', B: ['..XO...', '..XO...', '..XO...', '..*....', '..XO...', '..XO...', '..XO...'], no: 'Then I walk into your side. Close the gap in your own wall.', back: [2, 3], ok: 'Closed! And I close mine. Now the border is done.', then: [3, 3] },
      { t: 'Where to start? <b>Near a corner</b>, because the edges do half of the work for you. Place a first stone near one, two or three lines in.', B: ['.........', '.........', '.........', '.........', '.........', '.........', '.........', '.........', '.........'], zone: 1, no: 'You can, but it takes more stones to surround something there. Try nearer a corner.', ok: 'A good start! First the corners, then the sides, and the middle last.' }
    ]],
    ['When is it over?', 'How to tell that nothing is left', [
      { t: 'The game ends when <b>both of you pass</b>. You pass when there’s <b>nothing left to gain</b>. But how can you tell?', B: ['....XO...', '...XXO...', '..X.XOO..', '...X.XO..', '..X.XXO..', '...XXO.O.', '...XO.O..', '...XOO...', '...XO....'], next: 1 },
      { t: 'Look along the border. Is there still a gap that somebody can push through?', B: ['....XO...', '...XXO...', '..X.XOO..', '...X.XO..', '..X.XXO..', '...XXO.O.', '...XO.O..', '...XOO...', '...XO....'], ask: ['Yes, a gap', 'No, all closed'], right: 1, no: 'Follow the line between black and white, from top to bottom: they touch all the way.', ok: 'Right, it’s closed all the way. Every point belongs to one of us, so it’s time to pass.' },
      { t: 'And here? Is anything left to gain?', B: ['....XO...', '...XXO...', '..X.XOO..', '...X.XO..', '.........', '...XXO.O.', '...XO.O..', '...XOO...', '...XO....'], ask: ['Yes, a gap', 'No, all closed'], right: 0, no: 'Look at the row in the middle: nothing is there yet.', ok: 'Yes! The middle row is open, so whoever plays there first gets more.' },
      { t: 'Could you put a stone into my area, just to try? If it can’t make two eyes, I catch it. And if I answer, nobody has gained anything. Look whose area is whose.', B: ['....XO...', '...XXO...', '..X.XOO..', '...X.XO..', '..X.XXO..', '...XXO.O.', '...XO.O..', '...XOO...', '...XO....'], own: 1, next: 1 },
      { t: 'I pass, because my borders are closed. Yours are too, so <b>pass</b> as well.', B: ['....XO...', '...XXO...', '..X.XOO..', '...X.XO..', '..X.XXO..', '...XXO.O.', '...XO.O..', '...XOO...', '...XO....'], pass: 1, ok: 'Both passed, so the game is over. Passed too early? You can still tap <b>Play on</b> while you count.' }
    ]],
    ['Who won?', 'Lost stones, counting, and the bonus', [
      { t: 'Now we count. One of my stones sits in your area, and it can’t make two eyes there. You <b>don’t have to catch it</b>: it’s lost. Tap it!', B: ['....XO...', '...XXO...', '.O..XOO..', '...X.XO..', '..X.XXO..', '...XXO.O.', '...XO.O..', '...XOO...', '...XO....'], mark: [1, 2], no: 'That one is safe. The lost one stands alone on your side.', ok: 'It fades, and its point is yours. In a real game the lost stones are <b>marked for you</b>, and you both check them.' },
      { t: 'The squares show who owns what. Every stone and every square is <b>one point</b>, so you have #b, and I have #w.', same: 1, sum: 1, next: 1 },
      { t: 'You went first, and that’s worth a lot. So White always gets a <b>bonus of 7½</b>. The half is there so nobody ever ties.', same: 1, sum: 1, next: 1 },
      { t: 'So: you have #b, and I have #w plus 7½. Who won?', same: 1, sum: 1, ask: ['Black', 'White'], right: 'win', no: 'Add 7½ to my #w, and compare it with your #b.', ok: '#r And if you ever disagree about a stone: tap <b>Play on</b>, and show it on the board. It costs you nothing.' },
      { t: 'You know all the rules now! Start small, on 9 × 9, and lose your first games quickly. That’s how everybody learns Go.', B: ['.........', '.........', '..X...O..', '.........', '....X....', '.........', '..O...X..', '.........', '.........'], next: 1 }
    ]]
  ];
  function step() { return L[cur][2][at]; }
  function rows(R) { var B = [], star = [], dots = [], z = R.length; R.join('').split('').forEach(function (c, i) { B.push(c === 'X' ? 1 : c === 'O' ? 2 : 0); if (c === '*') star.push(i); if (c === '+') dots.push(i); }); return { B: B, star: star, dots: dots, z: z }; }
  function pt(a, z) { return a[1] * z + a[0]; }
  function feed(f) { var prev = JSON.parse(JSON.stringify(S)); f(S.D); S.D.n = ++n; G.state(prev, false); chips(); panel(); }
  function fill(x) { var d = S.D, a = Go.area(d.B, d.z, d.dead || []), b = a.s[1] + a.t[1], w = a.s[2] + a.t[2], g = Math.abs(b - w - 7.5); return x.replace(/#b/g, b).replace(/#w/g, w).replace('#r', (b > w + 7.5 ? 'Black wins' : 'White wins') + ', by ' + (Math.floor(g) || '') + '½.'); }
  function right() { var s = step(), d = S.D, a; if (s.right !== 'win') return s.right; a = Go.area(d.B, d.z, d.dead || []); return a.s[1] + a.t[1] > a.s[2] + a.t[2] + 7.5 ? 0 : 1; }
  // what Tiny says. go: '' no button, or its words
  function say(x, go, again) {
    var K = L[cur][2]; $('coach').innerHTML = '<img alt="" src="' + pic(TI) + '"><div role="status"><span>' + fill(x) + '</span><div class="f"><span>' + (at + 1) + ' of ' + K.length + '</span><button data-l="list">Lessons</button>' + (go ? '<button class="go" data-l="' + (again ? 'again' : 'next') + '">' + go + '</button>' : '') + '</div></div>'; fit();
  }
  function fit() { var c = $('coach'), h; if (!c) return; I18N.flush(); h = Math.round(c.getBoundingClientRect().bottom); if (!list) $('panel').style.top = h + 'px'; if (G.resize) G.resize(); }
  function last() { return at === L[cur][2].length - 1; }
  function onward() { return !last() ? 'Next' : cur < L.length - 1 ? 'Next lesson' : 'Done'; }
  function show1() { // a step begins
    clearTimeout(t); solved = false; var s = step(), r = s.B && rows(s.B); feed(function (d) {
      if (r) { d.z = r.z; d.B = r.B; d.dots = r.dots; d.star = r.star; d.M = []; d.seen = [r.B.join('')]; d.last = []; d.dead = null; d.stage = 'play'; d.keep = null; } else if (d.keep) { d.B = d.keep.slice(); d.M = []; d.dots = []; }
      if (s.want) d.star = [pt(s.want, d.z)]; if (s.dots) d.dots = s.dots.map(function (a) { return pt(a, d.z); }); if (s.was) d.seen = [rows(s.was).B.join('')]; d.own = s.own ? Go.area(d.B, d.z, []).own : null; d.sum = !!s.sum; d.ask = s.ask || null; d.les = s.pass ? 'pass' : true; if (s.mark) { d.stage = 'count'; d.dead = []; d.sum = false; }
      d.turn = s.next || s.ask || s.mark ? TI : ME;
    }); say(s.t, s.next ? onward() : '');
  }
  function done(f) { var s = step(); solved = true; feed(function (d) { if (f) f(d); d.turn = TI; d.ask = null; d.dots = []; }); sfx('got'); say(s.ok, s.then ? '' : onward()); if (s.then) t = setTimeout(function () { var i = s.then === 1 ? faraway() : pt(s.then, S.D.z); feed(function (d) { lay(d, i, 2); if (s.keep) d.keep = d.B.slice(); }); t = setTimeout(function () { say(s.ok, onward()); }, 500); }, 1100); }
  function lay(d, i, c) { var r = Go.put(d.B, d.z, i, c); if (!r) return; d.B = r.B; d.last = r.took; d.M = c === 1 ? [i] : [-1, i]; d.seen.push(r.B.join('')); }
  function faraway() { var d = S.D, i; for (i = d.B.length - 1; i >= 0; i--) if (!d.B[i] && i !== pt([1, 2], 5) && Go.group(Go.put(d.B, d.z, i, 2) ? Go.put(d.B, d.z, i, 2).B : d.B, d.z, i).l.length > 1 && !Go.put(d.B, d.z, i, 2).took.length) return i; return 0; }
  function wrong(f) { var s = step(); feed(function (d) { if (f) f(d); d.turn = TI; d.ask = null; }); tone(220, 0, .18, .07); say(s.no, 'Try again', true); if (s.back) t = setTimeout(function () { var i = pt(s.back, S.D.z); if (!S.D.B[i]) feed(function (d) { lay(d, i, 2); }); }, 700); }
  function good(i) { var s = step(), d = S.D, x, y; if (s.any) return true; if (s.zone) { x = i % d.z; y = i / d.z | 0; return [x, y].every(function (v) { v = Math.min(v, d.z - 1 - v); return v === 2 || v === 3; }); } return (d.star || []).indexOf(i) >= 0; }
  function op(o) { // a move, instead of sending it to the table
    var s = step(), d = S.D; if (solved || list) return true; if (o.op === 'play' && d.turn === ME) { var i = o.i; if (Go.why(d.B, d.z, i, 1, new Set(d.seen))) return true; (good(i) ? done : wrong)(function (x) { lay(x, i, 1); }); }
    else if (o.op === 'pass' && s.pass) done(function (x) { x.stage = 'count'; x.dead = []; }); else if (o.op === 'mark' && s.mark) { var g = Go.group(d.B, d.z, o.i).s; if (o.i === pt(s.mark, d.z)) done(function (x) { x.dead = g; }); else wrong(); } return true;
  }
  function aimed(i) { var s = step(), d = S.D; if (solved || !s.deny || i < 0) return; var A = typeof s.deny[0] === 'number' ? [s.deny] : s.deny; if (A.some(function (a) { return pt(a, d.z) === i; }) && Go.why(d.B, d.z, i, 1, new Set(d.seen))) { solved = true; sfx('got'); say(s.ok, onward()); } }
  function ticks() { return keep('go.done', []); }
  function next() { // the next step, or the next lesson
    if (!last()) { at++; return show1(); } var T = ticks(); if (T.indexOf(cur) < 0) { T.push(cur); put('go.done', T); } if (cur < L.length - 1) { cur++; at = 0; return show1(); } put('learn.go', 1); list = true; panel1();
  }
  function open(i) { cur = i; at = 0; list = false; panel1(); show1(); }
  function panel1() { $('coach').style.display = list ? 'none' : ''; $('panel').style.top = list ? '' : $('panel').style.top; panel(); fit(); }
  function alone() { return LES.S.phase === 'lobby' && LES.S.P.length === 1; }
  function sheet() {
    if (!list) return G.dbg().menu ? MENU() : ''; var T = ticks(), all = T.length === L.length; return '<h2>' + (all ? 'You know Go!' : 'Lessons') + '</h2><p>' + (all ? 'Come back to any lesson whenever you like.' : 'Seven short ones. Skip what you know.') + '</p><div class="pick gls">' + L.map(function (l, i) { var d = T.indexOf(i) >= 0; return '<button data-r="les" data-i="' + i + '"><i class="' + (d ? 'on' : '') + '">' + (d ? '✓' : i + 1) + '</i><span>' + l[0] + '<small>' + l[1] + '</small></span></button>'; }).join('') + '</div>' + (alone() ? '<button class="btn" data-r="tiny">Play Tiny on 9 × 9</button>' : '') + '<button class="btn ' + (alone() ? 'pl' : '') + '" data-r="bye">' + (TR.learn ? 'Done' : LES.S.phase === 'lobby' ? 'Back to the table' : 'Back to the game') + '</button>';
  }
  function MENU() { var w = LES.sheet, h; LES.sheet = null; h = G.panel(); LES.sheet = w; return h; }
  function begin() {
    if (!S || LES) return; var me = of(ME), e = document.createElement('div'), T = ticks(), i = 0; while (T.indexOf(i) >= 0) i++; cur = i < L.length ? i : 0; at = 0; list = T.length > 0; G.shut();
    LES = { S: S, op: op, real: real, stop: stop, sheet: sheet, aimed: aimed, act: act }; S = { code: N.room, g: 'go', phase: 'play', win: '', P: [{ k: ME, name: me.name, a: me.a, c: me.c, on: true, in: true, w: 0 }, { k: TI, name: 'Tiny', a: 'tiny', c: me.c === 4 ? 1 : 4, on: true, in: true, w: 0, bot: 1 }], D: { z: 5, h: 0, b: ME, w: TI, komi: 0, B: rows(L[0][2][0].B).B, M: [], took: {}, last: [], turn: ME, n: ++n, stage: 'play', dead: null, guess: [], ok: {}, back: 0, les: true, seen: [] } }; st = 'play';
    e.id = 'coach'; $('app').insertBefore(e, $('game')); $('app').classList.add('les'); e.onclick = function (v) { var b = v.target.closest('[data-l]'); if (!b) return; var a = b.dataset.l; if (a === 'list') { list = true; panel1(); } else if (a === 'again') show1(); else next(); }; G.begin(); show1(); panel1();
  }
  function act(a, b) {
    if (a === 'les') open(+b.dataset.i); else if (a === 'bye') stop(); else if (a === 'a0' || a === 'a1') { if (solved || !S.D.ask) return; (+a[1] === right() ? done : wrong)(); }
    else if (a === 'tiny') { TR.learn = false; /* in the iPhone app: go on to a game instead of home */ stop(); send({ op: 'bot', lv: 0 }); opt = '9-0-'; var k = 0, w = setInterval(function () { if (S && st === 'lobby' && S.P.length === 2) { clearInterval(w); send({ op: 'start', o: '9-0-' }); } else if (++k > 40) clearInterval(w); }, 100); }
  }
  function real(m) { if (m.op !== 's') return; N.down = false; N.tries = 0; N.wait = 500; N.fresh = false; if (m.S.phase !== LES.S.phase) { stop(true); return heard(m); } LES.S = m.S; if (list) panel(); }
  function stop(quiet) { // back to where they came from
    if (!LES) return; clearTimeout(t); list = false; S = LES.S; st = S.phase; LES = null; var e = $('coach'); if (e) e.remove(); $('app').classList.remove('les'); $('panel').style.top = ''; $('toast').classList.remove('on'); $('game').innerHTML = ''; G.shut(); show(''); if (st !== 'lobby') { G.begin(); G.state(null, true); } if (quiet) return; chips(); panel();
  }
  Learn.more.go = { go: begin, sub: 'Seven tiny lessons' };
  /*T*/Learn.more.go.dbg = function () { return { L: L, cur: cur, at: at, solved: solved, list: list, open: open }; };/*ET*/
})();
