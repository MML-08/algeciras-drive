"""Make the offline distant terrain mesh and the local colour reference.

Requires numpy, scipy, Pillow and requests. The municipality and driving
surface are unchanged. Coordinates are expressed in the city.js grid.
"""
from paths import DATA, RAW, ROOT, read_module
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import base64
import gzip
import io
import tempfile
import zlib

import numpy as np
from PIL import Image
import requests
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import Delaunay

cache = Path(tempfile.gettempdir())
atlas_cache = cache / "algeciras_pnoa"
atlas_cache.mkdir(exist_ok=True)


def fetch(url, path):
    if not path.exists():
        r = requests.get(url, timeout=100)
        r.raise_for_status()
        Image.open(io.BytesIO(r.content)).verify()
        path.write_bytes(r.content)
    return path


def local_colour():
    # Match the 6 m nodes in the local driving grid. The colour raster is
    # resampled separately, so the photographic pixels never affect collision.
    n = 2 ** 14
    u = ((np.arange(-10560,2521,6)/90000-5.44+180)/360)*n
    v = (1-np.arcsinh(np.tan(np.radians(36.13-np.arange(-5640,9481,6)/111000)))/np.pi)*n/2
    x0,z0 = int(u[0]),int(v[0])
    x1,z1 = int(u[-1]),int(v[-1])
    photo = Image.new("RGB", ((x1-x0+1)*256,(z1-z0+1)*256))

    def download(pair):
        x,z = pair
        url = ("https://www.ign.es/wmts/pnoa-ma?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&"
               "LAYER=OI.OrthoimageCoverage&STYLE=default&TILEMATRIXSET=GoogleMapsCompatible&"
               f"TILEMATRIX=14&TILEROW={z}&TILECOL={x}&FORMAT=image/jpeg")
        file = fetch(url,atlas_cache/f"14-{x}-{z}.jpg")
        with Image.open(file) as im:
            return im.convert("RGB"), ((x-x0)*256,(z-z0)*256)

    with ThreadPoolExecutor(4) as threads:
        for image,origin in threads.map(download,((x,z) for x in range(x0,x1+1) for z in range(z0,z1+1))):
            photo.paste(image,origin)
    X,Z = np.meshgrid((u-x0)*256-.5,(v-z0)*256-.5)
    pixels = np.asarray(photo)
    rgb = np.stack([map_coordinates(pixels[:,:,i],[Z,X],order=1,mode="nearest") for i in range(3)],axis=-1)
    stream = io.BytesIO()
    Image.fromarray(rgb).save(stream,format="JPEG",quality=81,optimize=True)
    print("Local colours",rgb.shape,stream.tell(),flush=True)
    return base64.b64encode(stream.getvalue()).decode()


def geocell(lat):
    name = f"Copernicus_DSM_COG_10_N{lat}_00_W006_00_DEM"
    file = fetch(f"https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif",
                 cache/f"algeciras_30m_{lat}.tif")
    with Image.open(file) as im:
        assert im.size == (3600,3600) and im.tag_v2[33922][3:5] == (-6.,float(lat+1))
        return np.asarray(im,dtype=np.float32)


