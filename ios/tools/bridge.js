// Runs in the games' pages before their own scripts. It connects them to the app: Games.swift gets what post() sends, and calls IOSAPP.go(),
// which the games provide (hartfordcitygames/_src/src/app.js, at the end). The games themselves are in ios/_web, nothing is loaded from a website.
(function () {
  if (window.IOSAPP) return;
  var top = window === window.top, main = top ? null : window.parent.IOSAPP;
  function post(o) { try { window.webkit.messageHandlers.tiny.postMessage(o); } catch (e) {} }
  function set(o, k, v) { try { Object.defineProperty(o, k, { value: v, configurable: true, writable: true }); } catch (e) {} }
  window.IOSAPP = main || { platform: 'ios', version: '__V__', srv: '__SRV__', lang: '__LANG__', post: post, tell: function () {}, go: null, local: null };

  // the share sheet, and a little buzz
  set(navigator, 'share', function (d) { if (!d || (d.text == null && d.url == null)) return Promise.reject(new TypeError('Nothing to share')); post({ t: 'share', text: [d.text, d.url].filter(Boolean).join('\n').replace('Already have TinySchemes on your Home Screen?', 'Already have TinySchemes?').replace('Don’t have the web app yet?', 'Don’t have it yet?') }); return Promise.resolve(); });
  set(navigator, 'canShare', function (d) { return !!d && !(d.files && d.files.length); });
  set(navigator, 'vibrate', function () { post({ t: 'buzz' }); return true; });

  // Saved games and the player live in the page's storage. The app keeps a copy, in case iOS ever tidies that away
  try {
    var P = Storage.prototype, put = P.setItem, del = P.removeItem, all = P.clear, L = window.localStorage;
    if (top) post({ t: 'boot', empty: L.getItem('golf.me') === null });
    P.setItem = function (k, v) { put.call(this, k, v); if (this === L) post({ t: 'keep', k: String(k), v: String(v) }); };
    P.removeItem = function (k) { del.call(this, k); if (this === L) post({ t: 'keep', k: String(k) }); };
    P.clear = function () { all.call(this); if (this === L) post({ t: 'forget' }); };
  } catch (e) { if (top) post({ t: 'boot', empty: false }); }
  addEventListener('error', function (e) { post({ t: 'log', m: String(e.message) + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno }); });
})();
