'use strict';

// Abstract civic wellbeing service, not a clinical model. Waiting tickets, separate
// rooms, paid staff, and operating wood are persistent; no patient is created by UI.
const URBAN_INTAKE_LIMIT=6;
const URBAN_CARE_LIMIT=6;
const URBAN_OPERATING_BUFFER=4;
const URBAN_CARE_POSTPONE_LIMIT=10;
function urbanServicesBook(){
 return economy.urbanServices??={serial:0,sites:{},events:[],receipts:{},unclaimed:[],
  totals:{checked:0,assessed:0,treated:0,recoveredWithoutCare:0,turnedAway:0,expired:0,staffPay:0,supplyDispatch:0,supplyReceived:0,supplyUsed:0}};
}
function urbanServiceClinic(site){
 const owned=urbanServicesBook().sites;
 return owned[site.id]??={tickets:{},staff:{},supply:0,last:{},lastBottleneck:'',served:0,lastSupplyAttempt:-100};
}
function urbanServiceTicket(p){
 const ref=p?.urbanVisit,site=ref&&economy.urbanServices?.sites?.[ref.site],ticket=site?.tickets?.[p.id];
 return ticket?.id===ref?.ticket?ticket||null:null;
}
function urbanServiceEvent(site,s,kind,why,nums={},links={}){
 const b=urbanServicesBook();
 const row={day,site:site.id,kind,why,nums,links};
 b.events.push(row);if(b.events.length>150)b.events.shift();
 s.last={day,kind,why};
 if(typeof worldTrace==='function')worldTrace('城市服务',{subject:'医馆 #'+site.id,action:kind,reason:why,delta:nums,links:{site:site.id,...links}});
}
function urbanExact(p,point){
 const a=cellAt(p.x,p.y),b=cellAt(point.x,point.y);
 return !!a&&a===b&&!a.water;
}
function urbanClinicPoint(site,kind){
 return kind==='care'?{x:site.x+site.w-1,y:site.y+site.h-1}:{x:site.x,y:site.y};
}
function urbanWaitLabel(p,site,status,who,kind){
 clinicTrip(p,site,status,who);
 const point=urbanClinicPoint(site,kind);
 p.clinicJourney.to=[point.x,point.y];p.clinicJourney.room=kind;
}
function urbanServiceWalk(p,site,kind,who,registerArrival=false){
 const point=urbanClinicPoint(site,kind);
 if(urbanExact(p,point))return true;
 const sx=p.x,sy=p.y,m=commuteDaily().clinic;
 moveToward(p,point.x,point.y,3,'walk');
 const status=urbanExact(p,point)?'arrived':sx===p.x&&sy===p.y?'blocked':'walking';
 urbanWaitLabel(p,site,status,who,kind);
 if(status==='blocked'){m.blocked++;p.last='该服务窗口暂时走不到，无远程服务。';}
 else{m.travel++;p.last=status==='arrived'?(registerArrival?'已步行到达，等今日实际窗口结算。':'到达窗口，下一行动再办理。'):'步行前往'+(kind==='care'?'照料室':'登记窗口')+'，途中未获服务。';}
 // The whole action is still consumed. A booked patient or either staff role may
 // register on actual arrival because no clinical output is credited here.
 return registerArrival&&status==='arrived';
}
function urbanRegisteredClinic(p){
 const ticket=urbanServiceTicket(p),id=p?.urbanVisit?.site;
 return ticket&&buildings.find(b=>b.id===id&&b.type==='clinic'&&clinicAuthority(b)?.id===p.tribeId)||null;
}
function urbanClinicChoiceAvailable(p){
 if(!p.alive||p.health>=85||p.food<=foodNeed(p)*.8)return false;
 const ticket=urbanServiceTicket(p),registered=urbanRegisteredClinic(p);
 if(ticket&&registered){
  if(ticket.phase==='care'&&day<ticket.appointment)return false;
  return clinicUsableFrom(p,registered);
 }
 return clinicSites(p).some(b=>clinicUsableFrom(p,b));
}
function urbanClinicVisit(p){
 if(!p?.alive||!(p.health<85))return false;
 const pending=urbanServiceTicket(p),registered=urbanRegisteredClinic(p);
 const alternatives=clinicSites(p).filter(b=>clinicUsableFrom(p,b)).sort((a,b)=>{
  const q=s=>Object.keys(economy.urbanServices?.sites?.[s.id]?.tickets||{}).length;
  return dist(p,a)+q(a)*.65-dist(p,b)-q(b)*.65||a.id-b.id;
 });
 const site=registered||alternatives[0];
 if(!site){commuteDaily().clinic.denied++;p.last='没有可用的本地医馆';return false;}
 const s=urbanServiceClinic(site),b=urbanServicesBook();
 if(pending&&registered){
  if(pending.phase==='care'&&day<pending.appointment){
   p.last='预约在第 '+pending.appointment+' 天，今日本人可安排其他事务。';return false;
  }
  const room=pending.phase==='care'?'care':'intake';
  if(!urbanServiceWalk(p,site,room,'patient',room==='care'))return false;
  pending.lastSeen=day;urbanWaitLabel(p,site,'waiting','patient',room);
  p.last=room==='care'?'预约人已到照料室，等待实际上岗且有物资的班次。':'在登记窗口等候评估，不当场补记治疗。';
  return true;
 }
 if(!urbanServiceWalk(p,site,'intake','patient'))return false;
 const population=Object.values(s.tickets),intake=population.filter(q=>q.phase==='intake').length;
 if(intake>=URBAN_INTAKE_LIMIT||population.length>=URBAN_INTAKE_LIMIT+URBAN_CARE_LIMIT){
  if(p.lastUrbanRejection!==day){
   p.lastUrbanRejection=day;b.totals.turnedAway++;commuteDaily().clinic.denied++;
   urbanServiceEvent(site,s,'候诊已满','有限候诊位已用完，本人可改日或选择别处；不重复发票',{}, {person:p.id});
  }
  p.last='候诊已满，今天未登记';urbanWaitLabel(p,site,'rejected','patient','intake');return false;
 }
 const ticket={id:++b.serial,p:p.id,phase:'intake',created:day,lastSeen:day,appointment:null,deadline:day+7};
 p.urbanVisit={site:site.id,ticket:ticket.id};s.tickets[p.id]=ticket;
 b.totals.checked++;commuteDaily().clinic.arrivals++;
 urbanWaitLabel(p,site,'waiting','patient','intake');p.last='已登记，等待评估及后续预约。';
 urbanServiceEvent(site,s,'登记入队','居民实际走到登记窗口；登记只入队，不产生照料效果',{}, {person:p.id,ticket:ticket.id});
 return true;
}
function urbanRoomQueue(site,s,role){
 return Object.values(s.tickets).filter(q=>{
  const p=registry.get(q.p);
  return p?.alive&&p.health<85&&q.phase===role&&(role!=='care'||q.appointment<=day);
 });
}
function urbanRoomDemand(site,s,role){return urbanRoomQueue(site,s,role).length;}
function urbanRoomEmployment(site,s,role){
 const queue=urbanRoomQueue(site,s,role);
 const delay=queue.reduce((n,q)=>Math.max(n,day-(role==='care'?q.appointment:q.created)),0);
 // Offer one additional coin when a real queue can otherwise not keep a worker.
 return {queue,delay,stipend:delay>=2?2:1};
}
let urbanStaffRouteMemo=new WeakMap();
function urbanStaffCanReach(p,point){
 if(urbanExact(p,point))return true;
 if(routesDirty)networkChanged();
 const from=tileKey(p.x,p.y),to=tileKey(point.x,point.y);
 let memo=urbanStaffRouteMemo.get(p);
 if(!memo||memo.at!==from||memo.rev!==networkRevision){
  memo={at:from,rev:networkRevision,routes:new Map()};urbanStaffRouteMemo.set(p,memo);
 }
 if(!memo.routes.has(to))memo.routes.set(to,!!travelPath(from,to,0).length);
 return memo.routes.get(to);
}
function urbanClinicDuty(p,site,role){
 if(!site||site.type!=='clinic'||!['intake','care'].includes(role)||p.age<30||!(p.health>=55)||p.energy<.35||p.lastClinicStaffDay===day)return false;
 const town=clinicAuthority(site);
 if(!town||town.id!==p.tribeId)return false;
 const s=urbanServiceClinic(site),stock=ensureStock(town),offer=urbanRoomEmployment(site,s,role),stipend=offer.stipend;
 if(s.staff[role]?.day===day||stock.money<stipend||role==='care'&&s.supply<1||!offer.queue.some(q=>q.p!==p.id)){
  p.last=stock.money<stipend?'医馆班费不足':role==='care'&&s.supply<1?'照料室等候木料补给':'该窗口已有人值班，或没有待办病号';
  return false;
 }
 if(!urbanServiceWalk(p,site,role,'staff',true))return false;
 const pay=moveCash(stock,p,stipend);
 if(pay!==stipend)return false;
 recordCash(p,pay,role==='intake'?'医馆评估班':'医馆照料班');finance(p).earned+=pay;finance(p).paid+=pay;
 const b=urbanServicesBook(),m=commuteDaily().clinic;
 const formal=p.role===7||town.knowledge.includes('medicine');
 const slots=role==='intake'?(formal?4:3):(formal?3:2);
 // Salary pays physical attendance; the first actual episode uses material.
 // A genuine but empty duty shift still costs wages, not a unit of treatment stock.
 b.totals.staffPay+=pay;m.staffPay+=pay;m.staffed++;
 s.staff[role]={day,who:p.id,slots,used:0,stipend:pay,materialUsed:false};
 p.lastClinicStaffDay=day;p.energy=Math.max(0,p.energy-.09);
 urbanWaitLabel(p,site,'serving','staff',role);p.last=(role==='intake'?'登记评估':'照料')+'班实际开始，本班 '+slots+' 个名额。';
 urbanServiceEvent(site,s,'有薪班次开始',role==='care'?'值班者已经到场，有运营储备；首次实际照料才扣除木料，名额独立于登记室。':'值班者已经到场，仅做登记评估和预约，不提供照料。',
  {wages:pay,slots,operatingWood:0},{person:p.id});
 return true;
}
function urbanClinicChoices(p,choices){
 const ticket=urbanServiceTicket(p);
 if(ticket){
  // A real appointment competes with other daily commitments. A sufficiently healthy
  // worker may instead care for someone else, but can never serve their own ticket.
  const site=urbanRegisteredClinic(p);
  const s=site&&economy.urbanServices?.sites?.[site.id],t=site&&clinicAuthority(site);
  const staffed=s?.staff.care?.day===day;
  const workable=staffed||t&&s?.supply>=1&&ensureStock(t).money>=urbanRoomEmployment(site,s,'care').stipend;
  if(site&&workable&&ticket.phase==='care'&&ticket.appointment<=day&&urbanClinicChoiceAvailable(p)){
   const point=urbanClinicPoint(site,'care');
   if(urbanStaffCanReach(p,point))choices.push({name:'按预约前往照料室',score:10.8+Math.min(1.6,(100-p.health)*.038),
    reason:'已经评估的真实预约，先到场登记；伤病与补给仍受真实班次制约。',perform:()=>urbanClinicVisit(p)});
  }
 }
 if(p.age<30||!(p.health>=58)||p.energy<.4||p.food+1e-8<2*foodNeed(p)||p.hunger||p.lastClinicStaffDay===day||campaignAssignment(p)||p.transit10||lineageInTransit(p))return;
 if(p.role!==7&&(p.skill<.18||p.kind<.44))return;
 const town=tribeOf(p);
 if(!town||ensureStock(town).money<1)return;
 const candidates=[];
 for(const site of clinicSites(p)){
  if(!clinicUsableFrom(p,site))continue;
  const s=economy.urbanServices?.sites?.[site.id];
  if(!s)continue;
  for(const role of ['intake','care']){
   if(s.staff[role]?.day===day)continue;
   // A past assessor may make the real trip before an already dispatched
   // consignment arrives, rather than reacting only once its stock is posted.
   // This is only optional travel, not a paid shift, claimed capacity or care.
   const standby=role==='care'&&s.supply<1;
   if(standby&&!urbanSupplyInTransit(site.id))continue;
   const offer=urbanRoomEmployment(site,s,role);
   const {delay,stipend}=offer,queue=offer.queue.filter(q=>q.p!==p.id);
   if(!queue.length||ensureStock(town).money<stipend||
    standby&&!queue.some(q=>q.assessor===p.id))continue;
   const paidElsewhere=!!p.finance?.job;
   if(paidElsewhere&&p.role!==7&&p.kind<.54&&delay<2)continue;
   const point=urbanClinicPoint(site,role);
   if(!urbanStaffCanReach(p,point)||standby&&urbanExact(p,point))continue;
   const distance=dist(p,point),continuity=p.clinicJourney?.role==='staff'&&p.clinicJourney.site===site.id&&
    p.clinicJourney.room===role&&day-p.clinicJourney.day<=2?1.7:0;
   const highNeed=queue.some(q=>registry.get(q.p)?.health<58)?.85:0;
   const providerContinuity=role==='care'&&queue.some(q=>q.assessor===p.id)?1.35:0;
   const localCare=role==='care'&&distance<=3?1.30:0;
   const score=(p.role===7?8.9:6.55)+Math.min(2.5,queue.length*.8+delay*.52)+.45*stipend+
    highNeed+continuity+providerContinuity+localCare-distance*.09-(paidElsewhere?.35:0);
   const resumeClinic=!!continuity&&!standby&&p.clinicJourney.status==='walking'&&
     day-p.clinicJourney.day<=1&&!ticket&&p.health>=85&&!(p.strikeUntil>=day);
   candidates.push({site,role,score:score-(standby?.55:0),stipend,standby,resumeClinic});
  }
 }
 candidates.sort((a,b)=>Number(b.resumeClinic)-Number(a.resumeClinic)||b.score-a.score||a.site.id-b.site.id);
 if(candidates.length){
  const o=candidates[0], room=o.role==='care'?'独立照料室':'登记窗口';
  choices.push({name:o.standby?'赴医馆等接班':'医馆值班',score:o.score,resumeClinic:o.resumeClinic,
   reason:o.standby?'本人先前评估过已到期预约，材料真实在途；先步行准备，不发薪或预记照料。':'到'+room+'接实际班次，财政现可支付 '+o.stipend+' 币。',
   perform:()=>o.standby?urbanServiceWalk(p,o.site,o.role,'staff'):urbanClinicDuty(p,o.site,o.role)});
 }
}
function urbanServiceFinish(s,q,person){
 delete s.tickets[q.p];
 if(person?.urbanVisit?.ticket===q.id)delete person.urbanVisit;
}
function urbanAppointmentDay(s){
 for(let d=day+1;d<=day+4;d++){
  const reserved=Object.values(s.tickets).filter(q=>q.phase==='care'&&q.appointment===d).length;
  if(reserved<2)return d;
 }
 return null;
}
function urbanSupplyInTransit(siteId){
 return transport?.loads?.filter(j=>j.serviceSite===siteId&&j.resource==='wood').reduce((n,j)=>n+j.amount,0)||0;
}
function urbanSupplyRequest(site,s,town){
 const b=urbanServicesBook();
 if(!town||!Object.keys(s.tickets).length||s.supply>=2||urbanSupplyInTransit(site.id)>0||day-s.lastSupplyAttempt<2)return false;
 s.lastSupplyAttempt=day;
 const stock=ensureStock(town),n=Math.min(URBAN_OPERATING_BUFFER-s.supply,Math.floor(stock.wood||0));
 if(n<1){s.supplyReason='公库没有可拨的运营木料';return false;}
 if(commuteOnSite(town,site)){
  stock.wood-=n;s.supply+=n;b.totals.supplyDispatch+=n;b.totals.supplyReceived+=n;s.supplyReason='同址交接';
  urbanServiceEvent(site,s,'同址领到补给','公库与医馆确实在同一地块或建筑，原库存已扣减',{wood:n},{town:town.id});
  return true;
 }
 if(!dispatchCargo(town,site,town,'wood',n,town.name+' 公库','医馆 #'+site.id,{serviceSite:site.id})){
  s.supplyReason='公库到医馆无合法货运全程，未扣公库库存';return false;
 }
 stock.wood-=n;b.totals.supplyDispatch+=n;s.supplyReason='真实货运在途；未到医馆不能使用';
 urbanServiceEvent(site,s,'发出运营补给','从本地公库扣除实际木料；要经货运和末段配送，抵达才可排班',{wood:n},{town:town.id});
 return true;
}
function urbanReceiveSupply(job,owner){
 if(job?.serviceSite==null)return false;
 const b=urbanServicesBook();
 if(b.receipts[job.id]!=null)return 'duplicate';
 b.receipts[job.id]=day;
 if(Object.keys(b.receipts).length>240){
  const entries=Object.entries(b.receipts).sort((a,c)=>a[1]-c[1]);
  for(const [id] of entries.slice(0,30))delete b.receipts[id];
 }
 const site=buildings.find(s=>s.id===job.serviceSite&&s.type==='clinic'),at=cells[job.toSite];
 if(!site||!at||!urbanExact(at,site)||clinicAuthority(site)?.id!==owner.id||job.resource!=='wood'){
  b.unclaimed.push({day,job:job.id,amount:job.amount,site:job.serviceSite,town:owner.id,terminal:job.toSite});
  if(typeof worldTrace==='function')worldTrace('城市服务',{subject:'医馆补给',action:'到货暂存原终点',reason:'目标医馆消失、换属或不符；木料没有转到其他医馆或公库',
   delta:{wood:job.amount},links:{site:job.serviceSite,order:job.id,town:owner.id}});
  return 'unclaimed';
 }
 const s=urbanServiceClinic(site);
 s.supply+=job.amount;s.supplyReason='运营木料实收';b.totals.supplyReceived+=job.amount;
 urbanServiceEvent(site,s,'运营木料到场','货运已走完全程并经实际末段交接，资源才进入医馆库存',{wood:job.amount},{town:owner.id,order:job.id});
 return 'received';
}
function urbanServiceReviewClinic(site,s){
 const b=urbanServicesBook(),m=commuteDaily().clinic,town=clinicAuthority(site);
 for(const [id,q] of Object.entries(s.tickets)){
  const p=registry.get(+id),connected=p?.alive&&p.urbanVisit?.ticket===q.id&&p.tribeId===town?.id;
  if(connected&&p.health<85&&day<=q.deadline)continue;
  const expired=connected&&day>q.deadline&&p.health<85;
  if(connected&&p.health>=85){
   b.totals.recoveredWithoutCare=(b.totals.recoveredWithoutCare||0)+1;
   urbanServiceEvent(site,s,'恢复后退出候诊','居民未接受本单照料，健康已自行恢复；不计入服务量。',{}, {person:q.p,ticket:q.id});
  }
  if(expired){
   b.totals.expired++;urbanServiceEvent(site,s,'候诊或预约逾期','保留有限名额，本次退出；不会在离开后补记服务。',{}, {person:q.p,ticket:q.id});
  }
  urbanServiceFinish(s,q,p);
 }
 // Care is processed before assessment, so even an early booking cannot complete the same day.
 for(const role of ['care','intake']){
  const staff=s.staff[role],staffer=registry.get(staff?.who),point=urbanClinicPoint(site,role);
  if(staff?.day!==day||!staffer?.alive||!urbanExact(staffer,point))continue;
  const ready=Object.values(s.tickets).filter(q=>{
   const p=registry.get(q.p);
   return q.phase===role&&p.id!==staffer.id&&urbanExact(p,point)&&q.lastSeen===day&&
    (role!=='care'||q.appointment<=day&&q.assessed<day);
  }).sort((a,c)=>registry.get(a.p).health-registry.get(c.p).health||a.created-c.created||a.p-c.p);
  for(const q of ready){
   if(staff.used>=staff.slots)break;
   const p=registry.get(q.p);
   if(role==='intake'){
    if(Object.values(s.tickets).filter(k=>k.phase==='care').length>=URBAN_CARE_LIMIT)break;
    const ap=urbanAppointmentDay(s);
    if(ap==null)break;
    q.phase='care';q.assessed=day;q.assessor=staff.who;q.appointment=ap;q.deadline=ap+3;
    q.hardDeadline=ap+URBAN_CARE_POSTPONE_LIMIT;staff.used++;b.totals.assessed++;
    p.last='评估已完成，预约第 '+ap+' 天到照料室。今日未获得照料效果。';
    urbanWaitLabel(p,site,'scheduled','patient','care');
    urbanServiceEvent(site,s,'评估并预约','占用独立评估台名额，预约必须从次日开始；今天不记照料效果',
     {appointment:ap,wait:day-q.created}, {person:p.id,ticket:q.id,staff:staff.who});
   }else{
    const gain=Math.min(100-p.health,town?.knowledge.includes('medicine')?14:8);
    if(!(gain>0))continue;
    if(!staff.materialUsed){
     if(s.supply<1)break;
     s.supply--;staff.materialUsed=true;b.totals.supplyUsed++;
     urbanServiceEvent(site,s,'照料启用运营材料','实际存在的预约与值班者同室，本班首次服务扣 1 份材料。',
      {wood:1},{person:p.id,ticket:q.id,staff:staff.who});
    }
    practice11(registry.get(staff.who),"care");p.ill11=0;p.health+=gain;staff.used++;s.served++;b.totals.treated++;m.treated++;
    const region16=tribeOf(p);if(region16){state16(region16).clinicUntil=day+30;p.health+=clinicalCompute16(p,region16);}commuteDemandBook().treated++;
    p.last='在独立照料室完成有薪班次的一项预约。';
    urbanWaitLabel(p,site,'treated','patient','care');
    urbanServiceEvent(site,s,'预约实际完成','有薪人员与预约居民都在照料室，且班次已消耗真实的运营储备',
     {health:gain,wait:day-q.created}, {person:p.id,ticket:q.id,staff:staff.who});
    urbanServiceFinish(s,q,p);
   }
  }
 }
 // The provider, not the patient, owns a documented unavailable day: extend
 // at most to the fixed hard deadline; no-show during real free capacity
 // does not prolong the ticket. The extra days hold the same existing ticket.
 const care=s.staff.care,person=registry.get(care?.who),point=urbanClinicPoint(site,'care');
 const providerUnavailable=care?.day!==day||!person?.alive||!urbanExact(person,point)||
  care.used>=care.slots||(!care.materialUsed&&s.supply<1);
 if(providerUnavailable){
  for(const q of Object.values(s.tickets)){
   if(q.phase!=='care'||q.appointment>day)continue;
   const hard=q.hardDeadline??q.appointment+URBAN_CARE_POSTPONE_LIMIT;
   if(q.deadline>=hard)continue;
   q.deadline++;q.providerDelayed=(q.providerDelayed||0)+1;
   if(q.providerDelayed===1)urbanServiceEvent(site,s,'机构原因保留原预约','过期日只因实际窗口不可用而有限顺延；不重复新建预约，也不自动照料。',
    {until:q.deadline},{person:q.p,ticket:q.id});
  }
 }
 urbanSupplyRequest(site,s,town);
 const backlog=Object.values(s.tickets),due=backlog.filter(q=>q.phase==='care'&&q.appointment<=day).length;
 const intake=backlog.filter(q=>q.phase==='intake').length;
 let reason='';
 if(due&&s.staff.care?.day!==day){
  reason=s.supply<1?(urbanSupplyInTransit(site.id)>0?'照料室等实际在途运营补给':s.supplyReason||'照料室运营木料不足'):
   (!town||ensureStock(town).money<urbanRoomEmployment(site,s,'care').stipend)?'照料班预算不足':'照料室没有到岗人员';
 }else if(due&&s.staff.care?.used>=s.staff.care?.slots)reason='照料室当班名额全部使用';
 else if(due)reason='预约人在路上或未到场';
 else if(intake&&backlog.length-intake>=URBAN_CARE_LIMIT)reason='后续预约容量已满，评估受下游限制';
 else if(intake&&(!s.staff.intake||s.staff.intake.day!==day))reason=town&&ensureStock(town).money>=urbanRoomEmployment(site,s,'intake').stipend?'登记窗口等到岗评估员':'评估班预算不足';
 else if(intake)reason='登记窗口处理中';
 else if(backlog.length)reason='预约未到日';
 if(reason!==s.lastBottleneck){s.lastBottleneck=reason;if(reason)urbanServiceEvent(site,s,'流程瓶颈',reason,{intake,due});}
}
function urbanServicesCloseDay(){
 const b=urbanServicesBook();
 if(b.closedDay===day)return;
 b.closedDay=day;
 for(const [id,s] of Object.entries(b.sites)){
  const site=buildings.find(k=>k.id===+id&&k.type==='clinic');
  if(site){urbanServiceReviewClinic(site,s);continue;}
  for(const q of Object.values(s.tickets))urbanServiceFinish(s,q,registry.get(q.p));
  if(s.supply>0)b.unclaimed.push({day,site:+id,amount:s.supply,reason:'建筑移除，原址未认领'});
  delete b.sites[id];
 }
}
function urbanServiceRows(){
 const b=economy?.urbanServices,live=new Map(buildings.filter(k=>k.type==='clinic').map(k=>[String(k.id),k]));
 const ids=[...new Set([...live.keys(),...Object.keys(b?.sites||{})])].sort((a,c)=>+a-+c);
 return ids.map(id=>{
  const s=b?.sites?.[id],q=Object.values(s?.tickets||{}),site=live.get(id),town=site?clinicAuthority(site):null;
  const staff=s?.staff||{};
  return {id:+id,exists:!!site,town:town?.id??null,townName:town?.name??'',townMoney:town?.stock?.money??0,townWood:town?.stock?.wood??0,
   intake:q.filter(p=>p.phase==='intake').length,scheduled:q.filter(p=>p.phase==='care'&&p.appointment>day).length,
   due:q.filter(p=>p.phase==='care'&&p.appointment<=day).length,supply:s?.supply||0,inTransit:urbanSupplyInTransit(+id),
   assessmentStaff:staff.intake?.day===day?staff.intake.who:null,careStaff:staff.care?.day===day?staff.care.who:null,
   assessmentSlots:staff.intake?.day===day?staff.intake.slots:0,assessmentUsed:staff.intake?.day===day?staff.intake.used:0,
   careSlots:staff.care?.day===day?staff.care.slots:0,careUsed:staff.care?.day===day?staff.care.used:0,
   served:s?.served||0,waitingDays:q.reduce((m,p)=>Math.max(m,day-p.created),0),
   bottleneck:s?.lastBottleneck||(!town?'尚无可确认的本地管理方':!q.length?'尚无到场登记':''),last:s?.last||null};
 });
}
function urbanServiceSummary(){
 const b=economy?.urbanServices,rows=urbanServiceRows(),tot=b?.totals||{};
 const result={clinicCount:rows.filter(x=>x.exists).length,intake:0,scheduled:0,due:0,operatingWood:0,supplyTravelling:0,assessmentSlots:0,assessmentUsed:0,careSlots:0,careUsed:0,
  checked:0,assessed:0,treated:0,recoveredWithoutCare:0,turnedAway:0,expired:0,staffPay:0,supplyDispatch:0,supplyReceived:0,supplyUsed:0,unclaimedWood:0};
 for(const key of Object.keys(result))if(Number.isFinite(tot[key]))result[key]=tot[key];
 for(const x of rows){
  for(const k of ['intake','scheduled','due','assessmentSlots','assessmentUsed','careSlots','careUsed'])result[k]+=x[k];
  result.operatingWood+=x.supply;result.supplyTravelling+=x.inTransit;
 }
 result.unclaimedWood=totalOf(b?.unclaimed||[],x=>x.amount||0);
 return result;
}
