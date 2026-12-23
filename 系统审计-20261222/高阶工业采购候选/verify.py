from pathlib import Path
import sys, json, threading, tempfile, hashlib
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent
ROOT=D.parents[1];sys.path.insert(0,str(ROOT));import server
class Quiet(server.Handler):
 def log_message(self,*a): pass
def sha(b):return hashlib.sha256(b).hexdigest()
def main():
 src=(ROOT/'commerce16.js').read_bytes();old=src.decode('utf-8-sig')
 assert sha(src)=='23fe402c07c87928ad30646f9cbe65093e83febbf81b5777a45e3b718adedabc','Base commerce16.js has changed; rebase the limited offers block and revalidate, do not overwrite production.'
 candidate=old[:old.index('function offers16(')]+(D/'offers.js.txt').read_text('utf8')+old[old.index('function delivery16('):]
 (D/'commerce16.js').write_text(candidate,'utf-8')
 check=(D/'fixture.js').read_text('utf8')
 out={'scope':'controlled paid commercial/production rules, not natural growth','original_sha256':sha(src),'candidate_sha256':sha((D/'commerce16.js').read_bytes()),'variants':{}}
 with tempfile.TemporaryDirectory() as tmp, server.WorldServer(('127.0.0.1',0),Quiet) as http, sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start()
  browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
  for name in ['baseline','candidate']:
   ctx=browser.new_context();p=ctx.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)))
   if name=='candidate':p.route('**/commerce16.js',lambda r:r.fulfill(body=candidate,content_type='text/javascript; charset=utf-8'))
   p.goto('http://127.0.0.1:%d/'%http.server_port);p.wait_for_function('!restoring')
   p.evaluate("""()=>{$('seed').value=2026;$('initial').value=80;$('worldSize').value='96';init();running=false;valley3D?.enable(false);for(let i=0;i<60&&activeTribes().length<3;i++)step();cancelPendingSave();}""")
   print(name,p.evaluate('({day,n:tribes.length,active:activeTribes().length})'),flush=True)
   out['variants'][name]=p.evaluate(check,name);out['variants'][name]['pageErrors']=err;assert not err,err;print(json.dumps(out['variants'][name],ensure_ascii=False),flush=True);ctx.close()
  browser.close();http.shutdown()
 (D/'采购签收验收.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8')
if __name__=='__main__':main()
