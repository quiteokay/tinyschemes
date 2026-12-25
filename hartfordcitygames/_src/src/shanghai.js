// Shanghai rummy rules. Same idea as the golf engine: one state, the same result on every phone.
var Shanghai = (function () {
  'use strict';
  var G = Golf, clone = G.clone, isAI = G.isAI, N = 7;
  // each round: sets of 3 or more (S), runs of 4 or more (R)
  var CON = ['SS', 'SR', 'RR', 'SSS', 'SSR', 'SRR', 'RRR'], DEAL = [9, 9, 9, 9, 11, 11, 11], MAYI = 2, EXTRA = 2;
  // card id: deck * 54 + 0..51 (suit * 13 + rank, ace = 0), 52 and 53 are jokers
  function c54(id) { return id % 54; }
  function joker(id) { return id % 54 >= 52; }
  function rank(id) { return id % 54 % 13; } // 0 = ace ... 12 = king
  function suit(id) { return (id % 54) / 13 | 0; }
  function pts(id) { if (joker(id)) return 50; var r = rank(id); return r === 0 ? 25 : r >= 9 ? 10 : 5; }
  function sum(h) { return h.reduce(function (a, c) { return a + pts(c); }, 0); }
  function half(real, size) { return real * 2 >= size; } // at least half of a set or run must be real cards
  function asSet(c) {
    var n = c.filter(function (x) { return !joker(x); }); if (c.length < 3 || !half(n.length, c.length)) return null;
    if (!n.every(function (x) { return rank(x) === rank(n[0]); })) return null; return { t: 'S', c: n.concat(c.filter(joker)), r: rank(n[0]) };
  }
  function asRun(c) {
    var n = c.filter(function (x) { return !joker(x); }), J = c.filter(joker), L = c.length; if (L < 4 || L > 13 || !half(n.length, L) || !n.every(function (x) { return suit(x) === suit(n[0]); })) return null;
    for (var hi = 0; hi < 2; hi++) {
      var p = n.map(function (x) { var r = rank(x) + 1; return r === 1 && hi ? 14 : r; }), lo = Math.min.apply(null, p), top = Math.max.apply(null, p), seen = {}, ok = p.every(function (x) { return seen[x] ? false : (seen[x] = 1); });
      if (!ok || top - lo + 1 > L) continue; var spare = L - (top - lo + 1); while (spare && top < 14) { top++; spare--; } while (spare && lo > 1) { lo--; spare--; } if (spare) continue;
      var out = [], j = J.slice(); for (var v = lo; v <= top; v++) { var i = p.indexOf(v); out.push(i >= 0 ? n[i] : j.shift()); } return { t: 'R', c: out, lo: lo, s: suit(n[0]) };
    }
    return null;
  }
  // which end a card can go on: 1 = end, -1 = front, 0 = not at all
  function fits(m, id) {
    var real = m.c.filter(function (x) { return !joker(x); }).length;
    if (joker(id)) { if (!half(real, m.c.length + 1)) return 0; if (m.t === 'S') return 1; return m.lo + m.c.length - 1 < 14 && m.c.length < 13 ? 1 : m.lo > 1 && m.c.length < 13 ? -1 : 0; }
    if (m.t === 'S') return rank(id) === m.r ? 1 : 0;
    if (suit(id) !== m.s || m.c.length >= 13) return 0; var v = rank(id) + 1, end = m.lo + m.c.length; if (v === end || (v === 1 && end === 14)) return 1; return v === m.lo - 1 ? -1 : 0;
  }

  function layable(S, id) { for (var i = 0; i < S.melds.length; i++) if (fits(S.melds[i], id)) return i; return -1; }
  // a joker inside a run can be taken by playing the real card it stands for. It then has to go straight back onto a set or run, the same one included.
  function jokerAt(m, id) { if (!m || m.t !== 'R' || joker(id) || suit(id) !== m.s) return -1; var v = rank(id) + 1, a = v - m.lo; if (a >= 0 && a < m.c.length && joker(m.c[a])) return a; a = 14 - m.lo; return v === 1 && a < m.c.length && joker(m.c[a]) ? a : -1; }
  // the run once the real card has replaced its joker
  function filled(m, id) { var n = clone(m); n.c[jokerAt(m, id)] = id; return n; }
  // ends of a set or run that can take a joker: 1 = end, -1 = front
  function ends(m) { var f = fits(m, 52); if (!f) return []; return m.t === 'R' && f > 0 && m.lo > 1 ? [1, -1] : [f]; }
  // where a joker taken from run k can go: [set or run, end]
  function homes(S, k, id) { var o = []; S.melds.forEach(function (m, i) { ends(i === k ? filled(m, id) : m).forEach(function (e) { o.push([i, e]); }); }); return o; }
  function swapable(S, id) { return S.melds.some(function (m, i) { return jokerAt(m, id) >= 0 && homes(S, i, id).length > 0; }); }
  function playable(S, id) { return layable(S, id) >= 0 || swapable(S, id); }
  function put(M, id, e) { if ((e || fits(M, id)) > 0) M.c.push(id); else { M.c.unshift(id); M.lo--; } }
  // every legal way to get this card from the hand onto the table right now
  function ways(S, i, c) {
    var o = [], add = function (a) { if (act(S, i, a)) o.push(a); };
    S.melds.forEach(function (m, z) { if (joker(c)) ends(m).forEach(function (e) { add({ t: 'lay', c: c, m: z, e: e }); }); else if (fits(m, c)) add({ t: 'lay', c: c, m: z }); });
    S.melds.forEach(function (m, z) { if (jokerAt(m, c) >= 0) homes(S, z, c).forEach(function (h) { add({ t: 'swap', c: c, m: z, to: h[0], e: h[1] }); }); }); return o;
  }
  // the last moves, so everyone can look back at what happened
  function note(S, s, a, c) { S.log = (S.log || []).concat([c === undefined ? [s, a] : [s, a, c]]).slice(-40); }
  // A turn ends with a discard or by going out, and the last card can't be thrown away.
  // So nobody may be left holding one card that fits nowhere.
  function stuck(S, seat) { var h = S.hands[seat]; return h.length === 1 && !playable(S, h[0]); }
  function lobby(code, me, name) { var S = G.lobby(code, me, name); S.game = 'shanghai'; S.meta.wait = { s: 5, ts: 0 }; return S; }
  function start(S) {
    S = clone(S); S.g++; S.hole = 0; S.scores = S.seats.map(function () { return []; }); S.first = Math.floor(G.rng(G.hash(S.code + 'f' + S.g))() * S.seats.length); S.meta.cover = {}; S.meta.pause = { on: false, by: '', ts: S.meta.pause.ts }; return deal(S);
  }
  function deal(S) {
    S.hole++; S.phase = 'play'; S.n = 0; var n = S.seats.length, d = []; if (S.hole > 1) S.first = (S.first + 1) % n;
    for (var i = 0; i < (n > 4 ? 162 : 108); i++) d.push(i); G.shuffle(d, G.rng(G.hash(S.code + '/' + S.g + '/' + S.hole)));
    S.hands = []; for (i = 0; i < n; i++) S.hands.push(d.splice(0, DEAL[S.hole - 1])); S.disc = [d.pop()]; S.deck = d;
    S.melds = []; S.down = S.hands.map(function () { return 0; }); S.buys = S.hands.map(function () { return 0; }); S.turn = S.first; S.need = 'draw'; S.want = 0; delete S.q; delete S.nb; S.may = {}; delete S.at; S.tk = 0; S.from = -1; S.fresh = 1; S.rs = 0; S.out = -1; S.ready = {}; S.up = []; S.held = null; S.log = []; S.last = { t: 'deal' }; return S;
  }
  function settle(S) { if (S.phase === 'holeend' && S.seats.every(function (s, j) { return isAI(S, j) || S.ready[j]; })) return deal(S); return S; }
  function finish(S, who) { S.out = who; S.hands.forEach(function (h, i) { S.scores[i].push(sum(h)); }); S.phase = S.hole >= N ? 'done' : 'holeend'; S.n = 0; S.ready = {}; return S; }
  function refill(S) { if (S.deck.length) return; var top = S.disc.pop(); S.deck = G.shuffle(S.disc, G.rng(G.hash(S.code + 'r' + S.g + '.' + S.hole + '.' + S.rs))); S.disc = top === undefined ? [] : [top]; S.rs++; }
  function pull(S) { refill(S); var c = S.deck.pop(); return c; }
  function canMay(S, j) { return S.phase === 'play' && S.need === 'draw' && S.want < 2 && !S.nb && !!S.fresh && S.disc.length > 0 && j !== S.turn && j !== S.from && !S.down[j] && S.buys[j] < MAYI; }
  function waiting(S, away) { var a = []; for (var j = 0; j < S.seats.length; j++) if (canMay(S, j) && !isAI(S, j) && S.may[j] === undefined && !(away && away(j))) a.push(j); return a; }
  // Who is asking the player whose turn it is? Whoever asked first (S.at: when each one asked). If they cancel, it is the next one's turn to be answered.
  // Computers come after people, in turn order, and ask once the player has reached for the deck (S.q).
  // The player answers: no = takes the discard, yes = gives it away and may then choose between the deck and the next discard (S.nb: no more asking this turn).
  function asker(S) {
    if (S.phase !== 'play' || S.need !== 'draw') return -1; var n = S.seats.length, best = -1, when = 0, at = S.at || {}, i, j;
    for (i = 1; i < n; i++) { j = (S.turn + i) % n; if (S.may[j] === 1 && canMay(S, j)) { var w = at[j] || 9e15; if (best < 0 || w < when) { best = j; when = w; } } }
    if (best < 0 && S.q) for (i = 1; i < n; i++) { j = (S.turn + i) % n; if (isAI(S, j) && canMay(S, j) && wants(S, j)) return j; } return best;
  }
  function give(S, j) {
    var u = S.disc.pop(); S.hands[j].push(u); for (var e = 0; e < EXTRA; e++) { var x = pull(S); if (x !== undefined) S.hands[j].push(x); }
    S.buys[j]++; delete S.q; S.nb = 1; S.fresh = S.disc.length ? 1 : 0; S.want = S.disc.length ? 0 : 2; S.last = { t: 'may', s: j, c: u }; note(S, j, 'may', u); return S;
  }
  // took the discard by accident? As long as nothing else has happened, it can go back, and the turn starts over
  function canBack(S, j) { var L = S.last || {}; return S.phase === 'play' && S.turn === j && S.need === 'play' && L.t === 'take' && L.s === j && S.hands[j].indexOf(L.c) >= 0; }
  function act(S0, seat, a) {
    var S = clone(S0), h = S.hands[seat], i, n = S.seats.length;
    if (S.phase === 'holeend') { if (a.t !== 'ready' || S.ready[seat]) return null; S.ready[seat] = 1; return settle(S); }
    if (S.phase !== 'play') return null;
    // taking it back: 2 beats 1 when two phones' answers are combined, so a cancel always wins
    if (a.t === 'unmay') { if (!canMay(S, seat) || S.may[seat] !== 1) return null; S.may[seat] = 2; return S; }
    if (a.t === 'may' || a.t === 'pass') { if (!canMay(S, seat) || S.may[seat] !== undefined) return null; S.may[seat] = a.t === 'may' ? 1 : 0; if (a.t === 'may' && a.at) { S.at = S.at || {}; S.at[seat] = a.at; } return S; }
    if (S.turn !== seat) return null; S.n++;
    if (a.t === 'back') { if (!canBack(S0, seat)) return null; var bc = S.last.c; h.splice(h.indexOf(bc), 1); S.disc.push(bc); S.need = 'draw'; S.want = 0; S.fresh = 1; S.last = { t: 'back', s: seat, c: bc }; note(S, seat, 'back', bc); return S; }
    if (S.need === 'draw') {
      var by = asker(S), ai = isAI(S, seat);
      if (a.t === 'take' && S.want < 2 && S.disc.length && S.fresh) { var c = S.disc.pop(); h.push(c); S.need = 'play'; S.want = 0; S.fresh = 0; delete S.q; S.last = { t: 'take', s: seat, c: c }; if (by >= 0 && !ai) S.last.no = by; note(S, seat, 'take', c); return S; }
      if (a.t === 'yes') return by < 0 || (a.j !== by && !(S.may[a.j] === 1 && canMay(S, a.j))) ? null : give(S, a.j);
      if (a.t === 'deck' && S.want === 0 && !S.nb) { if (by >= 0 && !ai) return null; S.want = 1; S.last = { t: 'ask', s: seat }; return S; }
      if ((a.t === 'go' && S.want) || (a.t === 'deck' && S.nb)) {
        if (S.want === 1) { var had = by >= 0; S.q = 1; by = asker(S); if (by >= 0) return ai ? give(S, by) : had ? null : (S.last = { t: 'asks', s: by }, S); }
        delete S.q; var k = pull(S); if (k === undefined || S.rs > 6) { if (k !== undefined) S.deck.push(k); return finish(S, -1); } h.push(k); S.want = 0; S.need = 'play'; S.fresh = 0; S.last = { t: 'draw', s: seat, c: k }; note(S, seat, 'draw'); return S;
      }
      return null;
    }
    if (a.t === 'down') {
      var con = CON[S.hole - 1]; if (S.down[seat] || !Array.isArray(a.m) || a.m.length !== con.length) return null; var used = {}, ms = [];
      for (i = 0; i < con.length; i++) { var q = a.m[i]; if (!Array.isArray(q) || !q.every(function (y) { return h.indexOf(y) >= 0 && !used[y] && (used[y] = 1); })) return null; var m = con[i] === 'S' ? asSet(q) : asRun(q); if (!m) return null; m.o = seat; ms.push(m); }
      if (S.hole === N && Object.keys(used).length !== h.length) return null; // the last round is all or nothing
      S.melds = S.melds.concat(ms); S.hands[seat] = h.filter(function (y) { return !used[y]; }); S.down[seat] = 1; S.last = { t: 'down', s: seat }; note(S, seat, 'down'); return stuck(S, seat) ? null : S.hands[seat].length ? S : finish(S, seat);
    }
    // only for games saved before the rule above
    if (a.t === 'keep') { if (!stuck(S, seat)) return null; S.tk++; delete S.q; delete S.nb; S.fresh = S.disc.length ? 1 : 0; S.may = {}; delete S.at; S.want = 0; S.need = 'draw'; S.last = { t: 'keep', s: seat }; note(S, seat, 'keep'); S.turn = (seat + 1) % n; return S; }
    i = h.indexOf(a.c); if (i < 0) return null;
    if (a.t === 'lay') { var M = S.melds[a.m], f; if (!S.down[seat] || !M || !(f = fits(M, a.c))) return null; h.splice(i, 1); if (a.e && (!joker(a.c) || ends(M).indexOf(a.e) < 0)) return null; put(M, a.c, a.e); S.last = { t: 'lay', s: seat, c: a.c, m: a.m }; note(S, seat, 'lay', a.c); return stuck(S, seat) ? null : h.length ? S : finish(S, seat); }
    if (a.t === 'swap') {
      var A = S.melds[a.m], Z = S.melds[a.to], at = jokerAt(A, a.c); if (!S.down[seat] || !Z || at < 0 || !ends(a.m === a.to ? filled(A, a.c) : Z).some(function (e) { return !a.e || a.e === e; })) return null;
      h.splice(i, 1); var J = A.c[at]; A.c[at] = a.c; put(Z, J, a.e); S.last = { t: 'swap', s: seat, c: a.c, m: a.m, to: a.to }; note(S, seat, 'swap', a.c); return stuck(S, seat) ? null : h.length ? S : finish(S, seat);
    }
    if (a.t === 'toss') { if (h.length < 2) return null; h.splice(i, 1); S.disc.push(a.c); S.tk++; delete S.q; delete S.nb; S.from = seat; S.fresh = 1; S.may = {}; delete S.at; S.want = 0; S.last = { t: 'toss', s: seat, c: a.c }; note(S, seat, 'toss', a.c); S.need = 'draw'; S.turn = (seat + 1) % n; return S; }
    return null;
  }

  // ---------------------------------------------------------------- finding sets and runs in a hand
  // returns how many cards are still missing (def) and which cards belong to which set or run
  function solve(hand, con) {
    var cnt = [], J = 0, i, nS = con.replace(/R/g, '').length, nR = con.length - nS; for (i = 0; i < 52; i++) cnt.push(0); hand.forEach(function (x) { if (joker(x)) J++; else cnt[c54(x)]++; });
    var best = { key: 1e9, def: 99, pick: null }, pick = [], any = [], r, s;
    for (r = 0; r < 13; r++) any.push(cnt[r] + cnt[r + 13] + cnt[r + 26] + cnt[r + 39]);
    function end(M, cap) { var d = M - Math.min(J, cap), k = d * 10 + M; if (k < best.key) best = { key: k, def: d, pick: pick.slice(nR).concat(pick.slice(0, nR)) }; }
    function low(M) { return Math.max(0, M - J) * 10 + M; }
    function sets(left, from, M, cap) {
      if (!left) return end(M, cap);
      for (var r = from; r < 13; r++) { var have = 0, use = [], s, c; for (s = 0; s < 4; s++) for (c = cnt[r + s * 13]; c > 0 && have < 3; c--) { use.push(r + s * 13); have++; } if (!have) continue; var m = 3 - have; if (low(M + m) >= best.key) continue; use.forEach(function (u) { cnt[u]--; }); pick.push(use); sets(left - 1, r, M + m, cap + Math.min(m, 1)); pick.pop(); use.forEach(function (u) { cnt[u]++; }); }
    }
    function runs(left, from, M, cap) {
      if (!left) return sets(nS, 0, M, cap);
      for (var w = from; w < 44; w++) { var s = w / 11 | 0, a = w % 11, use = [], q; for (q = 0; q < 4; q++) { var id = s * 13 + (a + q) % 13; if (cnt[id]) use.push(id); } if (!use.length) continue; var m = 4 - use.length; if (low(M + m) >= best.key) continue; use.forEach(function (u) { cnt[u]--; }); pick.push(use); runs(left - 1, w, M + m, cap + Math.min(m, 2)); pick.pop(); use.forEach(function (u) { cnt[u]++; }); }
    }
    runs(nR, 0, 0, 0); return best;
  }
  // For the results: the hand sorted into the sets and runs it was closest to. null = a card that was missing. Few missing cards first, then as many cards as possible in use
  function goal(hand, con) {
    var js = hand.filter(joker), pool = [], cnt = [], i, nS = con.replace(/R/g, '').length, nR = con.length - nS; for (i = 0; i < 52; i++) { cnt.push(0); pool.push([]); } hand.forEach(function (y) { if (!joker(y)) { cnt[c54(y)]++; pool[c54(y)].push(y); } });
    var iv = [], best = null; for (var s = 0; s < 4; s++) { var v = []; for (i = 1; i <= 14; i++) if (cnt[s * 13 + (i - 1) % 13]) v.push(i); v.forEach(function (a) { v.forEach(function (b) { if (b >= a && b - a < 13) iv.push([s, a, b]); }); }); }
    function sets(runs, need, room, used) {
      var left = cnt.slice(), rk = [], out = [], q, r; for (r = 0; r < 13; r++) rk.push(left[r] + left[r + 13] + left[r + 26] + left[r + 39]);
      for (q = 0; q < nS; q++) { var m = 0; for (r = 1; r < 13; r++) if (Math.min(3, rk[r]) > Math.min(3, rk[m])) m = r; var g = Math.min(3, rk[m]); out.push(g ? m : -1); rk[m] -= g; need += 3 - g; room += Math.min(3 - g, g); used += g; }
      out.forEach(function (m, q) { if (m >= 0 && out.indexOf(m) === q) used += rk[m]; }); var miss = need - Math.min(js.length, room), key = miss * 100 - used; if (!best || key < best.key) best = { key: key, miss: miss, runs: runs.slice(), sets: out };
    }
    function go(k, from, runs, need, room, used) {
      if (!k) return sets(runs, need, room, used); if (best && (need - js.length) * 100 - hand.length > best.key) return; var any = false;
      for (var z = from; z < iv.length; z++) { var w = iv[z], ids = [], y; for (y = w[1]; y <= w[2]; y++) { var id = w[0] * 13 + (y - 1) % 13; if (cnt[id]) ids.push(id); else if (y === w[1] || y === w[2]) { ids = null; break; } } if (!ids) continue; any = true;
        var h = Math.max(4, w[2] - w[1] + 1) - ids.length; ids.forEach(function (u) { cnt[u]--; }); go(k - 1, z, runs.concat([w]), need + h, room + Math.min(h, ids.length), used + ids.length); ids.forEach(function (u) { cnt[u]++; }); }
      if (!any) go(k - 1, iv.length, runs.concat([null]), need + 4, room, used);
    }
    go(nR, 0, [], 0, 0, 0); js = js.slice();
    var groups = best.runs.map(function (w) { if (!w) return [null, null, null, null]; var lo = w[1], hi = w[2], o = []; while (hi - lo < 3) { if (hi < 14) hi++; else lo--; } for (var y = lo; y <= hi; y++) { var p = pool[w[0] * 13 + (y - 1) % 13]; o.push(y >= w[1] && y <= w[2] && p.length ? p.shift() : null); } return o; });
    var st = best.sets.map(function (m) { var o = []; if (m >= 0) for (var u = 0; u < 4; u++) while (pool[m + u * 13].length && o.length < 3) o.push(pool[m + u * 13].shift()); while (o.length < 3) o.push(null); return o; });
    best.sets.forEach(function (m, q) { if (m >= 0 && best.sets.indexOf(m) === q) for (var u = 0; u < 4; u++) while (pool[m + u * 13].length) st[q].push(pool[m + u * 13].shift()); });
    st = st.concat(groups); st.forEach(function (o) { var real = o.filter(function (y) { return y !== null; }).length; for (var y = 0; y < o.length && js.length && real; y++) if (o[y] === null) { o[y] = js.shift(); real--; } });
    return { groups: st, rest: js.concat.apply([], pool).concat(js), miss: st.reduce(function (n, o) { return n + o.filter(function (y) { return y === null; }).length; }, 0) };
  }
  // last round: split the whole hand into exactly three runs, or null
  function whole(hand) {
    var J = hand.filter(joker), by = [[], [], [], []], i, n = hand.length; if (n < 12) return null; hand.forEach(function (x) { if (!joker(x)) by[suit(x)].push(x); }); if (by.filter(function (b) { return b.length; }).length > 3) return null;
    function go(cards, left, js, out) { // cards: [value, id] sorted by suit then value
      if (!cards.length) { if (left) return null; var o = out.map(function (r) { return { c: r.c.slice(), j: r.j, real: r.c.length }; }), k = 0, spare = js; o.forEach(function (r) { var room = Math.min(13, r.real * 2) - r.real - r.j, add = Math.min(room, spare); r.j += add; spare -= add; }); return spare ? null : o.map(function (r) { for (var q = 0; q < r.j; q++) r.c.push(J[k++]); return r.c; }); }
      if (!left) return null; var s = cards[0][2], v0 = cards[0][0];
      for (var hi = 14; hi >= v0; hi--) { // the lowest card starts a run that ends at hi
        if (hi - v0 > 12) continue; var use = [], rest = [], seen = {}, top = 0; cards.forEach(function (c) { if (c[2] === s && c[0] <= hi && !seen[c[0]]) { seen[c[0]] = 1; use.push(c[1]); top = c[0]; } else rest.push(c); }); if (top !== hi) continue;
        var need = Math.max(4, hi - v0 + 1) - use.length; if (need > js || need > use.length) continue; var r = go(rest, left - 1, js - need, out.concat([{ c: use, j: need }])); if (r) return r;
      }
      return null;
    }
    var aces = hand.filter(function (x) { return !joker(x) && rank(x) === 0; });
    for (var m = 0; m < 1 << aces.length; m++) { var cs = hand.filter(function (x) { return !joker(x); }).map(function (x) { var a = aces.indexOf(x); return [a >= 0 && m >> a & 1 ? 14 : rank(x) + 1, x, suit(x)]; }).sort(function (a, b) { return a[2] - b[2] || a[0] - b[0]; }), got = go(cs, 3, J.length, []); if (got && got.every(asRun)) return got; }
    return null;
  }
  // the actual cards to lay down, or null when the hand isn't ready
  function ready(hand, con) {
    if (con === 'RRR') return whole(hand);
    var b = solve(hand, con); if (b.def > 0 || !b.pick) return null; var pool = hand.slice(), js = hand.filter(joker), out = b.pick.map(function (p, i) { var c = p.map(function (v) { var k = pool.findIndex(function (x) { return c54(x) === v; }); return pool.splice(k, 1)[0]; }), need = con[i] === 'S' ? 3 : 4; while (c.length < need) c.push(js.shift()); return c; });
    return out.every(function (c, i) { return c.indexOf(undefined) < 0 && (con[i] === 'S' ? asSet(c) : asRun(c)); }) ? out : null;
  }
  // the sets and runs this player may lay down right now, or null
  function plan(S, i) {
    var h = S.hands[i], con = CON[S.hole - 1]; if (S.down[i]) return null; var m = ready(h, con), t = Object.assign({}, S, { turn: i, need: 'play' }), ok = function (x) { return x && act(t, i, { t: 'down', m: x }); }; if (ok(m)) return m; if (!m || S.hole === N) return null;
    // another choice may leave a card that does fit somewhere
    for (var k = 0; k < h.length; k++) { var rest = h.slice(); rest.splice(k, 1); m = ready(rest, con); if (ok(m)) return m; } return null;
  }
  function link(h, con) { var v = 0, S = con.indexOf('S') >= 0, R = con.indexOf('R') >= 0; for (var i = 0; i < h.length; i++) for (var j = i + 1; j < h.length; j++) { var a = h[i], b = h[j]; if (joker(a) || joker(b)) continue; if (S && rank(a) === rank(b)) v += 2; if (R && suit(a) === suit(b)) { var d = Math.abs(rank(a) - rank(b)); if (d > 9) d = 13 - d; if (d > 0 && d < 4) v += 2 - d * .4; } } return v; }
  function worth(h, con) { return solve(h, con).key * 10 - link(h, con) * 2 + sum(h) * .12; }
  function wants(S, j) { // would this computer say "May I?"
    if (S.hole === N) return false; var c = S.disc[S.disc.length - 1], h = S.hands[j], con = CON[S.hole - 1], r = G.rng(G.hash([S.code, S.g, S.hole, S.tk, j, 'may'])), a = solve(h, con).def, b = solve(h.concat(c), con).def; if (b >= a && !joker(c)) return false;
    var lv = S.seats[j].ai || 'hard'; if (lv === 'easy') return r() < .3; var low = S.hands.some(function (x, i) { return i !== j && S.down[i] && x.length < 4; }); return a >= 2 && !low || b === 0;
  }
  // a legal way to get this card onto the table, or null
  function play(S, i, c) { return ways(S, i, c)[0] || null; }
  function think(S, i) {
    var h = S.hands[i], con = CON[S.hole - 1], easy = S.seats[i].ai === 'easy', r = G.rng(G.hash([S.code, S.g, S.hole, S.n, i, 'sh'])), k;
    if (S.need === 'draw') {
      var by = isAI(S, i) ? -1 : asker(S), c = S.disc[S.disc.length - 1];
      if (by >= 0) return !S.down[i] && (joker(c) || solve(h.concat(c), con).def < solve(h, con).def) ? { t: 'take' } : { t: 'yes', j: by };
      if (S.want) return { t: 'go' }; if (c === undefined || !S.fresh) return { t: 'deck' };
      if (S.down[i]) return { t: playable(S, c) && !(easy && r() < .4) ? 'take' : 'deck' };
      return { t: joker(c) || solve(h.concat(c), con).def < solve(h, con).def ? 'take' : 'deck' };
    }
    if (h.length === 1) return play(S, i, h[0]) || { t: 'keep' };
    // two cards left: go out if both fit, otherwise throw one away and keep the one that can go out next time
    if (S.down[i] && h.length === 2) {
      for (k = 0; k < 2; k++) { var p2 = play(S, i, h[k]); if (p2) return p2; }
      var f0 = playable(S, h[0]), f1 = playable(S, h[1]); if (f0 !== f1) return { t: 'toss', c: f0 ? h[1] : h[0] };
      return { t: 'toss', c: pts(h[0]) >= pts(h[1]) ? h[0] : h[1] };
    }
    if (!S.down[i]) { var m = plan(S, i); if (m) return { t: 'down', m: m }; }
    else for (k = 0; k < h.length; k++) { var pl = play(S, i, h[k]); if (pl && !(easy && r() < .25)) return pl; }
    var L = h.filter(function (x) { return !joker(x); }); if (!L.length) return { t: 'toss', c: h[0] };
    if (S.down[i]) { L.sort(function (a, b) { return pts(b) - pts(a); }); return { t: 'toss', c: L[0] }; }
    var seen = {}, opt = []; L.forEach(function (x) { var t = c54(x); if (seen[t]) return; seen[t] = 1; var rest = h.slice(); rest.splice(h.indexOf(x), 1); opt.push([worth(rest, con) + (!easy && layable(S, x) >= 0 ? 3 : 0), x]); });
    opt.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); return { t: 'toss', c: opt[easy && r() < .45 ? Math.min(opt.length - 1, 1 + Math.floor(r() * 3)) : 0][1] };
  }
  function valid(S) {
    try {
      if (!S || S.game !== 'shanghai' || typeof S.code !== 'string' || !(S.phase in G.RANK) || !Array.isArray(S.seats) || S.seats.length < 1 || S.seats.length > 6 || !S.meta.pause || !S.meta.cover) return false;
      if (!S.seats.every(function (s) { return typeof s.k === 'string' && typeof s.name === 'string' && s.name.length <= 20 && /^[\w-]{1,24}$/.test(s.k); })) return false; if (S.phase === 'lobby') return true;
      var n = S.seats.length, max = n > 4 ? 162 : 108, used = {}, all = [].concat(S.deck, S.disc); S.hands.forEach(function (h) { all = all.concat(h); }); S.melds.forEach(function (m) { all = all.concat(m.c); });
      return S.hole >= 1 && S.hole <= N && S.hands.length === n && S.scores.length === n && S.down.length === n && S.buys.length === n && S.turn >= 0 && S.turn < n && typeof S.may === 'object' && all.length === max && all.every(function (c) { return Number.isInteger(c) && c >= 0 && c < max && !used[c] && (used[c] = 1); }) && S.melds.every(function (m) { return (m.t === 'S' || m.t === 'R') && m.o >= 0 && m.o < n; });
    } catch (e) { return false; }
  }
  return { N: N, CON: CON, DEAL: DEAL, MAYI: MAYI, EXTRA: EXTRA, joker: joker, rank: rank, suit: suit, pts: pts, sum: sum, asSet: asSet, asRun: asRun, fits: fits, canMay: canMay, canBack: canBack, asker: asker, goal: goal, waiting: waiting, ready: ready, plan: plan, stuck: stuck, layable: layable, jokerAt: jokerAt, ways: ways, solve: solve, lobby: lobby, start: start, act: act, settle: settle, merge: function (A, B) { return G.merge(A, B, settle); }, valid: valid, think: think };
})();
if (typeof module !== 'undefined') module.exports = Shanghai;
