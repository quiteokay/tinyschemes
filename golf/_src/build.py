import json,os,re,shutil,sys
V='0.01'; DEV='--dev' in sys.argv
R=lambda f:open('src/'+f).read()
app=R('app.js')
if not DEV: app=re.sub(r'  /\*T\*/.*?/\*ET\*/\n','',app,flags=re.S)
js=R('engine.js').replace("if (typeof module !== 'undefined') module.exports = Golf;\n",'')+R('net.js')+app.replace('__VER__',V)
g=re.search(r"gear: '(.*?)'",app).group(1); p=re.search(r"pause: '(.*?)'",app).group(1)
O='dist/golf'; shutil.rmtree('dist',ignore_errors=True); os.makedirs(O+'/fonts')
shutil.copytree('img',O+'/img'); shutil.copy('out/b.woff2',O+'/fonts/baloo-800.woff2'); shutil.copy('out/n.woff2',O+'/fonts/nunito.woff2')
D='A card game of golf for family and friends.'
for me,title,desc in ((None,'Golf',D),('mom','Golf, for Mom','There’s a present inside. Tap to open it.'),('anthony','Golf, for Anthony',D),('heidi','Golf, for Heidi',D),('satia','Golf, for Satia',D),('ayman','Golf, for Ayman',D),('lena','Golf, for Lena',D)):
    d=O+('/'+me if me else ''); os.makedirs(d,exist_ok=True); base='/golf/'+(me+'/' if me else '')
    h=R('index.html')
    for a,b in (('__TITLE__',title),('__DESC__',desc),('__MAN__',base+'app.webmanifest'),('__CSS__',R('style.css')),('__GEAR__',g),('__PAUSE__',p),('__ME__',json.dumps(me)),('__JS__',js)): h=h.replace(a,b)
    open(d+'/index.html','w').write(h)
    json.dump({'name':'Golf','short_name':'Golf','id':base,'start_url':base,'scope':'/golf/','display':'standalone','background_color':'#2b7d50','theme_color':'#2b7d50','icons':[{'src':'/golf/img/icon-192.png','sizes':'192x192','type':'image/png'},{'src':'/golf/img/icon-512.png','sizes':'512x512','type':'image/png'}]},open(d+'/app.webmanifest','w'))
json.dump({'version':V},open(O+'/version.json','w'))
open(O+'/sw.js','w').write("""// Always tries the network first; the saved copy is only for playing offline.
self.addEventListener('install',function(){self.skipWaiting()});self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
e.respondWith(fetch(e.request).then(function(r){if(r.ok){var c=r.clone();caches.open('golf').then(function(k){k.put(u.pathname,c)})}return r}).catch(function(){return caches.match(u.pathname).then(function(m){return m||Response.error()})}))});
""")
