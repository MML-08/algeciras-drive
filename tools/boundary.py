"""Build the free-roam perimeter from OSM administrative relation 342446."""
from paths import DATA, RAW, ROOT, read_module
import json
from pathlib import Path
import requests
from shapely.ops import polygonize
source = requests.get('https://api.openstreetmap.org/api/0.6/relation/342446/full.json', timeout=60)
source.raise_for_status()
elements = source.json()['elements']
nodes = {n['id']: (round((n['lon']+5.44)*90000,1),round((36.13-n['lat'])*111000,1))
         for n in elements if n['type']=='node'}
outer = {m['ref'] for el in elements if el['type']=='relation' and el['id']==342446
         for m in el['members'] if m['role']=='outer' and m['type']=='way'}
ways = [[nodes[k] for k in e['nodes']] for e in elements if e['type']=='way' and e['id'] in outer]
shape = max(polygonize(ways), key=lambda p:p.area)
assert shape.is_valid and 85e6 < shape.area < 90e6
ring = [coord for point in list(shape.exterior.coords)[:-1] for coord in point]
(DATA/'boundary.js').write_text('// Algeciras, OSM relation 342446 (ODbL)\nexport const perimeter='+
                              json.dumps(ring,separators=(',',':'))+';\n')
print(shape.bounds,shape.area)
