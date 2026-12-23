const {test}=require("node:test"),assert=require("node:assert/strict");
const B=require("../busca"), Q=require("../catalogo"), records=require("../empresas.min.json");
const now=new Date("2026-12-23T15:00:00Z"), e={estado:"confirmado",fonte:"https://example.org/",consultado_em:"2026-12-23"};
const item=(id,nome,categoria,subcategoria,extra={})=>({id,nome,categoria,subcategoria,...extra});
const engine=B.create(records), search=q=>engine.search(q,{now});
test("Mercado no Centro excludes the pet market and all veterinary businesses",()=>{
 const r=search("Mercado no Centro");assert.ok(r.rows.length);
 assert.ok(r.rows.every(x=>x.d.categoria==="Comércio essencial"&&x.d.subcategoria==="Mercado e mercearia"));
 assert.ok(r.rows.filter(x=>x.tier===0).every(x=>x.d.bairro==="Centro"));
});
test("Hospital excludes medical equipment, vet hospital and ordinary clinics",()=>{
 const rows=[item("equipment","Fornecedor hospitalar","Saúde e bem-estar","Produtos médico-hospitalares"),item("hospital","Hospital Modelo","Saúde e bem-estar","Atendimento em saúde"),item("clinic","Clínica Modelo","Saúde e bem-estar","Atendimento em saúde"),item("vet","Hospital Veterinário Modelo","Mercado pet","Veterinária")];
 const b=B.create(rows);assert.deepEqual(b.search("hospital",{now}).rows.map(x=>x.d.id),["hospital"]);
 assert.deepEqual(b.search("hospital veterinário",{now}).rows.map(x=>x.d.id),["vet"]);
 assert.deepEqual(b.search("produtos hospitalares",{now}).rows.map(x=>x.d.id),["equipment"]);
 assert.equal(search("Hospital").exactCount,0);
});
test("Centro de estética is not interpreted as a neighborhood",()=>{
 assert.equal(engine.parse("Centro de estética").hood,null);
 assert.equal(engine.parse("Mercado no Centro").hood.label,"Centro");
});
test("Real plumber precedes references; stores never count as providers",()=>{
 const plumber=item("p","João Encanador","Construção e manutenção","Serviços diversos");
 const store=item("l","Loja do Encanador","Construção e manutenção","Materiais de construção");
 const b=B.create([store,plumber]),r=b.search("Encanador",{now});
 assert.deepEqual(r.rows.map(x=>[x.d.id,x.tier]),[["p",0]]);
 assert.equal(B.create([store]).search("Encanador",{now}).rows[0].tier,3);
 assert.equal(B.create([store]).search("Encanador dentista",{now}).rows.length,0);
});
test("Delivery documentation outranks legacy and wrong category",()=>{
 const b=B.create([item("a","Pizza teste","Alimentação","Pizzaria"),item("b","Pizza entrega","Alimentação","Pizzaria",{delivery:true,evidencias:{delivery:e}}),item("c","Entrega de caixas de pizza","Indústria","Indústria",{delivery:true,evidencias:{delivery:e}})]);
 assert.deepEqual(b.search("Pizza que entrega",{now}).rows.map(x=>[x.d.id,x.tier]),[["b",0],["a",1]]);
});
test("Veterinarian branding is not 24-hour evidence and exceptions are honored",()=>{
 assert.equal(search("Veterinário 24 horas").exactCount,0);
 const h={fuso:"America/Sao_Paulo",dias:Array.from({length:7},()=>[["00:00","24:00"]]),excecoes:{"2026-12-23":[]},feriados:"nao_confirmados"};
 const d=item("a","Restaurante A","Alimentação","Restaurante",{horario_semana:h,evidencias:{horario_semana:e}});
 assert.equal(B.hoursAt(d,now),false);assert.equal(B.hoursAt(d,new Date("2026-12-25T15:00Z")),null);
 d.horario_semana.excecoes["2026-12-25"]=[["11:00","14:00"]];assert.equal(B.hoursAt(d,new Date("2026-12-25T15:00Z")),true);
});
test("Points must be numeric, finite and in geographic range; antipodes remain finite",()=>{
 const d={latitude:-19.6,longitude:-43.9};
 for(const pos of [[91,0],[0,181],[NaN,0],["-19.6",-43.9],null,[1,2,3]])assert.equal(B.geographic(d,pos),Infinity);
 assert.equal(B.geographic(d,[-19.6,-43.9]),0);assert.ok(Number.isFinite(B.geographic({latitude:0,longitude:180},[0,0])));
 assert.equal(Q.state({latitude:90,longitude:181},"coordenadas",now).estado,"nao_informado");
});
test("Explicit pending and expired contacts cannot be dialed, legacy not mislabeled",()=>{
 const d={telefone:"+5531999999999",evidencias:{telefone:{...e,estado:"pendente"}}};
 assert.equal(B.phone(d,now),"");d.evidencias.telefone=e;assert.ok(B.phone(d,now));assert.equal(B.phone(d,new Date("2027-04-01")),"");
});
test("New synonyms and category filters work without expanding beyond scope",()=>{
 for(const [q,sub] of [["óculos","Ótica"],["lavar roupa","Lavanderia"],["mercadinho","Mercado e mercearia"],["contabilidade","Contabilidade"],["clínica veterinária","Veterinária"]]){
  const r=search(q);assert.ok(r.rows.length,q);assert.ok(r.rows.every(x=>x.d.subcategoria===sub),q);
 }
});
