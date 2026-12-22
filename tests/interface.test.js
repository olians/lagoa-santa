const test=require("node:test"),assert=require("node:assert/strict");
const UI=require("../interface.js");
test("320, 360, 390, 412 e tablet usam lista inicial e mapa explícito",()=>{
 for(const w of [320,360,390,412,768,820]){
  for(const screen of ["home","explore","saved"])assert.equal(UI.viewportMode(w,screen,null),"list");
  assert.equal(UI.viewportMode(w,"map",null),"map");
 }
 for(const w of [821,1024,1440,1920]){
  assert.equal(UI.viewportMode(w,"explore",null),"split");
  assert.equal(UI.viewportMode(w,"map",null),"split");
  assert.equal(UI.viewportMode(w,"explore","list"),"list");
 }
});
test("busca de bairro não depende de acento e preserva seleção",()=>{
 const data=[{bairro:"Lundcéia"},{bairro:"Lundcéia"},{bairro:"Joá"},{bairro:"Lundcéia",oculto:true},{}];
 assert.deepEqual(UI.options(data,"bairro",{query:"lundceia",selected:"Joá"}),[["Joá",1],["Lundcéia",2]]);
});
test("subcategorias respeitam categoria e fichas ocultas",()=>{
 const data=[{categoria:"Saúde",subcategoria:"Farmácias"},{categoria:"Alimentação",subcategoria:"Mercados"},{categoria:"Saúde",subcategoria:"Oculto",oculto:true}];
 assert.deepEqual(UI.options(data,"subcategoria",{category:"Saúde"}),[["Farmácias",1]]);
});
test("agrupamento é estável, atravessa limites das células e ignora pontos inválidos",()=>{
 const points=[{id:"a",x:43,y:5},{id:"b",x:45,y:5},{id:"c",x:200,y:200},{id:"d",x:NaN,y:0}];
 const ids=items=>UI.cluster(items).map(g=>g.items.map(x=>x.id));
 assert.deepEqual(ids(points),[["a","b"],["c"]]);assert.deepEqual(ids(points.reverse()),[["a","b"],["c"]]);
});
test("coordenadas e precisão são independentes de dados incompletos",()=>{
 assert.equal(UI.validPoint({latitude:-19.63,longitude:-43.89}),true);
 for(const d of [{latitude:null,longitude:0},{latitude:95,longitude:0},{}])assert.equal(UI.validPoint(d),false);
 assert.equal(UI.approx({},"confirmado"),false);
 for(const state of ["aproximado","pendente","desatualizado","nao_informado"])assert.equal(UI.approx({},state),true);
});
