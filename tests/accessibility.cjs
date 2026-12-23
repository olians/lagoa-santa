/* Real Chromium QA for WCAG 2.1 AA rules and GitHub Pages subpath.
   Run: npm run test:accessibility. SCREENSHOT_DIR is optional. */
const {chromium}=require("playwright"),axe=require("axe-core");
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),assert=require("node:assert/strict");
const ROOT=path.resolve(__dirname,".."),PREFIX="/lagoa-santa/",OUT=process.env.SCREENSHOT_DIR;
const mime={".js":"text/javascript",".css":"text/css",".html":"text/html",".json":"application/json",".geojson":"application/json",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".woff2":"font/woff2",".woff":"font/woff"};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,"http://localhost"),name=decodeURIComponent(u.pathname);
 if(!name.startsWith(PREFIX)){res.writeHead(404);return res.end();}
 const file=path.resolve(ROOT,name.slice(PREFIX.length)+(name.endsWith("/")?"index.html":""));
 if(!file.startsWith(ROOT+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader("Content-Type",mime[path.extname(file)]||"application/octet-stream");fs.createReadStream(file).pipe(res);
});
const states=[];
async function examine(page,name,width){
 await page.evaluate(()=>document.fonts.ready);
 await page.evaluate(axe.source);
 const report=await page.evaluate(async()=>{const results=await axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}});return results.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
 states.push({name,width,violations:report,overflow});
 if(OUT){fs.mkdirSync(OUT,{recursive:true});await page.screenshot({path:path.join(OUT,width+"-"+name+".png")});}
}
async function run(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const url="http://127.0.0.1:"+server.address().port+PREFIX;
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:["--no-sandbox"]});
  for(const [width,height] of [[390,844],[1366,768]]){
   const context=await browser.newContext({viewport:{width,height},serviceWorkers:"block",colorScheme:"light",reducedMotion:"reduce"});
   await context.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
   const page=await context.newPage(),errors=[],csp=[];
   page.on("pageerror",e=>errors.push(e.message));await page.addInitScript(()=>{window.cspErrors=[];document.addEventListener("securitypolicyviolation",e=>window.cspErrors.push(e.violatedDirective));});
   await page.goto(url);await page.locator("body[data-screen=home]").waitFor();
   await examine(page,"home",width);
   // Actual first keyboard action and visible skip link.
   await page.keyboard.press("Tab");await page.keyboard.press("Enter");assert.equal(await page.evaluate(()=>document.activeElement.id),"q");
   await page.locator("#homeNeighborhoods button").first().click();
   await page.locator("#list .item").first().waitFor();assert(await page.locator("#activeFilters button").count());
   await examine(page,"bairro",width);
   await page.locator("#home").click();await page.locator("#q").fill("Central Farma");await page.locator("#q").press("Enter");await page.locator("#list .item").first().waitFor();
   await examine(page,"busca",width);
   await page.locator("#list .item").first().click();await page.locator("#box[open]").waitFor();await examine(page,"ficha",width);await page.keyboard.press("Escape");await page.locator("#box[open]").waitFor({state:"hidden"});
   if(width<=820)await page.locator("#mapToList").click();
   await page.locator("#filter").click();await page.locator("#filters[open]").waitFor();await examine(page,"filtros",width);await page.keyboard.press("Escape");
   await page.locator("#mapView").click();await page.locator("#map.leaflet-container .dot").first().waitFor();if(width<=820){const map=await page.locator("#map").boundingBox();assert(map.height>=height*.55,"mapa mobile deve ocupar a maior parte da tela");}await page.waitForFunction(()=>!document.querySelector("#map").classList.contains("pending"));await examine(page,"mapa",width);
   await page.locator(width<=820?"#mapToList":"#listView").click();await page.locator("#list .quick-save").first().click();await page.locator("#fav").click();await page.locator("#list .item").first().waitFor();await examine(page,"favoritos",width);
   await page.locator("#list .quick-save").first().click();await page.locator("#list .empty").waitFor();await examine(page,"favoritos-vazios",width);
   await page.locator("#home").click();await page.locator("#theme").click();await page.locator("#toast").waitFor({state:"hidden"});await examine(page,"escuro",width);
   assert(await page.locator("body").evaluate(e=>e.classList.contains("dark")));
   assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>cspErrors),[]);
   await page.goto(url+"privacidade.html");await page.waitForFunction(()=>document.documentElement.dataset.theme==="dark");await examine(page,"privacidade-escura",width);
   await page.goto(url+"guia/");await page.waitForFunction(()=>document.documentElement.dataset.theme==="dark");await examine(page,"guia-escuro",width);
   await page.goto(url+"solicitacao.html");await page.waitForFunction(()=>document.documentElement.dataset.theme==="dark");await examine(page,"solicitacao-escura",width);
   await page.goto(url+"offline.html");await page.waitForFunction(()=>document.documentElement.dataset.theme==="dark");await examine(page,"offline-escuro",width);
   await context.close();
  }
 }finally{await browser?.close();server.close();}
 console.log(JSON.stringify(states,null,2));
 const failures=states.filter(s=>s.violations.length||s.overflow);assert.deepEqual(failures,[],"WCAG/overflow failures");
 console.log("AXE OK: "+states.length+" estados WCAG 2.1 A/AA, sem violações automáticas ou overflow.");
}
run().catch(e=>{console.error(e);process.exitCode=1});
