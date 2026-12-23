#!/usr/bin/env python3
"""Validate the public catalogue; offline checks do not imply link availability."""
import argparse, collections, datetime, json, math, pathlib, re, sys, unicodedata
from urllib.parse import urlsplit
ROOT = pathlib.Path(__file__).resolve().parents[1]
STATES = {'confirmado','aproximado','pendente','desatualizado','nao_informado'}
CATEGORIES = json.loads((ROOT/'scripts/categorias.json').read_text())
def norm(s):
    return re.sub(r'[^a-z0-9]+',' ',''.join(c for c in unicodedata.normalize('NFKD',str(s or '').lower()) if not unicodedata.combining(c))).strip()
def url_ok(s):
    if not isinstance(s,str):return False
    try:
        u=urlsplit(s)
        return isinstance(s,str) and u.scheme in ('http','https') and bool(u.hostname and '.' in u.hostname) and not u.username and not u.password and not re.search(r'[\s\\\x00-\x1f\x7f]',s) and (u.port is None or 1<=u.port<=65535)
    except (ValueError,TypeError): return False
def iso_date(s):
    try: return datetime.date.fromisoformat(s).isoformat()==s
    except (ValueError,TypeError): return False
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
        if not isinstance(i,str) or not i.strip() or i in by_id: error(i,'ID duplicado/inválido'); continue
        by_id[i]=x
        if x.get('oculto'):
            counts['ocultos']+=1
            if x['oculto'] is not True or set(x)-{'id','oculto','mesclado_em'}: error(i,'ficha oculta contém dados não permitidos')
            if 'mesclado_em' in x: counts['redirecionamentos']+=1
            continue
        counts['publicos']+=1
        for k in ('nome','categoria','subcategoria','municipio','uf','precisao'):
            if not isinstance(x.get(k),str) or not x[k].strip(): error(i,'campo obrigatório '+k)
        if x.get('municipio')!='Lagoa Santa' or x.get('uf')!='MG': error(i,'município/UF inválidos')
        if x.get('subcategoria') not in CATEGORIES.get(x.get('categoria'),[]): error(i,'categoria/subcategoria incompatíveis')
        for k in ('nome','endereco','numero','bairro','complemento'):
            if k in x and (not isinstance(x[k],str) or x[k]!=x[k].strip() or re.search(r'\s{2,}',x[k])): error(i,'formatação '+k)
        for k in ('telefone','whatsapp'):
            if k in x and not re.fullmatch(r'\+55\d{10,11}',str(x[k])): error(i,k+' inválido')
        if 'cep' in x and not re.fullmatch(r'\d{5}-\d{3}',str(x['cep'])): error(i,'CEP inválido')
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
        for k in ('delivery','domicilio','presencial'):
            if k in x and type(x[k]) is not bool: error(i,'modalidade não booleana '+k)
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
            if not isinstance(e,dict) or e.get('estado') not in STATES or not url_ok(e.get('fonte','')) or not iso_date(e.get('consultado_em')): error(i,'evidência inválida '+field); continue
            counts['campos_documentados']+=1
            counts['estado_'+e['estado']]+=1
            if e['estado']=='confirmado' and (field not in x or x[field] is None or x[field]=='') and field!='coordenadas': error(i,'campo confirmado sem valor '+field)
            if e['estado']=='confirmado' and field=='coordenadas' and (lat is None or lon is None): error(i,'coordenada confirmada ausente')
        if 'horario_semana' in x:
            h=x['horario_semana']
            if not isinstance(h,dict) or h.get('fuso')!='America/Sao_Paulo' or h.get('feriados') not in ('nao_confirmados','horario_habitual') or not isinstance(h.get('dias'),list) or len(h['dias'])!=7 or not all(intervals_ok(z) for z in h['dias']) or not isinstance(h.get('excecoes'),dict) or not all(iso_date(k) and intervals_ok(v) for k,v in h['excecoes'].items()): error(i,'horário estruturado inválido')
            if 'horario_semana' not in evidence: error(i,'horário sem evidência')
            if evidence.get('horario_semana',{}).get('estado')=='confirmado': counts['horarios_confirmados']+=1
    for i,x in by_id.items():
        if 'mesclado_em' not in x: continue
        if not x.get('oculto'): error(i,'redirecionamento publicado sem ocultação')
        seen={i}; target=x.get('mesclado_em')
        while isinstance(target,str) and target in by_id and target not in seen and by_id[target].get('mesclado_em'):
            seen.add(target); target=by_id[target]['mesclado_em']
        if not isinstance(target,str) or target in seen or target not in by_id or by_id[target].get('oculto'): error(i,'redirecionamento inválido/cíclico')
    if baseline is not None:
        for old in baseline:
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
    paths=set(json.loads(args.manifest.read_text())) if args.manifest else None
    errors,warnings,counts=audit(json.loads(args.catalog.read_text()),json.loads((ROOT/'limites_municipais.geojson').read_text()),lambda p:p in paths if paths is not None else (ROOT/p).is_file(),json.loads(args.baseline.read_text()) if args.baseline else None)
    print(json.dumps({'erros':errors,'contagens':counts,'avisos':warnings if args.json else {k:len(v) for k,v in warnings.items()}},ensure_ascii=False,indent=2))
    return bool(errors)
if __name__=='__main__': sys.exit(main())
