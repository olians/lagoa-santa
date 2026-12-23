const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const {createHash,webcrypto}=require("node:crypto");
const scope="https://example.org/lagoa-santa/";
const hash=s=>createHash("sha1").update("blob "+Buffer.byteLength(s)+"\0").update(s).digest("hex");
const files={"index.html":"core","offline.html":"offline","mapa.js":"map","mapa.css":"css","vias.geojson":"roads","capas/atual.svg":"cover"};
function harness({failWrites=[],failOpen=false,failFetch=[],slowWrite="",hangFetch=""}={}){
 const entries=new Map(),handlers={},messages=[],navigated=[];
 const release={version:"test",core:{"index.html":hash(files["index.html"]),"offline.html":hash(files["offline.html"])},extra:Object.fromEntries(["mapa.js","mapa.css","vias.geojson","capas/atual.svg"].map(p=>[p,hash(files[p])])),map:["mapa.js","mapa.css","vias.geojson"],images:["capas/atual.svg"],offlineSupport:[]};
 const options={failWrites,failOpen,failFetch,slowWrite};
 const caches={
  async open(key){
   if(options.failOpen&&key.includes("-extra-"))throw new Error("Quota");
   if(!entries.has(key))entries.set(key,new Map());
   const store=entries.get(key);
   return {
    async match(p){const r=store.get(p);return r?.clone()},
    async put(p,r){if(p.endsWith(options.slowWrite)&&options.slowWrite)await new Promise(r=>setTimeout(r,30));if(options.failWrites.some(x=>p.endsWith(x)))throw new Error("Quota");store.set(p,r.clone())},
    async delete(p){return store.delete(p)}
   };
  },
  async keys(){return [...entries.keys()]},async delete(key){return entries.delete(key)}
 };
 const clients={claim:async()=>{},matchAll:async()=>[
  {id:"one",url:scope,navigate:async u=>navigated.push(u)},
  {id:"two",url:scope+"?q=test",navigate:async u=>navigated.push(u)},
  {id:"form",url:scope+"solicitacao.html",navigate:async u=>navigated.push(u)}
 ]};
 const self={LS_RELEASE:release,registration:{scope},clients,skipWaiting:async()=>{messages.push("skip")},addEventListener:(k,v)=>handlers[k]=v};
 const ctx=vm.createContext({self,caches,URL,Map,Response,Uint8Array,TextEncoder,crypto:webcrypto,AbortController,setTimeout:(f,ms)=>setTimeout(f,hangFetch?10:ms),clearTimeout,importScripts:()=>{},fetch:async (path,opts)=>{
  const p=(typeof path==="string"?path:path.url).slice(scope.length);
  if(p===hangFetch)await new Promise((resolve,reject)=>{if(opts?.signal?.aborted)reject(new Error("Aborted"));else opts?.signal?.addEventListener("abort",()=>reject(new Error("Aborted")),{once:true});});
  if(options.failFetch.includes(p))throw new Error("Network");
  return files[p]!==undefined?new Response(files[p]):new Response("not found",{status:404});
 }});
 vm.runInContext(fs.readFileSync(require.resolve("../sw.js"),"utf8"),ctx);
 const fire=(name,data={})=>{let pending;handlers[name]({...data,waitUntil:p=>pending=p});return pending};
 const exec=source=>vm.runInContext(source,ctx);
 return {entries,caches,options,fire,exec,messages,navigated};
}
test("Instalação parcial espera as escritas e preserva versão anterior",async()=>{
 const h=harness({failWrites:["offline.html"],slowWrite:"index.html"});
 const previous="ls360-v2-"+scope+"-core-old";await h.caches.open(previous);
 await assert.rejects(h.fire("install"),/Núcleo incompleto/);
 assert.deepEqual(await h.caches.keys(),[previous]);
});
test("Quota de armazenamento não impede recurso online verificado; preparação é parcial e pode retomar",async()=>{
 const h=harness({failWrites:["mapa.js"]});
 const response=await h.exec('optionalResponse("mapa.js")');assert.equal(await response.text(),"map");
 h.exec("globalThis.out=[]");await h.exec('prepare("map",{postMessage:x=>out.push(x)})');
 assert.equal(h.exec("out.at(-1).failed"),1);
 h.options.failWrites=[];await h.exec('prepare("map",{postMessage:x=>out.push(x)})');assert.equal(h.exec("out.at(-1).failed"),0);
 h.options.failOpen=true;const r=await h.exec('optionalResponse("capas/atual.svg")');assert.equal(await r.text(),"cover");
});
test("Migração mantém apenas bytes e caminhos autorizados pela nova versão",async()=>{
 const h=harness();const old="ls360-v2-"+scope+"-extra-old",cache=await h.caches.open(old);
 await cache.put(scope+"mapa.js",new Response("map"));await cache.put(scope+"vias.geojson",new Response("wrong"));await cache.put(scope+"capas/removida.svg",new Response("old"));
 await h.fire("activate");const target=await h.caches.open("ls360-v2-"+scope+"-extra-test");
 assert.equal(await (await target.match(scope+"mapa.js")).text(),"map");
 assert.equal(await target.match(scope+"vias.geojson"),undefined);
 assert.equal(await target.match(scope+"capas/removida.svg"),undefined);
 assert.ok(!(await h.caches.keys()).includes(old));
});
test("Atualização por interface antiga alcança outras abas do guia, não formulários",async()=>{
 const h=harness();
 assert.equal(h.fire("message",{source:{id:"other",url:"https://example.org/outro/"},data:{type:"SKIP_WAITING"},ports:[]}),undefined);
 await h.fire("message",{source:{id:"one",url:scope},data:{type:"SKIP_WAITING"},ports:[]});
 assert.deepEqual(h.messages,["skip"]);await h.fire("activate");
 assert.deepEqual(h.navigated,[scope+"?q=test"]);
});
test("Resposta incompatível com release é recusada",async()=>{
 const h=harness();
 await assert.rejects(h.exec('verifiedResponse("mapa.js","a")'),/Release mismatch/);
});

