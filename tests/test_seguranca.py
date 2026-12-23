import sys,unittest,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from validar_seguranca import safe_cover,html_errors
from preparar_site import ROOT,prepare
class Security(unittest.TestCase):
    def test_reject_active_svg(self):
        for body in ['<script>alert(1)</script>','<image href="https://example.org/photo.jpg"/>','<image onload="alert(1)" href="data:image/jpeg;base64,AA=="/>','<foreignObject/>']:
            self.assertFalse(safe_cover(('<svg xmlns="http://www.w3.org/2000/svg">'+body+'</svg>').encode()))
        self.assertTrue(safe_cover(b'<svg xmlns="http://www.w3.org/2000/svg"><image href="data:image/jpeg;base64,AA=="/></svg>'))
    def test_reject_inline_script(self):
        self.assertIn("Script inline executável",html_errors("x.html","<script>alert(1)</script>"))
        self.assertIn("Manipulador inline",html_errors("x.html",'<img onerror="alert(1)">'))
    def test_static_theme_local_path_only(self):
        from gerar_publicacao import CSP_STATIC
        base='<meta http-equiv="Content-Security-Policy" content="'+CSP_STATIC+'">'
        self.assertEqual(html_errors("guia/bairros/centro.html",base+'<script defer src="../../storage.js"></script>'),[])
        for src in ["https://example.org/storage.js","../../../storage.js","../../outro.js","//example.org/storage.js"]:
            self.assertIn("Script externo ou caminho inválido",html_errors("guia/bairros/centro.html",base+'<script src="'+src+'"></script>'))
    def test_publish_only_runtime_files(self):
        with tempfile.TemporaryDirectory() as t:
            out=Path(t)/"site";prepare(ROOT,out)
            for p in ["index.html","sw.js","release.js","empresas.min.json","guia/index.html","privacidade.html","creditos.txt"]:
                self.assertTrue((out/p).is_file(),p)
            for p in ["docs","scripts","tests",".github",".git","package.json","manutencao-privacidade.md","revisao-catalogo.md"]:
                self.assertFalse((out/p).exists(),p)
