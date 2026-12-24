// Always tries the network first; the saved copy is only for playing offline.
self.addEventListener('install',function(){self.skipWaiting()});self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
e.respondWith(fetch(e.request).then(function(r){if(r.ok){var c=r.clone();caches.open('family').then(function(k){k.put(u.pathname,c)})}return r}).catch(function(){return caches.match(u.pathname).then(function(m){return m||Response.error()})}))});
