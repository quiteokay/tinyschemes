// Lemonade Lane: everyone runs a lemonade stand. Every morning they all choose in secret at the same time: a spot on the lane, a price, and maybe one of three helpers that work once a game.
// Then the weather comes, the ants come, and at each spot the cheapest stand sells first. No die and no turns: what counts is the forecast and what the others are up to.
// The numbers are also in party/lane.js (LN): a test compares the two
const DAY = 864e5, rnd = n => Math.random() * n | 0;
export const LN = {
  CROWD: [[12, 6, 1], [9, 9, 2], [7, 7, 6], [4, 7, 9], [2, 5, 12]], // Pond, Kite Hill, Market, Bandstand, Tram Stop: ants in the sun, under clouds, in the rain
  FEW: [[8, 4, 1], [6, 6, 2], [5, 5, 4], [3, 5, 6], [2, 4, 8]], // the same with 2 or 3 players: there has to be a shortage, or it doesn't matter what the others do
  SPOTS: { 2: [0, 2, 4], 3: [0, 1, 3, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4] }, // by how many play
  PAY: [9, 6, 3], PRICE: 9, LOW: .5, // the most that anybody pays, by weather, and the highest price. The others pay less, down to LOW of that
  CUPS: 6, MORE: 2, TOP: 6, BAND: 5, FAIR: 6, RICH: 4, // cups a day. A spot without a stand has so many more ants the next day, up to TOP. The band brings BAND more, a fair FAIR more, and big spenders pay up to RICH more
  SKY: [[80, 15, 5], [55, 35, 10], [40, 20, 40], [20, 60, 20], [10, 30, 60], [5, 15, 80]], // the forecasts, in percent
  LAST: 3, // the last day is the Lemon Festival: everything counts so many times
  DAYS: { short: 5, mid: 7, long: 10 }, HELP: ['sign', 'jug', 'band']
};
const who = (S, k) => S.P.find(p => p.k === k), human = p => p && !p.bot, mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const crowd = (D, s, w) => LN[D.order.length < 4 ? 'FEW' : 'CROWD'][s][w] + D.more[s] + (D.fun.s === s && D.fun.t === 'fair' ? LN.FAIR : 0); // the ants at spot s in weather w
export const pays = (D, s, w) => LN.PAY[w] + (D.fun.s === s && D.fun.t === 'rich' ? LN.RICH : 0); // the most that anybody pays there
const BAG = {};
export const purses = (n, top) => (BAG[n + '/' + top] ||= Array.from({ length: n }, (_, i) => top - Math.floor((i + .5) * Math.ceil(top * (1 - LN.LOW)) / n))).slice(); // what each of n ants pays at most, evenly spread
export const need = S => S.phase !== 'play' ? [] : S.D.order.filter(k => S.D.pick[k] === undefined); // who hasn't chosen yet
const pending = S => need(S).some(k => (who(S, k) || {}).bot), touch = (S, ms) => { S.due = Date.now() + (pending(S) ? ms : 3 * DAY); };

