  // ---------------------------------------------------------------- accounts and private groups (server version only)
  // hct.acct = { url, token, id, g }: this device's secret and the group being played in. hct.grp = that group, hct.grps = all of them
  var SURL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://127.0.0.1:8799' : 'https://hc-games.quiteokay.workers.dev', BASE = '/hartfordcitygames/trial/', WEB = 'https://tinyschemes.com' + BASE;
  var hash = new URLSearchParams(location.hash.slice(1)), query = new URLSearchParams(location.search), inv = readInv(location.href), spotK = hash.get('k') && FAM[hash.get('k')] ? hash.get('k') : '', as = FAM[query.get('as')] ? query.get('as') : '', draft = null, busy = false, devs = '';
  function readInv(s) { var m = /[#&]j=([a-z0-9]{8}-[A-Z0-9]{10})/.exec(s) || /^\s*([a-z0-9]{8}-[A-Z0-9]{10})\s*$/.exec(s); return m ? m[1] : ''; }
  function acct() { return get('acct', null); }
  function grp() { return get('grp', null); }
  function api(p, b) {
    var a = acct(), c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, 12000);
    return fetch(SURL + '/api/' + p, { method: 'POST', headers: a ? { authorization: 'Bearer ' + a.token } : {}, body: JSON.stringify(b || {}), signal: c ? c.signal : undefined }).then(function (r) { return r.json().then(function (j) { clearTimeout(t); if (!r.ok) throw { status: r.status, say: j.error || 'Try again' }; return j; }); }, function () { clearTimeout(t); throw { status: 0, say: 'No connection. Try again.' }; });
  }
  // one thing at a time, and say what went wrong
  function run(fn) { if (busy) return; busy = true; document.querySelectorAll('#ov .btn').forEach(function (e) { e.disabled = true; }); var end = function () { busy = false; document.querySelectorAll('#ov .btn').forEach(function (e) { e.disabled = false; }); }; fn().then(end, function (e) { end(); toast(e && e.say || 'Try again', 4000); }); }
  function enter(g) { var a = acct(); a.g = g; put('acct', a); put('grp', null); again(); }
  function again() { try { history.replaceState(null, '', BASE + (want ? '?t=' + want : '')); } catch (e) {} location.reload(); }
  function account() { if (acct()) return Promise.resolve(); return api('account', { name: draft.name, pet: draft.a }).then(function (r) { put('acct', { url: SURL, token: r.token, id: r.id }); }); }
  function wipe() { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('hct.') === 0 && !/^hct\.(lang|size|col|surf|back|photo|vol|sort|hints|boxes|beta|instSeen|tutDone.*)$/.test(k)) localStorage.removeItem(k); }); } catch (e) {} }

  // names, animals and who is in the group
  function took(r) {
    var g = r.groups.filter(function (x) { return x.id === (acct() || {}).g; })[0]; put('grps', r.groups.map(function (x) { return { id: x.id, name: x.name, n: x.members.length }; }));
    if (!g) { if (r.groups.length) { toast('You’re not in this group any more', 4000); return enter(r.groups[0].id); } var a = acct(); if (a.g) { delete a.g; put('acct', a); put('grp', null); put('me', null); put('bye', 1); return again(); } draft = { name: r.name, a: r.pet }; if (get('bye', 0)) { put('bye', null); toast('You’re not in this group any more', 4500); } if (!sheetId) groupStep(); return; }
    put('grp', g); people(g.members);
  }
  function people(L) {
    var g = grp(); if (!g || !Array.isArray(L)) return; g.members = L; var my = L.filter(function (m) { return m.k === g.k; })[0]; if (my) g.owner = !!my.owner; put('grp', g);
    L.forEach(function (m) { if (!FAM[m.k]) avm[m.k] = m.pet; }); put('avm', avm); if (my) { me = { k: my.k, name: my.name }; if (!FAM[my.k]) me.a = my.pet; put('me', me); }
    drawGroup(); if (view === 'home' && !sheetId) drawHome(); if (sheetId === 'grp') groupSheet();
  }
  function refresh() { var a = acct(); if (!a) return; api('me').then(took, function (e) { if (e.status === 401) { wipe(); again(); } }); }
  function drawGroup() { var g = grp(); $('grpb').classList.toggle('hid', !g); if (g) paint($('grpb'), '<b class="nt">' + esc(g.name) + '</b><span><i>' + g.members.length + '</i> <i>' + (g.members.length === 1 ? 'person' : 'people') + '</i> ›</span>'); }

  // ---- first visit
  function hello() {
    if (spotK && inv) return sheet('hello', '<div style="text-align:center;padding:10px 0 4px">' + av(spotK, 132) + '<h2 style="margin:14px 0 8px">You’re invited!</h2><p>This link is just for you.</p></div><button class="btn" data-a="gjoin">Join the group</button><button class="btn pl" data-a="gdev">I already play on another device</button>', true);
    var a = draft || { name: as ? FAM[as] : any(CUTE), a: any(PETS) }; nameSheet.a = a.a;
    sheet('hello', '<h2 style="text-align:center;margin-top:4px">' + (inv ? 'You’re invited!' : 'Welcome!') + '</h2>' + (as ? '<div style="text-align:center;margin:8px 0 14px">' + av(as, 132) + '</div>' : '<p style="text-align:center">Pick a name and an animal. No email, no password.</p><div class="pets">' + PETS.map(function (p) { return '<button data-a="pet" data-k="' + p + '" class="' + (p === a.a ? 'on' : '') + '" aria-label="' + AI[p][0] + '" aria-pressed="' + (p === a.a) + '">' + av(p) + '</button>'; }).join('') + '</div>') + '<label class="lab" for="gname">Your name</label><input id="gname" maxlength="12" autocomplete="off" value="' + esc(a.name) + '"><button class="btn" data-a="' + (inv ? 'gjoin' : 'gnext') + '">' + (inv ? 'Join the group' : 'Next') + '</button><button class="btn pl" data-a="gdev">I already play on another device</button>', true);
  }
  function keep() { var n = $('gname'); if (n) draft = { name: n.value.trim().slice(0, 12) || any(CUTE), a: nameSheet.a }; else if (!draft) draft = { name: FAM[spotK] || any(CUTE), a: any(PETS) }; }
  function groupStep() { sheet('gnew', (grp() ? head('Your group', 1) : '<h2 style="text-align:center;margin-top:4px">Your group</h2>') + '<p style="text-align:center">Only people you invite can see your tables and play with you.</p><label class="lab" for="gn">Name of the group</label><input id="gn" maxlength="24" autocomplete="off" value="' + (as ? 'Hartford City' : '') + '"><button class="btn" data-a="gmake">Make the group</button><button class="btn pl" data-a="gpaste">I have an invite</button>', !grp()); }
  function pasteStep() { sheet('gpaste', '<h2 style="text-align:center;margin-top:4px">Your invite</h2><p style="text-align:center">Copy the link from the message and paste it here.</p><input id="gp" aria-label="Paste the link" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" style="font-size:17px"><button class="btn" data-a="gjoinp">Join the group</button><button class="btn pl" data-a="gback">Back</button>', true); }
  function devStep() { sheet('gdev', '<h2 style="text-align:center;margin-top:4px">Your other device</h2><p style="text-align:center">There, open Settings and tap Your devices. Type the code it shows.</p><input id="gd" aria-label="Your other device" maxlength="9" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" style="text-transform:uppercase;letter-spacing:.12em"><button class="btn" data-a="gsign">Sign in</button><button class="btn pl" data-a="ghello">Back</button>', true); }
  function signIn(code) { return api('device', { code: code }).then(function (r) { put('acct', { url: SURL, token: r.token, id: r.id }); return api('me'); }).then(function (r) { if (r.groups.length) enter(r.groups[0].id); else took(r); }); }
  function joinGroup(i) { return account().then(function () { return api('join', { invite: i }); }).then(function (r) { enter(r.id); }); }

  // ---- the group
  function groupSheet() {
    var g = grp(); if (!g) return; var a = acct(), rest = get('grps', []).filter(function (x) { return x.id !== a.g; }), free = g.owner && FAM[g.k] ? Object.keys(FAM).filter(function (k) { return !g.members.some(function (m) { return m.k === k; }); }) : [];
    sheet('grp', '<div class="top"><h2 class="nt">' + esc(g.name) + '</h2><button class="dnb" data-a="close">Done</button></div>' + g.members.map(function (m) { return '<div class="seat">' + av(m.k, 50) + '<div class="nm"><span class="nt">' + esc(m.name) + '</span>' + (m.k === g.k || m.owner ? '<small>' + (m.k === g.k ? 'You' : 'Made this group') + '</small>' : '') + '</div>' + (g.owner && m.k !== g.k ? '<button class="x" data-a="gkick" data-k="' + esc(m.k) + '" aria-label="Remove">✕</button>' : '') + '</div>'; }).join('') +
      '<button class="btn" data-a="ginv">Invite someone</button>' + (free.length ? '<p class="gh">Not here yet</p>' + free.map(function (k) { return '<div class="seat">' + av(k, 50) + '<div class="nm">' + FAM[k] + '</div><button class="btn sm sec" data-a="gspot" data-k="' + k + '">Send link</button></div>'; }).join('') : '') +
      '<div style="height:14px"></div>' + rest.map(function (x) { return '<button class="row" data-a="gswitch" data-k="' + esc(x.id) + '"><span class="nt">' + esc(x.name) + '</span><em>›</em></button>'; }).join('') + '<button class="row" data-a="gadd"><span>New group or invite</span><em>›</em></button>' + (g.owner ? '<button class="row" data-a="gfresh"><span>Make a new invite link<small>The old link stops working</small></span></button>' : '') + '<button class="row" data-a="gleave"><span>Leave the group</span></button>');
  }
  function send(x) { if (navigator.share) navigator.share({ text: x }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(x).then(function () { toast('Copied. Paste it into a message.'); }); }
  function groupInvite() { var g = grp(); send(I18N.t('Play Golf and Shanghai with me in my group “{g}”:').replace('{g}', g.name) + '\n\n' + WEB + '#j=' + g.invite); }
  // the link is fetched before the share window opens, which has to follow a tap on an iPhone: ask, then tap once more if the browser insists
  function spotInvite(k) { run(function () { return api('claim', { g: acct().g, k: k, name: FAM[k] }).then(function (r) { var x = I18N.t('{n}, this is your own link to HC Games. It works once:').replace('{n}', FAM[k]) + '\n\n' + WEB + '#j=' + r.invite + '&k=' + k; if (!navigator.share) return send(x); return navigator.share({ text: x }).catch(function (e) { if (e && e.name === 'NotAllowedError') { spotInvite.x = x; sheet('gsend', head(FAM[k], 1) + '<div style="text-align:center">' + av(k, 110) + '</div><button class="btn" data-a="gsend">Send link</button>'); } }); }); }); }
  function devices() { devs = ''; var show = function () { sheet('devs', head('Your devices') + '<p>On the other device, open the game, tap “I already play on another device” and type this code:</p><div class="nt" style="font:800 40px/1.2 Baloo;letter-spacing:.08em;text-align:center;margin:6px 0 10px">' + (devs || '…') + '</div><p style="text-align:center;color:var(--mut)">It works once, for 10 minutes.</p><p>Open the game here:<br><b class="nt url">' + WEB.replace('https://', '') + '</b></p><button class="btn sec" data-a="gout">Sign out my other devices</button><button class="btn pl" data-a="gdel">Delete my account</button>'); }; show(); api('code').then(function (r) { devs = r.code.slice(0, 4) + ' ' + r.code.slice(4); if (sheetId === 'devs') show(); }, function (e) { toast(e.say, 4000); }); }
  // an iPhone's Home Screen app starts empty: while the install steps are open, the address carries a sign-in code
  function carryDev(on) { if (SA || ANDR || !acct()) return; var m = document.querySelector('link[rel=manifest]'); if (on && m) m.remove(); if (!on) { carryDev.on = 0; try { history.replaceState(null, '', BASE); } catch (e) {} return; } carryDev.on = 1; api('code').then(function (r) { if (carryDev.on) try { history.replaceState(null, '', BASE + '?d=' + r.code); } catch (e) {} }, function () {}); }

  var GA = {
    ghello: hello, gnext: function () { keep(); groupStep(); }, gjoin: function () { keep(); run(function () { return joinGroup(inv); }); }, gdev: function () { if ($('gname')) keep(); devStep(); }, gpaste: pasteStep, gback: groupStep,
    gsign: function () { var c = $('gd').value; if (c.trim()) run(function () { return signIn(c); }); }, gjoinp: function () { var i = readInv($('gp').value); if (!i) return toast('That doesn’t look like an invite link', 3500); run(function () { return joinGroup(i); }); },
    gmake: function () { var n = $('gn').value.trim() || I18N.t('Your group'); run(function () { return account().then(function () { return api('group', { name: n, k: as || undefined }); }).then(function (r) { enter(r.id); }); }); },
    grp: groupSheet, ginv: groupInvite, gspot: function (b) { spotInvite(b.dataset.k); }, gsend: function () { send(spotInvite.x); closeSheet(); }, gadd: function () { draft = { name: me.name, a: me.a }; groupStep(); }, gswitch: function (b) { enter(b.dataset.k); }, gdevs: devices,
    gfresh: function () { run(function () { return api('invite', { g: acct().g }).then(function (r) { var g = grp(); g.invite = r.invite; put('grp', g); toast('New link made. The old one no longer works.', 4000); }); }); },
    gkick: function (b) { var m = grp().members.filter(function (x) { return x.k === b.dataset.k; })[0]; if (m && confirm(I18N.t('Remove {n} from the group?').replace('{n}', m.name))) run(function () { return api('leave', { g: acct().g, k: m.k }).then(refresh); }); },
    gleave: function () { if (confirm(I18N.t('Leave this group? Your wins here will be deleted.'))) run(function () { return api('leave', { g: acct().g }).then(refresh); }); },
    gout: function () { if (confirm(I18N.t('Sign out all your other devices?'))) run(function () { return api('signout').then(function () { toast('Your other devices are signed out', 3500); }); }); },
    gdel: function () { if (confirm(I18N.t('Delete your account? You leave all groups and your wins are deleted. This can’t be undone.'))) run(function () { return api('delete').then(function () { wipe(); again(); }); }); }
  };
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b && !b.disabled && Object.prototype.hasOwnProperty.call(GA, b.dataset.a)) GA[b.dataset.a](b); });
  Net.onPeople(people); Net.onOut(refresh); document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') refresh(); });

  // the family's win history from the version they play now. Only read, nothing is ever written there
  function oldWins() { if (!FAM[me.k]) return; try { var o = JSON.parse(localStorage.getItem('golf.ledger') || 'null'); if (o) takeLed(o, ''); } catch (e) {} OldNet.on('wins/+', function (o) { takeLed(o, 'wins/' + me.k); }); OldNet.start(); }
  function groupStart() {
    var a = acct(), d = query.get('d'); drawGroup();
    if (!a) { if (d) { signIn(d).catch(function (e) { devStep(); toast(e.status === 404 ? 'That code is too old. Get a new one on your other device.' : e.say, 6000); }); return; } return hello(); }
    if (inv && a.g !== inv.slice(0, 8)) { if (a.g && get('grps', []).some(function (g) { return g.id === inv.slice(0, 8); })) return enter(inv.slice(0, 8)); draft = { name: me.name, a: me.a }; sheet('hello', '<h2 style="text-align:center;margin-top:4px">You’re invited!</h2><button class="btn" data-a="gjoin">Join the group</button>' + (a.g ? '<button class="btn pl" data-a="close">Back</button>' : ''), !a.g); return; }
    refresh(); if (!a.g) return; if (inv || as) try { history.replaceState(null, '', BASE); } catch (e) {} setTimeout(oldWins, 2500); first();
  }

