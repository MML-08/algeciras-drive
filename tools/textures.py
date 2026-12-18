"""Pack original CC0 Poly Haven textures for offline file:// use."""
from paths import DATA, RAW, ROOT, read_module
import requests,base64,json,hashlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
names=['asphalt_02','rectangular_paving','kloofendal_48d_partly_cloudy_puresky']
def fetch(name):
    title, _, channel = name.partition(':')
    files=requests.get('https://api.polyhaven.com/files/'+title,
                       headers={'User-Agent':'Algeciras Drive personal asset packer'},timeout=25).json()
    item=files['hdri']['2k']['hdr'] if 'hdri' in files else files[channel or 'Diffuse']['1k']['jpg']
    data=requests.get(item['url'],timeout=90).content
    print(name,len(data),data[:72],flush=True)
    assert hashlib.md5(data).hexdigest()==item['md5']
    return base64.b64encode(data).decode()
def pack(file, variable, sources):
    with ThreadPoolExecutor(3) as pool:
        assets = list(pool.map(fetch, sources))
    (DATA/file).write_text('// Poly Haven CC0. Sources in textures.py\nexport const ' +
                          variable + '=' + json.dumps(assets) + ';\n')

def pack_leaves():
    pack('leaves.js', 'leafAssets', [tree + ':leaves_' + channel
        for tree in ['island_tree_01','jacaranda_tree'] for channel in ['diff', 'alpha']])

if __name__ == '__main__':
    pack_leaves()
    pack('surfaces.js', 'photoAssets', names)
    pack('masonry.js', 'wallAssets', ['white_stucco', 'red_bricks_04'])
    pack('flora.js', 'plantAssets', ['palm_tree_bark', 'bark_brown_02', 'grass_ground'])