def relief():
    # Pixels are point samples at one arc-second. The narrow ridge on the
    # eastern shore gets a denser set of candidate points than the far sierras.
    top,left = 1812,150
    source = np.vstack([geocell(36),geocell(35)])[top:5052,left:3450].copy()
    # The GLO-30 raster smooths this very narrow limestone ridge to 370 m.
    # SRTM resolves the north face and both peaks. Cross-fade at the foot,
    # retaining the shoreline mask and the GLO-30 heights everywhere else.
    skadi = cache/"algeciras-rock.hgt.gz"
    if not skadi.exists():
        url="https://s3.amazonaws.com/elevation-tiles-prod/skadi/N36/N36W006.hgt.gz"
        r=requests.get(url,timeout=60)
        r.raise_for_status()
        skadi.write_bytes(r.content)
    hgt=np.frombuffer(gzip.decompress(skadi.read_bytes()),dtype=">i2").reshape(3601,3601)
    rock = source[3064-top:3217-top,2286-left:2426-left]
    rock[:] = np.maximum(rock,hgt[3064:3217,2286:2426] * np.clip((rock-8)/42,0,1))
    water = source<=.01
    source = np.where(water,-3.,np.maximum(1.,gaussian_filter(source,.55)))
    # Calibrate the peak to the published elevation at O'Hara's Battery.
    ridge=source[3064-top:3217-top,2286-left:2426-left]
    ridge[:] += (426.-ridge.max()) * np.clip((ridge-90)/(ridge.max()-90),0,1)
    x = (np.arange(source.shape[1])+left-2016)*25.
    z = (np.arange(source.shape[0])+top-3132)*(111000/3600)
    # Include the IGN shoreline and embankments when *choosing* the triangles.
    # A vertex-only substitution at runtime can miss a whole flat port apron.
    data = (DATA/"heights.js").read_text(encoding="utf-8").split('"')[1]
    samples = np.frombuffer(zlib.decompress(base64.b64decode(data)),dtype="<i2")
    dem = np.cumsum(samples.reshape(2521,2181),axis=1,dtype=np.int32)*.05
    c = np.where((x>-10560)&(x<2520))[0]
    r = np.where((z>-5640)&(z<9480))[0]
    U,V = np.meshgrid(x[c],z[r])
    edge = np.minimum.reduce([U+10560,2520-U,V+5640,9480-V])
    blend=np.clip(edge/320,0,1)
    local = map_coordinates(dem,[(V+5640)/6,(U+10560)/6],order=1)
    local[local<0]=-6
    source[np.ix_(r,c)] += (local-source[np.ix_(r,c)])*blend
    # Interpolate against more than a million heights. Split each triangle at
    # its worst vertical error, weighting nearby slopes and the Rock more.
    rows,cols = np.mgrid[0:len(z):3,0:len(x):3].reshape(2,-1)
    local = np.where((z[:,None]>-3300)&(z[:,None]<2550)&(x[None,:]>6750)&(x[None,:]<10250))
    sample = np.unique(np.r_[rows*len(x)+cols,local[0]*len(x)+local[1]])
    ij = np.unravel_index(sample,source.shape)
    points = np.column_stack((x[ij[1]],z[ij[0]]))
    heights = source[ij]
    far = np.hypot(points[:,0]+1600,points[:,1]-1700)
    weight = 1/(1+(far/7700)**1.35)
    weight[(points[:,0]>6750)&(points[:,0]<10250)&(abs(points[:,1])<3300)] *= 4
    weight[heights<0] *= 1.65
    weight[(np.abs(points[:,0])<1900)&(np.abs(points[:,1])<2600)&(heights<7)]*=4
    grid = (ij[0]%42==0)&(ij[1]%42==0)
    boundary = ((ij[0]==0)|(ij[0]==len(z)-3)) & (ij[1]%42==0)
    boundary |= ((ij[1]==0)|(ij[1]==len(x)-3)) & (ij[0]%42==0)
    selected = np.flatnonzero(grid | boundary)
    chosen = np.zeros(len(sample),bool)
    chosen[selected] = True
    tiers=[]
    for limit in [12200,28500]:
        while True:
            mesh = Delaunay(points[selected])
            if len(selected)>=limit: break
            owners = mesh.find_simplex(points)
            errors = np.zeros(len(sample))
            for start in range(0,len(sample),90000):
                k = slice(start,start+90000)
                tri = owners[k]
                T = mesh.transform[tri]
                b = np.einsum("ijk,ik->ij",T[:,:2],points[k]-T[:,2])
                v = heights[selected[mesh.simplices[tri]]]
                height = v[:,2]+np.einsum("ij,ij->i",b,v[:,:2]-v[:,2:])
                errors[k] = np.abs(heights[k]-height)*weight[k]
            errors[(owners<0)|chosen] = -1
            worst = np.zeros(len(mesh.simplices))
            np.maximum.at(worst,owners,errors)
            candidates = np.flatnonzero((errors>1.3)&(errors==worst[owners]))
            if not len(candidates): break
            # One split per face, even when several shoreline errors tie.
            _,at = np.unique(owners[candidates],return_index=True)
            nxt = candidates[at]
            count = limit-len(selected)
            if len(nxt)>count:
                nxt=nxt[np.argpartition(-errors[nxt],count)[:count]]
            selected=np.r_[selected,nxt]
            chosen[nxt]=True
        indices = mesh.simplices
        indices = indices[np.max(heights[selected[indices]],axis=1)>0]
        tiers.append(indices.astype("<u2"))
        print("Scenery",len(selected),"vertices",len(indices),"land triangles",flush=True)
    row,col = ij[0][selected]+top,ij[1][selected]+left
    samples = np.stack([col,row,np.maximum(0,np.rint((heights[selected]+5)*5))],axis=1).astype("<u2")
    header = np.array([len(samples),len(tiers[0]),len(tiers[1])],dtype="<u4")
    packed = header.tobytes()+samples.tobytes()+b"".join(t.tobytes() for t in tiers)
    peak = heights[selected[(col>2286)&(col<2426)&(np.abs(row-3132)<103)]].max()
    print("Peak",peak,"m",flush=True)
    assert 423 < peak < 427
    return base64.b64encode(zlib.compress(packed,9)).decode()


if __name__=="__main__":
    colour=local_colour()
    surface=relief()
    output=DATA/"landform.js"
    output.write_text("// Adapted Copernicus GLO-30, SRTM via Mapzen and PNOA (IGN). Credits in README.md.\n"
                      f'export const bayData="{surface}";\nexport const localPhoto="{colour}";\n',encoding="utf-8")
    print(output,output.stat().st_size,"bytes")
