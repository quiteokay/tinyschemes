// who is who, and what may lie around for everybody. Against a local copy: npx wrangler dev --port 8799 --var DEV:1
import A from 'node:assert'; import WebSocket from 'ws';
const U = process.env.URL || 'http://127.0.0.1:8799', wait = ms => new Promise(r => setTimeout(r, ms)), C = () => Array.from({ length: 4 }, () => 'BCDFGHJKLM'[Math.random() * 10 | 0]).join(''), R = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0');
const api = async (p, b, t) => { const r = await fetch(U + '/api/' + p, { method: 'POST', headers: t ? { authorization: 'Bearer ' + t } : {}, body: JSON.stringify(b || {}) }); return { s: r.status, ...(await r.json()) }; };
const live = t => new Promise((yes, bad) => { const w = new WebSocket(U.replace('http', 'ws') + '/ws', ['hc', t]); w.got = []; w.say = (op, t, o, r) => w.send(JSON.stringify({ op, t, o, r })); w.on('message', m => { m = String(m); if (m !== 'pong') w.got.push(JSON.parse(m)); }); w.on('open', () => yes(w)); w.on('unexpected-response', (q, r) => yes({ status: r.statusCode })); w.on('error', bad); });
const last = (w, t) => w.got.filter(m => m.t === t && m.op === 'msg').at(-1)?.o, no = w => w.got.filter(x => x.op === 'no').length, ok = s => console.log('ok  ', s);
const K = 'g-owl-' + R(), Q = 'g-fox-' + R();

// one player, one owner
const a = await api('guest', { k: K }); A.equal(a.s, 200); A.equal((await api('guest', { k: K })).s, 409); A.equal((await api('guest', { k: K, pass: 'x'.repeat(24) })).s, 409); ok('nobody else can be a guest who is already here');
const h1 = await api('guest', { k: 'heidi' }), h2 = await api('guest', { k: 'heidi' }); A.equal(h1.s, 200); A.equal(h2.s, 200); ok('family links still work on every device');

// Safari to the Home Screen app
const p = await api('pass', {}, a.token); A.match(p.pass, /^[a-z0-9]{24}$/); A.equal((await api('pass')).s, 401);
const b = await api('guest', { k: K, pass: p.pass }); A.equal(b.s, 200); A.equal(b.id, a.id); A.notEqual(b.token, a.token); A.equal((await api('me', {}, b.token)).k, K); A.equal((await api('me', {}, a.token)).k, K); ok('a pass takes the same guest to the Home Screen app');
A.equal((await api('guest', { k: K, pass: p.pass })).s, 409); ok('a pass works once');
const p2 = await api('pass', {}, a.token), q = await api('guest', { k: Q, pass: p2.pass }); A.equal(q.s, 200); A.notEqual(q.id, a.id); ok('a pass is no use for another player');

// deleting sets the player free
A.equal((await api('delete', {}, q.token)).s, 200); A.equal((await api('guest', { k: Q })).s, 200); ok('after deleting, the player is free again');

// what lies around
const w = await live(a.token), X = C(), vk = 'g-cat-' + R(), vt = (await api('guest', { k: vk })).token, v = await live(vt); await api('friends', { met: [vk] }, a.token); await api('friends', { met: [K] }, vt); v.say('sub', 'open/+'); await wait(100);
v.say('sub', 't/+'); v.say('sub', 'live/+');
const T = { code: X + '.ab1', phase: 'lobby', n: 1, seats: [{ k: K, name: 'Owl' }] }, inv = x => ({ code: X + '.ab1', game: 'golf', phase: 'lobby', hole: 0, seats: [[K, 'Owl', 'owl']], ts: Date.now(), ...x });
w.say('pub', 't/' + X, T, 1); w.say('pub', 'open/' + X, inv({ ts: Date.now() + 9e8, evil: '<b>', seats: [[K, '<img src=x>'.repeat(9), 'owl', 'more']] }), 1); await wait(150);
const o = last(v, 'open/' + X); A(!v.got.some(m => /^(t|live)\//.test(m.t))); ok('no watching all tables at once'); A(o); A(o.ts <= Date.now() + 50); A.equal(o.evil, undefined); A.equal(o.seats[0].length, 3); A(o.seats[0][1].length <= 20 && !/[<>]/.test(o.seats[0][1])); ok('invitations are cleaned and can’t come from the future');
let n = no(w); for (const x of [{ code: C() + '.ab1' }, { code: X }, { seats: [] }, { seats: 'x' }, { seats: [[1, 2, 3]] }, { seats: Array(7).fill([K, 'a', 'owl']) }]) w.say('pub', 'open/' + X, inv(x), 1); w.say('pub', 'open/' + C(), 'nonsense', 1); await wait(200); A.equal(no(w), n + 7); ok('nonsense isn’t passed on');

// a flood of tables
const F = 'g-bee-' + R(), f = await live((await api('guest', { k: F })).token), codes = []; for (let i = 0; i < 66; i++) { let c; do c = C(); while (codes.includes(c)); codes.push(c); f.say('pub', 't/' + c, { ...T, code: c + '.1', seats: [{ k: F }] }, 1); if (i % 60 === 59) await wait(10500); } await wait(300);
A.equal(no(f), 6); ok('one phone can’t fill the shelf');
process.exit(0);
