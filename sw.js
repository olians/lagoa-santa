const prefix="ls360-"+self.registration.scope+"-", cacheName=prefix+"d203dd794d8bad90", files=["app.css","app.js","distritos.geojson","empresas.min.json","icone-192.png","icone-512.png","index.html","leaflet.js","limites_municipais.geojson","manifest.json","paisagem.json","vias.geojson","capas/_nocamarote.svg","capas/abibbeerls.svg","capas/acaisonopote.svg","capas/acarajedaflor.svg","capas/aeropizzals.svg","capas/araujolagoasanta24h.svg","capas/araujolagoasanta24hr.svg","capas/arrobaexperience.svg","capas/aureliosbar_.svg","capas/barbrasilrestaurante.svg","capas/bardocapivara_.svg","capas/bardonem_lagoasanta.svg","capas/bardotucano1.svg","capas/barra_burguer_.svg","capas/barrillagoasanta.svg","capas/bomsaborburguer2019.svg","capas/cafeunolagoa.svg","capas/cafofocafecomarte.svg","capas/cosmicapastelarialagoasanta.svg","capas/di_chocolati.svg","capas/divinapizzamg.svg","capas/fornada_padaria_artesanal.svg","capas/frangoassadodoleolsoofc.svg","capas/frutosdegoiaslagoasanta.svg","capas/grupogeoviva.svg","capas/guisburgersbrasil.svg","capas/lojacacaushow.lagoasantacentro.svg","capas/mais1cafe.lagoasanta.svg","capas/padariabigpaols.svg","capas/toca_do_vinil.svg"];
const url=f=>new URL(f,self.registration.scope).href;
self.addEventListener("install",e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(f=>new Request(url(f),{cache:"reload"})))).then(()=>self.skipWaiting())));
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
