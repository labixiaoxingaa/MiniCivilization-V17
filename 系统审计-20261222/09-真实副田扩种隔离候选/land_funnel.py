"""Read-only real-world funnel on two existing frozen-D checkpoints under the G rules. No day stepped, no positions/stock/cash edited."""
import sys,ast,re,json,gzip,hashlib,tempfile,threading
from pathlib import Path
from urllib.parse import urlsplit
R=next(p for p in Path(__file__).resolve().parents if (p/'server.py').is_file());A=R/'系统审计-20261222';HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(R/'tests'));from diag_evolution import server,Quiet,sync_playwright
def main():
 frozen=json.loads((A/'候选G指纹.json').read_text('utf8'));bs={}
 for k,h in frozen['G'].items():
  p=A/'冻结G变更文件'/k;p=p if p.is_file() else R/k;b=p.read_bytes();assert hashlib.sha256(b).hexdigest()==h,k;bs[k]=b
 def inline(m):return '<script'+m.group(1)+'>'+bs[urlsplit(m.group(2)).path.lstrip('/')].decode('utf-8-sig').replace('</script','<\\/script')+'\n</script>'
 html,n=re.subn(r'<script([^<>]*?)\s+src="([^"]+)"\s*>\s*</script>',inline,bs['index.html'].decode('utf-8-sig'));assert n==105
 rows=[]
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
  for f in [A/'高阶工业采购候选/审计取样世界.json.gz',A/'万人自然阶梯/D-s2026-w192-i120/最近世界.json.gz']:
   buf=f.read_bytes();data=json.loads(gzip.decompress(buf))['world'];ctx=b.new_context();p=ctx.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)));origin=f'http://127.0.0.1:{http.server_port}/'
   p.route(origin,lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8'));p.route('**/frozen-world.json',lambda r:r.fulfill(body=json.dumps(data,ensure_ascii=False).encode(),content_type='application/json'));p.goto(origin,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('!restoring',timeout=120000)
   p.evaluate("async()=>{running=false;valley3D?.enable(false);restoreWorld(await(await fetch('/frozen-world.json')).json());running=false;cancelPendingSave()}")
   ans=p.evaluate((HERE/'landFunnel.js').read_text('utf8'));assert ans['day']==data['day'] and ans['population']==len(data['peopleIds']) and ans['rngAfter']==ans['rngBefore'] and not errs,errs;ans['sourceSHA256']=hashlib.sha256(buf).hexdigest();rows.append(ans);ctx.close()
  b.close();http.shutdown()
 (HERE/'真实副田机会漏斗.json').write_text(json.dumps({'G':frozen['bundle'],'scope':'冻结旧D原始权属、钱、粮、位置和在岗状态，仅在新G读数；无步进，不算实际副田开工。','samples':rows},ensure_ascii=False,indent=2),'utf8');print(json.dumps([{k:v for k,v in z.items() if k not in ['gates','examples']}|{'gates':z['gates']} for z in rows],ensure_ascii=False))
if __name__=='__main__':main()

