const {test}=require("node:test"),assert=require("node:assert/strict");
const {safeUrl}=require("../storage");
test("URL comercial rejeita protocolos executáveis, credenciais, controles e barras invertidas",()=>{
 for(const s of ["javascript:alert(1)","data:text/html,test","//example.org","https://user:pass@example.org/","https://example.org\\@evil.example/","https://example.org/\u0000","https://example.org/\r\n","https://example.org:70000/","https://example.org/a b"])
  assert.equal(safeUrl(s),"",JSON.stringify(s));
 assert.equal(safeUrl("https://example.org/a"),"https://example.org/a");
 assert.equal(safeUrl("http://example.org"),"http://example.org/");
});

test("Aviso de links informa riscos sem alterar o endereço original",()=>{
 const {externalLinkWarning}=require("../storage");
 assert.match(externalLinkWarning("http://example.org"),/HTTP/);
 assert.match(externalLinkWarning("https://bit.ly/lago"),/encurtado/);
 assert.match(externalLinkWarning("http://tinyurl.com/lago"),/HTTP.*encurtado/);
 assert.equal(externalLinkWarning("https://example.org"),"");
 assert.equal(externalLinkWarning("javascript:alert(1)"),"");
});
