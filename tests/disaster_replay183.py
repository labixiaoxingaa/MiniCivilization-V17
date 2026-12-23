"""Replay the observed 120-person opening; no real saves, network models or forced events."""
import argparse, json, os, sys, tempfile, threading
from pathlib import Path
from diag_evolution import Quiet, server, sync_playwright
ROOT=Path(__file__).resolve().parents[1]
DAYS=[2,7,13,31,61,121,301,601,901,1201,1501,1657,1723,1753,1765,1783,1789,1795,1801,1807,1813,1831,1891]
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--baseline',action='store_true');ap.add_argument('--profile',choices=['original','B','C','D','E','F','G','safe','active'],default='active');ap.add_argument('--safe-profile',action='store_true',help='telemetry-only fallback overlay; original behaviors preserved');ap.add_argument('--season-trial',action='store_true',help='in-memory branch only: test prepaid physical stock with two or three days lead time');ap.add_argument('--output',type=Path,required=True);args=ap.parse_args()
 if args.output.exists():raise ValueError('Use a new output path')
 a=ROOT/'系统审计-20261222';qa=a/'独立验收';back=ROOT/'_backup-before-causal-audit-20261222'
 profile='original' if args.baseline else 'safe' if args.safe_profile else 'C' if args.season_trial else args.profile
 overlays={'original':back,'B':qa/'冻结B变更文件','C':qa/'冻结C变更文件','D':a/'冻结D变更文件','E':a/'冻结E变更文件','F':a/'冻结F变更文件','G':a/'冻结G变更文件','safe':a/'保守默认变更文件','active':ROOT}
 overlay=overlays[profile]; orig=json.loads((qa/'候选C入口指纹.json').read_text(encoding='utf8'))['before']
 def get(name):
  if (overlay/name).is_file():return (overlay/name).read_bytes()
  if profile!='active' and (back/name).is_file():return (back/name).read_bytes()
  return (ROOT/name).read_bytes()
 html=get('index.html').decode('utf8');import re
 bundle={name:get(name) for name in ['index.html']+re.findall(r'<script src="([^"]+)"',html)}
 obs=ROOT/'观察记录'/'20261222152011514-pmzvfy84'/'运行进度.jsonl';same={}
 if obs.is_file():
  for line in obs.open(encoding='utf8'):
   r=json.loads(line)
   if r['day'] in DAYS:same[r['day']]={k:r[k] for k in ('population','births','deaths','food','wood','gifts','trades')}
   if r['day']>=max(DAYS):break
 if args.season_trial:
  k='valleyLife.js';text=bundle[k].decode('utf8');assert text.count('if(days>=2&&!shortage().length){if(h.foodDecision')==1
  text=text.replace('if(days>=2&&!shortage().length){if(h.foodDecision',"""if(days>=2&&!shortage().length && seasonGrainRisk180() && t?.knowledge.includes('trade') && days<4 &&
     !(incoming.get(id)||[]).length && adult?.alive && !adult.transit10 && !lineageInTransit(adult)){
   const budget=discretionaryCash148(adult);
   if(budget>0){
    const offer=retailQuote(adult,t,'food');
    if(offer?.days>=2 && offer.days<=3 && days>=offer.days && days<offer.days+1){
      const wanted=Math.min(3,Math.max(0,Math.floor(offer.f.stock)-4),Math.ceil((2+offer.days-days)*need),Math.floor(budget/offer.cost));
      if(wanted>=1 && retailBuy(adult,t,'food',wanted,budget,offer)){
       const e=v.seasonPreorder183??={orders:0,units:0,paid:0}; e.orders++;e.units+=wanted;e.paid+=wanted*offer.cost;
       write('reserveOrder','季节风险期，按真实到货期购买已有口粮。',{eta:day+offer.days});continue;
      }
    }
   }
  }
  """+'if(days>=2&&!shortage().length){if(h.foodDecision')
  bundle[k]=text.encode('utf8')
 result={'initial':120,'seed':2026,'map':96,'baseline':args.baseline,'season_trial':args.season_trial,'safe_profile':args.safe_profile,'profile':('D' if args.season_trial else profile),'complete':False,'snapshots':[],'errors':[]}
 import hashlib
 result['source_files']={k:hashlib.sha256(v).hexdigest() for k,v in bundle.items()}
 finalprofile=result['profile']; want=None
 if finalprofile in ('E','F','G'):want=json.loads((a/('候选'+finalprofile+'指纹.json')).read_text(encoding='utf8'))[finalprofile]
 if finalprofile=='D':want=json.loads((a/'120人灾年-隔离提前订粮试验.json').read_text(encoding='utf8'))['source_files']
 if finalprofile in ('B','C'):want=json.loads((qa/('候选'+finalprofile+'入口指纹.json')).read_text(encoding='utf8'))[finalprofile]
 if finalprofile=='original':want=orig
 if want is not None:assert all(want[k]==h for k,h in result['source_files'].items()),'profile fingerprint mismatch'

 def save():args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);p=b.new_page()
  def route(r):
   name=r.request.url.split('?',1)[0].rsplit('/',1)[-1] or 'index.html'
   if name in bundle:r.fulfill(body=bundle[name],content_type='text/html; charset=utf-8' if name=='index.html' else 'application/javascript; charset=utf-8')
   else:r.continue_()
  p.route('**/*',route);p.on('pageerror',lambda e:result['errors'].append(str(e)));p.goto('http://127.0.0.1:%s/'%http.server_port);p.wait_for_function('!restoring')
  p.evaluate("""()=>{running=false;valley3D?.enable(false);$('seed').value=2026;$('worldSize').value=96;$('initial').value=120;init();running=false;cancelPendingSave();window.audit183={residentDays:0,missed:0,shortfall:0,floorTownDays:0,townDays:0}}""")
  for end in DAYS:
   p.evaluate("""end=>{while(day<end&&people.length){step();cancelPendingSave();const a=window.audit183;for(const p of people){const m=p.lastMeal28;if(!m||m.day!==day)continue;a.residentDays++;if(m.required>m.eaten+1e-8){a.missed++;a.shortfall+=m.required-m.eaten;}}for(const t of activeTribes()){a.townDays++;if(t.stock.money<fiscalCushion161(t,livingMembers(t)))a.floorTownDays++;}}}""",end)
   row=p.evaluate("""()=>{const v=totals(),l=lifeBook();return{day,population:v.population,births,deaths,food:v.food,wood:v.wood,gifts,trades,treasury:v.treasury,newcomers:economy.newcomers||0,pantry:Object.values(l.houses).reduce((n,h)=>n+(h.store||0),0),seller:economy.firms.filter(f=>f.sector==='food').reduce((n,f)=>n+f.stock,0),public:activeTribes().reduce((n,t)=>n+(t.stock?.food||0),0),drought,causes:{...lineagePopulationBook().deathCauses},economyAudit:{knowledge:techDiscoveries,railTiles:railways.size,directWater:economy.utilities10?.waterDelivered||0,directElectric:economy.utilities10?.powerDelivered||0,lessonSeats:economy.education145?.lessonSeats||0,stations:Object.values(economy.transit10?.lines||{}).map(l=>({mode:l.mode,town:l.town,boarded:l.boarded||0,arrived:l.completed||0})),firms:economy.firms.map(f=>({id:f.id,town:f.tribe,sector:f.sector,cash:f.money||0,inventory:f.stock||0,profit:f.profit||0,shifts:f.shifts||0})),towns:tribes.map(t=>({id:t.id,gdp30:t.modern16?.metro17?.month?.gdp||0,cash:t.stock?.money||0,days:t.modern16?.metro17?.rows?.length||0,industrial:t.modern16?.flows||{}}))},preorders:l.seasonPreorder183||null,urgentStore:l.urgentStoreMeals183||0,urgentFish:riverFoodBook176().urgentLandings183||0,...audit183}}""")
   ref=same.get(end);row['matches_observed_fields']=None if not ref else {k:abs(row[k]-v)<1e-6 for k,v in ref.items()}
   assert row['population']==120+row['births']-row['deaths']+row['newcomers'],row
   result['snapshots'].append(row);save();print(end,row['population'],row['deaths'],row['missed'],row['matches_observed_fields'],flush=True)
  result['complete']=True;save();b.close();http.shutdown();assert not result['errors']
if __name__=='__main__':main()