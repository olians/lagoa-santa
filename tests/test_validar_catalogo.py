import unittest, copy, json, pathlib, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from validar_catalogo import audit, intervals_ok, url_ok
boundary=json.loads((ROOT/'limites_municipais.geojson').read_text(encoding="utf-8"))
record={'id':'public','nome':'Negócio teste','categoria':'Alimentação','subcategoria':'Restaurante','municipio':'Lagoa Santa','uf':'MG','precisao':'Sem localização confirmada','fontes':'https://example.org/'}
class ValidatorTest(unittest.TestCase):
    def run_audit(self, rows, baseline=None):
        return audit(rows,boundary,lambda _:True,baseline)[0]
    def test_valid(self):
        self.assertFalse(self.run_audit([record,{'id':'old','oculto':True,'mesclado_em':'public'}]))
    def test_bad_ids_privacy(self):
        self.assertTrue(self.run_audit([record,record]))
        self.assertTrue(self.run_audit([record,{'id':'old','oculto':True,'nome':'não publicar'}]))
        self.assertTrue(self.run_audit([record],[record,{'id':'old','oculto':True}]))
    def test_opt_out_preserves_id_without_redirect(self):
        tombstone={'id':'public','oculto':True}
        self.assertFalse(self.run_audit([tombstone],[record]))
        self.assertTrue(self.run_audit([dict(tombstone,nome='Não publicar')],[record]))
        self.assertTrue(self.run_audit([], [record]))
        self.assertTrue(self.run_audit([record],[tombstone]))
    def test_removal_of_consolidated_target(self):
        merged={'id':'old','oculto':True,'mesclado_em':'public'}
        hidden={'id':'public','oculto':True}
        self.assertTrue(self.run_audit([hidden,merged],[record,merged]))
        self.assertFalse(self.run_audit([hidden,{'id':'old','oculto':True}],[record,merged]))
        self.assertTrue(self.run_audit([record,merged],[record,{'id':'old','oculto':True}]))
    def test_cycle_and_dead_target(self):
        self.assertTrue(self.run_audit([record,{'id':'old','oculto':True,'mesclado_em':'old'}]))
        self.assertTrue(self.run_audit([record,{'id':'old','oculto':True,'mesclado_em':'nope'}]))
    def test_bad_fields(self):
        x=copy.deepcopy(record);x.update(telefone='9999',whatsapp='9999',latitude=10,subcategoria='Mercado e mercearia')
        self.assertGreaterEqual(len(self.run_audit([x])),4)
    def test_intervals(self):
        self.assertTrue(intervals_ok(None));self.assertTrue(intervals_ok([]));self.assertTrue(intervals_ok([['00:00','24:00']]))
        self.assertFalse(intervals_ok([['22:00','07:00']]))
        self.assertFalse(intervals_ok([['07:00','12:00'],['11:00','13:00']]))
    def test_url(self):
        self.assertTrue(url_ok('https://example.org/a'))
        self.assertFalse(url_ok('javascript:alert(1)'))
        self.assertFalse(url_ok('https://user:pass@example.org/'))
        self.assertFalse(url_ok('https://example.org:70000'))
        self.assertFalse(url_ok('https://example.org/\x00'))
        self.assertFalse(url_ok({'url':'https://example.org'}))
if __name__=='__main__': unittest.main()
