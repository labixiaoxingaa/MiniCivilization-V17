from pathlib import Path
import re,json,hashlib
from urllib.parse import urlparse
here=Path(__file__).resolve().parent
root=next(p for p in here.parents if (p/'server.py').is_file() and (p/'index.html').is_file())
target=here/'frozen_web'
if (target/'sha256.json').exists():raise SystemExit('Snapshot already sealed; refusing to overwrite.')
target.mkdir(exist_ok=True)
html=(root/'index.html').read_bytes();src=[urlparse(x).path for x in re.findall(r'<script\s+src=[\x22\x27]([^\x22\x27]+)',html.decode('utf-8-sig'))]
files=['index.html']+list(dict.fromkeys(src)); manifest={}
for fn in files:
 p=root/fn;raw=p.read_bytes();q=target/fn;q.parent.mkdir(exist_ok=True,parents=True);q.write_bytes(raw);manifest[fn]=hashlib.sha256(raw).hexdigest()
(target/'sha256.json').write_text(json.dumps(manifest,sort_keys=True),encoding='utf-8');print('sealed',len(manifest))
