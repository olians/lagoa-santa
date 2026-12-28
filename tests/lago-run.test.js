const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const engine=fs.readFileSync(require.resolve('../lago-run.js'),'utf8');
function harness(randomValue=.1,width=390){
 const callbacks=new Map(),storage=new Map(),elements=new Map(),drawn=new Set();let now=0,id=0;
 const noop=()=>{};
 function el(name){
  if(!elements.has(name)){
   const listeners={},attrs={};
   elements.set(name,{textContent:'',hidden:false,disabled:false,style:{},dataset:{},addEventListener:(n,f)=>listeners[n]=f,
    fire:(n,e={})=>listeners[n]?.({target:elements.get(name),preventDefault:noop,stopPropagation:noop,...e}),
    setAttribute:(k,v)=>attrs[k]=v,getAttribute:k=>attrs[k],focus:noop,getBoundingClientRect:()=>({width}),
    getContext:()=>new Proxy({drawImage:(im)=>drawn.add(im.src)},{get:(a,k)=>a[k]||noop})});
  }return elements.get(name);
 }
 const root={querySelector:s=>el(s.slice(1)),querySelectorAll:()=>[],getClientRects:()=>[{}],addEventListener:(n,f)=>root[n]=f};
 const document={body:{},hidden:false,addEventListener:(n,f)=>document[n]=f};
 const win={addEventListener:noop};
 const random=Object.create(Math);random.random=typeof randomValue==="function"?randomValue:()=>randomValue;
 const ctx={window:win,document,Image:class {set src(s){this._src=s;this.width=1024;this.height=256;queueMicrotask(()=>this.onload());}get src(){return this._src;}},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},Math:random,devicePixelRatio:1,
  matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}},IntersectionObserver:class{observe(){}},MutationObserver:class{observe(){}},
  requestAnimationFrame:f=>{callbacks.set(++id,f);return id;},cancelAnimationFrame:i=>callbacks.delete(i)};
 vm.runInNewContext(engine.replace("game={open:", "window.LagoRun.read=()=>({models,props,lighting,boxes,vertical,prep,state,obstacles,speed,x:center(),coins:collectibles,particles,decorations,sceneryAt,geometry:{SHORE,VERGE,PATH_EDGE,GROUND},requiredAssets:[...NAMES,...EXTRA],distance});game={open:"),ctx);
 const step=(ms)=>{for(let t=0;t<ms;t+=16){now+=16;const f=[...callbacks.values()];callbacks.clear();f.forEach(v=>v(now));}};
 const frame=ms=>{now+=ms;const fs=[...callbacks.values()];callbacks.clear();fs.forEach(f=>f(now));};
 return {frame,el,root,document,api:win.LagoRun,step,storage,drawn,callbacks};
}
test('LAGO! Run: gameplay, character selection, local record, keyboard, touch, pause and restart',async()=>{
 const h=harness();await h.api.mount(h.root);
 const {el,step,api,storage,drawn}=h;
 assert.equal(el('lrStart').disabled,false);
 assert.equal(h.callbacks.size,0,'no animation before play');
 el('lrCapi').fire('click');assert.equal(el('lrCapi').getAttribute('aria-pressed'),'true');
 el('lrStart').fire('click');step(300);assert(el('lrStart').disabled);assert(+el('lrScore').textContent>0);
 h.root.keydown({key:'ArrowUp',target:el('lrCanvas'),preventDefault(){},stopPropagation(){}});step(500);
 el('lrPause').fire('click');assert.match(el('lrStatus').textContent,/Pausado/);
 const score=el('lrScore').textContent;step(500);assert.equal(el('lrScore').textContent,score);
 assert.equal(storage.get('lago-run:record:v1'),String(score));
 el('lrStart').fire('click');step(9000);assert.match(el('lrStatus').textContent,/Fim da corrida/);
 assert.equal(el('lrCapi').disabled,false);assert(drawn.has('./lago-run/assets/capi-sprites.webp'));
 const best=+el('lrBest').textContent;el('lrAlfredo').fire('click');el('lrStart').fire('click');step(100);
 el('lrCanvas').fire('pointerdown',{button:0});step(300);assert(drawn.has('./lago-run/assets/alfredo-sprites.webp'));
 h.document.hidden=true;h.document.visibilitychange();assert.match(el('lrStatus').textContent,/Pausado/);
 assert(+el('lrBest').textContent>=best);api.pause();
});
test('LAGO! Run: original assets, optional engine, no third-party URLs',()=>{
 const assets=fs.readdirSync(require.resolve('../lago-run.js').replace(/lago-run\.js$/,'lago-run/assets'));
 assert(assets.length>=15);
 const manifest=JSON.parse(fs.readFileSync(require.resolve('../release.js'),'utf8').split('self.LS_RELEASE=')[1].trim().slice(0,-1));
 assert(manifest.extra['lago-run.js']);assert(manifest.core['lago-run-loader.js']);
 for(const a of assets)assert(manifest.extra['lago-run/assets/'+a]);
 assert.equal(engine.split('fetch(').length,2);
 assert(engine.includes("fetch(base+'fx.mp3')")&&manifest.extra['lago-run/audio/fx.mp3']);
 assert(!/https?:\/\/|sendBeacon\(/.test(engine));
});

test('LAGO! Run: collecting coins adds points and saves a record',async()=>{
 const h=harness(.9);await h.api.mount(h.root);
 h.el('lrCapi').fire('click');h.el('lrStart').fire('click');
 h.step(4200);
 assert(Number(h.el('lrCoins').textContent)>0,'ground-level coin must be collectable');
 assert(Number(h.el('lrScore').textContent)>=25);
 h.api.pause();assert(Number(h.storage.get('lago-run:record:v1'))>=25);
});

test('Flight and landing agree across refresh rates, buffer only near touchdown',async()=>{
 for(const rate of [30,60,120]){
  const h=harness();await h.api.mount(h.root);
  h.el('lrStart').fire('click');h.frame(10);h.el('lrCanvas').fire('pointerdown',{button:0});
  let peak=0;
  for(let i=0;i<rate;i++){
   h.frame(1000/rate);peak=Math.max(peak,h.api.read().vertical);
   if(i===Math.floor(rate*.4))h.el('lrJump').fire('click');
  }
  assert(Math.abs(peak-54.84)<.12);
  assert.equal(h.api.read().vertical,0);
  h.el('lrJump').fire('click');
  for(let i=0;i<rate*.8;i++)h.frame(1000/rate);
  h.el('lrJump').fire('click');h.step(190);assert(h.api.read().vertical>15);
 }
});
test('All six obstacle types, both characters, narrow and wide screens',async()=>{
 for(const width of [280,580])for(const id of ['lrAlfredo','lrCapi']){
  let seed=21;
  const h=harness(()=>((seed=(seed*16807)%2147483647)/2147483647),width);
  await h.api.mount(h.root);h.el(id).fire('click');h.el('lrStart').fire('click');
  const seen=new Set(),route=[];
  for(let j=0;j<3600;j++){
   const {obstacles,speed,x,vertical,prep,state,coins,particles,distance,sceneryAt}=h.api.read();
   const stage=sceneryAt(distance).scene.id;
   if(route.at(-1)!==stage)route.push(stage);
   assert.equal(state,'running',JSON.stringify({width,id,j,obstacles,speed,x,vertical}));
   assert(obstacles.length<6&&coins.length<18&&particles.length<16);
   const o=obstacles.find(o=>o.x+o.w/2>x);
   if(o){
    seen.add(o.index);
    if(o.h&&!vertical&&!prep&&(o.x+o.w/2-x)/speed<.46)h.el('lrJump').fire('click');
   }
   h.frame(1000/30);
  }
  assert.equal(seen.size,6);
  assert.deepEqual(route.slice(0,7),['orla','lapinha','sumidouro','orla','lapinha','sumidouro','orla']);
 }
});
test('Sprite scale, atlas contact, collision geometry and cyclic lighting',async()=>{
 const h=harness();await h.api.mount(h.root);
 const {models,props,lighting,boxes}=h.api.read();
 assert(models.alfredo.scale*93>models.capi.scale*91*1.4);
 assert(models.alfredo.scale*29<models.capi.scale*56);
 for(const [i,p] of props.entries()){
  assert.equal(p.sy+p.h,Math.floor(i/4)*80+78);
  assert(p.sx+p.w<=80*(i%4+1));assert(p.base===(i<6?132:118.6));
 }
 assert.deepEqual([0,13,26,39,52].map(t=>lighting(t).i),[0,1,2,3,0]);
 assert.equal(lighting(26).night,1);
 for(let i=1;i<=52*60;i++)assert(Math.abs(lighting(i/60).night-lighting((i-1)/60).night)<.003);
 const a=boxes();h.el('lrCapi').fire('click');assert(boxes()[0].h>a[0].h);
 h.el('lrStart').fire('click');h.el('lrJump').fire('click');h.step(400);
 assert(boxes().every(b=>b.y+b.h<84));
});


test('Orla: continuous shore, anchored props and extensible landscape route',async()=>{
 const h=harness();await h.api.mount(h.root);
 const {props,geometry:g,decorations,sceneryAt,requiredAssets}=h.api.read();
 assert(g.SHORE<g.VERGE&&g.VERGE<g.PATH_EDGE&&g.PATH_EDGE<g.GROUND);
 for(let d=0;d<40000;d+=37){
  const decor=decorations(d);
  assert.equal(sceneryAt(d).scene.id,['orla','lapinha','sumidouro'][Math.floor(d/2700)%3]);
  assert.equal(sceneryAt(d).blend,Math.max(0,(d%2700-2380)/320));
  for(const {id,x,k} of decor){
   assert([6,7,8,9,10].includes(id),'no bridge in the lagoon');
   assert(props[id].base>=g.VERGE&&props[id].base<=g.PATH_EDGE);
   assert.equal(props[id].rate,1);
   assert(Number.isFinite(x)&&k>0);
  }
 }
 const scenes=[{id:'orla',length:5400},{id:'gruta-teste',length:5400}];
 assert.equal(sceneryAt(0,scenes).scene.id,'orla');
 assert.equal(sceneryAt(5240,scenes).blend,.5);
 assert.equal(sceneryAt(5400,scenes).scene.id,'gruta-teste');
 assert.equal(sceneryAt(10800,scenes).scene.id,'orla');
 for(const name of requiredAssets){
  assert(fs.existsSync(require.resolve('../lago-run.js').replace(/lago-run\.js$/,'lago-run/assets/'+name+'.webp')));
 }
});
