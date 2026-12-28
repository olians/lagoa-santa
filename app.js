// Decorative playback never gates catalogue or map readiness.
const lagoMotion = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const allowed = () => !reduced.matches && !navigator.connection?.saveData &&
    navigator.onLine && !document.hidden;
  const active = new Set();
  function stopAll() { for (const stop of active) stop(); }
  reduced.addEventListener("change", stopAll);
  document.addEventListener("visibilitychange", stopAll);
  window.addEventListener("pagehide", stopAll);

  function play(host, name, file, rate, limit, repeat = false) {
    if (!allowed() || !host) return () => {};
    const layer = document.createElement("span");
    layer.className = "lago-fx " + name;
    layer.setAttribute("aria-hidden","true");
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.loop = repeat;
    video.defaultPlaybackRate = video.playbackRate = rate;
    layer.append(video);
    host.prepend(layer);
    const timer = limit && setTimeout(stop, limit);
    function stop() {
      if (!active.delete(stop)) return;
      clearTimeout(timer);
      video.onplaying = video.onerror = video.onended = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
      layer.remove();
    }
    active.add(stop);
    video.onplaying = () => layer.classList.add("playing");
    video.onerror = video.onended = stop;
    video.src = "./motion/" + file + ".mp4";
    video.play().catch(stop);
    return stop;
  }

  function opening() {
    if (!allowed() || location.hash || location.search) return;
    try { if (sessionStorage.getItem("lago:intro")) return; } catch {}
    const stop = play(document.body,"lago-opening","bussola",3,3400);
    const layer = document.querySelector(".lago-opening");
    if (!layer) return;
    const skip = document.createElement("button");
    skip.type = "button";
    skip.id = "skipLago";
    skip.textContent = "Pular abertura";
    skip.hidden = true;
    layer.after(skip);
    const events = new AbortController();
    const dismiss = () => {
      events.abort();
      skip.remove();
      stop();
    };
    const video = layer.firstChild;
    video.addEventListener("playing", () => {
      if (!layer.isConnected) return;
      skip.hidden = false;
      try { sessionStorage.setItem("lago:intro","1"); } catch {}
    }, {once:true});
    skip.onclick = dismiss;
    layer.onclick = dismiss;
    for (const type of ["keydown","wheel","pointerdown","touchstart"]) {
      window.addEventListener(type, e => {
        if (e.target !== skip && !layer.contains(e.target)) dismiss();
      }, {capture:true, passive:true, signal:events.signal});
    }
    const observer = new MutationObserver(() => {
      if (!layer.isConnected) { observer.disconnect(); dismiss(); }
    });
    observer.observe(document.body,{childList:true});
  }
  let stopTransition = () => {};
  function navigate(next) {
    const previous = document.body.dataset.screen;
    if (!previous || previous === next) return;
    stopTransition();
    stopTransition = play(document.body,"lago-route","05-urban-transition",3,750);
  }
  function busy(host) {
    let stop = () => {};
    const timer = setTimeout(() => {
      if (host?.isConnected && !host.hidden)
        stop = play(host,"lago-pulse","02-lago-pulse",1,0,true);
    },180);
    return () => { clearTimeout(timer); stop(); };
  }
  return {opening,navigate,busy};
})();
lagoMotion.opening();
async function readLocal(name) {
  const r=await fetch('./'+name);
  if(!r.ok)throw new Error(name);
  return r.json();
}
async function boot(){
 const updateConnection=()=>{const status=document.getElementById("offlineStatus");if(status)status.hidden=navigator.onLine;};
  updateConnection();window.addEventListener("online",updateConnection);window.addEventListener("offline",updateConnection);
  const done = lagoMotion.busy(document.getElementById("boot"));
  const data=await readLocal("empresas.min.json").finally(done);
 const archived = new Map(data.filter(d=>d.oculto).map(d=>[d.id,d]));
 const consolidated = data.filter(d=>d.mesclado_em).map(d=>[d.id,d.mesclado_em]);
 data.splice(0,data.length,...data.filter(d=>!d.oculto));
 document.getElementById('boot').remove();
 const icoPaths = {
  home: '<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>',
  compass:
    '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.3 5.7L8 16l2.3-5.7Z"/>',
  heart:
    '<path d="M12 21 3.7 12.4C-1 6.5 6.8.1 12 6.1 17.2.1 25 6.5 20.3 12.4Z"/>',
  chart: '<path d="M4 20V9h3v11zm7 0V4h3v16zm7 0v-7h3v7z"/>',
  moon: '<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m10 5-7 7 7 7M3 12h18"/>',
  arrow: '<path d="m14 5 7 7-7 7M3 12h18"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  minus: '<path d="M4 12h16"/>',
  filter:
    '<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/>',
  target:
    '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
  fit: '<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>',
  layers: '<path d="m2 8 10-5 10 5-10 5Zm0 4 10 5 10-5M2 16l10 5 10-5"/>',
  share:
    '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10 6-4M9 14l6 4"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1"/>',
  map: '<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15"/>',
  shuffle:
    '<path d="M3 6h3q3 0 6 6t6 6h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"/>',
  bread:
    '<path d="M4 20c0-4 1-5-1-8C-2 1 26 1 21 12c-2 3-1 4-1 8ZM8 6l1 4m4-5 1 4"/>',
  cake: '<path d="M3 11h18v10H3zm0 4q2 3 5 0 2 3 4 0 2 3 4 0 2 3 5 0M12 7v4m-1-7 1-2 1 2"/>',
  pill: '<path d="M4 13 13 4a5 5 0 0 1 7 7l-9 9a5 5 0 0 1-7-7Zm5-5 7 7"/>',
  market: '<path d="M2 9h20l-3 11H5zM6 9l4-6m8 6-4-6M9 13v3m6-3v3"/>',
  food: '<path d="M5 3v7m3-7v7m-6-7v6q3 6 6 0M5 12v9m14 0V3q-6 3-5 11h5"/>',
  pet: '<path d="M6 15q6-10 12 0t-6 4q-10 5-6-4Z"/><g fill="currentColor"><circle cx="4" cy="9" r="1.6"/><circle cx="9" cy="5" r="1.6"/><circle cx="15" cy="5" r="1.6"/><circle cx="20" cy="9" r="1.6"/></g>',
  beauty:
    '<path d="m4 4 15 16M4 20 19 4"/><circle cx="5" cy="5" r="3"/><circle cx="5" cy="19" r="3"/>',
  coffee: '<path d="M3 8h14v5q0 6-7 6t-7-6Zm14 1h2q6 3-2 6M7 5V3m5 2V3"/>',
  store:
    '<path d="M4 11v10h16V11M2 9l2-6h16l2 6q-2 4-5 1-2 3-5 0-3 3-5 0-3 3-5-1Zm7 12v-6h6v6"/>',
  health: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/>',
  car: '<path d="M3 10h18v8H3Zm1 0 3-6h10l3 6M6 14h2m8 0h2M5 18v2m14-2v2"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  phone: '<path d="M5 3h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4c0 2-2 2-3 2C9 20 4 15 3 6c0-1 0-3 2-3Z"/>',
  chat: '<path d="M4 5h16v12H10l-5 4v-4H4z"/><path d="M8 10h8m-8 3h5"/>',
};
const icon = (k) =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
  icoPaths[k] +
  "</svg>";
document
  .querySelectorAll("[data-ico]")
  .forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.ico)));

