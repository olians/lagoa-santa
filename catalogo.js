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
  function state(d, field, now = new Date()) {
    const value = field === "coordenadas" ? d.latitude != null && d.longitude != null :
      field === "horario_semana" ? d.horario_semana || d.horario : d[field];
    const e = d.evidencias?.[field];
    let estado = e?.estado || (value == null || value === false || value === "" ?
      "nao_informado" : field === "coordenadas" ? "aproximado" : "pendente");
    // A consultation date is not the date of the information itself. Age only affects
    // explicitly sourced data; legacy fields remain pending, not silently verified.
    if (e?.consultado_em && ["confirmado", "aproximado"].includes(estado)) {
      const maxDays = ["telefone","whatsapp","horario_semana","email","delivery","domicilio","website"].includes(field) ? 90 : 365;
      if (+now - Date.parse(e.consultado_em + "T00:00:00Z") > maxDays * 86400000) estado = "desatualizado";
    }
    return {...e, estado, label: estados[estado] || estados.pendente};
  }
  // Returns only habitual schedule: true/false/null. No live confirmation.
  // Unlisted weekdays, holidays and conflicting/stale evidence must not become "closed".
  function habitualAt(d, instant = new Date(), {feriado = null} = {}) {
    const h = d.horario_semana;
    if (!h || state(d, "horario_semana", instant).estado !== "confirmado") return null;
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
      timeZone: h.fuso, weekday: "short", year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(instant).map(p => [p.type,p.value]));
    const date = parts.year + "-" + parts.month + "-" + parts.day;
    const weekday = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].indexOf(parts.weekday);
    let intervals;
    if (Object.prototype.hasOwnProperty.call(h.excecoes || {},date)) intervals = h.excecoes[date];
    else {
      if (feriado !== false && h.feriados === "nao_confirmados") return null;
      intervals = h.dias[weekday];
    }
    if (!Array.isArray(intervals)) return null;
    const minutes = t => Number(t.slice(0,2))*60 + Number(t.slice(3,5));
    const minute = Number(parts.hour)*60 + Number(parts.minute);
    return intervals.some(([start,end]) => minute >= minutes(start) && minute < minutes(end));
  }
  const api = {state,habitualAt,estados,canonicalBairro: b => aliases[b] || b};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CatalogoQualidade = api;
})(typeof globalThis === "undefined" ? this : globalThis);
