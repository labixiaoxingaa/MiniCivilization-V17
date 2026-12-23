'use strict';
// Independent market performance stalls: one main turn per role, no synthetic cash account.
const leisureRules13=Object.freeze({permit:1.5,householdFood:2.4,seats:6,guestMin:2,cycle:6,returnAfter:12,range:8});
function leisureLedger13(){
 return economy.leisure13??={venues:{},day:-1,runs:{},sessions:0,cancelled:0,admissions:0,tickets:0,wages:0,fees:0,closed:0,recent:[]};
}
let leisureBoard13=null;
function leisureSite13(site){const c=site&&cellAt(site.x,site.y);return (site?.type==='market'||site?.type==='council')&&c?.building===site.id&&!c.water;}
function leisureRationReserve13(p){return Math.max(leisureRules13.householdFood,foodNeed(p)*3);}
let leisureRentIndex13=null;
function leisureCashReserve13(p,t){
 if(leisureRentIndex13?.world!==economy||leisureRentIndex13.day!==day){
  const homes=new Map();
  for(const lease of Object.values(economy.urbanLand?.leases||{})){
   if(lease.fee>0)homes.set(lease.house,Math.max(homes.get(lease.house)||0,lease.fee));
  }
  leisureRentIndex13={world:economy,day,homes};
 }
 const rent=leisureRentIndex13.homes.get(p.home)||0;
 return Math.max(4,2.5*quote(t,'food'))+rent+Math.max(0,p.loan?.instalment||0);
}
function leisureFree13(p){
 return p.alive&&p.age>=30&&p.health>=55&&!p.hunger&&p.food>=leisureRationReserve13(p)&&p.energy>=.32&&
  !p.transit10&&!p.schoolCargo&&!p.carry12&&!(p.strikeUntil>=day)&&
  !campaignAssignment(p)&&!lineageInTransit(p)&&!p.ill11&&
  !members(p).some(q=>q!==p&&q.alive&&(q.age<30||q.id===p.partner)&&q.food<foodNeed(q)*2);
}
function leisureHasPaidWork13(p){
 const f=business(p.finance?.job);
 return shiftAvailable17(p,f);
}
function leisureMarketTown13(site){return leisureSite13(site)?cellTribe(cellAt(site.x,site.y)):null;}

function leisureTicketTax166(t,v,owner,revenue,wage){
 if(v.mode166==='state'||revenue<=wage)return 0;
 const paid=moveCash(owner,ensureStock(t),Math.min((revenue-wage)*(t.policy==='light_tax'?.04:.08),Math.max(0,owner.money-leisureCashReserve13(owner,t))));
 if(paid){recordCash(owner,-paid,'演出经营税');fiscalNote161(t,'演出经营税',paid);}
 return paid;
}
function leisureStateMoney166(t,wage){
 const peopleHere=livingMembers(t),s=ensureStock(t);
 return peopleHere.length>=8&&s.food>=2*totalOf(peopleHere,p=>baselineFoodNeed(p))&&cashFree15(t)>=wage+1;
}
function leisureHost166(p,t,v,wage){
 if(!leisureFree13(p)||p.tribeId!==t.id||leisureHasPaidWork13(p))return false;
 return v.mode166==='state'?publicOfficerPrimary144(p,t)&&leisureStateMoney166(t,wage):
  !p.loan&&p.money>=leisureCashReserve13(p,t)+wage;
}
function leisureStateOpen166(p,row){
 const {t,site}=row,s=leisureLedger13();
 return t.knowledge.includes('trade')&&site.type==='market'&&publicOfficerPrimary144(p,t)&&!leisureHasPaidWork13(p)&&
  (site.leisureDemand166||0)>=2&&(row.prospects||[]).filter(id=>id!==p.id).length>=3&&
  !Object.values(s.venues).some(v=>v.town===t.id&&v.mode166==='state')&&leisureStateMoney166(t,2*leisureWage13(t));
}
function leisureAvailable166(p,t){
 const privateCash=Math.max(0,p.money-leisureCashReserve13(p,t));
 return Math.min(privateCash,typeof discretionaryCash148==='function'?discretionaryCash148(p):privateCash);
}
function leisureInterest166(p){
 return .34*(p.outgoing||0)+.30*(p.curiosity||0)+.22*(1-(p.social??.5))+.14*Math.min(1,p.mind12?.stress||0);
}
function leisureDiscretion166(p,t,price){
 const room=leisureAvailable166(p,t),taste=leisureInterest166(p);
 if(room<price||taste<.18)return false;
 // Let a much better-off customer allocate a larger but bounded share, and
 // leave every guest free to choose food, work, family or free recreation.
 return price<=Math.min(room,(.45+Math.min(.55,room/45))*room+(.7*taste));
}

