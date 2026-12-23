/* Reproducible category-oriented benchmark; not a measure of live commercial facts. */
const path=require('path'),fs=require('fs');
const before=process.argv[2];
if(!before){console.error('Uso: node scripts/comparar_busca.cjs /caminho/checkout-etapa-1 [catalogo-proposto.json]');process.exit(1);}
const root=path.resolve(__dirname,'..'),norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const is=(...subs)=>d=>subs.includes(d.subcategoria);
const has=(re,d)=>re.test(norm([d.nome,d.servicos,d.produtos].join(' ')));
const market=is('Mercado e mercearia'),vet=is('Veterinária','Hospital veterinário'),pill=is('Farmácia e drogaria'),hospital=d=>d.categoria==='Saúde e bem-estar'&&(/^Hospital(?: geral| e pronto atendimento)?$/i.test(d.subcategoria)||d.subcategoria==='Atendimento em saúde'&&has(/\bhospital\b/,d));
const pizza=d=>d.categoria==='Alimentação'&&(d.subcategoria==='Pizzaria'||has(/\b(pizza|pizzaria|pizzas|pizzarias)\b/,d));
const food=d=>d.categoria==='Alimentação'&&(d.subcategoria==='Restaurante'||has(/\b(restaurante|restaurantes|almoco|self service|buffet|cantina|ristorante)\b/,d));
const plumber=d=>!is('Materiais de construção','Ferramentas','Varejo')(d)&&has(/\bencanador\b|servicos hidraulicos/,d);
const now=new Date('2026-12-23T15:00Z');
const evidence=(d,f)=>{const e=d.evidencias?.[f];return e?.estado==='confirmado'&&/^https?:\/\//.test(e.fonte)&&Number.isFinite(Date.parse(e.consultado_em))&&Date.parse(e.consultado_em)<=+now&&+now-Date.parse(e.consultado_em)<91*86400000};
const hours24=d=>evidence(d,'horario_semana')&&d.horario_semana?.dias?.length===7&&d.horario_semana.dias.every(v=>Array.isArray(v)&&v.length===1&&v[0][0]==='00:00'&&v[0][1]==='24:00');
const lunch=d=>{if(!evidence(d,'horario_semana'))return false;const h=d.horario_semana;const v=h?.excecoes?.['2026-12-23']??h?.dias?.[3];return Array.isArray(v)&&v.some(([a,b])=>a<='12:00'&&b>'12:00');};
const cases=[
 ['Mercado no Centro',market,d=>d.bairro==='Centro'],['Hospital',hospital],['Pizza que entrega',pizza,d=>d.delivery===true&&evidence(d,'delivery')],['Restaurante aberto agora',food,lunch],['Encanador',plumber],['Veterinário 24 horas',vet,hours24],
 ['Mercado',market],['mercadinho',market],['supermercado',market],['Farmácia',pill],['farmcia',pill],['remédio',pill],['Farmácia 24 horas',pill,hours24],['Pizza',pizza],['pizzria',pizza],['Restaurante',food],['Dentista',is('Odontologia')],['veterinário',vet],['Clínica veterinária',vet],['Hospital veterinário',d=>vet(d)&&has(/\bhospital\b/,d)],['Produtos hospitalares',is('Produtos médico-hospitalares')],['Loja de material de construção',is('Materiais de construção')],['óculos',is('Ótica')],['lavar roupa',is('Lavanderia')],['contabilidade',is('Contabilidade')],['açougue',is('Açougue')],['comida japonesa',d=>d.categoria==='Alimentação'&&has(/sushi|sashimi|japones/,d)],['Posto de combustível',is('Posto de combustível')],['hotel',is('Hospedagem')],['pizza Lundceia',pizza,d=>norm(d.bairro)==='lundceia']
];
function run(dir,catalog=path.join(dir,'empresas.min.json')){
 const B=require(path.join(dir,'busca.js')),data=JSON.parse(fs.readFileSync(catalog)),engine=B.create(data);
 return cases.map(([q,type,extra=()=>true])=>{
  const r=engine.search(q,{now}),compatible=r.rows.filter(x=>x.tier===0);
  // category mismatch in all rows excludes explicitly related alternatives (tier 3).
  const wrong=r.rows.filter(x=>x.tier!==3&&!type(x.d)).length;
  return {consulta:q,resultados:r.rows.length,compativeis:compatible.length,incompativeis:compatible.filter(x=>!type(x.d)||!extra(x.d)).length,fora_tipo:wrong,relacionados:r.rows.filter(x=>x.tier===3).length,top10_tipo:r.rows.slice(0,10).filter(x=>type(x.d)).length};
 });
}
const a=run(path.resolve(before)),b=run(root),proposed=process.argv[3]?run(root,path.resolve(process.argv[3])):null;
const summary=rows=>Object.fromEntries(['resultados','compativeis','incompativeis','fora_tipo','relacionados','top10_tipo'].map(k=>[k,rows.reduce((n,r)=>n+r[k],0)]));
console.log(JSON.stringify({data:'2026-12-23 12:00 America/Sao_Paulo',consultas:cases.length,antes:summary(a),depois:summary(b),...(proposed?{proposta_local_nao_publicada:summary(proposed)}:{}),casos:a.map((x,i)=>({consulta:x.consulta,antes:x,depois:b[i],...(proposed?{proposta_local_nao_publicada:proposed[i]}:{})}))},null,2));
