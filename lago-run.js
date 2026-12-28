/* LAGO! Run — original artwork, local-only state, no dependencies. */
(() => {
  'use strict';
  const HEIGHT = 144, GROUND = 132, KEY = 'lago-run:record:v1';
  const PHASES = ['day','sunset','night','dawn'];
  // World distance controls the loop. All stages share one simulation.
  const SCENES = [
    {id:'orla',name:'Orla da Lagoa Central',length:2700},
    {id:'lapinha',name:'Gruta da Lapinha',length:2700},
    {id:'sumidouro',name:'Sumidouro',length:2700}
  ];
  const EXTRA=['lapinha-porta','lapinha-cave','lapinha-piso','lapinha-teto',
    'sumidouro-mirante','sumidouro-horizon','sumidouro-lake','sumidouro-ground',
    'sumidouro-vegetation','sumidouro-sky'];
  const SHORE = 82, VERGE = 114, PATH_EDGE = 120;
  const NAMES = [...new Set(['background-sky','background-vegetation','background-ground',
    'background-horizon','background-lake',
    'alfredo-sprites','capi-sprites','coin-sprites','environment-assets'])];
  // Scene selection stays independent of the day/night cycle and gameplay.
  function sceneryAt(distance,scenes=SCENES){
    const total=scenes.reduce((sum,s)=>sum+s.length,0);
    let position=((distance%total)+total)%total;
    for(let i=0;i<scenes.length;i++){
      const scene=scenes[i];
      if(position<scene.length)return {scene,position,next:scenes[(i+1)%scenes.length],
        blend:scenes.length>1?Math.max(0,(position-(scene.length-320))/320):0};
      position-=scene.length;
    }
  }
  const clamp = (n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const overlap = (a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  const load = name => new Promise((resolve,reject)=>{
    const im = new Image();
    im.onload=()=>resolve([name,im]); im.onerror=reject;
    im.src='./lago-run/assets/'+name+'.webp';
  });
  const readBest = ()=>{try { return clamp(Number(localStorage.getItem(KEY))||0,0,999999999); } catch { return 0; }};
  // Music streams from a single media element. Only the short effects bank
  // is decoded into memory. Failure of either path must never block a run.
  function createSound(root,playing){
    const silent={start(){},stop(){},effect(){},finish(){}};
    if(!window.Audio||!document.createElement)return silent;
    const base='./lago-run/audio/';
    const cues={jump:[0,.35],coin:[.4,.15],impact:[.6,.25],over:[.9,1.43]};
    const music=new window.Audio();
    music.preload='none';
    music.volume=.46;
    const active=new Set();
    let context,bank,pending,track=1,idle;
    function option(id,label){
      const button=document.createElement('button');
      const key='lago-run:'+id;
      button.type='button';button.id=id;
      let on=true;
      try{on=localStorage.getItem(key)!=='off';}catch{}
      function render(){
        button.setAttribute('aria-pressed',String(on));
        button.setAttribute('aria-label',label);
        button.textContent=label+(on?' ✓':' ×');
      }
      render();
      button.addEventListener('click',()=>{
        on=!on;render();
        try{localStorage.setItem(key,on?'on':'off');}catch{}
        if(!on){
          if(id==='lrMusic')music.pause();else cancelEffects();
        }else if(playing())start();
        else if(id==='lrEffects'){unlock(false);loadBank();}
        if(playing())root.querySelector('#lrCanvas').focus({preventScroll:true});
      });
      root.querySelector('.lr-actions').append(button);
      return ()=>on;
    }
    const wantsMusic=option('lrMusic','Música');
    const wantsFX=option('lrEffects','Efeitos');
    function unlock(resume=true){
      try{
        const AudioEngine=window.AudioContext||window.webkitAudioContext;
        if(!context&&AudioEngine){
          context=new AudioEngine({latencyHint:'interactive'});
          const gain=context.createGain();gain.gain.value=.46;
          gain.connect(context.destination);
          context.createMediaElementSource(music).connect(gain);
          music.volume=1;
        }
        if(context&&resume&&context.state!=='running')context.resume().catch(()=>{});
        if(context&&!resume)context.suspend().catch(()=>{});
      }catch{/* Native media playback remains available. */}
    }
    function loadBank(){
      if(!context||bank||pending||!wantsFX())return;
      pending=fetch(base+'fx.mp3').then(r=>{
        if(!r.ok)throw Error('audio');
        return r.arrayBuffer();
      }).then(data=>context.decodeAudioData(data)).then(buffer=>{bank=buffer;})
        .catch(()=>{}).finally(()=>{pending=null;});
    }
    function cancelEffects(){
      for(const source of active)source.stop();
      active.clear();
    }
    function effect(name,delay=0){
      if(!bank||!wantsFX()||context.state!=='running')return;
      const [offset,duration]=cues[name];
      const source=context.createBufferSource();
      source.buffer=bank;source.connect(context.destination);
      source.onended=()=>{source.disconnect();active.delete(source);};
      active.add(source);
      source.start(context.currentTime+delay,offset,duration);
    }
    function start(){
      clearTimeout(idle);
      if(!playing()||(!wantsMusic()&&!wantsFX()))return;
      unlock();loadBank();
      if(!wantsMusic())return;
      if(!music.src||music.error)music.src=base+'quest-'+track+'.mp3';
      music.play().catch(()=>{});
    }
    music.addEventListener('ended',()=>{
      track=3-track;
      music.removeAttribute('src');
      if(playing()&&wantsMusic())start();
    });
    function stop(){
      music.pause();cancelEffects();
      clearTimeout(idle);
      if(context)idle=setTimeout(()=>{
        if(!playing()&&context.state==='running')context.suspend().catch(()=>{});
      },1800);
    }
    function finish(){stop();effect('impact');effect('over',.19);}
    // Decode the small bank when the player opens the panel. No music
    // request and no audible playback before the first user start.
    if(wantsFX()){unlock(false);loadBank();}
    return {start,stop,effect,finish};
  }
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
    let width=320,scale=1,raf=0,last=0,spawn=0,vertical=0,vy=0,crashAt=0;
    let obstacles=[],collectibles=[],particles=[];
    const sound=createSound(root,()=>state==='running'&&isVisible());
    function saveBest(){
      if(score<=best)return;
      best=score;
      try{localStorage.setItem(KEY,String(best));}catch{}
      $('lrBest').textContent=best;
    }
    let shownCoins=-1,shownScore=-1;
    function scores(){
      if(shownCoins!==coins){$('lrCoins').textContent=shownCoins=coins;}
      if(shownScore!==score){
        $('lrScore').textContent=shownScore=score;
        if(score>=best||score===0)$('lrBest').textContent=Math.max(best,score);
      }
    }
    function resize(){
      const rect=canvas.getBoundingClientRect();if(!rect.width)return;
      const zoom=(rect.height||HEIGHT)/HEIGHT;
      const before=center();
      width=Math.max(1,rect.width/zoom);
      const shift=center()-before;
      for(const group of [obstacles,collectibles,particles])for(const item of group)item.x+=shift;
      scale=Math.min(devicePixelRatio||1,2)*zoom;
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
      coins=score=distance=elapsed=vertical=vy=crashAt=remainder=prep=land=buffer=stride=0;spawn=.95;speed=130;
      obstacles=[];particles=[];
      collectibles=[0,1,2].map(i=>({x:width+12+i*28,y:GROUND-23,w:16,h:16}));
      scores();
    }
    function begin(){
      if(state==='running'||panel.hidden||!isVisible())return;
      if(state!=='paused'){stopLoop();reset();}
      state='running';sound.stop();sound.start();controls();canvas.tabIndex=0;canvas.focus({preventScroll:true});schedule();
    }
    function doPause(){
      sound.stop();
      if(state!=='running'){stopLoop();return;}
      state='paused';stopLoop();saveBest();controls();banner('Pausado · continue quando quiser');draw();
    }
    function finish(){
      state='over';sound.finish();crashAt=0;vy=0;saveBest();controls();
      banner('Fim da corrida! '+coins+' moedas · '+score+' pontos');
      start.focus({preventScroll:true});
    }
    function choose(name){
      if(state==='running'||state==='paused')return;
      character=name;$('lrAlfredo').setAttribute('aria-pressed',String(name==='alfredo'));
      $('lrCapi').setAttribute('aria-pressed',String(name==='capi'));
      if(state==='over'){sound.stop();stopLoop();state='ready';vertical=vy=prep=land=0;obstacles=[];collectibles=[];particles=[];controls();}
      if(state==='ready')banner('Pronto, '+(name==='alfredo'?'Alfredo':'Capi')+'?');
      draw();
    }
    const STEP=1/120, CYCLE=52, GRAVITY=650, V0=267;
    const debug=window.location?.search.includes('lagoDebug=1');
    const models={
      alfredo:{scale:.98,center:60,half:23,body:14,head:14},
      capi:{scale:.69,center:52,half:21,body:27,head:22}
    };
    // Atlas cells are 80x80. Visible crop, contact width, height of solid core.
    const props=[
      [16,53,49,25,25,10],[6,30,67,48,32,21],[7,44,66,34,33,15],
      [17,48,46,30,26,12],[4,38,71,40,36,17],[1,57,77,21,39,0],
      [7,40,66,38,42,0],[33,3,14,75,11,0],[13,46,53,32,31,0],
      [15,0,50,78,37,0],[23,34,34,44,19,0],[0,42,79,36,57,0]
    ].map(([l,t,w,h,size,solid],id)=>({
      sx:id%4*80+l, sy:Math.floor(id/4)*80+t,w,h,size,solid,
      base:id<6?GROUND:PATH_EDGE-1.4, rate:1, shadow:.21
    }));
    const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
    let remainder=0,buffer=0,prep=0,land=0,stride=0,speed=130,fps=60;
    const center=()=>Math.min(82,width*.08+61);
    function leap(){
      if(state!=='running'||prep)return;
      if(!vertical&&!vy)prep=4*STEP;
      else if(vy<0&&vertical<24)buffer=.105;
    }
    function pose(){
      if(state==='over')return [3,Math.min(5,Math.floor(crashAt*10))];
      if(prep)return [1,0];
      if(vertical||vy)return [1,vy>175?1:vy>40?2:vy> -70?3:vy> -222?4:5];
      if(land>.068)return [1,5];
      return state==='ready'?[2,0]:[0,Math.floor(stride)%6];
    }
    function boxes(){
      const m=models[character],x=center(),base=GROUND-vertical;
      const [row,col]=pose(),lift=row===1?[0,7,8,4,-1,0][col]:0;
      return [
        {x:x-m.half,y:base-m.body-4-Math.max(0,lift*.4),w:2*m.half-9,h:m.body+2},
        {x:x+m.half-12,y:base-m.head-6-lift,w:14,h:m.head-3}
      ];
    }
    function spawnGroup(){
      // Keep half the jump free for clearance; flat puddles are safe.
      const id=elapsed<7?0:Math.floor(Math.random()*6),p=props[id];
      const x=width+28, mid=x+p.size/2;
      if(p.solid)obstacles.push({index:id,x,w:p.size,y:GROUND-p.solid,h:p.solid});
      else obstacles.push({index:id,x,w:p.size,h:0});
      for(let i=-1;i<=1;i++){
        const rise=p.solid?53-10*i*i:0;
        collectibles.push({x:mid+i*26-8,y:GROUND-23-rise,w:16,h:16});
      }
      spawn=Math.max(1.42,2.1-elapsed*.009)+Math.random()*.48;
    }
    function update(dt){
      elapsed+=dt;
      speed=Math.min(232,Math.max(145,(width-center()-38)/.93),130+elapsed*1.35);
      const dx=speed*dt;
      distance+=dx;
      land=Math.max(0,land-dt);
      buffer=Math.max(0,buffer-dt);
      if(prep>0){
        prep=Math.max(0,prep-dt);
        if(prep<1e-7){prep=0;vy=V0;sound.effect('jump');}
      }
      if(vertical||vy){
        vertical+=vy*dt-GRAVITY*dt*dt/2;
        vy-=GRAVITY*dt;
        if(vertical<=0){
          vertical=vy=0;land=.12;
          if(!reduce.matches)for(let i=0;i<4;i++)particles.push({dust:true,x:center()-i*6,y:GROUND,t:0});
          if(buffer){prep=4*STEP;buffer=0;}
        }
      }else stride+=dx/(character==='alfredo'?13:11);
      spawn-=dt;
      const tail=obstacles[obstacles.length-1];
      if(spawn<=0&&(!tail||width+28-tail.x>=speed*1.25))spawnGroup();
      const hit=boxes();
      for(const o of obstacles){
        o.x-=dx;
        if(o.h&&hit.some(b=>overlap(b,{x:o.x+3,y:o.y,w:o.w-6,h:o.h}))){
          finish();return;
        }
      }
      while(obstacles.length&&obstacles[0].x+obstacles[0].w<0)obstacles.shift();
      for(const c of collectibles){
        c.x-=dx;
        if(!c.taken&&hit.some(b=>overlap(b,c))){
          c.taken=true;coins++;sound.effect('coin');
          if(!reduce.matches)particles.push({x:c.x,y:c.y,t:0});
        }
      }
      while(collectibles.length&&(collectibles[0].taken||collectibles[0].x+16<0))collectibles.shift();
      for(const p of particles){p.t+=dt;p.x-=dx*.35;}
      while(particles.length&&particles[0].t>=.48)particles.shift();
      score=Math.floor(distance/12)+coins*25;
    }
    function shadow(x,y,r,a,ctxOverride=ctx){
      if(!a)return;
      ctxOverride.fillStyle='rgba(32,27,32,'+a+')';
      ctxOverride.beginPath();ctxOverride.ellipse(x,y,r,Math.max(1,r*.105),0,0,Math.PI*2);ctxOverride.fill();
    }
    function prop(id,x,k,ctxOverride=ctx){
      const p=props[id],w=p.size*k,h=p.h*w/p.w,y=p.base;
      shadow(x+w/2,y,w*.48,p.shadow,ctxOverride);
      ctxOverride.drawImage(images['environment-assets'],p.sx,p.sy,p.w,p.h,x,y-h,w,h);
    }
    function glow(x,y,r,rgb,ctxOverride=ctx){
      const g=ctxOverride.createRadialGradient(x,y,0,x,y,r);
      if(!g)return;
      g.addColorStop(0,'rgba('+rgb+',1)');g.addColorStop(.23,'rgba('+rgb+',.52)');
      g.addColorStop(1,'rgba('+rgb+',0)');ctxOverride.fillStyle=g;ctxOverride.fillRect(x-r,y-r,r*2,r*2);
    }
    // Crops are expressed in pixels of the optimized original atlas.
    // The old vegetation image contains distant peninsulas: use ONLY
    // the central, clean grass strip. No land can move across the water.
    function surface(im,source,seam=0){
      const [sx,sy,sw,sh]=source;
      if(!document.createElement)return {im,source};
      const c=document.createElement('canvas');
      c.width=sw-seam;c.height=sh;
      const g=c.getContext('2d');
      g.drawImage(im,sx+seam,sy,sw-seam,sh,0,0,c.width,sh);
      // Crossfade once at the wrap. Small seams are used only for textures.
      for(let i=0;i<seam;i++){
        g.globalAlpha=smooth(i/Math.max(1,seam-1));
        g.drawImage(im,sx+i,sy,1,sh,c.width-seam+i,0,1,sh);
      }
      return {im:c,source:[0,0,c.width,sh]};
    }
    function tile(target,texture,rate,y,h,tw){
      const offset=reduce.matches&&rate<1?0:distance*rate;
      for(let x=-(offset%tw);x<width;x+=tw){
        target.drawImage(texture.im,...texture.source,x,y,tw+.65,h);
      }
    }
    const sky=surface(images['background-sky'],[0,0,1024,256],88);
    const verge=surface(images['background-vegetation'],[344,168,332,44],28);
    const pavement=surface(images['background-ground'],[0,215,1024,41],72);
    const sceneryLayers=new Map([['orla',{
      horizon:surface(images['background-horizon'],[0,0,1024,146],72),
      water:surface(images['background-lake'],[0,149,1024,52],72)
    }]]);
    // Additional art is optional. Never block the first frame or audio on it.
    let loading;
    function prepareRoute(){
      if(loading||sceneryLayers.size===3)return;
      loading=Promise.all(EXTRA.map(load)).then(entries=>{
        const art=Object.fromEntries(entries);
        const strip=(key,y,h,seam=72)=>surface(art[key],[0,y,1024,h],seam);
        const cave={
          landmark:strip('lapinha-porta',0,254,0),
          wall:strip('lapinha-cave',0,217,96),
          roof:strip('lapinha-teto',0,110,80),
          floor:strip('lapinha-piso',210,46)
        };
        const park={
          landmark:strip('sumidouro-mirante',0,256,0),
          sky:strip('sumidouro-sky',0,256),
          hills:strip('sumidouro-horizon',0,146),
          lake:strip('sumidouro-lake',138,76),
          trees:strip('sumidouro-vegetation',0,231,74),
          floor:strip('sumidouro-ground',193,63)
        };
        sceneryLayers.set('lapinha',cave);
        sceneryLayers.set('sumidouro',park);
      }).catch(()=>{loading=null;});
    }
    const transition=document.createElement?document.createElement('canvas'):null;
    function paintLandscape(target,stage,position,mix,x,visibility,night){
      const layers=sceneryLayers.get(stage.id)||sceneryLayers.get('orla');
      if(layers.water){
        tile(target,layers.water,.24,SHORE-.5,PATH_EDGE-SHORE+1,536);
        tile(target,layers.horizon,.13,0,SHORE+.3,536);
        target.fillStyle='rgba('+mix[0]+',.25)';
        target.fillRect(0,SHORE+.3,width,PATH_EDGE-SHORE);
        target.fillStyle='rgba('+mix[2]+','+(.59*visibility)+')';
        for(let i=0;i<12;i++){
          const w=5+i*1.5;
          target.fillRect(x-w/2+Math.sin(i*32+(reduce.matches?0:elapsed*2))*5,85+i*2,w,1);
        }
        drawVerge(target);
        for(const {id,x:px,k} of decorations()){
          prop(id,px,k,target);
          if(id===7&&night>.01){
            target.save();target.globalAlpha=night;
            glow(px+5.5*k,props[id].base-49.5*k,20,'255,212,128',target);target.restore();
          }
        }
        return;
      }
      // The gate and overlook lead into their own landscapes. Pan from
      // local stage coordinates so each visit starts at the landmark.
      const intro=1-smooth((position-420)/360);
      if(intro<1){
        if(layers.wall){
          tile(target,layers.wall,.17,0,124,532);
          tile(target,layers.roof,.34,0,47,480);
        }else{
          target.save();target.globalAlpha=.23*(1-night);
          tile(target,layers.sky,.05,0,144,536);target.restore();
          tile(target,layers.hills,.105,0,79,520);
          tile(target,layers.lake,.22,78,48,520);
          tile(target,layers.trees,.48,0,126,520);
        }
      }
      if(intro>0){
        const span=width>620?width/Math.ceil(width/620):Math.max(width,510);
        const pan=Math.max(0,span-width)*(reduce.matches?.5:.12+.76*clamp((position+320)/1100,0,1));
        target.save();target.globalAlpha=intro;
        for(let left=-pan;left<width;left+=span){
          target.drawImage(layers.landmark.im,...layers.landmark.source,left,0,span+.5,128);
        }
        const tint=target.createLinearGradient(0,0,0,80);
        if(tint){
          tint.addColorStop(0,'rgba(9,18,54,'+night*.69+')');
          tint.addColorStop(1,'rgba(9,18,54,0)');
          target.fillStyle=tint;target.fillRect(0,0,width,80);
        }
        target.restore();
      }
      if(layers.wall)tile(target,layers.floor,1,116,28,536);
      else tile(target,layers.floor,1,104,40,536);
    }
    function landscape(mix,x,visibility,night){
      const {scene,next,blend,position}=sceneryAt(distance);
      const paint=(target,s,d)=>paintLandscape(target,s,d,mix,x,visibility,night);
      if(!transition||!blend){paint(ctx,scene,position);return;}
      const w=canvas.width,h=canvas.height;
      if(transition.width!==w||transition.height!==h){transition.width=w;transition.height=h;}
      const layer=transition.getContext('2d');
      layer.setTransform(1,0,0,1,0,0);
      layer.drawImage(canvas,0,0);
      layer.setTransform(scale,0,0,scale,0,0);
      paint(ctx,scene,position);paint(layer,next,position-scene.length);
      ctx.save();ctx.globalAlpha=smooth(blend);ctx.drawImage(transition,0,0,width,HEIGHT);ctx.restore();
    }
    // A physical strip of grass/soil connects water and sidewalk. Props
    // have a shared base on this strip and scroll at the same rate as it.
    function drawVerge(ctx){
      ctx.fillStyle='#858d48';ctx.fillRect(0,VERGE,width,PATH_EDGE-VERGE+1);
      tile(ctx,verge,reduce.matches?0:1,PATH_EDGE-24,24.5,171);
      tile(ctx,pavement,1,PATH_EDGE,HEIGHT-PATH_EDGE,536);
    }
    // Keep decorative slots well separated, never place a bridge on water.
    function decorations(at=distance){
      const off=reduce.matches?0:at;
      const result=[];
      for(let i=Math.floor(off/102)-1;i<=(width+off)/102;i++){
        const n=Math.abs(i+12345),seed=(n*9973%7919)/7919;
        const id=n%4===0?7:[6,8,9,9,10][Math.floor(seed*5)];
        const x=i*102-off+seed*26,k=.87+seed*.18;
        result.push({id,x,k});
      }
      return result;
    }
    const palettes=[
      [[82,174,232],[242,246,213],[248,236,182]],
      [[121,106,176],[255,161,105],[255,180,96]],
      [[8,19,55],[67,85,142],[152,197,255]],
      [[100,160,213],[255,225,197],[255,232,187]]
    ];
    function lighting(time){
      const u=time*4/CYCLE%4,i=Math.floor(u),f=smooth(u-i);
      const mix=palettes[i].map((a,j)=>a.map((v,k)=>Math.round(v+(palettes[(i+1)%4][j][k]-v)*f)).join(','));
      return {u,i,mix,night:smooth(1-Math.abs(u-2)),warm:smooth(1-Math.abs(u%2-1))};
    }
    function scene(){
      const {u,mix,night,warm}=lighting(elapsed);
      const g=ctx.createLinearGradient(0,0,0,88);
      if(g){g.addColorStop(0,'rgb('+mix[0]+')');g.addColorStop(1,'rgb('+mix[1]+')');}
      ctx.fillStyle=g;ctx.fillRect(0,0,width,HEIGHT);
      ctx.save();ctx.globalAlpha=.28*(1-night);tile(ctx,sky,.07,0,HEIGHT,536);ctx.restore();
      const moon=u>=1&&u<3,arc=moon?u-2:u>2?u-4:u;
      const visibility=smooth((1-Math.abs(arc))*4);
      const x=width*(.5+arc*.32),y=25+64*arc*arc;
      ctx.save();ctx.globalAlpha=night;ctx.fillStyle='#fffce0';
      for(let j=1;j<width/7;j++)ctx.fillRect((j*193.37)%width,4+(j*j*13.38)%60,1.2,1.2);
      ctx.restore();
      ctx.save();ctx.globalAlpha=visibility;glow(x,y,29,mix[2]);ctx.fillStyle=moon?'#f1f6ff':'#fff2b8';
      ctx.beginPath();ctx.arc(x,y,moon?7:10,0,Math.PI*2);ctx.fill();ctx.restore();
      landscape(mix,x,visibility,night);
      ctx.fillStyle='rgba(254,131,66,'+warm*(u<2?.23:.08)+')';ctx.fillRect(0,0,width,HEIGHT);
      const shade=ctx.createLinearGradient(0,0,0,74);
      if(shade){
        shade.addColorStop(0,'rgba(12,25,68,0)');
        shade.addColorStop(1,'rgba(12,25,68,'+night*.53+')');
        ctx.fillStyle=shade;ctx.fillRect(0,0,width,HEIGHT);
      }
      return night;
    }
    function frame(im,col,row,cw,ch,x,y,w,h){ctx.drawImage(im,col*cw,row*ch,cw,ch,x,y,w,h);}
    function draw(){
      const night=scene();
      for(const o of obstacles)prop(o.index,o.x,1);
      const coin=images['coin-sprites'];
      for(const c of collectibles)if(!c.taken)frame(coin,Math.floor(elapsed*10)%6,0,64,64,c.x-4,c.y-4,24,24);
      for(const p of particles){
        if(p.dust){
          ctx.fillStyle='rgba(255,241,201,'+(.48-p.t)+')';
          ctx.fillRect(p.x,p.y-p.t*20,3,2);
        }else frame(coin,Math.min(5,Math.floor(p.t/.08)),1,64,64,p.x-5,p.y-5-p.t*24,28,28);
      }
      const [row,col]=pose(),m=models[character],x=center();
      shadow(x,GROUND,26-vertical*.19,.30-vertical*.004);
      ctx.save();
      ctx.translate(x,GROUND-vertical);
      if(!reduce.matches){
        if(row===1)ctx.rotate(-vy*(character==='alfredo'?.00012:.00018));
        if(land>0)ctx.translate(0,Math.sin(land/.12*Math.PI)*.8);
      }
      frame(images[character+'-sprites'],col,row,104,76,-m.center*m.scale,-73*m.scale,104*m.scale,76*m.scale);
      ctx.restore();
      ctx.fillStyle='rgba(21,42,100,'+night*.13+')';ctx.fillRect(0,0,width,HEIGHT);
      if(debug){
        ctx.strokeStyle='#ff3657';
        for(const b of boxes())ctx.strokeRect(b.x,b.y,b.w,b.h);
        for(const o of obstacles)if(o.h)ctx.strokeRect(o.x+3,o.y,o.w-6,o.h);
        ctx.fillStyle='#fff';ctx.fillRect(x-2,GROUND-vertical-2,4,4);
        ctx.fillStyle='#101827';ctx.fillRect(0,0,265,17);ctx.fillStyle='#fff';
        ctx.fillText(Math.round(fps)+' FPS   '+Math.round(speed)+' px/s   h '+vertical.toFixed(1)+'   '+PHASES[lighting(elapsed).i],5,12);
      }
    }
    function tick(now){
      raf=0;
      const dt=last?clamp((now-last)/1000,0,.15):0;last=now;
      if(dt)fps+=.1*(1/dt-fps);
      if(state==='running'){
        remainder+=dt;
        while(remainder+1e-10>=STEP&&state==='running'){remainder-=STEP;update(STEP);}
        scores();draw();schedule();
      }else if(state==='over'&&crashAt<.65&&isVisible()){
        crashAt+=dt;vertical=Math.max(0,vertical-165*dt);draw();schedule();
      }else last=0;
    }
    function isVisible(){return !panel.hidden&&root.getClientRects().length>0&&!document.hidden;}
    if(root.requestFullscreen&&document.fullscreenEnabled){
      const expand=document.createElement('button');
      expand.type='button';expand.textContent='Ampliar';
      $('lrClose').before(expand);
      expand.addEventListener('click',async()=>{
        doPause();
        try{
          if(document.fullscreenElement===root)await document.exitFullscreen();
          else await root.requestFullscreen();
        }catch{banner('Tela cheia indisponível neste navegador');}
      });
      document.addEventListener('fullscreenchange',()=>{
        expand.textContent=document.fullscreenElement===root?'Reduzir':'Ampliar';
        doPause();resize();
      });
      $('lrClose').addEventListener('click',()=>{
        if(document.fullscreenElement===root)document.exitFullscreen().catch(()=>{});
      });
    }
    function openGame(){prepareRoute();scores();resize();controls();if(state==='ready')banner('Escolha seu personagem e comece');}
    start.addEventListener('click',begin);jump.addEventListener('pointerdown',e=>{if(e.button===0)leap();});jump.addEventListener('click',e=>{if(!e.detail)leap();canvas.focus({preventScroll:true});});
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
