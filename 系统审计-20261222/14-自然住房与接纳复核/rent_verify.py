from pathlib import Path
import json,gzip,hashlib,tempfile,threading,sys,argparse
from playwright.sync_api import sync_playwright
from verify import stable_assets,Quiet,H,ROOT,A,P
sys.path.insert(0,str(ROOT));import server
def overlay(base):
 m=(P/'wholeHouseLease217.js').read_bytes();b=dict(base);orig=b['metropolis17.js'];assert b'const rentOrigChoice217=' not in orig;b['metropolis17.js']=orig+b'\n'+m+b'\n';return b
def main():
 arg=argparse.ArgumentParser();arg.add_argument('--mode',choices=['screen','controlled','natural','follow'],default='screen');arg.add_argument('--days',type=int,default=36);a=arg.parse_args()
 src=next((A/'万人自然阶梯').rglob('G-D2910-*.json.gz'));data=src.read_bytes();assert H(data)=='9bc5d6a34e8c8cbc001e066c2cdd651668a9b94af63cbfe41e93d4d8d0c923f9';w=json.loads(gzip.decompress(data))['world'];raw=json.dumps(w,ensure_ascii=False,separators=(',',':')).encode()
 outpath=P/'rental-results.json';base=stable_assets('G');cand=overlay(base);mh=H((P/'wholeHouseLease217.js').read_bytes());out=json.loads(outpath.read_text('utf8')) if outpath.exists() else {};old=out
 if old.get('moduleSHA256')!=mh:
  out={}
  g=old.get('natural',{}).get('G',{})
  if old.get('sourceSHA256')==H(data) and g.get('final',{}).get('day')==2952 and g.get('initial',{}).get('day')==2910 and old.get('pageErrors',{}).get('natural:G')==[]:out['reusableSignedG42']=g
  if old.get('moduleSHA256')=='530c1a55afd582ac6f9fc704caf9ac61fa89fc063dcef4bb52c5140db9db2251':
   seen=old.get('natural',{}).get('candidate',{}).get('ownerDecisionEvidence',{});rows=list(seen.get('owner20Days',{}).values())
   if rows:out['whyNoPeriodicScreening']={'sourceDay':2910,'days':len(rows),'calls':sum(q['calls'] for q in rows),'ownerEligible':sum(q['dutyOK'] for q in rows),'sixDayReviewTimes':sum(q['phaseOK'] for q in rows),'offered':seen.get('choiceOffered'),'performed':seen.get('performed')}
 out.update(source=str(src.relative_to(ROOT)),sourceSHA256=H(data),moduleSHA256=mh,metropolis17SHA256=H(cand['metropolis17.js']));obs="""()=>{const z=economy.rental217||{},b=economy.externalMigration27,ls=economy.urbanLand?.leases||{};return {day,pop:people.length,births,deaths,entrants:b.people,issued:b.issued,landed:b.households,rejected:b.turnedBack,underway:externalRoutes17(b).length,signed:z.signs||0,wholeHouseArrivals:z.arrivals||0,paid:z.paid||0,landlord:z.private||0,municipal:z.municipal||0,visits:z.visits||{},offers:z.offers||{},newActiveLeases:Object.values(ls).filter(v=>v.wholeHouse217).map(v=>({id:v.id,house:v.house,town:v.town,owner:v.owner217,price:v.fee,people:v.people,physicalResidents:v.people.filter(id=>registry.get(id)?.alive&&registry.get(id)?.home===v.house)})),newEvents:z.events||[],pageObservedNativeArrivals:(b.recent||[]).filter(v=>v.action==='一家人实际落户').slice(0,6)};}"""
 def save():outpath.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
  try:
   if a.mode=='natural':out['natural']={}
   if a.mode=='follow':
    assert out.get('natural',{}).get('candidate',{}).get('final',{}).get('day')==2952 and a.days>42
    out['followOpenVisit']={}
   reused=a.mode=='natural' and a.days==42 and 'reusableSignedG42' in out
   if reused:out['natural']['G']=out.pop('reusableSignedG42');out['pageErrors']['natural:G']=[];out['GReference']='Identical signed G, source SHA matched, 42 days, previously verified in this audit; reuse avoids duplicate compute.'
   for arm,js in ([('G',base),('candidate',cand)] if a.mode=='natural' and not reused else [('candidate',cand)]):
    ctx=browser.new_context();pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    def route(r):
     n=r.request.url.split('?')[0].rsplit('/',1)[-1]
     if n=='snap-natural.json':r.fulfill(body=raw,content_type='application/json')
     elif n in js or n=='':r.fulfill(body=js[n or 'index.html'],content_type='text/html; charset=utf-8' if n in ('','index.html') else 'text/javascript; charset=utf-8')
     else:r.continue_()
    pg.route('**/*',route);pg.goto('http://127.0.0.1:%s/'%http.server_port,wait_until='domcontentloaded',timeout=120000);pg.wait_for_function("typeof familyReadinessTrace142==='function'&&!restoring",timeout=120000);pg.evaluate("""async()=>{running=false;valley3D?.enable(false);cancelPendingSave();restoreWorld(await(await fetch('/snap-natural.json')).json());running=false;cancelPendingSave();}""");assert pg.evaluate('()=>[day,people.length,random.state()]')==[w['day'],len(w['peopleIds']),w['randomState']]
    if a.mode=='screen':
     out['screen']=pg.evaluate("()=>({day,rows:rentFunnel217().map(z=>({...z,duty:rentDuty217(registry.get(z.owner))})),canOffer:externalOffer27()?.b?.id??null,granted:rentBook217().signs})");print(out['screen'],flush=True)
    elif a.mode=='controlled':
     out['controlled']=pg.evaluate((P/'rental-fixture.js').read_text('utf8'));print(out['controlled'],flush=True)
    else:
     if arm=='candidate':
      pg.evaluate("""()=>{window.rentObs217={owner20Days:{},choiceOffered:0,performed:0};const prev=rentChoice217;rentChoice217=function(p,cs){const old=cs.length;const r=prev(p,cs);if(p.id===20){const b=lineageDwelling(81),t=tribeOf(p),d=window.rentObs217,rec=d.owner20Days[day]??={calls:0,dutyOK:0,phaseOK:0,legal:0,served:0,withinWalk:0,option:0,taken:0,actions:[],minFood:99,maxFood:0};rec.calls++;rec.minFood=Math.min(rec.minFood,p.food);rec.maxFood=Math.max(rec.maxFood,p.food);if(rentDuty217(p))rec.dutyOK++;if(rentDuty217(p))rec.phaseOK++;if(rentEmpty217(t,b,p))rec.legal++;if(rentService217(t,b))rec.served++;if(urbanRoadWalk(p,b)<=28)rec.withinWalk++;for(const c of cs.slice(old)){rec.option++;d.choiceOffered++;const fn=c.perform;c.perform=function(){rec.taken++;d.performed++;return fn();}}if(p.activity&&!rec.actions.includes(p.activity))rec.actions.push(p.activity);}return r;};}""")
     init=pg.evaluate(obs);history=[];container=out['followOpenVisit'] if a.mode=='follow' else out['natural'];container[arm]={'initial':init,'timeline':history};save()
     for i in range(a.days):
      pg.evaluate('()=>{step();running=false;cancelPendingSave();}')
      if (i+1)%6==0 or i+1==a.days:
       m=pg.evaluate(obs)
       if a.mode=='follow' and i+1==42:
        old=out['natural']['candidate']['final'];assert all(old[k]==m[k] for k in ['day','pop','signed','wholeHouseArrivals','paid','visits','newActiveLeases']),[old,m]
       if a.mode=='follow' and i+1<=42:continue
       history.append({k:m[k] for k in ['day','pop','births','deaths','entrants','issued','landed','rejected','underway','signed','wholeHouseArrivals','paid','landlord','municipal']});print(arm,history[-1],flush=True)
     container[arm]['final']=pg.evaluate(obs)
     if arm=='candidate' and a.mode!='follow':container[arm]['ownerDecisionEvidence']=pg.evaluate('()=>window.rentObs217')
    assert not errs,errs;out.setdefault('pageErrors',{})[a.mode+':'+arm]=errs;save();ctx.close()
  finally:browser.close();http.shutdown()
if __name__=='__main__':main()
