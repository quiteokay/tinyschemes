// The tutorials (party/learn.js) played through on the finished page of the public app, by a learner who does only what glows, and taps next to it on the way. The table behind it is the real one
// (server/src/party.js) with pretend sockets. No browser needed, but jsdom: npm i --no-save jsdom somewhere, and NODE_PATH to its node_modules. Run from _src after python3 build.py --dev:
//   NODE_PATH=…/node_modules node tests/learn.test.mjs [heist lane cafe moth crawl] [en de es zh ar]
import A from 'node:assert'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const { JSDOM, VirtualConsole } = createRequire(import.meta.url)('jsdom'), arg = process.argv.slice(2), ALL = ['heist', 'lane', 'cafe', 'moth', 'crawl'], games = ALL.filter(g => arg.includes(g)), langs = ['en', 'de', 'es', 'zh', 'ar'].filter(l => arg.includes(l)), FAM = arg.includes('family');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'learn-')); for (const f of fs.readdirSync('server/src')) fs.writeFileSync(path.join(tmp, f), fs.readFileSync('server/src/' + f, 'utf8').replace("import { DurableObject } from 'cloudflare:workers';", 'class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }')); fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
globalThis.WebSocketPair = class { constructor() { this[0] = {}; this[1] = {}; } }; globalThis.Response = class { constructor(b, o) { Object.assign(this, o); } }; const { Party } = await import(pathToFileURL(path.join(tmp, 'party.js'))); fs.rmSync(tmp, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)), ok = s => console.log('ok   ' + s);

