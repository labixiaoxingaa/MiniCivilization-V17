"""True game entry cost/area/transport boundary trial. No real saves; the fixture is not an unattended world."""
from pathlib import Path
import argparse,json,tempfile,threading,hashlib
import sys
ROOT=next(p for p in Path(__file__).resolve().parents if (p/'index.html').is_file());sys.path.insert(0,str(ROOT/'tests'))
from diag_evolution import server,Quiet,sync_playwright
A=ROOT/'系统审计-20261222';HERE=Path(__file__).parent
def main():
 m=json.loads((A/'候选F指纹.json').read_text(encoding='utf8'))['F'];o=A/'冻结F变更文件';assets={}
 for k,h in m.items():
  p=o/k if (o/k).is_file() else ROOT/k;s=p.read_bytes();assert hashlib.sha256(s).hexdigest()==h,k;assets[k]=s
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   k=r.request.url.split('?')[0].rsplit('/',1)[-1] or 'index.html'
   if k in assets:r.fulfill(body=assets[k],content_type='text/html; charset=utf-8' if k=='index.html' else 'application/javascript; charset=utf-8')
   else:r.continue_()
  p.route('**/*',route);p.goto(f'http://127.0.0.1:{http.server_port}/',wait_until='domcontentloaded',timeout=120000);p.wait_for_function('!restoring',timeout=120000)
  p.evaluate("()=>{running=false;valley3D?.enable(false);$('seed').value=2026;$('initial').value=80;$('worldSize').value=96;init();running=false;while(day<70)step();cancelPendingSave();}")
  p.add_script_tag(content=(HERE/'fieldExtension213.js').read_text(encoding='utf8'));ans=p.evaluate((HERE/'fixture.js').read_text(encoding='utf8'));ans.update(errors=errors,scope='受控成本与物理交割边界，不是自然世界已开垦')
  assert not errors; (HERE/'实物扩种验收.json').write_text(json.dumps(ans,ensure_ascii=False,indent=2),encoding='utf8');print('PASS',len(ans['checks']),ans['fieldGross'],ans['publicDelivery'],flush=True);b.close();http.shutdown()
if __name__=='__main__':main()

