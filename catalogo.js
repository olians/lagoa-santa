/* Contract for field-level evidence and habitual schedules. Does not certify businesses. */
(function (root) {
  "use strict";
  const estados = {
    confirmado: "Confirmado na fonte",
    aproximado: "Aproximado",
    pendente: "A confirmar",
    desatualizado: "Pode estar desatualizado",
    nao_informado: "Não informado"
  };
  const aliases = {
    "Conjunto Ovidio Guerra": "Conjunto Ovídio Guerra",
    "Portal do Vinhatico": "Portal do Vinhático",
    "Promissao Ii": "Promissão II",
    "Lagoa Mansoes": "Lagoa Mansões"
  };
  // Calendar in the municipality's civil time. Only recurring statutory dates
  // are treated as holidays; likely changes on optional dates are uncertain.
  // Sources and maintenance procedure: docs/etapa-1-seguranca.md.
  const localDate = new Intl.DateTimeFormat("en-CA", {
    timeZone:"America/Sao_Paulo", year:"numeric", month:"2-digit", day:"2-digit"
  });
  function localISO(instant){
    const p=Object.fromEntries(localDate.formatToParts(instant).map(x=>[x.type,x.value]));
    return p.year+"-"+p.month+"-"+p.day;
  }
  // Gregorian Easter (Meeus/Jones/Butcher); calculate dates at UTC midnight
  // solely as calendar dates, not timestamps of local business operations.
  function easter(year){
    const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,
      f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,
      i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),
      v=h+l-7*m+114;
    return Date.UTC(year,Math.floor(v/31)-1,v%31+1);
  }
  const fixedHolidays=new Set(["01-01","04-21","05-01","08-15","09-07","10-12","11-02","11-15","11-20","12-08","12-17","12-25"]);
  function holidayOnDate(instant=new Date()){
    try{
      const date=localISO(instant),year=Number(date.slice(0,4)),md=date.slice(5);
      // Calendar reviewed against current legislation. Outside this range, do
      // not assert a regular working day; update the rules when laws change.
      if(year<2024||year>2030)return null;
      if(fixedHolidays.has(md))return true;
      const offset=(Date.parse(date+"T00:00:00Z")-easter(year))/86400000;
      if(offset===-2||offset===60)return true; // Paixão de Cristo / Corpus Christi (LS)
      if([-48,-47,-46].includes(offset)||["12-24","12-31"].includes(md))return null;
      // Pontos facultativos municipais de dez/2026 can affect opening, but
      // do not constitute mandatory holidays for private commerce.
      if(year===2026&&["12-28","12-29","12-30"].includes(md))return null;
      return false;
    }catch{return null;}
  }
  const fastFields = new Set(["telefone","whatsapp","horario_semana","horario","email","delivery","domicilio","website","online","presencial","espaco_infantil","instagram","facebook","servicos","produtos"]);
  const revisionDays=field=>fastFields.has(field)?90:365;
  function validPoint(d){return Number.isFinite(d?.latitude)&&Number.isFinite(d?.longitude)&&Math.abs(d.latitude)<=90&&Math.abs(d.longitude)<=180;}
  function sourceOk(s){
    if(typeof s!=="string"||/[\s\\\x00-\x1f\x7f]/.test(s))return false;
    try{const u=new URL(s);return ["http:","https:"].includes(u.protocol)&&u.hostname.includes(".")&&!u.username&&!u.password&&(!u.port||+u.port>=1&&+u.port<=65535);}catch{return false;}
  }
  function dateISO(s){
    if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;
    const t=Date.parse(s+"T00:00:00Z");return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t:NaN;
  }
  function state(d, field, now = new Date()) {
    const value=field==="coordenadas"?(validPoint(d)?true:null):d?.[field];
    const hasValue=value!=null&&value!=="";
    const e=d?.evidencias?.[field];
    let estado=e&&typeof e==="object"&&typeof e.estado==="string"&&Object.hasOwn(estados,e.estado)?e.estado:
      hasValue?(field==="coordenadas"?"aproximado":"pendente"):"nao_informado";
    const consulted=dateISO(e?.consultado_em);
    let today;try{today=dateISO(localISO(now));}catch{today=NaN;}
    if(e&&["confirmado","aproximado"].includes(estado)){
      if(!hasValue)estado="nao_informado";
      else if(!sourceOk(e.fonte)||!Number.isFinite(consulted)||!Number.isFinite(today)||consulted>today)estado="pendente";
      else if(today-consulted>revisionDays(field)*86400000)estado="desatualizado";
    }
    if(estado==="nao_informado"&&hasValue)estado="pendente";
    const revisar_em=Number.isFinite(consulted)?new Date(consulted+revisionDays(field)*86400000).toISOString().slice(0,10):null;
    return {...(e&&typeof e==="object"?e:{}),estado,label:estados[estado],revisar_em};
  }
  // Returns only habitual schedule: true/false/null. No live confirmation.
  // Unlisted weekdays, holidays and conflicting/stale evidence must not become "closed".
  function habitualAt(d, instant = new Date(), {feriado = null} = {}) {
    const h = d.horario_semana;
    if (!h || state(d, "horario_semana", instant).estado !== "confirmado") return null;
    if(h.fuso!=="America/Sao_Paulo"||!Array.isArray(h.dias)||h.dias.length!==7||!Number.isFinite(+instant))return null;
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
      timeZone: h.fuso, weekday: "short", year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(instant).map(p => [p.type,p.value]));
    const date = parts.year + "-" + parts.month + "-" + parts.day;
    const weekday = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].indexOf(parts.weekday);
    let intervals;
    if (Object.prototype.hasOwnProperty.call(h.excecoes || {},date)) intervals = h.excecoes[date];
    else {
      if (feriado === null || (feriado === true && h.feriados !== "horario_habitual")) return null;
      intervals = h.dias[weekday];
    }
    if (!Array.isArray(intervals)||intervals.some(v=>!Array.isArray(v)||v.length!==2||v.some(t=>typeof t!=="string"||!/^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(t))||v[0]>=v[1])) return null;
    const minutes = t => Number(t.slice(0,2))*60 + Number(t.slice(3,5));
    const minute = Number(parts.hour)*60 + Number(parts.minute);
    return intervals.some(([start,end]) => minute >= minutes(start) && minute < minutes(end));
  }
  const api = {state,habitualAt,holidayOnDate,estados,revisionDays,validPoint,canonicalBairro: b => aliases[b] || b};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CatalogoQualidade = api;
})(typeof globalThis === "undefined" ? this : globalThis);
