// Wing by Wing: the phones and the table must agree on the course, then a real game against a local copy: npx wrangler dev --port 8799 --var DEV:1
import A from 'node:assert'; import fs from 'node:fs'; import WebSocket from 'ws';
const srv = fs.readFileSync(new URL('./src/party.js', import.meta.url), 'utf8'), phone = fs.readFileSync(new URL('../party/flap.js', import.meta.url), 'utf8'), ok = s => console.log('ok  ', s);
const T = JSON.parse(srv.match(/export const FL = (\{.*?\});/)[1].replace(/(\w+):/g, '"$1":')), P = JSON.parse(phone.match(/var FL = (\{.*?\});/)[1].replace(/(\w+):/g, '"$1":'));
for (const k of ['BX', 'R', 'V', 'X0', 'SP', 'PW', 'GROUND']) A.equal(P[k], T[k], k); ok('the phones and the table have the same course');
const passed = new Function('FL', srv.match(/export const flapPassed = ([^\n]*?); \/\//)[1].replace(/^/, 'return '))(T);
A.equal(passed({ t0: 0 }, 0), 0); const first = (T.X0 + T.PW - T.BX + T.R) / T.V * 1000; A.equal(passed({ t0: 0 }, first - 5), 0); A.equal(passed({ t0: 0 }, first + 5), 1); A.equal(passed({ t0: 0 }, first + T.SP / T.V * 1000 + 5), 2); ok('gates are counted when the bird is past them');

const U = process.env.URL || 'http://127.0.0.1:8799', wait = ms => new Promise(r => setTimeout(r, ms)), room = Array.from({ length: 4 }, () => 'BCDFGHJKLM'[Math.random() * 10 | 0]).join('');
const tok = async k => (await (await fetch(U + '/api/guest', { method: 'POST', body: JSON.stringify({ k }) })).json()).token;
const go = async (k, q = '') => { const w = new WebSocket(U.replace('http', 'ws') + '/party?c=' + room + '&g=flap' + q, ['hc', await tok(k)]); w.k = k; w.got = []; w.say = o => w.send(JSON.stringify(o)); w.on('message', m => { m = JSON.parse(String(m)); w.got.push(m); if (m.op === 's') w.S = m.S; }); w.on('close', c => { w.code = c; }); await new Promise(r => w.on('open', r)); return w; };
const until = async (f, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await wait(40); } return false; };
const a = await go('anthony', '&new=1'); a.say({ op: 'hi', n: 'Anthony', a: 'fox' }); const m = await go('mom'); m.say({ op: 'hi', n: 'Mom', a: 'owl' });
A(await until(() => a.S && a.S.P.filter(p => p.on).length === 2)); a.say({ op: 'bot', lv: 0 }); A(await until(() => a.S.P.length === 3)); ok('two people and a computer at the table');
a.say({ op: 'start' }); A(await until(() => a.S.phase === 'play' && m.S.phase === 'play')); const D = a.S.D, bot = a.S.P.find(p => p.bot); A(D.seed >= 0 && D.t0 > Date.now() && D.B[bot.k].n >= 2); ok('everybody starts at the same moment, with the same course');
a.say({ op: 'f', t: Date.now(), y: 200 }); await wait(400); A(!m.got.some(x => x.op === 'f')); ok('too early: no flap');
await wait(D.t0 - Date.now() + 50); a.say({ op: 'f', t: Date.now(), y: 240 }); A(await until(() => m.got.some(x => x.op === 'f' && x.k === 'anthony' && x.y === 240))); ok('a flap goes to the other phones');
// Mom keeps flapping, Anthony crashes claiming far too many gates: he gets what the clock allows
const keep = setInterval(() => m.say({ op: 'f', t: Date.now(), y: 250 }), 400);
a.say({ op: 'dead', t: Date.now(), s: 99 }); A(await until(() => a.S.P.find(p => p.k === 'anthony').in === false)); A.equal(a.S.P.find(p => p.k === 'anthony').w, 0); ok('a crash counts only the gates really passed');
A(await until(() => !a.S.P.find(p => p.bot).in, (D.B[bot.k].t - Date.now()) + 3000)); A.equal(a.S.P.find(p => p.bot).w, D.B[bot.k].n); ok('the computer crashes at its gate, on time');
clearInterval(keep); A(await until(() => a.S.phase === 'done', 5000)); A.equal(a.S.win, 'mom'); A(a.S.P.find(p => p.k === 'mom').w >= D.B[bot.k].n); ok('Mom stops flapping, comes down and wins: ' + a.S.P.map(p => p.name + ' ' + p.w).join(', '));
a.say({ op: 'again' }); A(await until(() => a.S.phase === 'lobby')); a.close(); m.close(); ok('back to the table'); process.exit(0);
