"""Checks original vs repaired global script on the actual local HTTP game page, without changing game source."""
from pathlib import Path
import argparse,json,sys,tempfile,threading
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent
root=D.parents[1];sys.path.insert(0,str(root));import server
class Quiet(server.Handler):
 def log_message(self,*args):pass
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path);args=parser.parse_args()
 patched=(D/'voluntaryAccession25.js').read_bytes();fixture=(D/'fixture.js').read_text('utf8');out={}
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start()
  browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
  for candidate in (False,True):
   ctx=browser.new_context();page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   # Explicit baseline is reconstructed by undoing this one symbol rename even after project integration.
   source=patched if candidate else patched.replace(b'voluntaryAccessionOffice25',b'accessionOffice25')
   page.route('**/voluntaryAccession25.js*',lambda route:route.fulfill(body=source,content_type='application/javascript; charset=utf-8'))
   page.goto('http://127.0.0.1:%d/'%http.server_port);page.wait_for_timeout(500)
   page.evaluate("""()=>{running=false;valley3D?.enable(false);cancelPendingSave();$('seed').value=2026;$('initial').value=80;$('worldSize').value='96';init();running=false;cancelPendingSave();for(let i=0;i<70;i++)step();running=false;cancelPendingSave();}""")
   res=page.evaluate(fixture,candidate);assert not errors,errors;res['pageErrors']=errors;out[['baseline','candidate'][candidate]]=res;ctx.close()
  browser.close();http.shutdown()
 if args.output:args.output.write_text(json.dumps(out,indent=2,ensure_ascii=False),encoding='utf8')
 print(json.dumps(out,ensure_ascii=False))
if __name__=='__main__':main()
