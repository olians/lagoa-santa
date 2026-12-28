#!/usr/bin/env python3
"""Local, read-only catalogue audit: aggregate public report and optional private queue.

Candidates are signals for manual review, never automatic merges or commercial facts.
Does not call external websites or inspect historical hidden data.
"""
import argparse, collections, hashlib, itertools, json, math, pathlib, re, sys, os
from urllib.parse import urlsplit
from validar_catalogo import audit, norm, ROOT, inside_boundary
from qualidade import as_of_today, field_state, point_ok, parse_date

FIELDS=('nome','categoria','subcategoria','endereco','numero','bairro','cep','coordenadas','telefone','whatsapp','email','website','facebook','instagram','horario_semana','delivery','domicilio','presencial','espaco_infantil','capa','capa_fonte','servicos','produtos')
PRIORITY={'Saúde e bem-estar':1,'Comércio essencial':2,'Alimentação':3,'Construção e manutenção':4,'Serviços profissionais':4,'Outros serviços':4,'Turismo e lazer':5}
ISSUES={
 'sem_endereco':('alta','Visita e rota podem ser imprecisas','Fonte oficial/unidade'),
 'sem_numero':('media','Endereço não identifica a porta','Fonte oficial/unidade'),
 'sem_ponto':('media','Não pode ordenar pela distância','Coordenada documentada'),
 'ponto_aproximado':('media','Distância e rota não são exatas','Georreferência independente'),
 'fora_limite_municipal':('alta','Ponto fora do município','Limite municipal / unidade'),
 'coordenada_conflitante':('alta','Pontos muito próximos e endereços distintos; pode ser edifício compartilhado','Endereço/unidade e georreferência'),
 'sem_telefone':('media','Contato telefônico indisponível no guia','Canal comercial público'),
 'telefone_nao_confirmado':('alta','Número pode estar incorreto ou vencido','Canal oficial, não inferir WhatsApp'),
 'sem_horario_estruturado':('media','Horário atual não inferível','Horários por dia em canal oficial'),
 'cep_generico':('baixa','CEP pouco específico','Cadastro oficial de endereço'),
 'unidade_pendente':('alta','Possível unidade errada','Fonte institucional e endereço'),
 'funcionamento_pendente':('alta','Situação operacional incerta','Fonte atual / contato autorizado'),
 'evidencia_vencida':('alta','Campo documentado precisa de revisão','Nova consulta à fonte'),
 'evidencia_data_futura':('alta','Data inconsistente','Revisar registro e data de consulta'),
 'confiabilidade_baixa':('alta','Dados legados de baixa confiança','Revisar unidade, contato e endereço em fonte oficial'),
 'website_http':('media','Link não garante conexão HTTPS','Verificar destino oficial e HTTPS antes de alterar'),
 'website_encurtado':('media','Destino não é imediatamente visível','Confirmar destino oficial, sem executar redirecionamento automaticamente'),
 'website_sem_evidencia':('media','Titularidade/disponibilidade HTTP não verificada','Visita manual à URL oficial'),
 'instagram_nao_perfil':('media','Link não é perfil comercial','Perfil oficial'),
 'sem_fonte_capa':('media','Origem visual não documentada por campo','Auditoria visual e licença'),
 'capa_compartilhada':('media','Imagem idêntica em fichas diferentes; pode ser marca compartilhada','Revisão visual/licença'),
 'classificacao_suspeita':('alta','Nome sugere outra atividade, não prova erro','Fonte oficial/classificação'),
 'sem_evidencias':('alta','Campos legados não possuem comprovação individual','Pesquisa por campo'),
}
for k in ('nome','telefone','instagram','endereco','coordenadas'):
 ISSUES['repetido_'+k]=('alta' if k in ('telefone','instagram') else 'media','Coincidência não comprova empresa duplicada','Cruzar unidade, marca, endereço e fonte')

def distance(a,b):
    lat1,lat2=map(math.radians,[a['latitude'],b['latitude']])
    delta=math.radians(a['longitude']-b['longitude'])
    h=math.sin((lat1-lat2)/2)**2+math.cos(lat1)*math.cos(lat2)*math.sin(delta/2)**2
    return 6371000*2*math.asin(min(1,math.sqrt(max(0,h))))

