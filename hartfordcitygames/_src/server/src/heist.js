// Picnic Heist: every player has a crew of ants at a picnic, and a bear is napping next to the blanket. Everyone chooses in secret at the same time: which dishes the ants go to, or home with what they carry.
// Most ants on a dish take the treat, a tie only gets crumbs. If the bear wakes up, everybody who is still there drops what they carry. Between picnics the sugar at home buys rooms for the anthill.
// The numbers are also in party/heist.js (HS): a test compares the two
const DAY = 864e5, rnd = n => Math.random() * n | 0;
export const HS = { ANTS: 3, RISK: [0, 10, 20, 30, 45, 60, 80, 100], DAYS: { short: 2, mid: 3, long: 4 }, COST: { nest: 4, ladder: 3, pantry: 4, decoy: 3 } };
const who = (S, k) => S.P.find(p => p.k === k), human = p => p && !p.bot, sum = a => a.reduce((x, y) => x + y, 0);
export const ants = (D, k) => HS.ANTS + (D.rooms[k].includes('nest') ? 1 : 0), risk = D => HS.RISK[Math.min(D.r, HS.RISK.length - 1)];
const treat = r => Math.min(8, 2 + rnd(4) + (r >> 1)), left = D => D.order.filter(k => !D.safe[k]); // who is still on the blanket
export const dishes = n => n < 3 ? 3 : n < 5 ? 4 : 5;
export const need = S => S.phase !== 'play' ? [] : (S.D.stage === 'go' ? left(S.D) : S.D.order).filter(k => S.D.pick[k] === undefined); // who hasn't chosen yet
const pending = S => need(S).some(k => (who(S, k) || {}).bot), alone = S => !need(S).some(k => human(who(S, k)));
const touch = (S, ms) => { S.due = Date.now() + (pending(S) ? ms : 3 * DAY); };

// the choices are in: everything happens at once. The phones play it back from D.ev
function go(S) {
  const D = S.D, L = left(D), out = L.filter(k => D.pick[k] !== 'home'), e = { t: 'go', day: D.day, r: D.r, dish: D.dish.slice(), pick: { ...D.pick }, home: {}, got: {}, won: [], woke: false, drop: {}, risk: risk(D) };
  for (const k of L) if (D.pick[k] === 'home') { e.home[k] = D.carry[k]; D.home[k] += D.carry[k]; D.carry[k] = 0; D.safe[k] = 1; }
  D.dish = D.dish.map((v, i) => {
    const m = Math.max(0, ...out.map(k => D.pick[k][i])); if (!m) { e.won.push(''); return v; } // nobody came: it stays
    const T = out.filter(k => D.pick[k][i] === m), up = T.filter(k => D.rooms[k].includes('ladder')), w = T.length === 1 ? T[0] : up.length === 1 ? up[0] : ''; const get = (k, n) => { D.carry[k] += n; (e.got[k] = e.got[k] || Array(D.dish.length).fill(0))[i] += n; };
    if (w) { get(w, v + (D.rooms[w].includes('pantry') ? 1 : 0)); e.won.push(w); return treat(D.r + 1); } for (const k of T) get(k, 1); e.won.push('='); return v;
  });
  if (out.length && Math.random() * 100 < e.risk) { e.woke = true; for (const k of out) { const keep = D.rooms[k].includes('decoy') ? Math.ceil(D.carry[k] / 2) : 0; e.drop[k] = D.carry[k] - keep; D.home[k] += keep; D.carry[k] = 0; D.safe[k] = 1; } }
  e.id = (D.ev ? D.ev.id : 0) + 1; D.ev = e; D.n++; D.r++; D.pick = {};
  if (left(D).length) return touch(S, 4200); if (D.day >= D.days) return finish(S); D.stage = 'hill'; touch(S, 3000);
}
function morning(S) { // the rooms are bought: the next picnic
  const D = S.D, e = { t: 'day', day: D.day + 1, buy: { ...D.pick }, id: D.ev.id + 1 }; for (const k of D.order) { const a = D.pick[k]; if (a !== 'save') { D.home[k] -= HS.COST[a]; D.rooms[k].push(a); } D.carry[k] = 0; }
  D.day++; D.r = 0; D.safe = {}; D.pick = {}; D.stage = 'go'; D.n++; D.ev = e; lay(D); touch(S, 2600);
}
const lay = D => { D.dish = Array.from({ length: dishes(D.order.length) }, () => treat(0)); };
function finish(S) { const D = S.D; for (const p of S.P) p.w = D.home[p.k] || 0; const P = S.P.filter(p => p.in).sort((a, b) => b.w - a.w); S.win = P[0] && (!P[1] || P[0].w > P[1].w) ? P[0].k : ''; S.phase = 'done'; S.due = Date.now() + 6e5; }
const next = S => { if (need(S).length) return; if (S.D.stage === 'go') go(S); else morning(S); };
const can = (D, k, a) => a === 'save' || Object.hasOwn(HS.COST, a) && !D.rooms[k].includes(a) && D.home[k] >= HS.COST[a];

