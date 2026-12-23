from pathlib import Path
import importlib.util
def overlay(root):
 d=Path(__file__).resolve().parent
 upstream=d.parent/'08-和平联邦隔离候选'/'overlay.py'
 spec=importlib.util.spec_from_file_location('charter_overlay212',upstream);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
 assets=m.overlay(root);raw=(root/'metropolis17.js').read_bytes()
 if b'const urbanOldShift213=' not in raw:raw+=b'\n'+(d/'urbanFootprint213.js').read_bytes()+b'\n'
 assets['metropolis17.js']=raw;return assets
if __name__=='__main__':
 import argparse,shutil
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('destination',type=Path);a=p.parse_args()
 if a.destination.exists() or a.source.resolve()==a.destination.resolve():raise ValueError('Use a fresh review directory')
 a.destination.mkdir(parents=True)
 for f in a.source.iterdir():
  if f.is_file() and f.suffix.lower() in {'.html','.js','.py','.css'}:shutil.copy2(f,a.destination/f.name)
 for name,data in overlay(a.source).items():(a.destination/name).write_bytes(data)
