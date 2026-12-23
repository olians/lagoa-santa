#!/usr/bin/env python3
"""Validate the public catalogue; offline checks do not imply link availability."""
import argparse, collections, datetime, json, math, pathlib, re, sys, unicodedata
from urllib.parse import urlsplit
from qualidade import STATES, source_ok, as_of_today, parse_date, field_state
ROOT = pathlib.Path(__file__).resolve().parents[1]
TEXT_FIELDS = set('nome categoria subcategoria municipio uf precisao endereco numero bairro complemento telefone whatsapp cep email website facebook instagram capa_fonte fontes capa horario area_atendimento capa_tipo cnpj confiabilidade descricao modalidade nota_revisao_catalogo observacoes origem outros_canais palavras_chave produtos razao_social servicos situacao verificacao'.split())
BOOL_FIELDS = set('delivery domicilio presencial online espaco_infantil revisar_funcionamento revisar_unidade'.split())
EVIDENCE_FIELDS = TEXT_FIELDS | BOOL_FIELDS | {'coordenadas','horario_semana'}
PUBLIC_FIELDS = TEXT_FIELDS | BOOL_FIELDS | {'id','oculto','mesclado_em','latitude','longitude','evidencias','horario_semana','alertas_catalogo'}
ID_PATTERN = re.compile(r'[A-Za-z0-9_-]+')
CATEGORIES = json.loads((ROOT/'scripts/categorias.json').read_text(encoding="utf-8"))
def norm(s):
    return re.sub(r'[^a-z0-9]+',' ',''.join(c for c in unicodedata.normalize('NFKD',str(s or '').lower()) if not unicodedata.combining(c))).strip()
