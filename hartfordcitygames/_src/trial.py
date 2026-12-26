# The server version of the app, from the same source: /hartfordcitygames/trial/. Own storage (hct.), so it can't touch the family's version.
import json,os
TV='0.34'
P=[ # (old, new, how often)
("function get(k, d) { try { var v = localStorage.getItem('golf.' + k);","function sk(k) { var a = null; if (/^(g\\.|ledger$|hidden$)/.test(k)) try { a = JSON.parse(localStorage.getItem('hct.acct') || 'null'); } catch (e) {} return 'hct.' + (a && a.g ? a.g + '.' : '') + k; }\n  function get(k, d) { try { var v = localStorage.getItem(sk(k));",1),
("localStorage.removeItem('golf.' + k); else localStorage.setItem('golf.' + k,","localStorage.removeItem(sk(k)); else localStorage.setItem(sk(k),",1),
("var a = []; try { for (var i = 0; i < localStorage.length","var a = [], pre = sk('g.'); try { for (var i = 0; i < localStorage.length",1),
("if (k.indexOf('golf.g.') === 0) { var o = get(k.slice(5), null);","if (k.indexOf(pre) === 0) { var o = get('g.' + k.slice(pre.length), null);",1),
("get('me', null) || guest()","get('me', null) || { k: 'p-none', name: '', a: 'dog' }",1),
("if (/^g-/.test(k) && k !== me.k","if (/^[gp]-/.test(k) && k !== me.k",1),
("function shareLed() { if (!FAM[me && me.k]) return;","function shareLed() {",1),
("if (FAM[me.k]) Object.keys(tables)","Object.keys(tables)",1),
("FAM[me.k] ? 'Family sees your table when they open the app. Or send them an invite.' : 'Send an invite, or tell them this code.'","'Your group sees your table when they open the app. Or send them an invite.'",1),
("https://tinyschemes.com/hartfordcitygames/?t=' + room()","' + WEB + '#j=' + grp().invite + '&t=' + room()",1),
("me.name = n; me.a = nameSheet.a; put('me', me); closeSheet();","me.name = n; me.a = nameSheet.a; put('me', me); closeSheet(); api('rename', { name: n, pet: me.a }).then(refresh, function (e) { toast(e.say, 4000); });",1),
("function carry(on) { if (FAM[me.k] || SA || ANDR) return;","function carry(on) { return carryDev(on); if (SA) return;",1),
("(FAM[me.k] ? '' : '&p=' + encodeURIComponent(me.k + '.' + me.name) + (me.a ? '&a=' + me.a : ''))); }, 400)","location.hash); }, 400)",1),
("'/hartfordcitygames/version.json?t='","'/hartfordcitygames/trial/version.json?t='",1),
("exec(new URLSearchParams(location.search).get('t') || '')","exec(new URLSearchParams(location.search).get('t') || new URLSearchParams(location.hash.slice(1)).get('t') || '')",1),
("want = ''; try { history.replaceState(null, '', '/hartfordcitygames/');","want = ''; try { history.replaceState(null, '', BASE);",1),
("if (!LINK && !get('picked', 0)) return nameSheet(true);","",1),
("if (want && get('picked', 0)) return join(want);","if (want) return join(want);",1),
("boot2(); if (LINK === 'mom' && !SA && !get('gift', 0)) gift(); else first();","boot2(); groupStart();",1),
("(SA ? '' : '<button class=\"row\" data-a=\"inst\">","'<button class=\"row\" data-a=\"gdevs\"><span>Your devices<small>Play on your phone and computer</small></span><em>›</em></button>' + (SA ? '' : '<button class=\"row\" data-a=\"inst\">",1),
("paint($('hello'), av(me.k, 40)","$('hello').style.visibility = me.name ? '' : 'hidden'; paint($('hello'), av(me.k, 40)",1),
("  // ---------------------------------------------------------------- start\n","@@GROUP@@  // ---------------------------------------------------------------- start\n",1),
]
H=[('<div class="hi" id="hello"></div>','<div class="hi" id="hello"></div><button id="grpb" class="hid" data-a="grp"></button>',1),('apple-mobile-web-app-title" content="HC Games"','apple-mobile-web-app-title" content="HC Trial"',1)]
CSS="\n#hello+#grpb{margin-left:auto;margin-right:auto;width:fit-content}#grpb{display:flex;align-items:center;gap:10px;min-height:44px;margin-top:10px;padding:4px 18px;border-radius:22px;background:rgba(255,255,255,.16);color:#fff;font-size:calc(16px*var(--f));font-weight:800;max-width:100%}#grpb b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#grpb span{opacity:.85;white-space:nowrap}#grpb i{font-style:normal}#grpb.hid{display:none}#sh-hello div>.av,#sh-gsend div>.av{display:block;margin:0 auto}.url{font-size:calc(15px*var(--f));overflow-wrap:anywhere}.gh{font-weight:800;color:var(--mut);margin:18px 0 2px!important}.sheet .seat .btn.sm{margin:0;width:auto;flex:none}\n"
def sub(s,L):
    for a,b,n in L:
        assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
    return s
def build(R,strip,app,ART,g,p,O):
    app=sub(app,P).replace('@@GROUP@@',R('group.js')).replace('__VER__',TV).replace('__ART__',ART)
    js=strip(R('engine.js'),'Golf')+strip(R('shanghai.js'),'Shanghai')+sub(R('net.js'),[('var Net = (','var OldNet = (',1)])+R('net2.js').replace("'golf.acct'","'hct.acct'")+R('i18n.js')+R('group-de.js')+app
    T='Hartford City Games, trial'; base='/hartfordcitygames/trial/'; d=O+'/trial/'; os.makedirs(d); h=sub(R('index.html'),H)
    for a,b in (('__VER__',TV),('__TITLE__',T),('__DESC__','Card games for family and friends: Golf and Shanghai.'),('__MAN__',base+'app.webmanifest'),('__CSS__',R('style.css')+CSS),('__ART__',ART),('__GEAR__',g),('__PAUSE__',p),('__ME__','null'),('__JS__',js)): h=h.replace(a,b)
    open(d+'index.html','w').write(h); json.dump({'version':TV},open(d+'version.json','w')); i='/hartfordcitygames/img/icon-%d.png?v='+ART
    json.dump({'name':T,'short_name':'HC Trial','id':base,'start_url':base,'scope':base,'display':'standalone','background_color':'#2b7d50','theme_color':'#2b7d50','icons':[{'src':i%n,'sizes':'%dx%d'%(n,n),'type':'image/png'} for n in (192,512)]},open(d+'app.webmanifest','w'))
