from pathlib import Path
import sys,json,gzip,tempfile,threading,hashlib,re
from urllib.parse import urlsplit
D=Path(__file__).resolve().parent;A=D.parent;R=A.parent;sys.path.insert(0,str(R/'tests'))
from diag_evolution import server,Quiet,sync_playwright
from overlay import overlay
def main():
 import argparse
 ap=argparse.ArgumentParser();ap.add_argument('--natural-probe',action='store_true');ap.add_argument('--natural-days',type=int,default=0,choices=range(0,91));op=ap.parse_args()
 m=json.loads((A/'候选G指纹.json').read_text('utf8'));bs={}
 for k,h in m['G'].items():
  p=A/'冻结G变更文件'/k;p=p if p.is_file() else R/k;v=p.read_bytes();assert hashlib.sha256(v).hexdigest()==h;bs[k]=v
 bs['index.html']=overlay(bs['index.html'],(D/'leaseAnnex216.js').read_bytes())
 def inline(v):return '<script'+v.group(1)+'>'+bs[urlsplit(v.group(2)).path.lstrip('/')].decode('utf-8-sig').replace('</script','<\\/script')+'\n</script>'
 html,n=re.subn(r'<script([^<>]*?)\s+src="([^"]+)"\s*>\s*</script>',inline,bs['index.html'].decode('utf8'));assert n==105
 raw=(A/'万人自然阶梯'/'D-s2026-w192-i120'/'最近世界.json.gz').read_bytes();world=json.loads(gzip.decompress(raw))['world'];assert world['day']==3780,'use the fixed D3780 world for this controlled test';ws=json.dumps(world,ensure_ascii=False).encode()
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));o=f'http://127.0.0.1:{http.server_port}/';p.route(o,lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8'));p.route('**/base.json',lambda r:r.fulfill(body=ws,content_type='application/json'));p.goto(o,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('!restoring',timeout=120000);p.evaluate("async()=>{running=false;valley3D?.enable(false);restoreWorld(await(await fetch('/base.json')).json());running=false;cancelPendingSave()}");r=None
  if op.natural_days:
   samples=[]
   for offset in sorted({0,3,min(12,op.natural_days),min(36,op.natural_days),op.natural_days}):
    p.evaluate('d=>{while(day<d&&people.length)step();cancelPendingSave()}',world['day']+offset)
    samples.append(p.evaluate("()=>({day,pop:people.length,births,deaths,newcomers:economy.newcomers||0,agreements:economy.landLeaseAnnex216?.agreements||{},plots:economy.fieldExpansion213?.plots||{},account:economy.fieldExpansion213?.audit||{},publicClaim:economy.landLeaseAnnex216?.rentAssessed||0,rentPaid:economy.landLeaseAnnex216?.rentCollected||0})"))
   r={'origin':world['day'],'days':op.natural_days,'samples':samples,'scope':'Actual post-load branch; intact real D3780 world under G+lease candidate, no manual actions, relocation, funds, crops or conditions after load; not a from-zero H world.'}
  else:r=p.evaluate((D/('nointervention.js' if op.natural_probe else 'fixture.js')).read_text('utf8'))
  assert not errors,errors;r.update(pageErrors=errors,source=m['bundle'],snapshot=hashlib.sha256(raw).hexdigest(),candidate=hashlib.sha256(bs['index.html']).hexdigest());(D/('自然改良分支.json' if op.natural_days else '未干预签约机会.json' if op.natural_probe else '实物租地改良验收.json')).write_text(json.dumps(r,ensure_ascii=False,indent=2),'utf8');b.close();http.shutdown();print('PASS',[(x['day'],len(x['agreements']),len(x['plots'])) for x in r['samples']] if op.natural_days else r.get('funnel') if op.natural_probe else [len(r['checks']),r['gross'],r['rentDue'],r['rentCollected']])
if __name__=='__main__':main()

