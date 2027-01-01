// Runs in the games' pages right before the iPhone app's bridge.js (ios/tools), which then works here too: this gives it somewhere to send its messages.
// Android's own copy of what is saved stays in the web view, so the app needs no second one ("keep", "boot" and "forget" are for iOS).
(function () {
  if (window.webkit && window.webkit.messageHandlers) return;
  var not = { keep: 1, boot: 1, forget: 1 };
  window.webkit = { messageHandlers: { tiny: { postMessage: function (o) { if (!not[o.t]) TinyAndroid.postMessage(JSON.stringify(o)); } } } };

  // iOS stops a page when the app goes away. Android doesn't: its sounds would go on
  var all = [], Real = window.AudioContext;
  if (Real) window.AudioContext = window.webkitAudioContext = class extends Real { constructor(o) { super(o); all.push(this); } };
  document.addEventListener('visibilitychange', function () { all.forEach(function (c) { if (c.state === 'closed') return; try { if (document.hidden) c.suspend(); else c.resume(); } catch (e) {} }); });

  // Android's Back: first it answers a question with no, or closes a window inside the game. 'no' means there was nothing like that, and the app goes home
  if (window === window.top) window.tinyBack = function () {
    var d = document, f = d.querySelector('#tram:not(.hid) iframe'), in_ = null, see = function (e) { return !!e && !e.disabled && e.getClientRects().length > 0; }, q = d.getElementById('ask'), x;
    if (q) { q.click(); return 'yes'; }
    try { in_ = f && f.contentDocument; } catch (e) {}
    if (in_) { x = in_.querySelector('#ask .n'); if (see(x)) { x.click(); return 'yes'; } return 'no'; }
    x = d.querySelector('#ov:not(.hid):not(.top1) [data-a=close]'); if (x) { x.click(); return 'yes'; }
    return 'no';
  };
})();
