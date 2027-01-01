// Crumb of Truth: everybody sees a strange but true sentence with a gap and makes something up for it. Then all the answers lie side by side with the real one among them, and everybody picks the one they believe.
// 2 points for finding the real one, 1 for everybody who falls for yours. No clock: it works live or across time zones over days. As soon as the last one has picked, the next sentence is open;
// each phone shows the solution of the one before in its own time (party/crumb.js), so nobody has to wait for that.
// What is real and who wrote what stay here until then: view() decides what each phone is told. The sentences are in crumbfacts.js.
import { FACTS, LANGS, OFF } from './crumbfacts.js';
import { Names } from './rude.js';
const DAY = 864e5, IDS = Object.keys(FACTS), rnd = (a, b) => a + Math.random() * (b - a);
export const CT = { ROUNDS: { 3: 3, 5: 5, 8: 8 }, REAL: 2, FOOL: 1, LEAST: 5, MAX: 45, TRIES: 12 }; // LEAST: so many answers to choose from, at small tables ready-made ones fill up
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const who = (S, k) => S.P.find(p => p.k === k), inn = S => S.P.filter(p => p.in), human = p => p && !p.bot;

// ---- words. Nothing may give the real answer away by how it is written, so all answers go the same way: capitals, no article, no quotes, no full stop, no emoji
const ART = { en: /^(an?|the)\s+(?=\S)/i, de: /^(eine?[nmrs]?|der|die|das|den|dem|des)\s+(?=\S)/i, es: /^(una?|unos|unas|el|la|los|las)\s+(?=\S)/i, zh: /^一[只头位个条匹名架辆张座把支根罐撇艘双件道块片](?=.)/ };
export const tidy = t => String(t ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufe0f_|"“”„«»¡¿!！]/g, ' ').replace(/\p{Extended_Pictographic}/gu, '').replace(/[’‘´`]/g, "'").replace(/^[\s.,:;?…。，、！？；：؟،؛'*-]+|[\s.,:;?…。，、！？；：؟،؛*-]+$/g, '').replace(/\s+/g, ' ').trim();
export function look(t, l) { let s = tidy(t); if (ART[l]) s = s.replace(ART[l], ''); if (l === 'es') s = s.replace(/[áéíóúü]/gi, c => 'aeiouuAEIOUU'['áéíóúüÁÉÍÓÚÜ'.indexOf(c)]); return l === 'zh' || l === 'ar' ? s : s.toLocaleUpperCase(l); }
const bare = (t, l) => look(t, l).toLowerCase().replace(/ß/g, 'ss').normalize('NFKD').replace(/[\u0300-\u036f\u0640\u064b-\u065f]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function near(a, b) { // at most one letter wrong, missing, extra or swapped
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; if (i === a.length && i === b.length) return true;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}
const sing = w => w.length > 3 ? w.replace(/(?<=[^s])s$/, '') : w;
export const same = (a, b, l) => { a = bare(a, l).replace(/ /g, ''); b = bare(b, l).replace(/ /g, ''); return sing(a) === sing(b) || (a.length > 7 && b.length > 7 && near(a, b)); }; // two people with the same idea
// is this the real answer, or so close that it would give it away?
export function real(f, l, t) {
  const g = bare(t, l), W = g.split(' '); if (!g) return false; if (same(t, f[l].a, l) || same(t, f.en.a, 'en')) return true;
  return f[l].core.some(c => {
    c = bare(c, l); if (c.includes(' ')) return g.includes(c); if (l === 'zh') return g.includes(c); if (/^\d+$/.test(c)) return W.includes(c);
    if (l === 'ar') return W.some(w => [w, w.replace(/^[وفبلك]/, ''), w.replace(/^[وف]?[بلك]?ال/, ''), w.replace(/^[وف]?لل/, '')].some(v => v === c || c.length > 2 && v.startsWith(c) && v.length <= c.length + 3 || c.length > 3 && v.includes(c)));
    return W.some(w => w === c || w === c + 's' || w === c + 'es' || w === c + 'n' || w === c + 'en' || c.length > 3 && (w.startsWith(c) || l === 'de' && w.includes(c)) || c.length === 3 && l === 'de' && (w.startsWith(c) || w.endsWith(c)) && w.length <= c.length + 6 || c.length > 5 && near(w, c));
  });
}

// ---- the game
const fact = S => FACTS[IDS[S.D.q.i]][S.D.lang];
export const need = S => S.phase !== 'play' ? [] : inn(S).filter(p => S.D.stage === 'write' ? !(S.D.W[p.k] || {}).t : S.D.V[p.k] === undefined).map(p => p.k); // who hasn't written, or picked, yet
const pending = S => need(S).some(k => who(S, k).bot);
function touch(S) { const B = need(S).filter(k => who(S, k).bot).map(k => S.D.B[k]); S.due = B.length ? Math.min(...B) : Date.now() + 3 * DAY; }
function think(S, from, to) { S.D.B = {}; for (const p of inn(S)) if (p.bot) S.D.B[p.k] = Date.now() + Math.round(rnd(from, to)); touch(S); } // when each computer will be done
function ask(S) { // the next sentence
  const D = S.D, i = S.F.shift(); D.q = { i, t: FACTS[IDS[i]][D.lang].q }; D.stage = 'write'; D.W = {}; D.O = []; D.V = {}; D.n++; S.used = [...(S.used || []), i].slice(-IDS.length); think(S, 5000, 14000);
}
const free = S => { const D = S.D, T = Object.values(D.W).flatMap(w => [w.t, w.idea]).filter(Boolean); return mix(fact(S).fake.filter(x => !T.some(t => same(t, x, D.lang)))); }; // ready-made answers nobody has used or been offered
function lay(S) { // all the answers side by side
  const D = S.D, f = fact(S), O = [];
  for (const p of inn(S)) { const t = (D.W[p.k] || {}).t; if (!t) continue; const o = O.find(o => same(o.t, t, D.lang)); if (o) o.by.push(p.k); else O.push({ t: look(t, D.lang), by: [p.k] }); }
  O.push({ t: look(f.a, D.lang), by: [], real: 1 }); const L = [...free(S), ...f.fake]; while (O.length < CT.LEAST && L.length) { const t = L.shift(); if (!O.some(o => same(o.t, t, D.lang))) O.push({ t: look(t, D.lang), by: [] }); }
  D.O = mix(O); D.stage = 'pick'; D.n++; think(S, 4000, 11000);
}
function solve(S) { // everybody has picked: the points, and on to the next one
  const D = S.D, f = fact(S), got = {}, O = D.O.map((o, i) => ({ ...o, v: inn(S).filter(p => D.V[p.k] === i).map(p => p.k) }));
  for (const o of O) { if (o.real) for (const k of o.v) got[k] = (got[k] || 0) + CT.REAL; else for (const k of o.by) if (o.v.length) got[k] = (got[k] || 0) + CT.FOOL * o.v.length; }
  for (const k in got) { const p = who(S, k); if (p) p.w += got[k]; } D.past.push({ i: D.q.i, t: D.q.t, a: f.a, more: f.more, O, got });
  if (D.past.length < D.of) return ask(S);
  D.stage = 'end'; D.n++; D.q = null; D.W = {}; D.O = []; D.V = {}; S.F = []; const b = Math.max(...S.P.map(p => p.w)), B = S.P.filter(p => p.in && p.w === b); S.phase = 'done'; S.win = b > 0 && B.length === 1 ? B[0].k : ''; S.due = Date.now() + 2 * DAY; // two days, so everybody far away can still see how it ended
}
const next = S => { if (need(S).length) return touch(S); if (S.D.stage === 'write') lay(S); else solve(S); };
// somebody here has a page that only speaks English (the public app since v0.74): then the table does too
const only = S => S.P.some(p => human(p) && p.on && (S.know && S.know[p.k] || {}).o);
// what most people at the table read. A tie: whoever sat down first
export function tongue(S) { if (only(S)) return 'en'; const L = S.P.filter(p => human(p) && p.on).map(p => (S.know && S.know[p.k] || {}).l).filter(Boolean), n = l => L.filter(x => x === l).length; return L.slice().sort((a, b) => n(b) - n(a) || L.indexOf(a) - L.indexOf(b))[0] || 'en'; }
const bet = [.25, .4, .6]; // how often a computer finds the real one

export const crumb = {
  stay: true, bots: true, pending, up: S => need(S).filter(k => human(who(S, k))),
  start(S, o) {
    if (S.P.length < 2) return false; const [n, l] = String(o || '').split('.'); for (const p of S.P) { p.in = true; p.w = 0; }
    const K = S.P.filter(human).map(p => new Set((S.know && S.know[p.k] || {}).s || [])), old = i => K.filter(s => s.has(i)).length * 2 + ((S.used || []).includes(i) ? 3 : 0); // first the ones that nobody here has seen
    const read = !l || !only(S) && Object.values(S.know || {}).some(x => x.l === l); // a language nobody here reads is left over from another table
    const lang = LANGS.includes(l) && read ? l : tongue(S), L = mix(IDS.map((_, i) => i).filter(i => !OFF.includes(IDS[i]) && FACTS[IDS[i]][lang])).sort((a, b) => old(a) - old(b)), of = CT.ROUNDS[n] || 5; S.F = L.slice(0, of);
    S.D = { id: Math.random().toString(36).slice(2, 8), lang, of, n: 0, stage: '', q: null, W: {}, O: [], V: {}, past: [], B: {}, turn: '' }; S.phase = 'play'; ask(S);
  },
  // what player k may see: the sentence, their own answer and pick, and of the others only who is done. The answers without who wrote them. Past sentences with everything
  view(S, k) {
    const { F, know, used, ...T } = S; if (S.phase === 'lobby') return { ...T, tongue: tongue(S), langs: only(S) ? {} : Object.fromEntries(S.P.filter(p => human(p) && know && know[p.k]).map(p => [p.k, know[p.k].l])) }; if (S.phase !== 'play') return T;
    const { B, ...D } = S.D, W = {}, V = {}; for (const q in D.W) { if (q === k) W[q] = { t: D.W[q].t || '', idea: D.W[q].idea || '' }; else if (D.W[q].t) W[q] = 1; } for (const q in D.V) V[q] = q === k ? D.V[q] : 1;
    return { ...T, D: { ...D, W, V, O: D.O.map(o => o.by.includes(k) ? { t: o.t, my: 1 } : { t: o.t }) } };
  },
  due(S, api) { // the computers write and pick
    const D = S.D, now = Date.now(), L = need(S).filter(k => who(S, k).bot && D.B[k] <= now + 30); if (!L.length) { touch(S); api.save(); return false; }
    for (const k of L) {
      if (D.stage === 'write') { const f = free(S); D.W[k] = { t: f[0] || fact(S).fake[Math.random() * 5 | 0] }; }
      else { const C = D.O.map((o, i) => i).filter(i => !D.O[i].by.includes(k)), r = D.O.findIndex(o => o.real), X = C.filter(i => i !== r); D.V[k] = Math.random() < bet[who(S, k).bot - 1] || !X.length ? r : X[Math.random() * X.length | 0]; }
    }
    next(S);
  },
  msg(S, p, m, api) {
    if (m.op === 'me') { // a phone says which language it reads and which sentences its player has already met
      if (S.phase !== 'lobby' || !LANGS.includes(m.l) || !Array.isArray(m.s)) return; S.know = Object.fromEntries(Object.entries(S.know || {}).filter(([k]) => who(S, k))); S.know[p.k] = { l: m.l, s: [...new Set(m.s.filter(i => Number.isInteger(i) && i >= 0 && i < IDS.length))], ...(m.o ? { o: 1 } : {}) }; return true;
    }
    if (m.op === 'saw') { const D = S.D; if (S.phase !== 'done' || !p.in || (D.saw ||= {})[p.k]) return; D.saw[p.k] = 1; return true; } // has watched the last solution: a new game doesn't have to wait for them
    const D = S.D, k = p.k; if (S.phase !== 'play' || !p.in || m.n !== D.n) return; const w = D.W[k] ||= {};
    if (m.op === 'write') {
      if (D.stage !== 'write') return; const t = tidy(String(m.t || '').slice(0, 200)).slice(0, CT.MAX).trim(); if (!bare(t, D.lang)) return api.say({ op: 'no', r: 'empty' });
      w.c = (w.c || 0) + 1; if (w.c > CT.TRIES) return api.say({ op: 'no', r: 'many' }); if (real(FACTS[IDS[D.q.i]], D.lang, t)) { api.save(); return api.say({ op: 'no', r: 'real' }); } // they know it now, and that is their luck. The others still need something to fall for
      if (Names.rude(t)) { api.save(); return api.say({ op: 'no', r: 'rude' }); }
      w.t = t; next(S); return true;
    }
    if (m.op === 'idea') { if (D.stage !== 'write' || w.t) return; if (!w.idea) { const f = free(S); if (!f.length) return api.say({ op: 'no', r: 'idea' }); w.idea = f[0]; api.save(); } return api.say({ op: 'idea', t: w.idea }); }
    if (m.op === 'undo') { if (D.stage === 'write' ? !w.t : D.V[k] === undefined) return; if (D.stage === 'write') delete w.t; else delete D.V[k]; touch(S); return true; }
    if (m.op === 'pick') { if (D.stage !== 'pick' || !Number.isInteger(m.i) || !D.O[m.i] || D.O[m.i].by.includes(k) || D.V[k] !== undefined) return; D.V[k] = m.i; next(S); return true; }
    // everybody we wait for is away: on without them. Without an answer or a pick they get no points this time
    if (m.op === 'pass') { const N = need(S), A = N.filter(q => human(who(S, q))); if (!A.length || A.length < N.length || A.includes(k) || A.some(q => who(S, q).on)) return; if (D.stage === 'write') lay(S); else solve(S); return true; }
  }
};
