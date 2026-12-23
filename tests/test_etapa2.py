import json, sys, unittest, subprocess, datetime as dt
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from qualidade import field_state, revision_days, parse_date
from gerar_publicacao import eligible, confirmed, generate
from relatorio_catalogo import analyse
from validar_catalogo import audit
D=dt.date(2026,12,23)
E={'estado':'confirmado','fonte':'https://example.org/','consultado_em':'2026-12-23'}
class Stage2(unittest.TestCase):
    def test_js_python_policy_parity(self):
        cases=[]
        for field,value in [('telefone','+5531999999999'),('endereco','Rua X'),('delivery',False),('whatsapp',False),('coordenadas',True)]:
            for state in ['confirmado','aproximado','pendente','desatualizado','nao_informado']:
                for date in ['2026-12-23','2027-01-01','2026-02-30','2025-12-22']:
                    row={'latitude':-19.6,'longitude':-43.9} if field=='coordenadas' else {field:value}
                    row['evidencias']={field:{**E,'estado':state,'consultado_em':date}}
                    cases.append([row,field])
        cases.extend([[{'telefone':'x','evidencias':{'telefone':{**E,'fonte':u}}},'telefone'] for u in ['https://user:pass@example.org','https://a b.com','javascript:alert(1)','http://example.org:99999']])
        cases.extend([[{},'endereco'],[{'latitude':91,'longitude':0},'coordenadas'],[{'delivery':False},'delivery']])
        j=subprocess.run(['node','-e','const Q=require("./catalogo");const x=JSON.parse(require("fs").readFileSync(0));console.log(JSON.stringify(x.map(([d,k])=>Q.state(d,k,new Date("2026-12-23T15:00Z")).estado)))'],cwd=ROOT,input=json.dumps(cases),text=True,capture_output=True,check=True)
        self.assertEqual(json.loads(j.stdout),[field_state(d,k,D) for d,k in cases])
    def test_static_expiration(self):
        d={'id':'record','nome':'Teste','endereco':'Rua X','numero':'1','presencial':True,'telefone':'+5531999999999','evidencias':{'endereco':E,'telefone':E},'categoria':'Alimentação','subcategoria':'Restaurante'}
        self.assertTrue(eligible(d,D))
        self.assertTrue(confirmed(d,'telefone',D))
        self.assertFalse(confirmed(d,'telefone',D+dt.timedelta(days=91)))
        pages,_,_=generate([d],D+dt.timedelta(days=91))
        html=pages['guia/locais/record.html']
        self.assertNotIn('tel:',html)
        self.assertFalse(eligible(d,D+dt.timedelta(days=366)))
        self.assertNotIn('guia/locais/record.html',generate([d],D+dt.timedelta(days=366))[0])
    def test_aggregate_queue_no_hidden_or_contacts(self):
        rows=json.loads((ROOT/'empresas.min.json').read_text(encoding="utf-8"))
        report,queue=analyse(rows,D)
        self.assertEqual(report['registros'],len(rows))
        self.assertEqual(report['ocultos_minimizados'],sum(bool(x.get('oculto')) for x in rows))
        hidden={x['id'] for x in rows if x.get('oculto')}
        self.assertFalse(hidden & {q['id'] for q in queue})
        self.assertTrue(all(set(q)=={'id','categoria','prioridade_categoria','gravidade','motivo','impacto','verificacao'} for q in queue))
        self.assertGreater(report['grupos_candidatos']['repetido_endereco'],0)
        self.assertEqual(sum(report['campos']['telefone'].values()),report['publicos'])
    def test_validator_malformed_evidence(self):
        d={'id':'test','nome':'Teste','categoria':'Alimentação','subcategoria':'Restaurante','municipio':'Lagoa Santa','uf':'MG','precisao':'Sem localização confirmada','fontes':'https://example.org/'}
        boundary=json.loads((ROOT/'limites_municipais.geojson').read_text(encoding="utf-8"))
        for extra in [{'evidencias':{'telefone':[]}}, {'evidencias':{'telefone':{**E,'estado':[]}}},{'evidencias':{'telefone':E}},{'endereco':[]},{'delivery':'sim'}]:
            self.assertTrue(audit([{**d,**extra}],boundary,lambda _:True)[0],extra)
if __name__=='__main__':unittest.main()
