const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const engine=fs.readFileSync(require.resolve('../lago-run.js'),'utf8');
function harness(randomValue=.1){
 const callbacks=new Map(),storage=new Map(),elements=new Map(),drawn=new Set();let now=0,id=0;
 const noop=()=>{};
 function el(name){
  if(!elements.has(name)){
   const listeners={},attrs={};
   elements.set(name,{textContent:'',hidden:false,disabled:false,style:{},dataset:{},addEventListener:(n,f)=>listeners[n]=f,
    fire:(n,e={})=>listeners[n]?.({target:elements.get(name),preventDefault:noop,stopPropagation:noop,...e}),
    setAttribute:(k,v)=>attrs[k]=v,getAttribute:k=>attrs[k],focus:noop,getBoundingClientRect:()=>({width:390}),
    getContext:()=>new Proxy({drawImage:(im)=>drawn.add(im.src)},{get:(a,k)=>a[k]||noop})});
  }return elements.get(name);
 }
 const root={querySelector:s=>el(s.slice(1)),querySelectorAll:()=>[],getClientRects:()=>[{}],addEventListener:(n,f)=>root[n]=f};
 const document={body:{},hidden:false,addEventListener:(n,f)=>document[n]=f};
 const win={addEventListener:noop};
 const random=Object.create(Math);random.random=()=>randomValue;
 const ctx={window:win,document,Image:class {set src(s){this._src=s;this.width=1024;this.height=256;queueMicrotask(()=>this.onload());}get src(){return this._src;}},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},Math:random,devicePixelRatio:1,
  matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}},IntersectionObserver:class{observe(){}},MutationObserver:class{observe(){}},
  requestAnimationFrame:f=>{callbacks.set(++id,f);return id;},cancelAnimationFrame:i=>callbacks.delete(i)};
 vm.runInNewContext(engine,ctx);
 const step=(ms)=>{for(let t=0;t<ms;t+=16){now+=16;const f=[...callbacks.values()];callbacks.clear();f.forEach(v=>v(now));}};
 return {el,root,document,api:win.LagoRun,step,storage,drawn,callbacks};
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
test('LAGO! Run: 15 optimized assets and optional engine, no third-party URLs',()=>{
 const assets=fs.readdirSync(require.resolve('../lago-run.js').replace(/lago-run\.js$/,'lago-run/assets'));
 assert.equal(assets.length,15);
 const manifest=JSON.parse(fs.readFileSync(require.resolve('../release.js'),'utf8').split('self.LS_RELEASE=')[1].trim().slice(0,-1));
 assert(manifest.extra['lago-run.js']);assert(manifest.core['lago-run-loader.js']);
 for(const a of assets)assert(manifest.extra['lago-run/assets/'+a]);
 assert(!/https?:\/\/|fetch\(|sendBeacon\(/.test(engine));
});

test('LAGO! Run: collecting coins adds points and saves a record',async()=>{
 const h=harness(.9);await h.api.mount(h.root);
 h.el('lrCapi').fire('click');h.el('lrStart').fire('click');
 h.step(4200);
 assert(Number(h.el('lrCoins').textContent)>0,'ground-level coin must be collectable');
 assert(Number(h.el('lrScore').textContent)>=25);
 h.api.pause();assert(Number(h.storage.get('lago-run:record:v1'))>=25);
});
