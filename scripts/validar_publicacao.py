#!/usr/bin/env python3
"""Check internal resources, canonical URLs, sitemap and generated release."""
import argparse,json,posixpath,re,sys,xml.etree.ElementTree as ET
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from gerar_publicacao import ROOT,BASE,blob,generate
class Page(HTMLParser):
    def __init__(self):
        super().__init__();self.links=[];self.canonical=[];self.title=False;self.description=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="title":self.title=True
        if tag=="meta" and a.get("name")=="description" and a.get("content"):self.description=True
        if tag=="link" and a.get("rel")=="canonical":self.canonical.append(a.get("href"))
        for key in ("href","src"):
            if key in a:self.links.append(a[key])
def resolve(path,v):
    u=urlsplit(v)
    if u.scheme or u.netloc:
        if not v.startswith(BASE):return None
        p=unquote(u.path.removeprefix("/lagoa-santa/"))
    elif not u.path:return None
    elif u.path.startswith("/lagoa-santa/"):p=unquote(u.path.removeprefix("/lagoa-santa/"))
    elif u.path.startswith("/"):return None
    else:p=posixpath.normpath(posixpath.join(posixpath.dirname(path),unquote(u.path)))
    if p=="" or p==".":return "index.html"
    if p.endswith("/") or (ROOT/p).is_dir():return p.rstrip("/")+"/index.html"
    return p
def main():
    parser=argparse.ArgumentParser();parser.add_argument("--inventory",type=Path);args=parser.parse_args()
    inventory={p:(h,n) for p,h,n in json.loads(args.inventory.read_text(encoding="utf-8"))} if args.inventory else {}
    def exists(p):return (ROOT/p).is_file() or p in inventory
    def sha(p):
        f=ROOT/p
        return blob(f.read_bytes()) if f.is_file() else inventory[p][0]
    data=json.loads((ROOT/"empresas.min.json").read_text(encoding="utf-8"));pages,counts,_=generate(data)
    errors=[];files=["index.html","404.html","offline.html","termos.html","privacidade.html","solicitacao.html",*pages]
    canon=set()
    for path in files:
        if not exists(path):errors.append("Página ausente "+path);continue
        page=Page();page.feed((ROOT/path).read_text(encoding="utf-8"))
        for link in page.links:
            try:target=resolve(path,link)
            except ValueError:errors.append(f"{path}: URL inválida");continue
            if target and not exists(target):errors.append(f"{path}: link interno ausente {target}")
        if path=="index.html" or path in pages:
            expected=BASE+(path.replace("index.html","") if path in ["index.html","guia/index.html"] else path)
            if page.canonical!=[expected] or expected in canon:errors.append("Canonical incorreta/duplicada "+path)
            if not page.title or not page.description:errors.append("Metadados ausentes "+path)
            canon.add(expected)
    sitemap=ET.parse(ROOT/"sitemap.xml")
    urls=[x.text for x in sitemap.findall(".//{*}loc")]
    if len(urls)!=len(set(urls)) or not canon.issubset(urls):errors.append("Sitemap incompleto ou duplicado")
    for u in urls:
        if not u.startswith(BASE) or not exists(resolve("index.html",u) or ""):errors.append("Sitemap inválido "+str(u))
    rel=json.loads((ROOT/"release.js").read_text(encoding="utf-8").split("self.LS_RELEASE=",1)[1].rstrip(";\n"))
    for p,h in {**rel["core"],**rel["extra"]}.items():
        if not exists(p) or sha(p)!=h:errors.append("Recurso de release não encontrado ou alterado "+p)
    visible={d["id"] for d in data if not d.get("oculto")}
    for p in pages:
        if p.startswith("guia/locais/") and Path(p).stem not in visible:errors.append("Ficha oculta publicada "+p)
    if errors:raise SystemExit("\n".join(errors))
    print(f"OK: {len(files)} páginas verificadas, {len(urls)} URLs no sitemap, {len(rel['core'])} recursos essenciais e {len(rel['extra'])} opcionais conferidos.")
if __name__=="__main__":main()
