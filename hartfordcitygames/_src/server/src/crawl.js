// The ant version of Crazy Eights (also Mau-Mau), for 2 to 6: sixes are wild, because ants have six legs. Seven cards each, one deck for two or three and two decks for more, taking turns.
// On your turn you lay a trail: the first card has the suit or the number of the card on top, and every next one is the same number, or the next one up or down in its own suit.
// A six goes on anything, ends the trail, and its player picks the suit that goes on. A trail of three or more: you may give one of your cards to somebody.
// Can't or don't want to lay anything? Take one of the three crumbs, the open cards beside the pile. Whoever has no cards left ends the round.
// Every card left counts one, a six counts six. After the last round the fewest points win; a tie goes to whoever ended more rounds.
// It's a slow game (stay): the table waits for each turn. What others hold is secret, see view(). The rules (between R and ER) are also in party/crawl.js: a test compares the two
const DAY = 864e5, human = p => p && !p.bot, rnd = n => Math.random() * n | 0, who = (S, k) => S.P.find(p => p.k === k);
export const SX = { HAND: 7, DECKS: n => n < 4 ? 1 : 2, CRUMBS: 3, GIFT: 3, SIX: 6, ROUNDS: { short: 1, mid: 3, long: 5 }, WAIT: 30000, PACE: 1700 };
/*R*/
export const rank = c => c % 13, suit = c => (c / 13 | 0) % 4, six = c => c % 13 === 5; // ranks: 0 is the Ace, 12 the King
export const starts = (top, call, c) => six(c) || (call >= 0 ? suit(c) === call : suit(c) === suit(top) || rank(c) === rank(top)); // call: the suit somebody picked with a six, or -1
export const follows = (a, c) => !six(a) && (six(c) || rank(a) === rank(c) || suit(a) === suit(c) && Math.abs(rank(a) - rank(c)) === 1);
export const points = H => H.reduce((n, c) => n + (six(c) ? 6 : 1), 0);
/*ER*/
const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const trail = (D, H, cs) => cs.length > 0 && new Set(cs).size === cs.length && cs.every((c, i) => H.includes(c) && (i ? follows(cs[i - 1], c) : starts(D.top, D.call, c)));

// ---- the table
const draw = D => { if (!D.K.length) { D.K = mix(D.L); D.L = []; } return D.K.length ? D.K.pop() : -1; }; // the cards under the top one are turned over when the deck is used up
const fill = D => { for (let i = 0; i < SX.CRUMBS; i++) if (!(D.C[i] >= 0)) D.C[i] = draw(D); };
const note = (D, e) => { D.ev = { id: (D.ev ? D.ev.id : 0) + 1, ...e }; if (e.t !== 'deal') D.did[e.k] = (D.did[e.k] && e.t === 'give' ? [D.did[e.k][0]] : []).concat(D.ev); D.n++; };
const pending = S => S.phase === 'play' && !human(who(S, S.D.turn)), touch = (S, ms) => { S.due = Date.now() + (pending(S) ? ms : 3 * DAY); };
function deal(S) {
  const D = S.D; D.K = mix(Array.from({ length: 52 * SX.DECKS(D.order.length) }, (_, i) => i)); D.L = []; D.H = {}; for (const k of D.order) D.H[k] = D.K.splice(0, SX.HAND); D.C = []; fill(D);
  const i = D.K.findIndex(c => !six(c)); D.top = D.K.splice(i, 1)[0]; D.lt = [D.top]; D.call = -1; D.give = ''; D.pass = 0; D.did = {}; D.know = Object.fromEntries(D.order.map(k => [k, []])); note(D, { t: 'deal', k: D.turn });
}
function end(S, out) { // the round is over: out has no cards left, or ('') nobody can go on
  const D = S.D; D.last = { round: D.round, out, rs: D.order.map(k => ({ k, H: D.H[k].slice(), pts: points(D.H[k]) })), ev: D.ev }; for (const r of D.last.rs) { who(S, r.k).w += r.pts; } if (out) D.outs[out]++;
  if (D.round >= D.rounds) { const P = S.P.filter(p => p.in).sort((a, b) => a.w - b.w || D.outs[b.k] - D.outs[a.k]), [a, b] = P; S.win = !b || a.w !== b.w || D.outs[a.k] !== D.outs[b.k] ? a.k : ''; S.phase = 'done'; D.give = ''; S.due = Date.now() + 6e5; return; }
  const most = Math.max(...S.P.filter(p => p.in).map(p => p.w)), T = D.order.filter(k => who(S, k).w === most); D.turn = T[rnd(T.length)]; // whoever is behind begins
  D.round++; D.seen = []; deal(S); touch(S, SX.WAIT);
}
function next(S, ms = SX.PACE) { const D = S.D; D.give = ''; D.turn = D.order[(D.order.indexOf(D.turn) + 1) % D.order.length]; touch(S, ms); }
const gone = (D, k, c) => { D.know[k] = D.know[k].filter(x => x !== c); };
export function lay(S, k, cs, call) {
  const D = S.D, H = D.H[k], z = cs[cs.length - 1]; if (D.give || !trail(D, H, cs) || six(z) && ![0, 1, 2, 3].includes(call)) return false;
  for (const c of cs) gone(D, k, c); D.H[k] = H.filter(c => !cs.includes(c)); D.L.push(D.top, ...cs.slice(0, -1)); D.top = z; D.lt = cs; D.call = six(z) ? call : -1; D.pass = 0; note(D, { t: 'lay', k, cs, call: D.call });
  if (!D.H[k].length) end(S, k); else if (cs.length >= SX.GIFT) { D.give = k; touch(S, 1300); } else next(S, SX.PACE + cs.length * 150); return true;
}
export function give(S, k, c, to) {
  const D = S.D; if (D.give !== k || to === k || !D.order.includes(to) || !D.H[k].includes(c)) return false; D.H[k] = D.H[k].filter(x => x !== c); D.H[to].push(c); gone(D, k, c); note(D, { t: 'give', k, to, c });
  if (!D.H[k].length) end(S, k); else next(S); return true;
}
export function take(S, k, i) { // a crumb, or nothing if there are none left. Nobody lays anything a whole time round: the round is over
  const D = S.D; if (D.give) return false; const c = D.C[i]; if (c >= 0) { D.H[k].push(c); D.know[k].push(c); D.C[i] = -1; fill(D); D.pass = 0; note(D, { t: 'take', k, c, i }); next(S); return true; }
  if (D.C.some(x => x >= 0)) return false; D.pass++; note(D, { t: 'pass', k }); if (D.pass >= D.order.length) end(S, ''); else next(S); return true;
}

