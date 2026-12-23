"""Causal ablation for advance housing planning, no changes to frozen candidate.
Usage: python -B tests/population_housing_ablation.py [--days 600] [--seed 2026]
All three arms snapshot the same historical baseline + explicitly named overlays.
"""
from pathlib import Path
import argparse, hashlib, json, subprocess, sys, tempfile, threading
from population_causal_audit import server, sync_playwright, Quiet, root
POP={'civilClock169.js','lineageWorld.js','continuity28.js'}
PREP="""function futureRoomDemandExperiment(p,q){
 if(p.age<30||q.age<30||p.age>100||q.age>100||!p.home||p.home!==q.home)return false;
 if([p,q].some(a=>day-(a.lastBirth??-999)<birthInterval16(a)*calendarScale169()))return false;
 if(coupleChildCount(p,q)>=8)return false;
 return !lineageVacancy(lineageDwelling(p.home),0,0,null,false,null);
}
"""
INJECT="""()=>{
 const m=window.__housing={plan:0,youngPlan:0,opened:0,youngOpened:0,renewed:0,youngRenewed:0,publicAsked:0,youngPublicAsked:0,youngEligibleDays:0,youngAgeBlocked:0,observations:0};
 const origPlan=window.homeRoomPlan26;
 window.homeRoomPlan26=function(a,b){
  const young=Math.min(a.age,b.age)<36;
  m.plan++;if(young)m.youngPlan++;
  const h=lineageDwelling(a.home),old=!!h?.roomWork26,v=origPlan.apply(this,arguments);
  if(!old&&h?.roomWork26){m.opened++;if(young)m.youngOpened++;}
  if(old&&v){m.renewed++;if(young)m.youngRenewed++;}
  return v;
 };
 const pub=window.urbanFamilyRoomNeed;
 window.urbanFamilyRoomNeed=function(a,b){m.publicAsked++;if(Math.min(a.age,b.age)<36)m.youngPublicAsked++;return pub.apply(this,arguments);};
 const stat=window.birthStatus17;window.birthStatus17=function(a,b){
  const v=stat.apply(this,arguments);
  if(Math.min(a.age,b.age)>=30&&Math.min(a.age,b.age)<36&&Math.max(a.age,b.age)<=100){
   if(v==='ready')m.youngEligibleDays++;if(v==='ageMismatch')m.youngAgeBlocked++;
  }
  return v;
 };
 window.__hs=()=>({day,pop:people.length,births,deaths,immigration:economy.newcomers||0,housing:housing(),extensions:homeRoomSummary26(),...m});
}"""
def run_arm(args):
 arm=args.arm;backup=root/'_backup-before-causal-audit-20261222';r={'arm':arm,'seed':args.seed,'initial':80,'days':args.days,'snapshots':[],'complete':False}
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  dst=Path(tmp)/'source';dst.mkdir();dg=hashlib.sha256()
  for f in sorted(root.iterdir()):
   if not f.is_file() or f.suffix.lower() not in {'.js','.html','.css'}:continue
   src=(backup/f.name) if (backup/f.name).is_file() and not (arm!='baseline' and f.name in POP) else f
   raw=src.read_bytes()
   if arm=='preplan' and f.name=='index.html':
    old=b"if(status==='beds'&&observerMode"
    assert raw.count(old)==1
    raw=raw.replace(b'function finishDay(){',PREP.encode()+b'function finishDay(){').replace(old,b"if((status==='beds'||(status==='ageMismatch'&&futureRoomDemandExperiment(p,partner)))&&observerMode")
   (dst/f.name).write_bytes(raw);dg.update(f.name.encode()+b'\0'+hashlib.sha256(raw).digest())
  r['sourceSHA256']=dg.hexdigest();server.ROOT=dst;server.OBSERVATION_ROOT=Path(tmp)/'logs'
  threading.Thread(target=http.serve_forever,daemon=True).start(); browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
  page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('http://127.0.0.1:%d/'%http.server_port);page.wait_for_timeout(700)
  page.evaluate("seed=>{running=false;valley3D?.enable(false);cancelPendingSave();$('seed').value=seed;$('initial').value=80;$('worldSize').value='96';init();running=false;cancelPendingSave();}",args.seed)
  page.evaluate(INJECT)
  for t in sorted({0,2,min(30,args.days),min(100,args.days),min(250,args.days),min(500,args.days),args.days}):
   while page.evaluate('day')<t and page.evaluate('people.length'):
    page.evaluate('t=>{for(let i=0;i<25&&day<t&&people.length;i++)step();cancelPendingSave();}',t)
   s=page.evaluate('window.__hs()');assert s['pop']==80+s['births']-s['deaths']+s['immigration']
   r['snapshots'].append(s);r['errors']=errors
   outfile=root/'tests'/('population_housing_'+arm+'.json')
   outfile.write_text(json.dumps(r,ensure_ascii=False,indent=2),encoding='utf8')
   print(arm,t,s['youngPlan'],s['youngOpened'],s['extensions'],s['housing'],s['immigration'],flush=True)
  browser.close();http.shutdown();assert not errors,errors;r['complete']=True
  outfile.write_text(json.dumps(r,ensure_ascii=False,indent=2),encoding='utf8')
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--arm',choices=['baseline','agefix','preplan']);ap.add_argument('--seed',type=int,default=2026);ap.add_argument('--days',type=int,default=600);args=ap.parse_args()
 if args.arm:run_arm(args)
 else:
  ps=[subprocess.Popen([sys.executable,'-B',__file__,'--arm',arm,'--seed',str(args.seed),'--days',str(args.days)]) for arm in ['baseline','agefix','preplan']]
  codes=[p.wait() for p in ps];assert not any(codes),codes
