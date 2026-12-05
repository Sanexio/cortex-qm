#!/usr/bin/env python3
"""Rebuild reviewed Cortex SVG icons (ICONQR1); no network/generative model."""
import io,json,pathlib,subprocess
import cairosvg
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[1]
config=json.loads((ROOT/'brand/icons.json').read_text())
def png(svg,size):return cairosvg.svg2png(url=str(svg),output_width=size,output_height=size)
for group in config['groups']:
 folder=ROOT/group['directory'];folder.mkdir(parents=True,exist_ok=True)
 for mode in ('light','dark'):
  svg=ROOT/'brand'/(group['symbol']+'-'+mode+'.svg')
  iconset=folder/('Cortex-'+mode+'.iconset');iconset.mkdir(exist_ok=True)
  for size in (16,32,128,256,512):
   for scale in (1,2):
    (iconset/('icon_%dx%d%s.png'%(size,size,'@2x' if scale==2 else ''))).write_bytes(png(svg,size*scale))
  subprocess.run(['iconutil','-c','icns',str(iconset),'-o',str(folder/('icon.icns' if mode=='light' else 'icon-dark.icns'))],stdin=subprocess.DEVNULL,check=True)
  image=Image.open(io.BytesIO(png(svg,1024)))
  image.save(folder/('icon.ico' if mode=='light' else 'icon-dark.ico'),sizes=[(16,16),(32,32),(48,48),(64,64),(128,128),(256,256)])
  (folder/('icon.png' if mode=='light' else 'icon-dark.png')).write_bytes(png(svg,1024))
 for rel,size in group['pngs'].items():
  dest=folder/rel;dest.parent.mkdir(parents=True,exist_ok=True)
  dest.write_bytes(png(ROOT/'brand'/(group['symbol']+'-light.svg'),size))
 if group.get('icns_name'):
  (folder/group['icns_name']).write_bytes((folder/'icon.icns').read_bytes())
print('Icons generated from brand SVGs. Run tools/icon_abnahme.py on the finished bundle.')
