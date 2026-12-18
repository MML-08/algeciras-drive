from paths import DATA, RAW, ROOT, read_module
import json,shapely as s,runpy
from shapely.ops import polygonize,linemerge

ways=json.load(open(RAW))
borders=[p for t,p in ways if t.get('border')]
border=max(polygonize(borders),key=lambda p:p.area)
print(border.bounds,border.area)
s.prepare(border)
def coords(pts):return [round(n,1) for pt in pts for n in pt]
roads=[];land=[];coast=[];poi={}
for t,p in ways:
 if len(p)<2:continue
 if t.get('natural')=='coastline':coast.append(p)
 if not s.contains_xy(border,*p[len(p)//2]):continue
 h=t.get('highway','');name=t.get('name','')
 if name in ['Plaza Alta','Parque María Cristina','Playa de Getares','Playa del Rinconcillo','Plaza de Toros de Las Palomas','Mercado de Abastos','Parque de las Acacias','Faro de Punta Carnero','Estadio Nuevo Mirador']:poi[name]=list(s.LineString(p).centroid.coords)[0]
 if h.split('_')[0] in ('primary','secondary','trunk','motorway','tertiary','residential','unclassified','living','service','road') and t.get('access') not in ('private','no') and not t.get('area')=='yes' and not t.get('service') in ('driveway','parking_aisle'):
  line=s.LineString(p).simplify(.32)
  if not border.contains(line):line=border.intersection(line)
  for l in s.get_parts(line):
   if l.geom_type!='LineString' or l.length<1:continue
   major=h in ('primary','secondary','trunk','motorway','tertiary')
   width=(9 if major else 6.6) if h!='service' else 5
   if name=='Paseo Juan Pérez Arriate':width=10
   roads.append([name or t.get('ref',''),width,coords(l.coords)])
 elif p[0]==p[-1] and len(p)>3:
  poly=s.Polygon(p)
  if poly.area<10:continue
  if 'building' not in t:
   k=t.get('natural') or t.get('leisure') or t.get('landuse')
   if k in ['park','grass','garden','forest','wood','scrub','beach','water','pitch','recreation_ground','meadow']:land.append([k,coords(list(poly.simplify(1).exterior.coords)[:-1])])
print(len(roads),len(land),poi)
lines=sorted(s.get_parts(linemerge(coast)),key=lambda l:-l.length)
for l in lines[:6]:print(l.length,l.coords[0],l.coords[-1])
l=lines[0].simplify(.7)
sea=list(l.coords)
if sea[0][1]<sea[-1][1]:sea.reverse()
sea.extend([(9000,sea[-1][1]-1000),(9000,sea[0][1]+1000)])
open(DATA/'city.js','w').write('export const CITY='+json.dumps([roads,[],land,coords(sea)],separators=(',',':'))+';')
runpy.run_path(str(ROOT/'tools'/'cadastre.py'))
runpy.run_path(str(ROOT/'tools'/'boundary.py'))
