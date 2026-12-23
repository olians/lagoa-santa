import sys,unittest,json,datetime
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from gerar_publicacao import generate,eligible,blob,safe_url,ROOT
class Publication(unittest.TestCase):
    def test_no_hidden_or_unconfirmed_individual_page(self):
        records=json.loads((ROOT/"empresas.min.json").read_text(encoding="utf-8"))
        pages,counts,visible=generate(records)
        hidden={d["id"] for d in records if d.get("oculto")}
        self.assertEqual(counts["visiveis"],len(visible))
        individual=[p for p in pages if p.startswith("guia/locais/")]
        self.assertEqual(len(individual),counts["fichas"])
        for p in individual:
            ident=Path(p).stem
            self.assertNotIn(ident,hidden)
            self.assertTrue(eligible(next(d for d in visible if d["id"]==ident)))
        self.assertEqual(len(pages),1+counts["categorias"]+counts["bairros"]+counts["fichas"])
    def test_reject_bad_url_and_hash(self):
        for s in ["javascript:alert(1)","https://user:pass@example.org","https://a b.com"]:
            self.assertEqual(safe_url(s),"")
        self.assertEqual(blob(b""),"e69de29bb2d1d6434b8b29ae775ad8c2e48c5391")
    def test_no_private_or_uncertain_as_confirmed(self):
        d={"id":"x","nome":"Teste","endereco":"Rua A","presencial":True}
        self.assertFalse(eligible(d,datetime.date(2026,12,23)))
        d["evidencias"]={"endereco":{"estado":"confirmado","consultado_em":"2026-12-22","fonte":"https://example.org/"}}
        self.assertTrue(eligible(d,datetime.date(2026,12,23)))
        d["oculto"]=True
        self.assertFalse(eligible(d,datetime.date(2026,12,23)))
