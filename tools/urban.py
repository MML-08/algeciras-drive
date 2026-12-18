"""Extract street attributes and streetscape features for the existing city grid.

Run after extract.py and build.py using the same Geofabrik download. The
centreline match keeps the output usable after small changes to OSM.
"""
from paths import DATA, RAW, ROOT, read_module
from pathlib import Path
import json
import os
import re
from collections import Counter

import osmium as osm
import shapely as geo
from shapely.ops import polygonize

def grid(node):
    return round((node.lon + 5.44)*90000,1), round((36.13 - node.lat)*111000,1)

def encode(tags):
    count = re.match(r"[1-6]", tags.get("lanes",""))
    bits = int(count[0]) if count else 0
    if tags.get("junction") == "roundabout": bits |= 8
    if tags.get("oneway") in {"yes","true","1"}: bits |= 16
    if tags.get("highway","").split("_")[0] in {"motorway", "trunk"}: bits |= 32
    if tags.get("bridge") in {"yes","viaduct"}: bits |= 64
    if tags.get("tunnel") in {"yes","building_passage"}: bits |= 128
    return bits

def feature(node):
    h = node.tags.get("highway")
    n = node.tags.get("natural")
    a = node.tags.get("amenity")
    if h == "crossing" and node.tags.get("crossing") != "unmarked":
        return "light" if node.tags.get("crossing") == "traffic_signals" else "crossing"
    if h == "traffic_signals": return "light"
    if h == "bus_stop": return "bus"
    if h in {"give_way", "stop", "street_lamp"}: return h
    if a in {"bench", "drinking_water", "waste_basket", "fuel", "fountain", "bicycle_parking"}: return a
    if n == "tree":
        description = " ".join(node.tags.get(k,"") for k in ("genus","species","leaf_type")).lower()
        return "palm" if any(p in description for p in ("palm","phoenix","washingtonia","arecaceae")) else "tree"

def build():
    roads = read_module("city.js")[0]
    ways = json.loads(RAW.read_text(encoding="utf-8"))
    border = max(polygonize([p for t,p in ways if t.get("border")]),key=lambda p:p.area)
    geo.prepare(border)
    meta, foot, rows = {}, [], []
    for t,p in ways:
        h = t.get("highway")
        if len(p)<2 or not geo.contains_xy(border,*p[len(p)//2]): continue
        if t.get("natural") == "tree_row" or t.get("barrier") == "hedge":
            rows.append([int(t.get("barrier") == "hedge"), [a for xy in geo.LineString(p).simplify(.4).coords for a in xy]])
        if h and t.get("access") not in {"no","private"}:
            path = geo.LineString(p).simplify(.32)
            if h in {"footway","pedestrian","steps","cycleway","path"} or t.get("service") == "parking_aisle":
                if t.get("footway") == "crossing" or t.get("area") == "yes": continue
                kind = {"pedestrian":1, "steps":2,"cycleway":3,"service":4, "path":5}.get(h,0)
                if path.length > 3:
                    foot.append([kind,[a for xy in path.coords for a in xy]])
                continue
            if not border.contains(path): path=border.intersection(path)
            for part in geo.get_parts(path):
                if part.geom_type=="LineString":
                    meta[tuple(a for xy in part.coords for a in xy)] = encode(t)
    info = [meta.get(tuple(p),0) for name,w,p in roads]
    matched = sum(tuple(p) in meta for _,_,p in roads)
    print("Matched", matched, "of", len(roads), "roads", sum(bool(i&8) for i in info), "roundabout ways")
    if matched < len(roads)*.96: raise ValueError("Check OSM version before replacing urban.js")
    points = {}
    file = Path(os.environ["TEMP"])/"andalucia.osm.pbf"
    for node in osm.FileProcessor(str(file),osm.osm.NODE):
        if not node.tags or not -5.57 < node.lon < -5.39 or not 36.03 < node.lat < 36.21: continue
        k = feature(node)
        if not k: continue
        x,z = grid(node)
        if geo.contains_xy(border,x,z):
            points.setdefault(k,[]).extend([x,z])
    print("Points", {k:len(v)//2 for k,v in points.items()})
    print("Paths",Counter(k for k,p in foot),"Rows",Counter(k for k,p in rows))
    data = {"ways":info,"points":points,"paths":foot,"rows":rows}
    (DATA/"urban.js").write_text("// © OpenStreetMap contributors, ODbL 1.0. See README.md.\nexport const urbanData="+
                              json.dumps(data,separators=(",",":"))+";\n",encoding="utf-8")

if __name__ == "__main__":
    build()