test("Migração automática da versão monolítica atualiza abas do guia, preserva formulários",async()=>{
 const h=harness();await h.caches.open("ls360-"+scope+"-interface-old");
 await h.fire("activate");assert.deepEqual(h.navigated,[scope,scope+"?q=test"]);
});

test("Mapa completo previamente preparado recebe recursos atuais e continua offline",async()=>{
 const h=harness(),old="ls360-v2-"+scope+"-extra-old",cache=await h.caches.open(old);
 await cache.put(scope+"mapa.js",new Response("old controller"));await cache.put(scope+"mapa.css",new Response("css"));await cache.put(scope+"vias.geojson",new Response("roads"));
 await h.fire("activate");const target=await h.caches.open("ls360-v2-"+scope+"-extra-test");
 assert.equal(await (await target.match(scope+"mapa.js")).text(),"map");
 assert.equal(await (await target.match(scope+"mapa.css")).text(),"css");
 assert.equal(await (await target.match(scope+"vias.geojson")).text(),"roads");
 assert.equal(await target.match(scope+"capas/atual.svg"),undefined);
});

test("A versão só é informada pelo worker ativo e a páginas no escopo",()=>{
 const h=harness(),out=[];
 const port={postMessage:value=>out.push(value)};
 h.fire("message",{source:{id:"other",url:"https://example.org/outro/"},data:{type:"GET_VERSION"},ports:[port]});
 assert.equal(out.length,0);
 h.fire("message",{source:{id:"one",url:scope},data:{type:"GET_VERSION"},ports:[port]});
 assert.equal(out.length,1);assert.equal(out[0].type,"VERSION");assert.equal(out[0].version,"test");
});

test("Ativação com mapa lento é limitada; o núcleo permanece e o opcional pode ser retomado",async()=>{
 const h=harness({hangFetch:"mapa.js"}),old="ls360-v2-"+scope+"-extra-old",cache=await h.caches.open(old);
 await cache.put(scope+"mapa.js",new Response("old controller"));await cache.put(scope+"mapa.css",new Response("css"));await cache.put(scope+"vias.geojson",new Response("roads"));
 await h.fire("activate");
 const target=await h.caches.open("ls360-v2-"+scope+"-extra-test");
 assert.equal(await target.match(scope+"mapa.js"),undefined);
 assert.equal(await (await target.match(scope+"vias.geojson")).text(),"roads");
 assert.ok(!(await h.caches.keys()).includes(old));
});
