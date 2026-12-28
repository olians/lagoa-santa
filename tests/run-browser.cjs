// Isolate the game in its real markup with the production worker and a small core.
const {chromium}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const html=fs.readFileSync('index.html','utf8');
const section=html.match(/<section id="lagoRun"[\s\S]*?<\/section>/)[0];
const fixture='<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="lago-run.css">'+section+'<script src="lago-run-loader.js"></script>';
const manifest=JSON.parse(fs.readFileSync('release.js','utf8').trim().split('self.LS_RELEASE=')[1].slice(0,-1));
const files=new Map([['index.html',fixture],['sw.js',fs.readFileSync('sw.js')]]);
for(const key of [...Object.keys(manifest.core),...Object.keys(manifest.extra)])
 if(key.startsWith('lago-run'))files.set(key,fs.readFileSync(key));
manifest.core={'index.html':createHash('sha1').update('blob '+Buffer.byteLength(fixture)+'\0'+fixture).digest('hex'),
 'lago-run.css':manifest.core['lago-run.css'],'lago-run-loader.js':manifest.core['lago-run-loader.js']};
for(const n of [1,2]){
 const path='lago-run/audio/quest-'+n+'.mp3';
 files.set(path,fs.readFileSync(path));
}
files.set('release.js','self.LS_RELEASE='+JSON.stringify(manifest));
const server=http.createServer((req,res)=>{
 const name=req.url.slice(1)||'index.html';
 if(!files.has(name))return res.writeHead(404).end();
 res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.mp3')?'audio/mpeg':name.endsWith('.webp')?'image/webp':'text/html');
 if(name.endsWith('.mp3')&&req.headers.range){
   const bytes=files.get(name),start=Number(req.headers.range.split('=')[1].split('-')[0]);
   res.writeHead(206,{'Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+(bytes.length-1)+'/'+bytes.length,'Content-Length':bytes.length-start});
   return res.end(bytes.subarray(start));
 }
 res.end(files.get(name));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({hasTouch:true});
 page.setDefaultTimeout(5000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
   const AudioClass=window.Audio;
   window.Audio=class extends AudioClass{constructor(){super();window.song=this;}};
   window.cues=[];
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){window.cues.push(args[1]);return start.apply(this,args);};
 });
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});
 await page.reload();
 await page.locator('#lrOpen').tap();await page.waitForSelector('#lrStart:enabled');
 assert(await page.evaluate(()=>!window.song.src));
 for(const width of [320,360,390,768,1366]){
   await page.setViewportSize({width,height:700});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('.lr-top').scrollWidth<=innerWidth));
   await page.locator('#lrStart').tap();await page.locator('#lrCanvas').tap();
   await page.waitForFunction(()=>Number(document.querySelector('#lrScore').textContent)>0);
   await page.locator('#lrPause').tap();
   if(process.env.SHOTS)await page.screenshot({path:'width-'+width+'.png'});
 }
 await page.waitForFunction(()=>window.song.readyState>=2);
 assert(await page.evaluate(()=>window.song.paused));
 await page.locator('#lrStart').tap();
 await page.waitForFunction(()=>window.song.currentTime>0);
 await page.locator('#lrMusic').tap();
 assert(await page.evaluate(()=>window.song.paused));
 await page.locator('#lrMusic').tap();
 await page.evaluate(()=>{window.song.currentTime=window.song.duration-.25;});

 await page.waitForFunction(()=>window.song.src.endsWith('quest-2.mp3')&&window.song.currentTime>0);
 await page.locator('#lrJump').tap();
 await page.waitForFunction(()=>window.cues.includes(0));
 await page.waitForFunction(()=>window.cues.includes(.9),null,{timeout:15000});
 assert(await page.evaluate(()=>window.song.paused&&window.cues.includes(.6)&&window.cues.includes(.4)));
 await page.locator('#lrEffects').tap();
 await page.locator('#lrMusic').tap();
 await page.locator('#lrStart').tap();
 assert(await page.evaluate(()=>window.song.paused));
 await page.locator('#lrPause').tap();
 await page.locator('#lrEffects').tap();await page.locator('#lrMusic').tap();
 console.log('Audio cues, mute, track switch and pause OK');
 await page.context().setOffline(true);await page.reload();
 await page.locator('#lrOpen').tap();await page.locator('#lrStart').tap();
 await page.waitForFunction(()=>Number(document.querySelector('#lrScore').textContent)>0);
 await page.locator('#lrClose').tap();
 assert(await page.evaluate(()=>window.song.paused));
 assert.deepEqual(errors,[]);
 console.log('Touch, resize, offline replay OK');
 // Exercise the real Canvas compositor with a synthetic second scenery.
 // The test panorama reuses an original texture; it is never shipped as a new attraction.
 const scenes=await browser.newContext({viewport:{width:390,height:700},serviceWorkers:'block'});
 const visual=await scenes.newPage();
 visual.on('pageerror',e=>errors.push(e.message));
 const source=files.get('lago-run.js').toString()
   .replace("length:5400}","length:5400}, {id:'test',type:'panorama',panorama:'background-horizon',length:5400}")
   .replace("game={open:","window.testScenery=(d)=>{distance=d;draw();const l=sceneryLayers.get('orla');const a=l.water.im.getContext('2d').getImageData(0,0,l.water.im.width,l.water.im.height).data;let min=255;for(let i=3;i<a.length;i+=4)min=Math.min(min,a[i]);return {id:sceneryAt(d).scene.id,blend:sceneryAt(d).blend,waterAlpha:min};};game={open:");
 assert(source.includes("id:'test'")&&source.includes("window.testScenery="));
 await visual.route('**/lago-run.js',r=>r.fulfill({contentType:'text/javascript',body:source}));
 await visual.goto('http://127.0.0.1:'+server.address().port);
 await visual.locator('#lrOpen').click();await visual.waitForFunction(()=>!!window.testScenery);
 for(const [d,id,blend] of [[0,'orla',0],[3000,'orla',0],[5240,'orla',.5],[5400,'test',0],[10640,'test',.5],[10800,'orla',0]]){
   const result=await visual.evaluate(d=>window.testScenery(d),d);
   assert.equal(result.id,id);assert.equal(result.blend,blend);
   assert(result.waterAlpha>=250,'water tile must stay opaque at the shoreline');
 }
 assert.deepEqual(errors,[]);
 await scenes.close();
 console.log('Continuous opaque water and automatic landscape transitions OK');

 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
