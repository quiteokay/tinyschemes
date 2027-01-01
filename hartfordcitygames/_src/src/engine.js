// Pure game rules. Every phone runs the same code, so the same state always gives the same result.
var Golf = (function () {
  'use strict';
  var HOLES = 9; // a state with len has that many instead: somebody's first game against Tiny. Only ever on one phone, because versions before v0.78 don't know it
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; }
  function shuffle(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function bits(n) { var c = 0; while (n) { c += n & 1; n >>= 1; } return c; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function newDeck() { var d = []; for (var v = 0; v <= 12; v++) for (var i = 0; i < 8; i++) d.push(v); for (i = 0; i < 4; i++) d.push(-5); return d; }

  // Score 8 cards (0-3 top row, 4-7 underneath). null = still hidden, counts as nothing.
  function score(c) {
    var sum = 0, pairs = {}, bonus = 0, cols = [], v;
    for (var i = 0; i < 4; i++) {
      var a = c[i], b = c[i + 4], m = a !== null && a === b;
      if (m) { pairs[a] = (pairs[a] || 0) + 1; cols.push(i); }
      if (m && a !== -5) continue;
      sum += (a || 0) + (b || 0);
    }
    for (v in pairs) { var n = pairs[v]; if (v === '-5') bonus += n >= 2 ? -10 : 0; else bonus += n >= 4 ? -20 : n === 3 ? -15 : n === 2 ? -10 : 0; }
    return { total: sum + bonus, sum: sum, bonus: bonus, cols: cols };
  }
  function seen(S, i) { return S.hands[i].map(function (v, p) { return S.up[i] >> p & 1 ? v : null; }); }
  function isAI(S, i) { return !!S.seats[i].ai || !!(S.meta.cover[i] && S.meta.cover[i].on); }
  function level(S, i) { return S.seats[i].ai || 'hard'; }

  function lobby(code, me, name) { return { code: code, g: 0, hole: 0, phase: 'lobby', n: 0, seats: [{ k: me, name: name, ai: null }], hands: [], up: [], deck: [], disc: [], turn: 0, held: null, need: 'src', out: -1, first: 0, scores: [[]], ready: {}, last: null, meta: { pause: { on: false, by: '', ts: 0 }, cover: {} } }; }
  function start(S) {
    S = clone(S); S.g++; S.hole = 0; S.scores = S.seats.map(function () { return []; }); S.first = Math.floor(rng(hash(S.code + 'f' + S.g))() * S.seats.length); S.meta.cover = {}; S.meta.pause = { on: false, by: '', ts: S.meta.pause.ts };
    return deal(S);
  }
  function deal(S) {
    S.hole++; S.phase = 'tee'; S.n = 0; var N = S.seats.length;
    if (S.hole > 1) S.first = (S.first + 1) % N;
    var d = shuffle(newDeck(), rng(hash(S.code + '/' + S.g + '/' + S.hole))); S.hands = []; S.up = [];
    for (var i = 0; i < N; i++) { S.hands.push(d.splice(0, 8)); S.up.push(0); }
    S.disc = [d.pop()]; S.deck = d; S.held = null; S.need = 'src'; S.out = -1; S.turn = S.first; S.ready = {}; S.last = { t: 'deal' };
    return settle(S);
  }
  // automatic progress that every phone works out for itself
  function settle(S) {
    var i, N = S.seats.length;
    if (S.phase === 'tee') {
      for (i = 0; i < N; i++) if (isAI(S, i)) { var r = rng(hash(S.code + 't' + S.g + '.' + S.hole + '.' + i)), guard = 0; while (bits(S.up[i]) < 2 && guard++ < 99) { var p = Math.floor(r() * 8); if (!(S.up[i] >> (p + 4) % 8 & 1)) S.up[i] |= 1 << p; } }
      if (S.up.every(function (u) { return bits(u) >= 2; })) { S.phase = 'play'; S.n = 0; S.turn = S.first; S.need = 'src'; S.last = { t: 'go' }; }
    }
    if (S.phase === 'holeend') {
      if (S.seats.every(function (s, j) { return isAI(S, j) || S.ready[j]; })) return deal(S);
    }
    return S;
  }
  function endTurn(S) {
    S.held = null; S.need = 'src';
    if (S.out < 0 && S.up[S.turn] === 255) S.out = S.turn;
    S.turn = (S.turn + 1) % S.seats.length;
    if (S.turn === S.out) {
      S.up = S.up.map(function () { return 255; });
      S.hands.forEach(function (h, i) { S.scores[i].push(score(h).total); });
      S.phase = S.hole >= (S.len || HOLES) ? 'done' : 'holeend'; S.n = 0; S.ready = {}; 
    }
    return S;
  }
  function refill(S) { if (!S.deck.length) { var top = S.disc.pop(); S.deck = shuffle(S.disc, rng(hash(S.code + 'r' + S.g + '.' + S.hole + '.' + S.n))); S.disc = [top]; } }
  // returns the next state, or null if the move isn't allowed
  function act(S0, seat, a) {
    var S = clone(S0), h = S.hands[seat], up = S.up[seat], bit = 1 << a.p, okP = a.p >= 0 && a.p < 8;
    if (S.phase === 'tee') { if (a.t !== 'flip' || !okP || up & bit || bits(up) >= 2) return null; S.up[seat] |= bit; S.last = { t: 'flip', s: seat, p: a.p }; return settle(S); }
    if (S.phase === 'holeend') { if (a.t !== 'ready' || S.ready[seat]) return null; S.ready[seat] = 1; return settle(S); }
    if (S.phase !== 'play' || S.turn !== seat) return null;
    S.n++;
    if (S.need === 'src') {
      if (a.t === 'draw') { refill(S); S.held = { c: S.deck.pop(), from: 'deck' }; refill(S); }
      else if (a.t === 'take' && S.disc.length) S.held = { c: S.disc.pop(), from: 'disc' };
      else return null;
      S.need = 'card'; S.last = { t: a.t, s: seat, c: S.held.c }; return S;
    }
    if (S.need === 'card') {
      if (a.t === 'put' && okP) { var old = h[a.p]; h[a.p] = S.held.c; S.up[seat] |= bit; S.disc.push(old); S.last = { t: 'put', s: seat, p: a.p, c: S.held.c, o: old, hid: !(up & bit) }; return endTurn(S); }
      if (a.t === 'toss') {
        S.disc.push(S.held.c); S.last = { t: 'toss', s: seat, c: S.held.c };
        if (S.held.from === 'disc') { S.held = null; S.need = 'src'; S.last.t = 'back'; return S; }
        S.held = null; if (S.out >= 0) return endTurn(S); S.need = 'flip'; return S;
      }
      return null;
    }
    if (S.need === 'flip') {
      if (a.t === 'turn' && okP && !(up & bit)) { S.up[seat] |= bit; S.last = { t: 'turn', s: seat, p: a.p }; return endTurn(S); }
      if (a.t === 'hold' && bits(up) === 7) { S.last = { t: 'hold', s: seat }; return endTurn(S); }
    }
    return null;
  }

  // ---------------------------------------------------------------- merging copies from different phones
  var RANK = { lobby: 0, tee: 1, play: 2, holeend: 3, done: 4 };
  function order(S) { return [S.g, S.hole, RANK[S.phase], S.n]; }
  function cmp(a, b) { var x = order(a), y = order(b); for (var i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; }
  function core(S) { var m = S.meta; S.meta = 0; var j = JSON.stringify(S); S.meta = m; return j; }
  function merge(A, B, fin) {
    if (A.code !== B.code) return A;
    var c = cmp(A, B), W = clone(c > 0 ? A : c < 0 ? B : core(A) >= core(B) ? A : B), L = W && c > 0 ? B : A;
    if (c === 0 && W.phase === 'tee') W.up = A.up.map(function (u, i) { return u | B.up[i]; });
    if (c === 0 && W.phase === 'holeend') for (var k in Object.assign({}, A.ready, B.ready)) W.ready[k] = 1;
    // answers to "May I?" are kept even when they cross paths with the next move
    if (A.may && A.g === B.g && A.hole === B.hole && A.tk === B.tk) { var my = {}, kk; for (kk in B.may) my[kk] = B.may[kk]; for (kk in A.may) if (!(kk in my) || A.may[kk] > my[kk]) my[kk] = A.may[kk]; W.may = {}; Object.keys(my).sort().forEach(function (z) { W.may[z] = my[z]; }); var ta = Object.assign({}, B.at, A.at); if (Object.keys(ta).length) { W.at = {}; Object.keys(ta).sort().forEach(function (z) { W.at[z] = Math.min((A.at || {})[z] || 9e15, (B.at || {})[z] || 9e15); }); } }
    var pa = A.meta.pause, pb = B.meta.pause; W.meta.pause = clone(pa.ts >= pb.ts ? pa : pb);
    var wa = A.meta.wait, wb = B.meta.wait; if (wa || wb) W.meta.wait = clone(!wb || (wa && wa.ts >= wb.ts) ? wa : wb);
    if (A.g === B.g) { W.meta.cover = {}; [A, B].forEach(function (X) { for (var i in X.meta.cover) { var q = X.meta.cover[i]; if (!W.meta.cover[i] || q.ts > W.meta.cover[i].ts) W.meta.cover[i] = clone(q); } }); }
    return (fin || settle)(W);
  }
  function valid(S) {
    try {
      if (!S || typeof S.code !== 'string' || !(S.phase in RANK) || !Array.isArray(S.seats) || S.seats.length < 1 || S.seats.length > 6 || !S.meta || !S.meta.pause || !S.meta.cover) return false;
      if (S.len !== undefined && !(Number.isInteger(S.len) && S.len > 0 && S.len <= HOLES)) return false;
      if (!S.seats.every(function (s) { return typeof s.k === 'string' && typeof s.name === 'string' && s.name.length <= 20 && /^[\w-]{1,24}$/.test(s.k); })) return false;
      if (S.phase === 'lobby') return true;
      var N = S.seats.length, card = function (v) { return Number.isInteger(v) && v >= -5 && v <= 12; };
      return S.hands.length === N && S.up.length === N && S.scores.length === N && S.turn >= 0 && S.turn < N && S.hands.every(function (h) { return h.length === 8 && h.every(card); }) && S.deck.every(card) && S.disc.every(card) && (!S.held || card(S.held.c));
    } catch (e) { return false; }
  }

  // ---------------------------------------------------------------- computer players
  var HID = 5.6;
  function est(h) { // expected strokes for a hand with some hidden cards
    var s = score(h).total;
    for (var i = 0; i < 4; i++) { var a = h[i], b = h[i + 4]; if (a === null) s += HID; if (b === null) s += HID; if ((a === null) !== (b === null)) { var k = a === null ? b : a; if (k > 0) s -= .8 + k * .16; } }
    return s;
  }
  function bestPut(h, c, base) { var best = { p: -1, g: -99 }; for (var p = 0; p < 8; p++) { var x = h.slice(); x[p] = c; var g = base - est(x) + (h[p] === null ? .05 : 0); if (g > best.g) best = { p: p, g: g }; } return best; }
  function think(S, i) {
    var h = seen(S, i), lv = level(S, i), r = rng(hash([S.code, S.g, S.hole, S.n, i, 'ai'])), base = est(h), hidden = []; h.forEach(function (v, p) { if (v === null) hidden.push(p); });
    var top = S.disc[S.disc.length - 1], final = S.out >= 0, easy = lv === 'easy';
    var others = 99; for (var j = 0; j < S.seats.length; j++) if (j !== i) others = Math.min(others, est(seen(S, j)) - (final ? 0 : 3));
    function risky(p, c) { if (final || hidden.length !== 1 || hidden[0] !== p) return false; var x = h.slice(); x[p] = c === undefined ? HID : c; return score(x).total > others; }
    if (S.need === 'src') {
      var t = bestPut(h, top, base);
      if (easy) return { t: (t.g > 4.5 || top <= 2) && r() < .8 ? 'take' : 'draw' };
      var avg = 0, w = 0; for (var c = -5; c <= 12; c++) { if (c < 0 && c > -5) continue; var k = c === -5 ? 4 : 8; avg += k * Math.max(0, bestPut(h, c, base).g); w += k; }
      return { t: t.g > avg / w + .2 && !risky(t.p, top) ? 'take' : 'draw' };
    }
    if (S.need === 'card') {
      var c2 = S.held.c, b = bestPut(h, c2, base);
      if (easy) { if (S.held.from === 'disc') return { t: 'put', p: b.p }; if (r() < .22 && hidden.length > 1) return { t: 'put', p: hidden[Math.floor(r() * hidden.length)] }; return b.g > 1.5 ? { t: 'put', p: b.p } : { t: 'toss' }; }
      if (S.held.from === 'disc') return { t: 'put', p: b.p };
      if (risky(b.p, c2)) { var alt = { p: -1, g: 0 }; for (var p = 0; p < 8; p++) if (h[p] !== null) { var x = h.slice(); x[p] = c2; var gg = base - est(x); if (gg > alt.g) alt = { p: p, g: gg }; } return alt.p >= 0 ? { t: 'put', p: alt.p } : { t: 'toss' }; }
      return b.g > .6 ? { t: 'put', p: b.p } : { t: 'toss' };
    }
    if (hidden.length === 1 && !easy && risky(hidden[0])) return { t: 'hold' };
    if (hidden.length === 1 && easy && r() < .3) return { t: 'hold' };
    // turn over a card in a column that is still fully hidden when possible
    var best = hidden.filter(function (p) { return h[(p + 4) % 8] === null; }); var pool = !easy && best.length ? best : hidden;
    return { t: 'turn', p: pool[Math.floor(r() * pool.length)] };
  }
  return { HOLES: HOLES, RANK: RANK, shuffle: shuffle, rng: rng, hash: hash, bits: bits, clone: clone, score: score, seen: seen, isAI: isAI, lobby: lobby, start: start, act: act, merge: merge, settle: settle, valid: valid, think: think, cmp: cmp, total: function (S, i) { return S.scores[i].reduce(function (a, b) { return a + b; }, 0); } };
})();
if (typeof module !== 'undefined') module.exports = Golf;
