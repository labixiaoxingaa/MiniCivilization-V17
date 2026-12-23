from pathlib import Path
import importlib.util,shutil
D=Path(__file__).resolve().parent;A=D.parent
def verified():
 p=A/'10-自然治理与空间复核'/'verify.py';spec=importlib.util.spec_from_file_location('governance_check',p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
 base,a=m.assets();assert base=='G','Use the signed G base, not the default game';return a
def overlay(a):
 a=dict(a)
 n='metropolis17.js'
 if b'const laborNativeReady214=' not in a[n]:a[n]+=b'\n'+(D/'laborMobility214.js').read_bytes()+b'\n'
 return a
if __name__=='__main__':
 import argparse
 p=argparse.ArgumentParser();p.add_argument('destination',type=Path);arg=p.parse_args();dest=arg.destination
 if dest.exists():raise ValueError('Refusing to overwrite an existing directory')
 dest.mkdir(parents=True)
 for name,data in overlay(verified()).items():(dest/name).write_bytes(data)
 shutil.copy2(A.parent/'server.py',dest/'server.py')
