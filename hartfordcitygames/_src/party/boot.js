addEventListener('resize', function () { if (G && G.resize && st !== 'lobby') G.resize(); });
if (TR.g && Games[TR.g]) { $('ttl').textContent = Games[TR.g].name; panel(); connect(); }
/*T*/window.__q = { get S() { return S; }, get st() { return st; }, get N() { return N; }, get G() { return G; }, get ME() { return ME; }, clock: clock, send: send, dbg: function () { return G.dbg(); } };/*ET*/
