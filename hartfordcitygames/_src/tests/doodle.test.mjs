// Doodle Post's phone screen against the real table rules, without a browser: a pretend page, three players, a whole game.
// Checks that every screen can be drawn, shows the right things, and never tells a word too early. Run from _src: node tests/doodle.test.mjs
import A from 'node:assert'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm';
const f = path.join(os.tmpdir(), 'doodle-c-' + process.pid + '.mjs'); fs.writeFileSync(f, fs.readFileSync('server/src/doodle.js', 'utf8').replace('./rude.js', new URL('../server/src/rude.js', import.meta.url).href)); const { doodle, STROKE, fin } = await import(f); fs.unlinkSync(f);
const ok = s => console.log('ok   ' + s);
// a pretend page: elements remember what is put in them
function el(id) { return { id, innerHTML: '', textContent: '', className: '', style: {}, value: '', dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, addEventListener() {}, setPointerCapture() {}, focus() {}, getContext: () => ctx, getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 300 }), clientWidth: 360, clientHeight: 420, toDataURL: () => 'data:image/jpeg;base64,xx', width: 0, height: 0 }; }
const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => (t[k] = v, true) });
const E = {}, sent = [], toasts = [];
const page = (me) => {
  const g = { console, Math, JSON, Object, Array, String, Number, isNaN, parseInt, Date, devicePixelRatio: 2, confirm: () => true };
  Object.assign(g, {
    Games: {}, $: id => E[me + id] ||= el(id), ME: me, S: null, st: 'lobby', opt: '', sound: true, G: null,
    document: { activeElement: null, createElement: () => el('canvas') },
    esc: s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), list: a => a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ', and ' + a.at(-1),
    keep: () => 1, put() {}, toast: m => toasts.push(me + ': ' + m), sfx() {}, tone() {}, flip() {}, T: s => s, panel() {}, ant: () => '<img class="ant">', champ: p => '<img class="win" data-k="' + p.k + '">',
    send: o => (sent.push([me, o]), true)
  });
  g.of = k => (g.S ? g.S.P : []).find(p => p.k === k) || { k, name: 'Someone', a: 'dog', c: 7 }; g.nm = k => k === me ? 'You' : g.of(k).name; g.col = () => '#123456'; g.face = p => '<img data-f="' + p.k + '">';
  vm.createContext(g); vm.runInContext(fs.readFileSync('party/doodle.js', 'utf8'), g); g.G = g.Games.doodle; return g;
};
const K = ['mom', 'heidi', 'kim'], ph = Object.fromEntries(K.map(k => [k, page(k)]));
const S = { code: 'ABCD', g: 'doodle', phase: 'lobby', due: 0, D: {}, win: '', P: K.map((k, i) => ({ k, name: k[0].toUpperCase() + k.slice(1), a: 'dog', c: i, on: true, in: false, w: 0 })) };
const api = { say() {}, save() {}, tell() {} }, who = k => S.P.find(p => p.k === k);
// the table tells every phone its own view, as party.js does
function push() {
  for (const k of K) {
    const g = ph[k], prev = g.S, V = JSON.parse(JSON.stringify(doodle.view(S, k))); g.S = V; const was = g.st; g.st = V.phase;
    if (g.st !== 'lobby' && (!prev || prev.phase === 'lobby')) g.G.begin(); if (g.st !== 'lobby') g.G.state(prev, false);
    const html = Object.keys(E).filter(x => x.startsWith(k)).map(x => E[x].innerHTML + ' ' + E[x].textContent).join(' ') + (g.st === 'play' ? g.G.panel() : g.G.over('<button>Back</button>')) + K.map(q => g.G.chip(who(q))).join('');
    A(!/undefined|NaN|\[object/.test(html), k + ' sees something broken: ' + html.match(/.{40}(undefined|NaN|\[object).{40}/)?.[0]);
    if (V.phase === 'play') for (const q in S.D.A) if (q !== k && S.D.A[q].w && !fin(S.D.A[q], k)) A(!html.includes('>' + S.D.A[q].w + '<'), k + ' must not see ' + q + '’s word');
    void was;
  }
}
const go = (k, m) => { const r = doodle.msg(S, who(k), m, api); if (r === true) push(); return r; };
const h = k => Object.keys(E).filter(x => x.startsWith(k)).map(x => E[x].innerHTML + ' ' + E[x].textContent).join(' ');
A.equal(doodle.start(S, '2'), undefined); S.P.forEach(p => p.on = true); push();
A(h('mom').includes('Pick a word to draw')); A(h('mom').includes('Your turn: pick a word to draw')); A(S.D.A.mom.ch.every(w => h('mom').includes('>' + w + '<'))); A(!S.D.A.heidi.ch.some(w => h('mom').includes('>' + w + '<'))); ok('everybody sees their own three words, and only theirs');
// mom picks and draws: the stroke the phone makes is one the table takes
for (const k of K) go(k, { op: 'pick', i: 0 });
A(h('mom').includes('Draw <b translate="no">' + S.D.A.mom.w + '</b>')); A(h('mom').includes('disabled>Draw something first'));
const D = ph.mom.G.dbg(), s = D.enc(3, 1, [[0, 0], [512.4, 300], [1023, 1023], [2000, -5]]); A(STROKE.test(s)); A.deepEqual(D.dec(s), { c: 3, z: 1, P: [[0, 0], [512, 300], [1023, 1023], [1023, 0]] }); ok('strokes go there and back');
go('mom', { op: 'ink', s }); ph.heidi.G.msg({ op: 'ink', k: 'mom', s, i: 0 }); A.equal(ph.heidi.S.D.A.mom.L.length, 1); push();
A(h('heidi').includes('Draw your word, then post it'), 'your own drawing comes first'); ph.heidi.G.dbg().choose('mom');
A(h('heidi').includes('What is it?')); A(h('heidi').includes('Still being drawn')); A.equal((h('heidi').match(/<u><\/u>/g) || []).length, S.D.A.mom.w.length); ok('the others can guess while it is drawn, and see how many letters');
// heidi guesses wrong, then right
go('heidi', { op: 'guess', k: 'mom', w: 'qqqq' }); A(h('heidi').includes('<s>qqqq</s>')); A(h('heidi').includes('2 guesses left')); A(h('mom').includes('<s>qqqq</s>'), 'the artist sees the guesses');
go('heidi', { op: 'guess', k: 'mom', w: S.D.A.mom.w.toLowerCase() }); A(h('heidi').includes('Right! It’s')); A(h('heidi').includes('+2 points')); A(toasts.some(t => t === 'mom: Heidi got your drawing!')); A(!h('kim').includes('>' + S.D.A.mom.w + '<')); ok('a wrong guess for all to see, then the word for whoever got it');
// everybody draws and posts, kim gives up on one, the rest is guessed
for (const k of ['heidi', 'kim']) go(k, { op: 'ink', s: D.enc(0, 2, [[10, 10], [500, 500]]) }); for (const k of K) go(k, { op: 'post' });
A(h('mom').includes('What is it?'), 'after posting, on to guessing'); ph.mom.G.dbg().choose('mom'); A(h('mom').includes('You drew')); A(h('mom').includes('1 person got it')); go('kim', { op: 'pass', k: 'mom' }); A(h('kim').includes('It was')); A(h('kim').includes('No points this time'));
go('mom', { op: 'guess', k: 'heidi', w: S.D.A.heidi.w }); go('kim', { op: 'guess', k: 'heidi', w: 'nah' }); go('kim', { op: 'pass', k: 'heidi' }); go('mom', { op: 'guess', k: 'kim', w: S.D.A.kim.w });
A(h('heidi').includes('One drawing to guess')); go('heidi', { op: 'guess', k: 'kim', w: S.D.A.kim.w });
A.equal(S.D.rd, 2); A.equal(ph.mom.G.panel().includes('Round 1 is done'), true); A(ph.mom.G.panel().includes('On to round 2')); ok('round 1 over: a recap, and round 2 starts');
ph.mom.G.act('shut'); A.equal(ph.mom.G.panel(), '');
// round 2: kim is away and the others go on without them
for (const k of ['mom', 'heidi']) { go(k, { op: 'pick', i: 1 }); go(k, { op: 'ink', s }); go(k, { op: 'post' }); } go('mom', { op: 'guess', k: 'heidi', w: S.D.A.heidi.w }); go('heidi', { op: 'guess', k: 'mom', w: S.D.A.mom.w });
who('kim').on = false; push(); A(h('mom').includes('Waiting for Kim')); ph.mom.G.gear(); A(ph.mom.G.panel().includes('Go on without them')); A(ph.mom.G.panel().includes('Kim isn’t here right now'));
A.equal(go('mom', { op: 'skip' }), true); A.equal(S.phase, 'done'); ok('away players can be left out, from Settings');
const o = ph.mom.G.over('<button>Back</button>'); A(o.includes('See all the drawings')); A(o.includes(S.win === 'mom' ? 'You win!' : S.win ? ' wins!' : 'It’s a tie!'));
ph.mom.G.act('gal'); const gal = ph.mom.G.over(''); A(gal.includes('All the drawings')); A.equal((gal.match(/<figure>/g) || []).length, 5); A(gal.includes(S.D.past[0].kim.w)); ok('the end: who won, and all ' + 5 + ' drawings with their words');
A(sent.every(([, m]) => m.op), 'phones only sent messages'); console.log('all good');
