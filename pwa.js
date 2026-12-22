/* User-controlled PWA installation and offline preparation. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
let promptEvent=null,registration=null,refreshRequested=false,preparing=false;
function status(message){$("pwaState").textContent=message;}
function warmFonts(){if(navigator.serviceWorker?.controller)for(const name of ["dm-regular.woff","dm-bold.woff"])fetch("./"+name).catch(()=>{});}
function showUpdate(){if(registration?.waiting){$("pwaUpdate").hidden=false;$("pwaUpdate").textContent="Nova versão disponível · atualizar";}}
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
 if(registration?.waiting){refreshRequested=true;registration.waiting.postMessage({type:"SKIP_WAITING"});}
};
async function prepare(mode){
 if(preparing)return;
 const controller=navigator.serviceWorker?.controller;
 if(!controller){status("O guia básico ainda está sendo preparado. Aguarde e tente novamente.");return;}
 preparing=true;
 $("downloadMap").disabled=$("downloadAll").disabled=true;
 const channel=new MessageChannel();
 const end=()=>{preparing=false;$("downloadMap").disabled=$("downloadAll").disabled=false;channel.port1.close();};
 channel.port1.onmessage=({data})=>{
  if(data.type==="ERROR"){status("Não foi possível preparar o conteúdo. Tente novamente com conexão.");end();return;}
  $("pwaProgress").hidden=false;$("pwaProgress").max=Math.max(1,data.total);$("pwaProgress").value=data.done;
  if(data.type==="PROGRESS")status("Preparando "+data.done+" de "+data.total+" recursos…");
  if(data.type==="DONE"){status(data.failed?"Preparação parcial: "+data.failed+" recursos não foram salvos. Tente novamente.":"Preparação offline concluída. Recursos externos ainda precisam de internet.");end();}
 };
 controller.postMessage({type:"PREPARE",mode},[channel.port2]);
}
$("downloadMap").onclick=()=>prepare("map");
$("downloadAll").onclick=()=>prepare("all");
if(!("serviceWorker" in navigator))return;
window.addEventListener("load",()=>{
 // Keep registration and the first cache download off the critical rendering path.
 navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(reg=>{
  registration=reg;showUpdate();warmFonts();
  reg.addEventListener("updatefound",()=>reg.installing?.addEventListener("statechange",showUpdate));
 }).catch(()=>{if($("pwaPanel").open)status("Não foi possível preparar o uso offline. Tente novamente mais tarde.");});
}, {once:true});
navigator.serviceWorker.addEventListener("controllerchange",()=>{
 if(refreshRequested){location.reload();return;}
 warmFonts();
 if($("pwaPanel").open)status("Guia básico disponível offline neste navegador.");
});
})();
