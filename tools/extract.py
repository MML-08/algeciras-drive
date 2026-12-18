from paths import DATA, RAW, ROOT, read_module
import osmium as o, os,json
p=os.path.join(os.environ['TEMP'],'andalucia.osm.pbf')
ways=[]; ids=set()
for r in o.FileProcessor(p,o.osm.RELATION).with_filter(o.filter.TagFilter(('name','Algeciras'))):
 if r.tags.get('admin_level')=='8':
  ids.update(m.ref for m in r.members if m.type=='w');print(r.id,ids,flush=True)
for w in o.FileProcessor(p,o.osm.WAY|o.osm.NODE).with_locations('sparse_mem_array').with_filter(o.filter.EntityFilter(o.osm.WAY)):
 if not w.nodes or not w.nodes[0].location.valid():continue
 a=w.nodes[0]
 if w.id in ids or -5.57<a.lon<-5.39 and 36.03<a.lat<36.21:
  t=dict(w.tags)
  if w.id in ids:t['border']=True
  ways.append([t,[(round((n.lon+5.44)*90000,1),round((36.13-n.lat)*111000,1)) for n in w.nodes]])
json.dump(ways,open(RAW,'w'))
