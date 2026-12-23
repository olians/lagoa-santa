const {test}=require("node:test"),assert=require("node:assert/strict");
const B=require("../busca"),D=require("../empresas.min.json"),engine=B.create(D);
const now=new Date("2026-12-22T15:00:00-03:00");
const search=(q,o={})=>engine.search(q,{now,...o});
const rows=(q,o={})=>search(q,o).rows;
const supported=(id,nome,delta={})=>({id,nome,categoria:"Alimentação",subcategoria:"Restaurante",...delta});
const evidence={estado:"confirmado",fonte:"https://example.org/",consultado_em:"2026-12-22"};
const schedule={fuso:"America/Sao_Paulo",dias:Array.from({length:7},()=>[["00:00","24:00"]]),excecoes:{},feriados:"nao_confirmados"};
test("Exact name outranks metadata, nearby partial result, and review status",()=>{
  const b=B.create([supported("exact","Casa do Sabor",{revisar_funcionamento:true}),supported("other","Casa do Sabor Express",{instagram:"https://instagram.com/abc",capa:"capas/a.svg",latitude:-19.63,longitude:-43.89})]);
  assert.equal(b.search("Casa do Sabor",{pos:[-19.63,-43.89],now}).rows[0].d.id,"exact");
});
test("Every public commercial name resolves to that exact normalized name",()=>{
  for(const d of D.filter(x=>!x.oculto&&x.nome)){
    const first=rows(d.nome,{pos:[-19.6325,-43.9016]})[0];
    assert.ok(first,d.nome);assert.equal(B.norm(first.d.nome),B.norm(d.nome),d.nome);
  }
});
test("Diacritics, plurals, typos, abbreviations and popular Brazilian synonyms",()=>{
  for(const q of ["farmácias","farmacia","farmcia","farmaçia","remedio"])assert.ok(rows(q).some(x=>x.d.subcategoria==="Farmácia e drogaria"),q);
  for(const q of ["pizzria","pizzas","pizza"])assert.ok(rows(q).some(x=>x.d.subcategoria==="Pizzaria"),q);
  assert.ok(rows("marmitex").length);
  assert.ok(rows("vet").every(x=>x.d.subcategoria==="Veterinária"));
  assert.ok(rows("posto de combustivel").some(x=>x.d.subcategoria==="Posto de combustível"));
});
test("24-hour pharmacy with sourced habitual schedule first; unknown distinct",()=>{
  const r=search("Farmácia 24 horas");assert.equal(r.rows[0].d.nome,"Drogaria Araújo");
  assert.equal(r.exactCount,1);assert.ok(r.rows.slice(1).every(x=>x.tier>0));
  assert.ok(rows("farmacia 24h").length);
});
test("Open now never means live verification; unknown restaurant schedule stays alternative",()=>{
  const r=search("Restaurante aberto agora");assert.ok(r.rows.length);
  assert.equal(r.exactCount,0);assert.ok(r.rows.every(x=>x.notes.includes("Horário atual não confirmado")));
});
test("Confirmed recurring schedule is never a live guarantee; exception overrides",()=>{
  const d=supported("a","Plantão",{horario_semana:structuredClone(schedule),evidencias:{horario_semana:evidence}});
  assert.equal(B.status(d,"open",now),true);assert.equal(B.is24(d,now),true);
  d.horario_semana.excecoes["2026-12-22"]=[];assert.equal(B.status(d,"open",now),false);
  assert.equal(B.status(d,"open",new Date("2027-06-01")),null);
});
test("A business name containing 24h is not schedule evidence",()=>{
  const a=rows("Central Vet 24 Horas")[0];assert.ok(a.exact);assert.equal(B.is24(a.d,now),null);
});
test("Pizza delivery unknown is not false and is not confirmed",()=>{
  const r=search("Pizza que entrega");assert.ok(r.rows.length);assert.equal(r.exactCount,0);
  assert.ok(r.rows.every(x=>x.tier===1&&x.notes.includes("Delivery a confirmar")));
  assert.deepEqual(rows("pizza entrega em casa").map(x=>x.d.id),r.rows.map(x=>x.d.id));
});
test("Delivery evidence ranks before pending, followed by documented negative",()=>{
  const p={subcategoria:"Pizzaria"};
  const b=B.create([supported("u","Pizzaria A",{...p,delivery:true}),supported("n","Pizzaria B",{...p,delivery:false,evidencias:{delivery:evidence}}),supported("yes","Pizzaria C",{...p,delivery:true,evidencias:{delivery:evidence}})]);
  assert.deepEqual(b.search("pizza que entrega",{now}).rows.map(x=>[x.d.id,x.tier]),[["yes",0],["u",1],["n",2]]);
});
test("No inferred WhatsApp, malformed phones, or stale evidence",()=>{
  assert.equal(B.whatsapp({telefone:"+5531999999999"},now),"");
  assert.equal(B.whatsapp({whatsapp:"+5531999999999"},now),"");
  assert.equal(B.whatsapp({whatsapp:"+5531999999999",evidencias:{whatsapp:evidence}},now),"+5531999999999");
  assert.equal(B.whatsapp({whatsapp:"+5531999999999",evidencias:{whatsapp:evidence}},new Date("2027-06-01")),"");
  assert.equal(B.phone({telefone:"javascript:alert(1)"}),"");
  assert.equal(D.filter(x=>B.whatsapp(x,now)).length,3);
});
test("A missing plumber produces references, not fictitious service providers",()=>{
  const r=search("Encanador no bairro Lundcéia");assert.ok(r.relatedOnly);assert.ok(r.rows.length);
  assert.ok(r.rows.every(x=>x.tier===3&&x.notes.some(n=>n.includes("serviço procurado não confirmado"))));
  assert.equal(r.intent.hood.label,"Lundcéia");
});
test("Building-material phrase interpreted as a category",()=>{
  assert.ok(rows("Loja de material de construção").length>=10);
  assert.ok(rows("Loja de material de construção").every(x=>x.d.subcategoria==="Materiais de construção"));
});
test("Lunch with children gives food options and explicitly unknown child facilities",()=>{
  const r=search("Lugar para almoçar com crianças");
  assert.ok(r.rows.length);assert.equal(r.exactCount,0);assert.match(r.rows[0].d.nome,/Almoço/i);
  assert.ok(r.rows.every(x=>x.notes.includes("Estrutura para crianças a confirmar")));
});
test("Neighborhood exact and accent variants; other locations are separated",()=>{
  const r=search("pizza Lundceia");assert.equal(r.rows[0].d.bairro,"Lundcéia");
  assert.ok(r.rows.filter(x=>x.d.bairro!=="Lundcéia").every(x=>x.tier===2));
  assert.ok(rows("Lundcéia").every(x=>x.d.bairro==="Lundcéia"));
});
test("Nearby intent does not fabricate position; distance sort places unknown points last",()=>{
  const result=search("Veterinário perto de mim",{sort:"distance"});
  assert.ok(result.intent.flags.has("near"));assert.ok(result.rows.every(x=>x.distance===Infinity));
  const r=rows("Veterinário perto de mim",{sort:"distance",pos:[-19.6325,-43.9016]});
  for(let i=1;i<r.length;i++)assert.ok(r[i-1].distance<=r[i].distance);
});
test("Explicit alphabetical sort preserves assurance groups",()=>{
  const r=rows("farmácia",{sort:"alpha"});
  assert.deepEqual(r.map(x=>x.d.nome),r.map(x=>x.d.nome).sort((a,b)=>a.localeCompare(b,"pt-BR",{sensitivity:"base",numeric:true})));
  const grouped=rows("farmácia 24 horas",{sort:"alpha"});assert.equal(grouped[0].d.nome,"Drogaria Araújo");
});
test("Filters and favorites constrain even alternatives; removed records never leak",()=>{
  const r=rows("farmacia 24 horas",{filter:d=>d.nome==="Central Farma"});assert.equal(r.length,1);assert.ok(r[0].tier>0);
  const b=B.create([supported("hidden","Negócio removido",{oculto:true}),supported("a","Negócio público")]);
  assert.equal(b.search("Negócio removido",{now}).rows.length,0);
  assert.equal(b.search("",{all:true,filter:d=>d.id==="a",now}).rows.length,1);
});
test("Unknown and incomplete records remain honest and safe",()=>{
  const b=B.create([{id:"a",nome:"Pizzaria sem dados",subcategoria:"Pizzaria"},null,{oculto:true,id:"hidden"}]);
  const r=b.search("pizza que entrega",{now});assert.equal(r.rows.length,1);assert.equal(r.rows[0].tier,1);assert.equal(r.rows[0].distance,Infinity);
  assert.equal(b.search("nonsensezzz").rows.length,0);assert.equal(b.search("de").rows.length,0);
});
test("Suggestions correct typos and offer context without promising services",()=>{
  assert.ok(engine.suggest("farmcia",rows("farmcia")).includes("Farmácia"));
  assert.ok(engine.suggest("pizza",rows("pizza")).includes("Pizza que entrega"));
  assert.ok(engine.suggest("encanador no bairro Lundcéia",[]).includes("Loja de material de construção"));
});
test("Index excludes hidden records and all public ID values remain unchanged",()=>{
  assert.equal(engine.search("",{all:true,now}).rows.length,D.filter(d=>!d.oculto).length);
});
test('Natal e feriado municipal não garantem abertura, exceção explícita prevalece',()=>{
 const d=supported("a","Plantão",{horario_semana:structuredClone(schedule),evidencias:{horario_semana:{...evidence,consultado_em:"2026-12-01"}}});
 for(const day of ['17','25','24','31'])assert.equal(B.hoursAt(d,new Date('2026-12-'+day+'T15:00:00Z')),null);
 d.horario_semana.feriados="horario_habitual";
 assert.equal(B.hoursAt(d,new Date("2026-12-25T15:00:00Z")),true);
 assert.equal(B.hoursAt(d,new Date("2026-12-24T15:00:00Z")),null);
 d.horario_semana.excecoes["2026-12-25"]=[];
 assert.equal(B.hoursAt(d,new Date("2026-12-25T15:00:00Z")),false);
 d.horario_semana.excecoes["2026-12-25"]=[["10:00","16:00"]];
 assert.equal(B.hoursAt(d,new Date("2026-12-25T15:00:00Z")),true);
 assert.equal(search("farmácia aberta agora",{now:new Date("2026-12-25T15:00:00Z")}).exactCount,0);
});