"use strict";
const $ = (s) => document.getElementById(s),
  esc = (v) =>
    String(v ?? "Não informado").replace(
      /[&<>"']/g,
      (c) => "&#" + c.charCodeAt(0) + ";",
    ),
  norm = (s) =>
    String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
const uniq = (k) =>
    [...new Set(data.map((d) => d[k]).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "pt"),
    ),
  cats = uniq("categoria"),
  colors = [
    "#007562",
    "#a63837",
    "#683d95",
    "#205690",
    "#925312",
    "#14627b",
    "#875269",
    "#387338",
    "#b3451c",
    "#405289",
    "#744322",
    "#235e5c",
    "#62599a",
    "#6a416d",
    "#007881",
  ];
const {get,put,storedList,safeUrl}=LagoaStorage;
// Mantém favoritos e links de fichas consolidadas.
const redirects = new Map(Object.entries({
  "e7e77c5c-1366-4c77-9c60-9e197c3eafe3": "9a104f4e-64cf-4673-ae83-8d1898fe9169",
  "T027": "9a104f4e-64cf-4673-ae83-8d1898fe9169",
  "d2cbcc35-f16d-4fed-bf48-1984ff28f65f": "eb44cae4-fd62-4096-90c8-e916bb6039ef"
}));
for(const [previous,current] of consolidated) redirects.set(previous,current);
const currentId = id => {
  const seen=new Set();
  while(redirects.has(id) && !seen.has(id)){
    if(archived.has(id)&&!archived.get(id).mesclado_em)break;
    seen.add(id);id=redirects.get(id);
  }
  return id;
};
let fav = new Set(storedList("fav").map(currentId).filter(id=>data.some(d=>d.id===id))),
  hist = storedList("hist").slice(0,6),
  only = false,
  pos = null,
  res = [],
  sel = "",
  limit = 60;
const labels = {
  categoria: "Categoria",
  subcategoria: "Subcategoria",
  bairro: "Bairro ou localidade",
  confiabilidade: "Confiança",
  situacao: "Situação",
  presencial: "Presencial cadastrado",
  domicilio: "Em domicílio · fonte confirmada",
  online: "Online cadastrado",
  delivery: "Delivery · fonte confirmada",
  whatsapp: "WhatsApp confirmado",
  aberto: "Aberto agora · só horários completos",
  latitude: "Com ponto no mapa",
};
const fields = Object.keys(labels),
  combo = fields.slice(0, 5),
  checks = fields.slice(5);
const selectField=k=>'<label>'+labels[k]+'<select id="'+k+'"><option value="">Todos</option>'+LagoaInterface.options(data,k).map(([v,n])=>'<option value="'+esc(v)+'">'+esc(v)+' ('+n+')</option>').join("")+'</select></label>';
const checkField=k=>'<label class="check-filter"><input id="'+k+'" type="checkbox"> <span>'+labels[k]+'</span></label>';
$("options").innerHTML=selectField("categoria")+selectField("subcategoria")+
 '<label for="bairroSearch">Encontrar bairro</label><input id="bairroSearch" type="search" placeholder="Digite o nome do bairro" autocomplete="off">'+selectField("bairro")+
 '<label>Distância<select id="km"><option value="">Qualquer</option>'+[1,2,5,10,25].map(x=>'<option value="'+x+'">Até '+x+' km</option>').join("")+'</select></label>'+
 '<fieldset><legend>Serviços e contatos</legend>'+["delivery","whatsapp","domicilio","latitude"].map(checkField).join("")+'</fieldset>'+
 '<details class="advanced"><summary>Mais filtros</summary>'+selectField("confiabilidade")+selectField("situacao")+["presencial","online","aberto"].map(checkField).join("")+'</details>';

const verifiedFilters = new Set(["delivery","domicilio","whatsapp"]);
const fieldAvailable=(d,k,now=new Date())=>verifiedFilters.has(k)?LagoaBusca.status(d,k,now)===true:k==="latitude"?LagoaInterface.validPoint(d):!!d[k];
const available=k=>data.filter(d=>fieldAvailable(d,k)).length;
for(const k of checks){
  const n=available(k);
  if(!n||k==="aberto") { $(k).disabled=true;$(k).parentElement.hidden=true; }
  else $(k).parentElement.append(" ("+n+")");
}
$("situacao").parentElement.hidden=true;
$("options").insertAdjacentHTML("afterend","<p>As contagens de bairros consideram a categoria e a subcategoria selecionadas; não incluem outros filtros. Serviços sem evidência não são tratados como confirmados. O raio considera apenas pontos mapeados.</p>");
let lastPosition=null,distances=new Map();
const dist=d=>{if(lastPosition!==pos){lastPosition=pos;distances.clear();}if(!distances.has(d.id))distances.set(d.id,LagoaBusca.geographic(d,pos));return distances.get(d.id);};
const addr = (d) =>
    [d.endereco, d.numero, d.complemento, d.bairro]
      .filter(Boolean)
      .join(", ") || "Endereço não informado",
  distance = (d) =>
    isFinite(dist(d))
      ? " · " + dist(d).toFixed(1).replace(".", ",") + " km aprox."
      : "";
let modalReturn=null;
const show = (html) => {
  const box=$("box");
  if(!box.open)modalReturn={focus:document.activeElement,scroll:$("list").scrollTop,view:document.body.dataset.screen,query:$("q").value};
  $("detail").innerHTML = html;
  const heading=$("detail").querySelector("h2");
  if(heading){heading.id="detailTitle";heading.tabIndex=-1;box.setAttribute("aria-labelledby","detailTitle");}
  else box.removeAttribute("aria-labelledby");
  if (!box.open) box.showModal();
  box.scrollTop=0;
  heading?.focus({preventScroll:true});
};
$("box").addEventListener("close",()=>{
  const old=modalReturn;modalReturn=null;
  if(old&&old.view===document.body.dataset.screen&&old.query===$("q").value){
    $("list").scrollTop=old.scroll;
    if(document.body.dataset.surface==="map"){
      $("mapToList").focus({preventScroll:true});
    }else if(old.focus?.isConnected&&old.focus.getClientRects().length)old.focus.focus({preventScroll:true});
    else $("list").querySelector(".item.selected")?.focus({preventScroll:true});
  }
});

let notice;
function say(t) {
  $("toast").textContent = t;
  $("toast").hidden = false;
  clearTimeout(notice);
  notice = setTimeout(() => ($("toast").hidden = true), 3300);
}
const palette = {
  bread: "#ad520d",
  cake: "#9d3f60",
  market: "#387433",
  pill: "#007668",
  food: "#bd471f",
  beauty: "#a53662",
  pet: "#7045b0",
  coffee: "#80552f",
  health: "#237276",
  car: "#355bad",
  store: "#126662",
};
function symbol(d) {
  const sub = norm(d.subcategoria),
    c = d.categoria;
  let key = sub.includes("padaria")
    ? "bread"
    : sub.includes("confeit") || /\bbolos?\b/.test(norm(d.nome))
      ? "cake"
      : sub.includes("farmacia")
        ? "pill"
        : sub.includes("cafeteria")
          ? "coffee"
          : c === cats[0]
            ? "food"
            : c === cats[1]
              ? "car"
              : c === cats[2]
                ? "beauty"
                : c === cats[3]
                  ? "market"
                  : c === cats[7]
                    ? "pet"
                    : c === cats[11]
                      ? "health"
                      : "store";
  return [key, palette[key]];
}
// Links diretos somente a perfis do Instagram e números cadastrados.
function instagramProfile(raw) {
  const url = safeUrl(raw);
  if (!url) return "";
  const u = new URL(url), match = u.pathname.match(/^\/([a-z0-9_.]{1,30})\/?$/i);
  if (!/^(www\.)?instagram\.com$/.test(u.hostname) || u.port || !match) return "";
  if (/^(p|reel|reels|stories|explore|accounts|direct|about|tv|share)$/i.test(match[1])) return "";
  return "https://www.instagram.com/" + match[1] + "/";
}
function routeFor(d) {
  if(d.endereco&&d.numero) return {url:"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(addr(d)+", Lagoa Santa MG"),approx:CatalogoQualidade.state(d,"endereco").estado!=="confirmado"||CatalogoQualidade.state(d,"numero").estado!=="confirmado"};
  if(LagoaInterface.validPoint(d)) return {url:"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(d.latitude+","+d.longitude),approx:isApprox(d)};
  return null;
}
function hoursSummary(d){
  const state=CatalogoQualidade.state(d,"horario_semana").estado;
  if(state==="confirmado"&&d.horario)return '<small class="hours-evidence"><span>Horário habitual: </span>'+esc(d.horario)+'</small>';
  if(d.horario||state==="pendente"||state==="desatualizado")return '<small class="uncertain">Horário a confirmar</small>';
  return '<small class="uncertain">Horário não informado</small>';
}
function locationSummary(d){
  if(d.endereco)return esc(addr(d))+(d.numero?"":" · número não informado");
  return d.bairro?esc(d.bairro)+" · endereço não informado":"Endereço não informado";
}
function quickLink(url,label,glyph,d,tip=""){
  if(!url)return "";
  const title=tip?' title="'+esc(tip)+'"':"";
  return '<a class="quick-action" href="'+esc(url)+'" '+(url.startsWith("tel:")?'':'target="_blank" rel="noopener noreferrer" ')+'aria-label="'+esc(label+" · "+d.nome+(tip?" · "+tip:""))+'"'+title+'>'+icon(glyph)+esc(label)+'</a>';
}
function saveButton(d){
  return '<button type="button" class="quick-save" data-save-id="'+esc(d.id)+'" aria-pressed="'+fav.has(d.id)+'" aria-label="'+esc((fav.has(d.id)?"Salvo — remover dos favoritos":"Salvar")+" · "+d.nome)+'">'+icon("heart")+(fav.has(d.id)?"Salvo":"Salvar")+'</button>';
}
function resultRow(d) {
  const phone=LagoaBusca.phone(d),wa=LagoaBusca.whatsapp(d),route=routeFor(d),ig=instagramProfile(d.instagram);
  const actions=quickLink(phone?"tel:"+phone:"","Ligar","phone",d,"Telefone cadastrado; confirme com a empresa")+
    quickLink(wa?"https://wa.me/"+wa.slice(1):"","WhatsApp","chat",d,"Contato confirmado na fonte")+
    quickLink(route?.url,route?.approx?"Rota aprox.":"Rota","pin",d,route?.approx?"Localização aproximada; confirme o endereço":"Abrir rota externa")+
    (!phone&&!wa?quickLink(ig,"Instagram","chat",d,"Perfil cadastrado"):"")+saveButton(d);
  const unconfirmedWA=d.whatsapp&&!wa?'<small class="contact-note">WhatsApp cadastrado, a confirmar na ficha.</small>':"";
  return '<article class="resultRow" aria-label="'+esc(d.nome)+'">'+item(d,resultMeta.get(d.id))+'<div class="quick">'+actions+'</div>'+unconfirmedWA+'</article>';
}
const digitalPresenceIds = new Set(data.filter(d => {
  const ig = instagramProfile(d.instagram);
  if (!d.capa || !ig) return false;
  return d.capa === "capas/" + new URL(ig).pathname.split("/")[1] + ".svg";
}).map(d => d.id));
function reviewNote(d) {
  const msg=[d.confiabilidade==="Baixa"?"Dados cadastrais a confirmar":"",d.revisar_funcionamento?"Funcionamento a confirmar":"",d.revisar_unidade?"Unidade ou endereço a confirmar":""].filter(Boolean).join(" · ");
  return msg?'<small class="review-note">'+msg+'</small>':"";
}
function digitalPresenceBadge(d) {
  if (!digitalPresenceIds.has(d.id)) return "";
  return ' <span class="digital-presence" title="Logomarca e perfil de Instagram cadastrados, sem certificação">Perfil digital</span>';
}
// Capture image errors without inline scripts (compatible with CSP).
document.addEventListener("error",e=>{if(e.target instanceof HTMLImageElement&&e.target.classList.contains("capa"))e.target.remove();},true);
function capa(d) {
  return typeof d.capa==="string" && /^capas\/[A-Za-z0-9_.-]+\.svg$/.test(d.capa)
    ? '<img class="capa" src="' + esc(d.capa) + '" alt="" loading="lazy">'
    : "";
}
function item(d, meta=null) {
  const [k, color] = symbol(d);
  return '<button class="item '+(sel===d.id?"selected":"")+'" data-id="'+esc(d.id)+'"'+(sel===d.id?' aria-current="true"':"")+'><i style="--pin:'+color+'">'+icon(k)+capa(d)+'</i><span class="item-copy"><b>'+esc(d.nome)+digitalPresenceBadge(d)+'</b><small class="item-category">'+esc(d.subcategoria||d.categoria||"Categoria não informada")+distance(d)+'</small>'+reviewNote(d)+'<small class="address">'+(LagoaInterface.validPoint(d)?icon("pin"):"")+locationSummary(d)+(d.endereco&&CatalogoQualidade.state(d,"endereco").estado!=="confirmado"?" · a confirmar":"")+'</small>'+hoursSummary(d)+
    (meta?.notes?.length?'<small class="intent-note">'+meta.notes.map(esc).join(" · ")+'</small>':"")+
    '</span>'+icon("chevron")+'</button>';
}

const topics=[
 ["Farmácias","farmácia","pill","#dcf6ed"],["Mercados","mercado","market","#e4f4d9"],
 ["Restaurantes","restaurante","food","#ffe7dc"],["Padarias","padaria","bread","#fff2d9"],
 ["Postos","posto de combustível","car","#e5eef9"],["Serviços","serviços","store","#e9f2ee"],
 ["Pets","pet","pet","#ece6ff"],["Beleza","beleza","beauty","#fce3ed"]
];
$("categories").innerHTML=topics.map(([n,q,k])=>'<button data-query="'+esc(q)+'">'+icon(k)+'<span>'+n+'</span></button>').join("");
const small=()=>matchMedia("(max-width:820px)").matches;

let mapModule=null,mapPromise=null,requestedRecord=null;
const mapVisible=()=>document.body.dataset.surface!=="list";
function script(src){return new Promise((resolve,reject)=>{const el=document.createElement("script");el.src="./"+src;el.async=true;el.onload=resolve;el.onerror=()=>{el.remove();reject(new Error(src));};document.head.append(el);});}
function mapStyle(){if(document.getElementById("mapStyle"))return Promise.resolve();return new Promise((resolve,reject)=>{const el=document.createElement("link");el.id="mapStyle";el.rel="stylesheet";el.href="./mapa.css";el.onload=resolve;el.onerror=()=>{el.remove();reject(new Error("mapa.css"));};document.head.append(el);});}
function ensureMap(){
 if(mapModule)return Promise.resolve(mapModule);
 if(mapPromise)return mapPromise;
 const container=$("map");container.classList.add("pending");
 $("mapLoading").hidden=false;$("mapLoading").textContent="Preparando mapa…";
 const finishMap = lagoMotion.busy($("mapLoading"));
 mapPromise=Promise.all([window.L?Promise.resolve():script("leaflet.js"),window.LagoaMapa?Promise.resolve():script("mapa.js"),mapStyle(),readLocal("limites_municipais.geojson")]).then(([, , ,boundary])=>{
  // A rapid return to the list must not initialise Leaflet in a zero-size container.
  if(!mapVisible()){mapPromise=null;return null;}
  mapModule=LagoaMapa.create({boundary,readLocal,$,esc,icon,symbol,show,say,selectRecord,item,isApprox,updatePeek,getState:()=>({res,pos,chosen,sel})});
  $("mapLoading").hidden=true;
  mapModule.invalidateSize({pan:false});mapModule.frame(true);mapModule.draw();mapNeedsFrame=false;
  applyRecordFocus();
  return mapModule;
 }).catch(()=>{mapPromise=null;$("mapLoading").hidden=false;$("mapLoading").textContent="Mapa indisponível · tentar novamente";say("A lista continua disponível. Tente abrir o mapa novamente.");return null;}).finally(finishMap);
 return mapPromise;
}
$("mapLoading").onclick=()=>ensureMap().then(m=>m?.loadBase());
$("map").classList.add("pending");
for(const id of ["extent","plus","minus","layers"]){$(id).onclick=()=>ensureMap().then(m=>{if(m)$(id).click();});}
const map={
 invalidateSize:options=>mapModule?.invalidateSize(options),
};
function applyRecordFocus(){
 if(!requestedRecord||!mapModule||!mapVisible())return;
 const id=requestedRecord;requestedRecord=null;
 const record=res.find(d=>d.id===id&&d.id===sel);
 if(record&&LagoaInterface.validPoint(record))mapModule.focusRecord(record);
}
function focusRecordOnMap(d){
 if(!LagoaInterface.validPoint(d))return;
 requestedRecord=d.id;
 if(!mapVisible())setSurface("map");
 if(mapModule)applyRecordFocus();else ensureMap();
}
function draw(){
 if(!mapVisible())return;
 if(mapModule){mapModule.draw();return;}
 // Home remains lightweight until the user opens the map. Results and
   // the dedicated map screen initialise immediately.
   if(chosen||screen==="map"){ensureMap();return;}
   $("mapLoading").hidden=false;$("mapLoading").textContent="Abrir mapa local";
}
function frame(force=false){if(mapModule&&mapVisible())mapModule.frame(force);}
function original(){mapModule?.original();}
function highlight(id,on){mapModule?.highlight(id,on);}
function isApprox(d){return LagoaInterface.approx(d,CatalogoQualidade.state(d,"coordenadas").estado);}
function updatePeek(){
  const d=res.find(x=>x.id===sel),peek=$("mapPeek");
  peek.hidden=!d||!LagoaInterface.validPoint(d)||document.body.classList.contains("alone");
  if(peek.hidden){delete peek.dataset.record;return;}
  if(peek.dataset.record===d.id)return;
  peek.dataset.record=d.id;
  peek.innerHTML='<button id="dismissPeek" aria-label="Limpar seleção">'+icon("x")+'</button><strong>'+esc(d.nome)+'</strong><small>'+esc(d.subcategoria||d.categoria)+' · '+esc(d.bairro||"Bairro não informado")+(isApprox(d)?" · ponto aproximado":"")+'</small><div><button class="solid" id="peekDetail">Ver ficha</button><button id="peekList">Ver na lista</button></div>';
  $("peekDetail").onclick=()=>card(d);
  $("peekList").onclick=()=>{setSurface("list");selectRecord(d,true);$("list").querySelector(".item.selected")?.focus({preventScroll:true});};
  $("dismissPeek").onclick=()=>{sel="";updateSelection();};
}
function updateSelection(){
  if(requestedRecord!==sel)requestedRecord=null;
  document.querySelectorAll("#list .item").forEach(el=>{const on=el.dataset.id===sel;el.classList.toggle("selected",on);if(on)el.setAttribute("aria-current","true");else el.removeAttribute("aria-current");});
  mapModule?.updateSelection();
  updatePeek();
}
function selectRecord(d,scroll=false){
  sel=d.id;
  const ix=res.findIndex(x=>x.id===sel);
  if(scroll&&ix>=limit){limit=ix+1;list();}
  updateSelection();
  if(scroll&&document.body.dataset.surface!=="map")$("list").querySelector(".item.selected")?.scrollIntoView({block:"nearest"});
}

for (const event of ["mouseover", "mouseout", "focusin", "focusout"])
  $("list").addEventListener(event, (e) => {
    const el = e.target.closest(".item");
    if (el && !el.contains(e.relatedTarget))
      highlight(el.dataset.id, event === "mouseover" || event === "focusin");
  });

let backWatcher=null;
const searchEngine=LagoaBusca.create(data);
let currentSearch={rows:[],intent:searchEngine.parse(""),exactCount:0};
let resultMeta=new Map();
let sortMode="relevance",sortTouched=false,inputTimer=null;
function remember(v) {
  if (v.trim().length > 1) {
    hist = [v.trim(), ...hist.filter((x) => norm(x) !== norm(v))].slice(0, 6);
    put("hist", hist);
  }
}
let chosen = false,
  sug = [],
  si = -1,
  showAll = false;
function hideIdeas() {
  $("ideas").hidden = true;
  $("q").setAttribute("aria-expanded", "false");
  $("q").removeAttribute("aria-activedescendant");
  si = -1;
}
function ideas() {
  const v = norm($("q").value);
  sug=searchEngine.suggest($("q").value,currentSearch.rows,small()?4:6);
  hideIdeas();
  if (
    !sug.length ||
    v.length < 2 ||
    (small() && innerHeight<500) ||
    document.activeElement !== $("q")
  )
    return;
  $("ideas").innerHTML = sug
    .map(
      (x, i) =>
        '<button type="button" role="option" aria-selected="false" id="sug' +
        i +
        '" data-query="' +
        esc(x) +
        '">' +
        icon("search") +
        esc(x) +
        "</button>",
    )
    .join("");
  $("ideas").hidden = false;
  $("q").setAttribute("aria-expanded", "true");
}
let screen="home",manualMode=null,locationRequest=0,exploreContext=null,listPosition=0,mapNeedsFrame=true;
function renderSurface(){
  const mode=LagoaInterface.viewportMode(innerWidth,screen,manualMode);
  lagoMotion.navigate(screen);
  document.body.dataset.screen=screen;document.body.dataset.surface=mode;
    $("resultsHeading").textContent=only?"Favoritos":screen==="map"?"Locais no mapa":"Resultados";
    $("savedPrivacy").hidden=!only;
  document.body.classList.toggle("alone",mode==="list");
  const nav={home:"home",explore:"explore",map:"mapTab",saved:"fav"};
  for(const id of Object.values(nav)){const el=$(id),on=id===nav[screen];el.classList.toggle("on",on);if(on)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current");}
  $("listView").setAttribute("aria-pressed",String(mode==="list"||mode==="split"&&screen!=="map"));
  $("mapView").setAttribute("aria-pressed",String(mode==="map"||mode==="split"&&screen==="map"));
  $("mapToolbar").hidden=mode==="list"||!chosen;
  $("mapLegend").hidden=mode==="list"||!chosen;
  $("mapSummary").textContent=res.filter(LagoaInterface.validPoint).length+" no mapa · "+res.length+" na lista";
  if(mode==="list")$("mapPeek").hidden=true;
}
function setSurface(mode){
  const previousMode=document.body.dataset.surface;
  if(previousMode!=="map")listPosition=$("list").scrollTop;
  screen=mode==="map"?"map":only?"saved":"explore";
  manualMode=mode==="list"?"list":null;
  renderSurface();
  if(document.body.dataset.surface!=="list"){map.invalidateSize({pan:false});draw();if(mapNeedsFrame){frame(true);mapNeedsFrame=false;}}
  if(document.body.dataset.surface!=="map"){$("list").scrollTop=listPosition;updateSelection();}
}
function captureExplore(){return {q:$("q").value,values:[...combo,"km"].map(k=>[k,$(k).value]),checks:checks.filter(k=>$(k).checked),sortMode,sortTouched,showAll,scroll:document.body.dataset.surface==="map"?listPosition:$("list").scrollTop,sel,limit};}
function navigate(next){
  if(next===screen){if(next==="home"){document.querySelector("aside").scrollTop=0;document.querySelector("main").scrollTop=0};return;}
  hideIdeas();$("box").close();
  if(screen==="explore"||screen==="map"&&!only)exploreContext=captureExplore();
  if(next==="map"&&chosen){setSurface("map");return;}
  if(next==="saved"&&screen==="map"&&only){setSurface("list");return;}
  if(next==="explore"&&screen==="map"&&!only){setSurface("list");manualMode=null;renderSurface();if(!small()){map.invalidateSize({pan:false});draw();}return;}
  clearFields();screen=next;manualMode=null;
  if(next==="saved"){only=true;showAll=true;}
  else if(next!=="home"){showAll=true;
    if(exploreContext){const c=exploreContext;$("q").value=c.q;c.values.forEach(([k,v])=>$(k).value=k==="km"&&!pos?"":v);c.checks.forEach(k=>$(k).checked=true);sortMode=c.sortMode==="distance"&&!pos?"relevance":c.sortMode;sortTouched=c.sortTouched;showAll=c.showAll||next==="map";search(false);limit=c.limit;sel=c.sel;listPosition=c.scroll;list();$("list").scrollTop=c.scroll;updateSelection();if(document.body.dataset.surface!=="list"){map.invalidateSize({pan:false});draw();frame(true);}return;}
  }
  search();if(next==="home"){document.querySelector("aside").scrollTop=0;document.querySelector("main").scrollTop=0;if(location.hash)try{history.replaceState(null,"",location.href.split("#")[0]);}catch{}}
}
let lastWidth=innerWidth;
function resizeSurface(){if((lastWidth<=820)!==(innerWidth<=820)){manualMode=null;renderSurface();if(document.body.dataset.surface!=="list"){map.invalidateSize({pan:false});draw();frame(true);}}lastWidth=innerWidth;}
window.addEventListener("resize",resizeSurface);
function viewportHeight(){
 const v=window.visualViewport,focused=document.activeElement?.matches("input,textarea");
 const keyboard=!!(focused&&v&&innerHeight-v.height>120);
 document.body.classList.toggle("keyboard-open",keyboard);
 document.body.style.setProperty("--app-height",(v?v.height:innerHeight)+"px");
}
window.visualViewport?.addEventListener("resize",viewportHeight);window.addEventListener("resize",viewportHeight);
document.addEventListener("focusin",viewportHeight);document.addEventListener("focusout",()=>setTimeout(viewportHeight,0));viewportHeight();

let lastSearch=null,recentKey=null;
function search(reframe = true, preview=false) {
  const query=norm($("q").value),km=+$("km").value;
  const active=combo.filter(k=>$(k).value).concat(checks.filter(k=>$(k).checked));
  if(km)active.push("km");
  const parsed=searchEngine.parse($("q").value);
  const selecting=!!(query.length>=2||active.length||only||showAll||preview);
  const effectiveSort=sortTouched?sortMode:(parsed.flags.has("near")&&pos?"distance":sortMode);
  const now=new Date();
  const key=JSON.stringify([$("q").value,active.map(k=>[k,checks.includes(k)?$(k).checked:$(k).value]),only,only?[...fav]:null,pos,effectiveSort,selecting,Math.floor(+now/60000)]);
  const output=lastSearch?.key===key?lastSearch.output:selecting?searchEngine.search($("q").value,{
    all:true,pos,sort:effectiveSort,now,parsed,
    filter:d=>(!only||fav.has(d.id))&&!active.some(k=>k==="km"?dist(d)>km:checks.includes(k)?!fieldAvailable(d,k,now):$(k).value!==(d[k]||"Não informado"))
  }):{rows:[],intent:parsed,exactCount:0};
  if(preview)return output.rows.length;
  lastSearch={key,output};
  if(currentSearch!==output){currentSearch=output;res=output.rows.map(x=>x.d);resultMeta=new Map(output.rows.map(x=>[x.d.id,x]));}
  chosen=selecting;
  $("sort").value=effectiveSort;
  $("q").placeholder=only?"Buscar nos favoritos":small()?"O que você precisa?":"Ex. farmácia 24h, pizza que entrega…";
  $("clear").hidden=!$("q").value;
  $("filter").classList.toggle("active",!!active.length);
  if(chosen&&screen==="home")screen=only?"saved":"explore";
  if(!chosen)screen="home";
  $("discover").hidden=chosen;
  $("results").hidden=!chosen;
  if(chosen&&!backWatcher&&"CloseWatcher" in window&&navigator.userActivation?.isActive){
    backWatcher=new CloseWatcher();
    backWatcher.onclose=()=>{backWatcher=null;navigate("home")};
  }else if(!chosen&&backWatcher){backWatcher.destroy();backWatcher=null;}
  $("hint").hidden=chosen;
  $("locationStatus").hidden=!pos;
  $("filterCount").textContent=active.length; $("filterCount").hidden=!active.length;$("filter").setAttribute("aria-label",active.length?"Filtros · "+active.length+" ativos":"Filtros");
  $("badge").textContent=fav.size||"";$("fav").setAttribute("aria-description",fav.size?fav.size+" favoritos salvos":"Nenhum favorito salvo");
  $("share").hidden=only;
  document.body.classList.toggle("searching",chosen);
  $("activeFilters").innerHTML=active.map(k=>'<button data-remove="'+k+'" aria-label="Remover filtro: '+esc(k==="km"?km+" km":checks.includes(k)?labels[k]:$(k).value)+'">'+esc(k==="km"?km+" km":checks.includes(k)?labels[k]:$(k).value)+icon("x")+"</button>").join("");
  $("mapnote").hidden = true;
  renderSurface();
  $("hint").textContent="Busque para ver os locais no mapa";
  if(chosen){
    const n=res.filter(LagoaInterface.validPoint).length;
    const alternatives=res.length-output.exactCount,flags=parsed.flags;
    const constrained=parsed.hood||[...flags].some(f=>f!=="near");
    $("count").innerHTML="<b>"+(only?"Favoritos · ":"")+res.length+(res.length===1?" opção":" opções")+"</b><span>"+(n?n+" no mapa":"Sem ponto no mapa")+"</span>";
    const notes=[];
    if(output.relatedOnly)notes.push("Não encontramos o serviço solicitado. Veja referências relacionadas; não são prestadores confirmados.");
    else if(constrained&&alternatives)notes.push((output.exactCount?output.exactCount+" compatíveis com os critérios. ":"Nenhuma combinação integralmente confirmada. ")+alternatives+" alternativa"+(alternatives===1?"":"s")+" sinalizada"+(alternatives===1?"":"s")+".");
    if(flags.has("open"))notes.push("Horários habituais, não abertura em tempo real. Em feriados ou datas especiais sem confirmação, o atendimento fica a confirmar.");
    if(flags.has("hours24"))notes.push("24 horas se refere ao horário habitual documentado; confirme exceções com a empresa.");
    if(flags.has("family")&&!output.exactCount)notes.push("Estrutura infantil não verificada; consulte as opções de alimentação.");
    if(flags.has("delivery"))notes.push("Delivery documentado não garante estoque ou área de entrega.");
    if((flags.has("near")||effectiveSort==="distance")&&!pos)notes.push("Use a localização para ordenar pelos pontos conhecidos ou informe o bairro.");
    if(pos)notes.push("Distância aproximada em linha reta, não tempo de viagem.");
    if(km)notes.push("Raio inclui apenas locais mapeados.");
    if(notes.length)$("count").innerHTML+='<details class="search-notes"'+(output.relatedOnly?" open":"")+'><summary>Informações e limites da busca</summary><small>'+notes.map(esc).join(" ")+"</small></details>";
    if(!pos&&(flags.has("near")||effectiveSort==="distance"))$("count").insertAdjacentHTML("beforeend",'<button type="button" id="searchNear" class="near-cta">'+icon("target")+' Usar localização</button>');
    if($("searchNear"))$("searchNear").onclick=()=>requestLocation(true);
  }
  if(reframe){limit=32;sel="";listPosition=0;mapNeedsFrame=true;}else if(!res.some(d=>d.id===sel))sel="";
  if(reframe)$("list").scrollTop = 0;
  list();
  draw();
  if (reframe) {
    map.invalidateSize({ animate: false, pan: false });
    if(document.body.dataset.surface!=="list"){frame(true);mapNeedsFrame=false;}
  }
  const nextRecent=JSON.stringify(hist);if(recentKey!==nextRecent){recentKey=nextRecent;
  $("recent").innerHTML = hist.length
    ? '<div class="row"><h2>Buscas recentes</h2><button data-erase>Limpar</button></div><div class="chips">' +
      hist
        .map(
          (t) =>
            '<button data-query="' +
            esc(t) +
            '">' +
            icon("time") +
            esc(t) +
            "</button>",
        )
        .join("") +
      "</div>"
    : "";
  }
}
let renderedListHTML=null;
function list() {
  const before=$("list").scrollTop;
  const groupTitles={0:"Opções compatíveis",1:"Alternativas · informação a confirmar",2:"Alternativas · outros critérios",3:"Referências relacionadas · serviço não confirmado"};
  const showGroups=currentSearch.rows.some(r=>r.tier>0);
  let last=-1,html="";
  if(chosen&&res.length){
    for(const d of res.slice(0,limit)){
      const tier=resultMeta.get(d.id)?.tier||0;
      if(showGroups&&last!==tier){html+='<h3 class="result-group">'+groupTitles[tier]+'</h3>';last=tier;}
      html+=resultRow(d);
    }
    if(limit<res.length)html+='<button id="more">Mostrar mais</button>';
  }else if(chosen){
    const filtered=combo.some(k=>$(k).value)||checks.some(k=>$(k).checked)||+$("km").value;
    const suggested=searchEngine.suggest($("q").value,[],3);
    const fallback=suggested.length?suggested:["Farmácia","Restaurante","Mercado"];
    const hospital=!only&&currentSearch?.intent?.words.some(w=>w.key==="hospital");
    html='<div class="empty"><img class="empty-art" alt="" width="512" height="512" src="./marca/'+(only?"sem-salvos":"sem-resultados")+'.webp">'+'<h2>'+(only&&!fav.size?"Seus salvos aparecem aqui":"Não encontramos correspondências")+'</h2><p>'+
      (only&&!fav.size?"Toque em Salvar no cartão de um estabelecimento para encontrá-lo depois.":filtered?"Os filtros selecionados podem excluir opções úteis. Altere somente os filtros para manter a pesquisa.":"Verifique a escrita, tente um serviço mais geral ou escolha um bairro.")+'</p>'+
      (hospital?'<p>O catálogo não encontrou um hospital compatível. Clínicas e fornecedores não são hospitais. <a href="https://www.lagoasanta.mg.gov.br/contatos/149-hospital-dr-lindouro-avelar-santa-casa" target="_blank" rel="noopener noreferrer">Consultar referência oficial da Prefeitura</a>.</p>':"")+
      (filtered?'<button class="solid" id="relaxFilters">Remover filtros, manter busca</button>':"")+
      (only||hospital?"":'<div class="empty-options"><small>'+(suggested.length?"Experimente":"Buscas úteis")+'</small>'+fallback.map(v=>'<button data-query="'+esc(v)+'">'+esc(v)+'</button>').join("")+'</div>')+
      '<button id="clean">Explorar categorias</button></div>';
  }
  if(renderedListHTML!==html){$("list").innerHTML=html;renderedListHTML=html;} $("list").scrollTop=before;updateSelection();
  if($("more"))$("more").onclick=()=>{const offset=limit;limit+=48;list();$("list").querySelectorAll(".resultRow .item")[offset]?.focus()};
  if($("clean"))$("clean").onclick=()=>navigate("home");
  if($("relaxFilters"))$("relaxFilters").onclick=()=>{for(const k of [...combo,"km"])$(k).value="";for(const k of checks)$(k).checked=false;showAll=true;search();};
}
function toggleSaved(id){
  if(!data.some(d=>d.id===id))return;
  fav.has(id)?fav.delete(id):fav.add(id);
  put("fav",[...fav]);renderedListHTML=null;$("badge").textContent=fav.size||"";$("fav").setAttribute("aria-description",fav.size?fav.size+" favoritos salvos":"Nenhum favorito salvo");
  say(fav.has(id)?"Estabelecimento salvo":"Removido dos salvos");
  if(only&&!fav.has(id)){search(false);if($("box").open)$("box").close();return;}
  const d=data.find(x=>x.id===id);
  document.querySelectorAll("[data-save-id]").forEach(b=>{
    if(b.dataset.saveId===id){b.setAttribute("aria-pressed",fav.has(id));b.setAttribute("aria-label",(fav.has(id)?"Salvo — remover dos favoritos":"Salvar")+" · "+d.nome);b.innerHTML=icon("heart")+(fav.has(id)?"Salvo":"Salvar");}
  });
  if($("save")){$("save").textContent=fav.has(id)?"♥ Salvo":"♡ Salvar";$("save").setAttribute("aria-pressed",fav.has(id));}
}
function clearFields() {
  clearTimeout(inputTimer);sortMode="relevance";sortTouched=false;
  for (let k of ["q", ...combo, "km"]) $(k).value = "";
  for (let k of checks) $(k).checked = false;
  for(const k of ["subcategoria","bairro"])$(k).innerHTML='<option value="">Todos</option>'+LagoaInterface.options(data,k).map(([v,n])=>'<option value="'+esc(v)+'">'+esc(v)+' ('+n+')</option>').join("");
  only = false;
  showAll = false;
  hideIdeas();
}

function reset() {
  clearFields();screen="home";manualMode=null;exploreContext=null;
  locationRequest++;pos = null;
  $("near").removeAttribute("aria-busy");
  $("near").classList.remove("active");
  $("filters").close();
  $("box").close();
  search();
  if (location.hash)
    try {
      history.replaceState(null, "", location.href.split("#")[0]);
    } catch {}
}
function ask(v, all = false) {
  clearTimeout(inputTimer);
  if (all) reset();
  $("box").close();
  hideIdeas();
  $("q").value = v;
  remember(v);if(norm(v)==="perto de mim")say("Toque em Perto de mim ou pesquise pelo bairro.");
  $("q").blur();
  search();
}
$("find").onsubmit = (e) => {
  e.preventDefault();
  ask(si >= 0 ? sug[si] : $("q").value);
};
$("q").oninput = () => {
  if (!$("q").value) showAll = screen!=="home";
  clearTimeout(inputTimer);hideIdeas();
  inputTimer=setTimeout(()=>{search();ideas()},220);
};
$("q").onkeydown = (e) => {
  if (e.key === "Escape") {
    e.preventDefault();
    if (!$("ideas").hidden) hideIdeas();
    else reset();
  }
  if (!$("ideas").hidden && ["ArrowDown", "ArrowUp"].includes(e.key)) {
    e.preventDefault();
    si = (si + (e.key === "ArrowDown" ? 1 : -1) + sug.length) % sug.length;
    sug.forEach((_, i) => $("sug" + i).setAttribute("aria-selected", i === si));
    $("q").setAttribute("aria-activedescendant", "sug" + si);
  }
};
document.addEventListener("focusin", (e) => {
  if (!e.target.closest(".search")) hideIdeas();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!e.target.closest(".search")) hideIdeas();
  if (!b) return;
  if(b.dataset.saveId){toggleSaved(b.dataset.saveId);return;}
  if (b.dataset.query) ask(b.dataset.query, !!b.closest("#detail"));
  if (b.dataset.remove) {
    let k = b.dataset.remove;
    if (checks.includes(k)) $(k).checked = false;
    else $(k).value = "";
    search();
  }
  if (b.hasAttribute("data-erase")) {
    hist = [];
    put("hist", hist);
    $("recent").innerHTML = "";
    say("Histórico apagado");
  }

  if (b.id === "surprise" || b.id === "again") surprise();
});
$("clear").onclick = () => {
  clearTimeout(inputTimer);
  showAll = screen!=="home";
  $("q").value = "";
  hideIdeas();
  search();
  $("q").focus();
};
$("back").onclick=$("brand").onclick=$("home").onclick=()=>navigate("home");
$("explore").onclick=()=>navigate("explore");
$("mapTab").onclick=()=>navigate("map");
$("fav").onclick=()=>navigate("saved");
$("listView").onclick=$("mapToList").onclick=()=>setSurface("list");
$("mapView").onclick=()=>setSurface("map");
$("sort").onchange=()=>{
  sortMode=$("sort").value;sortTouched=true;
  if(sortMode==="distance"&&!pos){search();requestLocation(true);}else search();
};

$("all").onclick = () => {
  show(
    '<h2>Todas as categorias</h2><div class="groups">' +
      cats
        .map(
          (c, i) =>
            '<button data-cat="' +
            i +
            '">' +
            esc(c) +
            "<small>" +
            data.filter((d) => d.categoria === c).length +
            "</small>" +
            icon("chevron") +
            "</button>",
        )
        .join("") +
      '</div><button class="solid" id="directory">Ver todo o catálogo</button>',
  );
  document.querySelectorAll("[data-cat]").forEach(
    (b) =>
      (b.onclick = () => {
        reset();
        $("categoria").value = cats[b.dataset.cat];
        search();
      }),
  );
  $("directory").onclick = () => {
    reset();
    showAll = true;
    search();
  };
};

const seen = new Set();
function surprise() {
  let choices = data.filter(
    (d) =>
      LagoaInterface.validPoint(d) &&
      d.confiabilidade === "Média" &&
      d.telefone &&
      !seen.has(d.id),
  );
  if (!choices.length) {
    if(!seen.size){say("Nenhuma sugestão disponível.");return;}
    seen.clear();
    return surprise();
  }
  let d = choices[Math.floor(Math.random() * choices.length)];
  seen.add(d.id);
  reset();
  ask(d.subcategoria);
  card(d);
}

function action(u, t) {
  const contact=t==="Ligar"&&/^tel:\+55\d{10,11}$/.test(u)||t==="E-mail"&&/^mailto:[^\s?@]+@[^\s?@]+$/.test(u);
  u=contact?u:safeUrl(u);
  if(u&&!contact)t+=LagoaStorage.externalLinkWarning(u);
  return u
    ? '<a class="action" target="_blank" rel="noopener noreferrer" href="' +
        esc(u) +
        '">' +
        esc(t) +
        "</a>"
    : "";
}
function formatPhone(v) {
  return v?.replace(/^\+55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3") || null;
}
function fieldDetails(d) {
  const fields = {
    endereco:"Endereço", numero:"Número", bairro:"Bairro", cep:"CEP",
    coordenadas:"Coordenadas", telefone:"Telefone", whatsapp:"WhatsApp", email:"E-mail",
    horario_semana:"Horário habitual", delivery:"Delivery", domicilio:"Atendimento em domicílio",
    presencial:"Atendimento presencial", website:"Site", subcategoria:"Classificação"
  };
  return Object.entries(fields).map(([field,label]) => {
    const e=CatalogoQualidade.state(d,field);
    const value=field==="horario_semana" ? d.horario : field==="coordenadas" ? (LagoaInterface.validPoint(d)?d.precisao:"Sem ponto cadastrado") :
      /^(telefone|whatsapp)$/.test(field) ? formatPhone(d[field]) :
      ["delivery","domicilio","presencial"].includes(field) ? (d[field]===true?"Indicado no cadastro":d[field]===false?"Não oferecido segundo o cadastro":"") : d[field];
    const source=safeUrl(e.fonte);
    return '<dt>'+esc(label)+'</dt><dd>'+ (value?esc(value)+' · ':'')+
      '<small class="field-state">'+esc(e.label)+'</small>'+
      (typeof e.consultado_em==="string"?' · Consulta: '+esc(e.consultado_em.split("-").reverse().join("/")):'')+
      (e.revisar_em?' · Revisar até '+esc(e.revisar_em.split("-").reverse().join("/")):'')+
      (source?' · <a target="_blank" rel="noopener noreferrer" href="'+esc(source)+'">Fonte'+esc(LagoaStorage.externalLinkWarning(source))+'</a>':'')+
      (e.nota?'<small>'+esc(e.nota)+'</small>':'')+'</dd>';
  }).join("");
}
function card(d) {
  if(!d)return;
  if (!res.some((o) => o.id === d.id)) {
    clearFields();screen="explore";manualMode=null;
    $("q").value = d.nome;
    search(false);
  }
  selectRecord(d);
  focusRecordOnMap(d);
  remember($("q").value);

  const route=routeFor(d),phone=LagoaBusca.phone(d),wa=LagoaBusca.whatsapp(d);
  const [glyph, color] = symbol(d);
  show(
    '<i class="heroicon' + (d.capa ? " hascapa" : "") + '" style="--pin:' +
      color +
      '">' +
      icon(glyph) +
      capa(d) +
      "</i><small>" +
      esc(d.categoria) +
      "</small><h2>" +
      esc(d.nome) + digitalPresenceBadge(d) +
      "</h2>"+reviewNote(d)+'<div class="detail-essential"><p class="detail-address">'+locationSummary(d)+distance(d)+'</p>'+
      (d.endereco?'<small>'+esc(CatalogoQualidade.state(d,"endereco").label)+(route?.approx?" · Rota aproximada":"")+'</small>':"")+
      (!LagoaInterface.validPoint(d)?'<small>Sem ponto cadastrado para mostrar no mapa.</small>':"")+
      hoursSummary(d)+(d.horario&&CatalogoQualidade.state(d,"horario_semana").estado==="confirmado"?'<small>Horário habitual; exceções e funcionamento atual não confirmados.</small>':"")+
      '<div class="row wrap essential-actions">'+
      action(phone&&"tel:"+phone,"Ligar")+
      action(wa&&"https://wa.me/"+wa.slice(1),"WhatsApp")+
      action(route?.url,route?.approx?"Rota aproximada":"Traçar rota")+
      '<button id="save" aria-pressed="'+fav.has(d.id)+'">'+(fav.has(d.id)?"♥ Salvo":"♡ Salvar")+'</button></div>'+
      (phone?'<small>Telefone cadastrado: '+esc(formatPhone(phone))+' · '+esc(CatalogoQualidade.state(d,"telefone").label)+'</small>':"")+
      (d.whatsapp&&!wa?'<small>WhatsApp cadastrado sem evidência atual suficiente; veja os dados abaixo.</small>':"")+
      (!phone&&!wa?'<small>Nenhuma ligação ou WhatsApp disponível para ação rápida; veja a evidência nos dados da ficha.</small>':"")+
      '</div><div class="row wrap secondary-actions">'+
      action(instagramProfile(d.instagram),"Instagram")+action(d.facebook,"Facebook")+action(d.website,"Site")+action(d.email&&"mailto:"+d.email,"E-mail")+
      '<button id="send">Compartilhar</button></div>'+
      (d.descricao?"<p>"+esc(d.descricao)+"</p>":"")+
      (digitalPresenceIds.has(d.id)?'<details><summary>Sobre o perfil digital</summary><p>Logomarca e Instagram cadastrados. Não é certificação, autenticação, autorização do titular ou confirmação do funcionamento.</p><a href="./termos.html#selo">Entenda o indicador</a></details>':"")+
      "<details><summary>Dados, horários e fontes</summary><p>Os estados descrevem a documentação de cada campo, não a qualidade do serviço. Horários são habituais: feriados, exceções e funcionamento em tempo real não estão confirmados. Campos não informados não significam ausência do serviço. CNEFE é o cadastro de endereços do IBGE.</p><dl>" + fieldDetails(d) +
      Object.entries({
        "Modalidade cadastrada · confirme": d.modalidade,
        Área: d.area_atendimento,
        Produtos: d.produtos,
        Serviços: d.servicos,
        Situação: d.situacao,
        "Dados consultados em": d.verificacao?.split("-").reverse().join("/"),
        Nota: [d.observacoes,d.nota_revisao_catalogo].filter(Boolean).join(" · "),
        "Imagem": d.capa_tipo,
      })
        .filter(([k, v]) => v || ["Telefone", "Horário"].includes(k))
        .map(([k, v]) => "<dt>" + k + "</dt><dd>" + esc(v) + "</dd>")
        .join("") +
      '</dl></details><section class="maintain" aria-label="Gerenciar esta ficha"><h3>Informações incorretas? Você é responsável por este negócio?</h3><div class="row wrap"><button id="edit">Solicitar correção</button><button id="removeFicha">Solicitar remoção</button><button id="own">Atualizar meu cadastro</button></div><small>Solicitações gratuitas, analisadas por e-mail.</small></section><small>Fontes · ' +
      esc(d.origem === "meta" ? "Meta via Overture" : d.origem) +
      '</small><div class="row wrap">' +
      (d.fontes||"")
        .split(" | ")
        .map((u, i) => action(u, "Fonte " + (i + 1)))
        .join("") +
      action(d.capa_fonte, "Fonte da imagem") +
      "</div>" + (d.verificacao ? '<p class="source-date">Dados consultados em ' + esc(d.verificacao.split("-").reverse().join("/")) + '. Confirme diretamente com o estabelecimento.</p>' : '') + '<div class="legal-links"><a href="./termos.html">Termos de uso</a><a href="./privacidade.html">Privacidade</a></div>', 
  );
  if (LagoaInterface.validPoint(d)) {
    const pinpoint = document.createElement("button");
    pinpoint.className = "action";
    pinpoint.innerHTML = icon("pin") + " Ver no mapa";
    pinpoint.id = "pinpoint";
    $("detail").querySelector(".secondary-actions").prepend(pinpoint);
    pinpoint.onclick = () => {
      $("box").close();
      if (!res.some((o) => o.id === d.id)) {
        reset();
        ask(d.nome);
      }
      selectRecord(d);setSurface("map");focusRecordOnMap(d);
      $("mapToList").focus({ preventScroll: true });
    };
  }
  if (seen.has(d.id))
    $("detail").insertAdjacentHTML(
      "beforeend",
      '<button id="again" class="solid">' +
        icon("shuffle") +
        " Outra surpresa</button>",
    );
  const more = data
    .filter(
      (x) => x.id !== d.id && x.subcategoria === d.subcategoria && LagoaInterface.validPoint(x),
    )
    .sort((a, b) =>
      LagoaInterface.validPoint(d)
        ? LagoaBusca.geographic(a,[d.latitude,d.longitude])-LagoaBusca.geographic(b,[d.latitude,d.longitude])
        : 0,
    )
    .slice(0, 3);
  if (more.length)
    $("detail").insertAdjacentHTML(
      "beforeend",
      "<h3>Outras opções no segmento</h3>" + more.map(d=>item(d)).join(""),
    );
  $("save").onclick=()=>toggleSaved(d.id);
  $("send").onclick = () => share(d.id);
  $("edit").onclick = () => suggest(d,"correcao");
  $("removeFicha").onclick = () => suggest(d,"remocao");
  $("own").onclick = () => suggest(d,"atualizacao");
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-id]");
  if (b) card(data.find((d) => d.id === b.dataset.id));
});
async function copyValue(value){
  try{await navigator.clipboard.writeText(value);return true}catch{return false}
}
function suggest(d, tipo = "cadastro") {
  const p = new URLSearchParams({tipo});
  if(d?.id)p.set("id",d.id);
  if(d?.nome)p.set("nome",d.nome);
  // Fragment stays in the browser; fields are not sent as request parameters.
  location.href="./solicitacao.html#"+p.toString();
}
$("join").onclick=()=>suggest();
function share(id) {
  let p = new URLSearchParams();
  if (id) p.set("id", id);
  else
    for (let k of ["q", ...fields, "km"]) {
      let v = checks.includes(k) ? $(k).checked : $(k).value;
      if (v) p.set(k, v);
    }
  if(!id&&sortTouched&&sortMode!=="relevance")p.set("ordem",sortMode);
  if (showAll && !id) p.set("todos", "1");
  let hash = "#" + p.toString(),
    u = location.protocol==="file:"?location.href.split("#")[0]+hash:new URL("./",location.href).href+hash;
  show(
    "<h2>Compartilhar</h2><p>" +
      (location.protocol === "file:"
        ? "Arquivo local. Use o trecho a partir de # após o endereço de outra cópia do guia. Um link público exige hospedagem."
        : "Copie o link. Favoritos e posição são privados.") +
      '</p><textarea id="url" readonly rows="4">' +
      esc(u) +
      '</textarea><button id="copy">Copiar link</button>',
  );
  if(location.protocol==="file:")$("url").value=hash;
  if(navigator.share&&location.protocol!=="file:"){
    const b=document.createElement("button");b.textContent="Compartilhar pelo aparelho";
    b.onclick=()=>navigator.share({url:u}).catch(()=>{$("url").select()});$("detail").append(b)
  }
  $("copy").onclick = async () => {
    $("url").select();
    $("copy").textContent=await copyValue($("url").value)?"Copiado":"Copie o trecho selecionado";
  };
}
let previous;
function locate(preferDistance=false) {
  const request=++locationRequest;
  $("near").setAttribute("aria-busy","true");
  const fail=()=>{
    if(request!==locationRequest)return;
    $("near").removeAttribute("aria-busy");
    $("km").value="";pos=null;
    $("near").classList.remove("active");sortMode="relevance";sortTouched=false;search();
    say("Não foi possível localizar. Continue a busca ou informe um bairro.");
    if(chosen){$("count").insertAdjacentHTML("beforeend",'<button id="nearFallback" class="near-cta">Localização indisponível · escolher bairro</button>');$("nearFallback").onclick=()=>openFilters(true);}
  };
  if(!navigator.geolocation)return fail();
  say("Obtendo localização…");
  navigator.geolocation.getCurrentPosition(p=>{
    if(request!==locationRequest)return;
    $("near").removeAttribute("aria-busy");
    if(!LagoaInterface.validPoint(p.coords))return fail();
    pos=[p.coords.latitude,p.coords.longitude];$("near").classList.add("active");
    if(!chosen){sortMode="distance";sortTouched=true;showAll=true;}
    else if(preferDistance&&!searchEngine.parse($("q").value).exact){sortMode="distance";sortTouched=true;}
    search();
    if(!res.length)original();
    say("Distâncias aproximadas disponíveis");
  },fail,{timeout:10000,maximumAge:60000});
}
let locationPreference=false;
function requestLocation(preferDistance=false){
  locationPreference=preferDistance;
  if(pos){locate(preferDistance);return;}
  $("locationDialog").returnValue="";$("locationDialog").showModal();
}
$("allowLocation").onclick=()=>{$("locationDialog").close("allow");locate(locationPreference);};
$("chooseBairro").onclick=()=>{$("km").value="";if(sortMode==="distance"){sortMode="relevance";sortTouched=false;}$("locationDialog").close("bairro");search(false);openFilters(true);};
$("cancelLocation").onclick=()=>$("locationDialog").close("cancel");
$("locationDialog").addEventListener("close",()=>{
 if($("locationDialog").returnValue!=="allow"&&!pos){$("km").value="";if(sortMode==="distance"){sortMode="relevance";sortTouched=false;}if($("locationDialog").returnValue!=="bairro")search(false);}
});
$("near").onclick=()=>{
  if(pos||$("near").hasAttribute("aria-busy")){
    locationRequest++;$("near").removeAttribute("aria-busy");pos=null;$("km").value="";$("near").classList.remove("active");sortMode="relevance";sortTouched=false;search();
  }else requestLocation(true);
};
$("locationStatus").onclick=()=>$("near").click();
$("homeNear").onclick=()=>{if(pos){showAll=true;sortMode="distance";sortTouched=true;search();}else requestLocation(true);};
function rebuildDependentOptions(subValue=$("subcategoria").value,bairroValue=$("bairro").value){
  const category=$("categoria").value;
  const build=(k,options,old)=>{
    $(k).innerHTML='<option value="">Todos</option>'+options.map(([v,n])=>'<option value="'+esc(v)+'">'+esc(v)+' ('+n+')</option>').join("");
    if(options.some(([v])=>v===old))$(k).value=old;
  };
  build("subcategoria",LagoaInterface.options(data,"subcategoria",{category}),subValue);
  build("bairro",LagoaInterface.options(data,"bairro",{category,subcategory:$("subcategoria").value,query:$("bairroSearch").value,selected:bairroValue}),bairroValue);
}
function updateFilterChoices(){
  rebuildDependentOptions();
  const n=search(false,true);
  $("apply").textContent=$("km").value&&!pos?"Usar localização":n===1?"Ver 1 resultado":"Ver "+n+" resultados";
}
function openFilters(bairro=false){
  previous=[...fields,"km"].map(k=>[k,checks.includes(k)?$(k).checked:$(k).value]);
  $("bairroSearch").value="";
  $("filters").returnValue="";$("filters").showModal();
  updateFilterChoices();
  if(bairro)$("bairroSearch").focus();
}
$("filter").onclick=()=>openFilters();
$("homeBairro").onclick=$("allNeighborhoods").onclick=()=>openFilters(true);
  $("homeNeighborhoods").innerHTML=LagoaInterface.options(data,"bairro")
    .filter(([name])=>name!=="Não informado").sort((a,b)=>b[1]-a[1]).slice(0,6)
    .map(([name,count])=>'<button data-home-bairro="'+esc(name)+'">'+icon("pin")+'<span>'+esc(name)+'</span><small>'+count+'</small></button>').join("");
  $("homeNeighborhoods").addEventListener("click",e=>{
    const b=e.target.closest("[data-home-bairro]");if(!b)return;
    clearFields();rebuildDependentOptions("",b.dataset.homeBairro);
    $("bairro").value=b.dataset.homeBairro;showAll=true;search();
  });
$("options").onchange=updateFilterChoices;
$("bairroSearch").oninput=updateFilterChoices;
$("filters").onclose=()=>{
  if($("filters").returnValue!=="apply"&&previous){
    $("bairroSearch").value="";
    const old=Object.fromEntries(previous);
    for(const [k,v] of previous){if(checks.includes(k))$(k).checked=v;else if(k!=="subcategoria"&&k!=="bairro")$(k).value=v;}
    rebuildDependentOptions(old.subcategoria,old.bairro);
  }
  previous=null;
};
$("apply").onclick=()=>{
  $("filters").close("apply");showAll=true;
  if($("km").value&&!pos)requestLocation();else search();
};
$("reset").onclick=()=>{
  for(const k of [...combo,"km"])$(k).value="";for(const k of checks)$(k).checked=false;
  $("bairroSearch").value="";updateFilterChoices();
};

$("share").onclick = () => share();
function setTheme(dark,persist=true) {
    LagoaStorage.applyTheme(dark);
  $("theme").setAttribute("aria-pressed", dark);
  $("theme").setAttribute("aria-label",dark?"Ativar modo claro":"Ativar modo escuro");
  $("theme").innerHTML = icon(dark ? "sun" : "moon");
  if(persist)put("dark", dark ? 1 : 0);
}
$("theme").onclick = () => setTheme(!document.body.classList.contains("dark"));
setTheme(LagoaStorage.themePreference()??matchMedia("(prefers-color-scheme: dark)").matches,false);
$("info").onclick = () => {
  show(
    '<h2>LAGO! — O portal da cidade</h2><p class="independent-note">Guia comercial independente, anteriormente Lagoa Santa 360. Sem vínculo com a Prefeitura, a PPP municipal Lagoa Santa 360 ou empresas cadastradas.</p><div class="groups"><button id="numbers">' +
      icon("chart") +
      ' Indicadores do guia</button><button id="insert">' +
      icon("plus") +
      ' Sugerir estabelecimento</button><button id="offlineMenu">Instalar e usar offline</button><button id="manageRequest">Solicitar correção, remoção ou atendimento LGPD</button><button id="altTheme">Alternar tema claro e escuro</button><button id="clearHist">' +
      icon("time") +
      ' Apagar buscas recentes</button></div><h3>Imagens comerciais</h3><p>Logomarcas são usadas para identificação, sem indicação de parceria ou autorização. Fotografias sem autorização documentada e imagens ambíguas ficam fora; ícones por categoria são ilustrativos. Quando disponível, o indicador Perfil digital significa logomarca e Instagram cadastrados. Não é autenticação pelo Instagram, certificação de qualidade, aprovação da Prefeitura, confirmação de funcionamento ou vínculo com a empresa. A presença digital não interfere na relevância. Escolha ordenar por relevância, proximidade ou A–Z.</p><div class="legal-links"><a href="./termos.html">Termos de uso</a><a href="./privacidade.html">Política de privacidade</a><a href="./solicitacao.html#tipo=privacidade">Atendimento de privacidade</a><a href="mailto:lagoasanta360@gmail.com">lagoasanta360@gmail.com</a></div><h3>Como explorar</h3><p>Escolha uma categoria ou pesquise um produto, um serviço ou um bairro. Números sobre os ícones indicam locais próximos. Amplie para separá-los. Em Camadas, escolha entre o mapa local e o mapa online.</p><p>A busca por produto também sugere estabelecimentos relacionados. Consulte a empresa para confirmar estoque, horário e endereço. Horários têm cobertura limitada. Ligue antes de sair.</p><details><summary>Fontes e privacidade</summary><p>Guia independente. Seleção atualizada em 22/12/2026. A ausência de uma empresa no guia não indica encerramento. Overture Maps Foundation, Places, 16/12/2026. Dados complementares do Turismo municipal e de canais comerciais. Posições aproximadas, confrontadas com malha e CNEFE do IBGE. Não houve confirmação presencial. Bairros são referências aproximadas.</p><p>Camada cartográfica adaptada de OpenStreetMap via Overture (ODbL), IBGE 2022 e ESA WorldCover via Overture (CC BY 4.0). Leaflet BSD. Meta, Microsoft, Uberall, Foursquare e AllThePlaces. Veja créditos no projeto.</p><p>Buscas e favoritos ficam neste navegador quando permitido. A localização é opcional e fica em memória. Links externos e o mapa online acessam outros serviços.</p></details>',
  );
  $("altTheme").onclick = () => $("theme").click();
  $("offlineMenu").onclick = () => {$("box").close();$("pwaOpen").click();};
  $("numbers").onclick = () => $("stats").click();
  $("insert").onclick = () => suggest();
  $("manageRequest").onclick = () => suggest(undefined,"correcao");
  $("clearHist").onclick = () => {
    hist = [];
    put("hist", hist);
    $("recent").innerHTML = "";
    $("box").close();
    say("Histórico apagado");
  };
};
$("stats").onclick = () => {
  let n = data.length,
    tot = (k) => data.filter((d) => d[k]).length;
  let html =
    "<h2>Retrato do guia</h2><small>22/12/2026 · Fichas visíveis</small><p>" +
    n +
    " cadastros · " +
    cats.length +
    " categorias · " +
    uniq("bairro").length +
    " bairros ou localidades representados · " +
    tot("latitude") +
    " pontos · " +
    (n - tot("latitude")) +
    " sem ponto</p><p>Campos preenchidos não são necessariamente confirmados. WhatsApp confirmado na fonte: "+available("whatsapp")+".</p>";
  for (let k of ["categoria", "bairro", "confiabilidade", "campos"]) {
    html += "<h3>" + (labels[k] || "Preenchimento") + "</h3>";
    let a =
      k === "campos"
        ? [
            "whatsapp",
            "instagram",
            "facebook",
            "website",
            "telefone",
            "bairro",
            "latitude",
            "horario",
            "email",
          ].map((v) => [v, tot(v)])
        : [...uniq(k), "Não informado"]
            .map((v) => [
              v,
              data.filter((d) => (d[k] || "Não informado") === v).length,
            ])
            .filter((x) => x[1])
            .sort((a, b) => b[1] - a[1]);
    for (let [v, t] of a)
      html +=
        '<button class="bar" style="--w:' +
        (100 * t) / n +
        '%" ' +
        (k === "campos"
          ? "disabled"
          : 'data-field="' + k + '" value="' + esc(v) + '"') +
        ">" +
        esc(v) +
        " <b>" +
        t +
        " · " +
        ((100 * t) / n).toFixed(1) +
        "%</b></button>";
  }
  show(html);
  document.querySelectorAll("[data-field]").forEach(
    (b) =>
      (b.onclick = () => {
        reset();
        $(b.dataset.field).value = b.value;
        $("box").close();
        search();
      }),
  );
};
function restoreExplore(c){
 if(!c||typeof c.q!=="string"||!Array.isArray(c.values)||!Array.isArray(c.checks))return false;
 $("q").value=c.q.slice(0,256);
 for(const pair of c.values){
  if(!Array.isArray(pair)||pair.length!==2)continue;
  const [key,value]=pair;
  if(combo.includes(key)&&typeof value==="string"&&Array.from($(key).options).some(o=>o.value===value))$(key).value=value;
 }
 for(const key of checks)$(key).checked=c.checks.includes(key);
 sortMode=["alpha","relevance"].includes(c.sortMode)?c.sortMode:"relevance";
 sortTouched=!!c.sortTouched;showAll=!!c.showAll;
 return true;
}
window.addEventListener("lagoa:before-update",()=>{
 LagoaStorage.saveUpdateState(location.href,{...captureExplore(),screen,only,manualMode,exploreContext});
});
const restored=LagoaStorage.takeUpdateState(location.href);
if(restoreExplore(restored)){
 screen=["home","explore","saved","map"].includes(restored.screen)?restored.screen:"home";
 only=!!restored.only;manualMode=restored.manualMode==="list"?"list":null;
 exploreContext=restored.exploreContext&&typeof restored.exploreContext.q==="string"?restored.exploreContext:null;
 search(false);
 limit=Number.isFinite(restored.limit)?Math.max(32,Math.min(data.length,restored.limit)):32;
 sel=res.some(d=>d.id===restored.sel)?restored.sel:"";
 listPosition=Number.isFinite(restored.scroll)?Math.max(0,restored.scroll):0;
 list();$("list").scrollTop=listPosition;updateSelection();
 if(mapVisible()){
  draw();const selected=res.find(d=>d.id===sel);
  if(selected)focusRecordOnMap(selected);
 }
}else{
const params = new URLSearchParams(location.hash.slice(1));
if(!params.has("q")&&new URLSearchParams(location.search).has("q"))params.set("q",new URLSearchParams(location.search).get("q"));
for (let k of ["q", ...fields, "km"])
  if (params.has(k)&&!$(k).disabled) {
    if (checks.includes(k)) $(k).checked = true;
    else $(k).value = k === "bairro" ? CatalogoQualidade.canonicalBairro(params.get(k)) : params.get(k);
  }
const initial = data.find((d) => d.id === currentId(params.get("id")));
if(["distance","alpha","relevance"].includes(params.get("ordem"))){sortMode=params.get("ordem");sortTouched=true;}
showAll = params.has("todos");
if (initial) $("q").value = initial.nome;
search();
if ($("km").value) requestLocation();
if (initial) card(initial);
else if(params.has("id") && archived.has(currentId(params.get("id")))){
  const old=archived.get(currentId(params.get("id")));
  show('<h2>Ficha indisponível</h2><p>Esta ficha não está publicada no catálogo atual. A retirada não indica que a empresa encerrou suas atividades.</p><button id="requestArchived" class="solid">Solicitar revisão ou remoção</button>');
  $("requestArchived").onclick=()=>suggest(old,"correcao");
}
}
for (let modal of [$("box"), $("filters"),$("locationDialog")]) {
  // Native search inputs and browser CloseWatcher may consume Escape.
  // Explicitly close the active dialog, never reset the underlying search.
  modal.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&modal.open){e.preventDefault();e.stopPropagation();modal.close();}
  },true);
  modal.onclick = (e) => {
    if (e.target === modal) {
      let r = modal.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientY < r.top ||
        e.clientX > r.right ||
        e.clientY > r.bottom
      )
        modal.close();
    }
  };
}

}
boot().catch(err=>{console.error("Guia indisponível",err);let el=document.getElementById("boot");if(!el){el=document.createElement("div");document.body.prepend(el);}el.id="boot";el.innerHTML='<p>Não foi possível carregar o guia. Confira a conexão.</p><button class="solid" id="retryBoot">Tentar novamente</button> <a href="./guia/">Consultar catálogo em páginas leves</a>';document.getElementById("retryBoot").onclick=()=>location.reload();});


