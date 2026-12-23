/* Pure UI utilities; no browser APIs, no network, no private data. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;else root.LagoaInterface=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const norm=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
  const compare=(a,b)=>String(a).localeCompare(String(b),"pt-BR",{sensitivity:"base",numeric:true});
  const missing="Não informado";
  const fieldValue=(record,key)=>record[key]||missing;
  const publicRecords=records=>records.filter(r=>r&&!r.oculto);
  function options(records,key,{category="",subcategory="",query="",selected=""}={}){
    const q=norm(query),map=new Map();
    for(const r of publicRecords(records)){
      if(key!=="categoria"&&category&&fieldValue(r,"categoria")!==category)continue;
      if(key==="bairro"&&subcategory&&fieldValue(r,"subcategoria")!==subcategory)continue;
      const value=fieldValue(r,key);
      if(q&&!norm(value).includes(q)&&value!==selected)continue;
      map.set(value,(map.get(value)||0)+1);
    }
    if(selected&&!map.has(selected))map.set(selected,0);
    return [...map].sort(([a],[b])=>a===missing?1:b===missing?-1:compare(a,b));
  }
  function viewportMode(width,screen,manual){
    const compact=width<=820;
    if(compact)return screen==="map"?"map":"list";
    return manual==="list"?"list":"split";
  }
  // Stable spatial hashing, only searches nearby cells rather than every group.
  // Input x/y in world pixels at a fixed zoom, sorted by stable public ID.
  function cluster(items,radius=44){
    const buckets=new Map(),groups=[];
    const key=(x,y)=>x+","+y;
    for(const item of [...items].sort((a,b)=>compare(a.id,b.id))){
      if(!Number.isFinite(item.x)||!Number.isFinite(item.y))continue;
      const gx=Math.floor(item.x/radius),gy=Math.floor(item.y/radius);
      let nearest=null,nearestD=Infinity;
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const group of buckets.get(key(gx+dx,gy+dy))||[]){
        const d=Math.hypot(group.x-item.x,group.y-item.y);
        if(d<=radius&&d<nearestD){nearest=group;nearestD=d;}
      }
      if(nearest){nearest.items.push(item);}
      else{
        const group={x:item.x,y:item.y,items:[item]};
        const k=key(gx,gy);if(!buckets.has(k))buckets.set(k,[]);
        buckets.get(k).push(group);groups.push(group);
      }
    }
    return groups;
  }
  function approx(record,state){
    return !record||state!=="confirmado";
  }
  function validPoint(record){
    return Number.isFinite(record?.latitude)&&Number.isFinite(record?.longitude)&&Math.abs(record.latitude)<=90&&Math.abs(record.longitude)<=180;
  }
  return {norm,options,viewportMode,cluster,validPoint,approx,fieldValue};
});
