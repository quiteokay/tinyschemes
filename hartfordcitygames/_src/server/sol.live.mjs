// Double Solitaire on a local copy of the server, with two phones and a computer: npx wrangler dev --port 8799 --var DEV:1, then node sol.live.mjs
import A from 'node:assert'; import WebSocket from 'ws'; import { onF, onT } from './src/sol.js'; const ok = s => console.log('ok  ', s);
const U = process.env.URL || 'http://127.0.0.1:8799', wait = ms => new Promise(r => setTimeout(r, ms)), room = Array.from({ length: 4 }, () => 'BCDFGHJKLM'[Math.random() * 10 | 0]).join('');
const tok = async k => (await (await fetch(U + '/api/guest', { method: 'POST', body: JSON.stringify({ k }) })).json()).token;
const go = async (k, q = '') => { const w = new WebSocket(U.replace('http', 'ws') + '/party?c=' + room + '&g=sol' + q, ['hc', await tok(k)]); w.k = k; w.got = []; w.say = o => w.send(JSON.stringify(o)); w.on('message', m => { m = JSON.parse(String(m)); w.got.push(m); if (m.op === 's') w.S = m.S; }); await new Promise(r => w.on('open', r)); return w; };
const until = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await wait(40); } return false; };
const L = () => Array.from({ length: 6 }, () => 'abcdefghjkmnpqrstuvwxyz'[Math.random() * 23 | 0]).join(''), k1 = 'g-alex-' + L(), k2 = 'g-sam-' + L(); const a = await go(k1, '&new=1'); a.say({ op: 'hi', n: 'Alex', a: 'fox' }); const b = await go(k2); b.say({ op: 'hi', n: 'Sam', a: 'owl' });
A(await until(() => a.S && a.S.P.filter(p => p.on).length === 2)); a.say({ op: 'bot', lv: 2 }); A(await until(() => a.S.P.length === 3)); a.say({ op: 'start' }); A(await until(() => a.S.phase === 'play' && b.S && b.S.phase === 'play'));
const D = a.S.D; A.equal(D.F.length, 12); A(D.T[k1][6].c.slice(0, 6).every(c => c === -1)); A.equal(typeof D.K[k2], 'number'); A(!('B' in D)); ok('dealt for three: 12 piles in the middle, and no phone sees face-down cards or stocks');
a.say({ op: 'draw' }); await wait(300); A(a.got.some(m => m.op === 'no')); ok('nothing before the start'); await until(() => Date.now() > D.t0 + 100, 5000);
const pick = w => { const d = w.S.D, T = d.T[w.k], W = d.W[w.k], top = x => x[x.length - 1], tops = T.map(P => top(P.c)).concat([top(W)]).filter(c => c !== undefined && c >= 0);
  for (const c of tops) if (d.F.some(F => onF(F, c))) return { op: 'mv', c, to: 'f' };
  for (let i = 0; i < 7; i++) { const P = T[i]; if (P.u > 0 && P.u < P.c.length) for (let t = 0; t < 7; t++) if (t !== i && onT(T[t], P.c[P.u])) return { op: 'mv', c: P.c[P.u], to: 't', i: t }; }
  if (top(W) !== undefined) for (let t = 0; t < 7; t++) if (onT(T[t], top(W))) return { op: 'mv', c: top(W), to: 't', i: t };
  return { op: 'draw' }; };
for (let n = 0; n < 400 && a.S.phase === 'play'; n++) { for (const w of [a, b]) if (w.S.P.find(p => p.k === w.k).in) { if (w.S.D.X[w.k]) w.say({ op: 'done' }); else w.say(pick(w)); } await wait(60); }
const up = S => Object.fromEntries(S.P.map(p => [p.name, p.w])); ok('both phones play against the computer: ' + JSON.stringify(up(a.S)) + ', ' + a.S.D.F.flat().length + ' cards in the middle');
A.deepEqual(a.S.D.F, b.S.D.F); A.equal(a.S.D.F.flat().length, a.S.P.reduce((x, p) => x + p.w, 0)); ok('both phones see the same middle, and it adds up');
for (const w of [a, b]) w.say({ op: 'done' }); await wait(400); if (a.S.phase === 'play') { A(a.S.P.filter(p => p.in).every(p => p.bot)); a.say({ op: 'skip' }); b.say({ op: 'skip' }); }
A(await until(() => a.S.phase === 'done' && b.S.phase === 'done')); ok('done, or skipped to the end: ' + (a.S.win ? a.S.P.find(p => p.k === a.S.win).name + ' wins' : 'a tie'));
a.say({ op: 'again' }); A(await until(() => a.S.phase === 'lobby')); ok('back to the table'); a.close(); b.close(); process.exit();
