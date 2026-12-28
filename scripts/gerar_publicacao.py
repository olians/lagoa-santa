#!/usr/bin/env python3
"""Generate indexable pages and a deterministic, hash-checked offline release."""
import argparse, collections, hashlib, html, json, posixpath, re, sys, unicodedata
from pathlib import Path
from urllib.parse import quote, urlencode, urlsplit
from qualidade import field_state, as_of_today, parse_date
ROOT=Path(__file__).resolve().parents[1]
BASE="https://olians.github.io/lagoa-santa/"
CSP_STATIC="default-src 'none'; script-src 'self'; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'self'"
CORE=["index.html","app.css","lago-run.css","lago-run-loader.js","app.js","busca.js","catalogo.js","interface.js","storage.js","pwa.js","empresas.min.json","offline.html","manifest.json","marca/logo-compact.webp","marca/inter-regular.woff2","marca/inter-bold.woff2","marca/space-bold.woff2","marca/rota-clara.svg","marca/rota-escura.svg","marca/sem-resultados.webp","marca/sem-salvos.webp","marca/favicon.png","marca/apple-touch-icon.png","marca/mapa-previa-clara.svg","marca/mapa-previa-escura.svg"]
MAP=["leaflet.js","mapa.js","mapa.css","limites_municipais.geojson","vias.geojson","paisagem.json","distritos.geojson"]
ASSETS=["marca/logo.webp","dm-regular.woff","dm-bold.woff","icone-192.png","icone-512.png","compartilhar.png","legal.css","guia.css","privacidade.html","termos.html","solicitacao.html","solicitacao.js","creditos.txt","marca/icone-maskable.png","marca/Inter-OFL.txt","marca/SpaceGrotesk-OFL.txt"]
def esc(x): return html.escape(str(x or ""),quote=True)
def safe_url(v):
    if not isinstance(v,str) or re.search(r'[\s\\\x00-\x1f\x7f]',v):return ""
    try:
        u=urlsplit(v)
        return v if u.scheme in ("https","http") and u.hostname and not u.username and not u.password and (u.port is None or 1<=u.port<=65535) else ""
    except ValueError:return ""
def slug(s):return re.sub(r"[^a-z0-9]+","-",unicodedata.normalize("NFKD",s).encode("ascii","ignore").decode().lower()).strip("-")
def sortname(d):return (slug(d.get("nome","")),d["id"])
def confirmed(d,k,as_of=None):
    return field_state(d,k,as_of)=='confirmado' and bool(d.get(k))
def business_path(d):return "guia/locais/"+quote(str(d["id"]),safe="-_")+".html"
def eligible(d,as_of=None):
    return (not d.get("oculto") and not d.get("revisar_funcionamento") and not d.get("revisar_unidade")
      and confirmed(d,"endereco",as_of) and (d.get("presencial") is True or confirmed(d,"website",as_of))
      and (re.fullmatch(r"[A-Za-z0-9_-]+",d["id"]) is not None))
def href(page,target):
    # All links are relative to the project, so GitHub Pages subdirectories and local preview work.
    if "#" in target:
        path,fragment=target.split("#",1)
        return posixpath.relpath(path or "index.html",posixpath.dirname(page) or ".")+"#"+fragment
    return posixpath.relpath(target,posixpath.dirname(page) or ".")
