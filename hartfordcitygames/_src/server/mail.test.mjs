// The email with the sign-in code, on a real local server that hands it to the test instead of sending it. Starts its own server: node mail.test.mjs
import A from 'node:assert'; import { spawn } from 'node:child_process';
const ok = s => console.log('ok  ', s), wait = ms => new Promise(r => setTimeout(r, ms)), R = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0'), U = 'http://127.0.0.1:8793';
const w = spawn('npx', ['wrangler', 'dev', '--port', '8793', '--persist-to', '/tmp/wr-' + R(), '--var', 'DEV:1'], { cwd: import.meta.dirname, stdio: 'ignore', detached: true }), end = c => { try { process.kill(-w.pid); } catch (e) {} process.exit(c); };
process.on('uncaughtException', e => { console.log('FAIL', e.message, e.stack.split('\n').filter(l => l.includes('mail.test'))[0]); end(1); });
for (let i = 0; ; i++) { if ((await fetch(U).catch(() => 0)).ok) break; if (i > 80) throw Error('no server'); await wait(500); }
const api = async (p, b, t) => { const r = await fetch(U + '/api/' + p, { method: 'POST', headers: t ? { authorization: 'Bearer ' + t } : {}, body: JSON.stringify(b) }); return { st: r.status, ...(await r.json()) }; }, guest = async () => (await api('guest', { k: 'g-owl-' + R() })).token;
const t = await guest(), email = R() + '@example.com', plain = h => h.replace(/<[^>]+>/g, '\n').replace(/\n+/g, '\n').trim();

const m = await api('mail', { app: 'tiny', lang: 'en', email }, t), c = m.code, first = c + ' is your TinySchemes verification code'; A.match(c, /^\d{6}$/); A.deepEqual(m.sent.to, [email]);
A.equal(m.sent.from, 'TinySchemes <games@tinyschemes.com>'); A.equal(m.sent.subject, first);
A.equal(m.sent.text, first + '.\n\nType this code into TinySchemes. It works for 10 minutes.\n\nDidn’t ask for a code? Just ignore this email.');
A.equal(plain(m.sent.html), first + '.\n' + c + '\nType this code into TinySchemes. It works for 10 minutes.\nDidn’t ask for a code? Just ignore this email.'); ok('the public app: ' + first.replace(c, '123456'));
// signing in with it: read from the subject, as a person would
A.equal((await api('verify', { app: 'tiny', email, code: c === '000000' ? '111111' : '000000', name: 'Ann', pet: 'owl' }, t)).st, 400); const s = await api('verify', { app: 'tiny', email, code: m.sent.subject.slice(0, 6), name: 'Ann', pet: 'owl' }, t); A.equal(s.st, 200); A.equal(s.email, email); ok('the code from the subject saves the account, a wrong one doesn’t');
A.equal((await api('me', {}, t)).email, email);

const f = await api('mail', { lang: 'en', email: R() + '@example.com' }, await guest()); A.equal(f.sent.subject, 'Your HC Games code: ' + f.code); A.equal(f.sent.text, 'Type this code into Hartford City Games. It works for 10 minutes.\n\n' + f.code + '\n\nDidn’t ask for a code? Just ignore this email.'); A(!f.sent.html.includes('verification')); ok('the family’s email is as before');
const d = await api('mail', { app: 'tiny', lang: 'de', email: R() + '@example.com' }, await guest()); A.equal(d.sent.subject, 'Dein Code für TinySchemes: ' + d.code); ok('so is a phone that still says German');
console.log('ALL GOOD'); end(0);
