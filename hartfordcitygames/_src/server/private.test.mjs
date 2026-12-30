// Private tables, and what the iPhone app (/ios/) hears of others. Hiding, reports and messages are in app.test.mjs.
// Against a local copy: node ../../../ios/tools/devserver.mjs 8799 (or npx wrangler dev --port 8799 --var DEV:1)
import A from 'node:assert'; import http from 'node:http';
const U = process.env.URL || 'http://127.0.0.1:8799', wait = ms => new Promise(r => setTimeout(r, ms)), C = () => Array.from({ length: 4 }, () => 'BCDFGHJKLMNPRSTVWXZ'[Math.random() * 19 | 0]).join(''), ok = s => console.log('ok  ', s);
const api = async (p, b, t, o) => { const r = await fetch(U + '/api/' + p, { method: 'POST', headers: { ...(t ? { authorization: 'Bearer ' + t } : {}), ...(o ? { origin: o } : {}) }, body: JSON.stringify(b || {}) }); return { s: r.status, ...(await r.json()) }; };
const guest = async (n = 'owl') => { const k = 'g-' + n + '-' + Math.random().toString(36).slice(2, 8).padEnd(6, '0'), r = await api('guest', { k }); return { k, t: r.token }; };
const live = (g, app, path = '/ws?') => new Promise((yes, no) => { const w = new WebSocket(U.replace('http', 'ws') + path + (app ? '&app=1' : ''), ['hc', g.t]); w.got = []; w.say = (op, t, o, r) => w.send(JSON.stringify({ op, t, o, r })); w.op = o => w.send(JSON.stringify(o)); w.onmessage = m => { if (m.data !== 'pong') w.got.push(JSON.parse(m.data)); }; w.onopen = () => yes(w); w.onerror = () => no(new Error('no connection')); w.onclose = e => w.code = e.code; });
const last = (w, t) => w.got.filter(m => m.t === t && m.op === 'msg').at(-1), st = w => w.got.filter(m => m.op === 's').at(-1)?.S;
const T = (c, seats, x = {}) => ({ code: c + '.1', g: 0, hole: 0, phase: 'lobby', n: 1, turn: 0, up: [], ready: {}, meta: { pause: { on: false }, cover: {} }, seats: seats.map(g => ({ k: g.k, name: g.k.slice(2, 5), ai: null })), ...x });
const O = (c, seats, x = {}) => ({ code: c + '.1', game: 'golf', phase: 'lobby', hole: 0, seats: seats.map(g => [g.k, g.k.slice(2, 5), 'owl']), ts: Date.now(), ...x });

A.equal((await api('guest', { k: 'g-cat-' + C().toLowerCase() }, null, 'tiny://app')).s, 200); A.equal((await api('guest', { k: 'g-cat-aaaa' }, null, 'otherapp://app')).s, 403); ok('pages inside the app may talk to the server, other apps may not');

// ---- who sees a table
const an = await guest('cat'), be = await guest('dog'), web = await guest('fox'), a = await live(an, 1), b = await live(be, 1), w = await live(web), X = C(), Y = C(); for (const s of [a, b, w]) { s.say('sub', 'open/+'); s.say('sub', 'party/+'); s.say('sub', 'race/+'); } await wait(100);
w.say('pub', 't/' + X, T(X, [web]), 1); w.say('pub', 'open/' + X, O(X, [web]), 1); await wait(120); A(last(w, 'open/' + X).o); A(!last(a, 'open/' + X)); const a2 = await live(an, 1); a2.say('sub', 'open/+'); await wait(80); A(!last(a2, 'open/' + X)); ok('the app isn’t told about strangers’ tables');
a.say('sub', 't/' + Y); a.say('pub', 't/' + Y, T(Y, [an], { priv: 1 }), 1); a.say('pub', 'open/' + Y, O(Y, [an]), 1); await wait(120); A(!last(w, 'open/' + Y)); A(!last(b, 'open/' + Y)); A(last(a, 'open/' + Y).o.priv); ok('a table made in the app isn’t on anybody’s home screen');
b.say('sub', 't/' + Y); await wait(80); A.equal(last(b, 't/' + Y).o.code, Y + '.1'); b.say('pub', 't/' + Y, T(Y, [an, be], { n: 2 }), 1); b.say('pub', 'open/' + Y, O(Y, [an, be]), 1); await wait(120); A(last(b, 'open/' + Y).o); A(!last(w, 'open/' + Y)); A.equal(last(a, 't/' + Y).o.seats.length, 2); A.equal(last(a, 't/' + Y).o.priv, 1); ok('with the code you get in, and it stays private');
a.say('pub', 't/' + Y, T(Y, [an, be], { n: 3, phase: 'play', g: 1, hole: 1, turn: 1 }), 1); a.say('pub', 'open/' + Y, O(Y, [an, be], { phase: 'play' }), 1); await wait(120); A.deepEqual(last(b, 'open/' + Y).o.up, [be.k]); ok('the home screen knows whose turn it is');
a.say('pub', 'open/' + Y, null, 1); await wait(100); A.equal(last(b, 'open/' + Y).o, null); A(!last(w, 'open/' + Y)); ok('nobody else hears that it’s over either');

const P = C(), pa = await live(an, 1, '/party?c=' + P + '&g=harbor&new=1&priv=1'); pa.op({ op: 'hi', n: 'Ann', a: 'cat' }); await wait(150); A.equal(st(pa).priv, 1); A(!last(w, 'party/' + P)); A(last(a, 'party/' + P).o); w.say('sub', 'party/' + P); await wait(80); A.equal(last(w, 'party/' + P).o.g, 'harbor'); w.say('off', 'party/' + P);
const R = C(), ra = await live(an, 1, '/race?c=' + R + '&new=1&priv=1'); ra.op({ op: 'hi', n: 'Ann', a: 'cat' }); await wait(150); A(!last(w, 'race/' + R)); A(last(a, 'race/' + R).o); ok('the same for the other games, also when somebody asks with the code');

// ---- trying out codes
const cu = await guest('bear'), s = await live(cu, 1); let shut = 0; s.onclose = () => shut = 1; for (let i = 0; i < 70; i++) { s.say('sub', 't/' + C()); s.say('off', 't/' + C()); if (i % 20 === 19) await wait(30); } await wait(200); A(shut); ok('trying out codes ends soon');
console.log('ALL OK'); process.exit(0);
