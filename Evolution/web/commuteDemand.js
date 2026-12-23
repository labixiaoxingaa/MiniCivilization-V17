'use strict';

// Walk trips and motor freight have distinct books. A pedestrian never occupies a vehicle slot.
function commuteDemandBook(){
 return economy.commuteDemand??={days:[],leftJobs:0,jobSwitches:0,current:null,clinics:{},treated:0};
}
function commuteDaily(){
 const b=commuteDemandBook();
 if(b.current?.day!==day)b.current={day,walks:{},clinic:{travel:0,blocked:0,denied:0,arrivals:0,staffed:0,staffPay:0,treated:0}};
 return b.current;
}
function commuteDemandTrace(kind,p,action,reason,delta={},links={}){
 if(typeof worldTrace==='function')worldTrace(kind,{subject:p?.name||'城市服务',action,reason,delta,links:{...links, ...(p?.id!=null?{person:p.id}:{})}});
}
function commuteDemandObserve(p,f,status,actualWage=0){
 talentMobilityPaid145(p,f,status,actualWage);
 const {walks}=commuteDaily(),old=p.commuteExposure||{};
 if(status==='stopped'&&actualWage<=0)return; // Not called a route failure when employer stock/cash is the cause.
 const wage=Math.max(0,Number.isFinite(actualWage)?actualWage:0);
 if(status==='walking')p.v10LongTrip=Math.min(8,(p.v10LongTrip||0)+1);else if(status==='working'||status==='arrived')p.v10LongTrip=0;
 const previous=walks[p.id],blocked=status==='blocked';
 const attempt=walks[p.id]={p:p.id,firm:f.id,mode:p.transit10?'public':p.carTripDay===day?'vehicle':'walk',status,x:p.x,y:p.y,home:p.home,
  lastStop:[f.x,f.y],paid:(previous?.paid||0)+wage};
 if(status==='working'){
  p.commuteExposure={...old,firm:f.id,day,blockedStreak:0,accessible:true};
  return;
 }
 if(blocked){
  const oldStreak=old.firm===f.id&&day-old.day<=6?old.blockedStreak||0:0;
  const streak=old.day===day&&old.firm===f.id?Math.max(1,oldStreak):oldStreak+1;
  p.commuteExposure={...old,day,firm:f.id,blockedStreak:streak,accessible:false,x:p.x,y:p.y};
 }else p.commuteExposure={...old,day,firm:f.id,blockedStreak:0,accessible:true};
 // A deferred nominal shift is not a debt, refund, or guaranteed income.
 const ready=Number.isFinite(f.wage)&&f.wage>0&&f.money>=f.wage;
 attempt.nominal=ready?f.wage:0;
 attempt.foodVulnerable=ready&&p.food<2*foodNeed(p)&&p.money<Math.max(1,quote(tribeOf(p),'food')||1);
}
let workerReachability=new WeakMap();
function commutePathAvailable(p,f){
 if(commuteOnSite(p,f))return true;
 if(routesDirty)networkChanged();
 const src=cellAt(p.x,p.y),dest=cellAt(f.x,f.y);
 if(!src||src.water||!dest||dest.water)return false;
 let cache=workerReachability.get(p);
 if(!cache||cache.rev!==networkRevision||cache.x!==p.x||cache.y!==p.y){
  cache={rev:networkRevision,x:p.x,y:p.y,jobs:new Map()};workerReachability.set(p,cache);
 }
 const key=f.id+':'+f.x+':'+f.y;
 if(!cache.jobs.has(key))cache.jobs.set(key,travelPath(tileKey(p.x,p.y),tileKey(f.x,f.y),0).length>0);
 return cache.jobs.get(key);
}
function commuteDemandEligible(p,f){
 const e=p.commuteExposure;
 // Expensive route rechecks only for people with a recently discovered employment access problem.
 // Existing workers and the rest of the recruitment engine keep their normal selection rules.
 if(p.finance?.job===f.id||!e?.displacedDay||day-e.displacedDay>30)return true;
 return commutePathAvailable(p,f);
}
function commuteDemandReview(){
 const b=commuteDemandBook();
 for(const p of people){
  const e=p.commuteExposure,a=p.finance;
  if(!p.alive||lineageInTransit(p)||!a?.job||!e||e.firm!==a.job||e.day>=day||day-e.day>6||e.blockedStreak<2)continue;
  const f=business(a.job);
  if(!f||commutePathAvailable(p,f))continue;
  employmentEnd25(p,f,'通勤线路中断');p.commuteExposure={...e,displacedDay:day,previousFirm:f.id};
  b.leftJobs++;
  commuteDemandTrace('通勤',p,'因道路不通离岗','至少两次实际通勤未推进；复核从现在的位置仍无可达路线。释放原岗位，不发未做的班薪。',
   {failedAttempts:e.blockedStreak},{firm:f.id,house:p.home});
 }
}
function commuteDemandHired(p,f){
 const e=p.commuteExposure;
 if(!e?.displacedDay||e.previousFirm==null||e.previousFirm===f.id||e.reassignedDay>=e.displacedDay)return;
 if(day-e.displacedDay>30||!commutePathAvailable(p,f))return;
 p.commuteExposure={...e,reassignedDay:day};
 commuteDemandBook().jobSwitches++;
 commuteDemandTrace('通勤',p,'找到可步行的新岗位','原工地不可达；新雇主有岗位且当前步行路线可达。仍要到岗后才能获得工资。',
  {},{firm:f.id,previousFirm:e.previousFirm,house:p.home});
}
function clinicAuthority(site){
 const home=cellAt(site.x,site.y),regional=home&&cellTribe(home),active=activeTribes();
 if(regional&&active.some(t=>t.id===regional.id))return regional;
 return active.filter(t=>dist(t,site)<=16).sort((a,b)=>dist(a,site)-dist(b,site)||a.id-b.id)[0];
}
function clinicSites(p){
 const t=tribeOf(p);
 if(!t)return [];
 return buildings.filter(s=>s.type==='clinic'&&dist(p,s)<=22&&clinicAuthority(s)?.id===t.id)
  .sort((a,b)=>dist(p,a)-dist(p,b)||a.id-b.id);
}
function clinicUsableFrom(p,site){
 const v=p.clinicJourney;
 return !v||v.site!==site.id||v.status!=='blocked'||v.rev!==networkRevision||v.x!==p.x||v.y!==p.y||day-v.day>=4;
}
function clinicChoiceAvailable(p){return urbanClinicChoiceAvailable(p);}
function clinicTrip(p,site,status,role){
 p.clinicJourney={day,site:site?.id??null,status,role,to:site?[site.x,site.y]:null,rev:networkRevision,x:p.x,y:p.y};
}
function clinicVisit(p){return urbanClinicVisit(p);}
function clinicDuty(p,site,role='intake'){return urbanClinicDuty(p,site,role);}
function clinicDutyChoice(p,choices){return urbanClinicChoices(p,choices);}
function clinicCloseDay(){return urbanServicesCloseDay();}
function commuteDemandCloseDay(){
 const b=commuteDemandBook();
 if(b.days.at(-1)?.day===day)return;
 clinicCloseDay();
 const {walks,clinic}=commuteDaily(),rows=Object.values(walks);
 const n=kind=>rows.filter(r=>r.status===kind).length;
 const rec={day,walkAttempts:rows.length,walkMoving:n('walking'),walkArrived:n('arrived'),walkBlocked:n('blocked'),paidShifts:rows.filter(r=>r.paid>0).length,
  paidWages:totalOf(rows,r=>r.paid||0),nominalDeferredWage:totalOf(rows,r=>r.nominal||0),exposedHouseholds:new Set(rows.filter(r=>r.foodVulnerable).map(r=>r.home??'p'+r.p)).size,
  clinicTravel:clinic.travel,clinicBlocked:clinic.blocked,clinicArrivals:clinic.arrivals,clinicDenied:clinic.denied,clinicStaffed:clinic.staffed,clinicPaid:clinic.staffPay,
  clinicTreated:clinic.treated,clinicWaiting:totalOf(urbanServiceRows(),s=>s.intake+s.scheduled+s.due)};
 b.days.push(rec);if(b.days.length>60)b.days.shift();
}
function commuteDemandSummary(){
 const b=economy?.commuteDemand;
 const last=b?.days?.at(-1);
 return {day,walkAttempts:0,walkMoving:0,walkArrived:0,walkBlocked:0,paidShifts:0,paidWages:0,nominalDeferredWage:0,exposedHouseholds:0,
  clinicTravel:0,clinicBlocked:0,clinicArrivals:0,clinicDenied:0,clinicStaffed:0,clinicPaid:0,clinicTreated:0,clinicWaiting:0,
  ...last,leftJobs:b?.leftJobs||0,jobSwitches:b?.jobSwitches||0,allClinicTreated:b?.treated||0};
}
function commuteDemandStatus(){return commuteDemandSummary();}
