async function readLocal(name) {
  const r=await fetch('./'+name);
  if(!r.ok)throw new Error(name);
  return r.json();
}
async function boot(){
 const [data,boundary]=await Promise.all([readLocal("empresas.min.json"),readLocal("limites_municipais.geojson")]);
 const archived = new Map(data.filter(d=>d.oculto).map(d=>[d.id,d]));
 const consolidated = data.filter(d=>d.mesclado_em).map(d=>[d.id,d.mesclado_em]);
 data.splice(0,data.length,...data.filter(d=>!d.oculto));
 const vias=null,distritos=null,background=null;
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
const get = (k) => {
    try {
      return JSON.parse(localStorage.getItem("ls" + k)) || [];
    } catch {
      return [];
    }
  },
  put = (k, v) => {
    try {
      localStorage.setItem("ls" + k, JSON.stringify(v));
    } catch {}
  };
function storedList(key) {
  const val=get(key);
  return Array.isArray(val) ? val.filter(x=>typeof x==="string") : [];
}
function safeUrl(raw) {
  if(typeof raw!=="string" || !/^https?:\/\//i.test(raw) || /[\s\\]/.test(raw))return "";
  try { const u=new URL(raw); return !u.username&&!u.password&&["http:","https:"].includes(u.protocol)?u.href:""; }catch{return ""}
}
// Mantém favoritos e links de fichas consolidadas.
const redirects = new Map(Object.entries({
  "e7e77c5c-1366-4c77-9c60-9e197c3eafe3": "9a104f4e-64cf-4673-ae83-8d1898fe9169",
  "T027": "9a104f4e-64cf-4673-ae83-8d1898fe9169",
  "d2cbcc35-f16d-4fed-bf48-1984ff28f65f": "eb44cae4-fd62-4096-90c8-e916bb6039ef"
}));
for(const [previous,current] of consolidated) redirects.set(previous,current);
const currentId = id => {
  const seen=new Set();
  while(redirects.has(id) && !seen.has(id)){seen.add(id);id=redirects.get(id)}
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
const fieldAvailable=(d,k,now=new Date())=>verifiedFilters.has(k)?LagoaBusca.status(d,k,now)===true:!!d[k];
const available=k=>data.filter(d=>fieldAvailable(d,k)).length;
for(const k of checks){
  const n=available(k);
  if(!n||k==="aberto") { $(k).disabled=true;$(k).parentElement.hidden=true; }
  else $(k).parentElement.append(" ("+n+")");
}
$("situacao").parentElement.hidden=true;
$("options").insertAdjacentHTML("afterend","<p>As contagens indicam fichas cadastradas na categoria. Serviços sem evidência não são tratados como confirmados. O raio considera apenas pontos mapeados.</p>");
const dist = (d) =>
  LagoaBusca.geographic(d,pos);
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
    if(old.focus?.isConnected)old.focus.focus({preventScroll:true});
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
  if(Number.isFinite(d.latitude)&&Number.isFinite(d.longitude)) return {url:"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(d.latitude+","+d.longitude),approx:true};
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
  return '<button type="button" class="quick-save" data-save-id="'+esc(d.id)+'" aria-pressed="'+fav.has(d.id)+'" aria-label="'+esc((fav.has(d.id)?"Remover dos salvos":"Salvar")+" · "+d.nome)+'">'+icon("heart")+(fav.has(d.id)?"Salvo":"Salvar")+'</button>';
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
  const msg=[d.revisar_funcionamento?"Funcionamento a confirmar":"",d.revisar_unidade?"Unidade ou endereço a confirmar":""].filter(Boolean).join(" · ");
  return msg?'<small class="review-note">'+msg+'</small>':"";
}
function digitalPresenceBadge(d) {
  if (!digitalPresenceIds.has(d.id)) return "";
  return ' <span class="digital-presence" title="Imagem e perfil de Instagram cadastrados, sem certificação">Perfil digital</span>';
}
function capa(d) {
  return d.capa
    ? '<img class="capa" src="' + esc(d.capa) + '" alt="" loading="lazy" onerror="this.remove()">'
    : "";
}
function item(d, meta=null) {
  const [k, color] = symbol(d);
  return '<button class="item '+(sel===d.id?"selected":"")+'" data-id="'+esc(d.id)+'"'+(sel===d.id?' aria-current="true"':"")+'><i style="--pin:'+color+'">'+icon(k)+capa(d)+'</i><span class="item-copy"><b>'+esc(d.nome)+digitalPresenceBadge(d)+'</b><small class="item-category">'+esc(d.subcategoria||d.categoria||"Categoria não informada")+distance(d)+'</small>'+reviewNote(d)+'<small class="address">'+(d.latitude?icon("pin"):"")+locationSummary(d)+(d.endereco&&CatalogoQualidade.state(d,"endereco").estado!=="confirmado"?" · a confirmar":"")+'</small>'+hoursSummary(d)+
    (meta?.notes?.length?'<small class="intent-note">'+meta.notes.map(esc).join(" · ")+'</small>':"")+
    '</span>'+icon("chevron")+'</button>';
}

const art = {
  bread: `<g transform="rotate(-14 32 32)" stroke="#ab4b15" stroke-width="1.65" stroke-linejoin="round"><path fill="#e58628" d="M19 24Q0 30 7 50q1 4 5-1l12-10m21-15q19 6 12 26-1 4-5-1L40 39"/><path fill="#ffc050" d="M12 27q3-10 14-9l6 19-13 6q-6-6-7-16m40 0q-3-10-14-9l-6 19 13 6q6-6 7-16"/><path fill="#ff9e2d" d="M20 18q11-9 24 0l-5 21q-7 3-14 0Z"/><path d="M22 19q9-6 20 0l-2 5q-8-4-17 0Z" fill="#ffd47a" stroke="none"/><path fill="none" stroke="#fff0b9" stroke-width="3" stroke-linecap="round" d="m16 27 3-4m6-3 6-2m15 6 2 4"/><path d="m27 34 2 2m6-4 1-3" stroke-linecap="round"/></g>`,
  pill: `<g transform="rotate(9 32 32)" stroke="#105c56" stroke-width="1.7"><rect x="12" y="15" width="33" height="41" rx="8" fill="#50c9a6"/><rect x="14" y="6" width="29" height="12" rx="3" fill="#18887c"/><path d="M20 9v6m5-6v6m6-6v6m6-6v6" stroke="#7fddbc"/><rect x="12" y="23" width="33" height="25" fill="#fffdf4"/><path fill="#05977d" stroke="none" d="M25 27h7v5h5v7h-5v5h-7v-5h-5v-7h5Z"/></g><g transform="rotate(38 48 45)" stroke="#963844" stroke-width="1.6"><rect x="41" y="31" width="14" height="29" rx="7" fill="#fff8eb"/><path d="M41 45v-7a7 7 0 0 1 14 0v7Z" fill="#fa6966"/><path d="M45 40v-3" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>`,
  food: `<g stroke="#863c21" stroke-width="1.8"><rect x="7" y="37" width="50" height="18" rx="9" fill="#ffa744"/><rect x="5" y="33" width="54" height="13" rx="6" fill="#964423"/><path fill="#ffd13e" d="m9 34 41-3-8 14-12-7-16 1Z"/><rect x="7" y="27" width="50" height="9" rx="4" fill="#ff5c49"/><path fill="#80c959" stroke="#417b2f" d="M10 24q-9 4-4 9t11-1q6 7 13 0 8 6 14-1 9 8 14 1t-5-8Z"/><path d="M6 27C5 3 59 3 58 27Z" fill="#ffae47"/><path d="m19 19 2-2m7 5 2-2m3-6 3 1m6 6 1-2" stroke-width="3" stroke-linecap="round" stroke="#fff6c4"/></g>`,
  market: `<g stroke="#34564b" stroke-width="1.6" stroke-linejoin="round"><path fill="#42b778" d="M22 38C5 24 4 11 11 14Q8 3 17 11q8-3 5 13Z"/><path fill="#ffb152" stroke="#a86129" d="M34 34 47 9q7-8 11 2L46 39Z"/><path d="m46 12 5 5m-8 2 5 5" stroke="#ba6519"/><circle fill="#fa6154" stroke="#963523" cx="30" cy="23" r="10"/><path d="M30 15Q29 5 40 6q-1 8-10 9Z" fill="#41995c"/><path d="M7 29h50l-5 22q-1 5-6 5H18q-5 0-6-5Z" fill="#53bdaf"/><rect x="5" y="27" width="54" height="7" rx="3" fill="#86dfca"/><path d="M20 40v9m8-9v9m8-9v9m8-9v9" stroke-width="3" stroke-linecap="round"/></g>`,
  beauty: `<g stroke="#733651" stroke-width="1.7" stroke-linejoin="round"><rect x="9" y="34" width="19" height="22" rx="3" fill="#ec6998"/><path d="M12 34V18Q26 2 25 14v20" fill="#fd537a"/><path fill="#ffe09a" d="M10 26h17v11H10z"/><circle cx="43" cy="24" r="15" fill="#feb3c4"/><circle cx="43" cy="24" r="11" fill="#d9eff6"/><path d="m36 25 8-8m-3 13 8-8" stroke="#fff" stroke-width="3"/><path d="M40 39h6l2 14q-4 7-10 0Z" fill="#ed85aa"/></g>`,
  pet: `<g transform="rotate(12 32 32)" stroke="#544085" stroke-width="1.7" fill="#9c7ce6"><ellipse cx="11" cy="28" rx="6" ry="8" transform="rotate(-21 11 28)"/><ellipse cx="24" cy="17" rx="6" ry="9"/><ellipse cx="41" cy="17" rx="6" ry="9"/><ellipse cx="54" cy="28" rx="6" ry="8" transform="rotate(21 54 28)"/><path d="M13 44C16 37 23 28 32 28S53 44 51 51C47 61 39 53 32 53S13 62 13 44Z"/><path d="M32 48 25 41C21 35 29 33 32 37 36 33 43 35 39 41Z" stroke="none" fill="#fff6ed"/></g>`,
};
const topics=[
 ["Farmácias","farmácia","pill","#dcf6ed"],["Mercados","mercado","market","#e4f4d9"],
 ["Restaurantes","restaurante","food","#ffe7dc"],["Padarias","padaria","bread","#fff2d9"],
 ["Postos","posto de combustível","car","#e5eef9"],["Serviços","serviços","store","#e9f2ee"],
 ["Pets","pet","pet","#ece6ff"],["Beleza","beleza","beauty","#fce3ed"]
];
$("categories").innerHTML=topics.map(([n,q,k,c])=>'<button data-query="'+esc(q)+'" style="--tint:'+c+'">'+(art[k]?'<svg aria-hidden="true" viewBox="0 0 64 64">'+art[k]+'</svg>':icon(k))+'<span>'+n+'</span></button>').join("");
const small=()=>matchMedia("(max-width:820px)").matches;

const map = L.map("map", {
  zoomControl: false,
  minZoom: 10,
  maxZoom: 19,
  zoomSnap: 0.25,
  zoomDelta: 1,
  zoomAnimation: false,
  preferCanvas: true,
  attributionControl: false,
  markerZoomAnimation: false,
});
const original = () =>
  map.setView(
    [-19.6367, -43.8944],
    Math.min(
      15.25,
      Math.max(
        12.5,
        Math.log2(
          ((Math.min(map.getSize().x, map.getSize().y) / 0.024) * 360) / 256,
        ),
      ),
    ),
    { animate: false },
  );
original();
L.control
  .attribution({ prefix: false })
  .addTo(map)
  .addAttribution(
    'IBGE · Overture · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · ESA',
  );
const onlineLayer = L.tileLayer(
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  { maxZoom: 19 },
);
const line = L.geoJSON(boundary, {
  style: { weight: 2, color: "#368c82", dashArray: "8 6", fill: false },
  interactive: false,
}).addTo(map);
const distr = L.geoJSON(distritos, {
  style: { color: "#266458", weight: 2, dashArray: "4 6", fillOpacity: 0.05 },
  onEachFeature: (f, l) =>
    l.bindTooltip(esc(f.properties.nome), { sticky: true }),
});
const grouped = new Map();
const markers = L.layerGroup().addTo(map),
  labelsLayer = L.layerGroup().addTo(map);
const streets = [[], []],
  canals = {},
  ruas = L.layerGroup().addTo(map);
const texts = [
  ["Lagoa Central", -19.6372, -43.8942, "water"],
  ["Centro", -19.6279, -43.896],
  ["Várzea", -19.6387, -43.8851],
  ["Santos Dumont", -19.6443, -43.9046],
  ["Lundcéia", -19.6325, -43.9016],
  ["Joá", -19.6438, -43.8799],
  ["Bela Vista", -19.637, -43.9062],
  ["Recanto da Lagoa", -19.6461, -43.8877],
  ["Jardim Ipê", -19.6546, -43.9135],
  ["Vila Maria", -19.5971, -43.9079],
  ["Sobradinho", -19.6234, -43.8949],
  ["Campinho", -19.5732, -43.9179],
  ["Palmital", -19.586, -43.9025],
  ["Aeronautas", -19.6688, -43.8928],
  ["Lagoa Olhos d’Água", -19.6482, -43.9101, "water"],
];
let named=[], roads=[], loadingMap;
function populateBase(vias,background){
for (let k of ["grass", "shrub", "forest", "park", "water"]) {
  const geo = { type: "MultiPolygon", coordinates: background[k] };
  canals[k] = L.geoJSON(geo, {
    interactive: false,
    style: {
      stroke: false,
      fillOpacity: 1,
      fillColor: {
        grass: "#e1ecd5",
        shrub: "#d6e9cf",
        forest: "#c8e5ca",
        park: "#b4dfb9",
        water: "#91d5f0",
      }[k],
    },
  }).addTo(ruas);
}
for (let f of vias.features)
  streets[+f.properties.eixo].push(...f.geometry.coordinates);

for (let [k, col, w] of [
  [0, "#dadbd1", 1.1],
  [0, "#ffffff", 0],
  [1, "#e5bc76", 1.45],
  [1, "#ffdf97", 0],
]) {
  roads.push([
    L.geoJSON(
      { type: "MultiLineString", coordinates: streets[k] },
      { interactive: false, style: { color: col, weight: 3 } },
    ).addTo(ruas),
    k,
    w,
  ]);
}
named = vias.features
  .map((f) => {
    let names = f.properties.nome
      .replace(/^Avenida /, "Av. ")
      .replace(/^Rua /, "R. ")
      .replace("Getulio", "Getúlio")
      .replace("Academico", "Acadêmico")
      .replace("Joao", "João")
      .replace("Guimaraes", "Guimarães")
      .replace("Julio Clovis", "Júlio Clóvis");
    let segments = f.geometry.coordinates
      .flatMap((l) =>
        l.slice(1).map(([x, y], i) => {
          let [a, b] = l[i],
            dx = x - a,
            dy = (y - b) / 0.942;
          return [
            (b + y) / 2,
            (x + a) / 2,
            (Math.atan2(-dy, dx) * 180) / Math.PI,
            Math.hypot(dx, dy),
          ];
        }),
      )
      .sort((a, b) => b[3] - a[3]);
    return [names, segments, f.properties.eixo];
  })
  .sort((a, b) => b[2] - a[2] || b[1].length - a[1].length);
  redrawBase();
}
if(vias)populateBase(vias,background);
async function loadBase(){
  if(vias||loadingMap)return loadingMap;
  loadingMap=Promise.all(["vias.geojson","paisagem.json","distritos.geojson"].map(readLocal)).then(([v,b,d])=>{
    populateBase(v,b);distr.addData(d);$("map").classList.remove("pending");$("loadMap")?.remove();map.invalidateSize();
  }).catch(()=>{loadingMap=null;say("Mapa indisponível. Use a lista ou tente de novo.");});
  return loadingMap;
}
if(!vias){
  $("map").classList.add("pending");
  const b=document.createElement("button");b.id="loadMap";b.className="solid";b.textContent="Abrir mapa local";
  $("map").append(b);L.DomEvent.disableClickPropagation(b);b.onclick=loadBase;
  map.on("dragstart zoomstart",loadBase);
  $("controls").addEventListener("click",loadBase,true);
}
function redrawBase() {
  const z = map.getZoom(),
    { x: width, y: height } = map.getSize();
  labelsLayer.clearLayers();
  if (!map.hasLayer(ruas)) return;
  for (let [layer, k, w] of roads)
    layer.setStyle({
      weight: w + Math.min(24, (k ? 5.4 : 3.1) * Math.pow(1.51, z - 15)),
    });
  const boxes = [];
  function label(t, lat, lng, kind = "", angle = 0) {
    let c = map.latLngToContainerPoint([lat, lng]),
      x = c.x,
      y = c.y;
    if (x < 10 || y < 5 || x > width - 5 || y > height - 8) return false;
    const l = t.length * (kind === "road" ? 5.7 : 7.8),
      a = (angle * Math.PI) / 180,
      dx = Math.max(14, Math.abs((Math.cos(a) * l) / 2)) + 10,
      dy = 12 + Math.abs((Math.sin(a) * l) / 2);
    if (
      boxes.some(
        ([i, j, w, h]) => Math.abs(i - x) < dx + w && Math.abs(j - y) < dy + h,
      )
    )
      return false;
    boxes.push([x, y, dx, dy]);
    const html =
      '<span class="place ' +
      kind +
      '" style="transform:translate(-50%,-50%) rotate(' +
      angle +
      'deg)">' +
      esc(t) +
      "</span>";
    L.marker([lat, lng], {
      keyboard: false,
      interactive: false,
      icon: L.divIcon({ html, className: "placeWrap", iconSize: [0, 0] }),
    }).addTo(labelsLayer);
    return true;
  }
  if (z < 12) {
    label("Lagoa Santa", -19.635, -43.894);
    return;
  }
  if (z > 13) texts.forEach((t) => label(...t));
  if (z >= 14)
    for (let [name, segments, main] of named) {
      if (!main && z < 15.2) break;
      if (boxes.length > (width * height) / (z >= 16 ? 7400 : 15800)) break;
      for (let [y, x, a, l] of segments) {
        if (
          (l * 256 * Math.pow(2, z)) / 360 <
          name.length * (main ? 2.25 : 3.6)
        )
          break;
        if (label(name, y, x, "road", a > 90 ? a - 180 : a < -90 ? a + 180 : a))
          break;
      }
    }
}
function showLayer(on) {
  if (on) {
    map.removeLayer(ruas);
    onlineLayer.addTo(map);
  } else {
    map.removeLayer(onlineLayer);
    ruas.addTo(map);
    line.bringToFront();
    if (map.hasLayer(distr)) distr.bringToFront();
  }
  redrawBase();
}
onlineLayer.on("tileerror", () => {
  if (
    map.hasLayer(onlineLayer) &&
    !document.querySelector(".leaflet-tile-loaded")
  ) {
    showLayer(false);
    say("Mapa online indisponível. Voltamos ao mapa local.");
  }
});
$("layers").onclick = () => {
  show(
    '<h2>Mapa</h2><label><input type="radio" name="base" id="local"> Mapa local · funciona sem internet</label><label><input type="radio" name="base" id="osm"> OpenStreetMap · requer internet</label><label><input type="checkbox" id="district"> Limites dos distritos</label><p>Os nomes de bairros são referências aproximadas. As linhas do IBGE representam faces de quadra de 2022.</p><button class="solid" id="town">Ver município inteiro</button>',
  );
  $("local").checked = map.hasLayer(ruas);
  $("osm").checked = !$("local").checked;
  $("district").checked = map.hasLayer(distr);
  $("local").onchange = () => showLayer(false);
  $("osm").onchange = () => showLayer(true);
  $("district").onchange = () =>
    map.hasLayer(distr) ? map.removeLayer(distr) : distr.addTo(map);
  $("town").onclick = () => {
    $("box").close();
    map.fitBounds(line.getBounds());
  };
};
for (let id of ["controls", "hint","mapToolbar","mapLegend","mapPeek"]) L.DomEvent.disableClickPropagation($(id));
$("extent").onclick = () => frame(true);
$("plus").onclick = () => map.zoomIn();
$("minus").onclick = () => map.zoomOut();
function frame(force = false) {
  if (document.body.classList.contains("alone")) return;
  const pts = res
    .filter(LagoaInterface.validPoint)
    .map((d) => [d.latitude, d.longitude]);
  if (pts.length)
    map.fitBounds(pts, {
      paddingTopLeft: [32, 48],
      paddingBottomRight: [62, 40],
      maxZoom: 16.5,
      animate: false,
    });
  else if (force) original();
}
function isApprox(d){return LagoaInterface.approx(d,CatalogoQualidade.state(d,"coordenadas").estado);}
function draw() {
  if(document.body.classList.contains("alone"))return;
  if(res.some(LagoaInterface.validPoint))loadBase();
  markers.clearLayers();grouped.clear();
  const z=map.getZoom();
  if(pos&&chosen)L.circleMarker(pos,{radius:7,color:"white",fillColor:"#0670d0",fillOpacity:1}).addTo(markers);
  const entries=res.filter(LagoaInterface.validPoint).map(d=>{const p=map.project([d.latitude,d.longitude]);return {id:d.id,x:p.x,y:p.y,d};});
  for(const {items} of LagoaInterface.cluster(entries,44)){
    const a=items.map(x=>x.d),d=a[0],n=a.length,[glyph,color]=symbol(d);
    const pt=n===1?[d.latitude,d.longitude]:[a.reduce((t,x)=>t+x.latitude,0)/n,a.reduce((t,x)=>t+x.longitude,0)/n];
    const title=n>1?n+" locais agrupados":d.nome+(isApprox(d)?" · localização aproximada":"");
    const selected=a.some(x=>x.id===sel);
    const html=n>1?'<div class="cluster-pin">'+n+'</div>':'<div class="pointer '+(isApprox(d)?"approx-pin":"")+'" style="--pin:'+color+'">'+icon(glyph)+'</div>';
    const m=L.marker(pt,{icon:L.divIcon({className:"dot"+(selected?" selected-pin":""),iconSize:[44,48],iconAnchor:[22,n>1?24:45],html}),title,keyboard:true,riseOnHover:true,zIndexOffset:selected?900:0}).addTo(markers);
    a.forEach(x=>grouped.set(x.id,m));
    m.getElement().setAttribute("aria-label",title);
    m.bindTooltip(esc(title),{offset:[0,-39],direction:"top"});
    m.on("click",()=>{
      if(n===1)selectRecord(d,true);
      else if(z>=18||a.every(x=>x.latitude===d.latitude&&x.longitude===d.longitude))show("<h2>"+n+" locais neste agrupamento</h2>"+a.map(x=>item(x)).join(""));
      else map.fitBounds(a.map(x=>[x.latitude,x.longitude]),{padding:[55,55],maxZoom:Math.min(19,z+3),animate:false});
    });
  }
  updatePeek();
}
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
  document.querySelectorAll("#list .item").forEach(el=>{const on=el.dataset.id===sel;el.classList.toggle("selected",on);if(on)el.setAttribute("aria-current","true");else el.removeAttribute("aria-current");});
  for(const m of new Set(grouped.values())){const on=grouped.get(sel)===m;m.getElement()?.classList.toggle("selected-pin",on);m.setZIndexOffset(on?900:0);}
  updatePeek();
}
function selectRecord(d,scroll=false){
  sel=d.id;
  const ix=res.findIndex(x=>x.id===sel);
  if(scroll&&ix>=limit){limit=ix+1;list();}
  updateSelection();
  if(scroll&&document.body.dataset.surface!=="map")$("list").querySelector(".item.selected")?.scrollIntoView({block:"nearest"});
}

map.on("moveend", redrawBase);
map.on("zoomend", draw);
redrawBase();
new ResizeObserver(() => {
  map.invalidateSize({ pan: false });
  redrawBase();
}).observe($("map"));

function highlight(id, on) {
  const m = grouped.get(id);
  if (!m || !m.getElement()) return;
  m.getElement().classList.toggle("highlight", on);
  m.setZIndexOffset(on || grouped.get(sel)===m ? 900 : 0);
  if (on) m.openTooltip();
  else m.closeTooltip();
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
  document.body.dataset.screen=screen;document.body.dataset.surface=mode;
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
  if(next===screen){if(next==="home")document.querySelector("aside").scrollTop=0;return;}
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
  search();if(next==="home"){document.querySelector("aside").scrollTop=0;if(location.hash)try{history.replaceState(null,"",location.href.split("#")[0]);}catch{}}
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

function search(reframe = true, preview=false) {
  const query=norm($("q").value),km=+$("km").value;
  const active=combo.filter(k=>$(k).value).concat(checks.filter(k=>$(k).checked));
  if(km)active.push("km");
  const parsed=searchEngine.parse($("q").value);
  const selecting=!!(query.length>=2||active.length||only||showAll||preview);
  const effectiveSort=sortTouched?sortMode:(parsed.flags.has("near")&&pos?"distance":sortMode);
  const now=new Date();
  const output=selecting?searchEngine.search($("q").value,{
    all:true,pos,sort:effectiveSort,now,
    filter:d=>(!only||fav.has(d.id))&&!active.some(k=>k==="km"?dist(d)>km:checks.includes(k)?!fieldAvailable(d,k,now):$(k).value!==(d[k]||"Não informado"))
  }):{rows:[],intent:parsed,exactCount:0};
  if(preview)return output.rows.length;
  currentSearch=output;
  res=output.rows.map(x=>x.d);
  resultMeta=new Map(output.rows.map(x=>[x.d.id,x]));
  chosen=selecting;
  $("sort").value=effectiveSort;
  $("q").placeholder=only?"Buscar nos salvos":small()?"O que você precisa?":"Ex. farmácia 24h, pizza que entrega…";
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
  $("filterCount").textContent=active.length; $("filterCount").hidden=!active.length;
  $("badge").textContent=fav.size||"";
  $("share").hidden=only;
  document.body.classList.toggle("searching",chosen);
  $("activeFilters").innerHTML=active.map(k=>'<button data-remove="'+k+'" aria-label="Remover filtro: '+esc(k==="km"?km+" km":checks.includes(k)?labels[k]:$(k).value)+'">'+esc(k==="km"?km+" km":checks.includes(k)?labels[k]:$(k).value)+icon("x")+"</button>").join("");
  $("mapnote").hidden = true;
  renderSurface();
  $("hint").textContent="Busque para ver os locais no mapa";
  if(chosen){
    const n=res.filter(d=>Number.isFinite(d.latitude)&&Number.isFinite(d.longitude)).length;
    const alternatives=res.length-output.exactCount,flags=parsed.flags;
    const constrained=parsed.hood||[...flags].some(f=>f!=="near");
    $("count").innerHTML="<b>"+(only?"Salvos · ":"")+res.length+(res.length===1?" opção":" opções")+"</b><span>"+(n?n+" no mapa":"Sem ponto no mapa")+"</span>";
    const notes=[];
    if(output.relatedOnly)notes.push("Não encontramos o serviço solicitado. Veja referências relacionadas; não são prestadores confirmados.");
    else if(constrained&&alternatives)notes.push((output.exactCount?output.exactCount+" compatíveis com os critérios. ":"Nenhuma combinação integralmente confirmada. ")+alternatives+" alternativa"+(alternatives===1?"":"s")+" sinalizada"+(alternatives===1?"":"s")+".");
    if(flags.has("open"))notes.push("Horários habituais, não abertura em tempo real. Feriados e exceções podem alterar o atendimento.");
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
    html='<div class="empty">'+icon(only?"heart":"search")+'<h2>'+(only&&!fav.size?"Seus salvos aparecem aqui":"Não encontramos correspondências")+'</h2><p>'+
      (only&&!fav.size?"Toque em Salvar no cartão de um estabelecimento para encontrá-lo depois.":filtered?"Os filtros selecionados podem excluir opções úteis. Altere somente os filtros para manter a pesquisa.":"Verifique a escrita, tente um serviço mais geral ou escolha um bairro.")+'</p>'+
      (filtered?'<button class="solid" id="relaxFilters">Remover filtros, manter busca</button>':"")+
      (only?"":'<div class="empty-options"><small>'+(suggested.length?"Experimente":"Buscas úteis")+'</small>'+fallback.map(v=>'<button data-query="'+esc(v)+'">'+esc(v)+'</button>').join("")+'</div>')+
      '<button id="clean">Explorar categorias</button></div>';
  }
  $("list").innerHTML=html;$("list").scrollTop=before;updateSelection();
  if($("more"))$("more").onclick=()=>{const offset=limit;limit+=48;list();$("list").querySelectorAll(".resultRow .item")[offset]?.focus()};
  if($("clean"))$("clean").onclick=()=>navigate("home");
  if($("relaxFilters"))$("relaxFilters").onclick=()=>{for(const k of [...combo,"km"])$(k).value="";for(const k of checks)$(k).checked=false;showAll=true;search();};
}
function toggleSaved(id){
  if(!data.some(d=>d.id===id))return;
  fav.has(id)?fav.delete(id):fav.add(id);
  put("fav",[...fav]);$("badge").textContent=fav.size||"";
  say(fav.has(id)?"Estabelecimento salvo":"Removido dos salvos");
  if(only&&!fav.has(id)){search(false);if($("box").open)$("box").close();return;}
  const d=data.find(x=>x.id===id);
  document.querySelectorAll("[data-save-id]").forEach(b=>{
    if(b.dataset.saveId===id){b.setAttribute("aria-pressed",fav.has(id));b.setAttribute("aria-label",(fav.has(id)?"Remover dos salvos":"Salvar")+" · "+d.nome);b.innerHTML=icon("heart")+(fav.has(id)?"Salvo":"Salvar");}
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
  inputTimer=setTimeout(()=>{search();ideas()},130);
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
      d.latitude &&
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
  return u
    ? '<a class="action" target="_blank" rel="noopener noreferrer" href="' +
        esc(u) +
        '">' +
        t +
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
    const value=field==="horario_semana" ? d.horario : field==="coordenadas" ? d.precisao :
      /^(telefone|whatsapp)$/.test(field) ? formatPhone(d[field]) :
      ["delivery","domicilio","presencial"].includes(field) ? (d[field]===true?"Indicado no cadastro":"") : d[field];
    const source=safeUrl(e.fonte);
    return '<dt>'+esc(label)+'</dt><dd>'+ (value?esc(value)+' · ':'')+
      '<small class="field-state">'+esc(e.label)+'</small>'+
      (e.consultado_em?' · '+esc(e.consultado_em.split("-").reverse().join("/")):'')+
      (source?' · <a target="_blank" rel="noopener noreferrer" href="'+esc(source)+'">Fonte</a>':'')+
      (e.nota?'<small>'+esc(e.nota)+'</small>':'')+'</dd>';
  }).join("");
}
function card(d) {
  if(!d)return;
  if (!res.some((o) => o.id === d.id) && !only) {
    clearFields();
    $("q").value = d.nome;
    search(false);
  }
  selectRecord(d);
  if(document.body.dataset.surface==="split"&&LagoaInterface.validPoint(d))map.panInside([d.latitude,d.longitude],{padding:[60,60],animate:false});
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
      hoursSummary(d)+(d.horario&&CatalogoQualidade.state(d,"horario_semana").estado==="confirmado"?'<small>Horário habitual; exceções e funcionamento atual não confirmados.</small>':"")+
      '<div class="row wrap essential-actions">'+
      action(phone&&"tel:"+phone,"Ligar")+
      action(wa&&"https://wa.me/"+wa.slice(1),"WhatsApp")+
      action(route?.url,route?.approx?"Rota aproximada":"Traçar rota")+
      '<button id="save" aria-pressed="'+fav.has(d.id)+'">'+(fav.has(d.id)?"♥ Salvo":"♡ Salvar")+'</button></div>'+
      (phone?'<small>Telefone cadastrado: '+esc(formatPhone(phone))+' · '+esc(CatalogoQualidade.state(d,"telefone").label)+'</small>':"")+
      (d.whatsapp&&!wa?'<small>WhatsApp cadastrado sem evidência atual suficiente; veja os dados abaixo.</small>':"")+
      (!phone&&!wa?'<small>Nenhuma ligação ou WhatsApp confirmado disponível para ação rápida.</small>':"")+
      '</div><div class="row wrap secondary-actions">'+
      action(instagramProfile(d.instagram),"Instagram")+action(d.facebook,"Facebook")+action(d.website,"Site")+action(d.email&&"mailto:"+d.email,"E-mail")+
      '<button id="send">Compartilhar</button></div>'+
      (d.descricao?"<p>"+esc(d.descricao)+"</p>":"")+
      (digitalPresenceIds.has(d.id)?'<details><summary>Sobre o perfil digital</summary><p>Imagem e Instagram cadastrados. Não é certificação, autenticação ou confirmação do funcionamento.</p><a href="./termos.html#selo">Entenda o indicador</a></details>':"")+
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
  if (d.latitude) {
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
      selectRecord(d);setSurface("map");
      map.setView([d.latitude, d.longitude], 18, { animate: false });
      draw();
      highlight(d.id, true);
      $("map").focus({ preventScroll: true });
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
      (x) => x.id !== d.id && x.subcategoria === d.subcategoria && x.latitude,
    )
    .sort((a, b) =>
      d.latitude
        ? Math.hypot(a.latitude - d.latitude, a.longitude - d.longitude) -
          Math.hypot(b.latitude - d.latitude, b.longitude - d.longitude)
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
    u = location.href.split("#")[0] + hash;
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
function updateFilterChoices(){
  for(const k of ["subcategoria","bairro"]){
    const old=$(k).value,category=k==="subcategoria"?$("categoria").value:"";
    const entries=LagoaInterface.options(data,k,{category,query:k==="bairro"?$("bairroSearch").value:"",selected:k==="bairro"?old:""});
    $(k).innerHTML='<option value="">Todos</option>'+entries.map(([v,n])=>'<option value="'+esc(v)+'">'+esc(v)+' ('+n+')</option>').join("");
    if(entries.some(([v])=>v===old))$(k).value=old;
  }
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
$("homeBairro").onclick=()=>openFilters(true);
$("options").onchange=updateFilterChoices;
$("bairroSearch").oninput=updateFilterChoices;
$("filters").onclose=()=>{
  if($("filters").returnValue!=="apply"&&previous){
    $("bairroSearch").value="";$("categoria").value=previous.find(([k])=>k==="categoria")[1];updateFilterChoices();
    for(const [k,v] of previous){if(checks.includes(k))$(k).checked=v;else $(k).value=v;}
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
function setTheme(dark) {
  document.body.classList.toggle("dark", dark);
  $("theme").setAttribute("aria-pressed", dark);
  $("theme").setAttribute("aria-label",dark?"Ativar modo claro":"Ativar modo escuro");
  $("theme").innerHTML = icon(dark ? "sun" : "moon");
  put("dark", dark ? 1 : 0);
}
$("theme").onclick = () => setTheme(!document.body.classList.contains("dark"));
setTheme(get("dark") === 1);
$("info").onclick = () => {
  show(
    '<h2>Lagoa Santa 360</h2><p class="independent-note">Guia comercial independente, sem vínculo com a Prefeitura de Lagoa Santa, a PPP municipal homônima ou empresas cadastradas.</p><div class="groups"><button id="numbers">' +
      icon("chart") +
      ' Indicadores do guia</button><button id="insert">' +
      icon("plus") +
      ' Sugerir estabelecimento</button><button id="manageRequest">Solicitar correção, remoção ou atendimento LGPD</button><button id="altTheme">Alternar tema claro e escuro</button><button id="clearHist">' +
      icon("time") +
      ' Apagar buscas recentes</button></div><h3>Perfil digital</h3><p>Indica apenas imagem e Instagram cadastrados. Não é autenticação pelo Instagram, certificação de qualidade, aprovação da Prefeitura, confirmação de funcionamento ou vínculo com a empresa. A presença digital não interfere na relevância. Escolha ordenar por relevância, proximidade ou A–Z.</p><div class="legal-links"><a href="./termos.html">Termos de uso</a><a href="./privacidade.html">Política de privacidade</a><a href="./solicitacao.html#tipo=privacidade">Atendimento de privacidade</a><a href="mailto:lagoasanta360@gmail.com">lagoasanta360@gmail.com</a></div><h3>Como explorar</h3><p>Escolha uma categoria ou pesquise um produto, um serviço ou um bairro. Números sobre os ícones indicam locais próximos. Amplie para separá-los. Em Camadas, escolha entre o mapa local e o mapa online.</p><p>A busca por produto também sugere estabelecimentos relacionados. Consulte a empresa para confirmar estoque, horário e endereço. Horários têm cobertura limitada. Ligue antes de sair.</p><details><summary>Fontes e privacidade</summary><p>Guia independente. Seleção atualizada em 22/12/2026. A ausência de uma empresa no guia não indica encerramento. Overture Maps Foundation, Places, 16/12/2026. Dados complementares do Turismo municipal e de canais comerciais. Posições aproximadas, confrontadas com malha e CNEFE do IBGE. Não houve confirmação presencial. Bairros são referências aproximadas.</p><p>Camada cartográfica adaptada de OpenStreetMap via Overture (ODbL), IBGE 2022 e ESA WorldCover via Overture (CC BY 4.0). Leaflet BSD. Meta, Microsoft, Uberall, Foursquare e AllThePlaces. Veja créditos no projeto.</p><p>Buscas e favoritos ficam neste navegador quando permitido. A localização é opcional e fica em memória. Links externos e o mapa online acessam outros serviços.</p></details>',
  );
  $("altTheme").onclick = () => $("theme").click();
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
boot().catch(()=>{document.body.innerHTML='<main><section><h1>Não foi possível carregar o guia</h1><p>Confira sua conexão ou abra a edição portátil.</p><button class="solid">Tentar novamente</button></section></main>';document.querySelector('button').onclick=()=>location.reload()});
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>console.warn('Cache offline indisponível'));
