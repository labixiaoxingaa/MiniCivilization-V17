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
offers=(D/'offers.js.txt').read_text('utf8');scale=(D/'industrialScale214.js').read_text('utf8');advance=(D/'equipmentAdvance216.js').read_text('utf8')
out={'world_sha256':hashlib.sha256(raw).hexdigest(),'advance_sha256':hashlib.sha256((D/'equipmentAdvance216.js').read_bytes()).hexdigest(),'scope':'Controlled eligible private buyer in matched initial conditions; not natural profitability, tax or growth.'}
with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
 server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
 for variant in ['baseline','candidate','interrupted']:
  ctx=b.new_context();pg=ctx.new_page();err=[];pg.on('pageerror',lambda e:err.append(str(e)));origin='http://127.0.0.1:%d/'%http.server_port
  pg.route(origin,lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8'));pg.route('**/audit-checkpoint.json',lambda r:r.fulfill(body=short,content_type='application/json'))
  pg.goto(origin,wait_until='domcontentloaded',timeout=180000);pg.wait_for_function('!restoring',timeout=180000);pg.add_script_tag(content=offers);pg.add_script_tag(content=scale)
  if variant!='baseline':pg.add_script_tag(content=advance)
  pg.evaluate("async()=>{running=false;const x=await (await fetch('/audit-checkpoint.json')).json();restoreWorld(x);running=false;valley3D?.enable(false);cancelPendingSave();}")
  out['paidConstruction']=pg.evaluate((D/'jointG_plant214.js').read_text('utf8'));print(variant,'controlled finance probe',flush=True)
  out[variant]=pg.evaluate((D/'equipmentAdvanceFixture216.js').read_text('utf8'),variant);assert not err,err;ctx.close()
 b.close();http.shutdown()
(D/'私营设备首班融资验收.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8')
print(json.dumps(out,ensure_ascii=False),flush=True)
