// Every language has every text, with the same things to fill in. New English text? Add a line to all files in src/lang.
const fs = require('fs'), D = 'src/lang/', L = {}; let bad = 0; const no = s => { bad++; console.log('FAIL', s); };
for (const f of fs.readdirSync(D)) L[f.slice(0, -5)] = JSON.parse(fs.readFileSync(D + f, 'utf8'));
const all = [...new Set(Object.values(L).flatMap(Object.keys))], ph = s => (s.match(/\{\w\d?\}/g) || []).sort().join();
for (const l in L) for (const k of all) {
  const v = L[l][k]; if (v === undefined) { no(l + '.json is missing: ' + k); continue; } const F = typeof v === 'string' ? [v] : Object.values(v); if (typeof v !== 'string' && !v.other) no(l + ' needs "other": ' + k);
  for (const t of F) { if (!t) no(l + ' is empty: ' + k); if (typeof v === 'string' && ph(t) !== ph(k)) no(l + ' has other {…} than the English: ' + k + ' → ' + t); if ((t.match(/<b>/g) || []).length !== (t.match(/<\/b>/g) || []).length) no(l + ' has an open <b>: ' + t); if (/<(?!\/?b>)/.test(t)) no(l + ' has markup: ' + t); }
}
// the engine, with a few hard ones
global.window = global; global.PACKS = L; global.document = { documentElement: {}, body: { nodeType: 0 } }; global.MutationObserver = function () { this.observe = this.disconnect = () => {}; this.takeRecords = () => []; };
(0, eval)(fs.readFileSync('src/i18n.js', 'utf8').replace('var I18N', 'global.I18N')); const T = (l, s, w) => { I18N.set(l); const g = I18N.t(s); if (g !== w) no(l + ': ' + s + ' → ' + g + ' instead of ' + w); };
T('de', 'Mom, Heidi, and Grandma want to play Golf!', 'Mom, Heidi und Oma möchten Golf spielen!'); T('de', 'Mom, Heidi and Grandma want to play Golf!', 'Mom, Heidi und Oma möchten Golf spielen!'); T('de', 'You need 2 sets + 1 run', 'Du brauchst 2 Sätze + 1 Reihe'); T('es', '1 card left', 'Queda 1 carta'); T('ar', '2 cards', 'ورقتين'); T('ar', '5 cards', '5 ورقات'); T('ar', '14 cards', '14 ورقة'); T('zh', 'Discard pile, 7 of hearts', '弃牌堆，红桃 7'); T('en', 'You win!', 'You win!');
console.log(bad ? bad + ' problems' : 'ok   ' + all.length + ' texts in ' + Object.keys(L).join(', ')); process.exit(bad ? 1 : 0);
