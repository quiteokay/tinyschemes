// Languages. The app is written in English; this swaps the text as it reaches the page, before it is drawn. So everyone at one table can use their own.
// The translations are in lang/*.json, one line per text, the same keys in every file (tests/lang.test.js checks). What the keys can hold:
//   {n} a player's name  {l} a list of names  {d} a number  {c} {k} a card ({c}: as the object of a sentence)  {j} cards  {q} what a Shanghai round asks for
//   {w} a game  {t} another text that is translated too  {r} left as it is. A second one of the same kind: {n2}. Keys with <b> are whole sentences with bold words.
//   A translation can depend on the number: {"one": "…", "few": "…", "other": "…"}, by the language's own plural rules, for the first {d}.
// An element with translate="no" is left alone.
// Paused in the public app since v0.74: it is English only, see public/langs.json and CLAUDE.md. A page without packs speaks English, whatever the phone or an earlier setting says.
var I18N = (function () {
  'use strict';
  var PACKS = window.PACKS || (function () { try { return parent.PACKS; } catch (e) {} })() || {}, NAMES = /^(Grandma|Grandpa|Dog|Cat|Bear|Rabbit|Raccoon|Owl|Fox|Moose|Penguin|Panda|Koala|Frog|Pepper|Diva|Grumps|Zippy|Bandit|Prof|Rusty|Lucky|Frosty|Domino|Drizzle|Hopper)( \d+)?$/;
  var KIND = { n: '(.+?)', l: '(.+?)', d: '([-−]?\\d+)', c: '(\\S+?)', k: '(\\S+?)', j: '(.+?)', q: '(\\d (?:sets?|runs?)(?: \\+ \\d runs?)?)', w: '([\\wé& ]+?)', t: '(.+?)', r: '(.+?)' };
  var lang = 'en', D = {}, P = [], B = {}, plural = null, miss = {}, mo = null, A = ['aria-label', 'alt', 'placeholder'];
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function load(l) {
    D = {}; B = {}; P = []; var J = PACKS[l] || {}; plural = window.Intl && Intl.PluralRules ? new Intl.PluralRules(l) : null;
    Object.keys(J).forEach(function (k) {
      if (k.indexOf('<b>') >= 0) return void (B[k] = J[k]); if (!/\{\w\d?\}/.test(k)) return void (D[k] = J[k]); var a = [];
      P.push([new RegExp('^' + k.split(/(\{\w\d?\})/).map(function (s) { var m = /^\{((\w)\d?)\}$/.exec(s); if (!m) return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); a.push(m[1]); return KIND[m[2]]; }).join('') + '$'), a, J[k]]);
    });
    P.forEach(function (p, i) { p.n = p[0].source.replace(/\(.*?\)+/g, '').length; p.i = i; }); P.sort(function (a, b) { return b.n - a.n || a.i - b.i; }); // the more a pattern says, the sooner it's tried
  }
  function nm(s) { var m = NAMES.exec(s); return m && own(D, m[1]) ? D[m[1]] + (m[2] || '') : s; }
  function list(s) { var a = s.replace(/, and /g, ' and ').replace(/ and (?=.* and )/g, ', ').split(' and '), z = a.length > 1 ? a.pop() : null, h = a.join(' and ').split(', ').map(nm).join(D['@comma']); return z === null ? h : h + D['@and'] + nm(z); }
  function fill(k, v) {
    if (k === 'n') return v === 'You' ? tr(v) : nm(v); if (k === 'l') return list(v); if (k === 'c') return v === 'joker' ? D['@jokerA'] : v; if (k === 'k' || k === 'j') return v.replace(/joker/g, D['@joker']); if (k === 'q') return v.split(' + ').map(tr).join(' + '); return k === 't' || k === 'w' ? tr(v) : v;
  }
  function tr(s) {
    if (own(D, s)) return D[s]; var m = /^(\s*(?:[+•✨] )?)([\s\S]*?)((?: [›✓▾])?\s*)$/.exec(s), x = m[2], i, r, o; if (!/[A-Za-z]/.test(x)) return s; if (own(D, x)) return m[1] + D[x] + m[3]; if (nm(x) !== x) return m[1] + nm(x) + m[3];
    if ((r = /^(🃏 Shanghai|⛳️ Golf): (.+)$/.exec(x))) return r[1] + ': ' + tr(r[2]); if ((r = /^(\d\. )(.+?)( −?\d+)$/.exec(x))) return r[1] + nm(r[2]) + r[3];
    for (i = 0; i < P.length; i++) if ((r = P[i][0].exec(x))) {
      o = {}; P[i][1].forEach(function (k, n) { o[k] = r[n + 1]; }); var v = P[i][2]; if (typeof v !== 'string') v = v[plural && o.d !== undefined ? plural.select(Math.abs(+o.d.replace('−', '-'))) : 'other'] || v.other;
      return m[1] + v.replace(/\{((\w)\d?)\}/g, function (_, k, t) { return fill(t, o[k]); }) + m[3];
    }
    miss[x] = 1; return s;
  }
  // right to left: a minus or plus belongs in front of its number
  function out(s) { var d = tr(s); return lang === 'ar' && d !== s ? d.replace(/(^|[^\d\u200e])([−+-]\d)/g, '$1\u200e$2') : d; }
  function names(s) { return lang === 'en' ? s : list(s); } // a list of names on its own
  function t(s) { return lang === 'en' ? s : s.split('\n').map(out).join('\n'); }
  function text(n) { var o = n.data, d; if (n._tr !== undefined && n._tr === o) return; d = out(o); if (d !== o) { n._en = o; n._tr = d; n.data = d; } }
  function block(e) { // a sentence with bold words: swapped as a whole
    if (e._trH !== undefined && e._trH === e.innerHTML) return true; var txt = false, b = false; for (var c = e.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3 && c.data.trim()) txt = true; if (c.nodeName === 'B') b = true; } if (!txt || !b) return false;
    var h = e.innerHTML, m = /^<b>\d\.<\/b> /.exec(h), k = m ? h.slice(m[0].length) : h; if (!own(B, k)) return false; e._enH = h; e.innerHTML = (m ? m[0] : '') + B[k]; e._trH = e.innerHTML; return true;
  }
  function attrs(e) { A.forEach(function (a) { var v = e.getAttribute && e.getAttribute(a), d; if (!v || (e['_tr' + a] === v)) return; d = out(v); if (d !== v) { e['_en' + a] = v; e['_tr' + a] = d; e.setAttribute(a, d); } }); }
  function keep(e) { return !!(e && e.closest && e.closest('[translate=no]')); }
  function walk(n) { if (n.nodeType === 3) return text(n); if (n.nodeType !== 1 || /^(SCRIPT|STYLE|CANVAS)$/.test(n.nodeName) || n.getAttribute('translate') === 'no') return; attrs(n); if (block(n)) return; for (var c = n.firstChild; c; c = c.nextSibling) walk(c); }
  function undo(n) { if (n.nodeType === 3) { if (n._tr !== undefined && n.data === n._tr) n.data = n._en; delete n._tr; return; } if (n.nodeType !== 1) return; A.forEach(function (a) { if (n['_tr' + a] !== undefined && n.getAttribute(a) === n['_tr' + a]) n.setAttribute(a, n['_en' + a]); delete n['_tr' + a]; }); if (n._trH !== undefined && n.innerHTML === n._trH) { n.innerHTML = n._enH; delete n._trH; return; } for (var c = n.firstChild; c; c = c.nextSibling) undo(c); }
  function seen(L) {
    L.forEach(function (m) {
      if (!m.target.isConnected && m.type !== 'attributes') return; var e = m.type === 'characterData' ? m.target.parentElement : m.target; if (keep(e)) return; if (m.type === 'attributes') return attrs(m.target); if (e && e.nodeName === 'B') e = e.parentElement; if (e && block(e)) return;
      if (m.type === 'characterData') return text(m.target); for (var i = 0; i < m.addedNodes.length; i++) if (m.addedNodes[i].isConnected) walk(m.addedNodes[i]);
    }); mo.takeRecords();
  }
  function flush() { if (mo) { var r = mo.takeRecords(); if (r.length) seen(r); } }
  function set(l) {
    if (l !== 'en' && !PACKS[l]) l = 'en'; if (l === lang) return; if (mo) { flush(); mo.disconnect(); mo = null; undo(document.body); } lang = l; document.documentElement.lang = l === 'zh' ? 'zh-Hans' : l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
    if (l !== 'en') { load(l); walk(document.body); mo = new MutationObserver(seen); mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: A }); }
  }
  // the phone's own language, if it is one of ours
  function own1() { var l = String(navigator.language || '').slice(0, 2).toLowerCase(); return PACKS[l] ? l : 'en'; }
  return { set: set, t: t, names: names, flush: flush, phone: own1, ALL: { en: 'English', de: 'Deutsch', es: 'Español', zh: '简体中文', ar: 'العربية' }, HAS: ['en'].concat(Object.keys(PACKS)), get lang() { return lang; }, miss: miss };
})();
// the way back, at the top left of every page (top right in Arabic)
var BACK_I = '<svg class="bki" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.800 4.800L7.600 12l7.200 7.200"/></svg>';
// a question in the app's own look instead of the browser's grey window. Go on with fn only after a yes
// with a second way out, no and other: that button does other, and a tap next to the question goes back to where you were
function ask(q, yes, fn, no, other) {
  askStyle();
  var o = document.getElementById('ask'); if (o) o.remove(); o = document.createElement('div'); o.id = 'ask'; o.setAttribute('role', 'alertdialog'); o.setAttribute('aria-modal', 'true');
  var m = /^(.*?[?？]) ?(.*)$/.exec(q) || [0, q, ''], d = o.appendChild(document.createElement('div')), add = function (n, t, c, f) { var e = d.appendChild(document.createElement(n)); e.textContent = t; if (c) e.className = c; if (f) e.onclick = f; return e; }, shut = function () { o.remove(); };
  o.setAttribute('translate', 'no'); add('b', m[1]); if (m[2]) add('p', m[2]); add('button', I18N.t(yes), 'y', function () { shut(); fn(); }); add('button', I18N.t(no || 'Cancel'), 'n', function () { shut(); if (other) other(); }).focus({ preventScroll: true }); o.onclick = function (e) { if (e.target === o) shut(); }; document.body.appendChild(o);
}
function askStyle() { if (document.getElementById('askst')) return; var s = document.createElement('style'); s.id = 'askst'; s.textContent = '#ask{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:24px;background:rgba(10,24,28,.5);animation:askb .18s;touch-action:none}#ask>div{width:100%;max-width:330px;background:#fff;color:#27343b;border-radius:26px;padding:22px 18px 16px;text-align:center;animation:asks .26s cubic-bezier(.2,1.3,.4,1)}#ask b{display:block;font:800 23px/1.2 Baloo,Nun,sans-serif}#ask p{margin:6px 4px 0;font:700 16.5px/1.35 Nun,system-ui,sans-serif;color:#5b6a71}#ask button{display:block;width:100%;min-height:52px;margin:14px 0 0;border:0;border-radius:17px;font:800 18.5px/1.2 Nun,system-ui,sans-serif;cursor:pointer;background:#f3ead7;color:#27343b}#ask .y{background:#d62e67;color:#fff;margin-top:18px}#ask .n{margin-top:9px}#ask button:active{transform:scale(.97)}@keyframes askb{from{opacity:0}}@keyframes asks{from{opacity:0;transform:scale(.88)}}@media(prefers-reduced-motion:reduce){#ask,#ask>div{animation:none}}'; document.head.appendChild(s); }
