/* Versioned app shell, progressive optional downloads and no third-party cache. */
importScripts("./release.js");
const release=self.LS_RELEASE;
// The monolithic worker deletes every cache with its original prefix.
// A distinct namespace prevents late legacy activation from deleting a new shell.
const oldPrefix="ls360-"+self.registration.scope+"-";
const prefix="ls360-v2-"+self.registration.scope+"-";
const shell=prefix+"core-"+release.version,optional=prefix+"extra-"+release.version;
const url=p=>new URL(p,self.registration.scope).href;
const core=new Map(Object.entries(release.core)),extra=new Map(Object.entries(release.extra));
const absolute=new URL(self.registration.scope);
async function verifiedResponse(path,expected,response){
 const r=response||await fetch(url(path),{cache:"reload",credentials:"same-origin"});
 if(!r.ok||r.type==="opaque")throw new Error("Unavailable: "+path);
 const bytes=new Uint8Array(await r.clone().arrayBuffer());
 // Git blob SHA identifies the intended release even across a concurrent deploy.
 const header=new TextEncoder().encode("blob "+bytes.length+"\0"),buf=new Uint8Array(header.length+bytes.length);
 buf.set(header);buf.set(bytes,header.length);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-1",buf))).map(b=>b.toString(16).padStart(2,"0")).join("");
 if(hash!==expected)throw new Error("Release mismatch: "+path);
 return r;
}
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(shell);
  try{await Promise.all([...core].map(async([p,h])=>cache.put(url(p),await verifiedResponse(p,h))));}
  catch(e){await caches.delete(shell);throw e;}
  // Legacy pages have no update UI. Migrate once, only after the new
  // core has passed every integrity check. Later versions remain waiting.
  const keys=await caches.keys();
  if(keys.some(isLegacy))await self.skipWaiting();
  // On regular updates the user chooses to reload or closes all clients.
 })());
});
function isLegacy(key){return key.startsWith(oldPrefix)&&!key.startsWith(oldPrefix+"core-")&&!key.startsWith(oldPrefix+"extra-");}
function managed(key){return key.startsWith(prefix)||key.startsWith(oldPrefix);}
function isCore(key){return key.startsWith(prefix+"core-")||key.startsWith(oldPrefix+"core-");}
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 const old=(await caches.keys()).filter(k=>managed(k)&&k!==shell&&k!==optional);
 const candidates=old.filter(k=>!isCore(k));
 const target=await caches.open(optional);
 let hadLegacyMap=false;
 for(const key of candidates){
  const source=await caches.open(key);
  if(isLegacy(key)&&await source.match(url("vias.geojson")))hadLegacyMap=true;
  // Only copy still-published, byte-identical resources; never migrate the
  // old data, HTML shell, or images no longer referenced by public records.
  const paths=[...extra.keys()];
  for(let i=0;i<paths.length;i+=12)await Promise.allSettled(paths.slice(i,i+12).map(async p=>{
   if(await target.match(url(p)))return;
   const hit=await source.match(url(p));if(!hit)return;
   await target.put(url(p),await verifiedResponse(p,extra.get(p),hit));
  }));
 }
 // Old offline maps need the newly extracted controller and CSS. Failure
 // here never blocks the core; the map can be prepared again later.
 if(hadLegacyMap)await Promise.allSettled(["mapa.js","mapa.css"].map(optionalResponse));
 for(const key of old)await caches.delete(key);
 await self.clients.claim();
})()));
async function coreResponse(path){
 const cache=await caches.open(shell),hit=await cache.match(url(path));if(hit)return hit;
 const r=await verifiedResponse(path,core.get(path));await cache.put(url(path),r.clone());return r;
}
const downloading=new Map();
async function optionalResponse(path){
 const cache=await caches.open(optional),hit=await cache.match(url(path));if(hit)return hit;
 if(downloading.has(path))return (await downloading.get(path)).clone();
 const task=(async()=>{const r=await verifiedResponse(path,extra.get(path));await cache.put(url(path),r.clone());return r;})();
 downloading.set(path,task);
 try{return (await task).clone();}finally{downloading.delete(path);}
}
async function navigation(req,path){
 if(path===""||path==="index.html")return coreResponse("index.html");
 // Never fall back to an old listing on a live 404. Static pages are not
 // eagerly cached; a visited current-release page can be used offline.
 if(extra.has(path)){
  const cache=await caches.open(optional);
  try{
   const r=await fetch(req,{cache:"no-cache"});
   if(!r.ok){await cache.delete(url(path));return r;}
   // Cache only the known release bytes; an older worker can still serve
   // the fresh online page without keeping it under the old version.
   try{await cache.put(url(path),await verifiedResponse(path,extra.get(path),r.clone()));}catch{}
   return r;
  }catch{return (await cache.match(url(path)))||coreResponse("offline.html");}
 }
 try{return await fetch(req);}
 catch{return coreResponse("offline.html");}
}
self.addEventListener("fetch",event=>{
 const req=event.request;if(req.method!=="GET")return;
 const u=new URL(req.url);if(u.origin!==absolute.origin||!u.pathname.startsWith(absolute.pathname))return;
 let path=u.pathname.slice(absolute.pathname.length);
 if(path.endsWith("/"))path+="index.html";
 if(req.mode==="navigate"){
  event.respondWith(navigation(req,path).catch(()=>coreResponse("offline.html")));return;
 }
 if(core.has(path)){event.respondWith(coreResponse(path).catch(()=>new Response("Recurso indisponível",{status:503})));return;}
 if(extra.has(path)){event.respondWith(optionalResponse(path).catch(()=>new Response("",{status:503})));return;}
});
async function prepare(mode,port){
 const mapPaths=release.map,paths=mode==="all"?[...mapPaths,...release.images,...release.offlineSupport]:mapPaths;
 let done=0,failed=0;
 const cache=await caches.open(optional);
 const total=paths.length;
 const report=()=>port.postMessage({type:"PROGRESS",done,total,failed});
 report();
 // Bounded batches, resumable cache and independent failures.
 for(let i=0;i<total;i+=4){await Promise.all(paths.slice(i,i+4).map(async path=>{
  try{if(!await cache.match(url(path)))await optionalResponse(path);}
  catch{failed++;}finally{done++;}
 }));report();}
 port.postMessage({type:"DONE",done,total,failed});
}
self.addEventListener("message",event=>{
 if(event.data?.type==="SKIP_WAITING"){self.skipWaiting();return;}
 if(event.data?.type==="PREPARE"&&event.ports[0]){
  event.waitUntil(prepare(event.data.mode==="all"?"all":"map",event.ports[0]).catch(()=>event.ports[0].postMessage({type:"ERROR"})));
 }
});
