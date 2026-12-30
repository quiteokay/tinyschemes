// Usage: node android/tools/test_bridge.js android/app/src/main/assets/bridge.js
// Runs bridge.js against a fake page and checks what it sends to the phone.
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(process.argv[2], 'utf8');
const sent = [];
let observerCb = null;
const meta = { attrs: { content: '#fbf1dd' }, getAttribute(k) { return this.attrs[k]; } };
const ov = { cls: new Set(['hid']), firstChild: null, locked: false,
  classList: { contains: k => ov.cls.has(k) },
  click() { if (!ov.locked) { ov.cls.add('hid'); ov.firstChild = null; } } };
const navigator = {};
const window = {
  TinyNative: { postMessage: s => sent.push(JSON.parse(s)) },
  matchMedia: q => ({ matches: false, media: q, real: true }),
  MutationObserver: function (cb) { observerCb = cb; this.observe = () => {}; },
};
const document = { readyState: 'complete', head: {}, querySelector: () => meta, getElementById: id => id === 'ov' ? ov : null, addEventListener() {} };
window.window = window; window.navigator = navigator; window.document = document;
const ctx = vm.createContext(Object.assign(window, { Promise, TypeError, DOMException, JSON, Math, Number, Array, Object, String, isFinite }));
vm.runInContext(src, ctx);
vm.runInContext(src, ctx); // second run must do nothing
let ok = true; const check = (name, cond) => { console.log((cond ? 'ok   ' : 'FAIL ') + name); if (!cond) ok = false; };
check('theme sent once at start', sent.length === 1 && sent[0].t === 'theme' && sent[0].c === '#fbf1dd');
meta.attrs.content = '#17707a'; observerCb(); observerCb();
check('theme change sent once', sent.length === 2 && sent[1].c === '#17707a');
check('share exists', typeof navigator.share === 'function' && navigator.canShare({ text: 'x' }) && !navigator.canShare({}));
navigator.share({ text: 'Come play' }).then(() => {});
check('share message', sent[2].t === 'share' && sent[2].text === 'Come play' && sent[2].url === undefined);
let rejected = false; navigator.share({}).catch(() => { rejected = true; });
check('vibrate number', navigator.vibrate(60) === true && JSON.stringify(sent[3]) === JSON.stringify({ t: 'vibrate', p: [60] }));
navigator.vibrate([100, 'x', -5, 20000, 30]);
check('vibrate list cleaned', JSON.stringify(sent[4].p) === JSON.stringify([100, 0, 0, 10000, 30]));
check('standalone true', window.matchMedia('(display-mode: standalone)').matches === true);
check('browser false', window.matchMedia('(display-mode: browser)').matches === false);
check('other queries untouched', window.matchMedia('(prefers-reduced-motion: reduce)').real === true);
check('back with no sheet', window.__tinyBack() === 'none');
ov.cls.delete('hid'); ov.firstChild = {};
check('back closes sheet', window.__tinyBack() === 'closed' && ov.cls.has('hid'));
ov.cls.delete('hid'); ov.firstChild = {}; ov.locked = true;
check('back leaves locked sheet', window.__tinyBack() === 'locked');
setTimeout(() => { check('empty share rejected', rejected); process.exit(ok ? 0 : 1); }, 10);