function leisureGuest13(p,t,ticket){
 return !p.loan?.late&&leisureDiscretion166(p,t,ticket)&&
  day>=(p.leisureNext13||0);
}
function leisureWage13(t){return Math.max(1.6,(parties[t.policy??1]?.floor||1)+.4);}
function leisureTicket13(t){return Math.max(1.2,Math.round((leisureWage13(t)*.58+.38)*100)/100);}
function leisureCatalogue13(){
 const byTown=new Map();
 for(const site of buildings){
  const t=leisureMarketTown13(site);if(!t)continue;
  const rows=byTown.get(t.id)||[];rows.push({t,site,demand:0,prospects:[]});byTown.set(t.id,rows);
 }
 return byTown;
}
function leisureDaily13(){
 if(leisureBoard13?.world===economy&&leisureBoard13.day===day)return leisureBoard13.byTown;
 const byTown=leisureCatalogue13();
 for(const p of people){
  const rows=byTown.get(p.tribeId);
  if(!rows||!leisureFree13(p)||!leisureGuest13(p,rows[0].t,leisureTicket13(rows[0].t)))continue;
  let nearest=null,best=leisureRules13.range+.0001;
  for(const row of rows){const d=dist(p,row.site);if(d<best&&leisureCanReach13(p,row.site)){nearest=row;best=d;}}
  if(nearest){nearest.demand++;nearest.prospects.push(p.id);}
 }
 leisureBoard13={world:economy,day,byTown};return byTown;
}
function leisureBegin13(){
 const s=leisureLedger13();if(s.day===day)return;
 s.day=day;s.runs={};
 const daily=leisureDaily13(),byId=new Map();
  for(const rows of daily.values())for(const row of rows){
  byId.set(row.site.id,row);
  row.site.leisureDemand166=row.demand>=3?Math.min(4,(row.site.leisureDemand166||0)+1):0;
 }
 for(const [key,v] of Object.entries(s.venues)){
  const row=byId.get(v.site),owner=registry.get(v.owner);
  if(!row||!owner?.alive||owner.tribeId!==v.town||row.t.id!==v.town||v.misses>=3||v.mode166==='state'&&!publicOfficerPrimary144(owner,row.t)){
   if(row)row.site.leisureReopen13=day+24;
   delete s.venues[key];s.closed++;continue;
  }
  if(v.next>day)continue;
  v.next=day+leisureRules13.cycle;
  if((row.prospects?.filter(id=>id!==owner?.id).length||0)<1||!leisureHost166(owner,row.t,v,leisureWage13(row.t))||dist(owner,row.site)>leisureRules13.range){
   v.misses++;continue;
  }
  s.runs[key]={site:v.site,town:v.town,day,owner:v.owner,mode166:v.mode166||'private',wage:leisureWage13(row.t),price:leisureTicket13(row.t),
   host:null,performer:null,guests:[],reel149:typeof cinemaProgram149==='function'?cinemaProgram149(v.site)?.id??null:null};
 }
}
function leisureApproach13(p,site){
 if(commuteOnSite(p,site))return true;
 moveToward(p,site.x,site.y,3,'walk');
 return commuteOnSite(p,site);
}
function leisureCanReach13(p,site){
 return commuteOnSite(p,site)||(dist(p,site)<=leisureRules13.range&&transportLocalReachable(p,site,8));
}
function leisureOpen13(p,row,state=false){
 const {t,site}=row,s=leisureLedger13(),fee=leisureRules13.permit;
 if(site.leisureReopen13>day||s.venues[site.id]||Object.values(s.venues).some(v=>v.owner===p.id)||!leisureFree13(p)||
    leisureMarketTown13(site)!==t||(row.prospects?row.prospects.filter(id=>id!==p.id).length<1:row.demand<1))return false;
 if(state?!leisureStateOpen166(p,row):leisureHasPaidWork13(p)||p.loan||p.money<leisureCashReserve13(p,t)+fee+leisureWage13(t))return false;
 if(!leisureApproach13(p,site)){p.last=state?'沿路前往市场开设国营演出':'沿路前往市场申请演出摊位';return false;}
 const paid=state?0:moveCash(p,ensureStock(t),fee);
 if(paid){recordCash(p,-paid,'市场演出摊位租金');fiscalNote161(t,'演出摊位租金',paid);}
 s.fees+=paid;
 const mode=state?'state':'private';
 s.venues[site.id]={site:site.id,town:t.id,owner:p.id,mode166:mode,opened:day,next:day+2,held:0,misses:0,
  label:state?'国营市集演出':p.curiosity>.66?'故事场':'市集乐场',tickets:0,wages:0,fee:paid};
 p.last=state?'实际到场承办国营演出，尚未开演':'付费租用市场场地，后天尝试开演';p.leisureAction13=day;
 worldTrace('休闲经营',{subject:t.name,action:state?'在市场开设国营演出':'租下演出摊位',
  reason:state?'实际有可负担且愿意购票的邻近客源，国库与口粮有余量；未虚增启动资金':'附近有与经营者不同的居民可负担门票；个人现金实际转入市场所在公库',
  delta:{rent:paid},links:{person:p.id,site:site.id,town:t.id}});
 return true;
}
function leisureJoin13(p,t,site,run,role){
 if(p.leisureAction13===day||run.day!==day||run.closed||!leisureFree13(p)||p.tribeId!==run.town||
    leisureMarketTown13(site)!==t)return;
 if(role==='host'&&(p.id!==run.owner||run.host!==null||!leisureHost166(p,t,run,run.wage)))return;
 if(role==='performer'&&(p.id===run.owner||run.performer!==null||run.guests.includes(p.id)||leisureHasPaidWork13(p)))return;
 if(role==='guest'&&(p.id===run.owner||run.performer===p.id||run.guests.includes(p.id)||run.guests.length>=leisureRules13.seats||
    !leisureGuest13(p,t,run.price)))return;
 if(!leisureApproach13(p,site)){p.last='步行前往演出，尚未到场，不结算';return;}
 p.leisureAction13=day;
 if(role==='guest'){run.guests.push(p.id);p.last='来到演出场地，开演后才买票';}
 else if(role==='host'){run.host=p.id;p.last='摊主实际到场准备开演';}
 else{run.performer=p.id;p.last='艺人抵达，演出完成后领薪';}
}
function leisureChoices13(p,_family,choices){
 adultRetailChoices167(p,choices);
 if(typeof cinemaChoices149==='function')cinemaChoices149(p,choices);
 const rows=leisureDaily13().get(p.tribeId);
 if(!rows?.length||p.leisureAction13===day||!leisureFree13(p))return;
 const s=leisureLedger13();
 for(const row of rows){
  const {t,site,demand}=row;
  if(dist(p,site)>leisureRules13.range)continue;
  const run=s.runs[site.id],v=s.venues[site.id];
  if(run?.day===day&&!run.closed){
   const role=p.id===run.owner?'host':
    run.performer===null&&run.guests.length>=leisureRules13.guestMin&&!leisureHasPaidWork13(p)&&(p.outgoing>.62||p.curiosity>.64)?'performer':
    run.guests.length<leisureRules13.seats&&leisureGuest13(p,t,run.price)?'guest':null;
   if(!role||!leisureCanReach13(p,site))continue;
   if(role==='host'&&!leisureHost166(p,t,run,run.wage))continue;
   const opportunity=role==='guest'?7.25+(1-p.social)*1.5+leisureInterest166(p)*1.3+Math.min(.6,leisureAvailable166(p,t)/20):role==='performer'?9.8+p.outgoing:11.1;
   const name={host:run.mode166==='state'?'主持国营市集演出':'主持市集演出',performer:'受雇表演',guest:run.reel149?'观看手摇默片':'观看市集演出'}[role];
   const reason={host:run.mode166==='state'?'国营场地，实际完成才从国库付艺人班薪':'用今天一回合经营摊位，扣除艺人实际班薪',performer:'实际到场开演后领 '+moneyText(run.wage)+' 币班薪',
    guest:'口粮与必需支出已留足；实际开演才支付 '+moneyText(run.price)+' 币'}[role];
   choices.push({name,score:opportunity+(role==='guest'?2.4:1.8)+(t.modern16?.metro17?.leisure||0)-dist(p,site)*.20,reason,perform:()=>leisureJoin13(p,t,site,run,role)});
  }else if(v&&v.next>day&&v.next-day<=2&&!commuteOnSite(p,site)&&
     (p.id===v.owner?leisureHost166(p,t,v,leisureWage13(t)):leisureGuest13(p,t,leisureTicket13(t)))&&leisureCanReach13(p,site)){
   choices.push({name:'提前前往演出场地',score:(p.id===v.owner?11:8.6)+leisureInterest166(p)*1.5+(t.modern16?.metro17?.leisure||0)-dist(p,site)*.10,
    reason:'提前步行，不预扣门票；当场自愿买票且开演才结算',perform:()=>{
     if(p.id!==v.owner&&!leisureGuest13(p,t,leisureTicket13(t)))return;
     if(!leisureApproach13(p,site))p.last='提前步行前往演出场地，暂无门票支出';
     else p.last='提前抵达演出市场，暂无门票支出';
    }});
  }else if(!v&&!(site.leisureReopen13>day)&&leisureCanReach13(p,site)&&leisureStateOpen166(p,row)){
   choices.push({name:'承办国营市集演出',score:9+leisureInterest166(p)-dist(p,site)*.14,
    reason:'需连续观察到可负担客源，且公仓和国库余量足够',perform:()=>leisureOpen13(p,row,true)});
  }else if(!v&&!(site.leisureReopen13>day)&&demand>=1&&row.prospects?.some(id=>id!==p.id)&&!p.loan&&!leisureHasPaidWork13(p)&&(p.ambition>=.45||p.outgoing>=.65)&&p.money>=leisureCashReserve13(p,t)+leisureRules13.permit+leisureWage13(t)&&
    !Object.values(s.venues).some(x=>x.owner===p.id)&&leisureCanReach13(p,site)){
   choices.push({name:'租用演出摊位',score:8.5+p.ambition*1.3-dist(p,site)*.16,
    reason:'附近有可负担休闲消费的居民，自付市场租金，经营不保证收入',perform:()=>leisureOpen13(p,row)});
  }
 }
}
function leisureClose13(){
 const s=economy.leisure13;if(!s||s.day!==day||!Object.keys(s.runs).length)return;
 const sites=new Map(buildings.filter(leisureSite13).map(site=>[site.id,site]));
 const at=(p,site,t)=>p?.lastActDay===day&&p.leisureAction13===day&&p.tribeId===t.id&&p.alive&&!p.hunger&&p.food>=foodNeed(p)*2&&commuteOnSite(p,site);
 for(const run of Object.values(s.runs)){
  if(run.closed)continue;
  run.closed=true;
  const v=s.venues[run.site],site=sites.get(run.site),t=leisureMarketTown13(site);
  if(!v)continue;
  const owner=registry.get(run.owner),performer=registry.get(run.performer);
  const familySeats=new Map();
  const guests=t?.id!==run.town?[]:run.guests.map(id=>registry.get(id)).filter(p=>{
   if(!at(p,site,t)||!leisureGuest13(p,t,run.price))return false;
   if(typeof lifeFamilyKey148!=='function'||typeof lifeBudgetFor148!=='function')return true;
   const k=lifeFamilyKey148(p),room=familySeats.get(k)??Math.max(0,lifeBudgetFor148(p).after);
   if(room+1e-9<run.price)return false;
   familySeats.set(k,room-run.price);return true;
  });
  const hired=!!t&&at(performer,site,t),isState=v.mode166==='state',account=isState&&t?ensureStock(t):owner;
  if(!t||t.id!==run.town||run.host!==owner?.id||!at(owner,site,t)||guests.length<(hired?leisureRules13.guestMin:1)||
     !leisureHost166(owner,t,v,run.wage)){
   v.misses++;s.cancelled++;
   s.recent.unshift({day,site:run.site,owner:run.owner,attendees:0,revenue:0,wage:0,opened:false});
   if(s.recent.length>20)s.recent.length=20;
   if(t)worldTrace('休闲经营',{subject:t.name,action:'演出取消',reason:'摊主、艺人、支付余量或实到观众不足，未扣门票、未发班薪',
    links:{person:run.owner,site:run.site,town:t.id}});
   continue;
  }
  const film=run.reel149&&typeof cinemaScreen149==='function'?cinemaScreen149(run,hired,hired?performer:owner):null;
  if(run.reel149&&!film){v.misses++;s.cancelled++;continue;}
  const wage=hired?moveCash(account,performer,run.wage):0; if(hired){if(isState)fiscalNote161(t,'国营演出实付班薪',-wage);else recordCash(owner,-wage,'演出班薪支出');recordCash(performer,wage,'市集表演班薪');
  finance(performer).paid+=wage;finance(performer).earned+=wage;
  performer.last='完成表演，收入 '+moneyText(wage)+' 币';}
  let revenue=0,social=0,stress=0;
  for(const p of guests){
   const paid=moveCash(p,account,run.price);recordCash(p,-paid,'市集演出门票');revenue+=paid;trades++;
   const before=p.social,a=mind12(p),pressure=a.stress;
   p.social=Math.min(1,p.social+.20);p.energy=Math.min(1,p.energy+.08);a.stress=Math.max(0,a.stress-.17);
   p.mood=clamp(.43*Math.min(1,p.food/6)+.26*p.energy+.26*p.social+.05*p.health/100,0,1);
   social+=p.social-before;stress+=pressure-a.stress;p.leisureNext13=day+leisureRules13.returnAfter;
   p.last=(film?'实际看完《'+film.title+'》':'实际听完'+v.label)+'；门票 '+moneyText(paid)+' 币';
  }
  if(isState){fiscalNote161(t,'国营演出实收门票',revenue);s.stateSessions166=(s.stateSessions166||0)+1;
   s.stateRevenue166=(s.stateRevenue166||0)+revenue;s.stateWages166=(s.stateWages166||0)+wage;}
  else recordCash(owner,revenue,'市集演出门票收入');
  const tax=leisureTicketTax166(t,v,owner,revenue,wage);s.privateTax166=(s.privateTax166||0)+tax;
  owner.last='已完成演出，'+guests.length+' 人实到购票';
  if(film)cinemaBook149().tickets+=revenue; s.sessions++;if(!hired&&!film)s.soloSessions=(s.soloSessions||0)+1;s.admissions+=guests.length;s.tickets+=revenue;
  metric16(t,'guests17',guests.length);metric16(t,'tickets17',revenue);s.wages+=wage;
  v.held++;v.misses=0;v.tickets+=revenue;v.wages+=wage;v.tax166=(v.tax166||0)+tax;
  s.recent.unshift({day,site:run.site,owner:owner.id,worker:hired?performer.id:null,solo:!hired,reel:film?.id??null,title:film?.title??null,visitors:guests.map(p=>p.id),attendees:guests.length,revenue,wage,tax,mode166:isState?'state':'private',social,stress,opened:true});
  if(s.recent.length>20)s.recent.length=20;
  worldTrace('休闲经营',{subject:t.name,action:film?'真实默片放映完成':'真实演出完成',reason:'摊主和观众实际到场；雇用的艺人实到才领薪，无艺人时由摊主自演',
   delta:{visitors:guests.length,tickets:revenue,wages:wage,tax,social,stress},links:{person:owner.id,worker:hired?performer.id:undefined,site:site.id,town:t.id}});
 }
}
function leisureSummary13(){
 const s=economy.leisure13;
 return {cinema:typeof cinemaMetrics149==='function'?cinemaMetrics149():null,soloSessions:s?.soloSessions||0,venues:Object.keys(s?.venues||{}).length,sessions:s?.sessions||0,cancelled:s?.cancelled||0,closed:s?.closed||0,
  admissions:s?.admissions||0,tickets:s?.tickets||0,wages:s?.wages||0,fees:s?.fees||0,recent:s?.recent||[],
  stateVenues:Object.values(s?.venues||{}).filter(v=>v.mode166==='state').length,stateSessions:s?.stateSessions166||0,
  stateRevenue:s?.stateRevenue166||0,stateWages:s?.stateWages166||0,privateTax:s?.privateTax166||0};
}

