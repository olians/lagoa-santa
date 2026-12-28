"""Guardrails for the Launch Ready edition; no remote requests."""
import json, sys, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from preparar_site import paths
from relatorio_catalogo import analyse

class LaunchReady(unittest.TestCase):
    def test_no_unreviewed_commercial_images(self):
        records=json.loads((ROOT/'empresas.min.json').read_text())
        self.assertFalse(any(any(k in r for k in ('capa','capa_fonte','capa_tipo')) for r in records))
        self.assertEqual(list((ROOT/'capas').glob('*')),[])
        release=json.loads((ROOT/'release.js').read_text().split('self.LS_RELEASE=',1)[1].rstrip(';\n'))
        self.assertEqual(release['images'],[])
        self.assertFalse(any(p.startswith('capas/') for p in paths()))
    def test_license_scopes_separate(self):
        credits=(ROOT/'creditos.txt').read_text()
        self.assertIn('Permissões validamente concedidas em versões anteriores não são revogadas retroativamente',credits)
        self.assertIn('plano gratuito',credits)
        self.assertIn('não sublicenciados para uso comercial',credits)
    def test_catalog_triage(self):
        records=json.loads((ROOT/'empresas.min.json').read_text())
        report,_=analyse(records)
        self.assertEqual(report['sinais']['website_http']['fichas'],sum(x.get('website','').startswith('http://') for x in records if not x.get('oculto')))
        self.assertEqual(report['sinais']['confiabilidade_baixa']['fichas'],sum(x.get('confiabilidade')=='Baixa' for x in records if not x.get('oculto')))