def a(page,target,label):return f'<a href="{esc(href(page,target))}">{esc(label)}</a>'
def deep(d):return "index.html#"+urlencode({"id":d["id"]})
def jld(x):return json.dumps(x,ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")
def template(page,title,description,content,structured=None):
    canonical=BASE+page.replace("guia/index.html","guia/")
    crumbs=[{"@type":"ListItem","position":1,"name":"LAGO!","item":BASE}]
    if page!="guia/index.html":crumbs.append({"@type":"ListItem","position":2,"name":"Catálogo","item":BASE+"guia/"})
    crumbs.append({"@type":"ListItem","position":len(crumbs)+1,"name":title,"item":canonical})
    graph=[{"@type":"WebPage","@id":canonical,"name":title,"description":description,"url":canonical,"inLanguage":"pt-BR"},{"@type":"BreadcrumbList","itemListElement":crumbs}]
    if structured:graph.append(structured)
    return f'''<!doctype html>
<html lang="pt-BR"><head><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="{esc(CSP_STATIC)}"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)} | LAGO!</title><meta name="description" content="{esc(description)}"><link rel="canonical" href="{esc(canonical)}">
<meta name="theme-color" content="#0F172A"><meta name="referrer" content="no-referrer"><meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:title" content="{esc(title)} | LAGO!"><meta property="og:description" content="{esc(description)}"><meta property="og:url" content="{esc(canonical)}"><meta property="og:image" content="{BASE}compartilhar.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{esc(href(page,"icone-192.png"))}"><link rel="stylesheet" href="{esc(href(page,"guia.css"))}"><script defer src="{esc(href(page,"storage.js"))}"></script><script type="application/ld+json">{jld({"@context":"https://schema.org","@graph":graph})}</script></head>
<body><a class="skip" href="#conteudo">Ir para o conteúdo</a><header><nav aria-label="Navegação"><a class="brand" href="{esc(href(page,"index.html"))}"><img src="{esc(href(page,"marca/logo-compact.webp"))}" alt="LAGO! — O portal da cidade" width="384" height="100"></a>{a(page,"guia/index.html","Catálogo")}</nav></header><main id="conteudo">{content}</main><footer><p>Guia independente, sem vínculo com a Prefeitura. Dados cadastrais podem mudar; confirme diretamente com o estabelecimento.</p><nav aria-label="Informações legais">{a(page,"termos.html","Termos")}{a(page,"privacidade.html","Privacidade")}{a(page,"solicitacao.html","Solicitar correção ou remoção")}</nav></footer></body></html>\n'''
def groups(records,key,min_count):
    g=collections.defaultdict(list)
    for d in records:
        if d.get(key):g[d[key]].append(d)
    return {k:sorted(v,key=sortname) for k,v in sorted(g.items(),key=lambda x:slug(x[0])) if len(v)>=min_count}
def generate(records,as_of=None):
    as_of=as_of or as_of_today()
    visible=[d for d in records if not d.get("oculto")]
    cats=groups(visible,"categoria",5);bairros=groups(visible,"bairro",8)
    businesses={d["id"]:d for d in visible if eligible(d,as_of)}
    pages={};page="guia/index.html"
    categories={k:"guia/categorias/"+slug(k)+".html" for k in cats}
    neighborhoods={k:"guia/bairros/"+slug(k)+".html" for k in bairros}
    assert len(set(categories.values()))==len(categories) and len(set(neighborhoods.values()))==len(neighborhoods),"slug duplicado"
    def link_group(g,paths):return "<ul class='index-grid'>"+''.join(f"<li>{a(page,paths[k],k)} <small>{len(v)} fichas</small></li>" for k,v in g.items())+"</ul>"
    index=f'<h1>Catálogo de Lagoa Santa, MG</h1><p>Consulte os {len(visible)} estabelecimentos do guia por categoria ou bairro cadastrado. O conteúdo funciona sem JavaScript.</p><p>{a(page,"index.html","Abrir busca e mapa interativos")}</p><h2>Categorias</h2>{link_group(cats,categories)}<h2>Bairros com mais fichas</h2><p>Referências de bairro podem ser aproximadas. Outras localidades estão disponíveis na busca.</p>{link_group(bairros,neighborhoods)}<h2>Fichas com endereço consultado em fonte pública</h2><ul class="index-grid">'+''.join(f"<li>{a(page,business_path(d),d['nome'])} <small>{esc(d.get('bairro') or d.get('subcategoria'))}</small></li>" for d in sorted(businesses.values(),key=sortname))+"</ul>"
    pages[page]=template(page,"Catálogo de serviços e comércios em Lagoa Santa","Explore categorias, bairros cadastrados e fichas comerciais com fontes públicas em Lagoa Santa, Minas Gerais.",index)
    for key,group,paths,label in [("categoria",cats,categories,"Categoria"),("bairro",bairros,neighborhoods,"Bairro")]:
        for name,records in group.items():
            page=paths[name];title=f"{name} em Lagoa Santa, MG"
            body=f'<p class="eyebrow">{label}</p><h1>{esc(title)}</h1><p>{len(records)} fichas cadastradas nesta seleção. O cadastro não comprova funcionamento, disponibilidade ou qualidade do comércio.</p>'
            if key=="bairro":body+='<p>Bairro de referência cadastrado, sujeito a confirmação; o mapa pode apresentar coordenadas aproximadas.</p>'
            body+=f"<p>{a(page,'index.html#'+urlencode({key:name}),'Ver esta seleção na busca e no mapa')}</p><ul class='records'>"
            for d in records:
                target=business_path(d) if d["id"] in businesses else deep(d)
                body+=f"<li><strong>{a(page,target,d['nome'])}</strong><small>{esc(d.get('subcategoria') or d.get('categoria') or 'Categoria não informada')} · {esc(d.get('bairro') or 'Bairro não informado')}</small></li>"
            body+="</ul>"
            pages[page]=template(page,title,f"Consulte {len(records)} fichas de {name} no guia independente de Lagoa Santa, MG. Confira categoria, bairro e acesso aos contatos.",body)
    for d in businesses.values():
        page=business_path(d);name=d["nome"];title=f"{name} · {d.get('bairro') or 'Lagoa Santa'}"
        address=d["endereco"]+(", "+str(d["numero"]) if confirmed(d,"numero",as_of) else "")
        date=d["evidencias"]["endereco"]["consultado_em"]
        description=f"{name}: {d.get('subcategoria') or d.get('categoria') or 'estabelecimento'} em Lagoa Santa, MG. Endereço consultado em fonte pública; confira a ficha no guia."
        structured={"@type":"LocalBusiness","@id":BASE+page+"#empresa","name":name,"url":BASE+page,"address":{"@type":"PostalAddress","streetAddress":address,"addressLocality":"Lagoa Santa","addressRegion":"MG","addressCountry":"BR"}}
        if confirmed(d,"cep",as_of):structured["address"]["postalCode"]=d["cep"]
        body=f'<p class="eyebrow">{esc(d.get("subcategoria") or d.get("categoria"))}</p><h1>{esc(name)}</h1><p>{esc(d.get("categoria"))} em Lagoa Santa, MG.</p><dl><dt>Endereço cadastrado</dt><dd>{esc(address)}<small>Consultado em {esc(date)} · <a href="{esc(safe_url(d["evidencias"]["endereco"]["fonte"]))}" rel="noopener noreferrer">Fonte pública</a></small></dd><dt>Bairro de referência</dt><dd>{esc(d.get("bairro") or "Não informado")}</dd>'
        if confirmed(d,"telefone",as_of) and re.fullmatch(r"\+55\d{10,11}",d["telefone"]):
            structured["telephone"]=d["telefone"];body+=f'<dt>Telefone consultado</dt><dd><a href="tel:{esc(d["telefone"])}">{esc(d["telefone"])}</a></dd>'
        if confirmed(d,"website",as_of) and safe_url(d["website"]):
            site=safe_url(d["website"]); parsed=urlsplit(site)
            warning=(" (HTTP, conexão não garantida)" if parsed.scheme=="http" else "")+(" (link encurtado)" if (parsed.hostname or "").removeprefix("www.") in {"bit.ly","tinyurl.com","goo.gl","t.co","ow.ly","is.gd"} else "")
            body+=f'<dt>Site cadastrado</dt><dd><a href="{esc(site)}" rel="noopener noreferrer">Visitar site{esc(warning)}</a></dd>'
        body+="</dl><p>O endereço consultado não significa confirmação de funcionamento ou certificação. Horários, serviços, contatos e disponibilidade podem mudar.</p>"
        body+=f'<p class="cta">{a(page,deep(d),"Abrir ficha completa, mapa e contatos")}</p>'
        if d.get("categoria") in categories:body+=f'<p>{a(page,categories[d["categoria"]],"Ver outras opções de "+d["categoria"])}</p>'
        pages[page]=template(page,title,description,body,structured)
    return pages,{"categorias":len(cats),"bairros":len(bairros),"fichas":len(businesses),"visiveis":len(visible)},visible
def blob(content):return hashlib.sha1(b"blob "+str(len(content)).encode()+b"\x00"+content).hexdigest()
def main():
    parser=argparse.ArgumentParser();parser.add_argument("--check",action="store_true");parser.add_argument("--as-of",type=parse_date,help="Data civil de referência para auditoria reproduzível (AAAA-MM-DD)");parser.add_argument("--inventory",type=Path,help="Inventário de blobs apenas para snapshot local incompleto");args=parser.parse_args()
    if args.as_of is None and "--as-of" in sys.argv:parser.error("Data inválida: use AAAA-MM-DD")
    if args.check and args.inventory:parser.error("--check exige checkout completo")
    inventory={p:(h,n) for p,h,n in json.loads(args.inventory.read_text(encoding="utf-8"))} if args.inventory else {}
    records=json.loads((ROOT/"empresas.min.json").read_text(encoding="utf-8"))
    pages,counts,visible=generate(records,args.as_of)
    originals=dict(pages)
    urls=[BASE,BASE+"termos.html",BASE+"privacidade.html"]+[BASE+p.replace("guia/index.html","guia/") for p in sorted(pages)]
    pages["sitemap.xml"]='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f"  <url><loc>{esc(u)}</loc></url>\n" for u in urls)+"</urlset>\n"
    # Covers only referenced by current public records, never archived entries.
    images=sorted({d["capa"] for d in visible if isinstance(d.get("capa"),str) and re.fullmatch(r"capas/[^/\\]+\.svg",d["capa"])})
    def info(p):
        if p in pages:
            data=pages[p].encode();return blob(data),len(data)
        f=ROOT/p
        if f.is_file():
            data=f.read_bytes();return blob(data),len(data)
        if p in inventory:return inventory[p]
        raise FileNotFoundError(p)
    core={p:info(p)[0] for p in CORE};extra={p:info(p)[0] for p in sorted(set(MAP+ASSETS+images+list(originals)+["lago-run.js","lago-run/audio/fx.mp3"]+[p.relative_to(ROOT).as_posix() for p in (ROOT/"lago-run/assets").glob("*.webp")]))}
    revision=hashlib.sha256(json.dumps([core,extra,info("sw.js")[0]],sort_keys=True).encode()).hexdigest()[:20]
    release={"version":revision,"core":core,"extra":extra,"map":MAP,"images":images,"offlineSupport":ASSETS}
    pages["release.js"]="/* Generated by scripts/gerar_publicacao.py; do not hand-edit. */\nself.LS_RELEASE="+json.dumps(release,ensure_ascii=False,separators=(",",":"))+";\n"
    stale={x.relative_to(ROOT).as_posix() for x in (ROOT/"guia").rglob("*.html")}-set(originals)
    mismatches=[p for p,s in pages.items() if not (ROOT/p).exists() or (ROOT/p).read_bytes()!=s.encode("utf-8")]
    if args.check:
        if stale or mismatches:raise SystemExit("Arquivos gerados desatualizados: "+", ".join(sorted(stale|set(mismatches))))
    else:
        for p in stale:(ROOT/p).unlink()
        for p,s in pages.items():
            f=ROOT/p;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(s.encode("utf-8"))
    print(json.dumps({**counts,"paginas":len(originals),"sitemap_urls":len(urls),"core_files":len(core),"core_bytes":sum(info(p)[1] for p in core),"map_bytes":sum(info(p)[1] for p in MAP),"images":len(images),"images_bytes":sum(info(p)[1] for p in images),"version":revision},ensure_ascii=False))
if __name__=="__main__":main()
