"""Frozen active people/agency census and optional isolated registered-office candidate; no original world writes."""
from pathlib import Path
import gzip,json,sys,threading,tempfile,argparse
from playwright.sync_api import sync_playwright
from verify import stable_assets,A,P,ROOT,H,Quiet
from rent_verify import overlay
sys.path.insert(0,str(ROOT));import server
def main():
 args=argparse.ArgumentParser();args.add_argument('--mode',choices=['opportunity','controlled','natural'],default='opportunity');args.add_argument('--days',type=int,default=30);a=args.parse_args()
 src=next((A/'万人自然阶梯').rglob('G-D2910*.gz'));data=src.read_bytes();assert H(data)=='9bc5d6a34e8c8cbc001e066c2cdd651668a9b94af63cbfe41e93d4d8d0c923f9';w=json.loads(gzip.decompress(data))['world'];raw=json.dumps(w,ensure_ascii=False,separators=(',',':')).encode()
 outp=P/'office-results.json';out=json.loads(outp.read_text('utf8')) if outp.exists() else {};out['sourceSHA256']=H(data);js=overlay(stable_assets('G'));assert H(js['metropolis17.js'])=='f58b11dfb440151e7be5046d7c0ef9c5d3d4c30657153de3163f2757fe73030c'
 if a.mode!='opportunity':
  ext=(P/'registeredLease218.js').read_bytes();js['metropolis17.js']+=b'\n'+ext+b'\n';out['moduleSHA256']=H(ext);out['combinedMetropolisSHA256']=H(js['metropolis17.js'])
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();br=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);ctx=br.new_context();pg=ctx.new_page();err=[];pg.on('pageerror',lambda e:err.append(str(e)))
  def route(r):
   n=r.request.url.split('?')[0].rsplit('/',1)[-1]
   if n=='desk-world.json':r.fulfill(body=raw,content_type='application/json')
   elif n in js or n=='':r.fulfill(body=js[n or 'index.html'],content_type='text/html; charset=utf-8' if n in ('','index.html') else 'text/javascript; charset=utf-8')
   else:r.continue_()
  try:
   pg.route('**/*',route);pg.goto('http://127.0.0.1:%s/'%http.server_port,wait_until='domcontentloaded',timeout=120000);pg.wait_for_function("typeof familyReadinessTrace142==='function'&&!restoring",timeout=120000);pg.evaluate("""async()=>{running=false;valley3D?.enable(false);cancelPendingSave();restoreWorld(await(await fetch('/desk-world.json')).json());running=false;cancelPendingSave();}""");assert pg.evaluate('()=>[day,people.length,random.state()]')==[w['day'],len(w['peopleIds']),w['randomState']]
   if a.mode=='opportunity':
    initial=pg.evaluate((P/'office-observer.js').read_text('utf8'));print('initial',initial,flush=True)
    for i in range(a.days):pg.evaluate('()=>{step();running=false;cancelPendingSave();}')
    out['opportunity']=pg.evaluate('()=>window.auditDesk218');print('sampled',pg.evaluate('day'),flush=True)
   elif a.mode=='controlled':
    out['controlled']=pg.evaluate((P/'office-fixture.js').read_text('utf8'));print(out['controlled'],flush=True)
   else:
    rows=[]
    pg.evaluate("""()=>{window.__officeActions218={owners:{},clerks:{}};const prev=homeRoomChoices26;homeRoomChoices26=function(p,cs){const start=cs.length,ret=prev(p,cs);for(const c of cs.slice(start)){const who=c.name==='面交空院勘验委托'?'owners':c.name==='受理实名住宅委托'?'clerks':null;if(!who)continue;const rows=window.__officeActions218[who],r=rows[p.id]??={options:0,taken:0,days:[]};r.options++;if(!r.days.includes(day))r.days.push(day);const action=c.perform;c.perform=function(){r.taken++;return action();};}return ret;};}""")
    for i in range(a.days):
     pg.evaluate('()=>{step();running=false;cancelPendingSave();}')
     if (i+1)%6==0 or i+1==a.days:
      r=pg.evaluate('()=>leaseDeskReport218()');rows.append(r);print(r['day'],r['world'],r['submitted'],r['signed'],r['arrived'],flush=True)
    out['natural']=rows;out['naturalOptions']=pg.evaluate('()=>window.__officeActions218')
   assert not err,err;out.setdefault('pageErrors',{})[a.mode]=err;outp.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
  finally:br.close();http.shutdown()
if __name__=='__main__':main()
