from pathlib import Path
def overlay(root):
 d=Path(__file__).resolve().parent
 pol=(root/'politicalAccession25.js').read_bytes()
 if b'const charterMunicipalSovereign212=' not in pol:pol+=b'\n'+(d/'charterUnion212.js').read_bytes()+b'\n'
 evo=(root/'evolution14.js').read_bytes()
 old=b'politicalSovereign25(q)';new=b'(typeof charterBase212==="function"?charterBase212(q):politicalSovereign25(q))'
 if new not in evo:
  if evo.count(old)!=2:raise ValueError('evolution14 municipal-finance anchor mismatch')
  evo=evo.replace(old,new)
 return {'politicalAccession25.js':pol,'evolution14.js':evo}
if __name__=='__main__':
 import argparse,shutil
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('destination',type=Path);a=p.parse_args()
 if a.source.resolve()==a.destination.resolve() or a.destination.exists():raise ValueError('Use a fresh destination, not the source or another candidate')
 a.destination.mkdir(parents=True)
 for f in a.source.iterdir():
  if f.is_file() and f.suffix.lower() in {'.js','.html','.css','.py'}:shutil.copy2(f,a.destination/f.name)
 for k,v in overlay(a.source).items():(a.destination/k).write_bytes(v)
