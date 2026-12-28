const test=require("node:test"),assert=require("node:assert/strict");
const engine=require("../busca").create(require("../empresas.min.json"));
for(const q of ["ração para cachorro","ração para gatos","dentista infantil","odontopediatra","bolo de aniversário"])test(q+" apresenta apenas alternativas sinalizadas",()=>{
 const r=engine.search(q);
 assert.ok(r.rows.length>0);
 assert.equal(r.exactCount,0);
 assert.ok(r.rows.every(x=>x.tier===3&&x.notes.length));
});
