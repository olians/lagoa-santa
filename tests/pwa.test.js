/* Deterministic worker lifecycle tests; no browser, network or real data. */
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
function harness(){
 class Target{
  events={};hidden=true;disabled=false;open=false;textContent="";
  addEventListener(k,f){(this.events[k]??=[]).push(f)}
  emit(k){for(const f of this.events[k]||[])f({})}
  showModal(){this.open=true}close(){this.open=false}
 }
 class Worker extends Target{
  state="installing";messages=[];
  postMessage(x){this.messages.push(x)}
  change(s){this.state=s;this.emit("statechange")}
 }
 const nodes=new Map(),doc=new Target(),win=new Target(),sw=new Target(),reg=new Target();
 const get=id=>{if(!nodes.has(id))nodes.set(id,new Target());return nodes.get(id)};
 doc.getElementById=get;doc.readyState="complete";reg.active=new Worker();reg.active.state="activated";
 sw.controller=reg.active;sw.register=async()=>reg;reg.update=async()=>{};
 const timers=new Map();let serial=0,reloads=0,events=0;
 win.dispatchEvent=e=>{if(e.type==="lagoa:before-update")events++};
 const ctx={window:win,document:doc,navigator:{serviceWorker:sw},location:{reload:()=>reloads++},matchMedia:()=>({matches:false}),Event:class{constructor(type){this.type=type}},MessageChannel:class{constructor(){this.port1={close(){}};this.port2={}}},setTimeout:(f,ms)=>{timers.set(++serial,{f,ms});return serial},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(fs.readFileSync(require.resolve("../pwa.js"),"utf8"),ctx);
 const flush=ms=>{for(const [id,t] of [...timers])if(t.ms===ms){timers.delete(id);t.f()}};
 return {get,reg,sw,Worker,flush,reloads:()=>reloads,events:()=>events};
}
test("instalado antes de waiting: atualizar usa o worker real; redundante retira estado ocupado",async()=>{
 const h=harness();await Promise.resolve();
 const w=new h.Worker();h.reg.installing=w;h.reg.emit("updatefound");w.change("installed");
 assert.equal(h.get("pwaUpdate").hidden,false);
 await h.get("pwaUpdate").onclick();assert.equal(w.messages[0].type,"SKIP_WAITING");assert.equal(h.get("pwaUpdate").disabled,true);
 h.reg.installing=null;w.change("redundant");assert.equal(h.get("pwaUpdate").disabled,false);assert.match(h.get("pwaUpdateStatus").textContent,/interrompida/);
});
test("aviso não fica preso, adiamento e retomada não ativam sem consentimento",async()=>{
 const h=harness();await Promise.resolve();
 const w=new h.Worker();h.reg.waiting=w;w.state="installed";h.reg.emit("updatefound");
 h.get("pwaLater").onclick();assert.equal(h.get("pwaUpdate").hidden,true);assert.equal(w.messages.length,0);
 assert.equal(h.get("pwaResume").hidden,false);
 h.get("pwaResume").onclick();assert.equal(w.messages[0].type,"SKIP_WAITING");
 h.flush(120000);assert.equal(h.get("pwaUpdate").disabled,false);
 h.sw.controller=w;w.state="activated";h.reg.waiting=null;h.reg.active=w;h.sw.emit("controllerchange");h.sw.emit("controllerchange");
 assert.equal(h.reloads(),1);assert.equal(h.events(),1);assert.equal(h.get("pwaUpdate").hidden,true);
});
test("handoff local de aba é descartável, isolado por URL e expira",()=>{
 const storage=require("../storage.js"),original=global.sessionStorage,values=new Map();
 global.sessionStorage={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)||null,removeItem:k=>values.delete(k)};
 try{
  storage.saveUpdateState("/guia",{q:"teste"});assert.deepEqual(storage.takeUpdateState("/guia"),{q:"teste"});assert.equal(storage.takeUpdateState("/guia"),null);
  storage.saveUpdateState("/guia",{q:"teste"});assert.equal(storage.takeUpdateState("/outro"),null);assert.equal(values.size,0);
  values.set("ls:update-state",JSON.stringify({url:"/guia",at:Date.now()-130000,state:{q:"teste"}}));assert.equal(storage.takeUpdateState("/guia"),null);
 }finally{if(original===undefined)delete global.sessionStorage;else global.sessionStorage=original}
});
