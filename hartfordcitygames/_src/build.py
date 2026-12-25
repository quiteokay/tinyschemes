import json,os,re,shutil,sys
V='0.18'; DEV='--dev' in sys.argv
R=lambda f:open('src/'+f).read()
app=R('app.js')
if not DEV: app=re.sub(r'  /\*T\*/.*?/\*ET\*/\n','',app,flags=re.S)
strip=lambda s,n:s.replace("if (typeof module !== 'undefined') module.exports = %s;\n"%n,'')
js=strip(R('engine.js'),'Golf')+strip(R('shanghai.js'),'Shanghai')+R('net.js')+R('i18n.js')+app.replace('__VER__',V)
g=re.search(r"gear: '(.*?)'",app).group(1); p=re.search(r"pause: '(.*?)'",app).group(1)
O='dist/hartfordcitygames'; shutil.rmtree('dist',ignore_errors=True); os.makedirs(O+'/fonts')
shutil.copytree('img',O+'/img'); shutil.copy('out/b.woff2',O+'/fonts/baloo-800.woff2'); shutil.copy('out/n.woff2',O+'/fonts/nunito.woff2')
import glob
shutil.copy(glob.glob('fonts/x/fontsource-baloo-2*/LICENSE')[0],O+'/fonts/OFL-baloo2.txt'); shutil.copy(glob.glob('fonts/x/*nunito*/LICENSE')[0],O+'/fonts/OFL-nunito.txt')
D='Card games for family and friends: Golf and Shanghai.'
P=((None,'Hartford City Games',D),('mom','Hartford City Games, for Mom','There’s a present inside. Tap to open it.'),('anthony','Hartford City Games, for Anthony',D),('heidi','Hartford City Games, for Heidi',D),('satia','Hartford City Games, for Satia',D),('ayman','Hartford City Games, for Ayman',D),('lena','Hartford City Games, for Lena',D))
for me,title,desc in P:
    s=me+'/' if me else ''; d=O+'/'+s; os.makedirs(d,exist_ok=True); base='/hartfordcitygames/'+s
    h=R('index.html')
    for a,b in (('__VER__',V),('__TITLE__',title),('__DESC__',desc),('__MAN__',base+'app.webmanifest'),('__CSS__',R('style.css')),('__GEAR__',g),('__PAUSE__',p),('__ME__',json.dumps(me)),('__JS__',js)): h=h.replace(a,b)
    open(d+'index.html','w').write(h)
    json.dump({'name':'Hartford City Games','short_name':'HC Games','id':base,'start_url':base,'scope':'/hartfordcitygames/','display':'standalone','background_color':'#2b7d50','theme_color':'#2b7d50','icons':[{'src':'/hartfordcitygames/img/icon-192.png?v='+V,'sizes':'192x192','type':'image/png'},{'src':'/hartfordcitygames/img/icon-512.png?v='+V,'sizes':'512x512','type':'image/png'}]},open(d+'app.webmanifest','w'))
    # the earlier addresses, /golf and /family, keep working
    for old in ('golf','family'):
        o='dist/%s/'%old+s; os.makedirs(o,exist_ok=True); open(o+'index.html','w').write('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>%s</title><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><meta property="og:title" content="%s"><meta property="og:description" content="%s"><meta property="og:image" content="https://tinyschemes.com/hartfordcitygames/img/preview.jpg"><script>var q=new URLSearchParams(location.search);q.delete("v");q=q.toString();location.replace("%s"+(q?"?"+q:""))</script><meta http-equiv="refresh" content="1;url=%s"></head><body style="background:#2b7d50;color:#fff;font:18px sans-serif;padding:40px"><a style="color:#fff" href="%s">Hartford City Games has moved here</a></body></html>'%(title,title,desc,base,base,base))
json.dump({'version':V},open(O+'/version.json','w')); [json.dump({'version':V},open('dist/%s/version.json'%x,'w')) for x in ('golf','family')]
sw="""// Always tries the network first; the saved copy is only for playing offline.
self.addEventListener('install',function(){self.skipWaiting()});self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
e.respondWith(fetch(e.request).then(function(r){if(r.ok){var c=r.clone();caches.open('family').then(function(k){k.put(u.pathname,c)})}return r}).catch(function(){return caches.match(u.pathname).then(function(m){return m||Response.error()})}))});
"""
open(O+'/sw.js','w').write(sw); [open('dist/%s/sw.js'%x,'w').write("self.addEventListener('install',function(){self.skipWaiting()});self.addEventListener('activate',function(e){e.waitUntil(self.registration.unregister())});\n") for x in ('golf','family')]