def url_ok(s): return source_ok(s)
def iso_date(s): return parse_date(s) is not None
def intervals_ok(intervals):
    if intervals is None: return True
    if not isinstance(intervals,list): return False
    last='00:00'
    for item in intervals:
        if not isinstance(item,list) or len(item)!=2: return False
        a,b=item
        if not all(isinstance(t,str) and re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d|24:00',t) for t in (a,b)): return False
        if not last<=a<b or a=='24:00': return False
        last=b
    return True
def point_ring(x,y,ring):
    inside=False
    for (a,b),(c,d) in zip(ring,ring[1:]+ring[:1]):
        if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a: inside=not inside
    return inside
def inside_boundary(x,y,boundary):
    for feature in boundary['features']:
        g=feature['geometry']
        polygons=[g['coordinates']] if g['type']=='Polygon' else g['coordinates'] if g['type']=='MultiPolygon' else []
        if any(point_ring(x,y,p[0]) and not any(point_ring(x,y,h) for h in p[1:]) for p in polygons): return True
    return False
def audit(data, boundary, exists, baseline=None):
    errors=[]; warnings=collections.defaultdict(list); counts=collections.Counter()
    def error(id,msg): errors.append(f'{id}: {msg}')
    def warn(id,kind): warnings[kind].append(id)
    if not isinstance(data,list): return ['Raiz deve ser uma lista'],{},{}
    by_id={}
    groups={k:collections.defaultdict(list) for k in ('nome','telefone','instagram','endereco','coordenadas')}
    for x in data:
        if not isinstance(x,dict): error('?','registro não é objeto'); continue
        i=x.get('id')
        if not isinstance(i,str) or not ID_PATTERN.fullmatch(i) or i in by_id: error(i if isinstance(i,str) and ID_PATTERN.fullmatch(i) else '?','ID duplicado/inválido'); continue
        by_id[i]=x
        if 'oculto' in x and type(x['oculto']) is not bool: error(i,'oculto deve ser booleano'); continue
        if x.get('oculto'):
            counts['ocultos']+=1
            if x['oculto'] is not True or set(x)-{'id','oculto','mesclado_em'}: error(i,'ficha oculta contém dados não permitidos')
            if 'mesclado_em' in x: counts['redirecionamentos']+=1
            continue
        counts['publicos']+=1
        # Reject malformed types early, before regex, hashing or rendering.
        # Keep diagnostics field-only: never emit contact values.
        if set(x)-PUBLIC_FIELDS: error(i,'campo público desconhecido')
        invalid=False
        for k in TEXT_FIELDS & x.keys():
            if k=='whatsapp' and x[k] is False: continue
            if not isinstance(x[k],str) or not x[k].strip() or re.search(r'[\x00-\x1f\x7f]',x[k]):
                error(i,'texto inválido '+k); invalid=True
        for k in BOOL_FIELDS & x.keys():
            if type(x[k]) is not bool: error(i,'modalidade/indicador não booleano '+k); invalid=True
        if 'alertas_catalogo' in x and (not isinstance(x['alertas_catalogo'],list) or not all(isinstance(v,str) and v.strip() for v in x['alertas_catalogo'])):
            error(i,'alertas de catálogo inválidos');invalid=True
        if invalid: continue
        if 'verificacao' in x and not iso_date(x['verificacao']): error(i,'data de verificação inválida')
        for k in ('nome','categoria','subcategoria','municipio','uf','precisao'):
            if not isinstance(x.get(k),str) or not x[k].strip(): error(i,'campo obrigatório '+k)
        if x.get('municipio')!='Lagoa Santa' or x.get('uf')!='MG': error(i,'município/UF inválidos')
        if x.get('subcategoria') not in CATEGORIES.get(x.get('categoria'),[]): error(i,'categoria/subcategoria incompatíveis')
        for k in ('nome','endereco','numero','bairro','complemento'):
            if k in x and (not isinstance(x[k],str) or x[k]!=x[k].strip() or re.search(r'\s{2,}',x[k])): error(i,'formatação '+k)
        for k in ('telefone','whatsapp'):
            if k in x and not (k=='whatsapp' and x[k] is False) and not re.fullmatch(r'\+55[0-9]{10,11}',x[k]): error(i,k+' inválido')
        if 'cep' in x and not re.fullmatch(r'[0-9]{5}-[0-9]{3}',str(x['cep'])): error(i,'CEP inválido')
        if 'email' in x and not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',str(x['email'])): error(i,'e-mail inválido')
        for k in ('website','facebook','instagram','capa_fonte'):
            if x.get(k) and not url_ok(x[k]): error(i,'URL inválida '+k)
        if x.get('instagram') and url_ok(x['instagram']):
            u=urlsplit(x['instagram'])
            if u.hostname not in ('www.instagram.com','instagram.com') or not re.fullmatch(r'/[a-zA-Z0-9_.]{1,30}/?',u.path) or u.path.strip('/').lower() in {'p','reels','reel','stories','explore','accounts','direct','about','tv','share'}: warn(i,'instagram_nao_perfil')
        for s in x.get('fontes','').split(' | '):
            if not url_ok(s): error(i,'URL de fonte inválida')
        if x.get('capa') and (not re.fullmatch(r'capas/[a-zA-Z0-9_.-]+\.svg',x['capa']) or not exists(x['capa'])): error(i,'capa inexistente ou inválida')
        lat,lon=x.get('latitude'),x.get('longitude')
        if lat is not None or lon is not None:
            if not all(type(n) in (int,float) and math.isfinite(n) for n in (lat,lon)) or not(-90<=lat<=90 and -180<=lon<=180): error(i,'coordenadas inválidas')
            else:
                counts['mapeados']+=1
                if not inside_boundary(lon,lat,boundary): warn(i,'fora_limite_municipal')
                groups['coordenadas'][(lat,lon)].append(i)
        for k in ('endereco','numero','bairro','cep','telefone','whatsapp','website','email','instagram','facebook','horario','horario_semana','delivery','domicilio','presencial'):
            if x.get(k): counts[k]+=1
        for k in ('nome','telefone','instagram'):
            v=x.get(k)
            if v: groups[k][norm(v)].append(i)
        if x.get('endereco') and x.get('numero'):
            addr=norm(x['endereco']).replace('avenida ','av ',1).replace('rua ','r ',1)
            groups['endereco'][(addr,norm(x['numero']),norm(x.get('complemento')))].append(i)
        if x.get('cep')=='33400-000': warn(i,'cep_generico')
        if not x.get('endereco'): warn(i,'sem_endereco')
        if not x.get('telefone'): warn(i,'sem_telefone')
        if not x.get('horario_semana'): warn(i,'sem_horario_estruturado')
        if x.get('revisar_unidade'): warn(i,'unidade_pendente')
        if x.get('revisar_funcionamento'): warn(i,'funcionamento_pendente')
        evidence=x.get('evidencias',{})
        if not isinstance(evidence,dict): error(i,'evidências devem ser objeto'); evidence={}
        if evidence: counts['com_evidencias']+=1
        for field,e in evidence.items():
            if field not in EVIDENCE_FIELDS or not isinstance(e,dict) or not isinstance(e.get('estado'),str) or e['estado'] not in STATES or not url_ok(e.get('fonte','')) or not iso_date(e.get('consultado_em')) or set(e)-{'estado','fonte','consultado_em','nota'} or ('nota' in e and not isinstance(e['nota'],str)):
                error(i,'evidência inválida '+field); continue
            counts['campos_documentados']+=1
            counts['estado_'+e['estado']]+=1
            if parse_date(e['consultado_em'])>as_of_today():warn(i,'evidencia_data_futura')
            if field_state(x,field)=='desatualizado':warn(i,'evidencia_vencida')
            has_value = (lat is not None and lon is not None) if field=='coordenadas' else (field in x and x[field] is not None and x[field]!='')
            if e['estado'] in ('confirmado','aproximado') and not has_value: error(i,'evidência afirmativa sem valor '+field)
            if e['estado']=='nao_informado' and has_value: error(i,'evidência não informada com valor '+field)
        if 'horario_semana' in x:
            h=x['horario_semana']
            if not isinstance(h,dict) or h.get('fuso')!='America/Sao_Paulo' or h.get('feriados') not in ('nao_confirmados','horario_habitual') or not isinstance(h.get('dias'),list) or len(h['dias'])!=7 or not all(intervals_ok(z) for z in h['dias']) or not isinstance(h.get('excecoes'),dict) or not all(iso_date(k) and intervals_ok(v) for k,v in h['excecoes'].items()): error(i,'horário estruturado inválido')
            if 'horario_semana' not in evidence: error(i,'horário sem evidência')
            if isinstance(evidence.get('horario_semana'),dict) and evidence['horario_semana'].get('estado')=='confirmado': counts['horarios_confirmados']+=1
    for i,x in by_id.items():
        if 'mesclado_em' not in x: continue
        if not x.get('oculto'): error(i,'redirecionamento publicado sem ocultação')
        seen={i}; target=x.get('mesclado_em')
        while isinstance(target,str) and target in by_id and target not in seen and by_id[target].get('mesclado_em'):
            seen.add(target); target=by_id[target]['mesclado_em']
        if not isinstance(target,str) or target in seen or target not in by_id or by_id[target].get('oculto'): error(i,'redirecionamento inválido/cíclico')
    if baseline is not None:
        if not isinstance(baseline,list): return errors+['Baseline deve ser uma lista'],dict(warnings),dict(counts)
        for old in baseline:
            if not isinstance(old,dict) or not isinstance(old.get('id'),str): error('baseline','registro/ID inválido'); continue
            i=old['id']; new=by_id.get(i)
            if new is None: error(i,'ID anterior removido')
            elif old.get('oculto') and new!=old:
                # A previously consolidated ID may become an opt-out tombstone.
                # No hidden record may otherwise be reactivated or rerouted.
                if not (old.get('mesclado_em') and new=={'id':i,'oculto':True}):
                    error(i,'ficha previamente oculta alterada')
                else: counts['redirecionamentos_retirados']+=1
            elif not old.get('oculto') and new.get('oculto') and not new.get('mesclado_em'):
                # Valid removal: retain a minimal tombstone, never require a redirect.
                counts['retiradas_sem_redirecionamento']+=1
                warn(i,'retirada_sem_redirecionamento')
    for k,g in groups.items():
        duplicate=[v for v in g.values() if len(v)>1]
        counts['grupos_repetidos_'+k]=len(duplicate)
        for ids in duplicate: warnings['repetido_'+k].append(ids)
    return errors,dict(warnings),dict(counts)
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--catalog',type=pathlib.Path,default=ROOT/'empresas.min.json')
    parser.add_argument('--manifest',type=pathlib.Path,help='Manifesto de caminhos para snapshot sem assets.')
    parser.add_argument('--baseline',type=pathlib.Path)
    parser.add_argument('--json',action='store_true',help='Inclui IDs públicos para revisão manual.')
    args=parser.parse_args()
    paths=set(json.loads(args.manifest.read_text(encoding="utf-8"))) if args.manifest else None
    errors,warnings,counts=audit(json.loads(args.catalog.read_text(encoding="utf-8")),json.loads((ROOT/'limites_municipais.geojson').read_text(encoding="utf-8")),lambda p:p in paths if paths is not None else (ROOT/p).is_file(),json.loads(args.baseline.read_text(encoding="utf-8")) if args.baseline else None)
    print(json.dumps({'erros':errors,'contagens':counts,'avisos':warnings if args.json else {k:len(v) for k,v in warnings.items()}},ensure_ascii=False,indent=2))
    return bool(errors)
if __name__=='__main__': sys.exit(main())
