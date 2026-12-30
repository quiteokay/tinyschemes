self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
function art(q,u){return caches.open('art').then(function(k){return k.match(q.url).then(function(m){return m||fetch(q).then(function(r){if(r.ok&&r.status===200){var c=r.clone();k.keys().then(function(a){return Promise.all(a.filter(function(o){return new URL(o.url).pathname===u.pathname}).map(function(o){return k.delete(o)}))}).then(function(){return k.put(q.url,c)}).catch(function(){})}return r})})})}
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
if(/^\/hartfordcitygames\/(img|snd|fonts)\//.test(u.pathname)&&(u.search.indexOf('?v=')===0||u.pathname.indexOf('/fonts/')>0))return e.respondWith(art(e.request,u));
if(u.pathname!=='/'&&u.pathname.indexOf('/app/')!==0)return;
var fresh=function(){return fetch(e.request.mode==='navigate'?new Request(u.href,{cache:'no-cache',credentials:'same-origin'}):e.request).then(function(r){if(r.ok&&!r.redirected){var c=r.clone();return caches.open('tiny').then(function(k){return k.put(u.pathname,c)}).then(function(){return r},function(){return r})}return r})};
if(e.request.mode==='navigate'&&u.search.indexOf('v=')<0){var f=fresh();e.waitUntil(f.catch(function(){}));return e.respondWith(caches.open('tiny').then(function(k){return k.match(u.pathname)}).then(function(m){return m||f}))}
e.respondWith(fresh().catch(function(){return caches.open('tiny').then(function(k){return k.match(u.pathname)}).then(function(m){return m||Response.error()})}))});