// one spot on one day. L: the stands there, [{k, p: price, x: helper}], Q: the ants' purses in the order they come. -> cups sold: {k: n}, and who bought where, one entry per ant ('' if nobody)
export function sell(L, Q) {
  const cups = {}, sold = {}, line = L.slice().sort((a, b) => (b.x === 'sign') - (a.x === 'sign') || a.p - b.p); for (const a of L) { cups[a.k] = LN.CUPS * (a.x === 'jug' ? 2 : 1); sold[a.k] = 0; }
  const went = Q.map(q => { let best = null; for (const a of line) if (a.p <= q && sold[a.k] < cups[a.k]) { if (!best) best = a; else if (a.p === best.p && (a.x === 'sign') === (best.x === 'sign') && sold[a.k] < sold[best.k]) best = a; } if (!best) return ''; sold[best.k]++; return best.k; }); // the same price: they take turns
  return { sold, went };
}
const POT = {}, blend = (n, top) => POT[n + '/' + top] ||= purses(n, top).map((q, i) => [q, i * 7 % n]).sort((a, b) => a[1] - b[1]).map(a => a[0]); // the same ants in a mixed order, for the computers' guesses
const drawn = f => { let x = Math.random() * 100, w = 0; while (w < 2 && (x -= f[w]) >= 0) w++; return w; };
function morning(D) { const A = LN.SKY.map((_, i) => i).filter(i => i !== D.last), f = A[rnd(A.length)]; D.last = f; D.sky = LN.SKY[f].slice(); D.pick = {}; const L = D.spots.filter(s => s !== D.fun.s); D.fun = { s: L[rnd(L.length)], t: rnd(2) ? 'fair' : 'rich' }; }
function open(S) { // everybody has chosen: the weather, the ants, the coins. The phones play it back from D.ev
  const D = S.D, w = drawn(D.sky), x3 = D.day === D.days ? LN.LAST : 1, e = { t: 'day', day: D.day, sky: D.sky, w, x3, more: { ...D.more }, fun: D.fun, pick: D.pick, at: {}, sold: {}, got: {} };
  for (const s of D.spots) {
    const L = mix(D.order.filter(k => D.pick[k].s === s)).map(k => ({ k, ...D.pick[k] })), n = crowd(D, s, w) + LN.BAND * L.filter(a => a.x === 'band').length, r = sell(L, mix(purses(n, pays(D, s, w)))); e.at[s] = r.went;
    for (const a of L) { e.sold[a.k] = r.sold[a.k]; e.got[a.k] = r.sold[a.k] * a.p * x3; D.coin[a.k] += e.got[a.k]; if (a.x) D.help[a.k] = D.help[a.k].filter(h => h !== a.x); } D.more[s] = L.length ? 0 : Math.min(LN.TOP, D.more[s] + LN.MORE);
  }
  e.id = (D.ev ? D.ev.id : 0) + 1; D.ev = e; D.log.push({ day: e.day, w, got: e.got, pick: e.pick }); D.n++; if (D.day >= D.days) return finish(S); D.day++; morning(D); touch(S, 2500);
}
function finish(S) { const D = S.D; for (const p of S.P) p.w = D.coin[p.k] || 0; const P = S.P.filter(p => p.in).sort((a, b) => b.w - a.w); S.win = P[0] && (!P[1] || P[0].w > P[1].w) ? P[0].k : ''; S.phase = 'done'; S.due = Date.now() + 6e5; }
const next = S => { if (!need(S).length) open(S); };

// ---- computer players: level 0 to 2. They look at the forecast and guess where the others go, never at what was already chosen
export function solo(D, s, p, x, w) { const n = crowd(D, s, w) + (x === 'band' ? LN.BAND : 0); return Math.min(LN.CUPS * (x === 'jug' ? 2 : 1), purses(n, pays(D, s, w)).filter(q => q >= p).length) * p; } // coins at a spot without anybody else
const fine = (D, s, p, x) => D.sky.reduce((a, c, w) => a + c / 100 * solo(D, s, p, x, w), 0);
function guess(T) { let x = Math.random() * T.sum; for (const o of T) if ((x -= o.v) <= 0) return o; return T[0]; }
function table(D, sharp) { const T = []; for (const s of D.spots) for (let p = 1; p <= LN.PRICE; p++) T.push({ s, p, v: Math.pow(fine(D, s, p, ''), sharp) }); T.sum = T.reduce((a, o) => a + o.v, 0); return T; }
// what sensible players would do today: start from the best spots without anybody else, then see a few times what still pays when m others think the same way
export function sense(D, m, rounds) {
  let T = table(D, 4); const good = T.slice().sort((a, b) => b.v - a.v).slice(0, 24), sum = good.map(() => 0);
  for (let r = 1; r <= rounds; r++) {
    const W = Array.from({ length: 24 }, () => ({ w: drawn(D.sky), L: Array.from({ length: m }, (_, i) => { const o = guess(T); return { k: 'q' + i, s: o.s, p: o.p, x: '' }; }) }));
    good.forEach((o, i) => { let v = 0; for (const g of W) v += sell(mix(g.L.filter(a => a.s === o.s).concat({ k: 'me', p: o.p, x: '' })), blend(crowd(D, o.s, g.w), pays(D, o.s, g.w))).sold.me * o.p; sum[i] += v / 24; });
    T = good.map((o, i) => ({ s: o.s, p: o.p, v: Math.pow(sum[i] / r, 6) })); T.sum = T.reduce((a, o) => a + o.v, 0) || 1;
  }
  return T;
}
export function choose(S, k, lv = who(S, k).bot - 1) {
  const D = S.D, T = lv ? sense(D, D.order.length - 1, lv === 1 ? 2 : 6) : table(D, 1.5); if (!lv) { const o = guess(T), h = D.help[k]; return { s: o.s, p: o.p, x: h.length && Math.random() < .25 ? h[rnd(h.length)] : '' }; }
  const LAST = D.log[D.log.length - 1], O = D.order.filter(q => q !== k), N = lv === 1 ? 12 : 90, W = Array.from({ length: N }, () => ({ w: drawn(D.sky), L: O.map(q => { let o = guess(T); const h = LAST && LAST.pick[q]; if (h && Math.random() < .35) o = { s: h.s, p: Math.max(1, h.p + rnd(3) - 1) }; return { k: q, s: o.s, p: o.p, x: D.help[q].length && Math.random() < .12 ? 'sign' : '' }; }) })), left = D.days - D.day, C = [], good = T.slice().sort((a, b) => b.v - a.v).slice(0, 18);
  for (const x of Math.random() < 1.2 * D.help[k].length / (left + 1) ? ['', ...D.help[k]] : ['']) for (const { s, p } of good) { let v = 0; for (const g of W) { const L = g.L.filter(a => a.s === s).concat({ k, p, x }), n = crowd(D, s, g.w) + (x === 'band' ? LN.BAND : 0); v += sell(L, blend(n, pays(D, s, g.w))).sold[k] * p; } C.push({ s, p, x, v: v / N }); }
  for (const c of C) if (c.x) c.v -= Math.min(9, left * (lv === 1 ? 1 : 2.5)); // a helper is worth keeping while there are days left
  C.sort((a, b) => b.v - a.v); const top = C.filter(c => c.v >= C[0].v * (lv === 1 ? .8 : .94)); return (({ s, p, x }) => ({ s, p, x }))(top[rnd(top.length)] || C[0]);
}

