from pathlib import Path
import sys,threading,tempfile,argparse,json,gzip,hashlib,time
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent;A=D.parent;ROOT=A.parent;sys.path.insert(0,str(ROOT));import server
from overlay import overlay,verified
class Quiet(server.Handler):
 def log_message(self,*x):pass
def h(x):return hashlib.sha256(x).hexdigest()
OBS="""()=>{const out={day,pop:people.length,allForeign:[],paidForeignToday:[],crossShifts:economy.crossBorderLabor142?.shifts||0,crossWages:economy.crossBorderLabor142?.wages||0};
 for(const p of people){const f=business(p.finance?.job),s=p.finance?.lastShift17;if(f&&f.tribe!==p.tribeId&&p.finance?.contract25?.firm===f.id){out.allForeign.push([p.id,f.id,p.finance.contract25.since]);}
  if(s?.day===day){const w=business(s.firm);if(w&&w.tribe!==p.tribeId)out.paidForeignToday.push([p.id,w.id]);}}
 out.observedWages=(window.__paidObserve214||[]).splice(0);out.mobility=typeof laborSummary214==='function'?laborSummary214():null;return out;}"""
def main():
 p=argparse.ArgumentParser();p.add_argument('--natural',action='store_true');p.add_argument('--diagnose',action='store_true');p.add_argument('--window',type=int,default=36);p.add_argument('--output',type=Path,default=D/'results.json');a=p.parse_args()
 base=verified();candidate=overlay(base);proof={k:h(candidate[k]) for k in ['metropolis17.js','society.js']};out={'base':'signed G','assets':proof,'implementation':h((D/'laborMobility214.js').read_bytes())}
 if a.natural or a.diagnose:
  prev=json.loads(a.output.read_text('utf8'));assert prev['assets']==proof,'First verify current controlled code';out=prev
  if a.natural:out['natural']=[]
 def save():a.output.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();br=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
  def page(assets,w=None):
   ctx=br.new_context();pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
   payload=json.dumps(w,ensure_ascii=False,separators=(',',':')).encode() if w else None
   def route(r):
    n=r.request.url.split('?')[0].rsplit('/',1)[-1]
    if n=='frozen-review.json' and payload:r.fulfill(body=payload,content_type='application/json')
    elif n in assets or n=='':n=n or 'index.html';r.fulfill(body=assets[n],content_type='text/html; charset=utf-8' if n=='index.html' else 'text/javascript; charset=utf-8')
    else:r.continue_()
   pg.route('**/*',route);pg.goto('http://127.0.0.1:%d/'%http.server_port,wait_until='domcontentloaded',timeout=120000);pg.wait_for_function("typeof day==='number'&&!restoring",timeout=120000)
   if w:pg.evaluate("async()=>{running=false;valley3D?.enable(false);cancelPendingSave();const q=await(await fetch('/frozen-review.json')).json();restoreWorld(q);running=false;cancelPendingSave();}")
   else:pg.evaluate("()=>{running=false;valley3D?.enable(false);cancelPendingSave();$('seed').value=2026;$('initial').value=80;$('worldSize').value='96';init();running=false;cancelPendingSave();for(let k=0;k<30;k++)step();running=false;cancelPendingSave();}")
   if a.natural:
    pg.evaluate("""()=>{window.__paidObserve214=[];const orig=commuteState;commuteState=function(p,f,status,reason,wage=0){const value=orig(p,f,status,reason,wage);if(status==='working'&&wage>0&&p.tribeId!==f.tribe){const c=p.finance?.contract25;window.__paidObserve214.push({day,person:p.id,firm:f.id,wage,onsite:commuteOnSite(p,f),contract:c?.firm===f.id&&p.finance?.job===f.id,since:c?.since??null});}return value;};}""")
   return ctx,pg,errs
  try:
   if a.diagnose:
    out['historicalFunnel']=[]
    for file in [A/'高阶工业采购候选'/'审计取样世界.json.gz',next((A/'万人自然阶梯').rglob('*2190*.gz'))]:
     raw=file.read_bytes();w=json.loads(gzip.decompress(raw))['world'];ctx,pg,errs=page(candidate,w)
     r=pg.evaluate((D/'funnel.js').read_text('utf8'));assert not errs,errs;ctx.close();out['historicalFunnel'].append(r)
    save();print('funnel',[(r['day'],r['n']) for r in out['historicalFunnel']],flush=True);return
   if not a.natural:
    ctx,pg,errs=page(candidate);r=pg.evaluate((D/'fixture.js').read_text('utf8'));assert not errs,errs;r['pageErrors']=errs;out['controlled']=r;ctx.close();save();print('CONTROLLED PASS',len(r['checks']),r['summary'],flush=True);return
   files=[A/'高阶工业采购候选'/'审计取样世界.json.gz',next((A/'万人自然阶梯').rglob('*2190*.gz'))]
   for file in files:
    raw=file.read_bytes();sig=h(raw);w=json.loads(gzip.decompress(raw))['world'];part={'source':str(file.relative_to(ROOT)),'compressedSHA256':sig,'dayStart':w['day'],'populationStart':len(w['peopleIds']),'arms':{}};out['natural'].append(part)
    for name,asst in [('G',base),('G+labor214',candidate)]:
     ctx,pg,errs=page(asst,w);initial=pg.evaluate(OBS);assert initial['day']==w['day'] and initial['pop']==len(w['peopleIds']);seen={tuple(z) for z in initial['allForeign']};created=set();paid=set();people_new=set();receipts=[]
     for i in range(a.window):
      daily=pg.evaluate("()=>{step();running=false;cancelPendingSave();return ("+OBS+")();}")
      receipts.extend(daily['observedWages']);cur={tuple(z) for z in daily['allForeign']};created|=cur-seen;seen|=cur
      for pid,fid in daily['paidForeignToday']:
       paid.add((daily['day'],pid,fid));people_new.update((s for s in created if s[0]==pid and s[1]==fid and s[2]<=daily['day']))
     assert not errs,errs;delta=daily['crossShifts']-initial['crossShifts'];dw=daily['crossWages']-initial['crossWages'];assert len(receipts)==delta and abs(sum(z['wage'] for z in receipts)-dw)<1e-6,(len(receipts),delta,dw)
     confirmed=[z for z in receipts if z['onsite'] and z['contract']];new_paid={(z['person'],z['firm'],z['since']) for z in confirmed if z['since'] is not None and z['since']>initial['day']};created|=new_paid
     part['arms'][name]={'dayEnd':daily['day'],'populationEnd':daily['pop'],'newForeignSignatures':len(created),'newSignsWithActualCrossWage':len(new_paid),'paidCrossWorkerDays':len({(z['day'],z['person'],z['firm']) for z in confirmed}),'allPayEventsMatchedAggregate':True,'onsitePaidEvents':len(confirmed),'paidEvents':confirmed,'aggregateCrossShiftsDelta':daily['crossShifts']-initial['crossShifts'],'aggregateCrossWagesDelta':round(daily['crossWages']-initial['crossWages'],5),'signatures':sorted(created),'actualPaidWorkerFirmDays':sorted(paid),'mobility':daily['mobility'],'pageErrors':errs};ctx.close();save();print(w['day'],name,part['arms'][name]['newForeignSignatures'],part['arms'][name]['aggregateCrossShiftsDelta'],daily['mobility'] and daily['mobility']['handoffs'],flush=True)
  finally:br.close();http.shutdown()
if __name__=='__main__':main()
