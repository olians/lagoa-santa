#!/usr/bin/env python3
"""Static, privacy-preserving checks of the public HTML and image surface."""
import re
import posixpath
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from gerar_publicacao import ROOT, CSP_STATIC

SVG = "{http://www.w3.org/2000/svg}"
XLINK = "{http://www.w3.org/1999/xlink}"
def safe_cover(raw):
    if re.search(br"<!\s*(?:DOCTYPE|ENTITY)|<\?(?!xml\s)", raw, re.I): return False
    try: root=ET.fromstring(raw)
    except ET.ParseError: return False
    # The existing covers are raster images embedded in SVG containers.
    # Reject active SVG, external references, CSS, nested SVG payloads.
    if root.tag!=SVG+"svg" or set(root.attrib)-{"width","height","viewBox"}: return False
    children=list(root)
    if len(children)!=1: return False
    image=children[0]
    if image.tag!=SVG+"image" or list(image) or set(image.attrib)-{"width","height","href",XLINK+"href","x","y"}: return False
    href=image.get("href") or image.get(XLINK+"href") or ""
    return re.fullmatch(r"data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+",href) is not None

class Page(HTMLParser):
    def __init__(self,path):
        super().__init__(); self.path=path; self.csp=[]; self.errors=[]; self.resources_seen=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="meta" and a.get("http-equiv","").lower()=="content-security-policy":
            if self.resources_seen: self.errors.append("CSP deve preceder recursos")
            self.csp.append(a.get("content"))
        if tag in {"script","link","img","style","iframe","object","embed","base"}:self.resources_seen=True
        if any(k.lower().startswith("on") for k in a):self.errors.append("Manipulador inline")
        if tag in {"iframe","object","embed","base"}:self.errors.append("Elemento não autorizado")
        if tag=="script" and not a.get("src") and a.get("type")!="application/ld+json":self.errors.append("Script inline executável")
        if tag=="script" and a.get("src"):
            src=a["src"]
            relative_theme=posixpath.relpath("storage.js",posixpath.dirname(self.path) or ".")
            # Only the exact known local storage module may traverse upward
            # from generated static pages. No arbitrary paths or protocols.
            allowed_theme=src==relative_theme and self.path.startswith("guia/") or src=="/lagoa-santa/storage.js" and self.path in {"404.html","offline.html"}
            if not re.fullmatch(r"(?:\./)?[a-zA-Z0-9_.-]+\.js",src) and not allowed_theme:self.errors.append("Script externo ou caminho inválido")
        if tag=="a" and a.get("target")=="_blank" and not {"noopener","noreferrer"}.issubset(a.get("rel","").split()):self.errors.append("Link externo sem isolamento")
        for k in ("src","href","action"):
            if re.match(r"\s*(?:javascript|vbscript):",a.get(k,""),re.I):self.errors.append("Protocolo executável")
def html_errors(path,source):
    page=Page(path);page.feed(source)
    expected=CSP_STATIC.replace("img-src 'self' data:","img-src 'self' data: https://tile.openstreetmap.org").replace("worker-src", "media-src 'self'; worker-src") if path=="index.html" else CSP_STATIC
    if page.csp!=[expected]:page.errors.append("CSP ausente ou divergente")
    return page.errors
def main():
    errors=[]; pages=[*ROOT.glob("*.html"),*(ROOT/"guia").rglob("*.html")]
    for f in pages:
        errors.extend(f"{f.relative_to(ROOT)}: {e}" for e in html_errors(f.relative_to(ROOT).as_posix(),f.read_text(encoding="utf-8")))
    covers=list((ROOT/"capas").glob("*.svg"))
    for f in covers:
        if not safe_cover(f.read_bytes()):errors.append(f"{f.relative_to(ROOT)}: capa fora do formato seguro")
    if errors:raise SystemExit("\n".join(errors))
    print(f"OK: CSP e HTML ({len(pages)} páginas); capas raster encapsuladas ({len(covers)} SVGs).")
if __name__=="__main__":main()
