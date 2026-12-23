/* User-controlled PWA installation and offline preparation. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
let promptEvent=null,registration=null,refreshRequested=false,preparing=false;
let controlled=!!navigator.serviceWorker?.controller,waitingTimer=null,prepareEnd=null;
const UPDATE_TIMEOUT=120000,PROGRESS_TIMEOUT=90000;
function status(message){$("pwaState").textContent=message;}
function warmFonts(){if(navigator.serviceWorker?.controller)for(const name of ["dm-regular.woff","dm-bold.woff"])fetch("./"+name).catch(()=>{});}
function showUpdate(){
 const button=$("pwaUpdate");
 if(registration?.waiting){button.hidden=false;if(!refreshRequested){button.disabled=false;button.textContent="Nova versão disponível · atualizar";}}
}
function showPanel(){
 $("pwaPanel").showModal();
 const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
 $("installApp").hidden=standalone;
 status(!("serviceWorker" in navigator)?"Este navegador não oferece cache offline.":navigator.serviceWorker.controller?"Guia básico disponível offline neste navegador.":"Preparando o guia básico. Aguarde a primeira instalação.");
}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();promptEvent=e;$("installApp").textContent="Instalar aplicativo";});
window.addEventListener("appinstalled",()=>{promptEvent=null;$("installApp").hidden=true;status("Aplicativo instalado.");});
$("pwaOpen").onclick=showPanel;
$("pwaPanel").addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();$("pwaPanel").close();}});
$("installApp").onclick=async()=>{
 if(promptEvent){const pending=promptEvent;promptEvent=null;try{await pending.prompt();await pending.userChoice;}catch{}return;}
 status("No Chrome: abra o menu e escolha Instalar aplicativo ou Adicionar à tela inicial. No iPhone: Safari, Compartilhar, Adicionar à Tela de Início.");
};
$("pwaUpdate").onclick=()=>{
 if(!registration?.waiting)return;
 refreshRequested=true;
 $("pwaUpdate").disabled=true;
 $("pwaUpdate").textContent="Atualizando o guia…";
 clearTimeout(waitingTimer);
 waitingTimer=setTimeout(()=>{
  refreshRequested=false;$("pwaUpdate").disabled=false;
  $("pwaUpdate").textContent="Atualização não concluída · tentar novamente";
 },UPDATE_TIMEOUT);
 try{registration.waiting.postMessage({type:"SKIP_WAITING",protocol:2});}
 catch{clearTimeout(waitingTimer);refreshRequested=false;showUpdate();}
};
async function prepare(mode){
 if(preparing)return;
 const controller=navigator.serviceWorker?.controller;
 if(!controller){status("O guia básico ainda está sendo preparado. Aguarde e tente novamente.");return;}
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
 try{controller.postMessage({type:"PREPARE",mode},[channel.port2]);}catch{interrupted();}
}
$("downloadMap").onclick=()=>prepare("map");
$("downloadAll").onclick=()=>prepare("all");
if(!("serviceWorker" in navigator))return;
window.addEventListener("load",()=>{
 // Keep registration and the first cache download off the critical rendering path.
 navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(reg=>{
  registration=reg;showUpdate();warmFonts();
  function track(worker){
   if(!worker)return;
   worker.addEventListener("statechange",()=>{
    showUpdate();
    if(worker.state==="redundant"&&!navigator.serviceWorker.controller&&$("pwaPanel").open)
     status("Não foi possível preparar o uso offline. Confira a conexão e o espaço disponível.");
   });
  }
  track(reg.installing);
  reg.addEventListener("updatefound",()=>track(reg.installing));
 }).catch(()=>{if($("pwaPanel").open)status("Não foi possível preparar o uso offline. Tente novamente mais tarde.");});
}, {once:true});
navigator.serviceWorker.addEventListener("controllerchange",()=>{
 clearTimeout(waitingTimer);
 // An existing guide tab may have code/data from the previous release.
 // Reload every previously controlled guide tab, not just the clicked tab.
 if(controlled||refreshRequested){prepareEnd?.();location.reload();return;}
 controlled=true;
 warmFonts();
 if($("pwaPanel").open)status("Guia básico disponível offline neste navegador.");
});
})();
