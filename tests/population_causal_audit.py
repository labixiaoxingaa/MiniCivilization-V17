"""Replay population eligibility on the real web entry point (isolated Edge profile).
python -B tests/population_causal_audit.py [--seed 2026] [--days 4000] [--output PATH]
Default: fast boundary tests only. --days runs without policy or resource injections.
"""
from pathlib import Path
import argparse, json, sys, tempfile, threading, time
root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
import server
from playwright.sync_api import sync_playwright

class Quiet(server.Handler):
    def log_message(self, *args): pass

BOUNDARY = """() => {
 const checks=[];const eq=(k,a,b)=>{if(a!==b)throw Error(k+': '+JSON.stringify(a)+' != '+JSON.stringify(b));checks.push(k);};
 const start=day, oldCal=economy.calendar169;
 try {
  economy.calendar169=360;
  const h=buildings.find(b=>b.type==='house');
  if(!h)throw Error('seed has no test home');
  // Isolated fixture only. The untouched natural run calls init() again.
  h.stage=7; if(!lineageVacancy(h))throw Error('no test vacancy after fixture setup');
  const specimen=people.find(a=>a.alive);
  const resident=(id,other)=>({...specimen,id,partner:other,alive:true,age:36,ageDays:0,lastBirth:-99999,
    children:[],parents:[],home:h.id,x:h.x,y:h.y,food:20,hunger:0,nutrition28:0,health:100,
    transit10:null,expecting169:null});
  const a=resident(-10000,-10001),b=resident(-10001,-10000);
  const full=buildings.find(hh=>hh.type==='house'&&hh.id!==h.id&&lineageVacancy(hh)===0);
  if(!full)throw Error('seed did not provide a full house in this boundary fixture');
  a.home=b.home=full.id;a.age=35;b.age=36;
  eq('planning allowed for crowded reciprocal pair before eligibility',needsAdvanceFamilyRoom17(a,b),true);
  eq('planned home does not change forecast',birthStatus17(a,b),'ageMismatch');
  eq('planned home does not start pregnancy',conceptionDecision169(a,b,3),false);
  eq('no pending pregnancy after housing plan',!!a.expecting169,false);
  a.age=29;eq('no child leads planning',needsAdvanceFamilyRoom17(a,b),false);a.age=35;
  b.age=101;eq('upper age limit on advance planning',needsAdvanceFamilyRoom17(a,b),false);b.age=36;
  a.lastBirth=day;eq('spacing retained in advance planning',needsAdvanceFamilyRoom17(a,b),false);a.lastBirth=-99999;
  a.partner=null;eq('mutual partnership required for planning',needsAdvanceFamilyRoom17(a,b),false);a.partner=b.id;
  a.home=h.id;eq('same home required for planning',needsAdvanceFamilyRoom17(a,b),false);b.home=h.id;
  eq('vacant home needs no plan',needsAdvanceFamilyRoom17(a,b),false);
  a.age=b.age=36;eq('ordinary mature household not anticipatory',needsAdvanceFamilyRoom17(a,b),false);
  eq('real day-close recorded preparation separately',(lineagePopulationBook().birthDecisions.housing_preparation||0)>0,true);
  for(const [year,low] of [[360,36],[120,30]]){
   economy.calendar169=year;
   eq('minimum '+year,civilParentAgeMin169(),low);
   for(const age of [29,30,31,35,36,99,100,101]){
    const yes=age>=low&&age<=100; a.age=age;b.age=50;delete a.expecting169;
    eq(year+' eligibility '+age,!!familyAge17(a),yes);
    eq(year+' forecast '+age,birthStatus17(a,b),yes?'ready':'ageMismatch');
    const delivered=conceptionDecision169(a,b,3);
    eq(year+' decision '+age,year===360?!!a.expecting169:delivered,yes);
   }
   a.age=50;b.age=low-1;delete a.expecting169;
   eq(year+' partner gate',birthStatus17(a,b),'ageMismatch');
   eq(year+' partner actual',conceptionDecision169(a,b,3),false);
   eq(year+' no ineligible start',!!a.expecting169,false);
  }
  economy.calendar169=360; a.age=b.age=36;
  b.home=null;eq('cohabitation',birthStatus17(a,b),'separate');b.home=h.id;
  a.home=b.home=-12345;eq('actual dwelling vacancy',birthStatus17(a,b),'beds');a.home=b.home=h.id;
  a.health=44;eq('health detail',familyNeedsReason28(a,b),'health');eq('health',birthStatus17(a,b),'needs');a.health=100;
  a.hunger=1;eq('hunger detail',familyNeedsReason28(a,b),'nutrition');eq('nutrition',birthStatus17(a,b),'needs');a.hunger=0;
  a.transit10={};eq('in transit detail',familyNeedsReason28(a,b),'travel');a.transit10=null;
  const store=lifeBook().houses[h.id];store.store=0;a.food=b.food=0;
  eq('reserve detail',familyNeedsReason28(a,b),'reserve');
  store.store=10;a.x=b.x=h.x>W/2?1:W-2;a.y=b.y=h.y>H/2?1:H-2;
  eq('unreachable pantry detail',familyNeedsReason28(a,b),'pantryAccess');
  a.x=b.x=h.x;a.y=b.y=h.y;eq('reachable pantry available',familyNeedsReason28(a,b),null);
  store.store=0;a.food=Math.max(5,(baselineFoodNeed(a)+baselineFoodNeed(b))*3);b.food=0;
  const kid={...a,id:-12000,age:8,food:0};registry.set(kid.id,kid);a.children=[kid.id];
  eq('dependent shortfall detail',familyNeedsReason28(a,b),'dependentMeals');registry.delete(kid.id);a.children=[];
  a.food=b.food=20;warCampaigns.push({phase:'mobilizing',attacker:a.tribeId,defender:null,attackers:[a.id],defenders:[]});
  eq('public duty detail',familyNeedsReason28(a,b),'duty');warCampaigns.pop();
  const report=familyReadinessTrace142();eq('needs explain every pair',Object.values(report.needReasons).reduce((s,v)=>s+v,0),report.needs);
  a.lastBirth=day;eq('interbirth interval',birthStatus17(a,b),'interval');a.lastBirth=-99999;
  eq('starts gestation, not immediate birth',conceptionDecision169(a,b,3),false);
  eq('270-day due date',a.expecting169.due,start+270);
  day=start+269;a.age=b.age=101;eq('pending not requalified',birthStatus17(a,b),'waiting');
  eq('no early delivery',conceptionDecision169(a,b,3),false);
  day=start+270;eq('eligible for delivery',birthStatus17(a,b),'due');
  eq('delivery date honoured',conceptionDecision169(a,b,3),true);
  const newborn={age:0,ageDays:0};let elapsed=0;
  while(newborn.age<36&&elapsed<=3000){civilAgeResident169(newborn);elapsed++;}
  eq('earliest calendar eligibility age 36',elapsed,2880);
  eq('earliest completed local parenthood',elapsed+270,3150);
  return {checks:checks.length,calendarBirthEligibility:elapsed,earliestCompletedParenthood:elapsed+270};
 } finally {day=start;economy.calendar169=oldCal;}
}"""

