// TinySchemes Android app: runs in tinyschemes.com pages before the page's own scripts.
// It gives the games' existing web calls (navigator.share, navigator.vibrate) to the phone,
// and tells the site it is running as an installed app. The games themselves are unchanged.
(function () {
  if (window.__tinyNative) return;
  window.__tinyNative = true;

  function post(msg) {
    try { window.TinyNative.postMessage(JSON.stringify(msg)); } catch (e) {}
  }
  function define(obj, name, value) {
    try { Object.defineProperty(obj, name, { value: value, configurable: true, writable: true }); } catch (e) { try { obj[name] = value; } catch (e2) {} }
  }
  function str(v) { return v == null ? undefined : String(v); }

  // So the site (now or later) can tell it is inside the app.
  define(window, 'TinySchemesApp', { platform: 'android' });

  // Share: Android's WebView has no navigator.share, so the games would fall back to copying.
  // Here it opens the phone's share sheet (Messages, WhatsApp, mail...).
  define(navigator, 'share', function (data) {
    if (!data || (data.text == null && data.url == null && data.title == null)) {
      return Promise.reject(new TypeError('Nothing to share'));
    }
    if (data.files && data.files.length) {
      return Promise.reject(new DOMException('Sharing files is not supported', 'NotAllowedError'));
    }
    post({ t: 'share', title: str(data.title), text: str(data.text), url: str(data.url) });
    return Promise.resolve();
  });
  define(navigator, 'canShare', function (data) {
    return !!data && !(data.files && data.files.length) && (data.text != null || data.url != null || data.title != null);
  });

  // Vibration: same rules as the web (a number, or a list of on/off times in milliseconds).
  define(navigator, 'vibrate', function (pattern) {
    var list = Array.isArray(pattern) ? pattern : [pattern];
    var out = [];
    for (var i = 0; i < list.length && i < 32; i++) {
      var n = Math.floor(Number(list[i]));
      out.push(isFinite(n) && n > 0 ? Math.min(n, 10000) : 0);
    }
    post({ t: 'vibrate', p: out });
    return true;
  });

  // Installed app: "(display-mode: standalone)" is true, so the site hides "Add to Home Screen".
  if (window.matchMedia) {
    var realMatch = window.matchMedia.bind(window);
    var modeQuery = /^\s*\(?\s*display-mode\s*:\s*([a-z-]+)\s*\)?\s*$/i;
    define(window, 'matchMedia', function (query) {
      var m = modeQuery.exec(String(query));
      if (!m) return realMatch(query);
      var noop = function () {};
      return {
        matches: m[1].toLowerCase() === 'standalone',
        media: String(query),
        onchange: null,
        addListener: noop,
        removeListener: noop,
        addEventListener: noop,
        removeEventListener: noop,
        dispatchEvent: function () { return false; }
      };
    });
  }

  // The colour behind the status bar follows the page's theme-color (cream at home, the table's colour in a game).
  var lastTheme = null;
  function sendTheme() {
    var meta = document.querySelector('meta[name="theme-color"]');
    var c = meta && meta.getAttribute('content');
    if (c && c !== lastTheme) { lastTheme = c; post({ t: 'theme', c: c }); }
  }
  function watchTheme() {
    sendTheme();
    if (window.MutationObserver && document.head) {
      new MutationObserver(sendTheme).observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ['content'] });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchTheme);
  else watchTheme();

  // The phone's back button: close an open sheet the same way a tap outside it does.
  // Returns 'closed' when it closed one; otherwise the app goes back a page or to the background.
  window.__tinyBack = function () {
    var ov = document.getElementById('ov');
    if (!ov || ov.classList.contains('hid') || !ov.firstChild) return 'none';
    ov.click();
    return ov.classList.contains('hid') ? 'closed' : 'locked';
  };
})();
