from pathlib import Path
import sys,tempfile,threading,json,argparse,hashlib
D=Path(__file__).resolve().parent;ROOT=D.parents[1];sys.path.insert(0,str(ROOT));import server
from playwright.sync_api import sync_playwright
from overlay import overlay
class Quiet(server.Handler):
 def log_message(self,*args):pass
def main():
 p=argparse.ArgumentParser();p.add_argument('--output',type=Path);p.add_argument('--source',type=Path,default=ROOT);a=p.parse_args()
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.ROOT=a.source;server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start()
  browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);pg=browser.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  def response(v):
   def serve(r):r.fulfill(body=v,content_type='application/javascript; charset=utf-8')
   return serve
  assets=overlay(a.source);digest={n:hashlib.sha256(x).hexdigest() for n,x in assets.items()}
  for k,v in assets.items():pg.route('**/'+k+'*',response(v))
  try:
   pg.goto('http://127.0.0.1:%s/'%http.server_port,wait_until='domcontentloaded',timeout=120000);pg.wait_for_function("typeof day==='number'&&typeof charterCloseDay212==='function'",timeout=120000);pg.wait_for_timeout(400)
   pg.evaluate("""()=>{running=false;valley3D?.enable(false);cancelPendingSave();$('seed').value=2026;$('initial').value=80;$('worldSize').value='96';init();running=false;cancelPendingSave();for(let k=0;k<70;k++)step();running=false;cancelPendingSave();}""")
   r=pg.evaluate((D/'fixture.js').read_text('utf8'))
   r['loadedAssetsSHA256']=digest
   if a.output:a.output.write_text(json.dumps({**r,'stage':'core_verified_reload_pending'},ensure_ascii=False,indent=2),encoding='utf8')
   print('CORE PASS',len(r['checks']),r['sovereign'],r['metro'],flush=True)
   pg.evaluate("async()=>{running=false;saveWorld(true);await saveQueue;}")
   pg.reload(wait_until='domcontentloaded',timeout=120000);pg.wait_for_function("typeof day==='number'&&!!economy?.charterUnion212?.unions?.f1",timeout=120000);pg.wait_for_timeout(300)
   z=pg.evaluate("""v=>{running=false;cancelPendingSave();const u=charterBook212().unions[v.union],t=charterTown212(v.ids[1]),a=charterTown212(v.ids[0]);if(!u||politicalSovereign25(t)!==v.seat||u.paid!==v.paid||charterBook212().receipts[0].person!==v.receipt.person)throw Error('charter persistence');const money=[ensureStock(t).money,ensureStock(a).money];const snapshot=JSON.stringify(charterBook212());for(const p of livingMembers(t)){p.kind=0;p.trust=0;}day+=24;charterCloseDay212();if(charterGroup212(t.id)||politicalSovereign25(t)!==t.id||politicalSovereign25(a)!==a.id||money[0]!==ensureStock(t).money||money[1]!==ensureStock(a).money)throw Error('consented exit');economy.charterUnion212=JSON.parse(snapshot);for(const p of livingMembers(t)){p.kind=1;p.trust=1;}day+=62;charterCloseDay212();if(charterGroup212(t.id)||politicalSovereign25(a)!==a.id||money[0]!==ensureStock(t).money||money[1]!==ensureStock(a).money)throw Error('service lapse'); return {restored:true,majorityExit:true,idleDissolution:true,localTreasuriesUnchanged:true,baseSovereigns:[politicalSovereign25(a),politicalSovereign25(t)]};}""",r)
   assert not errs,errs;r['persistenceExit']=z;r['pageErrors']=errs;r['stage']='verified'
   if a.output:a.output.write_text(json.dumps(r,ensure_ascii=False,indent=2),encoding='utf8')
   print(json.dumps(r,ensure_ascii=False))
  finally:browser.close();http.shutdown()
if __name__=='__main__':main()
