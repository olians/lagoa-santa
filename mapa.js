/* Lazy Leaflet controller; desktop and mobile share the same view. */
(function(root){
"use strict";
function create({boundary,readLocal,$,esc,icon,symbol,show,say,selectRecord,item,isApprox,updatePeek,getState}){
let lastDraw=null,redrawPending=false;
function scheduleBase(){if(redrawPending)return;redrawPending=true;requestAnimationFrame(()=>{redrawPending=false;redrawBase();});}
const vias=null,distritos=null,background=null;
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
  { maxZoom: 19, referrerPolicy: "strict-origin-when-cross-origin" },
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
        grass: "#edf1e8",
        shrub: "#e3ebdf",
        forest: "#d8e5db",
        park: "#d6e4d7",
        water: "#b6d9ef",
      }[k],
    },
  }).addTo(ruas);
}
for (let f of vias.features)
  streets[+f.properties.eixo].push(...f.geometry.coordinates);

for (let [k, col, w] of [
  [0, "#d4dbe5", 1.1],
  [0, "#ffffff", 0],
  [1, "#d6a579", 1.45],
  [1, "#fbe6d1", 0],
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
  scheduleBase();
}

async function loadBase(){
  if(loadingMap)return loadingMap;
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
  if(document.body.classList.contains("alone"))return;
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
  scheduleBase();
}
onlineLayer.on("tileerror", () => {
  if (
    map.hasLayer(onlineLayer) &&
    !document.querySelector(".leaflet-tile-loaded")
  ) {
    showLayer(false);
    if($("local"))$("local").checked=true;
    loadBase();
    say("Mapa online indisponível. Voltamos ao mapa local.");
  }
});
$("layers").onclick = () => {
  show(
    '<h2>Mapa</h2><label><input type="radio" name="base" id="local"> Mapa local · funciona sem internet</label><label><input type="radio" name="base" id="osm"> OpenStreetMap · requer internet e envia a área visualizada ao provedor</label><label><input type="checkbox" id="district"> Limites dos distritos</label><p>Os nomes de bairros são referências aproximadas. As linhas do IBGE representam faces de quadra de 2022.</p><button class="solid" id="town">Ver município inteiro</button>',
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
  const {res}=getState();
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
function draw() {
  const {res,pos,chosen,sel}=getState();
  if(document.body.classList.contains("alone"))return;
  if(res.some(LagoaInterface.validPoint))loadBase();
  const zoom=map.getZoom();
  if(lastDraw&&lastDraw.res===res&&lastDraw.pos===pos&&lastDraw.chosen===chosen&&lastDraw.zoom===zoom&&lastDraw.sel===sel){updateSelection();return;}
  lastDraw={res,pos,chosen,zoom,sel};
  markers.clearLayers();grouped.clear();
  const z=map.getZoom();
  if(pos&&chosen)L.circleMarker(pos,{radius:7,color:"white",fillColor:"#0670d0",fillOpacity:1}).addTo(markers);
  const entries=res.filter(LagoaInterface.validPoint).map(d=>{const p=map.project([d.latitude,d.longitude]);return {id:d.id,x:p.x,y:p.y,d};});
  const rank=new Map(res.map((d,i)=>[d.id,i]));
  // The selected place must have its own pin, not the centroid of a
  // cluster (including several businesses at the same documented point).
  const selectedEntry=entries.find(e=>e.id===sel);
  const clusters=LagoaInterface.cluster(entries.filter(e=>e.id!==sel),44);
  if(selectedEntry)clusters.push({items:[selectedEntry]});
  for(const {items} of clusters){
    const a=items.map(x=>x.d).sort((a,b)=>rank.get(a.id)-rank.get(b.id)),d=a[0],n=a.length,[glyph,color]=symbol(d);
    const pt=n===1?[d.latitude,d.longitude]:[a.reduce((t,x)=>t+x.latitude,0)/n,a.reduce((t,x)=>t+x.longitude,0)/n];
    const title=n>1?n+" locais agrupados":d.nome+(isApprox(d)?" · localização aproximada":"");
    const selected=a.some(x=>x.id===sel);
    const html=n>1?'<div class="cluster-pin">'+n+'</div>':'<div class="pointer '+(isApprox(d)?"approx-pin":"")+'" style="--pin:'+color+'">'+icon(glyph)+'</div>';
    const m=L.marker(pt,{icon:L.divIcon({className:"dot"+(selected?" selected-pin":""),iconSize:[44,48],iconAnchor:[22,n>1?24:45],html}),title,keyboard:true,riseOnHover:true,zIndexOffset:selected?900:0}).addTo(markers);
    a.forEach(x=>grouped.set(x.id,m));
    m.getElement().setAttribute("aria-label",title);
    if(n===1)m.getElement().dataset.recordId=d.id;
    m.bindTooltip(esc(title),{offset:[0,-39],direction:"top"});
    m.on("click",()=>{
      if(n===1)selectRecord(d,true);
      else if(z>=18||a.every(x=>x.latitude===d.latitude&&x.longitude===d.longitude))show("<h2>"+n+" locais neste agrupamento</h2>"+a.map(x=>item(x)).join(""));
      else map.fitBounds(a.map(x=>[x.latitude,x.longitude]),{padding:[55,55],maxZoom:Math.min(19,z+3),animate:false});
    });
  }
  updatePeek();
}

function updateSelection(){
  const sel=getState().sel;
  if(lastDraw&&lastDraw.sel!==sel&&!document.body.classList.contains("alone")){draw();return;}
  for(const m of new Set(grouped.values())){const on=grouped.get(sel)===m;m.getElement()?.classList.toggle("selected-pin",on);m.setZIndexOffset(on?900:0);}
  updatePeek();
}
map.on("moveend",scheduleBase);
map.on("zoomend",draw);
scheduleBase();
new ResizeObserver(()=>{if(document.body.classList.contains("alone"))return;map.invalidateSize({pan:false});scheduleBase();}).observe($("map"));
function highlight(id, on) {
  const m = grouped.get(id);
  if (!m || !m.getElement()) return;
  m.getElement().classList.toggle("highlight", on);
  m.setZIndexOffset(on || grouped.get(getState().sel)===m ? 900 : 0);
  if (on) m.openTooltip();
  else m.closeTooltip();
}

function focusRecord(d){
  if(!LagoaInterface.validPoint(d))return;
  map.invalidateSize({pan:false});
  map.setView([d.latitude,d.longitude],Math.max(18,map.getZoom()),{animate:false});
  draw();
}
return {draw,frame,highlight,updateSelection,loadBase,original,focusRecord,invalidateSize:options=>map.invalidateSize(options),setView:(...args)=>map.setView(...args)};
}
root.LagoaMapa={create};
})(globalThis);