// ---- computer players: level 0 to 2. They only know what everybody can see: who took which crumb, and how many cards everybody has
export function trails(D, H, max = 1500) { const A = []; const go = cs => { if (A.length >= max) return; A.push(cs); for (const c of H) if (!cs.includes(c) && follows(cs[cs.length - 1], c)) go(cs.concat(c)); }; for (const c of H) if (starts(D.top, D.call, c)) go([c]); return A; }
export function chain(H) { // how many turns these cards need at least, roughly: groups in which every card leads to another
  const A = H.filter(c => !six(c)), seen = new Set(); let n = 0;
  for (const c of A) { if (seen.has(c)) continue; n++; const Q = [c]; seen.add(c); while (Q.length) { const a = Q.pop(); for (const b of A) if (!seen.has(b) && follows(a, b)) { seen.add(b); Q.push(b); } } } return n + (H.length - A.length) * .35;
}
const worth = (D, k, H, top, call, lv) => { // how good it is to be left with H, lower is better
  if (!H.length) return -50; const O = D.order.filter(q => q !== k), low = Math.min(...O.map(q => D.H[q].length)), sx = H.filter(six).length, plain = H.filter(c => !six(c)); let v = H.length + chain(H) * 1.3;
  if (lv < 2) return v; v -= sx * (low > 2 ? 1.1 : low > 1 ? -1 : -3); v -= plain.some(c => starts(top, call, c)) ? .7 : 0; // something to go on with
  const q = D.order[(D.order.indexOf(k) + 1) % D.order.length], K = D.know[q]; if (K.length) v += .25 * K.filter(c => starts(top, call, c)).length * (D.H[q].length < 4 ? 2 : 1); return v;
};
export function choose(S, k, lv = who(S, k).bot - 1) { // -> ['lay', cards, suit] or ['take', i]
  const D = S.D, H = D.H[k]; let A = trails(D, H); if (lv === 1 && Math.random() < .35) A = A.filter(a => a.length < 3); // in a hurry: doesn't see the long ones
  if (A.length && !(lv === 0 && Math.random() < .12)) {
    if (lv === 0) { const B = A.filter(a => a.length < 3), L = B.filter(a => !six(a[a.length - 1])), a = (L.length ? L : B)[rnd((L.length ? L : B).length)]; return ['lay', a, best(H.filter(c => !a.includes(c)))]; }
    let b = null; for (const a of A) { const z = a[a.length - 1], R = H.filter(c => !a.includes(c)); for (const s of six(z) ? [0, 1, 2, 3] : [-1]) { let v = worth(D, k, R, z, s, lv) - (a.length >= SX.GIFT ? (R.length === 1 ? 50 : 1.4) : 0) + Math.random() * (lv === 1 ? 1.5 : .05); if (!b || v < b.v) b = { v, a, s }; } }
    if (lv === 2) { const t = pick(D, k, H, lv); if (t.i >= 0 && t.v + 1.2 < b.v) return ['take', t.i]; } return ['lay', b.a, b.s >= 0 ? b.s : 0];
  }
  return ['take', lv ? Math.max(0, pick(D, k, H, lv).i) : Math.max(0, D.C.findIndex(c => c >= 0))];
}
function pick(D, k, H, lv) { let b = { i: -1, v: 1e9 }; D.C.forEach((c, i) => { if (c < 0) return; const v = worth(D, k, H.concat(c), D.top, D.call, lv) + (six(c) ? -1.5 : 0) + Math.random() * .2; if (v < b.v) b = { i, v }; }); return b; }
const best = H => { const n = [0, 0, 0, 0]; for (const c of H) if (!six(c)) n[suit(c)]++; return n.indexOf(Math.max(...n)); };
export function present(S, k, lv = who(S, k).bot - 1) { // what to give away, and to whom
  const D = S.D, H = D.H[k], O = D.order.filter(q => q !== k), low = Math.min(...O.map(q => D.H[q].length)); if (!lv) return [H[rnd(H.length)], O[rnd(O.length)]];
  const T = mix(O.slice()).sort((a, b) => lv < 2 || low < 3 ? D.H[a].length - D.H[b].length : who(S, a).w - who(S, b).w || D.H[a].length - D.H[b].length); let b = null; for (const c of H) { const v = worth(D, k, H.filter(x => x !== c), D.top, D.call, lv); if (!b || v < b[1]) b = [c, v]; } return [b[0], T[0]];
}
export function bot(S, k, lv) { const D = S.D; if (D.give === k) { const [c, to] = present(S, k, lv); return give(S, k, c, to); } const m = choose(S, k, lv); return m[0] === 'lay' ? lay(S, k, m[1], m[2]) : take(S, k, m[1]); }

