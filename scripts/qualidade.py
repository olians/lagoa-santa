"""Field evidence policy mirrored in catalogo.js and checked by parity tests.
A source consultation documents a field, not live operation or certification.
"""
import datetime, math
from zoneinfo import ZoneInfo
from urllib.parse import urlsplit
import re
STATES = {'confirmado','aproximado','pendente','desatualizado','nao_informado'}
FAST_FIELDS = {'telefone','whatsapp','horario_semana','horario','email','delivery','domicilio','website','online','presencial','espaco_infantil','instagram','facebook','servicos','produtos'}
def as_of_today():
    return datetime.datetime.now(ZoneInfo('America/Sao_Paulo')).date()
def revision_days(field):
    return 90 if field in FAST_FIELDS else 365
def parse_date(value):
    try:
        d=datetime.date.fromisoformat(value)
        return d if d.isoformat()==value else None
    except (TypeError,ValueError): return None
def source_ok(value):
    if not isinstance(value,str) or re.search(r'[\s\\\x00-\x1f\x7f]',value):return False
    try:
        u=urlsplit(value)
        return u.scheme in ('http','https') and bool(u.hostname and '.' in u.hostname) and not u.username and not u.password and (u.port is None or 1<=u.port<=65535)
    except (TypeError,ValueError):return False
def point_ok(d):
    a,b=d.get('latitude'),d.get('longitude')
    return all(type(v) in (int,float) and math.isfinite(v) for v in (a,b)) and abs(a)<=90 and abs(b)<=180
def field_value(d,field):
    if field=='coordenadas':return True if point_ok(d) else None
    if field=='horario_semana':return d.get(field)
    return d.get(field)
def field_state(d,field,as_of=None):
    as_of=as_of or as_of_today()
    value=field_value(d,field)
    has_value=value is not None and value!=''
    e=d.get('evidencias')
    e=e.get(field) if isinstance(e,dict) else None
    fallback='aproximado' if field=='coordenadas' and has_value else 'pendente' if has_value else 'nao_informado'
    if not isinstance(e,dict) or not isinstance(e.get('estado'),str) or e['estado'] not in STATES:return fallback
    state=e['estado']
    if state in ('confirmado','aproximado'):
        if not has_value:return 'nao_informado'
        consulted=parse_date(e.get('consultado_em'))
        if not source_ok(e.get('fonte')) or not consulted or consulted>as_of:return 'pendente'
        if (as_of-consulted).days>revision_days(field):return 'desatualizado'
    if state=='nao_informado' and has_value:return 'pendente'
    return state
