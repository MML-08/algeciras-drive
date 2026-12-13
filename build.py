import json,shapely as s,random
from shapely.ops import polygonize,linemerge
random.seed(4)
ways=json.load(open('raw.json'))
borders=[p for t,p in ways if t.get('border')]
border=max(polygonize(borders),key=lambda p:p.area)
print(border.bounds,border.area)
s.prepare(border)
def coords(pts):return [round(n,1) for pt in pts for n in pt]
roads=[];build=[];land=[];coast=[];poi={}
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
  if 'building' in t and t['building'] not in ['no','roof','carport']:
   try:height=float(t.get('building:levels',''))*3.1
   except:height=random.choice([6,7,9,10,13,16]) if poly.area>95 else random.choice([4,6,7])
   build.append([round(min(50,height),1),coords(list(poly.simplify(.65).exterior.coords)[:-1])])
  else:
   k=t.get('natural') or t.get('leisure') or t.get('landuse')
   if k in ['park','grass','garden','forest','wood','scrub','beach','water','pitch','recreation_ground','meadow']:land.append([k,coords(list(poly.simplify(1).exterior.coords)[:-1])])
print(len(roads),len(build),len(land),poi)
lines=sorted(s.get_parts(linemerge(coast)),key=lambda l:-l.length)
for l in lines[:6]:print(l.length,l.coords[0],l.coords[-1])
l=lines[0].simplify(.7)
sea=list(l.coords)
if sea[0][1]<sea[-1][1]:sea.reverse()
sea.extend([(9000,sea[-1][1]-1000),(9000,sea[0][1]+1000)])
# Keep the widened arcade roads clear, and fill unmapped residential frontages.
def pairs(p):return list(zip(p[::2],p[1::2]))
lines=[s.LineString(pairs(p)) for _,w,p in roads]
streetTree=s.STRtree(lines)
def clear(poly):
 ids=streetTree.query(poly,predicate='dwithin',distance=5.5)
 return all(lines[i].distance(poly)>roads[i][1]/2+0.6 for i in ids)
def pieces(poly):
 if poly.geom_type=='Polygon':
  if poly.area>12:yield poly
 elif hasattr(poly,'geoms'):
  for part in poly.geoms:yield from pieces(part)
blocks=[];obstacles=[]
for h,p in build:
 poly=s.make_valid(s.Polygon(pairs(p)))
 for i in streetTree.query(poly,predicate='dwithin',distance=5.5):
  poly=poly.difference(lines[i].buffer(roads[i][1]/2+.45,quad_segs=2))
 for part in pieces(poly):
  blocks.append([h,coords(list(part.simplify(.35).exterior.coords)[:-1])]);obstacles.append(part)
for k,p in land:obstacles.append(s.Polygon(pairs(p)))
obstacles.extend([s.Point(-650,-130).buffer(40),s.Point(-1755,-1030).buffer(63),s.Point(-2262,-3674).buffer(90),s.Polygon(sea).buffer(0)])
tree=s.STRtree(obstacles)
used={}
for (n,w,p),l in zip(roads,lines):
 if w!=6.6 or not n:continue
 for m in range(9,int(l.length),19):
  a=l.interpolate(m);b=l.interpolate(m+1)
  u=b.x-a.x;v=b.y-a.y
  for side in (-1,1):
   x=a.x+v*side*11;z=a.y-u*side*11
   if x>400 and z>5000:continue
   rect=s.Polygon([(x+u*i+v*j,z+v*i-u*j) for i,j in [(-8,-5),(8,-5),(8,5),(-8,5)]])
   if not clear(rect) or len(tree.query(rect,predicate='intersects')):continue
   key=int(x//20),int(z//20)
   if any(rect.intersects(q) for i in range(-1,2) for j in range(-1,2) for q in used.get((key[0]+i,key[1]+j),[])):continue
   used.setdefault(key,[]).append(rect)
   blocks.append([random.choice([4,6,7,9,10,12]),coords(list(rect.exterior.coords)[:-1])])
print(len(blocks))
open('city.js','w').write('const CITY='+json.dumps([roads,blocks,land,coords(sea)],separators=(',',':'))+';')