/* Fictional licensed adult-goods economy. Commodity contents are abstract. */
const ADULT167=Object.freeze({age:34,license:1,capital:6,wholesale:1.2,price:2,tax:.2,capacity:6,cool:12,range:10});
let adultFrame167=null;
function adultBook167(){return economy.adultMarket167??={shops:{},supply:{},lots:0,wholesale:0,sold:0,fees:0,retail:0,excise:0,recent:[]};}
function adultSite167(t,b){return b?.type==='market'&&leisureMarketTown13(b)?.id===t.id;}
function adultBuyer167(p,t){
 const r=ADULT167;
 return p?.age>=r.age&&p.tribeId===t.id&&leisureFree13(p)&&!p.loan?.late&&(p.adultNext167??0)<=day&&leisureAvailable166(p,t)>=r.price;
}
function adultWorker167(p,t){
 return p?.age>=ADULT167.age&&p.tribeId===t.id&&leisureFree13(p)&&p.adultAct167!==day;
}
function adultSupplier167(t,f){
 return f?.sector==='food'&&f.tribe===t.id&&registry.get(f.owner)?.alive&&
  !!cellAt(f.x,f.y)?.building&&cellTribe(cellAt(f.x,f.y))?.id===t.id;
}
function adultTown167(t){
 if(!t?.knowledge.includes('trade'))return null;
 if(adultFrame167?.day!==day||adultFrame167.world!==economy)adultFrame167={day,world:economy,towns:new Map()};
 const index=adultFrame167.towns;if(index.has(t.id))return index.get(t.id);
 const m=livingMembers(t),sites=buildings.filter(b=>adultSite167(t,b)),suppliers=economy.firms.filter(f=>adultSupplier167(t,f));
 const potential=m.filter(p=>p.age>=ADULT167.age&&adultWants167(p)&&adultBuyer167(p,t));
 const row={sites,suppliers,potential};index.set(t.id,row);return row;
}
function adultWants167(p){return p.adultPreference167??((p.id*17)%19<5);}
function adultLog167(s,event,t,b,ids,delta){
 s.recent.unshift({day,event,town:t.id,site:b?.id??null,person:ids.person??null,shop:ids.shop??null,supplier:ids.supplier??null,...delta});
 s.recent.length=Math.min(20,s.recent.length);
 worldTrace('持牌成人消费',{subject:t.name,action:event,reason:'只认实到、实际库存和现金变化；不增加健康或效率',delta,
  links:{town:t.id,site:b?.id??null,person:ids.person??null,firm:ids.supplier??null}});
}
function adultInvestment167(p,t,b,row){
 const r=ADULT167,a=adultBook167();
 if(!adultWorker167(p,t)||!adultSite167(t,b)||a.shops[b.id]||p.loan||!row.suppliers.some(f=>f.owner!==p.id)||
  row.potential.filter(q=>q!==p&&dist(q,b)<=r.range).length<2||Object.values(a.shops).some(v=>v.owner===p.id)||
  leisureAvailable166(p,t)<r.license+r.capital)return false;
 if(!leisureCanReach13(p,b)||!leisureApproach13(p,b))return false;
 const v={site:b.id,town:t.id,owner:p.id,money:0,stock:0,bought:0,sold:0,retail:0,excise:0};
 const license=moveCash(p,ensureStock(t),r.license),capital=moveCash(p,v,r.capital);a.shops[b.id]=v;a.fees+=license;
 recordCash(p,-license,'持牌零售许可费');recordCash(p,-capital,'持牌零售实缴资本');fiscalNote161(t,'持牌零售许可费',license);
 p.adultAct167=day;p.last='付费开设持牌零售店，尚无货可卖';
 adultLog167(a,'持牌零售开业',t,b,{person:p.id,shop:v.site},{license,capital});return true;
}
function adultMake167(p,t,f){
 const r=ADULT167,a=adultBook167(),slot=a.supply[f.id]??={stock:0,produced:0,sold:0,revenue:0};
 if(!adultWorker167(p,t)||p.id!==f.owner||!adultSupplier167(t,f)||slot.stock>=r.capacity||
  !Object.values(a.shops).some(v=>v.town===t.id&&v.owner!==p.id&&registry.get(v.owner)?.alive&&v.stock<r.capacity&&v.money>=r.wholesale))return false;
 if(!leisureCanReach13(p,f)||!leisureApproach13(p,f))return false;
 slot.stock++;slot.produced++;a.lots++;p.energy=Math.max(0,p.energy-.12);p.adultAct167=day;p.last='完成一班抽象商品供货作业';
 adultLog167(a,'抽象商品入供应商库',t,buildings.find(b=>cellAt(f.x,f.y)?.building===b.id),{person:p.id,supplier:f.id},{stock:1});return true;
}
function adultSupply167(p,t,v,f){
 const r=ADULT167,a=adultBook167(),slot=a.supply[f?.id];
 if(!adultWorker167(p,t)||p.id!==v.owner||v.town!==t.id||!adultSupplier167(t,f)||f.owner===p.id||
  !slot?.stock||v.money<r.wholesale||v.stock>=r.capacity||p.adultCargo167)return false;
 if(!leisureCanReach13(p,f)||!leisureApproach13(p,f))return false;
 const n=Math.min(slot.stock,r.capacity-v.stock,Math.floor(v.money/r.wholesale),3);
 if(!n)return false;
 const cash=moveCash(v,f,n*r.wholesale);f.sales+=cash;slot.stock-=n;slot.sold+=n;slot.revenue+=cash;a.wholesale+=cash;
 p.adultCargo167={site:v.site,town:t.id,n};p.adultAct167=day;p.last='支付批发货款、开始搬运持牌商品';
 adultLog167(a,'供货方实收批发货款',t,buildings.find(b=>cellAt(f.x,f.y)?.building===b.id),{person:p.id,shop:v.site,supplier:f.id},{lots:n,cash});
 return true;
}
function adultReceive167(p,t,v,b){
 const r=p.adultCargo167;
 if(!adultWorker167(p,t)||v.owner!==p.id||r?.site!==b.id||r.town!==t.id||!adultSite167(t,b))return false;
 if(!leisureCanReach13(p,b)||!leisureApproach13(p,b))return false;
 v.stock+=r.n;v.bought+=r.n;delete p.adultCargo167;p.adultAct167=day;p.last='实地运抵持牌零售店，完成入库';
 adultLog167(adultBook167(),'店铺实际收货',t,b,{person:p.id,shop:b.id},{lots:r.n});return true;
}
function adultSale167(p,t,v,b){
 const r=ADULT167,a=adultBook167(),owner=registry.get(v.owner);
 if(!adultWorker167(p,t)||!adultWants167(p)||!adultBuyer167(p,t)||p.id===v.owner||!owner?.alive||owner.tribeId!==t.id||!commuteOnSite(owner,b)||
    !adultSite167(t,b)||v.site!==b.id||v.town!==t.id||v.stock<=0)return false;
 if(!leisureCanReach13(p,b)||!leisureApproach13(p,b))return false;
 const cash=moveCash(p,v,r.price),tax=moveCash(v,ensureStock(t),r.tax);
 if(cash!==r.price||tax!==r.tax)throw Error('invalid licensed goods settlement');
 v.stock--;v.sold++;v.retail+=cash;v.excise+=tax;a.sold++;a.retail+=cash;a.excise+=tax;trades++;
 recordCash(p,-cash,'持牌商品自费购买');fiscalNote161(t,'持牌商品消费税',tax);
 p.adultAct167=day;p.adultNext167=day+r.cool;p.last='自费购买持牌成人商品';
 adultLog167(a,'实际零售成交',t,b,{person:p.id,shop:b.id},{lots:1,cash,tax});return true;
}
function adultDividend167(p,t,v,b){
 if(!adultWorker167(p,t)||v.owner!==p.id||!adultSite167(t,b)||v.money<12||!leisureCanReach13(p,b)||!leisureApproach13(p,b))return false;
 const cash=moveCash(v,p,v.money-8);v.dividend=(v.dividend||0)+cash;
 recordCash(p,cash,'持牌店铺提取利润');p.adultAct167=day;
 adultLog167(adultBook167(),'店主领取利润',t,b,{person:p.id,shop:b.id},{cash});return true;
}
function adultRetailChoices167(p,choices){
 if(p?.age<ADULT167.age||!p.alive||p.tribeId==null)return;
 const t=tribeOf(p),row=adultTown167(t);
 if(!row?.sites.length||!adultWorker167(p,t))return;
 const a=economy.adultMarket167;
 const add=(name,b,rank,perform)=>{
  if(!leisureCanReach13(p,b))return;
  choices.push({name,score:rank-dist(p,b)*.12,reason:'在实际营业地点、支付许可费和货款后才入账；不挤占基本开支',perform});
 };
 for(const b of row.sites){
  const v=a?.shops[b.id];
  if(!v){
   if(!p.loan&&p.ambition>=.53&&row.suppliers.some(f=>f.owner!==p.id)&&row.potential.filter(q=>q!==p&&dist(q,b)<=ADULT167.range).length>=2&&
      leisureAvailable166(p,t)>=ADULT167.license+ADULT167.capital)add('开设持牌零售店',b,8.9,()=>adultInvestment167(p,t,b,row));
  }else if(v.owner===p.id){
   if(p.adultCargo167?.site===b.id){add('运送持牌零售货物',b,11.7,()=>adultReceive167(p,t,v,b));continue;}
   if(v.stock<ADULT167.capacity-1&&v.money>=ADULT167.wholesale){
    const f=row.suppliers.filter(x=>x.owner!==p.id&&a.supply[x.id]?.stock>0).sort((x,y)=>dist(p,x)-dist(p,y)||x.id-y.id)[0];
    if(f)add('现场提取持牌货物',f,10.7,()=>adultSupply167(p,t,v,f));
   }
   
   if(v.stock>0&&row.potential.some(q=>q!==p&&dist(q,b)<=ADULT167.range))
    add('持牌店铺现场值班',b,9.6,()=>{if(leisureApproach13(p,b)){p.adultAct167=day;p.last='持牌零售店铺现场值班';}});
   if(v.money>=12)add('领取持牌店铺利润',b,8.8,()=>adultDividend167(p,t,v,b));
  }else if(v.stock>0&&adultWants167(p)&&adultBuyer167(p,t)){
   add('自费购买持牌成人商品',b,7.2,()=>adultSale167(p,t,v,b));
  }
 }
 if(a)for(const f of row.suppliers.filter(s=>s.owner===p.id)){
  if((a.supply[f.id]?.stock||0)<ADULT167.capacity&&Object.values(a.shops).some(v=>v.town===t.id&&v.owner!==p.id&&v.stock<ADULT167.capacity&&v.money>=ADULT167.wholesale))
    add('供应商持牌额外作业',f,8.1,()=>adultMake167(p,t,f));
 }
}
function adultRetailPanel167(t){
 const a=economy.adultMarket167,v=Object.values(a?.shops||{}).filter(v=>!t||v.town===t.id);
 const s=(k)=>v.reduce((n,x)=>n+(x[k]||0),0),n=x=>Number(x||0).toFixed(2);
 return '<h3>持牌烟草零售（成人）</h3><p>营业记录 '+v.length+' 家 · 店铺库存 '+s('stock')+' 批 · 已实收货物 '+s('bought')+' 批 · 真实成交 '+s('sold')+' 批</p>'+
 '<p>零售实收 '+n(s('retail'))+' 币 · 国库实收消费税 '+n(s('excise'))+' 币 · 店主已领取 '+n(s('dividend'))+' 币</p>'+
 '<small>虚构商品。只允许成年、有余钱的居民自愿消费，不改变健康、情绪或工作能力。</small>';
}

