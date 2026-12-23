"""Make a lightweight, decorative map preview from the portal's existing cartography.
No remote imagery, names or fictional places are introduced."""
from pathlib import Path
import json
import math

ROOT=Path(__file__).resolve().parents[1]
W,H=640,400
LON,LAT=-43.8944,-19.6367
SCALE=W/.037
COS=math.cos(math.radians(LAT))

def project(point):
    lon,lat=point
    return round(W/2+(lon-LON)*SCALE*COS,1),round(H/2-(lat-LAT)*SCALE,1)

def relevant(points):
    return points and min(p[0] for p in points)<W+20 and max(p[0] for p in points)>-20 and min(p[1] for p in points)<H+20 and max(p[1] for p in points)>-20

def path(coords,closed=False):
    pts=[project(p) for p in coords]
    if not relevant(pts):return ""
    # Remove consecutive subpixel vertices at preview resolution.
    filtered=[pts[0]]
    for pt in pts[1:]:
        if math.dist(pt,filtered[-1])>=1.0:filtered.append(pt)
    if filtered[-1]!=pts[-1]:filtered.append(pts[-1])
    if len(filtered)<(3 if closed else 2):return ""
    return "M"+" ".join(f"{x:g},{y:g}" for x,y in filtered)+("Z" if closed else "")

def load(name):
    return json.loads((ROOT/name).read_text(encoding="utf-8"))

def main():
    land=load("paisagem.json")
    roads=load("vias.geojson")["features"]
    water="".join(path(r,True) for poly in land["water"] for r in poly)
    primary="".join(path(coords) for f in roads if f["properties"].get("eixo") for coords in f["geometry"]["coordinates"])
    local="".join(path(coords) for f in roads if not f["properties"].get("eixo") for coords in f["geometry"]["coordinates"] if len(coords)>=4)
    for name,bg,road,major,lake in [
        ("clara","#f1f5f9","#cbd5e1","#d49e74","#b6d9ef"),
        ("escura","#111c31","#334155","#a56a40","#234964")
    ]:
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><path fill="{bg}" d="M0 0H{W}V{H}H0Z"/><path fill="{lake}" d="{water}"/><path fill="none" stroke="{road}" stroke-width=".9" stroke-linecap="round" d="{local}"/><path fill="none" stroke="{major}" stroke-width="1.4" stroke-linecap="round" d="{primary}"/></svg>\n'
        (ROOT/"marca"/f"mapa-previa-{name}.svg").write_bytes(svg.encode("utf-8"))
if __name__=="__main__":main()