export const crawl = {
  stay: true, bots: true, max: 6, pending, up: S => S.phase === 'play' && human(who(S, S.D.turn)) ? [S.D.turn] : [],
  start(S, o) {
    const P = S.P; if (P.length < 2 || P.length > 6) return false; for (const p of P) { p.in = true; p.w = 0; } const order = P.map(p => p.k);
    S.D = { order, round: 1, rounds: SX.ROUNDS[o] || SX.ROUNDS.mid, n: 0, turn: order[rnd(order.length)], outs: Object.fromEntries(order.map(k => [k, 0])), seen: order.slice(), ev: null, last: null }; S.phase = 'play'; deal(S); touch(S, 3200);
  },
  view(S, k) { // your own cards, and how many the others have. Who got which card as a present is between the two of them
    if (S.phase === 'lobby' || !S.D.H) return S; const D = S.D, hide = e => e && e.t === 'give' && e.k !== k && e.to !== k ? { ...e, c: -1 } : e, { K, L, know, ...d } = D;
    return { ...S, D: { ...d, H: undefined, my: D.H[k] || null, len: Object.fromEntries(D.order.map(q => [q, D.H[q].length])), deck: K.length + L.length, ev: hide(D.ev), last: D.last && { ...D.last, ev: hide(D.last.ev) }, did: Object.fromEntries(Object.entries(D.did).map(([q, A]) => [q, A.map(hide)])) } };
  },
  due(S) { if (!pending(S)) return touch(S); bot(S, S.D.turn); },
  msg(S, p, m) {
    const D = S.D, k = p.k; if (S.phase !== 'play' || !p.in) return;
    if (m.op === 'seen') { if (D.seen.includes(k) || m.round !== D.round) return; D.seen.push(k); if (pending(S) && D.ev.t === 'deal' && S.P.every(q => !q.on || !human(q) || D.seen.includes(q.k))) S.due = Math.min(S.due, Date.now() + 1500); return true; } // everybody has looked at the last round
    if (m.n !== D.n) return;
    if (m.op === 'for') { const q = who(S, D.turn); if (q.k === k || !human(q) || q.on) return; return bot(S, q.k, 1); } // the one everybody waits for is away: one turn is played for them
    if (D.turn !== k) return;
    if (m.op === 'lay') return Array.isArray(m.cs) && m.cs.length < 53 && lay(S, k, m.cs, m.s) || undefined;
    if (m.op === 'give') return give(S, k, m.c, m.to) || undefined;
    if (m.op === 'take') return take(S, k, [0, 1, 2].includes(m.i) ? m.i : 0) || undefined;
  }
};
