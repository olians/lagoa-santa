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
let legacyUpdateSource=null;
const openCache=async key=>{try{return await caches.open(key);}catch{return null;}};
const matchCache=async(cache,key)=>{try{return await cache?.match(key);}catch{return undefined;}};
const saveCache=async(cache,key,response)=>{try{if(!cache)return false;await cache.put(key,response);return true;}catch{return false;}};
async function verifiedResponse(path,expected,response,signal){
 const r=response||await fetch(url(path),{cache:"reload",credentials:"same-origin",signal});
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
  // Settle all writes before removal; a late successful request must not
  // repopulate a failed installation's cache.
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),90000);
  let writes;
  try{writes=await Promise.allSettled([...core].map(async([p,h])=>cache.put(url(p),await verifiedResponse(p,h,undefined,abort.signal))));}
  finally{clearTimeout(timer);}
  if(writes.some(x=>x.status==="rejected")){
   await caches.delete(shell);
   throw new Error("Núcleo incompleto; instalação anterior preservada");
  }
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
 const target=await openCache(optional);
 let hadLegacyMap=false,hadPreparedMap=false;
 for(const key of candidates){
  const source=await openCache(key);
  if(!source||!target)continue;
  if(isLegacy(key)&&await matchCache(source,url("vias.geojson")))hadLegacyMap=true;
  // Keep the previously prepared offline map, but never migrate mismatched bytes.
  const previousMap=await Promise.all(release.map.map(p=>matchCache(source,url(p))));
  if(release.map.length&&previousMap.every(Boolean))hadPreparedMap=true;
  // Only copy still-published, byte-identical resources; never migrate the
  // old data, HTML shell, or images no longer referenced by public records.
  const paths=[...extra.keys()];
  for(let i=0;i<paths.length;i+=12)await Promise.allSettled(paths.slice(i,i+12).map(async p=>{
   if(await matchCache(target,url(p)))return;
   const hit=await matchCache(source,url(p));if(!hit)return;
   await saveCache(target,url(p),await verifiedResponse(p,extra.get(p),hit));
  }));
 }
 // Old offline maps need the newly extracted controller and CSS. Failure
 // here never blocks the core; the map can be prepared again later.
 const migrationPaths=hadPreparedMap?release.map:hadLegacyMap?["mapa.js","mapa.css"]:[];
 if(migrationPaths.length){
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12000);
  try{await Promise.allSettled(migrationPaths.map(p=>optionalResponse(p,abort.signal)));}
  finally{clearTimeout(timer);}
 }
 // An incomplete optional map never prevents claiming an intact core.
 for(const key of old)await caches.delete(key);
 await self.clients.claim();
 // Original monolithic builds have no update UI; prior v2 reloads only the
 // requesting tab. Refresh affected guide tabs, never legal/request forms.
 // Do not await navigations while the new worker is still activating.
 if(legacyUpdateSource||old.some(isLegacy)){
  for(const client of await self.clients.matchAll({type:"window"})){
   const u=new URL(client.url);
   if(client.id!==legacyUpdateSource&&u.origin===absolute.origin&&[absolute.pathname,absolute.pathname+"index.html"].includes(u.pathname))
    client.navigate(client.url).catch(()=>{});
  }
 }

})()));
async function coreResponse(path){
 const cache=await openCache(shell),hit=await matchCache(cache,url(path));if(hit)return hit;
 const r=await verifiedResponse(path,core.get(path));await saveCache(cache,url(path),r.clone());return r;
}
const downloading=new Map();
async function optionalResponse(path,signal){
 const cache=await openCache(optional),hit=await matchCache(cache,url(path));if(hit)return hit;
 if(downloading.has(path))return (await downloading.get(path)).clone();
 // Quota exhaustion must not block a valid online response. Explicit
 // preparation checks the write separately and reports partial completion.
 const task=(async()=>{const r=await verifiedResponse(path,extra.get(path),undefined,signal);await saveCache(cache,url(path),r.clone());return r;})();
 downloading.set(path,task);
 try{return (await task).clone();}finally{downloading.delete(path);}
}
async function navigation(req,path){
 if(path===""||path==="index.html")return coreResponse("index.html");
 // Never fall back to an old listing on a live 404. Static pages are not
 // eagerly cached; a visited current-release page can be used offline.
 if(extra.has(path)){
  const cache=await openCache(optional);
  try{
   const r=await fetch(req,{cache:"no-cache"});
   if(!r.ok){try{await cache?.delete(url(path));}catch{}return r;}
   // Cache only the known release bytes; an older worker can still serve
   // the fresh online page without keeping it under the old version.
   try{await saveCache(cache,url(path),await verifiedResponse(path,extra.get(path),r.clone()));}catch{}
   return r;
  }catch{return (await matchCache(cache,url(path)))||coreResponse("offline.html");}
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
 const cache=await openCache(optional);
 const total=paths.length;
 const report=()=>port.postMessage({type:"PROGRESS",done,total,failed});
 report();
 // Bounded batches, resumable cache and independent failures.
 for(let i=0;i<total;i+=4){await Promise.all(paths.slice(i,i+4).map(async path=>{
  try{
   if(!await matchCache(cache,url(path)))await optionalResponse(path);
   if(!await matchCache(cache,url(path)))failed++;
  }catch{failed++;}finally{done++;}
 }));report();}
 port.postMessage({type:"DONE",done,total,failed});
}
self.addEventListener("message",event=>{
 // Only messages from a controlled page of this project (other projects
 // may share the github.io origin). Navigation URLs and cache keys are fixed.
 const source=event.source;
 if(!source?.url||!source.id)return;
 const from=new URL(source.url);
 if(from.origin!==absolute.origin||!from.pathname.startsWith(absolute.pathname))return;
 if(event.data?.type==="GET_VERSION"&&event.ports[0]){event.ports[0].postMessage({type:"VERSION",version:release.version});return;}
 if(event.data?.type==="SKIP_WAITING"){
  if(event.data.protocol!==2)legacyUpdateSource=source.id;
  event.waitUntil(self.skipWaiting());return;
 }
 if(event.data?.type==="PREPARE"&&event.ports[0]&&["map","all"].includes(event.data.mode)){
  event.waitUntil(prepare(event.data.mode,event.ports[0]).catch(()=>event.ports[0].postMessage({type:"ERROR"})));
 }
});
