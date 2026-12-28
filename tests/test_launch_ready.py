"""Guardrails for the Launch Ready edition; no remote requests."""
import hashlib, json, sys, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from preparar_site import paths
from relatorio_catalogo import analyse

class LaunchReady(unittest.TestCase):
    def test_only_visually_reviewed_logos_are_published(self):
        records=json.loads((ROOT/'empresas.min.json').read_text())
        approved=json.loads((ROOT/'scripts/logomarcas_revisadas.json').read_text())['sha256']
        used={r['capa'] for r in records if r.get('capa')}
        self.assertEqual(used,set(approved))
        self.assertEqual({p.relative_to(ROOT).as_posix() for p in (ROOT/'capas').glob('*')},set(approved))
        for path,digest in approved.items():
            self.assertEqual(hashlib.sha256((ROOT/path).read_bytes()).hexdigest(),digest,path)
        for r in records:
            if not r.get('capa'):
                self.assertFalse(any(k in r for k in ('capa_fonte','capa_tipo')))
        release=json.loads((ROOT/'release.js').read_text().split('self.LS_RELEASE=',1)[1].rstrip(';\n'))
        self.assertEqual(set(release['images']),used)
        self.assertEqual({p for p in paths() if p.startswith('capas/')},used)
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

    def test_no_public_decorative_motion(self):
        self.assertEqual(list((ROOT/'motion').glob('*')),[])
        self.assertFalse(any(p.startswith('motion/') for p in paths()))
        for name in ('index.html','app.js','app.css'):
            text=(ROOT/name).read_text()
            for marker in ('lagoMotion','lago-route','lago-fx','watchLago','skipLago','filmStatus','/motion/'):
                self.assertNotIn(marker,text,name)
