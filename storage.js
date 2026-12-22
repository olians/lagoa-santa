/* Local preferences and public URL validation. No network. */
(function(root){
"use strict";
const get = (k) => {
    try {
      return JSON.parse(localStorage.getItem("ls" + k)) || [];
    } catch {
      return [];
    }
  },
  put = (k, v) => {
    try {
      localStorage.setItem("ls" + k, JSON.stringify(v));
    } catch {}
  };
function storedList(key) {
  const val=get(key);
  return Array.isArray(val) ? val.filter(x=>typeof x==="string") : [];
}
function safeUrl(raw) {
  if(typeof raw!=="string" || !/^https?:\/\//i.test(raw) || /[\s\\]/.test(raw))return "";
  try { const u=new URL(raw); return !u.username&&!u.password&&["http:","https:"].includes(u.protocol)?u.href:""; }catch{return ""}
}
root.LagoaStorage={get,put,storedList,safeUrl};
})(globalThis);
