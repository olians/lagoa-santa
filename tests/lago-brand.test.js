const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const manifest=JSON.parse(read("manifest.json"));
const release=JSON.parse(read("release.js").split("self.LS_RELEASE=")[1].trim().replace(/;$/,""));
function luminance(hex){const rgb=hex.match(/\w\w/g).map(c=>parseInt(c,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722}
const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
test("LAGO: brand palette text contrast on key surfaces",()=>{
 for(const [fg,bg] of [["0f172a","f97316"],["0f172a","fb923c"],["9a3412","ffffff"],["9a3412","fff7ed"],["fdba74","0f172a"],["fdba74","33251f"],["475569","f8fafc"],["cbd5e1","1e293b"]]){
  assert(contrast(fg,bg)>=4.5,fg+" / "+bg);
 }
});
test("LAGO: same PWA identity and all primary brand resources are local and precached",()=>{
 assert.equal(manifest.id,"./");assert.equal(manifest.scope,"./");assert.equal(manifest.start_url,"./");
 assert.equal(manifest.short_name,"LAGO!");
 assert(manifest.icons.some(i=>i.purpose==="maskable"));
 for(const p of ["logo-compact.webp","inter-regular.woff2","inter-bold.woff2","space-bold.woff2","rota-clara.svg","rota-escura.svg","sem-resultados.webp","sem-salvos.webp","favicon.png","apple-touch-icon.png"]){
  assert(fs.existsSync(path.join(root,"marca",p)));assert(release.core["marca/"+p]);
 }
 assert(fs.existsSync(path.join(root,"marca/logo.webp")));
 for(const icon of manifest.icons)assert(release.core[icon.src]||release.extra[icon.src]);
 assert(read("index.html").includes('aria-label="LAGO! O portal da cidade — Voltar ao início"'));
});

test("LAGO: local theme respects both stored modes without changing legacy keys",()=>{
 const storage=require("../storage.js");
 const original=global.localStorage;
 try{
  let value=null;global.localStorage={getItem:key=>{assert.equal(key,"lsdark");return value}};
  assert.equal(storage.themePreference(),null);
  value="1";assert.equal(storage.themePreference(),true);
  value="0";assert.equal(storage.themePreference(),false);
 }finally{if(original===undefined)delete global.localStorage;else global.localStorage=original;}
});
test("LAGO: map preview is local, compact and part of the offline release",()=>{
 for(const name of ["mapa-previa-clara.svg","mapa-previa-escura.svg"]){
  const file="marca/"+name,svg=read(file);
  assert(svg.length<35000);assert(release.core[file]);
  assert(!/<(?:script|image|foreignObject)\b|\bon\w+=/i.test(svg));
 }
});
