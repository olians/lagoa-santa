import sys
import tempfile
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from validar_privacidade_publicacao import check

class PrivacySurface(unittest.TestCase):
    def test_aggregate_without_values(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            hidden = {"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"}
            (root / "report.md").write_text(next(iter(hidden)), encoding="utf-8")
            (root / "public.md").write_text("Informação pública", encoding="utf-8")
            result = check(["report.md", "public.md", "privado/base.csv", ".env"], root, hidden)
            self.assertEqual(result["referência a ficha oculta fora do catálogo"], 1)
            self.assertEqual(result["arquivo de manutenção/credencial/artefato"], 2)
            self.assertNotIn(next(iter(hidden)), str(result))