;(() => {
  const byId = id => document.getElementById(id);
  const cinema = byId("cinema"), film = byId("film"), clip = byId("clip");
  const waves = byId("waves"), status = byId("filmStatus");
  if (!cinema || !waves) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  function syncWaves() {
    if (!visible || document.hidden || cinema.open || reduced.matches ||
        navigator.connection?.saveData || !navigator.onLine) {
      waves.pause();
      return;
    }
    const src = clip.options[document.body.classList.contains("dark") ? 5 : 4].value;
    if (waves.getAttribute("src") !== src) waves.src = src;
    if (waves.currentTime < 4.5) waves.play().catch(() => {});
  }
  waves.ontimeupdate = () => { if (waves.currentTime >= 4.5) waves.pause(); };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncWaves();
  }).observe(waves);
  new MutationObserver(syncWaves).observe(document.body,{attributes:true,attributeFilter:["class"]});
  reduced.addEventListener("change",syncWaves);
  document.addEventListener("visibilitychange",syncWaves);
  window.addEventListener("online",syncWaves);

  function playClip() {
    film.classList.toggle("vertical",clip.selectedIndex === 0);
    film.setAttribute("aria-label",clip.selectedOptions[0].text);
    status.textContent = [3,7].includes(clip.selectedIndex) ? "Demonstração ilustrativa, sem interação." : "";
    film.src = clip.value;
    film.play().catch(() => {});
  }
  film.onerror = () => { status.textContent = "Vídeo indisponível. Verifique a conexão ou escolha outra animação."; };
  byId("watchLago").onclick = () => {
    cinema.showModal();
    syncWaves();
    playClip();
  };
  clip.onchange = playClip;
  film.onended = () => {
    if (!cinema.open || reduced.matches || navigator.connection?.saveData ||
        clip.selectedIndex === clip.length - 1) return;
    clip.selectedIndex++;
    playClip();
  };
  byId("exitFilm").onclick = () => cinema.close();
  cinema.onclose = () => {
    film.pause();
    film.removeAttribute("src");
    film.load();
    syncWaves();
  };
})();
