/* Reproducible lab comparison, offline smoke, no third-party traffic. */
const {chromium}=require("playwright");
const http=require("node:http"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),zlib=require("node:zlib");
const ROOT=path.resolve(__dirname,".."),baseline=process.env.BASELINE_DIR;
const mime={".js":"text/javascript",".css":"text/css",".html":"text/html",".json":"application/json",".geojson":"application/json",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".woff2":"font/woff2",".woff":"font/woff",".xml":"application/xml"};
function serve(root,disable=()=>false){
 const compressed=new Map();
 const server=http.createServer((req,res)=>{
  const u=new URL(req.url,"http://localhost"),name=decodeURIComponent(u.pathname.endsWith("/")?u.pathname+"index.html":u.pathname);
  const currentRoot=typeof root==="function"?root():root;
  const f=path.resolve(currentRoot,"."+name);
  if(disable(name)){res.writeHead(503);return res.end("Temporary failure");}
  if(!f.startsWith(currentRoot+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
  const type=mime[path.extname(f)]||"application/octet-stream";
  res.setHeader("Content-Type",type);res.setHeader("Cache-Control","no-store");
  const canZip=/^(text\/|application\/(json|xml)|image\/svg)/.test(type)&&String(req.headers["accept-encoding"]).includes("gzip");
  if(canZip){if(!compressed.has(f))compressed.set(f,zlib.gzipSync(fs.readFileSync(f)));const buf=compressed.get(f);res.setHeader("Content-Encoding","gzip");res.setHeader("Content-Length",buf.length);return res.end(buf);}
  res.setHeader("Content-Length",fs.statSync(f).size);fs.createReadStream(f).pipe(res);
 });
 return new Promise(resolve=>server.listen(0,"127.0.0.1",()=>resolve({server,url:"http://127.0.0.1:"+server.address().port+"/"})));
}
async function lab(browser,root,label){
 const {server,url}=await serve(root);const samples=[];
 try{for(let run=0;run<3;run++){
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,serviceWorkers:"block",reducedMotion:"reduce"});
  const page=await context.newPage();
  await context.route("**/*",route=>new URL(route.request().url()).origin===new URL(url).origin?route.continue():route.abort());
  await page.addInitScript(()=>{
   window.lab={lcp:0,cls:0,events:[]};
   try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.lab.lcp=e.startTime;}).observe({type:"largest-contentful-paint",buffered:true});}catch{}
   try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.lab.cls+=e.value;}).observe({type:"layout-shift",buffered:true});}catch{}
   try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.interactionId)window.lab.events.push(e.duration);}).observe({type:"event",buffered:true,durationThreshold:16});}catch{}
  });
  const cdp=await context.newCDPSession(page);
  await cdp.send("Network.enable");await cdp.send("Performance.enable");await cdp.send("Network.setCacheDisabled",{cacheDisabled:true});
  await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8,connectionType:"cellular3g"});
  await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
  await page.goto(url,{waitUntil:"domcontentloaded",timeout:60000});await page.locator("body[data-screen=home]").waitFor({timeout:60000});
  const ready=await page.evaluate(()=>performance.now());
  await page.waitForTimeout(1000);
  const cold=await page.evaluate(()=>({lcp:Math.round(lab.lcp),cls:Number(lab.cls.toFixed(4)),resources:performance.getEntriesByType("resource").length,decoded:performance.getEntriesByType("resource").reduce((a,r)=>a+r.decodedBodySize,0),transfer:performance.getEntriesByType("resource").reduce((a,r)=>a+r.transferSize,0),mapRequested:performance.getEntriesByType("resource").some(r=>/leaflet\.js|mapa\.js|vias\.geojson/.test(r.name))}));
  const before=await page.evaluate(()=>performance.now());
  await page.locator("#q").fill("Central Farma");await page.locator("#q").press("Enter");await page.locator("#list .item").first().waitFor({timeout:60000});
  await page.waitForTimeout(100);
  const interaction=await page.evaluate(t=>({searchMs:Math.round(performance.now()-t),maxEventMs:lab.events.length?Math.max(...lab.events):null}),before);
  const metrics=(await cdp.send("Performance.getMetrics")).metrics;
  interaction.heapUsedBytes=Math.round(metrics.find(m=>m.name==="JSHeapUsedSize")?.value||0);
  samples.push({readyMs:Math.round(ready),...cold,...interaction});
  await context.close();
 }}finally{server.close();}
 const median=k=>samples.map(s=>s[k]).sort((a,b)=>a-b)[1];
 console.log("LAB "+JSON.stringify({label,samples,median:{readyMs:median("readyMs"),lcp:median("lcp"),cls:median("cls"),resources:median("resources"),decoded:median("decoded"),transfer:median("transfer"),searchMs:median("searchMs"),maxEventMs:median("maxEventMs"),heapUsedBytes:median("heapUsedBytes")}}));
 if(label==="after")assert(samples.every(s=>!s.mapRequested),"mapa entrou no carregamento mobile");
}
async function offline(browser){
 let failMap=true,optionalRequests=0;
 const s=await serve(ROOT,p=>{if(p==="/vias.geojson")return failMap; if(p.startsWith("/capas/"))optionalRequests++;return false;});
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:"allow",reducedMotion:"reduce"});
 try{
  const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.stack||e.message));
  await page.goto(s.url);await page.locator("body[data-screen=home]").waitFor();
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,undefined,{timeout:60000});
  const core=await page.evaluate(async()=>{const keys=await caches.keys();const k=keys.find(k=>k.includes("-core-"));return (await (await caches.open(k)).keys()).length;});
  const release=JSON.parse(fs.readFileSync(path.join(ROOT,"release.js"),"utf8").split("self.LS_RELEASE=")[1].trim().replace(/;$/,""));assert.equal(core,Object.keys(release.core).length);assert.equal(optionalRequests,0,"instalação não deve baixar capas");
  await page.locator("#pwaOpen").click();await page.locator("#downloadMap").click();
  await page.waitForFunction(()=>document.querySelector("#pwaState")?.textContent.includes("Preparação parcial"),undefined,{timeout:60000});
  failMap=false;await page.locator("#downloadMap").click();
  await page.waitForFunction(()=>document.querySelector("#pwaState")?.textContent.includes("Preparação offline concluída"),undefined,{timeout:60000});
  await page.keyboard.press("Escape");
  await context.setOffline(true);await page.reload();await page.locator("body[data-screen=home]").waitFor();
  await page.locator("#q").fill("Central Farma");await page.locator("#q").press("Enter");
  const item=page.locator("#list .item").first();await item.waitFor();assert.match(await item.innerText(),/Central Farma/i);
  await page.locator("#mapView").click();await page.locator("#map.leaflet-container .dot").first().waitFor();
  assert.deepEqual(errors,[]);
  console.log("OFFLINE OK · núcleo com "+core+" recursos, sem pré-cache de capas; falha cartográfica isolada, retomada e busca/mapa sem rede.");
 }finally{await context.close();s.server.close();}
}
async function updateTabs(browser){
 const os=require("node:os"),{execFileSync}=require("node:child_process");
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),"ls-update-"));let activeRoot=ROOT;
 const s=await serve(()=>activeRoot);
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:"allow",reducedMotion:"reduce"});
 try{
  fs.cpSync(ROOT,temp,{recursive:true,filter:p=>![".git","node_modules","__pycache__"].includes(path.basename(p))});
  const index=path.join(temp,"index.html");fs.writeFileSync(index,fs.readFileSync(index,"utf8").replace("<html ","<html data-audit-release=\"new\" "));
  execFileSync(process.env.PYTHON_PATH||"python3",[path.join(temp,"scripts","gerar_publicacao.py")]);
  const a=await context.newPage();await a.goto(s.url);await a.waitForFunction(()=>!!navigator.serviceWorker.controller,undefined,{timeout:60000});
  const b=await context.newPage();await b.goto(s.url);await b.waitForFunction(()=>!!navigator.serviceWorker.controller,undefined,{timeout:60000});
  const favorite=JSON.parse(fs.readFileSync(path.join(ROOT,"empresas.min.json"),"utf8")).find(d=>!d.oculto&&/central farma/i.test(d.nome||"")).id;
  await a.evaluate(id=>localStorage.setItem("lsfav",JSON.stringify([id])),favorite);
  await a.locator("#q").fill("Central Farma");await a.locator("#q").press("Enter");await a.locator("#list .item").first().waitFor();
  await b.locator("#q").fill("mercado");await b.locator("#q").press("Enter");await b.locator("#list .item").first().waitFor();
  const form=await context.newPage();await form.goto(s.url+"solicitacao.html");
  await form.locator("#mensagem").fill("Rascunho local de teste");
  activeRoot=temp;
  await a.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
  await a.locator("#pwaUpdate").waitFor({timeout:90000});
  await a.locator("#pwaLater").click();
  await a.locator("#pwaUpdate").waitFor({state:"hidden"});
  await a.locator("#info").click();await a.locator("#offlineMenu").click();await a.locator("#pwaResume").click();
  for(const [page,query] of [[a,"Central Farma"],[b,"mercado"]]){
   await page.locator("html[data-audit-release=new]").waitFor({timeout:90000});
   await page.locator("body[data-screen=explore]").waitFor({timeout:60000});
   assert.equal(await page.locator("#q").inputValue(),query);
   assert.equal(await page.locator("#pwaUpdate").isVisible(),false);
   assert.equal(await page.evaluate(()=>sessionStorage.getItem("ls:update-state")),null);
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem("lsfav"))),[favorite]);
  }
  assert.equal(await form.locator("#mensagem").inputValue(),"Rascunho local de teste");
  await context.setOffline(true);await b.reload();await b.locator("html[data-audit-release=new]").waitFor();
  console.log("UPDATE TABS OK · duas abas atualizadas após adiamento, pesquisas preservadas, favorito e formulário intactos, versão nova offline.");
 }finally{await context.close();s.server.close();fs.rmSync(temp,{recursive:true,force:true});}
}
// page.waitForFunction may resolve an async predicate's Promise before
// its boolean value. Poll evaluated booleans explicitly across navigation.
async function pollPage(page,predicate,arg,label,timeout=90000){
 const deadline=Date.now()+timeout;
 while(Date.now()<deadline){
  try{if(await page.evaluate(predicate,arg)===true)return;}
  catch(error){if(!/Execution context was destroyed|Cannot find context|Inspected target navigated/.test(error.message))throw error;}
  await new Promise(resolve=>setTimeout(resolve,250));
 }
 throw new Error("Tempo excedido: "+label);
}
async function migrate(browser){
 if(!baseline)return;
 let activeRoot=baseline;
 const s=await serve(()=>activeRoot);
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:"allow",reducedMotion:"reduce"});
 try{
  let page=await context.newPage();await page.goto(s.url);await page.locator("body[data-screen=home]").waitFor();
  await pollPage(page,async()=>{const reg=await navigator.serviceWorker.getRegistration();const c=navigator.serviceWorker.controller;return !!c&&c===reg?.active&&c.state==="activated";},undefined,"controlador monolítico ativo");
  const legacy=await page.evaluate(async()=>{const keys=await caches.keys();return keys.find(k=>k.includes("interface-20261222-v6"));});assert(legacy,"cache legado deve existir");
  // Store a real ID before updating, then wait for the new controller to
  // claim the existing client, not merely for the old cache to disappear.
  const favorite=JSON.parse(fs.readFileSync(path.join(ROOT,"empresas.min.json"),"utf8")).find(d=>!d.oculto&&/central farma/i.test(d.nome||"")).id;
  await page.evaluate(id=>{localStorage.setItem("lsfav",JSON.stringify([id]));window.legacyController=navigator.serviceWorker.controller;},favorite);
  activeRoot=ROOT;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
  const release=JSON.parse(fs.readFileSync(path.join(ROOT,"release.js"),"utf8").split("self.LS_RELEASE=")[1].trim().replace(/;$/,""));
  await pollPage(page,async ({old,version,coreCount})=>{
   const keys=await caches.keys(),reg=await navigator.serviceWorker.getRegistration();
   const controller=navigator.serviceWorker.controller;
   const key=keys.find(k=>k.startsWith("ls360-v2-")&&k.endsWith("-core-"+version));
   if(!controller||controller===window.legacyController||controller!==reg?.active||controller.state!=="activated"||keys.includes(old)||!key)return false;
   const cache=await caches.open(key);
   return (await cache.keys()).length===coreCount;
  },{old:legacy,version:release.version,coreCount:Object.keys(release.core).length},"núcleo íntegro, cache legado retirado e controlador novo ativado");
  // Verify the exact new shell, then the real navigation response. The old
  // tab may still be displaying a legacy document while the controller changes.
  const cachedNew=await page.evaluate(async()=>{
   const keys=await caches.keys(),k=keys.find(k=>k.startsWith("ls360-v2-")&&k.includes("-core-"));
   if(!k)return {keys,ok:false};
   const cache=await caches.open(k),hit=await cache.match(new URL("index.html",location.href).href);
   return {keys,ok:!!hit&&((await hit.text()).includes('id="pwaOpen"')),entries:(await cache.keys()).length};
  });
  assert(cachedNew.ok,"núcleo migrado deve conter o HTML novo: "+JSON.stringify(cachedNew));
  await page.locator("#pwaOpen").waitFor({timeout:90000});
  await page.locator("body[data-screen=home]").waitFor({timeout:60000});
  assert.equal(await page.locator("#pwaOpen").count(),1,"a aba antiga deve atualizar sem precisar ser fechada");
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem("lsfav"))),[favorite],"favorito deve sobreviver à atualização");
  const mapKept=await page.evaluate(async()=>{const k=(await caches.keys()).find(k=>k.includes("-extra-"));const c=await caches.open(k);return !!await c.match(new URL("vias.geojson",location.href))&&!!await c.match(new URL("mapa.js",location.href));});
  assert(mapKept,"mapa legado compatível deve permanecer disponível");
  await context.setOffline(true);await page.goto(s.url,{waitUntil:"load"});await page.locator("body[data-screen=home]").waitFor();
  assert.equal(await page.locator("#pwaOpen").count(),1,"raiz do guia deve fornecer a versão nova offline");
  await page.locator("#q").fill("Central Farma");await page.locator("#q").press("Enter");await page.locator("#list .item").first().waitFor();
  await page.locator("#mapView").click();await page.locator("#map.leaflet-container .dot").first().waitFor();
  console.log("MIGRATION OK · núcleo antigo removido, recursos compatíveis migrados, favorito preservado, novo mapa e busca offline.");
 }finally{await context.close();s.server.close();}
}
async function versionedUpgrade(browser){
 const previous=process.env.PREVIOUS_DIR;if(!previous)return;
 if(fs.readFileSync(path.join(previous,"release.js"),"utf8")===fs.readFileSync(path.join(ROOT,"release.js"),"utf8")){
  console.log("VERSIONED UPGRADE N/A · manifesto idêntico à versão anterior; testes offline e updateTabs executam separadamente.");return;
 }
 let activeRoot=previous;const s=await serve(()=>activeRoot);
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:"allow",reducedMotion:"reduce"});
 try{
  const page=await context.newPage();
  await page.goto(s.url);await page.locator("body[data-screen=home]").waitFor();
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,undefined,{timeout:60000});
  await page.locator("#pwaOpen").click();await page.locator("#downloadMap").click();
  await page.waitForFunction(()=>document.querySelector("#pwaState")?.textContent.includes("Preparação offline concluída"),undefined,{timeout:90000});
  await page.keyboard.press("Escape");
  const favorite=JSON.parse(fs.readFileSync(path.join(ROOT,"empresas.min.json"),"utf8")).find(d=>!d.oculto&&/central farma/i.test(d.nome||"")).id;
  await page.evaluate(id=>{localStorage.setItem("lsfav",JSON.stringify([id]));localStorage.setItem("lsdark","1");},favorite);
  activeRoot=ROOT;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
  // The published build can expose this control before registration.waiting is synchronized.
  const update=page.locator("#pwaUpdate");await update.waitFor({timeout:90000});
  await update.click();
  // Retry only if the original control is still visible and enabled; never bypass the UI.
  await page.waitForTimeout(1000);
  if(await update.isVisible()&&await update.isEnabled())await update.click();
  await page.locator("#pwaVersion").waitFor({state:"attached",timeout:90000});
  await page.locator("#homeNeighborhoods button").first().waitFor({timeout:90000});
  await page.locator("#pwaUpdate").waitFor({state:"hidden"});
  await page.locator("#pwaOpen").click();
  const expectedRelease=JSON.parse(fs.readFileSync(path.join(ROOT,"release.js"),"utf8").split("self.LS_RELEASE=")[1].trim().replace(/;$/,"")).version;
  await page.waitForFunction(v=>document.querySelector("#pwaVersion").textContent==="Versão ativa: "+v,expectedRelease);
  await page.keyboard.press("Escape");
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem("lsfav"))),[favorite]);
  assert(await page.locator("body").evaluate(el=>el.classList.contains("dark")),"preferência de tema preservada");
  const release=JSON.parse(fs.readFileSync(path.join(ROOT,"release.js"),"utf8").split("self.LS_RELEASE=")[1].trim().replace(/;$/,""));
  const mapKept=await page.evaluate(async paths=>{const key=(await caches.keys()).find(k=>k.includes("-extra-")&&k.includes(paths.version));if(!key)return false;const c=await caches.open(key);return (await Promise.all(paths.map.map(p=>c.match(new URL(p,location.href))))).every(Boolean);},{version:release.version,map:release.map});
  assert(mapKept,"mapa anteriormente preparado completo após atualização");
  const session=await context.newCDPSession(page);const manifest=await session.send("Page.getAppManifest");assert.equal(manifest.errors.filter(e=>e.critical).length,0);
  await context.setOffline(true);await page.reload();await page.locator("#homeNeighborhoods button").first().waitFor();
  await page.locator("#q").fill("Central Farma");await page.locator("#q").press("Enter");await page.locator("#list .item").first().waitFor();
  await page.locator("#mapView").click();await page.locator("#map.leaflet-container .dot").first().waitFor();
  await page.waitForFunction(()=>!document.querySelector("#map").classList.contains("pending"));
  console.log("VERSIONED UPGRADE OK · publicação anterior atualizada; manifesto válido, favorito, tema e mapa preparado offline preservados.");
 }finally{await context.close();s.server.close();}
}

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:["--no-sandbox"]});
 try{if(process.env.PERFORMANCE_ONLY==="versioned"){await versionedUpgrade(browser);}else{if(baseline)await lab(browser,baseline,"before");await lab(browser,ROOT,"after");await offline(browser);await updateTabs(browser);await migrate(browser);await versionedUpgrade(browser);}}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
