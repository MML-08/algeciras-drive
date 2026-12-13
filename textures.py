"""Pack original CC0 Poly Haven textures for offline file:// use."""
import requests,base64,json,hashlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
names=['asphalt_02','rectangular_paving','kloofendal_48d_partly_cloudy_puresky']
def fetch(name):
    files=requests.get('https://api.polyhaven.com/files/'+name,timeout=25).json()
    item=files['hdri']['2k']['hdr'] if 'hdri' in files else files['Diffuse']['1k']['jpg']
    data=requests.get(item['url'],timeout=90).content
    print(name,len(data),data[:72],flush=True)
    assert hashlib.md5(data).hexdigest()==item['md5']
    return base64.b64encode(data).decode()
def pack(file, variable, sources):
    with ThreadPoolExecutor(3) as pool:
        assets = list(pool.map(fetch, sources))
    Path(file).write_text('// Poly Haven CC0. Sources in textures.py\nconst ' +
                          variable + '=' + json.dumps(assets) + ';\n')

if __name__ == '__main__':
    pack('surfaces.js', 'photoAssets', names)
    pack('masonry.js', 'wallAssets', ['white_stucco', 'red_bricks_04'])
    pack('flora.js', 'plantAssets', ['palm_tree_bark', 'bark_brown_02', 'grass_ground'])
