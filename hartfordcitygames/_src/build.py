import json,os,re,shutil,sys
V='0.87'; import hashlib,glob
# pictures and fonts: a local working copy if there is one, otherwise the published ones next door, so a fresh clone builds
IMG='img' if os.path.isdir('img') else '../img'; FNT=(('out/b.woff2','out/n.woff2') if os.path.isdir('out') else ('../fonts/baloo-800.woff2','../fonts/nunito.woff2'))
ART=hashlib.md5(b''.join(open(f,'rb').read() for f in sorted(glob.glob('avatars/snd/*'))+sorted(glob.glob(IMG+'/*')))).hexdigest()[:8]; DEV='--dev' in sys.argv
R=lambda f:open('src/'+f).read()
app=R('app.js').replace('__PUZ__',json.dumps({p['id']:p['t'] for p in json.load(open('party/puzzles.json',encoding='utf-8'))},ensure_ascii=False))
if not DEV: app=re.sub(r'  /\*T\*/.*?/\*ET\*/\n','',app,flags=re.S)
strip=lambda s,n:s.replace("if (typeof module !== 'undefined') module.exports = %s;\n"%n,'')
js=open('server/src/rude.js',encoding='utf-8').read().replace('export const Names','var Names')+strip(R('engine.js'),'Golf')+strip(R('shanghai.js'),'Shanghai')+R('net.js')+R('net2.js')+'var PACKS=window.PACKS='+json.dumps({l:json.load(open('src/lang/%s.json'%l,encoding='utf-8')) for l in ('de','es','zh','ar')},ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+';\n'+R('i18n.js')+R('ants.js')+app.replace('__VER__',V).replace('__ART__',ART)
g=re.search(r"gear: '(.*?)'",app).group(1); p=re.search(r"pause: '(.*?)'",app).group(1); bk=re.search(r"BACK_I = '(.*?)'",R('i18n.js')).group(1)
O='dist/hartfordcitygames'; shutil.rmtree('dist',ignore_errors=True); os.makedirs(O+'/fonts')
shutil.copytree(IMG,O+'/img'); shutil.copytree('avatars/snd',O+'/snd'); shutil.copy(FNT[0],O+'/fonts/baloo-800.woff2'); shutil.copy(FNT[1],O+'/fonts/nunito.woff2')
for a,b in (('fontsource-baloo-2*','OFL-baloo2.txt'),('*nunito*','OFL-nunito.txt')): shutil.copy((glob.glob('fonts/x/'+a+'/LICENSE')+['../fonts/'+b])[0],O+'/fonts/'+b)
D='Card games for family and friends: Golf and Shanghai.'
P=((None,'Hartford City Games',D),('mom','Hartford City Games, for Mom','There’s a present inside. Tap to open it.'),('anthony','Hartford City Games, for Anthony',D),('heidi','Hartford City Games, for Heidi',D),('satia','Hartford City Games, for Satia',D),('ayman','Hartford City Games, for Ayman',D),('lena','Hartford City Games, for Lena',D),('kim','Hartford City Games, for Kim',D))
for me,title,desc in P:
    s=me+'/' if me else ''; d=O+'/'+s; os.makedirs(d,exist_ok=True); base='/hartfordcitygames/'+s
    h=re.sub(r'<button class="tile beta pub".*?</button>','',R('index.html')) # pub: only in the public app
    for a,b in (('__VER__',V),('__TITLE__',title),('__DESC__',desc),('__MAN__',base+'app.webmanifest'),('__CSS__',R('style.css')),('__ART__',ART),('__GEAR__',g),('__PAUSE__',p),('__BACK__',bk),('__ME__',json.dumps(me)),('__JS__',js)): h=h.replace(a,b)
    open(d+'index.html','w').write(h)
    json.dump({'name':'Hartford City Games','short_name':'HC Games','id':base,'start_url':base,'scope':'/hartfordcitygames/','display':'standalone','background_color':'#2b7d50','theme_color':'#2b7d50','icons':[{'src':'/hartfordcitygames/img/icon-192.png?v='+ART,'sizes':'192x192','type':'image/png'},{'src':'/hartfordcitygames/img/icon-512.png?v='+ART,'sizes':'512x512','type':'image/png'}]},open(d+'app.webmanifest','w'))
    # the earlier addresses, /golf and /family, keep working
    for old in ('golf','family'):
        o='dist/%s/'%old+s; os.makedirs(o,exist_ok=True); open(o+'index.html','w').write('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>%s</title><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><meta property="og:title" content="%s"><meta property="og:description" content="%s"><meta property="og:image" content="https://tinyschemes.com/hartfordcitygames/img/preview.jpg"><script>var q=new URLSearchParams(location.search);q.delete("v");q=q.toString();location.replace("%s"+(q?"?"+q:""))</script><meta http-equiv="refresh" content="1;url=%s"></head><body style="background:#2b7d50;color:#fff;font:18px sans-serif;padding:40px"><a style="color:#fff" href="%s">Hartford City Games has moved here</a></body></html>'%(title,title,desc,base,base,base))
shutil.copytree('tram',O+'/tram'); h=open(O+'/tram/index.html',encoding='utf-8').read(); open(O+'/tram/index.html','w',encoding='utf-8').write(h.replace('__BACK__',bk).replace('__I18N__',(R('i18n.js')+R('ants.js')).replace('</','<\\/'))) # beta: Tram Dash, opened by the app
# beta: the crossword, Sachertorte Stack, Ankeruhr Says, Spot the Difference, Café Spies, Wing by Wing, Harbor & Hearth, Splash Brigade, Lemonade Lane, Doodle Post, Double Solitaire, Nertz, Crawly Sixes, Go, Moth Ahoy, Cake Parade, Hatch Night, Lidlocked and Crumb of Truth share one page
Q=lambda f:open('party/'+f,encoding='utf-8').read(); pj='var PUZZLES = '+Q('puzzles.json')+';\n'+R('i18n.js')+R('ants.js')+''.join(Q(f) for f in ('core.js','xw.js','stack.js','says.js','scene.js','spot.js','cafe.js','flap.js','harbor.js','splash.js','lane.js','doodle.js','sol.js','nertz.js','crawl.js','go.js','moth.js','cake.js','lid.js','hatch.js','crumb.js','heist.js','learn.js','goschool.js','boot.js'))
pj=pj.replace('/*CAKEWALK*/',re.sub(r'(?m)^export ','',open('server/src/cakewalk.js',encoding='utf-8').read())) # Cake Parade: phones and the table move the cake by the same file
pj=pj.replace('/*HATCHWALK*/',re.sub(r'(?m)^export ','',open('server/src/hatchwalk.js',encoding='utf-8').read())) # and Hatch Night the ants, threads and buttons
for a,f in (('/*GOBAN*/','goban'),('/*GOBOT*/','gobot')): pj=pj.replace(a,re.sub(r'(?m)^export ','',open('server/src/%s.js'%f,encoding='utf-8').read())) # Go: the same rules as the table's, and the computer, which thinks on the phone
if not DEV: pj=re.sub(r'/\*T\*/.*?/\*ET\*/\n','',pj,flags=re.S)
# the tutorials (party/learn.js) play by the real rules, on the phone alone. In a script of their own: a browser too old for them still gets the games
def rules():
    s="var RULES = (function () { var rig = { rand: .99, now: null }, Names = { rude: function () { return false; } }, Math = Object.create(window.Math), Date = { now: function () { return rig.now(); } }; Math.random = function () { return rig.rand; }; return { rig: rig"
    for f,n in (('heist','heist'),('lane','lane'),('spies','cafe'),('moth','moth'),('crawl','crawl')): s+=', '+n+': (function () {\n'+re.sub(r'(?m)^import .*\n','',re.sub(r'(?m)^export ','',open('server/src/%s.js'%f,encoding='utf-8').read()))+'\nreturn '+n+'; })()'
    return s+' }; })();'
os.makedirs(O+'/party'); shutil.copytree('party/img',O+'/party/img'); shutil.copytree('party/tiles',O+'/party/tiles'); open(O+'/party/index.html','w',encoding='utf-8').write(Q('index.html').replace('__BACK__',bk).replace('__CSS__',Q('style.css')).replace('__RULES__',rules().replace('</script','<\\/script')).replace('__JS__',pj.replace('</script','<\\/script')))
if not DEV: h=open(O+'/tram/index.html').read(); open(O+'/tram/index.html','w').write(re.sub(r'  /\*T\*/.*?/\*ET\*/\n','',h,flags=re.S))
os.makedirs(O+'/privacy'); shutil.copy('src/pages/privacy.html',O+'/privacy/index.html'); os.makedirs(O+'/trial'); open(O+'/trial/index.html','w').write('<!DOCTYPE html><meta charset="utf-8"><title>Hartford City Games</title><meta name="robots" content="noindex"><script>try{Object.keys(localStorage).forEach(function(k){if(k.indexOf("hct.")===0)localStorage.removeItem(k)})}catch(e){}location.replace("/hartfordcitygames/anthony/")</script>')
json.dump({'version':V},open(O+'/version.json','w')); [json.dump({'version':V},open('dist/%s/version.json'%x,'w')) for x in ('golf','family')]
sw="""// Pages: the saved copy at once, refreshed in the background (an update asks for ?v=, which always comes from the network). Pictures: saved copy first; their address changes when the art does.
self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(caches.open('family').then(function(k){return k.keys().then(function(a){return Promise.all(a.filter(function(q){return q.url.indexOf('/img/')>0}).map(function(q){return k.delete(q)}))})}).then(function(){return self.clients.claim()}))});
// somebody's own ant is no file: a page from before v0.59 that asks for one gets Tiny
function art(q,u){if(u.pathname.indexOf('/img/av-ants')>0){u=new URL(u.href.replace(/av-ants[a-z]*/,'av-tiny'));q=new Request(u.href)}return caches.open('art').then(function(k){return k.match(q.url).then(function(m){return m||fetch(q).then(function(r){if(r.ok&&r.status===200){var c=r.clone();k.keys().then(function(a){return Promise.all(a.filter(function(o){return new URL(o.url).pathname===u.pathname&&o.url!==q.url}).map(function(o){return k.delete(o)}))}).then(function(){return k.put(q.url,c)})}return r}).catch(function(){return k.match(q.url,{ignoreSearch:true}).then(function(m){return m||Response.error()})})})})}
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
if(/^\\/hartfordcitygames\\/(img|snd)\\//.test(u.pathname)&&u.search.indexOf('?v=')===0)return e.respondWith(art(e.request,u));
if(u.pathname.indexOf('/hartfordcitygames/fonts/')===0)return e.respondWith(art(e.request,u));
var fresh=function(){return fetch(e.request.mode==='navigate'?new Request(u.href,{cache:'no-cache',credentials:'same-origin'}):e.request).then(function(r){if(r.ok&&!r.redirected){var c=r.clone();return caches.open('family').then(function(k){return k.put(u.pathname,c)}).then(function(){return r})}return r})};
if(e.request.mode==='navigate'&&u.search.indexOf('v=')<0){var f=fresh();e.waitUntil(f.catch(function(){}));return e.respondWith(caches.open('family').then(function(k){return k.match(u.pathname)}).then(function(m){return m||f}))}
e.respondWith(fresh().catch(function(){return caches.match(u.pathname).then(function(m){return m||Response.error()})}))});
"""
open(O+'/sw.js','w').write(sw); [open('dist/%s/sw.js'%x,'w').write("self.addEventListener('install',function(){self.skipWaiting()});self.addEventListener('activate',function(e){e.waitUntil(self.registration.unregister())});\n") for x in ('golf','family')]
exec(open("public/build.py",encoding="utf-8").read())  # the public app at tinyschemes.com, made from the same files
