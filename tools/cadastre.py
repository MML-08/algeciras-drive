"""Replace building proxies with simplified Algeciras INSPIRE BU features."""
from paths import DATA, RAW, ROOT, read_module
from collections import defaultdict, Counter
from pathlib import Path
import tempfile, zipfile, json
from xml.etree import ElementTree as ET
import requests
import shapely as geo
from pyproj import Transformer

URL = ('https://www.catastro.hacienda.gob.es/INSPIRE/Buildings/11/'
       '11004-ALGECIRAS/A.ES.SDGC.BU.11004.zip')
source = Path(tempfile.gettempdir()) / 'algeciras-bu.zip'
if not source.exists():
    response = requests.get(URL, timeout=90)
    response.raise_for_status()
    source.write_bytes(response.content)
archive = zipfile.ZipFile(source)
transform = Transformer.from_crs(25830, 4326, always_xy=True)
city = DATA/'city.js'
roads, _, areas, coast = read_module('city.js')
streets = [geo.LineString(list(zip(p[::2],p[1::2]))) for _,w,p in roads]
tree = geo.STRtree(streets)
buffers = [line.buffer(w/2+.45,quad_segs=2) for line,(_,w,_) in zip(streets,roads)]

def records(kind):
    path = next(n for n in archive.namelist() if n.endswith('.'+kind+'.gml'))
    for event,elem in ET.iterparse(archive.open(path)):
        if elem.tag.endswith('}featureMember'):
            key = elem.findtext('.//{*}localId').split('_')[0]
            yield key,elem
            elem.clear()

uses = {}
for key,elem in records('building'):
    use = elem.findtext('.//{*}currentUse','')
    date = elem.findtext('.//{*}beginning','')
    uses[key] = (use.split('_')[-1], int(date[:4]) if date[:4].isdigit() else 0)

def outline(text):
    xy = list(map(float,text.split()))
    lon,lat = transform.transform(xy[::2],xy[1::2])
    return [((x+5.44)*90000,(36.13-y)*111000) for x,y in zip(lon,lat)]

groups = defaultdict(list)
for key,elem in records('buildingpart'):
    floors = int(elem.findtext('.//{*}numberOfFloorsAboveGround') or 0)
    if not 1<=floors<=24:continue
    for patch in elem.findall('.//{*}PolygonPatch'):
        rings=[outline(e.text) for e in patch.findall('.//{*}posList')]
        if not rings:continue
        p=geo.Polygon(rings[0],rings[1:])
        if p.area>3:groups[key].append((floors,p if p.is_valid else p.buffer(0)))

# Landmarks with bespoke models are kept clear of generic extrusions.
sites=[(-499.5,111.5,20),(-702,-98,13),(-597,-111,4),(-1755,-1031,53),
       (-2262,-3674,70),(1220,5862,10),(-754,-1000,34)]
special=geo.union_all([geo.Point(x,y).buffer(r) for x,y,r in sites])
geo.prepare(special)
out=[]
def emit(poly,levels,style):
    if poly.geom_type!='Polygon':
        for q in getattr(poly,'geoms',[]):emit(q,levels,style)
        return
    if poly.area<14:return
    q=poly.simplify(.54)
    if special.contains(q.representative_point()):return
    coords=[round(v,1) for xy in list(q.exterior.coords)[:-1] for v in xy]
    if len(coords)<6:return
    height=levels*3.05+.6
    if style==3:height=max(6,height)
    out.append([round(height,1),coords,style])

for key,parts in groups.items():
    use,year=uses.get(key,('',0))
    style=3 if use in ('industrial','agriculture') else 2 if use=='retail' else 1 if 0<year<1955 else 0
    weights=Counter()
    for floors,poly in parts:weights[floors]+=poly.area
    total=sum(weights.values())
    # Keep stepped rooflines for larger blocks, merge minor projections.
    cumulative=0
    for main in sorted(weights):
        cumulative+=weights[main]
        if cumulative>=total*.69:break
    by_height=defaultdict(list)
    for floors,poly in parts:
        height=floors if total>480 and weights[floors]>60 and abs(floors-main)>=2 else main
        by_height[height].append(poly)
    for n,polys in by_height.items():
        p=geo.union_all(polys)
        ids=tree.query(p,predicate='dwithin',distance=5.1)
        if len(ids):p=p.difference(geo.union_all([buffers[i] for i in ids]))
        emit(p,n,style)

print(len(groups),'references,',len(out),'volumes',Counter(t for h,p,t in out))
city.write_text('export const CITY='+json.dumps([roads,out,areas,coast],separators=(',',':'))+';')
