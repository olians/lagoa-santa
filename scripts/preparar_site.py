#!/usr/bin/env python3
"""Build an allowlisted static artifact for a future GitHub Actions Pages deployment."""
import argparse,json,shutil
from pathlib import Path
from gerar_publicacao import ROOT
def paths(root=ROOT):
    release=json.loads((root/"release.js").read_text(encoding="utf-8").split("self.LS_RELEASE=",1)[1].rstrip(";\n"))
    # Music uses native HTTP range requests outside the worker cache.
    streams={"lago-run/audio/quest-1.mp3","lago-run/audio/quest-2.mp3"}
    return sorted(streams|set(release["core"])|set(release["extra"])|{".nojekyll","404.html","robots.txt","sitemap.xml","sw.js","release.js"})
def prepare(root,destination):
    root=root.resolve();destination=destination.resolve()
    if destination.exists():raise FileExistsError("O destino deve ser novo.")
    files=paths(root)
    for name in files:
        path=Path(name)
        if path.is_absolute() or ".." in path.parts or not (root/path).is_file() or (root/path).is_symlink():
            raise ValueError("Arquivo da publicação inválido: "+name)
    destination.mkdir(parents=True)
    for name in files:
        src=root/name;dst=destination/name;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(src,dst)
    return len(files)
if __name__=="__main__":
    parser=argparse.ArgumentParser();parser.add_argument("destination",type=Path);args=parser.parse_args()
    print("Arquivos públicos preparados:",prepare(ROOT,args.destination))