// ---- computer players: level 0 to 2
function spread(n, W) { const a = W.map(() => 0); for (let i = 0; i < n; i++) { let x = Math.random() * sum(W), j = 0; while (j < W.length - 1 && (x -= W[j]) > 0) j++; a[j]++; } return a; } // n ants, more of them where W is bigger
export function choose(S, k) {
  const D = S.D, lv = who(S, k).bot - 1, n = ants(D, k), W = D.dish.map(v => v * v), O = left(D).filter(q => q !== k), p = risk(D) / 100, C = D.carry[k], keep = D.rooms[k].includes('decoy') ? .5 : 0;
  if (!lv) return C && Math.random() < p * 1.3 + C / 60 - .05 ? 'home' : spread(n, D.dish.map(() => 1));
  // try some ways to send them against guesses of what the others do, and keep the best
  const stay = O.filter(() => Math.random() > p * .7), T = lv === 1 ? 5 : 16, G = Array.from({ length: lv === 1 ? 6 : 30 }, () => stay.map(q => spread(ants(D, q), W))); let best = null, top = -1;
  for (let t = 0; t < T; t++) { const a = spread(n, W); let s = 0; for (const g of G) for (let i = 0; i < a.length; i++) { if (!a[i]) continue; const m = Math.max(0, ...g.map(x => x[i])); s += a[i] > m ? D.dish[i] : a[i] === m ? D.rooms[k].includes('ladder') ? D.dish[i] * .8 : 1 : 0; } s /= G.length; if (s > top) { top = s; best = a; } }
  const risky = (C + top) * (1 - p * (1 - keep)), behind = D.day === D.days && Math.max(...O.concat(D.order.filter(q => q !== k)).map(q => D.home[q] + D.carry[q])) > D.home[k] + C ? 1.25 : 1;
  return C && risky * behind * (lv === 1 ? .8 + Math.random() * .5 : 1) < C ? 'home' : best;
}
export function shop(S, k) { const D = S.D, lv = who(S, k).bot - 1, L = Object.keys(HS.COST).filter(a => can(D, k, a)); if (!L.length || Math.random() < [.4, .2, 0][lv]) return 'save'; if (lv < 2) return L[rnd(L.length)]; return D.day < D.days && ['nest', 'pantry', 'ladder', 'decoy'].find(a => L.includes(a) && (a === 'nest' || D.days - D.day > 1 || Math.random() < .5)) || 'save'; }

export const heist = {
  stay: true, bots: true, max: 6, pending, up: S => need(S).filter(k => human(who(S, k))),
  start(S, o) {
    const P = S.P; if (P.length < 2 || P.length > 6) return false; for (const p of P) { p.in = true; p.w = 0; } const order = P.map(p => p.k), all = f => Object.fromEntries(order.map(k => [k, f()]));
    S.D = { order, day: 1, days: HS.DAYS[o] || HS.DAYS.mid, r: 0, n: 1, stage: 'go', dish: [], pick: {}, safe: {}, carry: all(() => 0), home: all(() => 0), rooms: all(() => []), ev: null }; lay(S.D); S.phase = 'play'; touch(S, 1500);
  },
  view(S, k) { if (S.phase !== 'play') return S; const D = S.D, pick = {}; for (const q in D.pick) pick[q] = q === k ? D.pick[q] : 1; return { ...S, D: { ...D, pick } }; }, // the others only see that somebody has chosen
  due(S) { // the computers choose
    const D = S.D; if (!pending(S)) return touch(S); for (const k of need(S)) if (who(S, k).bot) D.pick[k] = D.stage === 'go' ? choose(S, k) : shop(S, k); if (alone(S)) next(S); else touch(S);
  },
  msg(S, p, m) {
    const D = S.D, k = p.k; if (S.phase !== 'play' || m.n !== D.n || !p.in) return; const N = need(S), mine = N.includes(k);
    if (m.op === 'pass') { const A = N.filter(q => human(who(S, q))); if (mine || !A.length || A.some(q => who(S, q).on)) return; for (const q of A) D.pick[q] = D.stage === 'go' ? 'home' : 'save'; next(S); return true; } // everybody we wait for is away: their ants go home
    if (m.op === 'undo') { if (D.pick[k] === undefined || !N.length) return; delete D.pick[k]; return true; }
    if (!mine) return;
    if (m.op === 'home') { if (D.stage !== 'go' || !D.carry[k]) return; D.pick[k] = 'home'; }
    else if (m.op === 'send') { const a = m.a; if (D.stage !== 'go' || !Array.isArray(a) || a.length !== D.dish.length || !a.every(x => Number.isInteger(x) && x >= 0) || sum(a) !== ants(D, k)) return; D.pick[k] = a.slice(); }
    else if (m.op === 'buy') { if (D.stage !== 'hill' || !can(D, k, m.i)) return; D.pick[k] = m.i; } else return;
    next(S); return true;
  }
};
