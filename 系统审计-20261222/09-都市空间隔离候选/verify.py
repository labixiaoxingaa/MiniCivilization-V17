from pathlib import Path
import sys,threading,tempfile,argparse,json,hashlib
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent;ROOT=D.parents[1];sys.path.insert(0,str(ROOT));import server
from overlay import overlay
class Quiet(server.Handler):
 def log_message(self,*x):pass
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path);parser.add_argument('--source',type=Path,default=ROOT);a=parser.parse_args()
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.ROOT=a.source;server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start()
  browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);pg=browser.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  assets=overlay(a.source)
  def serve(v):
   def respond(r):r.fulfill(body=v,content_type='application/javascript; charset=utf-8')
   return respond
  for k,v in assets.items():pg.route('**/'+k+'*',serve(v))
  try:
   pg.goto('http://127.0.0.1:%s/'%http.server_port,wait_until='domcontentloaded',timeout=120000);pg.wait_for_function("typeof urbanSpatial213==='function'&&typeof day==='number'",timeout=120000)
   pg.evaluate("""()=>{running=false;valley3D?.enable(false);cancelPendingSave();$('seed').value=2026;$('initial').value=80;$('worldSize').value='144';init();running=false;cancelPendingSave();for(let i=0;i<14;i++)step();running=false;cancelPendingSave();}""")
   natural=pg.evaluate("()=>{const z=urbanSpatial213();return {day:z.day,world:z.world,developed:z.regions.length,largest:z.regions[0]?.lawfullyHoused||0,polycentric:z.regions.filter(x=>x.polycentric).length};}")
   r=pg.evaluate((D/'fixture.js').read_text('utf8'));r['naturalOpening']=natural;r['loadedAssetsSHA256']={k:hashlib.sha256(v).hexdigest() for k,v in assets.items()}
   before=pg.evaluate("x=>({day,home:residentsAtHome182(x.newHome.site).map(p=>p.id),size:urbanSpatial213().regions.find(v=>v.components.includes(x.city.id)).lawfullyHoused})",r)
   pg.evaluate("async()=>{running=false;saveWorld(true);await saveQueue;}")
   pg.reload(wait_until='domcontentloaded',timeout=120000);pg.wait_for_function("typeof day==='number'&&!restoring&&day>14",timeout=120000)
   after=pg.evaluate("x=>{running=false;cancelPendingSave();return {day,home:residentsAtHome182(x.newHome.site).map(p=>p.id),size:urbanSpatial213().regions.find(v=>v.components.includes(x.city.id)).lawfullyHoused}}",r)
   assert after==before,(before,after);r['saveReload']=after
   assert not errors,errors;r['pageErrors']=errors
   if a.output:a.output.write_text(json.dumps(r,indent=2,ensure_ascii=False),encoding='utf8')
   print(json.dumps(r,ensure_ascii=False))
  finally:browser.close();http.shutdown()
if __name__=='__main__':main()
