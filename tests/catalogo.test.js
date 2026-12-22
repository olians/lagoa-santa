const {test} = require('node:test');
const assert = require('node:assert/strict');
const {state,habitualAt,canonicalBairro} = require('../catalogo');
const date = new Date('2026-12-22T15:00:00Z'); // Tuesday, local noon
const entry = {horario_semana:{fuso:'America/Sao_Paulo',dias:[null,[['07:00','12:00'],['13:00','22:00']],[],null,null,null,[['00:00','24:00']]],excecoes:{},feriados:'nao_confirmados'},evidencias:{horario_semana:{estado:'confirmado',consultado_em:'2026-12-22',fonte:'https://example.org/'}}};
test('Legacy data remains pending; absence is not absence of service',()=>{
  assert.equal(state({telefone:'+5531991112222'},'telefone',date).estado,'pendente');
  assert.equal(state({},'delivery',date).estado,'nao_informado');
  assert.equal(state({latitude:-19.6,longitude:-43.9},'coordenadas',date).estado,'aproximado');
});
test('Explicit evidence ages conservatively',()=>{
  assert.equal(state(entry,'horario_semana',new Date('2027-04-01')).estado,'desatualizado');
  assert.equal(habitualAt(entry,new Date('2027-04-01'),{feriado:false}),null);
});
test('Intervals, unknown day, closed day, 24 hours and holiday uncertainty',()=>{
  assert.equal(habitualAt(entry,date),null);
  assert.equal(habitualAt(entry,date,{feriado:false}),false);
  assert.equal(habitualAt(entry,new Date('2026-12-22T16:00:00Z'),{feriado:false}),true);
  assert.equal(habitualAt(entry,new Date('2026-12-21T15:00:00Z'),{feriado:false}),null);
  assert.equal(habitualAt(entry,new Date('2026-12-23T15:00:00Z'),{feriado:false}),false);
  assert.equal(habitualAt(entry,new Date('2026-12-27T02:59:00Z'),{feriado:false}),null);
  assert.equal(habitualAt(entry,new Date('2026-12-27T03:00:00Z'),{feriado:false}),true);
});
test('Confirmed exception overrides weekly schedule; conflict stays unknown',()=>{
  let x=structuredClone(entry); x.horario_semana.excecoes['2026-12-22']=[];
  assert.equal(habitualAt(x,date),false);
  x.evidencias.horario_semana.estado='pendente';
  assert.equal(habitualAt(x,date,{feriado:false}),null);
});
test('Legacy shared neighbourhood filters still resolve',()=>assert.equal(canonicalBairro('Promissao Ii'),'Promissão II'));
test('Catalog retains consolidated ID and minimized hidden fields',()=>{
  const records=require('../empresas.min.json');
  const old=records.find(x=>x.id==='06815fc3-ba02-482f-a84b-f29625f20105');
  assert.deepEqual(Object.keys(old).sort(),['id','mesclado_em','oculto']);
  assert.equal(records.find(x=>x.id===old.mesclado_em).nome,'Medika - Qualidade em Saúde');
});
