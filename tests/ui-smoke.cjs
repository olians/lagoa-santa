/* Browser integration: all requests are served locally, no commercial links are opened. */
const {chromium}=require("playwright");
const http=require("node:http"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const mime={".mp4":"video/mp4",".js":"text/javascript",".css":"text/css",".html":"text/html",".json":"application/json",".geojson":"application/json",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".woff2":"font/woff2",".woff":"font/woff"};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,"http://localhost");
 const f=path.resolve(root,"."+decodeURIComponent(u.pathname==="/"?"/index.html":u.pathname));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader("Content-Type",mime[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res);
});
async function run(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const url="http://127.0.0.1:"+server.address().port;
 let browser;
 try {
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:["--no-sandbox"]});
  {
   const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:"block",reducedMotion:"no-preference"});
   const videos=[];
   page.on("request",r=>{if(/\.mp4(?:\?|$)|\/motion\//.test(r.url()))videos.push(r.url())});
   let release;
   const gate=new Promise(resolve=>{release=resolve});
   await page.route("**/empresas.min.json",async route=>{await gate;await route.continue()});
   await page.goto(url+"/",{waitUntil:"domcontentloaded"});
   await page.locator("#boot").waitFor();
   assert.match(await page.locator("#boot").innerText(),/Carregando guia local/);
   assert.equal(await page.locator("video,.lago-fx,#skipLago,#watchLago,#cinema").count(),0);
   release();
   await page.locator("#boot").waitFor({state:"detached"});
   for(const [tab,screen] of [["fav","saved"],["home","home"],["explore","explore"],["mapTab","map"],["home","home"]]){
    await page.locator("#"+tab).click();
    await page.waitForFunction(s=>document.body.dataset.screen===s,screen);
    assert.equal(await page.locator("video,.lago-fx,#skipLago,#watchLago,#cinema").count(),0);
   }
   assert.deepEqual(videos,[],"nenhum vídeo decorativo deve ser solicitado");
   assert.equal((await page.request.get(url+"/motion/05-urban-transition.mp4")).status(),404);
   console.log("Motion: navegação direta, status de carregamento e galeria removida; zero vídeos decorativos");
   await page.close();
  }
  for(const [width,height] of [[320,700],[360,740],[390,844],[412,915],[768,1024],[1024,768],[1366,768],[1440,900],[1920,1080],[390,420]]){
   const context=await browser.newContext({viewport:{width,height},serviceWorkers:"block",reducedMotion:"reduce"});
   const page=await context.newPage();const errors=[],requests=[];page.on("request",r=>requests.push(new URL(r.url()).pathname));
   page.on("pageerror",err=>errors.push(err.stack||err.message));
   await page.addInitScript(()=>{window.cspErrors=[];document.addEventListener("securitypolicyviolation",e=>window.cspErrors.push(e.violatedDirective));});
   await context.route("**/tile.openstreetmap.org/**",route=>route.abort());
   await page.goto(url);await page.locator("body[data-screen=home]").waitFor();
   const visible=async s=>assert(await page.locator(s).isVisible(),s+" deve estar visível");
   const inside=async s=>{
    const b=await page.locator(s).boundingBox();assert(b&&b.x>=-1&&b.x+b.width<=width+1,s+" fora da largura "+width);
   };
   for(const s of ["#primaryNav","#home","#explore","#mapTab","#fav","#find","#filter","#theme"]){await visible(s);await inside(s);}
   assert.equal(await page.locator("body").getAttribute("data-surface"),width<=820?"list":"split");
   assert(!requests.some(u=>/leaflet\.js|mapa\.js|vias\.geojson/.test(u)),"mapa não deve carregar na abertura inicial");
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"overflow horizontal");
   if(width===390||width===1366){
    assert(!requests.some(u=>/lago-run\.js|sprites\.webp/.test(u)),"jogo deve carregar sob demanda");
    await page.locator("#lrOpen").click();await page.locator("#lrStart:enabled").waitFor();
    await page.locator("#lrCapi").click();assert.equal(await page.locator("#lrCapi").getAttribute("aria-pressed"),"true");
    await page.locator("#lrStart").click();await page.keyboard.press("Space");
    await page.waitForFunction(()=>Number(document.querySelector("#lrScore").textContent)>0);
    await page.locator("#lrPause").click();assert.match(await page.locator("#lrStatus").innerText(),/Pausado/);
    await page.locator("#lrStart").click();await page.locator("#lrJump").click();
    await page.locator("#lrClose").click();assert(!(await page.locator("#lrPanel").isVisible()));
    assert(Number(await page.evaluate(()=>localStorage.getItem("lago-run:record:v1")))>0);
    await page.locator("#lrOpen").click();await page.locator("#lrStart:enabled").waitFor();
    assert.match(await page.locator("#lrStatus").innerText(),/Pausado/);
    await page.locator("#lrClose").click();
   }
   await page.locator("#q").fill("Central Farma");await page.locator("#q").press("Enter");
   const first=page.locator("#list .item").first();await first.waitFor();
   assert.match(await first.innerText(),/Central Farma/i);
   assert(await page.locator("#list .quick a[href^='tel:']").first().isVisible());
   const selectedId=await first.getAttribute("data-id");
   await first.click();await page.locator("#box[open]").waitFor();
   // A reviewed logo remains visible, without any remote image request.
   await page.waitForFunction(()=>document.querySelector("#detail .heroicon img.capa")?.naturalWidth>0);
   assert.equal(await page.locator("#detail .heroicon img.capa").getAttribute("src"),"capas/centralfarmad.svg");
   assert.equal(await page.locator("body").getAttribute("data-surface"),width<=820?"map":"split");
   // The selected point, not a nearby aggregate marker, must be at the
   // actual map center. Leaflet's single-pin anchor is (22,45).
   await page.waitForFunction(id=>{
    const map=document.querySelector("#map"),pin=map.querySelector(".selected-pin[data-record-id='"+id+"']");
    if(!pin)return false;
    const m=map.getBoundingClientRect(),p=pin.getBoundingClientRect();
    return Math.abs(p.left+22-(m.left+m.width/2))<=10&&Math.abs(p.top+45-(m.top+m.height/2))<=10;
   },selectedId);
   await page.keyboard.press("Escape");await page.locator("#box[open]").waitFor({state:"hidden"});
   assert.equal(await page.locator("#q").inputValue(),"Central Farma");
   await page.waitForFunction(mobile=>document.activeElement===document.querySelector(mobile?"#mapToList":"#list .item"),width<=820);
   if(width<=820)await page.locator("#mapToList").click();
   await page.locator("#mapView").click();assert.equal(await page.locator("body").getAttribute("data-surface"),width<=820?"map":"split");
   await visible("#map");if(width<=820&&height>=700){const b=await page.locator("#map").boundingBox();assert(b.height>=height*.55,"mapa deve ocupar a maior parte da tela mobile");}await page.locator("#map.leaflet-container .dot").first().waitFor();await inside("#mapToolbar");
   await page.locator(width<=820?"#mapToList":"#listView").click();await visible("#list .item");
   assert.equal(await page.locator("#q").inputValue(),"Central Farma");
   await page.locator("#list .quick-save").first().click();
   await page.locator("#fav").click();await visible("#list .item");
   await page.locator("#list .quick-save").first().click();
   await page.locator("#explore").click();assert.equal(await page.locator("#q").inputValue(),"Central Farma");
   await page.locator("#filter").click();await visible("#filters");await inside("#filters");
   await page.locator("#bairroSearch").fill("lundceia");
   assert((await page.locator("#bairro option").allTextContents()).some(t=>/Lundcéia/i.test(t)));
   await page.keyboard.press("Escape");await page.locator("#filters[open]").waitFor({state:"hidden"});
   await page.locator("#home").click();
   await page.locator("#homeNear").click();await visible("#locationDialog");
   await page.locator("#chooseBairro").click();await visible("#filters");
   await page.keyboard.press("Escape");
   await page.locator("#theme").click();assert(await page.locator("body").evaluate(el=>el.classList.contains("dark")));
   assert.deepEqual(errors,[],"erros JavaScript");
   assert.deepEqual(await page.evaluate(()=>window.cspErrors),[],"violações de CSP");
   console.log("OK "+width+"x"+height+" · navegação, busca, ficha, mapa, salvos, filtros, consentimento, tema e overflow");
   if(width===390&&height===844){
    const unmapped=JSON.parse(fs.readFileSync(path.join(root,"empresas.min.json"),"utf8")).find(d=>!d.oculto&&!Number.isFinite(d.latitude));
    await page.goto(url+"/index.html#id="+encodeURIComponent(unmapped.id));
    await page.locator("#box[open]").waitFor();
    assert.equal(await page.locator("body").getAttribute("data-surface"),"list");
    assert.match(await page.locator("#detail").innerText(),/Sem ponto cadastrado para mostrar no mapa/);
    assert.equal(await page.locator("#pinpoint").count(),0);
    // A photograph removed by the review leaves the business, neutral icon and links available.
    await page.goto(url+"/index.html?cover-review=1#id=8f3edb44-c0aa-4bc0-ac20-8a033a97f3e6");
    await page.locator("#box[open]").waitFor();
    assert.match(await page.locator("#detail h2").innerText(),/Ana Marinho Fotografia/i);
    assert.equal(await page.locator("#detail .heroicon img.capa").count(),0);
    assert.equal(await page.locator("#detail .heroicon svg").count(),1);
    assert.equal(await page.locator("#detail h2 .digital-presence").count(),0);
    assert.equal((await page.request.get(url+"/capas/anamarinhofotografia.svg")).status(),404);
    console.log("Capas: logo revisado visível, fotografia retirada e ficha preservada");
   }
   await context.close();
  }
 } finally {if(browser)await browser.close();server.close();}
}
run().catch(err=>{console.error(err);process.exitCode=1;});
