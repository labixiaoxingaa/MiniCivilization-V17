"""Controlled entry-point regression for the optional, non-default civilian infrastructure overlay."""
from pathlib import Path
import tempfile, sys, json, threading, argparse,hashlib
from urllib.parse import urlparse,unquote
HERE=Path(__file__).resolve().parent
ROOT=next(p for p in HERE.parents if (p/'index.html').is_file() and (p/'server.py').is_file())
sys.path.insert(0,str(ROOT))
import server
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument('--days',type=int,default=0)
parser.add_argument('--seed',type=int,default=2026)
parser.add_argument('--baseline',action='store_true')
parser.add_argument('--phase',action='store_true')
args=parser.parse_args()
snapdir=HERE/'frozen_web';manifest=json.loads((snapdir/'sha256.json').read_text(encoding='utf-8')); blobs={k:(snapdir/k).read_bytes() for k in manifest};assert all(hashlib.sha256(v).hexdigest()==manifest[k] for k,v in blobs.items()); signature=hashlib.sha256(json.dumps(manifest,sort_keys=True).encode()).hexdigest()
if args.phase:
 from phase_patch212 import patch_phase
 blobs=patch_phase(blobs)
class Quiet(server.Handler):
 def log_message(self,*a):pass
fixture=r"""()=>{
const log=[], result={checks:log}, ck=(name,v)=>{if(!v)throw Error(name);log.push(name);};
$('seed').value=2026;$('initial').value=80;$('worldSize').value='96';init();running=false;valley3D?.enable(false);cancelPendingSave();
for(let i=0;i<20;i++)step(); const t=activeTribes().sort((a,b)=>livingMembers(b).length-livingMembers(a).length)[0];
for(const k of ['craft','machinery','rail','power'])if(!t.knowledge.includes(k))t.knowledge.push(k);
const s=ensureStock(t);Object.assign(s,{wood:300,money:300,metal:300});railways.clear();transport.loads=[];transport.arrivals=[];
const S=window.origSite211(t,'substation');ck('old placement accepts legal land without a generator',!!S);
const home=buildings.find(b=>b.type==='house'&&v9SiteTown(b)===t.id&&householdGroups().has(b.id));
ck('house requiring real power exists',!!home);ck('new placement rejects generatorless catchment',!v10UtilityProjectSite(t,'substation'));
// Add a real generator building, not virtual energy in a grid ledger.
let wheel=null;for(const c of cells.filter(c=>v9SiteTown(c)===t.id&&dist(c,S)<6).sort((a,b)=>dist(a,S)-dist(b,S)))if(wheel=makeBuilding('waterwheel',c.x,c.y))break;
ck('real waterwheel site built in controlled catchment',!!wheel);networkChanged();day++;
const Q=v10UtilityProjectSite(t,'substation');ck('eligible feeder with source and load is offered',!!Q);
const probe={...Q,id:'qa-selected',w:buildingTypes.substation.w,h:buildingTypes.substation.h};
ck('eligible feeder reaches real source',Number.isFinite(v10ConnectedUtility(probe,wheel,22)));
ck('eligible feeder reaches occupied home',buildings.some(b=>b.type==='house'&&householdGroups().has(b.id)&&Number.isFinite(v10ConnectedUtility(probe,b,20))));
const op=livingMembers(t).find(p=>p.age>=30&&!p.transit10&&!lineageInTransit(p));const def=V10_UTILITIES.substation;
const works={utility:Q,wood:def.wood,money:def.money,labor:def.labor,used:def.labor,escrow:{wood:def.wood,money:0},workers:{[op.id]:def.labor}};
ck('real commissioned distribution building',v10UtilityProjectFinish(t,works));const sub=buildings.find(b=>b.type==='substation'&&b.x===Q.x&&b.y===Q.y);
day++;v10UtilityBegin();utilities(t,livingMembers(t));const gen=t.grid.kwh;v10AllocatePower();ck('unattended present source cannot deliver',gen>0&&t.grid.delivered===0);
day++;v10UtilityBegin();Object.assign(op,{x:sub.x,y:sub.y,health:95,food:8,hunger:0,energy:1});const startingWallet=op.money;
v10UtilityShift(op,sub,t);v10UtilityShift(op,sub,t);ck('same-day operator paid only once',Math.abs(op.money-startingWallet-1.1)<1e-7);
utilities(t,livingMembers(t));v10AllocatePower();ck('metered end-load receives physically generated power',t.grid.delivered>0&&t.grid.delivered<=t.grid.kwh+1e-7);
result.powerSite={old:S,selected:Q,generator:wheel.id,station:sub.id,actualGeneration:t.grid.kwh,metered:t.grid.delivered,pay:1.1};

if(typeof infraAfterPhase212==='function'){
 day++;v10UtilityBegin();Object.assign(op,{x:sub.x,y:sub.y});v10UtilityShift(op,sub,t);infraAfterPhase212('day');ck('service receipt names the actual operator at the real station',v10UtilitySite(sub).handoff212?.person===op.id&&v10UtilitySite(sub).handoff212.day===day);
 op.x=0;op.y=0;ck('operator actually left before closing',!commuteOnSite(op,sub));utilities(t,livingMembers(t));v10AllocatePower();ck('physically completed shift can settle after worker leaves',t.grid.delivered>0&&t.grid.delivered<=t.grid.kwh+1e-7);
 result.phasePower={afterNightDeparture:t.grid.delivered,generated:t.grid.kwh};
 day++;v10UtilityBegin();utilities(t,livingMembers(t));v10AllocatePower();ck('yesterday handoff cannot deliver on a new day',t.grid.delivered===0);
 day++;v10UtilityBegin();op.x=sub.x;op.y=sub.y;v10UtilityShift(op,sub,t);op.x=0;op.y=0;infraAfterPhase212('day');utilities(t,livingMembers(t));v10AllocatePower();ck('wage without physical phase handoff is not delivery',t.grid.delivered===0);
}
const defs=buildingTypes.workshop, mw=defs.w,mh=defs.h,len=15; let x0,y0;
outer:for(let yy=3; yy<H-4-mh;yy++)for(let xx=3;xx<W-len-4-mw;xx++){
 let ok=true; for(let y=yy-1;y<=yy+mh+1;y++)for(let x=xx-1;x<xx+len+mw+1;x++){
  const c=cellAt(x,y);if(!c||c.water||c.building||roads.has(tileKey(x,y))||waterways().includes(x)){ok=false;break;}}
 if(ok){x0=xx;y0=yy;break outer;}}
ck('isolated flat test region found',x0!=null);
for(let y=y0-1;y<=y0+mh+1;y++)for(let x=x0-1;x<x0+len+mw+1;x++){const k=tileKey(x,y);territory[k]=t.id;claims[k]=t.id;}
const a=makeBuilding('workshop',x0,y0+1),b=makeBuilding('workshop',x0+len-1,y0+1);ck('two real industrial premises',a&&b);
const path=Array.from({length:len},(_,i)=>tileKey(x0+i,y0));for(const k of path)pavement(k);
networkChanged();const plan=streetFreightPlan(a,b);ck('road plan exists',!!plan);
ck('physically valid initial untracked corridor '+JSON.stringify({x0,y0,path:plan.path,exp:path,checks:plan.path.map(k=>[k,railRoad210(t,k),cells[k].building,territory[k],claims[k]]),from:plan.fromSite,to:plan.toSite}),railPath210(t,plan.path)&&plan.path.length<=12&&plan.path.every(k=>!railways.has(k)));
const endpoints=[plan.path[0],plan.path.at(-1)];result.corridor={actual:plan.path.length,ends:endpoints,from:a.id,to:b.id};
const p=livingMembers(t).find(o=>o.age>=30&&!campaignAssignment(o)&&!lineageInTransit(o)&&!o.finance?.owner&&!careerCommitment143(o));ck('real available builder',!!p);
Object.assign(p,{x:cells[endpoints[0]].x,y:cells[endpoints[0]].y,food:12,health:95,hunger:0,energy:1});
const resetBuilder=()=>{p.food=12;p.hunger=0;p.health=95;p.energy=1;};
const send=()=>{s.wood-=4;ck('real shipment dispatched',dispatchCargo(a,b,t,'wood',4,'audit sender','audit receiving town'));
 const load=transport.loads.find(o=>o.from==='audit sender');ck('physical freight pending',!!load);const id=load.id,mode=load.mode;
 for(let i=0;i<24&&transport.loads.some(o=>o.id===id);i++){day++;receiveCargo();}
 ck('dated delivery receipt',transport.arrivals.some(o=>o.id===id));return mode;};
const townCash=s.money,wood0=s.wood;ck('first delivery by road cart',send()==='cart');
railManage210(t);ck('single receipt cannot open rail work',!t.cargoPlatformWork211&&!t.route12);
ck('second delivery by road cart',send()==='cart');ck('real cargo quantity conservation '+JSON.stringify({wood0,now:s.wood,receipts:transport.arrivals}),Math.abs(s.wood-wood0)<1e-7);
ck('two different physical receipt dates',new Set(railRecent210(t).map(x=>x.day)).size>=2);
ck('old rail cannot see a supply of initial legal terminals',!originalDemands211(t).length);
const m=s.money;s.money=0;railManage210(t);ck('cash floor denies initial transfer platforms',!t.cargoPlatformWork211);s.money=m;
const priorWood=s.wood,priorMetal=s.metal,priorMoney=s.money,priorWallet=p.money;
railManage210(t);const job=t.cargoPlatformWork211;ck('funded first-platform project opened without initial rail',!!job);
ck('not yet a real railway or a station',!railStation210(t,endpoints[0])&&!railways.has(endpoints[0]));
const take=(action)=>{const rows=[];routeWork12(p,rows);const r=rows.find(x=>x.name===action);if(!r)throw Error('work choice unavailable '+action+' '+day+' '+JSON.stringify(t.railStatus210));return r.perform();};
for(let i=0;i<4;i++){day++;resetBuilder();const q=job.nodes.find(z=>z.done<2);p.x=cells[q.tile].x;p.y=cells[q.tile].y;
 ck('arrival and paid construction shift '+i,take('修建货运换装站台')===true);
 if(i===0)ck('partial station not registered',!railStation210(t,q.tile));
 const same=[];routeWork12(p,same);ck('one worker not double booked '+i,!same.some(z=>z.name==='修建货运换装站台'));}
ck('two distinct freight-only platforms delivered',endpoints.every(k=>railStation210(t,k)&&!railStation210(t,k,true)));
ck('platform wages and materials conserved',Math.abs(priorMoney-s.money-3.2)<1e-6&&Math.abs(p.money-priorWallet-3.2)<1e-6&&s.wood===priorWood-4&&s.metal===priorMetal-2);
day++;resetBuilder();p.x=cells[endpoints[0]].x;p.y=cells[endpoints[0]].y;railManage210(t);const j=t.route12;ck('original full-track escrow opens',!!j?.cert210);
const lay=j.need;for(let i=0;i<lay;i++){day++;resetBuilder();const k=j.tiles[j.used];p.x=cells[k].x;p.y=cells[k].y;
 ck('paid physical laying shift '+i,take('铺设轨道')===true);}
ck('track is continuous in the real graph',plan.path.every(k=>railways.has(k)));
ck('full track budget conserved',Math.abs(priorMoney-s.money-(4+lay)*.8)<1e-6&&Math.abs(p.money-priorWallet-(4+lay)*.8)<1e-6&&s.wood===priorWood-4-lay&&s.metal===priorMetal-2-.5*lay);
ck('freight physically delivered by train',send()==='train');result.freight={lineTiles:lay,platforms:2,stationShifts:4,laid:lay,wages:(4+lay)*.8,lastArrival:transport.arrivals.find(o=>o.mode==='train')?.amount};
// Count only genuine queueing evidence: active line, that resident's request today, actual stop and a currently paid employment relation.
const firm={id:909810,x:b.x,y:b.y,tribe:t.id,sector:'food',money:20,stock:12,wage:3};economy.firms.push(firm);finance(p).job=firm.id;
const dwell=cells.filter(c=>dist(c,cells[endpoints[0]])<5).sort((c,z)=>dist(c,cells[endpoints[0]])-dist(z,cells[endpoints[0]])).map(c=>[c.x,c.y]);let respHome=null;
for(const [xx,yy] of dwell){const h=makeBuilding('house',xx,yy);if(h){respHome=h;break;}}ck('real home next to boarding district',!!respHome);networkChanged();p.home=respHome.id;const pair=v10TransitEndpoint(p,firm);ck('valid bus commute pair',!!pair);
const book=v10TransitBook(),id='qa211',line=book.lines[id]={id,town:t.id,active:true,mode:'bus',stops:[pair.a,pair.b],waiting142:{}};
p.commute={day,firm:firm.id,status:'waiting'};p.x=cells[pair.a].x;p.y=cells[pair.a].y;
const count=()=>Object.values(book.demand).flatMap(r=>r.records).filter(o=>o.person===p.id&&o.day===day).length, before=count();
v10TransitObserve();ck('unconfirmed waiting label not counted',count()===before);
line.waiting142[p.id]={id:p.id,stop:pair.a,target:pair.b,firm:firm.id,day};p.transitWait142={line:id,stop:pair.a,target:pair.b,day};
originalObserve211();ck('old sampler misses verified waiting',count()===before);
v10TransitObserve();v10TransitObserve();ck('confirmed queue counted once',count()===before+1);ck('record is not a completed ride',line.boarded==null&&line.completed==null);
result.bus={qualified:count()-before,boardingsCreated:0};
if(typeof infraAfterPhase212==='function'){
 delete book.lines[id];delete p.transitWait142;const stops=path.slice(0,9),st=stops[0],end=stops.at(-1);firm.x=cells[end].x;firm.y=cells[end].y;
 const drv=livingMembers(t).find(o=>o!==p&&o!==op&&o.age>=30&&!o.finance?.owner&&!careerCommitment143(o)&&!campaignAssignment(o)&&!lineageInTransit(o));
 ck('genuine eligible second resident for driver',!!drv);for(const z of [p,drv])Object.assign(z,{x:cells[st].x,y:cells[st].y,food:9,health:95,hunger:0,energy:1,money:15});finance(p).contract25={state:'在职'};
 const bb={line:{a:st,b:end,mode:'bus'},wood:8,money:14,labor:6,used:6,workers:{[drv.id]:6},escrow:{wood:8,money:0}};ck('real commissioned bus in service-window fixture',v10TransitProjectFinish(t,bb));const bl=Object.values(book.lines).at(-1);
 day++;trafficDayBegin();v10TransitBegin();ck('eligible passenger actually queues',v10TryCommute(p,firm));v10TransitDuty(drv,bl,t);ck('driver present at vehicle',v10PhysicalDriver142(bl));
 const beforeWallet=p.money;infraAfterPhase212('day');const distance=bl.index,paid=bl.wages,trips=bl.trips,fare=bl.fares;
 ck('real departure with ticket',bl.boarded===1&&fare===.35&&Math.abs(beforeWallet-p.money-.35)<1e-7&&distance>0);
 infraAfterPhase212('eve');v10TransitClose();ck('no repeat daily movement or second fare/pay',distance===bl.index&&bl.trips===trips&&fare===bl.fares&&paid===bl.wages);
 for(let i=0;i<4&&!bl.completed;i++){day++;trafficDayBegin();v10TransitBegin();v10TransitDuty(drv,bl,t);infraAfterPhase212('day');}
 ck('paid real rider physically reaches destination',bl.completed===1&&tileKey(p.x,p.y)===end);
 result.phaseBus={boarded:bl.boarded,arrived:bl.completed,fare:bl.fares,wage:bl.wages,driver:drv.id,rider:p.id};}
return result;}"""
with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
 server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start()
 browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
 page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def intercept(route):
  k=unquote(urlparse(route.request.url).path).lstrip('/') or 'index.html'
  if k in blobs:route.fulfill(status=200,content_type='text/html; charset=utf-8' if k=='index.html' else 'application/javascript; charset=utf-8',body=blobs[k]);return
  route.continue_()
 page.route('**/*',intercept)
 page.goto(f'http://127.0.0.1:{http.server_port}/');page.wait_for_function('!restoring');page.evaluate('running=false;cancelPendingSave()')
 page.evaluate('window.origSite211=v10UtilityProjectSite;window.originalDemands211=railDemands210;window.originalObserve211=v10TransitObserve;0')
 if not args.baseline: page.add_script_tag(content=(HERE/'infraCivic211.js').read_text(encoding='utf-8'))
 if args.phase:page.add_script_tag(content=(HERE/'phase_service212.js').read_text(encoding='utf-8'))
 if not args.days:
  report=page.evaluate(fixture);report['errors']=errors;report['fingerprint']=signature
  (HERE/('时基受控验收.json' if args.phase else '受控验收.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8'); print('PASS',len(report['checks']),report['freight'],report['bus'],flush=True)
 else:
  page.evaluate("""seed=>{$('seed').value=seed;$('initial').value=80;$('worldSize').value='96';init();running=false;valley3D?.enable(false);cancelPendingSave();}""",args.seed)
  rows=[]
  page.add_script_tag(content=(HERE/'phase_probe211.js').read_text(encoding='utf-8'))
  page.evaluate("""()=>{const fn=v10AllocatePower;window.qaFacility211={townDays:0,powerTech:0,zeroGen:0,noStation:0,noStaff:0,noConnectedSource:0,noMeteredLoad:0,delivering:0,fullGen:0,homeAndFirm:0,industrialReserve:0};v10AllocatePower=function(){fn();const r=window.qaFacility211;for(const t of activeTribes()){r.townDays++;if(!t.knowledge.includes('power'))continue;r.powerTech++;let g=t.grid;if(!g||g.kwh<=0){r.zeroGen++;continue;}r.fullGen+=g.kwh;r.homeAndFirm+=g.delivered||0;r.industrialReserve+=t.modern16?.power||0;const plants=buildings.filter(b=>v9SiteTown(b)===t.id&&(b.type==='waterwheel'||b.facility16&&['wind','turbine','reactor','solar'].includes(b.facility16.key)&&plantState16(b)?.last===day));const stations=buildings.filter(b=>distributionSite163(b)&&v9SiteTown(b)===t.id);if(!stations.length){r.noStation++;continue;}const staffed=stations.filter(b=>{let s=v10UtilitySite(b),p=registry.get(s.staff);return s.day===day&&p?.alive&&(typeof infraGridOnSite212==="function"?infraGridOnSite212(p,b,s):commuteOnSite(p,b));});if(!staffed.length){r.noStaff++;continue;}if(!staffed.some(b=>plants.some(src=>Number.isFinite(v10ConnectedUtility(b,src,22))))){r.noConnectedSource++;continue;}if(!g.delivered){r.noMeteredLoad++;continue;}r.delivering++;}}}""")
  for d in sorted(set([min(100,args.days),min(300,args.days),args.days])):
   page.evaluate('(d)=>{while(day<d&&people.length)step();cancelPendingSave();}',d)
   snap=page.evaluate("""()=>({day,pop:people.length,infra:activeTribes().map(t=>({town:t.id,rail:t.knowledge.includes('rail'),source:t.grid?.kwh,gridDemand:t.grid?.demand,houseFirmReceived:t.grid?.delivered,industrialReserved:t.modern16?.power,hasPlatforms:Object.keys(t.cargoPlatforms211||{}).length,railRows:railRecent210(t).length})),railTiles:railways.size,facilities:qaFacility211,phaseProof:phaseEvidence211,modes:Object.values(economy.transit10?.lines||{}).map(l=>({mode:l.mode,dormant:!!l.dormant143,boarded:l.boarded,done:l.completed,paid:l.wages,shifts:l.trips})),bus:{confirmed:economy.transit10?.confirmedDemand211||0,boarded:economy.transit10?.boarded||0,completed:economy.transit10?.completed||0},freight:civilFreightSummary().trainTrips,errors:0})""");rows.append(snap);(HERE/(("交接时基候选" if args.phase else "原版" if args.baseline else "设施候选")+"-冻结自然-"+str(args.seed)+".json")).write_text(json.dumps({"baseline":args.baseline,"phase":args.phase,"fingerprint":signature,"seed":args.seed,"snaps":rows,"errors":errors},ensure_ascii=False,indent=2),encoding="utf-8");print("natural",d,snap["pop"],snap["facilities"],flush=True)
 assert not errors,errors
 browser.close();http.shutdown()
