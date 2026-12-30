// Runs in every page of the games before their own code. The games use normal web features (share, vibrate);
// here they are connected to the real ones on the iPhone, so the games need no special version for the app.
enum Bridge {
    static let script = #"""
    (function () {
      'use strict';
      function post(m) { try { window.webkit.messageHandlers.app.postMessage(m); } catch (e) {} }
      function set(name, value) { try { Object.defineProperty(navigator, name, { configurable: true, value: value }); } catch (e) {} }
      // Same layout as from the Home Screen, and no tips for installing
      try { Object.defineProperty(navigator, 'standalone', { configurable: true, get: function () { return true; } }); } catch (e) {}
      set('share', function (d) {
        d = d || {}; post({ kind: 'share', text: [d.text, d.url].filter(Boolean).join(' ') }); return Promise.resolve();
      });
      set('vibrate', function (p) {
        var ms = [].concat(p).reduce(function (a, b) { return Math.max(a, +b || 0); }, 0);
        if (ms > 0) post({ kind: 'haptic', strength: ms >= 100 ? 'heavy' : 'medium' }); return true;
      });
      document.addEventListener('click', function (e) {
        var b = e.target && e.target.closest && e.target.closest('button, a, [data-a], [role=button]');
        if (b && !b.disabled) post({ kind: 'haptic', strength: 'tap' });
      }, true);
    })();
    """#
}
