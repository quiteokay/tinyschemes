# The public app at tinyschemes.com. Run by build.py, after the family's app. Same code with window.TINY set: other name, other texts (texts.json), no family pictures, only our own server.
# Pictures, sounds and fonts are shared with /hartfordcitygames/. draw.py makes the artwork.
TXT=json.load(open('public/texts.json',encoding='utf-8')); used=set()
def pub(s):
    for t in TXT:
        if t['old'] and t['old'] in s: used.add(t['old']); s=s.replace(t['old'],t['new'])
    for a,b in (('https://tinyschemes.com/hartfordcitygames/?t=','https://tinyschemes.com/?t='),("/hartfordcitygames/' + (g ?","/app/' + (g ?"),('/hartfordcitygames/version.json','/app/version.json'),('/hartfordcitygames/privacy/','/app/privacy/'),('/hartfordcitygames/img/icon-','/app/icon-'),("'/hartfordcitygames/sw.js', { scope: '/hartfordcitygames/' }","'/sw.js', { scope: '/' }"),('/hartfordcitygames/?p=','/?p='),("'/hartfordcitygames/'","'/'"),('href="/hartfordcitygames/"','href="/"'),('/hartfordcitygames/img/tile-golf.webp','/app/tiles/golf.webp'),('/hartfordcitygames/img/tile-shanghai.webp','/app/tiles/shanghai.webp'),('/hartfordcitygames/tram/tile.webp','/app/tiles/tram.webp'),('/hartfordcitygames/party/tiles/','/app/tiles/'),
        ('img/back-family.webp','img/back-tiny.webp'),("'gma'","'tiny'"),("'gpa'","'schemer'"),("name: 'Grandma'","name: 'Tiny'"),("name: 'Grandpa'","name: 'Schemer'"),('Hartford City Games','TinySchemes'),('HC Games','TinySchemes')): s=s.replace(a,b)
    return s
# The languages besides English, see CLAUDE.md. Paused since v0.74 (Dec 31, 2026): langs.json is empty, the translations stay in src/lang, texts.json, pages.py and privacy.html. ALL_LANGS=yes with --dev builds a page with all of them, to look at
ON=['de','es','zh','ar'] if DEV and os.environ.get('ALL_LANGS') else json.load(open('public/langs.json'))
packs={l:json.load(open('src/lang/%s.json'%l,encoding='utf-8')) for l in ON}
for l,J in packs.items():
    for t in TXT:
        hit=[k for k in J if t['old'] and t['old'] in k]; assert hit or not t['old'],t['old']
        for k in hit: # a text of its own, or part of a longer one that keeps the rest of its translation
            v=J.pop(k); own=k==t['old']; n=k.replace(t['old'],t['new'])
            J[n]=t[l] if own else {'A':{'de':'Ein Paar! Diese Spalte zählt jetzt 0. ','es':'¡Un par! Esa columna ahora vale 0. ','zh':'一对！这一列现在算 0 分。','ar':'زوج! هالعمود صار 0. '},'G':{'de':'Spiele mit einer Person gegen Computer. Weniger Punkte sind besser. Die Zahlen werden zwischen euren Handys abgeglichen.','es':'Partidas de una persona con la computadora. Menos puntos es mejor. Los totales se comparten entre sus teléfonos.','zh':'一个人和电脑玩的游戏。分数越低越好。总数会在你们的手机之间同步。','ar':'لعبات شخص واحد مع الكمبيوتر. النقاط الأقل أحسن. المجموع مشترك بين موبايلاتكم.'}}[k[0]][l]+(t[l] if k.startswith('A pair') else '')
        if not t['old']: J[t['new']]=t[l]
    for k in [k for k in J if re.search(r'Mom|Heidi|Hartford|HC Games|Grand(ma|pa)$|Beta games|still working',k)]:
        v=J.pop(k)
        if re.search('Hartford|HC Games',k): J[pub(k)]=pub(v)
        elif k in ('Grandma','Grandpa'): J[k]=v # a family table can have them
