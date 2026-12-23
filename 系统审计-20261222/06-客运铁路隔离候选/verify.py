from pathlib import Path
import json,sys,tempfile,threading,argparse
DIR=Path(__file__).resolve().parent;root=DIR.parents[1];sys.path.insert(0,str(root))
from overlay import materialize
import server
from playwright.sync_api import sync_playwright
class Quiet(server.Handler):
 def log_message(self,*a):pass
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--output',type=Path);args=ap.parse_args()
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  dst=Path(tmp)/'src';materialize(root,dst);server.ROOT=dst;server.OBSERVATION_ROOT=Path(tmp)/'observations'
  threading.Thread(target=http.serve_forever,daemon=True).start();browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
  page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('http://127.0.0.1:%d/'%http.server_port);page.wait_for_timeout(700)
  page.evaluate("""()=>{running=false;valley3D?.enable(false);cancelPendingSave();$('seed').value=2026;$('initial').value=80;$('worldSize').value='96';init();running=false;cancelPendingSave();for(let i=0;i<70;i++)step();running=false;cancelPendingSave();}""")
  res=page.evaluate((DIR/'fixture.js').read_text('utf8'))
  saved=page.evaluate("""async()=>{running=false;saveWorld(true);await saveQueue;return day;}""")
  page.reload();page.wait_for_function('!restoring && day>0')
  resume=page.evaluate("""r=>{running=false;const t=tribes.find(t=>t.id===r.town),l=v10TransitBook().lines[r.line];return {day,ids:r.stops.map(k=>railStation210(t,k,true)),completed:l?.completed,fares:l?.fares};}""",res)
  assert resume['day']==saved and len(set(resume['ids']))==2 and all(resume['ids']) and resume['completed']==1 and resume['fares']==.45,resume
  res['saveReload']=resume;res['errors']=errors
  print(json.dumps(res,ensure_ascii=False),flush=True)
  assert not errors,errors
  if args.output:args.output.write_text(json.dumps(res,ensure_ascii=False,indent=2),encoding='utf8')
  browser.close();http.shutdown()
if __name__=='__main__':main()
