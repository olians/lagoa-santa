import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
import sys
sys.path.insert(0,str(ROOT/'scripts'))
from preparar_site import paths

class Distribuicao(unittest.TestCase):
    def test_excluir_manutencao(self):
        from pathlib import Path
        for nome in paths():
            p=Path(nome)
            self.assertNotIn(p.parts[0], {'docs','scripts','tests','.github'})
            if p.suffix == '.mp3':
                self.assertIn(p.as_posix(), {'lago-run/audio/fx.mp3', 'lago-run/audio/quest-1.mp3', 'lago-run/audio/quest-2.mp3'})
                self.assertLess((ROOT / p).stat().st_size, 30000 if p.name == 'fx.mp3' else 1100000)
                continue
            self.assertIn(p.suffix, {'.css','.js','.svg','.html','.woff','.woff2','.webp','.png','.geojson','.json','.txt','.xml',''})
            if p.suffix == '.txt':
                self.assertIn(p.name, {'robots.txt','creditos.txt','SpaceGrotesk-OFL.txt','Inter-OFL.txt'})
