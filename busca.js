/* Local search and decision support for the public catalogue. No network calls. */
(function(root,factory){
  const api=factory(typeof module==="object"&&module.exports?require("./catalogo.js"):root.CatalogoQualidade);
  if(typeof module==="object"&&module.exports)module.exports=api;else root.LagoaBusca=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(Q){
  "use strict";
  const norm=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const stop=new Set("a o as os um uma uns umas de do da dos das e em na no nas nos para por com que tem tenha quero preciso gostaria onde lugar lugares como encontrar procure busco qual quais bairro localidade".split(" "));
  const tokens=s=>norm(s).split(" ").filter(Boolean);
  const meaningful=s=>tokens(s).filter(x=>!stop.has(x));
  const cmp=(a,b)=>String(a||"").localeCompare(String(b||""),"pt-BR",{sensitivity:"base",numeric:true});
  // Group aliases represent search intentions, not claims about stock or availability.
  const concepts={
    bread:["pao paes paozinho paezinhos padaria padarias panificadora panificacao","padaria|panific"],
    pill:["farmacia farmacias drogaria drogarias remedio remedios medicamento medicamentos","farmacia|drogaria"],
    food:["restaurante restaurantes almoco almocar almocando jantar janta comida refeicao refeicoes selfservice","restaurante|gastronomia"],
    pet:["pet pets petshop petshops","pet shop|servicos para animais"],
    vet:["veterinario veterinaria veterinarios veterinarias vet","veterinaria"],
    beauty:["beleza estetica","beleza|estetica e cosmeticos|unhas|salao"],
    cake:["bolo bolos confeitaria confeitarias doceria docerias","confeit|doceria"],
    coffee:["cafe cafes cafeteria cafeterias","cafeteria"],
    market:["mercado mercados supermercado supermercados mercearia mercearias super mercadinho mercadinhos atacarejo","^mercado e mercearia$"],
    hospital:["hospital hospitais prontoatendimento prontosocorro","^hospital(?: geral| e pronto atendimento)?$"],
    vetHospital:["hospitalveterinario","^hospital veterinario$"],
    medicalSupplies:["produtoshospitalares materialhospitalar equipamentoshospitalares","produtos medico hospitalares"],
    clinic:["clinica clinicas consultorio consultorios atendimentomedico","atendimento em saude"],
    pizza:["pizza pizzas pizzaria pizzarias","pizzaria"],
    ice:["sorvete sorvetes sorveteria sorveterias","sorveteria"],
    garage:["oficina oficinas mecanico mecanicos mecanica","oficina e manutencao"],
    dentist:["dentista dentistas odontologia","odontologia"],
    beer:["cerveja cervejas chopp chope","cervejaria|bar e bebidas"],
    marmita:["marmita marmitas marmitex quentinha quentinhas marmitaria","marmitaria"],
    gym:["academia academias","academia"],
    salon:["salao saloes cabeleireiro cabeleireira","salao de beleza"],
    burger:["hamburguer hamburgueria hamburguerias burger burgers xburger","hamburgueria"],
    snack:["lanche lanches lanchonete lanchonetes","lanches"],
    hotel:["hotel hoteis hospedagem pousada pousadas","hospedagem"],
    barber:["barbearia barbearias barbeiro","barbearia"],
    ration:["racao racoes","pet shop"],
    build:["materiaisconstrucao materialconstrucao","materiais de construcao"],
    water:["aguamineral galaoagua distribuidoraagua","gas e agua"],
    gas:["gas botijao botijoes","gas e agua"],
    fuel:["posto postos gasolina combustivel combustiveis","posto de combustivel"],
    plumber:["encanador encanadores bombeirohidraulico hidraulico canalizador","encanador|hidraulica"],
    electrician:["eletricista eletricistas","eletricista|eletrica"],
    hair:["cortedecabelo","salao de beleza|barbearia"],
    hardware:["ferragem ferragens ferramentas","ferramentas"],
    cell:["celular celulares smartphone smartphones","celulares|eletronicos"],
    repair:["borracharia borracheiro borracheiros","borracharia"],
    lawyer:["advogado advogada advogados advocacia","advocacia"],
    butcher:["acougue acougues carne carnes","^acougue$"],
    optical:["otica oticas optica opticas oculos lentes","^otica$"],
    laundry:["lavanderia lavanderias lavarroupa","^lavanderia$"],
    accounting:["contador contadora contabilidade contabil","^contabilidade$"],
    sushi:["sushi sushis sashimi comidajaponesa","^culinaria japonesa$"]
  };
  const aliases=new Map();
  for(const [key,[a]] of Object.entries(concepts))for(const w of a.split(" "))aliases.set(w,key);
  // Bounded rolling rows retain adjacent transpositions without allocating a matrix.
  const fuzzyCache=new Map(),aliasCache=new Map();
  function memo(cache,k,compute,max){if(cache.has(k))return cache.get(k);const result=compute();if(cache.size>=max)cache.delete(cache.keys().next().value);cache.set(k,result);return result;}
  // Restricted edit distance: 1 for ordinary words, 2 only for long words.
  function edit(a,b,limit=1){
    if(a===b)return 0;
    if(Math.abs(a.length-b.length)>limit)return limit+1;
    let older=new Uint16Array(b.length+1),prev=Uint16Array.from({length:b.length+1},(_,i)=>i),cur=new Uint16Array(b.length+1);
    for(let i=1;i<=a.length;i++){
      cur[0]=i;
      for(let j=1;j<=b.length;j++){
        cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]!==b[j-1]?1:0));
        if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])cur[j]=Math.min(cur[j],older[j-2]+1);
      }
      [older,prev,cur]=[prev,cur,older];
    }
    return prev[b.length];
  }
  function fuzzy(a,b){
    if(a.length<4||b.length<4||a[0]!==b[0])return false;
    const limit=a.length>=8?2:1;
    if(Math.abs(a.length-b.length)>limit)return false;
    return memo(fuzzyCache,a+"\0"+b,()=>edit(a,b,limit)<=limit,4096);
  }
  function synonym(t){return memo(aliasCache,t,()=>resolveSynonym(t),256);}
  function resolveSynonym(t){
    if(aliases.has(t))return aliases.get(t);
    if(t.length<5)return null;
    // Prefer distance 1 and require an unambiguous concept, not first dictionary entry.
    for(const limit of [1,2]){
      if(limit===2&&t.length<8)break;
      const candidates=new Set([...aliases].filter(([w])=>w[0]===t[0]&&edit(t,w,limit)<=limit).map(([,key])=>key));
      if(candidates.size===1)return [...candidates][0];
      if(candidates.size>1)return null;
    }
    return null;
  }
  const patterns=[
    [/\b(?:24\s*(?:horas?|h)|vinte e quatro horas|dia e noite)\b/g,"hours24"],
    [/\b(?:abert[oa]s? (?:agora|neste momento|hoje)|funcionando agora|funciona agora)\b/g,"open"],
    [/\b(?:perto de mim|proxim[oa]s? de mim|aqui perto|mais pert[oa]s?|mais proxim[oa]s?|nas proximidades)\b/g,"near"],
    [/\b(?:entrega em casa|entrega a domicilio|que entreg[ae]|delivery|entregas?|entregam)\b/g,"delivery"],
    [/\b(?:atendimento (?:em|a) domicilio|atende em casa|atendimento em casa|a domicilio|em domicilio|domiciliar)\b/g,"domicilio"],
    [/\b(?:whatsapp|zap zap|zap|wpp|whats)\b/g,"whatsapp"],
    [/\b(?:com criancas?|para criancas?|espaco kids|area kids|brinquedoteca|com a familia|para a familia|familiar)\b/g,"family"]
  ];
  const replacements=[
    [/\b(?:hospital|hospitais) veterinari[oa]s?\b/g,"hospitalveterinario"],
    [/\bclinica veterinari[oa]s?\b/g,"veterinario"],
    [/\bclinica odontologic[oa]s?\b/g,"odontologia"],
    [/\batendimento medico\b/g,"atendimentomedico"],
    [/\b(?:pronto socorro|pronto atendimento|upa)\b/g,"prontoatendimento"],
    [/\b(?:produtos|materiais|material|equipamentos) (?:medico )?hospitalares?\b/g,"produtoshospitalares"],
    [/\bmercado pet\b/g,"petshop"],
    [/\bcomida japonesa\b/g,"comidajaponesa"],
    [/\blavar roupas?\b/g,"lavarroupa"],
    [/\b(?:lojas? (?:de )?|depositos? (?:de )?)?(?:materiais|material) (?:de )?construcao\b/g,"materiaisconstrucao"],
    [/\b(?:agua mineral|galao (?:de )?agua|agua (?:de )?20\s*(?:litros|l)|distribuidora (?:de )?agua)\b/g,"aguamineral"],
    [/\b(?:pet shops?)\b/g,"petshop"],
    [/\b(?:bombeiros? hidraulicos?|servicos? hidraulicos?|instalacao hidraulica)\b/g,"bombeirohidraulico"],
    [/\bcorte (?:de )?cabelo\b/g,"cortedecabelo"],
    [/\bself service\b/g,"selfservice"],[/\b(?:x burger|x burguer)\b/g,"xburger"]
  ];
  function confirmed(d,k,now){return Q.state(d,k,now).estado==="confirmado"}
  function phone(d,now=new Date()){
    if(typeof d.telefone!=="string"||!/^\+55[0-9]{10,11}$/.test(d.telefone))return "";
    // Legacy catalogue contacts remain available as unverified. An explicit
    // conflict or expired evidence must not produce a one-tap call.
    if(d.evidencias?.telefone&&Q.state(d,"telefone",now).estado!=="confirmado")return "";
    return d.telefone;
  }
  function whatsapp(d,now){return confirmed(d,"whatsapp",now)&&/^\+55\d{10,11}$/.test(d.whatsapp||"")?d.whatsapp:""}
  function geographic(d,pos){
    if(!Array.isArray(pos)||pos.length!==2||!Q.validPoint({latitude:pos[0],longitude:pos[1]})||!Q.validPoint(d))return Infinity;
    const rad=Math.PI/180,lat=pos[0]*rad,other=d.latitude*rad;
    const a=Math.sin((other-lat)/2)**2+Math.cos(lat)*Math.cos(other)*Math.sin((d.longitude-pos[1])*rad/2)**2;
    return 6371*2*Math.asin(Math.min(1,Math.sqrt(Math.max(0,a))));
  }
  function is24(d,now){
    if(!confirmed(d,"horario_semana",now))return null;
    const days=d.horario_semana?.dias;
    if(!Array.isArray(days)||days.length!==7||days.some(x=>!Array.isArray(x)||x.some(v=>!Array.isArray(v)||v.length!==2||typeof v[0]!=="string"||typeof v[1]!=="string")))return null;
    return days.every(x=>x.length>0&&x[0][0]==="00:00"&&x.at(-1)[1]==="24:00"&&x.every((v,i)=>i===0||x[i-1][1]===v[0]));
  }
  function hoursAt(d,now){
    if(!confirmed(d,"horario_semana",now))return null;
    try{return Q.habitualAt(d,now,{feriado:Q.holidayOnDate(now)})}catch{return null}
  }
  function status(d,flag,now){
    if(flag==="hours24")return is24(d,now);
    if(flag==="open")return hoursAt(d,now);
    if(flag==="whatsapp")return whatsapp(d,now)?true:d.whatsapp===false&&confirmed(d,"whatsapp",now)?false:null;
    if(flag==="delivery"||flag==="domicilio")return confirmed(d,flag,now)&&typeof d[flag]==="boolean"?d[flag]:null;
    // No structured child-amenity evidence exists in the current catalogue.
    if(flag==="family")return confirmed(d,"espaco_infantil",now)&&typeof d.espaco_infantil==="boolean"?d.espaco_infantil:null;
    return null;
  }
  const labels={hours24:"24 h habituais",open:"Horário habitual compatível",delivery:"Delivery informado na fonte",domicilio:"Atendimento domiciliar informado na fonte",whatsapp:"WhatsApp confirmado na fonte",family:"Estrutura para crianças informada na fonte"};
  const unknown={hours24:"24 h não confirmadas",open:"Horário atual não confirmado",delivery:"Delivery a confirmar",domicilio:"Atendimento domiciliar a confirmar",whatsapp:"WhatsApp não confirmado",family:"Estrutura para crianças a confirmar"};
  const negative={hours24:"Horário habitual não é 24 h",open:"Fora do horário habitual",delivery:"Delivery não oferecido segundo a fonte",domicilio:"Domicílio não oferecido segundo a fonte",whatsapp:"WhatsApp não informado pela fonte",family:"Estrutura infantil não oferecida segundo a fonte"};
  const suggestions=[
    "Farmácia","Farmácia 24 horas","Hospital","Clínica","Mercado no Centro","Restaurante","Restaurante aberto agora","Pizza","Pizza que entrega","Veterinário perto de mim","Loja de material de construção","Lugar para almoçar com crianças","Encanador","Eletricista","Padaria","Mercado","Posto de combustível","Hamburgueria","Pet shop","Gás","Água mineral","Marmitex","Sorveteria","Cafeteria","Salão de beleza","Barbearia","Mecânico","Dentista","Hotel","Pousada"
  ];
  function create(records){
    const classificationRules=Object.entries(concepts).map(([key,[,pattern]])=>[key,new RegExp(pattern)]);
    const items=records.filter(d=>d&&!d.oculto&&d.id&&d.nome).map(d=>{
      const name=norm(d.nome),sub=norm(d.subcategoria),cat=norm(d.categoria),hood=norm(d.bairro),address=norm(d.endereco);
      const specific=norm([d.produtos,d.servicos,d.palavras_chave].filter(Boolean).join(" ")),services=norm(d.servicos);
      const desc=norm(d.descricao);
      const sets=[name,sub,cat,specific,hood,address,desc].map(s=>new Set(tokens(s)));
      const keys=new Set();
      for(const [key,rx] of classificationRules){
        if(rx.test(sub))keys.add(key);
      }
      for(const t of tokens(name+" "+specific))if(aliases.has(t))keys.add(aliases.get(t));
      // Avoid name-based misleading "pães" or generic food / pet matches.
      if(!/padaria|panific/.test(sub+" "+name))keys.delete("bread");
      return {d,name,sub,cat,hood,address,specific,services,desc,sets,keys};
    });
    const neighborhoods=[...new Set(items.map(x=>x.d.bairro).filter(Boolean))].map(v=>({label:v,n:norm(v)})).sort((a,b)=>b.n.length-a.n.length||cmp(a.label,b.label));
    const vocabulary=[...new Set(items.flatMap(x=>[...x.sets[0],...x.sets[1],...x.sets[3]]))];
    const names=new Set(items.map(x=>x.name)),parseCache=new Map();
    function parse(raw){const bounded=String(raw??"").slice(0,512);return memo(parseCache,bounded,()=>parseRaw(bounded),32);}
    function parseRaw(raw){
      const original=norm(String(raw??"").slice(0,512)),flags=new Set();
      let q=original;
      // A business's exact name is never broken into modifiers or location.
      const exact=names.has(original);
      if(!exact){
        for(const [re,key] of patterns)q=q.replace(re,()=>{flags.add(key);return " "});
        for(const [re,replacement] of replacements)q=q.replace(re,replacement);
      }
      q=q.replace(/\s+/g," ").trim();
      let hood=null;
      if(!exact){
        const padded=" "+q+" ";
        // "centro de estética/saúde" is not a location request. An explicit
        // bairro marker or a suffix disambiguates the common neighborhood.
        const matched=neighborhoods.filter(x=>padded.includes(" "+x.n+" "));
        hood=matched.find(x=>["bairro "+x.n,"no "+x.n,"na "+x.n,"localidade "+x.n].some(v=>padded.includes(" "+v+" ")))||
          matched.find(x=>x.n!=="centro"||q===x.n||q.endsWith(" "+x.n))||null;
        if(hood){
          q=padded.replace(" "+hood.n+" "," ").trim();
        }else{
          // Correct a misspelt single-word neighborhood only after an explicit marker.
          const m=q.match(/\b(?:bairro|no bairro|na localidade) ([a-z]+)$/);
          if(m){
            const matches=neighborhoods.filter(x=>!x.n.includes(" ")&&fuzzy(m[1],x.n));
            if(matches.length===1){hood=matches[0];q=q.slice(0,m.index).trim()}
          }
        }
      }
      const w=meaningful(q).map(t=>({t,key:synonym(t)}));
      return {original,raw:String(raw||""),exact,flags,hood,words:w,base:q,phrase:w.map(x=>x.t).join(" ")};
    }
    // Hard constraints for ambiguous essential/health and service intents.
    // A category word in a description or another category name is insufficient.
    function semanticMatch(x,key){
      switch(key){
        case "market":return x.cat==="comercio essencial"&&x.sub==="mercado e mercearia";
        case "hospital":return x.cat==="saude e bem estar"&&(/^hospital(?: geral| e pronto atendimento)?$/.test(x.sub)||
          x.sub==="atendimento em saude"&&/\bhospital\b/.test(x.name)&&!/\b(veterinario|produtos|equipamentos|materiais|fornecedor)\b/.test(x.name));
        case "vetHospital":return x.cat==="mercado pet"&&/veterinaria|hospital veterinario/.test(x.sub)&&/\bhospital\b/.test(x.name);
        case "medicalSupplies":return x.sub==="produtos medico hospitalares";
        case "clinic":return x.cat==="saude e bem estar"&&x.sub==="atendimento em saude";
        case "pill":return x.sub==="farmacia e drogaria";
        case "optical":return x.sub==="otica";
        case "laundry":return x.sub==="lavanderia";
        case "accounting":return x.sub==="contabilidade";
        case "butcher":return x.sub==="acougue";
        case "pizza":return (!x.cat||x.cat==="alimentacao")&&(x.sub==="pizzaria"||/\b(?:pizza|pizzaria|pizzas|pizzarias)\b/.test(x.name+" "+x.services+" "+x.specific));
        case "food":return (!x.cat||x.cat==="alimentacao")&&(x.sub==="restaurante"||/\b(?:restaurante|restaurantes|almoco|self service|buffet|ristorante|cantina)\b/.test(x.name+" "+x.services+" "+x.specific));
        case "vet":return x.cat==="mercado pet"&&/veterinaria|hospital veterinario/.test(x.sub);
        case "plumber":return !/materiais de construcao|ferramentas|varejo|gas e agua/.test(x.sub)&&
          (/encanador|servicos hidraulicos|instalacoes hidraulicas/.test(x.sub)||
           /construcao|servicos profissionais|outros servicos/.test(x.cat)&&(/\bencanador\b/.test(x.name)||/encanador|hidraulica|hidraulico/.test(x.services)));
        case "electrician":return !/materiais de construcao|ferramentas|varejo/.test(x.sub)&&
          (/eletricista/.test(x.sub)||/construcao|servicos profissionais|outros servicos/.test(x.cat)&&(/\beletricista\b/.test(x.name)||/eletricista|instalacoes eletricas/.test(x.services)));
        default:return null;
      }
    }
    function tokenScore(x,{t,key},allowFuzzy){
      const [name,sub,cat,specific,hood,address,desc]=x.sets;
      const semantic=semanticMatch(x,key);if(semantic===false)return 0;if(semantic===true)return sub.has(t)?30:25;
      if(name.has(t))return 32;
      if(sub.has(t))return 27;
      if(specific.has(t))return 23;
      if(cat.has(t))return 17;
      if(hood.has(t)||address.has(t))return 12;
      // Prefer category/explicit product synonyms over loose description keywords.
      if(key&&x.keys.has(key))return 24;
      if(key&&!desc.has(t))return 0;
      if(desc.has(t))return 9;
      const singular=v=>v.length>4&&v.endsWith("s")?v.slice(0,-1):v;
      if(t.length>=4&&[...name,...sub,...specific].some(v=>singular(v)===singular(t)))return 16;
      if(t==="av"&&address.has("avenida")||t==="r"&&address.has("rua")||t==="avenida"&&address.has("av")||t==="rua"&&address.has("r"))return 12;
      if(t.length>=3&&[...name].some(v=>v.startsWith(t)))return 18;
      if(t.length>=4&&[...sub,...specific].some(v=>v.startsWith(t)))return 13;
      if(allowFuzzy&&t.length>=4){
        if([...name].some(v=>fuzzy(t,v)))return 10;
        if([...sub,...specific].some(v=>fuzzy(t,v)))return 7;
        if([...hood].some(v=>fuzzy(t,v)))return 5;
      }
      return 0;
    }
    function lex(x,p,allowFuzzy){
      if(p.original&&x.name===p.original)return {score:100000,exact:true};
      if(!p.words.length)return {score:0,exact:false};
      // Strong, complete name phrase outranks any category-only match.
      const phrase=p.phrase;
      let score=0;
      for(const w of p.words){
        const s=tokenScore(x,w,allowFuzzy);if(!s)return null;score+=s;
      }
      if(phrase&&x.name.startsWith(phrase+" "))score+=180;
      else if(phrase&&(" "+x.name+" ").includes(" "+phrase+" "))score+=90;
      // Concept from classification should outrank casual word mentions.
      if(p.words.some(w=>w.key&&x.keys.has(w.key)))score+=12;
      if(p.words.some(w=>["almoco","almocar","selfservice"].includes(w.t))&&/almoco|self service|buffet/.test(x.name+" "+x.specific))score+=60;
      if(p.words.some(w=>w.key==="cake")&&/padaria/.test(x.sub))score-=8;
      return {score,exact:false};
    }
    function related(x,p){
      // Deliberately narrow fallbacks; never advertise unlisted service providers.
      const keys=p.words.map(w=>w.key);
      // Especialidade e estoque permanecem sem confirmação.
      if(/^(dentista infantil|odontopediatra|odontopediatria|dentista para criancas?)$/.test(p.base))return x.sub==="odontologia";
      if(/^racoes (?:para |de )?(?:caes|gatos?|cachorros?|filhotes?)$/.test(p.base)||/^racao (?:para |de )?(?:cao|caes|gatos?|cachorros?|filhotes?)$/.test(p.base))return x.sub==="pet shop";
      if(/^bolos? (?:de |para )?aniversario$/.test(p.base))return /confeitaria|padaria/.test(x.sub);
      // Fallback only for a single service intention; unrelated extra terms
      // must not return arbitrary stores.
      if(!keys.length||keys.some(k=>!k||k!==keys[0]))return false;
      if(keys.includes("plumber")||keys.includes("electrician"))return /materiais de construcao|ferramentas/.test(x.sub);
      if(keys.includes("marmita"))return /restaurante|gastronomia/.test(x.sub);
      if(keys.includes("cake"))return /padaria/.test(x.sub);
      return false;
    }
    function search(raw,opts={}){
      const p=opts.parsed||parse(raw),now=opts.now||new Date(),pos=opts.pos||null,sort=opts.sort||"relevance";
      if((!p.original&&!opts.all)||(p.original&&!p.exact&&!p.words.length&&!p.hood&&!p.flags.size))return {rows:[],intent:p,exactCount:0};
      let candidates=items.filter(x=>!opts.filter||opts.filter(x.d));
      let rows=candidates.map(x=>({x,m:lex(x,p,false)})).filter(o=>o.m);
      // Fuzzy matching activates only when strong results don't exist; partial prefixes are enough for autocomplete.
      if(!rows.length&&p.words.length)rows=candidates.map(x=>({x,m:lex(x,p,true)})).filter(o=>o.m);
      let relatedOnly=false;
      if(!rows.length&&p.words.length){rows=candidates.filter(x=>related(x,p)).map(x=>({x,m:{score:0,exact:false}}));relatedOnly=rows.length>0;}
      if(p.hood&&!p.words.length&&!p.flags.size&&rows.some(o=>o.x.hood===p.hood.n))rows=rows.filter(o=>o.x.hood===p.hood.n);
      const requested=[...p.flags].filter(f=>f!=="near");
      rows=rows.map(({x,m})=>{
        const checks=requested.map(flag=>({flag,value:status(x.d,flag,now)}));
        const hoodMatch=p.hood?x.hood===p.hood.n:null;
        let tier=0;
        if(relatedOnly)tier=3;
        else if(p.hood&&!hoodMatch)tier=2;
        else if(checks.some(c=>c.value===false))tier=2;
        else if(checks.some(c=>c.value===null))tier=1;
        // Search by exact commercial name retains priority even if modifiers appear in its name.
        if(m.exact)tier=0;
        const notes=checks.map(c=>c.value===true?labels[c.flag]:c.value===false?(negative[c.flag]||unknown[c.flag]):unknown[c.flag]);
        if(p.hood&&!hoodMatch)notes.push(x.hood?"Em outro bairro":"Bairro não informado");
        if(relatedOnly)notes.push("Alternativa relacionada · serviço procurado não confirmado");
        return {d:x.d,score:m.score+(p.hood&&hoodMatch?100:0),exact:m.exact,tier,distance:geographic(x.d,pos),notes};
      });
      // When no neighborhood intent and no modifier, exact names remain at top of relevance.
      rows.sort((a,b)=>{
        // Explicit sort controls order within assurance groups; no alternative outranks a compatible result.
        if(sort==="relevance"&&a.exact!==b.exact)return Number(b.exact)-Number(a.exact);
        if(a.tier!==b.tier)return a.tier-b.tier;
        if(sort==="alpha")return cmp(a.d.nome,b.d.nome)||cmp(a.d.id,b.d.id);
        if(sort==="distance"&&pos){
          if(a.distance!==b.distance)return a.distance-b.distance;
        }
        return b.score-a.score||cmp(a.d.nome,b.d.nome)||cmp(a.d.id,b.d.id);
      });
      return {rows,intent:p,relatedOnly,exactCount:rows.filter(r=>r.tier===0).length};
    }
    function suggest(raw,found=[],limit=5){
      const p=parse(raw),q=p.original;if(q.length<2)return [];
      const out=[],add=v=>{if(norm(v)!==q&&!out.some(x=>norm(x)===norm(v)))out.push(v)};
      const all=[...suggestions,...neighborhoods.map(x=>x.label)];
      if(p.hood&&p.words.length===1){const word=p.words[0];if(word.key==="plumber"||word.key==="electrician")add("Loja de material de construção");}
      for(const v of all.filter(x=>norm(x).startsWith(q)))add(v);
      for(const r of found.filter(x=>norm(x.d.nome).startsWith(q)))add(r.d.nome);
      // Suggest corrected intentions before arbitrary businesses.
      if(p.words.length===1){const {t,key}=p.words[0];if(key)for(const s of suggestions.filter(v=>meaningful(norm(v)).some(w=>aliases.get(w)===key)))add(s);if(!out.length){for(const w of vocabulary.filter(w=>fuzzy(t,w)).slice(0,4))add(w);}}
      for(const r of found.slice(0,4))if(r.tier===0&&!r.exact)add(r.d.nome);
      return out.slice(0,limit);
    }
    return {search,parse,suggest};
  }
  return {create,norm,phone,whatsapp,status,is24,hoursAt,geographic,suggestions};
});
