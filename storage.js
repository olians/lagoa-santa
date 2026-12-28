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
  if(typeof raw!=="string" || !/^https?:\/\//i.test(raw) || /[\s\\\x00-\x1f\x7f]/.test(raw))return "";
  try { const u=new URL(raw); return !u.username&&!u.password&&u.hostname&&["http:","https:"].includes(u.protocol)?u.href:""; }catch{return ""}
}
// Inform before navigation; never rewrite an unverified address or probe it automatically.
function externalLinkWarning(raw) {
  const valid=safeUrl(raw);
  if(!valid)return "";
  const u=new URL(valid), short=["bit.ly","tinyurl.com","goo.gl","t.co","ow.ly","is.gd"].includes(u.hostname.replace(/^www\./,"").toLowerCase());
  return (u.protocol==="http:"?" (HTTP, conexão não garantida)":"")+(short?" (link encurtado)":"");
}
function themePreference() {
  try { const raw=localStorage.getItem("lsdark");return raw==="1"?true:raw==="0"?false:null; }catch{return null}
}
function applyTheme(dark) {
  if(typeof document==="undefined")return;
  document.documentElement.dataset.theme=dark?"dark":"light";
  document.body?.classList.toggle("dark",dark);
}
// One-shot, same-tab handoff during a service worker update. Never keep
// coordinates, a form draft, or send this state outside the browser.
const updateKey="ls:update-state";
function saveUpdateState(url,state){
 try{sessionStorage.setItem(updateKey,JSON.stringify({url,at:Date.now(),state}));}catch{}
}
function takeUpdateState(url){
 try{
  const raw=sessionStorage.getItem(updateKey);
  sessionStorage.removeItem(updateKey);
  const saved=JSON.parse(raw);
  if(saved?.url===url&&Number.isFinite(saved.at)&&Date.now()-saved.at>=0&&Date.now()-saved.at<120000&&saved.state&&typeof saved.state==="object")return saved.state;
 }catch{}
 return null;
}
const api={get,put,storedList,safeUrl,externalLinkWarning,themePreference,applyTheme,saveUpdateState,takeUpdateState};
if(typeof document!=="undefined"){
  const media=matchMedia("(prefers-color-scheme: dark)");
  applyTheme(themePreference()??media.matches);
}
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.LagoaStorage=api;
})(globalThis);
