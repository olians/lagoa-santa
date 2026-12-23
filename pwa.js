/* User-controlled installation, release lifecycle and optional offline downloads. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
let promptEvent=null,registration=null,requested=null,reloading=false,preparing=false,postponed=null;
let controller=navigator.serviceWorker?.controller||null,waitingTimer=null,prepareEnd=null,versionRequest=0;
let retry=false,queued=false;
const tracked=new WeakSet();
const UPDATE_TIMEOUT=120000,PROGRESS_TIMEOUT=90000;
function status(message){$("pwaState").textContent=message;}
function updateStatus(message){$("pwaUpdateStatus").textContent=message;$("pwaUpdateStatus").hidden=!message;}
function candidate(){
 if(!navigator.serviceWorker.controller&&!registration?.active)return null;
 const worker=registration?.waiting||registration?.installing;
 return worker&&worker!==navigator.serviceWorker.controller&&worker.state==="installed"?worker:null;
}
function track(worker){
 if(!worker||tracked.has(worker))return;
 tracked.add(worker);
 worker.addEventListener("statechange",()=>{
  reconcile();
  // Some engines publish registration.waiting after dispatching statechange.
  // Reconcile again on the next task, not only on updatefound.
  schedule();
  if(worker.state==="redundant"&&!navigator.serviceWorker.controller)
   status("Não foi possível preparar o uso offline. Confira a conexão e o espaço disponível.");
 });
}
function schedule(){
 if(queued)return;
 queued=true;setTimeout(()=>{queued=false;reconcile();},0);
}
function reconcile(){
 if(!registration)return;
 for(const w of [registration.installing,registration.waiting,registration.active])track(w);
 const waiting=candidate(),button=$("pwaUpdate");
 if(requested&&requested.state==="redundant"){
  clearTimeout(waitingTimer);requested=null;retry=true;
  updateStatus("Atualização interrompida. Verifique a conexão e tente novamente.");
 }
 if(requested){
  button.hidden=false;button.disabled=true;button.textContent="Atualizando o guia…";
 }else if(waiting&&waiting!==postponed){
  button.hidden=false;button.disabled=false;button.textContent="Nova versão disponível · atualizar";
 }else if(retry){
  button.hidden=false;button.disabled=false;button.textContent="Verificar atualização novamente";
 }else{
  button.hidden=true;button.disabled=false;
 }
 $("pwaLater").hidden=!waiting||waiting===postponed||!!requested;
 $("pwaResume").hidden=!waiting||waiting!==postponed||!!requested;
 if(waiting&&waiting!==postponed&&!requested&&!retry)updateStatus("");
}
function readVersion(){
 const active=navigator.serviceWorker?.controller,sequence=++versionRequest;
 $("pwaVersion").textContent=active?"Versão ativa: identificando…":"Versão ativa: ainda não instalada.";
 if(!active)return;
 const channel=new MessageChannel();
 const timeout=setTimeout(()=>finish("Versão ativa: identificação indisponível neste navegador."),3000);
 function finish(message){
  clearTimeout(timeout);channel.port1.close();
  if(sequence===versionRequest)$("pwaVersion").textContent=message;
 }
 channel.port1.onmessage=({data})=>{
  if(data?.type==="VERSION"&&typeof data.version==="string"&&/^[a-f0-9]{8,64}$/.test(data.version))finish("Versão ativa: "+data.version);
 };
 try{active.postMessage({type:"GET_VERSION"},[channel.port2]);}catch{finish("Versão ativa: identificação indisponível neste navegador.");}
}
function showPanel(){
 $("pwaPanel").showModal();
 const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
 $("installApp").hidden=standalone;
 status(!("serviceWorker" in navigator)?"Este navegador não oferece cache offline.":navigator.serviceWorker.controller?"Guia básico disponível offline neste navegador.":"Preparando o guia básico. Aguarde a primeira instalação.");
 readVersion();reconcile();
}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();promptEvent=e;$("installApp").textContent="Instalar aplicativo";});
window.addEventListener("appinstalled",()=>{promptEvent=null;$("installApp").hidden=true;status("Aplicativo instalado.");});
$("pwaOpen").onclick=showPanel;
$("pwaPanel").addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();$("pwaPanel").close();}});
$("installApp").onclick=async()=>{
 if(promptEvent){const pending=promptEvent;promptEvent=null;try{await pending.prompt();await pending.userChoice;}catch{}return;}
 status("No Chrome: abra o menu e escolha Instalar aplicativo ou Adicionar à tela inicial. No iPhone: Safari, Compartilhar, Adicionar à Tela de Início.");
};
$("pwaLater").onclick=()=>{postponed=candidate();retry=false;updateStatus("Atualização adiada. Você pode retomá-la em Instalar e usar offline.");reconcile();};
$("pwaResume").onclick=()=>{postponed=null;updateStatus("");reconcile();updateNow();};
async function updateNow(){
 if(!registration||requested)return;
 let worker=candidate();
 if(!worker){
  retry=false;updateStatus("Verificando atualização…");reconcile();
  try{await registration.update();worker=candidate();}catch{retry=true;updateStatus("Não foi possível verificar. Tente novamente com internet.");reconcile();return;}
  if(!worker){updateStatus("Nenhuma atualização pronta. O guia atual continua disponível.");reconcile();return;}
 }
 postponed=null;retry=false;requested=worker;
 updateStatus("Instalando a versão preparada. Aguarde…");reconcile();
 clearTimeout(waitingTimer);
 waitingTimer=setTimeout(()=>{
  requested=null;retry=true;updateStatus("Atualização demorando mais que o previsto. A versão atual continua disponível enquanto a nova não assumir.");reconcile();
 },UPDATE_TIMEOUT);
 try{worker.postMessage({type:"SKIP_WAITING",protocol:2});}
 catch{clearTimeout(waitingTimer);requested=null;retry=true;updateStatus("Não foi possível iniciar a atualização. Tente novamente.");reconcile();}
}
$("pwaUpdate").onclick=updateNow;
async function prepare(mode){
 if(preparing)return;
 const active=navigator.serviceWorker?.controller;
 if(!active){status("O guia básico ainda está sendo preparado. Aguarde e tente novamente.");return;}
 preparing=true;
 $("downloadMap").disabled=$("downloadAll").disabled=true;
 const channel=new MessageChannel();
 let timer;
 const end=()=>{clearTimeout(timer);prepareEnd=null;preparing=false;$("downloadMap").disabled=$("downloadAll").disabled=false;channel.port1.close();};
 const interrupted=()=>{status("Preparação interrompida. Tente novamente com conexão e espaço disponível.");end();};
 const watchdog=()=>{clearTimeout(timer);timer=setTimeout(interrupted,PROGRESS_TIMEOUT);};
 prepareEnd=interrupted;watchdog();
 $("pwaProgress").hidden=true;
 channel.port1.onmessage=({data})=>{
  watchdog();
  if(data.type==="ERROR"){status("Não foi possível preparar o conteúdo. Tente novamente com conexão.");end();return;}
  $("pwaProgress").hidden=false;$("pwaProgress").max=Math.max(1,data.total);$("pwaProgress").value=data.done;
  if(data.type==="PROGRESS")status("Preparando "+data.done+" de "+data.total+" recursos…");
  if(data.type==="DONE"){status(data.failed?"Preparação parcial: "+data.failed+" recursos não foram salvos. Tente novamente.":"Preparação offline concluída. Recursos externos ainda precisam de internet.");end();}
 };
 channel.port1.onmessageerror=interrupted;
 try{active.postMessage({type:"PREPARE",mode},[channel.port2]);}catch{interrupted();}
}
$("downloadMap").onclick=()=>prepare("map");
$("downloadAll").onclick=()=>prepare("all");
if(!("serviceWorker" in navigator))return;
function init(){
 navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(reg=>{
  registration=reg;reconcile();
  reg.addEventListener("updatefound",()=>{track(reg.installing);reconcile();schedule();});
 }).catch(()=>status("Não foi possível preparar o uso offline. Tente novamente mais tarde."));
}
if(document.readyState==="complete")init();else window.addEventListener("load",init,{once:true});
window.addEventListener("focus",reconcile);
window.addEventListener("online",reconcile);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)reconcile();});
navigator.serviceWorker.addEventListener("controllerchange",()=>{
 const next=navigator.serviceWorker.controller;
 if(!next||next===controller||reloading)return;
 const previous=controller;controller=next;
 clearTimeout(waitingTimer);requested=null;retry=false;postponed=null;reconcile();
 if(previous){
  reloading=true;prepareEnd?.();
  // App captures only same-tab exploration state, never location or forms.
  window.dispatchEvent(new Event("lagoa:before-update"));
  location.reload();return;
 }
 updateStatus("");readVersion();
 if($("pwaPanel").open)status("Guia básico disponível offline neste navegador.");
});
})();
