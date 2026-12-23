"""One frozen unmodified checkpoint; compare the next purchasing round with the exact original balances/routes/inventories. No world steps, no intervention in the game."""
from pathlib import Path
import sys, json,threading,tempfile,gzip,hashlib,re
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent;ROOT=D.parents[1];sys.path.insert(0,str(ROOT));import server
class Quiet(server.Handler):
 def log_message(self,*a):pass
p=next((D.parent/'万人自然阶梯').rglob('最近世界.json.gz'))
pinned=D/'审计取样世界.json.gz'
raw=pinned.read_bytes() if pinned.is_file() else p.read_bytes()
if not pinned.exists():pinned.write_bytes(raw)
data=gzip.decompress(raw);world=json.loads(data)['world'];short=json.dumps(world,ensure_ascii=False,separators=(',',':')).encode()
# Preserve script order/individual script scopes but avoid >100 localhost fetches under
# CPU contention. This changes only the disposable HTML delivery, not game source.
html=(ROOT/'index.html').read_text('utf-8-sig')
served={}
def inline(m):
 uri=m.group('src');part=urlsplit(uri);p=(ROOT/unquote(part.path).lstrip('/')).resolve()
 if part.scheme or p.suffix.lower()!='.js' or not p.is_relative_to(ROOT) or not p.is_file():return m.group(0)
 body=p.read_bytes();served[str(p.relative_to(ROOT))]=hashlib.sha256(body).hexdigest()
 return '<script'+m.group('pre')+m.group('post')+'>'+body.decode('utf-8-sig').replace('</script','<\\/script')+chr(10)+'</script>'
html=re.sub(r'''<script(?P<pre>[^>]*?)\s+src=["'](?P<src>[^"']+)["'](?P<post>[^>]*)>\s*</script>''',inline,html,flags=re.I)
scale=(D/'industrialScale214.js').read_text('utf8');branch=(D/'districtBranch217.js').read_text('utf8')
out={'world_sha256':hashlib.sha256(raw).hexdigest(),'branch_sha256':hashlib.sha256((D/'districtBranch217.js').read_bytes()).hexdigest(),'scope':'Controlled market expansion; not natural 500/1000/10000 population or yield.'}
with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
 server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();br=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
 for variant in ('baseline','candidate'):
  c=br.new_context();p=c.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)));origin='http://127.0.0.1:%d/'%http.server_port
  p.route(origin,lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8'));p.route('**/audit-checkpoint.json',lambda r:r.fulfill(body=short,content_type='application/json'))
  p.goto(origin,wait_until='domcontentloaded',timeout=180000);p.wait_for_function('!restoring',timeout=180000);p.add_script_tag(content=scale)
  if variant=='candidate':p.add_script_tag(content=branch)
  p.evaluate("async()=>{running=false;valley3D?.enable(false);const x=await(await fetch('/audit-checkpoint.json')).json();restoreWorld(x);running=false;cancelPendingSave();}")
  print(variant,flush=True);out[variant]=p.evaluate((D/'branchFixture217.js').read_text('utf8'),variant);assert not err,err;c.close()
 br.close();http.shutdown()
(D/'第二实体分厂验收.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8');print(json.dumps(out,ensure_ascii=False),flush=True)
