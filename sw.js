const prefix="ls360-"+self.registration.scope+"-", cacheName=prefix+"20261222capas1", files=["app.css","app.js","distritos.geojson","empresas.min.json","icone-192.png","icone-512.png","index.html","leaflet.js","limites_municipais.geojson","manifest.json","paisagem.json","vias.geojson"];
const url=f=>new URL(f,self.registration.scope).href;
self.addEventListener("install",e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(url)))));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET")return;
 const u=new URL(e.request.url);u.search="";u.hash="";
 const key=u.href===url("./")?url("index.html"):u.href;
 if(!files.some(f=>url(f)===key))return;
 const cache=caches.open(cacheName);
 const refresh=async()=>{const r=await fetch(key,{cache:"no-cache"});if(r.ok){if(key.endsWith("json"))await r.clone().json();await (await cache).put(key,r.clone())}return r};
 const hit=cache.then(c=>c.match(key));
 if(key.endsWith("json"))e.waitUntil(hit.then(r=>r&&refresh()).catch(()=>{}));
 e.respondWith(hit.then(r=>r||refresh()));
});