def analyse(records,as_of=None,root=ROOT):
    as_of=as_of or as_of_today()
    boundary=json.loads((root/'limites_municipais.geojson').read_text(encoding="utf-8"))
    errors,warnings,counts=audit(records,boundary,lambda p:(root/p).is_file())
    if errors: raise ValueError('Catálogo inválido: execute validar_catalogo.py')
    public=[d for d in records if not d.get('oculto')]
    by_id={d['id']:d for d in public}
    coverage={f:collections.Counter(field_state(d,f,as_of) for d in public) for f in FIELDS}
    queues=collections.defaultdict(set)
    groups={}
    def add(reason,ids): queues[reason].update(i for i in ids if i in by_id)
    for reason,items in warnings.items():
        if reason in ('evidencia_vencida','evidencia_data_futura'):continue # use the requested reference date instead
        if reason.startswith('repetido_'):
            groups[reason]=len(items);add(reason,itertools.chain.from_iterable(items))
        else:add(reason,items)
    assets=collections.defaultdict(list)
    points=[]
    categories=collections.defaultdict(collections.Counter)
    for d in public:
        i=d['id'];c=categories[d['categoria']];c['publicos']+=1
        c['com_evidencias']+=bool(d.get('evidencias'))
        if d.get('endereco') and not d.get('numero'):add('sem_numero',[i])
        if not point_ok(d):add('sem_ponto',[i])
        else:
            points.append(d)
            if field_state(d,'coordenadas',as_of)!='confirmado':add('ponto_aproximado',[i])
        if d.get('telefone') and field_state(d,'telefone',as_of)!='confirmado':add('telefone_nao_confirmado',[i])
        if d.get('confiabilidade')=='Baixa':add('confiabilidade_baixa',[i])
        if d.get('website'):
            u=urlsplit(d['website'])
            if u.scheme=='http':add('website_http',[i])
            if (u.hostname or '').removeprefix('www.') in {'bit.ly','tinyurl.com','goo.gl','t.co','ow.ly','is.gd'}:add('website_encurtado',[i])
        if d.get('website') and field_state(d,'website',as_of)!='confirmado':add('website_sem_evidencia',[i])
        if not d.get('evidencias'):add('sem_evidencias',[i])
        for f,e in d.get('evidencias',{}).items():
            if field_state(d,f,as_of)=='desatualizado':add('evidencia_vencida',[i])
            day=parse_date(e.get('consultado_em'))
            if day and day>as_of:add('evidencia_data_futura',[i])
        if d.get('capa'):
            file=root/d['capa']
            assets[hashlib.sha256(file.read_bytes()).hexdigest()].append(i)
            if not d.get('capa_fonte'):add('sem_fonte_capa',[i])
        n=norm(d['nome']);sub=d['subcategoria']
        if (re.search(r'\bsupermercados?\b',n) and sub!='Mercado e mercearia') or (re.search(r'\b(?:drogaria|farmacia)\b',n) and sub!='Farmácia e drogaria') or (re.search(r'\b(?:hospital|hospitais)\b',n) and sub not in ('Hospital geral','Hospital veterinário','Atendimento em saúde','Veterinária','Produtos médico-hospitalares')) or (sub=='Mercado e mercearia' and re.search(r'\b(?:veterinaria|pet shop|utilidades)\b',n)):
            add('classificacao_suspeita',[i])
    duplicates=[v for v in assets.values() if len(v)>1]
    groups['capa_compartilhada']=len(duplicates)
    for v in duplicates:add('capa_compartilhada',v)
    # Proximity is a triage signal only. Never use a cluster as an actual address.
    # 439 points: <100k comparisons offline, no outbound geocoding.
    pairs=0
    for a,b in itertools.combinations(points,2):
        if not (a.get('endereco') and b.get('endereco') and a.get('numero') and b.get('numero')):continue
        if (norm(a['endereco']),norm(a['numero']))==(norm(b['endereco']),norm(b['numero'])):continue
        if distance(a,b)<=20:
            pairs+=1;add('coordenada_conflitante',[a['id'],b['id']])
    groups['coordenada_conflitante_pares_ate_20m']=pairs
    severity={'alta':0,'media':1,'baixa':2}
    queue=[]
    for reason,ids in queues.items():
        level,impact,verification=ISSUES.get(reason,('media','Revisar consistência','Verificação manual'))
        for i in ids:
            d=by_id[i]
            queue.append({'id':i,'categoria':d['categoria'],'prioridade_categoria':PRIORITY.get(d['categoria'],6),'gravidade':level,'motivo':reason,'impacto':impact,'verificacao':verification})
    queue.sort(key=lambda x:(x['prioridade_categoria'],severity[x['gravidade']],x['motivo'],x['id']))
    distinct={x['id'] for x in queue}
    report={'data_referencia':as_of.isoformat(),'registros':len(records),'publicos':len(public),'ocultos_minimizados':counts.get('ocultos',0),'redirecionamentos':counts.get('redirecionamentos',0),
        'campos':{k:dict(sorted(v.items())) for k,v in coverage.items()},'categorias':{k:dict(v) for k,v in sorted(categories.items())},
        'sinais':{k:{'fichas':len(v),'gravidade':ISSUES.get(k,('media',))[0]} for k,v in sorted(queues.items())},
        'grupos_candidatos':dict(sorted(groups.items())),'fichas_com_sinais':len(distinct),
        'limites':'Varredura estrutural offline; estados são por campo. Nenhuma consulta HTTP, confirmação de funcionamento, identidade visual ou geocodificação foi feita por este script.'}
    return report,queue

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--catalog',type=pathlib.Path,default=ROOT/'empresas.min.json')
    parser.add_argument('--as-of',type=parse_date)
    parser.add_argument('--private-queue',type=pathlib.Path,help='Arquivo NOVO fora do repositório; IDs públicos e motivos, sem contatos ou dados ocultos.')
    args=parser.parse_args()
    if args.as_of is None and '--as-of' in sys.argv:parser.error('data inválida')
    report,queue=analyse(json.loads(args.catalog.read_text(encoding="utf-8")),args.as_of)
    if args.private_queue:
        path=args.private_queue.resolve()
        if path.is_relative_to(ROOT):parser.error('Fila privada deve ficar fora do repositório')
        with os.fdopen(os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'w',encoding='utf-8') as f:json.dump(queue,f,ensure_ascii=False,indent=2)
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=='__main__': main()
