"""Materialize an explicit review copy, never write into the source game."""
from pathlib import Path
import argparse,shutil
from overlay import materialize
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--source',type=Path,required=True);ap.add_argument('--dest',type=Path,required=True)
 a=ap.parse_args();s=a.source.resolve();d=a.dest.resolve()
 if not (s/'index.html').is_file() or s==d or (d.exists() and any(d.iterdir())):ap.error('Choose a game source and a new/empty distinct destination.')
 materialize(s,d)
 for name in ['server.py']:
  if (s/name).is_file():shutil.copy2(s/name,d/name)
 print('Prepared review copy:',d)
