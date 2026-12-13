"""Build the offline driving surface from IGN Terrain-RGB and OSM."""
import io,json,math,tempfile,base64
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
import numpy as np
from scipy.ndimage import map_coordinates,gaussian_filter,distance_transform_edt
import requests
cache=Path(tempfile.gettempdir())/'algeciras_ign'
cache.mkdir(exist_ok=True)
roads,buildings,areas,sea=json.loads(Path('city.js').read_text()[11:-1])
step=6
xs=np.arange(-10560,2521,step)
zs=np.arange(-5640,9481,step)
px=((xs/90000-5.44+180)/360)*16384
py=(1-np.arcsinh(np.tan(np.radians(36.13-zs/111000)))/np.pi)*8192
left,top=int(px[0]),int(py[0])
def tile(xy):
 x,y=xy
 f=cache/f'{x}-{y}.png'
 if not f.exists():
  r=requests.get(f'https://xyz-mdt.idee.es/1.0.0/raster-dem/14/{x}/{y}.png',timeout=25)
  r.raise_for_status()
  f.write_bytes(r.content)
 rgb=np.array(Image.open(f),dtype=np.int32)
 return ((rgb[:,:,0]*65536+rgb[:,:,1]*256+rgb[:,:,2])-100000).astype('f')*.1
cols=int(px[-1])-left+1
tiles=[(x,y) for y in range(top,int(py[-1])+1) for x in range(left,left+cols)]
with ThreadPoolExecutor(4) as pool:
 data=list(pool.map(tile,tiles))
dem=np.block([data[i:i+cols] for i in range(0,len(data),cols)])
print(len(tiles),dem.shape,dem.min(),dem.max())
z,x=np.meshgrid((py-top)*512-.5,(px-left)*512-.5,indexing='ij')
raw=map_coordinates(dem,[z,x],order=1)
def mask():
 return Image.new('L',(len(xs),len(zs)))
def points(p):
 return [((a-xs[0])/step,(b-zs[0])/step) for a,b in zip(p[::2],p[1::2])]
water=mask()
ImageDraw.Draw(water).polygon(points(sea),fill=1)
streets=mask()
draw=ImageDraw.Draw(streets)
for n,w,p in roads:draw.line(points(p),fill=1,width=2)
wet=np.array(water,dtype=bool)
dist=distance_transform_edt(np.asarray(streets)==0)*step
# Ignore offshore zeroes when smoothing coastal roads.
valid=(~wet).astype('f')
def smooth(a,sigma):
 return gaussian_filter(a*valid,sigma)/np.maximum(.00001,gaussian_filter(valid,sigma))
h=smooth(raw,1.65)
def sample(X,Z):
 i,j=round((Z-zs[0])/step),round((X-xs[0])/step)
 return round(float(raw[i,j]),1),round(float(h[i,j]),1)
for X,Z in [(-660,-1050),(-626,-152),(-808,-490),(-1850,-940),(-2300,-3610),(-2600,100),(-440,3635),(1170,5710)]:print(X,Z,sample(X,Z))
print('range',h[dist<5].min(),h[dist<5].max())

# Sample each centerline densely and reduce crossfall on hillsides. Crossing
# streets contribute to a common elevation field, including at tile edges.
from scipy.ndimage import gaussian_filter1d
centers=[]
samples=np.zeros_like(h)
weights=np.zeros_like(h)
for name,width,p in roads:
 pts=np.array(p).reshape(-1,2)
 lengths=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
 t=np.linspace(0,lengths[-1],max(2,math.ceil(lengths[-1]/2)+1))
 xx=(np.interp(t,lengths,pts[:,0])-xs[0])/step
 zz=(np.interp(t,lengths,pts[:,1])-zs[0])/step
 centers.append(np.column_stack((zz,xx)))
 level=map_coordinates(h,[zz,xx],order=1)
 level=gaussian_filter1d(level,3,mode='nearest')
 # Spread each profile across its lane perpendicular to travel.
 dx,dz=np.gradient(xx),np.gradient(zz)
 length=np.maximum(.001,np.hypot(dx,dz))
 for offset in (-1.25,-.65,0,.65,1.25):
  u=xx+offset*dz/length
  v=zz-offset*dx/length
  weight=(width/6)**2/(1+abs(offset))
  for x0 in [np.floor(u).astype(int),np.ceil(u).astype(int)]:
   for z0 in [np.floor(v).astype(int),np.ceil(v).astype(int)]:
    w=weight*(1-abs(x0-u))*(1-abs(z0-v))
    np.add.at(samples,(z0,x0),level*w)
    np.add.at(weights,(z0,x0),w)
blur=gaussian_filter(weights,1.05)
h=(gaussian_filter(samples,1.05)+h*.018)/(blur+.018)
# Suppress sharp embankment artifacts, leaving mountain slopes away from streets.
for _ in range(7):
 correction=np.zeros_like(h)
 for axis in (0,1):
  delta=np.roll(h,-1,axis)-h
  excess=(delta-np.clip(delta,-1.23,1.23))*.23
  correction+=excess-np.roll(excess,1,axis)
 h+=correction*np.clip(2-dist/12,0,1)
# Reproject the smoothed profile across the final road bed. Embankment
# corrections above can otherwise tilt narrow roads on steep headlands.
from scipy.spatial import cKDTree
centers=np.concatenate(centers)
heights=map_coordinates(h,centers.T,order=1)
tree=cKDTree(centers)
nodes=np.column_stack(np.where(dist<=24))
for start in range(0,len(nodes),30000):
 block=nodes[start:start+30000]
 d,indices=tree.query(block,k=16)
 weights=np.exp(-(d*d-d[:,:1]**2)/1.35)
 target=np.sum(heights[indices]*weights,axis=1)/weights.sum(axis=1)
 zz,xx=block.T
 h[zz,xx]+=(target-h[zz,xx])*np.clip((2.65-d[:,0])/1.35,0,1)
h=np.maximum(h,.45)
h[wet&(dist>10)]=-1
# Keep full resolution around roads. Coarser samples are sufficient for distant hills.
h=np.round(h*20).astype('<i2')
far=(dist>480)&(~wet)
h[far]=(h[far]//40)*40
import zlib
delta=np.diff(h,axis=1,prepend=np.zeros((len(zs),1),dtype='<i2'))
packed=base64.b64encode(zlib.compress(delta.tobytes(),9)).decode()
print(h.shape,len(packed))
Path('heights.js').write_text(f'// Adapted IGN MDT, CC BY 4.0. See README.md.\nconst reliefData="{packed}";\n')