export function table(g) { // one Durable Object and its sockets
  const kv = {}, W = [], waits = []; const ctx = { waitUntil: p => waits.push(p), storage: { kv: { get: k => kv[k], put: (k, v) => { kv[k] = structuredClone(v); } }, setAlarm() {}, deleteAll() {} }, getWebSockets: k => W.filter(w => w.open && (!k || w.k === k)), acceptWebSocket: (w, [k]) => { w.k = k; W.push(w); } };
  const t = { p: new Party(ctx, { GROUP: { idFromName: x => x, get: () => ({ note: async () => {}, sits: async () => true, together: async () => {}, nudge: async () => {} }) } }), got: [] };
  t.join = async (k, onmessage) => { const s = { open: true, att: null, accept() {}, send: m => setTimeout(() => onmessage(m), 5), close() { s.open = false; }, serializeAttachment: a => { s.att = a; }, deserializeAttachment: () => s.att }; const was = globalThis.WebSocketPair; globalThis.WebSocketPair = class { constructor() { this.a = {}; this.b = s; } }; await t.p.fetch({ url: 'https://x/party?c=KDFW&g=' + g + '&new=1&r=1', headers: { get: h => h === 'x-player' ? k : '' } }); globalThis.WebSocketPair = was; return { send: m => { t.got.push([k, JSON.parse(m)]); t.p.webSocketMessage(s, m); } }; }; return t;
}
export async function phone(g, tb, lang = 'en', w = 390, h = 844, canvas) {
  const E = [], vc = new VirtualConsole(), said = []; vc.on('jsdomError', e => { if (!/Not implemented/.test(e.message)) E.push(e.message + ' ' + (e.cause && e.cause.stack || '')); });
  const I = {}; if (lang !== 'en') { const app = fs.readFileSync(FAM ? 'dist/hartfordcitygames/index.html' : 'dist/index.html', 'utf8'), i = app.indexOf('var PACKS=window.PACKS=') + 23; I.P = JSON.parse(app.slice(i, app.indexOf(';\n', i)).replace(/<\\\//g, '</')); }
  const dom = new JSDOM(fs.readFileSync(FAM ? 'dist/hartfordcitygames/party/index.html' : 'dist/app/party/index.html', 'utf8'), { url: 'https://tinyschemes.com/app/party/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, beforeParse(x) {
    const TRAM = { g, k: 'p1', name: 'Alex', a: 'fox', snd: false, srv: 'https://srv', room: 'KDFW', make: 1, lang }; Object.defineProperty(x, 'parent', { value: { TRAM, PACKS: I.P, postMessage() {} } }); x.PACKS = I.P; x.localStorage.setItem('golf.acct.p1', '{"token":"t"}'); x.HTMLElement.prototype.scrollIntoView = () => {};
    Object.defineProperty(x, 'innerWidth', { value: w }); Object.defineProperty(x, 'innerHeight', { value: h }); Object.defineProperty(x.HTMLElement.prototype, 'clientWidth', { get() { return w - (this.id === 'mth' ? 0 : 16); } }); Object.defineProperty(x.HTMLElement.prototype, 'clientHeight', { get() { return this.id === 'mth' ? h - 230 : h - 330; } });
    x.structuredClone = structuredClone; x.HTMLCanvasElement.prototype.setPointerCapture = () => {}; x.WebSocket = class { constructor() { this.readyState = 0; setTimeout(async () => { this.c = await tb.join('p1', d => this.onmessage && this.onmessage({ data: d })); this.readyState = 1; this.onopen(); }, 5); } send(m) { this.c.send(m); } close() {} };
    if (canvas) canvas(x); else x.HTMLCanvasElement.prototype.getContext = function () { return this._x ||= new Proxy({}, { get: (t, p) => p in t ? t[p] : p === 'measureText' ? s => ({ width: s.length * 8 }) : /Gradient$/.test(p) ? () => ({ addColorStop() {} }) : (...a) => { for (const n of a) if (typeof n === 'number') A(Number.isFinite(n), p + ' got ' + n); }, set: (t, p, v) => (t[p] = v, true) }); };
  } });
  const x = dom.window, $ = q => x.document.querySelector(q), click = e => e.dispatchEvent(new x.MouseEvent('click', { bubbles: true, cancelable: true })), pt = (type, a, b) => { const e = new x.MouseEvent(type, { bubbles: true, clientX: a, clientY: b }); e.pointerId = 1; e.pointerType = 'mouse'; $('#mth canvas').dispatchEvent(e); };
  for (let i = 0; i < 400 && !$('.code'); i++) await sleep(25); return { dom, x, $, click, pt, E, errors: () => A.deepEqual(E, []), coach: () => $('#coach') ? $('#coach .f').parentElement.firstChild.innerHTML : 'no coach', L: () => x.eval('Learn.dbg()'), S: () => x.eval('S'), miss: () => Object.keys(x.eval('I18N.miss')), close: () => x.close() };
}
// one learner, step by step. each(i, phone): to look at every step
export async function learn(P, each = async () => {}) {
  const { $, click, x } = P; click($('[data-r=learn]')); await sleep(30); const n = P.L().LES.L.length, texts = []; let i = -1, t0 = Date.now(), wrong = 0, down = false;
  for (;;) {
    A(Date.now() - t0 < 45000, 'stuck at step ' + (i + 1) + ': ' + P.coach()); P.errors(); const L = P.L(); if (!L.LES) return { n, texts, wrong }; const s = L.LES.L[L.LES.i];
    if (L.LES.i !== i) { A.equal(L.LES.i, i + 1); i++; t0 = Date.now(); texts.push(P.coach()); A.equal($('#coach .f span').textContent.replace(/\D+/g, ' ').trim(), (i + 1) + ' ' + n); await each(i, P); }
    if (s.next || s.last) { await sleep(60); if (!L.LES.busy) click($('#coach .go')); await sleep(30); continue; }
    if (L.T.g === 'moth' && L.T.D.stage === 'sail') { steer(P, L); await sleep(40); down = true; continue; } if (L.LES.busy || L.met()) { await sleep(40); continue; }
    const q = L.glows(), g = $('.glow'); if (!q.length) { await sleep(40); continue; } A(g, 'nothing glows at step ' + (i + 1) + ': ' + q); A(!g.disabled, 'what glows can’t be tapped: ' + q);
    const other = [...x.document.querySelectorAll('#game button,#game [data-i],#game [data-h],#panel button,.chip')].filter(e => !e.closest('.glow') && !e.querySelector('.glow') && !(s.free && e.matches(s.free))); if (other.length && wrong < 60) { const b4 = JSON.stringify(L.T.D) + $('#panel').className; click(other[Math.random() * other.length | 0]); wrong++; A.equal(JSON.stringify(P.L().T.D) + $('#panel').className, b4, 'a tap next to it did something'); }
    if (g.id === 'cw') { g.value = 'zoo'; await sleep(150); } else { click(g); await sleep(60); }
  }
}
function steer(P, L) { // the finger: a lamp goes along the way, a helm follows the light
  const D = L.T.D, d = P.x.eval('Games.moth.dbg()'), LAMP = D.got[0] ? [[118, 262], [150, 190], [165, 120], [226, 50]] : [[216, 470], [218, 400], [170, 370], [108, 325]], b = D.B, me = D.turn === 'p1'; P.k = P.k || {}; const key = D.n + '/' + D.got[0]; if (P.k.key !== key) P.k = { key, i: 0 };
  let to; if (me) { const l = Object.keys(D.L).filter(k => k !== 'p1').map(k => D.L[k])[0]; to = l ? [l[0], l[1]] : [b[0], b[1] - 60]; } else { while (P.k.i < LAMP.length - 1 && Math.hypot(b[0] - LAMP[P.k.i][0], b[1] - LAMP[P.k.i][1]) < 34) P.k.i++; const W = LAMP[P.k.i], n = Math.hypot(W[0] - b[0], W[1] - b[1]) || 1, f = Math.min(1, 80 / n); to = [b[0] + (W[0] - b[0]) * f, b[1] + (W[1] - b[1]) * f]; }
  if (P.careless) { // straight at the next thing, no matter what is in the way, and a bit shaky
    const W = D.got[0] ? [D.p.d, 40] : D.p.A[0], n = Math.hypot(W[0] - b[0], W[1] - b[1]) || 1, f = me ? 1 : Math.min(1, 70 / n); to = [b[0] + (W[0] - b[0]) * f + Math.random() * 16 - 8, b[1] + (W[1] - b[1]) * f + Math.random() * 16 - 8]; if (D.hp < 3 && P.x.eval('performance.now()') % 4000 < 1500) to[0] += 60 * (b[0] < 180 ? 1 : -1);
  }
  const [a, c] = d.at(...to); if (P.k.down !== D.n) { P.k.down = D.n; P.pt('pointerdown', a, c); } else P.pt('pointermove', a, c);
}

if (process.argv[1] && process.argv[1].endsWith('learn.test.mjs')) {
  await Promise.all((games.length ? games : ALL).flatMap(g => (langs.length ? langs : ['en']).map(async lang => {
    const tb = table(g), P = await phone(g, tb, lang); P.careless = arg.includes('careless'); const { $, click } = P; A($('.lrn'), 'offered in the waiting room'); const before = tb.got.length, r = await learn(P); P.errors();
    A.deepEqual(tb.got.slice(before).filter(m => m[1].op !== 'time'), [], 'the table hears nothing of it'); A.equal(tb.p.S.phase, 'lobby'); A(!$('#coach') && !$('#panel').classList.contains('hid') && !$('.lrn') && $('[data-r=learn]'), 'back in the waiting room, and it can be played again');
    const miss = P.miss().filter(k => !/^(Alex|Tiny|Grandma|KDFW)$/.test(k)); A.deepEqual(miss, [], lang + ' texts'); if (lang !== 'en') { const EN = P.L().LESSON[g].map(s => s.t); r.texts.forEach((t, i) => A.notEqual(t, EN[i], lang + ' is missing: ' + EN[i])); }
    click($('[data-r=learn]')); await sleep(400); click($('#x')); A(!$('#coach') && $('.code'), 'the ✕ leads back to the waiting room'); click($('[data-r=learn]')); await sleep(200); click($('[data-l=skip]')); A(!$('#coach') && $('.code'), 'and so does Skip');
    if (g !== 'moth') { // somebody starts the game: the tutorial makes way. And from the gear in the middle of a game, and back
      click($('[data-r=learn]')); await sleep(200); const c = await tb.join('p2', () => {}); c.send('{"op":"hi","n":"Ben","a":"owl"}'); await sleep(60); A($('#coach'), 'somebody new at the table changes nothing'); c.send('{"op":"start","o":"short"}'); await sleep(80); A(!$('#coach')); A.equal(P.S().phase, 'play'); A.equal(P.S().P[1].name, 'Ben'); A($('#game').innerHTML.length > 500, 'the game is on the screen');
      click($('#snd')); click($('#panel [data-r=learn]')); await sleep(300); A($('#coach')); A.notEqual(P.S().P[1].name, 'Ben'); c.send('{"op":"color","c":7}'); await sleep(50); click($('#snd')); A($('#panel [data-r=how]') && !$('#panel [data-r=learn]')); click($('#panel [data-r=shut]')); A($('#panel').classList.contains('hid')); click($('[data-l=skip]')); A(!$('#coach')); A.equal(P.S().P[1].c, 7); A($('#game').innerHTML.length > 500); P.errors();
    }
    ok(g + ' ' + lang + ': ' + r.n + ' steps, ' + r.wrong + ' taps next to it'); P.close();
  }))); process.exit(0);
}
