#!/usr/bin/env python3
"""Check the current tracked publishing surface; never emit matched values."""
import json
import re
import subprocess
from pathlib import Path
from collections import Counter
ROOT = Path(__file__).resolve().parents[1]
TEXT = {".md", ".txt", ".html", ".js", ".cjs", ".py", ".yml", ".yaml", ".json", ".xml", ".csv", ".tsv"}
UUID = re.compile(r"[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}", re.I)
# Heuristics, not a substitute for provider-side secret scanning.
SECRET = re.compile(r"(?:gh[pousr]_[A-Za-z0-9_]{30,}|github_pat_[A-Za-z0-9_]{45,}|AKIA[A-Z0-9]{16}|-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----)")
PRIVATE_DIRS = {"private", "privado", "privados", "backups", "manutencao-privada", "logs", "artifacts", "test-results", "playwright-report"}
PRIVATE_SUFFIXES = {".sqlite", ".sqlite3", ".db", ".bak", ".log", ".pem", ".key", ".p12", ".zip", ".xlsx", ".7z"}
def check(paths, root, hidden):
    problems = Counter()
    for rel in paths:
        p = Path(rel)
        if p.name == "node_modules":  # local dependency symlink, not a publication
            continue
        if any(part.lower() in PRIVATE_DIRS for part in p.parts[:-1]) or p.suffix.lower() in PRIVATE_SUFFIXES or p.name.startswith(".env"):
            problems["arquivo de manutenção/credencial/artefato"] += 1
            continue
        if p.suffix.lower() not in TEXT or rel == "empresas.min.json":
            continue
        f = root / p
        if not f.is_file():
            continue
        raw = f.read_text(encoding="utf-8", errors="replace")
        if not rel.startswith("tests/") and hidden.intersection(UUID.findall(raw)):
            problems["referência a ficha oculta fora do catálogo"] += 1
        if rel != "scripts/validar_privacidade_publicacao.py" and SECRET.search(raw):
            problems["padrão de segredo (revisão necessária)"] += 1
    return problems
def main():
    paths = subprocess.check_output(["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], cwd=ROOT).decode().split("\0")
    paths = sorted({p for p in paths if p})
    records = json.loads((ROOT / "empresas.min.json").read_text(encoding="utf-8"))
    hidden = {d["id"] for d in records if d.get("oculto")}
    problems = check(paths, ROOT, hidden)
    if problems:
        raise SystemExit("Revisão de privacidade necessária (contagem, sem valores): " + json.dumps(problems, ensure_ascii=False))
    print(f"OK: superfície atual ({len(paths)} caminhos examinados); nenhum sinal das classes verificadas fora das exceções de teste. Histórico e metadados de imagens não abrangidos.")
if __name__ == "__main__":
    main()