# the present for Mom isn't part of it
APP=js[js.index(';\n',js.index('var PACKS=window.PACKS=')):]; a0=APP.index('  function gift() {'); a1=APP.index('  function unwrap() {'); APP=APP[:a0]+'  function gift() {}\n  function unwrap() {}\n'+APP[APP.index('\n',a1)+1:]
APP,n1=re.subn(r"var BACKS = \{ family:.*?\}; if \(PUB\) BACKS = ",'var BACKS = ',APP); APP,n2=re.subn(r"11: \['satia'.*?\] \}; if \(PUB\) \{","}; if (PUB) {",APP); assert n1==n2==1
i=js.index('var PACKS=window.PACKS='); e=js.index(';\n',i)
J2=pub(js[:i])+'var PACKS=window.PACKS='+json.dumps(packs,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+pub(APP)
A='dist/app'; os.makedirs(A)
for f in ('icon-180.png','icon-192.png','icon-512.png','icon-mask.png','preview.jpg','ant.svg'): shutil.copy('public/'+f,A+'/'+f)
shutil.copy('public/tile-xw.webp',A+'/tile-xw.webp') # pages opened before 0.46 still ask for it
for d in ('ants','tiles'): shutil.copytree('public/'+d,A+'/'+d)
PV=hashlib.md5(b''.join(open(f,'rb').read() for f in sorted(glob.glob(A+'/**/*.*',recursive=True)))).hexdigest()[:8]
h=R('index.html'); sub=lambda a,b:(h.count(a)==1 or sys.exit('public/build.py: not found once: '+a[:60])) and h.replace(a,b)
svgf=lambda f,c:re.sub('<svg ','<svg class="%s" aria-hidden="true" '%c,open('public/'+f).read(),count=1)
h=sub('<h1 class="two">Hartford<br>City Games</h1>','<h1 class="brand" aria-label="TinySchemes">'+svgf('ant.svg','bant')+svgf('logo.svg','blog')+'</h1><p class="tag">Making giant distances a little tinier.</p>'); h=sub('<div class="hi" id="hello"></div>','<button class="hi hid" id="hello" data-a="name"></button>')
h=sub('<div id="home" class="scr">','<div id="home" class="scr" data-tab="home">')
h=sub('\n </div></div>\n <div id="lobby"','\n </div><nav id="tabs"><button data-a="tab" data-k="home" class="on" aria-current="page"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3.500 11.500L12 4L20.500 11.500V20H14.500V14.500H9.500V20H3.500Z"/></svg>Home</button><button data-a="tab" data-k="play"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.500"/><g fill="currentColor" stroke="none"><circle cx="8.800" cy="8.800" r="1.700"/><circle cx="15.200" cy="15.200" r="1.700"/><circle cx="12" cy="12" r="1.700"/></g></svg>Play</button><button data-a="tab" data-k="friends"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><circle cx="8.500" cy="8" r="3.700"/><path d="M2 20C2 12.500 15 12.500 15 20"/><path d="M15 4.700A3.500 3.500 0 0 1 15.500 11.300M18 14.200Q22 15.500 22 20"/></svg>Friends</button></nav></div>\n <div id="lobby"')
h=sub('<div class="panel" id="winp">','<div id="frp"><h2>Friends</h2><div class="panel" id="palp"><div id="pals"></div></div><div id="grpp" class="hid"><h2 class="gh">Groups</h2><div class="panel"><div id="grps"></div></div></div><div id="palno">'+svgf('pair.svg','far')+'<p>Play with someone, and you find them here again.</p><button class="btn" data-a="withf">Play with a friend</button></div></div><div class="panel" id="winp">')
h=sub('<body>','<body class="tiny">'); h=sub('content="#2b7d50"','content="#fbf1dd"')
# playing together comes first: the code of a friend's table, right under the name
h=sub('<div id="cards"></div>','<div id="say"></div><div id="start" class="hid"></div><div id="cards"></div><div class="panel hid" id="ratec"></div><div class="panel" id="joinp"><h2>Join with a code</h2><p>Got 4 letters from someone? Type them here.</p><div><input id="hcode" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABCD" aria-label="Join with a code" enterkeyhint="go"><button class="btn" data-a="hgo">Join</button></div></div><div id="newg"><div class="rh"><h2>New to you</h2><button data-a="tab" data-k="play">All games ›</button></div><div id="newr" class="grow"></div></div>')
h=sub('<button class="btn pl" data-a="codeb" style="color:#fff;margin:-4px 0 12px">Join with a code</button>','')
h=sub('<button class="btn sec" id="instb" data-a="inst">Add to my Home Screen</button>','<button class="btn sec" id="instb" data-a="inst">Add to my Home Screen</button><div id="foot">'+svgf('pair.svg','far')+'<p>Keep in touch. Keep it fun.</p></div>')
h=sub('__GEAR__</button><h1 style="font-size:44px" id="lname"></h1>','__GEAR__</button><img id="lant" alt=""><h1 id="lname"></h1>')
# all games in three rows to swipe through
m=re.search(r'<div class="tiles">(.*?)</div><div id="betat" class="hid"><h2>Beta games</h2><div>(.*?)</div></div>',h); tl={re.search(r'data-g="(\w+)"',t).group(1) if 'data-g' in t else 'tram':re.sub(r'class="tile( beta)?( pub| wd)?"','class="tile beta"',t) for t in re.findall(r'<button.*?</button>',m.group(1)+m.group(2))}
ROWS=[('On the same team','lid hatch splash moth cake flap xw'),('Cards and board games','heist golf go shanghai crawl nertz sol lane'),('Party games','crumb doodle tram cafe spot stack says')]
assert sorted(' '.join(r[1] for r in ROWS).split())==sorted(tl),'public/build.py: every game belongs in one row'
NUM='<div id="filt"><h2>How many are playing?</h2><div class="nums" translate="no">'+''.join('<button data-a="many" data-k="%d" aria-pressed="false">%d</button>'%(n,n) for n in range(1,9))+'</div><button data-a="slow" class="slow" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M12 7.500V12.500L15 14.500" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></svg><span>Take your time<small>These games wait for you, even for days</small></span></button></div>'
h=h.replace(m.group(0),NUM+'<div id="betat">'+''.join('<h2>%s</h2><div class="grow">%s</div>'%(n,''.join(tl[g] for g in r.split())) for n,r in ROWS)+'</div>')
h=sub('https://tinyschemes.com/hartfordcitygames/img/preview.jpg','https://tinyschemes.com/app/preview.jpg?v='+PV)
h=sub('<meta property="og:type" content="website">','<meta property="og:type" content="website"><meta property="og:url" content="https://tinyschemes.com/"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">')
h=sub('class="av" alt="" src="/hartfordcitygames/img/av-gma.webp','class="av" alt="" src="/hartfordcitygames/img/av-tiny.webp'); h=sub('/hartfordcitygames/img/av-gpa.webp','/hartfordcitygames/img/av-schemer.webp'); h=sub('+ Grandma<','+ Tiny<'); h=sub('+ Grandpa<','+ Schemer<'); h=sub('/hartfordcitygames/img/av-dog.webp','/hartfordcitygames/img/av-lucky.webp'); h=sub('+ Animal<','+ Ant<')
h=sub('window.GOLF_ME=__ME__;','window.TINY=1;window.GOLF_ME=null;')
h=re.sub(r'(/hartfordcitygames/img/icon-\d+\.png\?v=)__ART__',lambda q:q.group(1)+PV,h); h=pub(h).replace('__PV__',PV)
for a,b in (('__VER__',V),('__TITLE__','TinySchemes'),('__DESC__','Making giant distances a little tinier. Little games to play with friends and family, wherever they are. No download, no sign-up.'),('__MAN__','/app.webmanifest'),('__CSS__',pub(R('style.css'))+open('public/style.css').read()),('__ART__',ART),('__GEAR__',g),('__PAUSE__',p),('__BACK__',bk),('__JS__',J2)): h=h.replace(a,b)
open('dist/index.html','w').write(h)
json.dump({'name':'TinySchemes','short_name':'TinySchemes','id':'/','start_url':'/','scope':'/','display':'standalone','background_color':'#fbf1dd','theme_color':'#fbf1dd','icons':[{'src':'/app/icon-%d.png?v=%s'%(n,PV),'sizes':'%dx%d'%(n,n),'type':'image/png'} for n in (192,512)]+[{'src':'/app/icon-mask.png?v='+PV,'sizes':'512x512','type':'image/png','purpose':'maskable'}]},open('dist/app.webmanifest','w'))
json.dump({'version':V},open(A+'/version.json','w'))
# the other games, as built above
for d in ('party','tram'):
    os.makedirs(A+'/'+d); s=pub(open(O+'/%s/index.html'%d,encoding='utf-8').read()).replace(':root{--bg:#2b7d50','html{--bg:#17707a'); assert s.count('<script>')>=1; s=s.replace('</head>','<meta name="ver" content="'+V+'"><style>'+open('public/games.css').read()+'</style>\n</head>',1).replace('<body>','<body class="tiny">',1); open(A+'/%s/index.html'%d,'w',encoding='utf-8').write(s.replace('<script>','<script>window.TINY=1;</script>\n<script>',1))
# what we store: the same page without the part about family links, plus a line about open tables
os.makedirs(A+'/privacy'); s=pub(open('src/pages/privacy.html',encoding='utf-8').read()); P2=re.split(r'(?=<h2>)',s); FL=[x for x in P2 if re.search('Family links|Familien-Links|Enlaces de la familia|家庭链接|روابط العيلة',x)]; assert len(FL)==5,len(FL) # the page has all languages until pages.py keeps the ones in ON
s=''.join(x for x in P2 if x not in FL)
SEE=['People you have played with can see your open tables, with the names and pictures of the players, and join them. Everyone else needs your invite or the code.','Wer schon mit dir gespielt hat, sieht deine offenen Tische mit den Namen und Bildern der Spieler und kann mitspielen. Alle anderen brauchen deine Einladung oder den Code.','Quienes ya jugaron contigo pueden ver tus mesas abiertas, con los nombres e imágenes de los jugadores, y unirse. Los demás necesitan tu invitación o el código.','和你一起玩过的人能看到你开放的牌桌（包括玩家的名字和头像），并可以加入。其他人需要你的邀请或代码。','اللي لعبوا معك من قبل بيشوفوا طاولاتك المفتوحة مع أسماء اللاعبين وصورهم، وفيهم ينضموا. الباقي بيلزمهم دعوتك أو الرمز.']
parts=s.split('</ul>'); assert len(parts)==11,len(parts)
for n,x in enumerate(SEE): parts[n*2]+='<li>'+x+'</li>'
exec(open('public/pages.py',encoding='utf-8').read()); s=privacy('</ul>'.join(parts)); open(A+'/privacy/index.html','w',encoding='utf-8').write(s)
os.makedirs(A+'/support'); open(A+'/support/index.html','w',encoding='utf-8').write(support(re.search(r'<style>.*?</style>',s,re.S).group(0)))
os.makedirs(A+'/delete'); open(A+'/delete/index.html','w',encoding='utf-8').write(delete(re.search(r'<style>.*?</style>',s,re.S).group(0)))
os.makedirs(A+'/terms'); open(A+'/terms/index.html','w',encoding='utf-8').write(terms(re.search(r'<style>.*?</style>',s,re.S).group(0)))
# only the app's own page and files. Everything else on tinyschemes.com is left alone
open('dist/sw.js','w').write("""self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
// somebody's own ant is no file: a page from before v0.59 that asks for one gets Tiny
function art(q,u){if(u.pathname.indexOf('/img/av-ants')>0){u=new URL(u.href.replace(/av-ants[a-z]*/,'av-tiny'));q=new Request(u.href)}return caches.open('art').then(function(k){return k.match(q.url).then(function(m){return m||fetch(q).then(function(r){if(r.ok&&r.status===200){var c=r.clone();k.keys().then(function(a){return Promise.all(a.filter(function(o){return new URL(o.url).pathname===u.pathname}).map(function(o){return k.delete(o)}))}).then(function(){return k.put(q.url,c)}).catch(function(){})}return r})})})}
// a game's page of this version never changes, so the saved one opens at once. An older page from the network is shown, but not kept as the new one
function game(u,v){var key=u.pathname+'?v='+v;return caches.open('tiny').then(function(k){return k.match(key).then(function(m){return m||fetch(u.href,{cache:'no-cache'}).then(function(r){if(!r.ok||r.redirected)return r;var c=r.clone(),d=r.clone();return c.text().then(function(t){if(t.indexOf('name="ver" content="'+v+'"')<0)return;return k.keys().then(function(a){return Promise.all(a.filter(function(o){return new URL(o.url).pathname===u.pathname}).map(function(o){return k.delete(o)}))}).then(function(){return Promise.all([k.put(key,d.clone()),k.put(u.pathname,d)])})}).catch(function(){}).then(function(){return r})})})})}
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
if(/^\\/hartfordcitygames\\/(img|snd|fonts)\\//.test(u.pathname)&&(u.search.indexOf('?v=')===0||u.pathname.indexOf('/fonts/')>0))return e.respondWith(art(e.request,u));
if(u.pathname!=='/'&&u.pathname.indexOf('/app/')!==0)return;
var fresh=function(){return fetch(e.request.mode==='navigate'?new Request(u.href,{cache:'no-cache',credentials:'same-origin'}):e.request).then(function(r){if(r.ok&&!r.redirected){var c=r.clone();return caches.open('tiny').then(function(k){return k.put(u.pathname,c)}).then(function(){return r},function(){return r})}return r})};
var v=/^\\/app\\/(party|tram)\\/$/.test(u.pathname)&&/[?&]v=([\\d.]+)/.exec(u.search);
if(v)return e.respondWith(game(u,v[1]).catch(function(){return caches.open('tiny').then(function(k){return k.match(u.pathname)}).then(function(m){return m||Response.error()})}));
if(e.request.mode==='navigate'&&u.search.indexOf('v=')<0){var f=fresh();e.waitUntil(f.catch(function(){}));return e.respondWith(caches.open('tiny').then(function(k){return k.match(u.pathname)}).then(function(m){return m||f}))}
e.respondWith(fresh().catch(function(){return caches.open('tiny').then(function(k){return k.match(u.pathname)}).then(function(m){return m||Response.error()})}))});
""")
# nothing of the family may be left in what strangers download
for f in ('dist/index.html','dist/app/party/index.html','dist/app/tram/index.html','dist/app/privacy/index.html','dist/app/support/index.html','dist/app/delete/index.html','dist/app/terms/index.html'):
    s=open(f,encoding='utf-8').read(); bad=re.findall(r'Hartford City|HC Games|av-mom|back-family|For Mom|Merry Christmas, Mom',s)
    if bad: print('public app: family left in',f,sorted(set(bad)))
assert not [t for t in TXT if t['old'] and t['old'] not in used],[t['old'] for t in TXT if t['old'] not in used]