TRACK = """() => {
 const local=new Map(),everParents=new Set();let first=null;
 const reg=window.crossKinRegisterBirth24;
 window.crossKinRegisterBirth24=function(child,a,b){
   local.set(child.id,day);
   for(const p of [a,b])if(local.has(p.id)){
    everParents.add(p.id);if(!first)first={day,parent:p.id,parentBorn:local.get(p.id),child:child.id};
   }
   return reg.apply(this,arguments);
 };
 window.__populationEvidence=()=>{
  const hist=[...local.keys()].map(k=>registry.get(k)).filter(Boolean),live=hist.filter(p=>p.alive);
  return {day,population:people.length,births,deaths,immigrants:economy.newcomers||0,natural:births-deaths,
    locallyRegistered:local.size,locallyAlive:live.length,locallyWorkingAge:live.filter(p=>p.age>=30).length,
    locallyParentAge:live.filter(familyAge17).length,everLocalParents:everParents.size,first,
    family:familyReadinessTrace142()};};
}"""

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--days',type=int,default=0);ap.add_argument('--seed',type=int,default=2026)
    ap.add_argument('--output',type=Path);args=ap.parse_args();res={'seed':args.seed,'target':args.days,'snaps':[],'errors':[]}
    with tempfile.TemporaryDirectory() as tmp, server.WorldServer(('127.0.0.1',0),Quiet) as http, sync_playwright() as pw:
        server.OBSERVATION_ROOT=Path(tmp)
        threading.Thread(target=http.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
        page=browser.new_page(viewport={'width':1280,'height':720})
        page.on('pageerror',lambda e:res['errors'].append(str(e)))
        page.goto('http://127.0.0.1:%d/'%http.server_port);page.wait_for_timeout(1000)
        reset="""seed=>{running=false;valley3D?.enable(false);cancelPendingSave();$('seed').value=seed;
          $('initial').value=80;$('worldSize').value='96';init();running=false;cancelPendingSave();return people.length;}"""
        page.evaluate(reset,2026);page.evaluate('step();step();cancelPendingSave()');res['boundary']=page.evaluate(BOUNDARY)
        print('BOUNDARY',json.dumps(res['boundary']),flush=True)
        if args.days:
            # Reset after all controlled boundary cases; no artificial births/food/beds in this run.
            res['initial']=page.evaluate(reset,args.seed);page.evaluate(TRACK)
            begin=time.monotonic();mark=0
            while True:
                s=page.evaluate('window.__populationEvidence()')
                if s['day']>=mark or not s['population'] or s['day']==args.days:
                    assert s['population']==res['initial']+s['births']-s['deaths']+s['immigrants'],s
                    assert s['locallyRegistered']==s['births'],s
                    if s['first']: assert s['first']['day']-s['first']['parentBorn']>=3150,s
                    res['snaps'].append(s);mark=s['day']+250
                    print('NATURAL',json.dumps(s),flush=True)
                if not s['population'] or s['day']>=args.days:break
                page.evaluate("""end=>{for(let i=0;i<25&&day<end&&people.length;i++)step();cancelPendingSave();}""",args.days)
            res['wall']=round(time.monotonic()-begin,2)
        browser.close();http.shutdown()
    assert not res['errors'],res['errors']
    if args.output: args.output.write_text(json.dumps(res,ensure_ascii=False,indent=2),encoding='utf-8')
if __name__=='__main__': main()