export const lane = {
  stay: true, bots: true, max: 6, pending, rev: 1, // rev: pages that only know the first Lemonade Lane (a die and shops, until v0.69) can't sit down here
  mend(S) { // a table of that first game: the same people start this one
    if (S.phase === 'lobby' || S.D.v === 2) return false; if (S.phase === 'play' && S.P.length > 1) { lane.start(S, { 8: 'short', 16: 'long' }[S.D.rounds]); S.D.anew = 1; S.win = ''; } else { S.phase = 'lobby'; S.D = {}; S.win = ''; S.due = Date.now() + 6e5; } S.rung = ''; return true;
  }, up: S => need(S).filter(k => human(who(S, k))),
  start(S, o) {
    const P = S.P; if (P.length < 2 || P.length > 6) return false; for (const p of P) { p.in = true; p.w = 0; } const order = P.map(p => p.k), all = f => Object.fromEntries(order.map(k => [k, f()])), spots = LN.SPOTS[order.length];
    S.D = { v: 2, order, spots, day: 1, days: LN.DAYS[o] || LN.DAYS.mid, n: 1, sky: [], last: -1, more: Object.fromEntries(spots.map(s => [s, 0])), fun: { s: -1, t: '' }, pick: {}, coin: all(() => 0), help: all(() => LN.HELP.slice()), ev: null, log: [] }; morning(S.D); S.phase = 'play'; touch(S, 1500);
  },
  view(S, k) { if (S.phase !== 'play') return S; const D = S.D, pick = {}; for (const q in D.pick) pick[q] = q === k ? D.pick[q] : 1; return { ...S, D: { ...D, pick } }; }, // the others only see that somebody has chosen
  due(S) { if (!pending(S)) return touch(S); for (const k of need(S)) if (who(S, k).bot) S.D.pick[k] = choose(S, k); if (need(S).length) touch(S); else open(S); },
  msg(S, p, m) {
    const D = S.D, k = p.k; if (S.phase !== 'play' || m.n !== D.n || !p.in) return; const N = need(S), mine = N.includes(k);
    if (m.op === 'pass') { const A = N.filter(q => human(who(S, q))); if (mine || !A.length || A.some(q => who(S, q).on)) return; for (const q of A) D.pick[q] = { ...choose(S, q, 1), x: '' }; next(S); return true; } // everybody we wait for is away: somebody looks after their stands, without helpers
    if (m.op === 'undo') { if (D.pick[k] === undefined || !N.length) return; delete D.pick[k]; return true; }
    if (m.op !== 'open' || !mine || !D.spots.includes(m.s) || !Number.isInteger(m.p) || m.p < 1 || m.p > LN.PRICE || m.x && !D.help[k].includes(m.x)) return;
    D.pick[k] = { s: m.s, p: m.p, x: m.x || '' }; next(S); return true;
  }
};
