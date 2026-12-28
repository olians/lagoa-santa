/* LAGO! Run — original artwork, local-only state, no dependencies. */
(() => {
  'use strict';
  const HEIGHT = 144, GROUND = 122, KEY = 'lago-run:record:v1';
  const PHASES = ['sunset','night','dawn','day'];
  const LAYERS = [['background-sky',.07],['background-horizon',.13],['background-lake',.24],['background-vegetation',.48],['background-ground',1]];
  const NAMES = [...LAYERS.map(l=>l[0]),'alfredo-sprites','capi-sprites','coin-sprites','environment-assets',...PHASES.map(p=>'lighting-'+p)];
  const clamp = (n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const overlap = (a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  const load = name => new Promise((resolve,reject)=>{
    const im = new Image();
    im.onload=()=>resolve([name,im]); im.onerror=reject;
    im.src='./lago-run/assets/'+name+'.webp';
  });
  const readBest = ()=>{try { return clamp(Number(localStorage.getItem(KEY))||0,0,999999999); } catch { return 0; }};
  let game;
  async function mount(root) {
    if(game)return;
    const images=Object.fromEntries(await Promise.all(NAMES.map(load)));
    const $=id=>root.querySelector('#'+id);
    const canvas=$('lrCanvas'),ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('Canvas indisponível');
    const panel=$('lrPanel'),status=$('lrStatus'),overlay=$('lrOverlay');
    const start=$('lrStart'),jump=$('lrJump'),pause=$('lrPause');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let state='ready',character='alfredo',best=readBest(),coins=0,score=0,distance=0,elapsed=0;
    let width=320,scale=1,raf=0,last=0,spawn=0,coinSpawn=0,vertical=0,vy=0,airTime=0,crashAt=0;
    let obstacles=[],collectibles=[],particles=[];
    function saveBest(){
      if(score<=best)return;
      best=score;
      try{localStorage.setItem(KEY,String(best));}catch{}
      $('lrBest').textContent=best;
    }
    function scores(){
      $('lrCoins').textContent=coins;$('lrScore').textContent=score;$('lrBest').textContent=Math.max(best,score);
    }
    function resize(){
      const rect=canvas.getBoundingClientRect();if(!rect.width)return;
      width=Math.max(1,rect.width);scale=Math.min(devicePixelRatio||1,2);
      canvas.width=Math.round(width*scale);canvas.height=Math.round(HEIGHT*scale);
      ctx.setTransform(scale,0,0,scale,0,0);ctx.imageSmoothingEnabled=true;
      draw();
    }
    function controls(){
      const running=state==='running';
      start.disabled=running;start.textContent=state==='over'?'Jogar de novo':state==='paused'?'Continuar':'Começar';
      jump.disabled=!running;pause.disabled=!running;
      $('lrAlfredo').disabled=running||state==='paused';$('lrCapi').disabled=running||state==='paused';
      overlay.hidden=running;
    }
    function banner(message){status.textContent=message;overlay.hidden=false;}
    function stopLoop(){cancelAnimationFrame(raf);raf=0;last=0;}
    function schedule(){if(!raf)raf=requestAnimationFrame(tick);}
    function reset(){
      coins=score=distance=elapsed=vertical=vy=airTime=crashAt=0;spawn=1.6;coinSpawn=.7;
      obstacles=[];collectibles=[];particles=[];scores();
    }
    function begin(){
      if(state==='running'||panel.hidden||!isVisible())return;
      if(state!=='paused')reset();
      state='running';controls();canvas.tabIndex=0;canvas.focus({preventScroll:true});schedule();
    }
    function doPause(){
      if(state!=='running')return;
      state='paused';stopLoop();saveBest();controls();banner('Pausado · continue quando quiser');draw();
    }
    function finish(){
      state='over';crashAt=0;saveBest();controls();
      banner('Fim da corrida! '+coins+' moedas · '+score+' pontos');
      start.focus({preventScroll:true});
    }
    function leap(){
      if(state==='running'&&vertical<=.1){vy=285;vertical=.2;airTime=0;}
    }
    function choose(name){
      if(state==='running'||state==='paused')return;
      character=name;$('lrAlfredo').setAttribute('aria-pressed',String(name==='alfredo'));
      $('lrCapi').setAttribute('aria-pressed',String(name==='capi'));
      if(state==='ready')banner('Pronto, '+(name==='alfredo'?'Alfredo':'Capi')+'?');
      draw();
    }
    function player(){
      // Smaller hitboxes exclude the transparent padding and tail.
      const x=Math.max(12,Math.min(34,width*.10));
      return {x:x+(character==='alfredo'?12:15),y:GROUND-vertical-(character==='alfredo'?22:34),w:character==='alfredo'?43:34,h:character==='alfredo'?17:30};
    }
    function update(dt){
      elapsed+=dt; const speed=Math.min(224,112+elapsed*1.35);distance+=speed*dt;
      if(vertical>0||vy>0){airTime+=dt;vertical+=vy*dt;vy-=690*dt;if(vertical<=0){vertical=vy=airTime=0;}}
      spawn-=dt;coinSpawn-=dt;
      if(spawn<=0){
        const types=[[0,27,23],[1,35,29],[2,37,24],[3,33,19],[4,40,24],[5,43,10]];
        const [index,w,h]=types[Math.floor(Math.random()*types.length)];
        obstacles.push({x:width+24,index,w,h,y:GROUND-h});spawn=1.38+Math.random()*.85;
      }
      if(coinSpawn<=0){
        const y=GROUND-(Math.random()<.65?54:23);
        for(let k=0;k<3;k++)collectibles.push({x:width+18+k*31,y,w:17,h:17});
        coinSpawn=2.5+Math.random()*1.6;
      }
      const hit=player();
      for(const o of obstacles)o.x-=speed*dt;
      obstacles=obstacles.filter(o=>o.x+o.w>0);
      for(const c of collectibles){
        c.x-=speed*dt;
        if(!c.taken&&overlap(hit,c)){c.taken=true;coins++;particles.push({x:c.x,y:c.y,t:0});}
      }
      collectibles=collectibles.filter(c=>!c.taken&&c.x+c.w>0);
      for(const p of particles){p.t+=dt;p.x-=speed*dt*.35;}
      particles=particles.filter(p=>p.t<.48);
      score=Math.floor(distance/12)+coins*25;scores();
      if(obstacles.some(o=>overlap(hit,{x:o.x+4,y:o.y+3,w:o.w-8,h:o.h-3})))finish();
    }
    function tile(im,speed,crop){
      const tw=HEIGHT*4, offset=reduce.matches?0:distance*speed;
      const first=Math.floor(offset/tw),dx=-(offset%tw);
      for(let i=0;dx+i*tw<width;i++){
        const x=dx+i*tw, mirror=(first+i)%2!==0;
        ctx.save();ctx.translate(x+(mirror?tw:0),0);if(mirror)ctx.scale(-1,1);
        if(crop)ctx.drawImage(im,0,0,im.width,Math.round(im.height*.29),0,0,tw,HEIGHT);
        else ctx.drawImage(im,0,0,tw,HEIGHT);
        ctx.restore();
      }
    }
    function frame(im,col,row,cw,ch,x,y,w,h){ctx.drawImage(im,col*cw,row*ch,cw,ch,x,y,w,h);}
    function object(index,x,y,w,h){frame(images['environment-assets'],index%4,Math.floor(index/4),80,80,x,y,w,h);}
    function draw(){
      ctx.clearRect(0,0,width,HEIGHT);
      const phase=PHASES[Math.floor(elapsed/28)%PHASES.length];
      tile(phase==='sunset'?images['background-sky']:images['lighting-'+phase],.07,phase!=='sunset');
      for(const [name,speed] of LAYERS.slice(1))tile(images[name],speed);
      // Decoration independent of colliders: all twelve environment cells are used.
      const decoOffset=reduce.matches?0:distance*.48;
      for(let i=0;i<Math.ceil(width/78)+2;i++){
        const n=Math.floor(decoOffset/78)+i,idx=6+(n%6),x=i*78-(decoOffset%78);
        const size=idx===7||idx===9?46:33;object(idx,x,GROUND-16-size,size,size);
      }
      if(phase!=='sunset'){
        ctx.fillStyle={night:'rgba(18,35,80,.45)',dawn:'rgba(255,177,130,.13)',day:'rgba(224,245,255,.09)'}[phase];
        ctx.fillRect(0,0,width,HEIGHT);
      }
      for(const o of obstacles){
        // Atlas objects are bottom aligned; use a square drawing region and
        // scale by the object's source alpha bounds to match intended hitbox.
        const bounds=[[49,25],[68,48],[67,34],[46,30],[72,40],[78,21]][o.index];
        const dw=o.w*80/bounds[0],dh=o.h*80/bounds[1];
        object(o.index,o.x+(o.w-dw)/2,GROUND-dh+dh*2/80,dw,dh);
      }
      const coin=images['coin-sprites'];
      for(const c of collectibles)frame(coin,Math.floor(elapsed*10)%6,0,64,64,c.x-4,c.y-4,25,25);
      for(const p of particles)frame(coin,Math.min(5,Math.floor(p.t/.08)),1,64,64,p.x-5,p.y-5,28,28);
      const row=state==='over'?3:vertical>0?1:state==='running'?0:2;
      const col=row===3?Math.min(5,Math.floor(crashAt*12)):row===1?Math.min(5,Math.floor(airTime*7.5)):row===0?Math.floor(elapsed*11)%6:0;
      const x=Math.max(12,Math.min(34,width*.10)),w=68,h=50;
      frame(images[character+'-sprites'],col,row,104,76,x,GROUND-vertical-h+1,w,h);
    }
    function tick(now){
      raf=0;const dt=last?Math.min(.04,(now-last)/1000):0;last=now;
      if(state==='running'){update(dt);draw();if(state==='running')schedule();else {last=0;schedule();}}
      else if(state==='over'&&crashAt<.5&&!panel.hidden){crashAt+=dt||.016;draw();schedule();}
      else last=0;
    }
    function isVisible(){return !panel.hidden&&root.getClientRects().length>0&&!document.hidden;}
    function openGame(){resize();controls();if(state==='ready')banner('Escolha seu personagem e comece');}
    start.addEventListener('click',begin);jump.addEventListener('click',()=>{leap();canvas.focus({preventScroll:true});});
    pause.addEventListener('click',()=>{doPause();start.focus({preventScroll:true});});
    canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;leap();});
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&state==='running'){e.preventDefault();e.stopPropagation();doPause();start.focus({preventScroll:true});}
      else if((e.code==='Space'||e.key==='ArrowUp')&&state==='running'&&(e.target===canvas||e.target===jump)){
        e.preventDefault();e.stopPropagation();if(!e.repeat)leap();
      }
    });
    $('lrAlfredo').addEventListener('click',()=>choose('alfredo'));$('lrCapi').addEventListener('click',()=>choose('capi'));
    for(const im of root.querySelectorAll('img[data-src]'))im.src=im.dataset.src;
    document.addEventListener('visibilitychange',()=>{if(document.hidden)doPause();});
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)doPause();},{threshold:0}).observe(canvas);
    new MutationObserver(()=>{if(!isVisible())doPause();}).observe(document.body,{attributes:true,attributeFilter:['data-screen','data-surface'],subtree:false});
    window.addEventListener('pagehide',()=>{doPause();saveBest();});
    game={open:openGame,pause:doPause};openGame();
  }
  window.LagoRun={mount,open:()=>game?.open(),pause:()=>game?.pause()};
})();
