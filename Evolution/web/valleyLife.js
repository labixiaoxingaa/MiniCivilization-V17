'use strict';
// 生计簿随 economy 存档。地契按住宅登记，口粮归个人，储备由同住者共管。
function lifeBook(){
 return economy.valley??={houses:{},orders:[],events:[],annual:[],arrivals:0,loss:0,delivered:0,
   year:1,harvest:0,seed:0,missed:0,relief:0,starved:0,shares:0,history:[],serial:0,closed:false};
}
function lifeEvent(kind,msg,home=null,who=null){
 const list=lifeBook().events;
 list.unshift({day,kind,msg,home,who});
 if(list.length>180)list.pop();
 const links={};if(home!=null)links.house=home;if(who!=null)links.person=who;
 worldTrace(kind,{subject:home!=null?home+' 号院':who!=null?(registry.get(who)?.name||'居民'):'河谷',action:kind,reason:msg,links});
}
function calendarDay(n=day){return (Math.max(n,1)-1)%civilYearDays169()+1;}
function baselineFoodNeed(p){return (p.age<30?.55:.8)+(economy.valley?.winter&&!economy.valley.winter.done&&calendarDay()>=calendarGate169(91)?(economy.valley.winter.extreme?.2:.1):0);}
function foodNeed(p){const base=baselineFoodNeed(p);return base-(p.farmRation?.day===day?Math.min(base*.60,p.farmRation.amount):0);}
function farmRation(m,h){
 if(!(h.animalFood>0))return;
 const site=buildings.find(b=>b.id===h.id);if(!site)return;
 for(const p of [...m].sort((a,b)=>b.hunger-a.hunger||a.food-b.food||a.id-b.id)){
  if(!commuteOnSite(p,site)&&!transportLocalReachable(site,p,6))continue;
  const base=baselineFoodNeed(p),prior=p.farmRation?.day===day?p.farmRation.amount:0;
  const n=Math.min(h.animalFood,Math.max(0,base*.60-prior));
  if(n<=0)continue;h.animalFood-=n;p.farmRation={day,amount:prior+n};
  flow11('farmPastureEaten',n);
 }
}
// Household occupancy is queried for almost every housing decision. Keep a
// live index over the actual people array; assigning home on a resident updates
// it immediately. The enumerable property remains a normal save field.
let householdIndex182=null;
const householdBindings182=new WeakSet();
function bindHousehold182(p){
 if(householdBindings182.has(p))return;
 let home=p.home;
 Object.defineProperty(p,'home',{
  enumerable:true,configurable:true,get:()=>home,set:next=>{
   if(next===home)return;
   const index=householdIndex182;
   if(index?.source===people&&index.size===people.length&&index.order.has(p)){
    const previous=index.groups.get(home);
    if(previous){const i=previous.indexOf(p);if(i>=0)previous.splice(i,1);if(!previous.length)index.groups.delete(home);}
    if(next){
     if(!index.groups.has(next))index.groups.set(next,[]);
     const residents=index.groups.get(next),position=residents.findIndex(q=>index.order.get(q)>index.order.get(p));
     if(position<0)residents.push(p);else residents.splice(position,0,p);
    }
   }
   home=next;
  }
 });
 householdBindings182.add(p);
}
function householdIndexCurrent182(){
 if(householdIndex182?.source===people&&householdIndex182.size===people.length)return householdIndex182;
 const groups=new Map(),order=new Map();
 for(let i=0;i<people.length;i++){
  const p=people[i];bindHousehold182(p);order.set(p,i);
  if(!p.home)continue;
  if(!groups.has(p.home))groups.set(p.home,[]);
  groups.get(p.home).push(p);
 }
 return householdIndex182={source:people,size:people.length,groups,order};
}
function residentsAtHome182(id){
 return (householdIndexCurrent182().groups.get(id)||[]).filter(p=>p.alive);
}
function householdGroups(){
 const index=householdIndexCurrent182();
 const groups=[...index.groups].map(([id,m])=>[id,m.filter(p=>p.alive)]).filter(([,m])=>m.length);
 groups.sort((a,b)=>index.order.get(a[1][0])-index.order.get(b[1][0]));
 return new Map(groups);
}
let buildingIndex182=null;
function buildingById182(id){
 if(buildingIndex182?.source!==buildings||buildingIndex182.size!==buildings.length||buildingIndex182.serial!==economy.buildingSerial){
  buildingIndex182={source:buildings,size:buildings.length,serial:economy.buildingSerial,byId:new Map(buildings.map(b=>[b.id,b]))};
 }
 return buildingIndex182.byId.get(id)||null;
}
function homestead(id,m){
 const v=lifeBook();
 const h=v.houses[id]??={id,store:0,seed:0,crop:0,work:0,stress:0,loss:0,received:0,missed:0,lastHarvest:0,owner:null};
 if(!registry.get(h.owner)?.alive){
  const former=registry.get(h.owner);
  const heir=former&&[former.partner,...former.children,...former.partners].map(i=>registry.get(i)).find(q=>q?.alive);
  const chosen=heir||m.find(q=>q.age>=30)||m[0];
  if(chosen){
   h.owner=chosen.id;
   if(former){farmTerms(h).log.unshift({day,kind:"继承",msg:former.name+" 的田契由 "+chosen.name+" 继承。"});lifeEvent('继承',`${chosen.name} 接过 ${former.name} 的 ${id} 号田契，保留佃户与存粮。`,id,chosen.id);memory(chosen,`继承 ${id} 号田契`);}
  }
 }
 return h;
}
function localCouncil(m){
 const known=new Set(m.map(p=>p.tribeId).filter(id=>id!=null));
 if(known.size>1&&m[0]?.home&&m.every(p=>p.home===m[0].home)){
  const host=crossKinTownAtHome24(m[0].home);
  if(host&&known.has(host.id))return host;
 }
 const votes=new Map();
 for(const p of m)if(p.tribeId)votes.set(p.tribeId,(votes.get(p.tribeId)||0)+1);
 const id=[...votes].sort((a,b)=>b[1]-a[1])[0]?.[0];
 return tribes.find(t=>t.id===id);
}
function commons(t){return t.commons??={grain:0,policy:'mutual',aid:0,organised:0,until:0,meeting:0,canal:false,petition:null};}
function baselineLifeTransfer19(m,h){
 const v=lifeBook();
 // 分餐优先使用共仓，再向仍有余粮的家人求助。
 for(const p of m){
  const need=Math.max(0,foodNeed(p)*2-p.food);
  if(!need)continue;
  const n=Math.min(need,h.store);
  h.store-=n;p.food+=n;v.shares+=n;
  if(p.food>=foodNeed(p))continue;
  const donor=m.find(q=>q.food>3&&isFamily(q,p));
  if(donor){donor.food--;p.food++;help12(donor,p,1);familyAids++;v.shares++;relation(p,donor,.03);}
 }
}
function lifeTransfer(m,h){

 const v=lifeBook();farmRation(m,h);
 const dwelling28=lineageDwelling(h.id);
 const eligible=m.filter(p=>p.alive&&!lineageInTransit(p)&&!p.transit10);
 const access28=p=>dwelling28&&(commuteOnSite(p,dwelling28)||dist(p,dwelling28)<=6&&transportLocalReachable(dwelling28,p,6));
 const fill=(p,target)=>{
  if(!h.store||p.food>=target||!access28(p))return 0;
  const n=Math.min(Math.max(0,target-p.food),h.store);
  if(n>0){h.store-=n;p.food+=n;v.shares+=n;}
  return n;
 };
 // Share one meal before reserving a second: prioritize anyone at immediate
 // starvation risk, then dependents, then other people missing today's meal.
 const risk=p=>debt28(p)+Number(p.age<30);
 const first=eligible.filter(p=>p.food<foodNeed(p)).sort((a,b)=>risk(b)-risk(a)||b.hunger-a.hunger||a.id-b.id);
 for(const p of first){
  const demand=foodNeed(p);let moved=fill(p,demand);
  if(p.food+1e-8<demand){
   // 同住即家人：m 本身就是同一院落的住户，互济不必再要求血缘。
   // 原限制 isFamily(血缘)+dist<=6 让配偶/非血缘同住者、暂时外出者互相救济失败。
   for(const donor of eligible){
    if(donor===p||donor.hunger||dist(donor,p)>9||!transportLocalReachable(donor,p,9))continue;
    const n=Math.min(Math.max(0,demand-p.food),Math.max(0,donor.food-2*foodNeed(donor)),1);
    if(n<=1e-8)continue;
    donor.food-=n;p.food+=n;moved+=n;
    help12(donor,p,n);familyAids++;v.shares+=n;relation(p,donor,.03);
    if(p.food+1e-8>=demand)break;
   }
  }
  if(p.age<30&&moved>1e-8&&p.food+1e-8>=demand){
   const b=lineagePopulationBook();b.priorityMeals=(b.priorityMeals||0)+1;b.priorityGrain=(b.priorityGrain||0)+moved;
  }
 }
 for(const p of eligible)fill(p,2*foodNeed(p));
}
// Autumn storage uses a farmer's daytime action. The target is a third of
// winter; households still depend on gathering, purchases and public relief.
function autumnStoreChoice182(p,choices){
 if(calendarSeason169()!==2||p.role!==0||p.age<30||p.hunger||p.energy<.4||
    p.transit10||lineageInTransit(p)||campaignAssignment(p)||p.strikeUntil>=day||
    !p.home||!hasTech(p,'silos')||p.food+1e-8<2*foodNeed(p))return;
 const h=lifeBook().houses[p.home],home=lineageDwelling(p.home);
 if(!h||!home)return;
 const m=residentsAtHome182(p.home);
 const demand=totalOf(m,baselineFoodNeed);
 const target=Math.min(m.length*30,demand*civilYearDays169()/12);
 const surplus=()=>Math.max(0,p.food-2*baselineFoodNeed(p));
 const onsite=commuteOnSite(p,home);
 // The manual cellar uses four wood. Only use wood physically present here.
 if(!h.cellar&&onsite&&h.store>=3*demand){
  const providers=m.filter(q=>q.wood>0&&!q.transit10&&!lineageInTransit(q)&&commuteOnSite(q,home));
  if(totalOf(providers,q=>q.wood)>=4){
   choices.push({name:'修建地窖',score:10,reason:'已有秋粮，花四木减少储藏损耗',perform:()=>{
    if(buildCellar182(h,providers)){p.last='在院内用四木修成地窖';lifeEvent('家计',p.last,h.id,p.id);}
   }});
   return;
  }
 }
 if(!(h.store<target)||!onsite&&!transportLocalReachable(p,home,12))return;
 const carry=surplus()>=1;
 choices.push({name:carry?'秋粮入仓':'采集冬粮',score:5.3+4*(1-h.store/target),
  reason:'冬季野外食物再生较慢，趁秋季为同住家人备粮',perform:()=>{
   if(!carry){forage(p,'food');return;}
   if(!commuteOnSite(p,home))moveToward(p,home.x,home.y,3,'walk');
   if(!commuteOnSite(p,home)){p.last='携余粮返回院落';return;}
   const n=Math.min(surplus(),Math.max(0,target-h.store));
   p.food-=n;h.store+=n;flow11('homeStore',n);
   p.last='秋粮入仓 '+n.toFixed(1)+' 份';
  }});
}
function fieldChoice(p,choices){
 if(!p.home||p.age<30||p.food<2||campaignAssignment(p))return;
 const h=lifeBook().houses[p.home],d=calendarDay();
 if(h){farmPastureChoice(p,h,buildings.find(b=>b.id===h.id),choices);farmBuyTools157(p,tribeOf(p),h,choices);}
 if(!h||d>calendarEnd169(60)||!farmVacancy(h)||h.crop<=0||p.energy<.26)return;
 const tending=d>calendarEnd169(30);
 choices.push({name:tending?'灌溉':'耕田',score:5.3+(p.role===0?4:0)+(!tending?1.7:0)+(drought?1:0),
  reason:`家里播下 ${h.crop} 份种粮，本季还缺 ${farmVacancy(h)} 班农活`,
  perform:()=>{
   const site=buildings.find(b=>b.id===h.id);
   if(site&&farmIndustrialStatus22(h,p,site)&&!commuteOnSite(p,site)&&transportLocalReachable(p,site,7)){
    moveToward(p,site.x,site.y,2,'walk');
    if(!commuteOnSite(p,site)){p.last='前往院落操作动力农具';return;}
   }
   // 返院装配/使用耕具：部落有金属工具可借时也应返院（哪怕农民自己没有成品工具）。
   // 原条件要求"已有耕具或个人工具"，导致无工具农民不移动就 workField，
   // 人在田院外 → farmImplement 的 commute 检查失败 → 金属耕具链从未运转。
   const canBorrowMetal=!!(tribeOf(p)?.stock?.metalTools>0);
   if(site&&farmVacancy(h)>=2&&p.food>=2&&p.energy>=.35&&
      (h.land?.implement?.uses>0||farmLivelihoodReady19(p)&&farmKit182(p,h,site,canBorrowMetal?0:1,1))&&
      !commuteOnSite(p,site)&&transportLocalReachable(p,site,5)){
    moveToward(p,site.x,site.y,2,'walk');
    if(!commuteOnSite(p,site)){p.last='返院使用耕具';return;}
   }
   workField(p,h);
  }});
}
// Household decisions run after existing warehouse relief and before residents eat their daily ration.
function householdFoodPolicy(groups){
 const v=lifeBook(),incoming=new Map();
 for(const o of v.orders){
  if(o.key!=='food')continue;
  const buyer=registry.get(o.who),id=o.rescue?o.home:buyer?.home;
  if(!id||(!o.rescue&&o.home!==id))continue;
  const list=incoming.get(id)||[];list.push(o);incoming.set(id,list);
 }
 const staged=[...groups].sort((a,b)=>Math.max(0,...b[1].map(p=>p.hunger))-Math.max(0,...a[1].map(p=>p.hunger))||a[0]-b[0]);
 for(const [id,m] of staged){
  const h=v.houses[id],t=localCouncil(m);
  if(!h||!m.length)continue;
  const adult=m.filter(p=>p.age>=30).sort((a,b)=>b.money-a.money||a.id-b.id)[0];
  if(!adult)continue;
  const need=totalOf(m,foodNeed),days=(h.store+totalOf(m,p=>p.food))/need;
  const shortage=()=>m.filter(p=>p.food+1e-8<foodNeed(p)).sort((a,b)=>b.hunger-a.hunger||a.food-b.food||a.id-b.id);
  const write=(kind,msg,extra={})=>{
   const prev=h.foodDecision;
   h.foodDecision={day,kind,msg,foodDays:+days.toFixed(2),...extra};
   if(prev?.kind!==kind||extra.draw||day-(h.foodDecisionEvent||0)>=10){
    h.foodDecisionEvent=day;lifeEvent('家计',id+' 号院 · '+msg,id,adult.id);
   }
  };
  if(calendarDay()===calendarGate169(21)&&h.seedTrail?.[v.year-1]){
   const target=cropCapacity28(h,m),unfilled=Math.max(0,target-h.crop);
   h.seedReport={year:v.year,drawn:h.seedTrail[v.year-1],sown:h.crop,target,unfilled};
   lifeEvent('播种',id+' 号院去年吃掉 '+h.seedTrail[v.year-1]+' 份种粮；本季播 '+h.crop+'/'+target+' 份，'+(unfilled?'播种有缺口':'已补足目标')+'。',id,adult.id);
  }
  if(days>=2&&!shortage().length && seasonGrainRisk180() && t?.knowledge.includes('trade') && days<4 &&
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
  if(days>=2&&!shortage().length){if(h.foodDecision?.kind!=='safe')h.foodDecision={day,kind:'safe',msg:'现有余粮可覆盖近期口粮。',foodDays:+days.toFixed(2)};continue;}
  const orders=incoming.get(id)||[];
  const openOrders=orders.filter(o=>!o.blocked&&Number.isFinite(o.eta)&&o.path?.length&&
    o.path.slice((o.voyage?.leg||0)+1).every((b,i)=>shipCanStep(o.path[(o.voyage?.leg||0)+i],b,'walk',o.path[0],o.path.at(-1))));
  const ready=openOrders.filter(o=>o.eta<=day+Math.floor(days+1e-8)&&o.n>=1).sort((a,b)=>a.eta-b.eta)[0];
  if(ready&&!shortage().length){write('wait','手头口粮能撑到第 '+ready.eta+' 天，先等已有运单。',{eta:ready.eta});continue;}
  let act='';
  // A nearby household can request a legal same-day purchase using the existing rules.
  if(shortage().length&&m.some(p=>p.hunger>0)&&buyMeal(id,m))act='现场购粮';
  // An existing paid delivery is not a meal. If it is late, one recipient
  // already present at a real shop may buy today's food locally.
  if(!act&&!ready&&t&&orders.some(o=>!o.rescue)&&shortage().length&&
     householdLatePickup(m,t,orders))act='在场加购今日口粮';
  if(days<2&&!ready&&t&&!orders.some(o=>!o.rescue)){
   const buyer=m.filter(p=>p.age>=30&&p.money>0).sort((a,b)=>b.money-a.money||a.id-b.id)[0];
   const offer=buyer&&retailQuote(buyer,t,'food');
   if(offer&&offer.days<=Math.max(1,Math.min(3,Math.floor(days)+1))&&
      retailBuy(buyer,t,'food',Math.max(1,Math.min(3,Math.ceil(2*need))),buyer.money,offer)){
    act=act?act+'、订粮':'订粮';
    if(!offer.days)lifeTransfer(m,h);
   }
  }
  if(days<1&&!ready&&!act&&t&&!orders.some(o=>o.rescue)&&day>=(h.nextFoodRequest||0)){
   h.nextFoodRequest=day+3;
   const e=emergencyPlan(id,groups);
   if(e&&e.days<=3&&emergencyShip(id,e))act='请求调粮';
  }
  const unmet=shortage(),risk=unmet.some(p=>p.hunger>0);
  if(risk&&h.seed>=1){
   // Draw only for today, with at most two whole units per household per day.
   const loss=Math.min(2,Math.floor(h.seed),Math.ceil(totalOf(unmet,p=>foodNeed(p)-p.food)-1e-8));
   if(loss>0){
    farmTakeSeed(h,null,loss);let remain=loss;
    for(const p of unmet){const n=Math.min(remain,foodNeed(p)-p.food);p.food+=n;remain-=n;}
    h.store+=remain;
    if(h.seedDraw?.year!==v.year)h.seedDraw={year:v.year,n:0};
    h.seedDraw.n+=loss;
    h.seedTrail??={};
    h.seedTrail[v.year]=(h.seedTrail[v.year]||0)+loss;
    delete h.seedTrail[v.year-2];
    const label=orders.some(o=>o.blocked)?'已有运单受阻':act?'已'+act+'但今日仍不够':orders.length?'来粮赶不上今日':'今日无及时可得口粮';
    write('seed',label+'；动用 '+loss+' 份种粮、留种余 '+h.seed+' 份，春播前需要补种。',{draw:loss,seedAfter:h.seed});continue;
   }
  }
  if(act)write('request','口粮偏低，已'+act+'；下一餐仍按实际到账结算。');
  else if(unmet.length||days<1)write('short',unmet.length?'现有口粮不够，暂未找到可及时供应的方案。':'当前只能靠现有口粮，未找到可及时买到的新增口粮。');
 }
}

function beginFarms(){
 const v=lifeBook(),d=calendarDay();
 if(d===1){v.year=civilYear169();for(const k of ['harvest','seed','relief','missed','starved','shares'])v[k]=0;}
 tenancyCalendarDay();winterDay();receiveRetail();settleFamilies();localFieldJobs.clear();
 const groups=householdGroups();
 for(const [id,m] of groups){
  const h=homestead(id,m),t=localCouncil(m),c=t&&commons(t);
  if(d===1){h.missed=h.received=h.lastHarvest=0;}
  const site=buildings.find(b=>b.id===id);
  if(tenancyCanSow(h,m,t)&&farmPlotPlanting170(h,site,d)){
   const target=ecologySowTarget(h,farmHydrologySite(h,site),m,t,cropCapacity28(h,m));
   if(h.crop<target)v.seed+=farmPlantSeed(h,m,site,target);
  }
  farmPastureDay(h);farmSoilDay21(h,site);
  prepareField(h,m,t,d);
  if(farmGrowth170(h,d)){
   farmCropWeatherDay(h,site);
   const frostRelief=1-Math.max(0,Math.min(1,Number(disasterMitigation(t,'frost'))||0));
   const droughtRelief=1-Math.max(0,Math.min(1,Number(disasterMitigation(t,'drought'))||0));
   h.stress+=((drought>0?droughtRelief:1)*ecologyFieldPressure(h,farmHydrologySite(h,site),t)+(frost>0?frostRelief*.6*farmCropColdFactor(h):0))/calendarScale169();
  }
  if(h.crop>0&&d===farmHarvestDay170(h))farmSettlement(h,m,t);
  if(d%10===0&&h.store>0){
   const loss=h.store*(h.cellar?.008:.055);flow11('spoil12',loss);h.store-=loss;v.loss+=loss;h.loss+=loss;
  }
  const pantry28=lineageDwelling(id);
  // 储备池入口：有余粮的家人把超出"两天口粮+1"的部分存入家仓。
  // 原门槛 p.food>10 脱离实际（村民普遍 food 2~3），从不触发 → 家仓永远空 → 弱者无粮可分。
  // 真实逻辑：有余粮就囤，家庭粮仓是抵御缺粮的第一道缓冲。
  for(const p of m)if(pantry28&&p.food>2*baselineFoodNeed(p)+1&&h.store<m.length*30&&!p.transit10&&!lineageInTransit(p)&&transportLocalReachable(p,pantry28,6)){p.food--;h.store++;flow11('homeStore',1);}
  lifeTransfer(m,h);
 }
 // 先处理最缺粮的院落，避免住户登记顺序决定救济资格。
 for(const [id,m] of [...groups].sort((a,b)=>totalOf(b[1],p=>+!!p.hunger)-totalOf(a[1],p=>+!!p.hunger))){
  const t=localCouncil(m);if(!t)continue;
  const c=commons(t),h=v.houses[id];
  if(c.policy==='private'||(c.policy==='reserve'&&d<=calendarEnd169(90)&&day>c.until))continue;
  for(const p of m)if(p.food<foodNeed(p)*1.5&&c.grain>0){
   const n=Math.min(c.grain,2);c.grain-=n;p.food+=n;h.received+=n;c.aid+=n;v.relief+=n;
   p.trust=Math.min(1,p.trust+.025);
   if(!p.lastAid||day-p.lastAid>10)lifeEvent('赈济',`${p.name} 余粮不足两餐，领取 ${t.name} 互助仓 ${n.toFixed(1)} 份。`,id,p.id);
   p.lastAid=day;
  }
 }
 householdFoodPolicy(groups);
}
function closeFarms(){
 const v=lifeBook(),d=calendarDay();
 for(const p of people){
  if(p.hunger){const h=v.houses[p.home];
   p.hardship=Math.min(30,(p.hardship||0)+3);
   if(p.hunger===1){
    const cause=v.orders.some(o=>o.who===p.id&&o.key==='food')?'粮还在路上':p.money<quote(tribeOf(p),'food')?'现金不足一份粮价':'未能及时购粮或采集';
    p.lastShortage=cause;memory(p,'缺餐 · '+cause);
    if(!p.lastReport||day-p.lastReport>=12){lifeEvent('缺餐',`${p.name} · ${cause}，家仓余 ${(h?.store||0).toFixed(1)} 份。`,p.home,p.id);p.lastReport=day;}
   }
  }else p.hardship=Math.max(0,(p.hardship||0)-.25);
 }
 if(v.calendarLog169!==day&&(d===calendarGate169(61)||civilYearDays169()===360&&d===220||d===calendarGate169(91)||d===civilYearDays169())){v.calendarLog169=day;
  const firstAutumn=d===calendarGate169(61),lastCrop=civilYearDays169()===360&&d===220;const msg=firstAutumn&&civilYearDays169()===360?('入秋，各田按实际作物分批到期；截至今日已收 '+v.harvest+' 份。'):firstAutumn||lastCrop?`秋收 ${v.harvest} 份，春播共用种 ${v.seed} 份。`:d===calendarGate169(91)?'入冬，野外产出锐减，冬储仓开始放粮。':`全年缺餐 ${v.missed} 人日，饿亡 ${v.starved} 人，互助仓救济 ${v.relief.toFixed(0)} 份。`;
  lifeEvent('年鉴',msg);civilizationEvent('民生',msg);
  if(d===civilYearDays169())v.annual.unshift({year:v.year,harvest:v.harvest,missed:v.missed,starved:v.starved,relief:v.relief,pop:people.length});
 }
 endWinter();
 if(day%5===0){v.history.push({day,low:people.filter(p=>p.food<2).length,food:totalOf(Object.values(v.houses),h=>h.store),pop:people.length});if(v.history.length>48)v.history.shift();}
}


// 家庭订货送到委托时的住宅或取货点。成交时付款，抵达后才可使用；停业不撤销已发货订单。
function retailRoute(f,dest){
 const a=tileKey(f.x,f.y),b=tileKey(dest.x,dest.y);
 if(a===b)return [a];
 if(!cells[a]||!cells[b]||cells[a].water||cells[b].water)return [];
 return travelPath(a,b,1);
}
function retailQuote(p,t,key){
 const dest=buildings.find(b=>b.id===p.home)||p;
 const offers=economy.firms.filter(f=>f.sector===key&&f.stock>=1&&allowedTrade14(t?.id,f.tribe))
  .map(f=>({f,price:quote(tribes.find(a=>a.id===f.tribe),key),distance:dist(f,dest)}))
  .sort((a,b)=>a.price+a.distance*.025-b.price-b.distance*.025);
 let best=null;
 for(const o of offers){
  if(best&&o.price>=best.cost)continue;
  const path=retailRoute(o.f,dest);if(!path.length)continue;
  const effort=retailParcelEffort(path);
  const cost=Math.round((o.price+effort*.025)*100)/100;
  if(!best||cost<best.cost)best={f:o.f,cost,path,days:retailParcelDays(path)};
 }
 return best;
}
function retailBuy(p,t,key,count,limit,knownOffer=null,use='家庭'){
 const v=lifeBook();
 if(v.orders.some(o=>o.who===p.id&&o.key===key&&!o.rescue))return false;
 const offer=knownOffer||retailQuote(p,t,key);if(!offer)return false;
 const sold=retailCheckout(p,key,count,limit,offer);
 if(sold)observeDemand182(tribes.find(q=>q.id===offer.f.tribe),key,use,offer.f);
 return sold;
}
function onsiteFoodOffer28(p,t){
  if(!t||p.transit10||lineageInTransit(p)||p.money<=0)return;
  const sites=[];
  for(const f of economy.firms){
   if(f.sector!=='food'||!(f.stock>=1)||!commuteOnSite(p,f))continue;
   const town=tribes.find(q=>q.id===f.tribe);
   if(!town||!allowedTrade14(t.id,town.id))continue;
   const cost=quote(town,'food');
   if(!(cost>0)||p.money+1e-8<cost)continue;
   sites.push({f,cost,days:0,path:[tileKey(p.x,p.y)]});
  }
  return sites.sort((a,b)=>a.cost-b.cost||a.f.id-b.f.id)[0];
}
// An urgent shop visit is one real action, not a shipment or a remote transfer.
function walkFoodPurchase183(p,t){
 if(!t||p.transit10||lineageInTransit(p)||!(p.money>0))return false;
 const offers=[];
 for(const f of economy.firms){
  if(f.sector!=='food'||!(f.stock>=1)||commuteOnSite(p,f)||dist(p,f)>3||!allowedTrade14(t.id,f.tribe))continue;
  const seller=tribes.find(q=>q.id===f.tribe),price=seller&&quote(seller,'food');
  if(!(price>0)||p.money<price||!transportLocalReachable(p,f,3))continue;
  offers.push({f,price,d:dist(p,f)});
 }
 const o=offers.sort((a,b)=>a.d-b.d||a.price-b.price||a.f.id-b.f.id)[0];if(!o)return false;
 const x=p.x,y=p.y;moveToward(p,o.f.x,o.f.y,3,'walk');
 if(!commuteOnSite(p,o.f)){if(x===p.x&&y===p.y)return false;p.last='前往附近食品铺，尚未付款';return true;}
 const shop=onsiteFoodOffer28(p,t);
 if(!shop||!retailCheckout(p,'food',1,p.money,shop))return x!==p.x||y!==p.y;
 const b=lifeBook();b.urgentStoreMeals183=(b.urgentStoreMeals183||0)+1;return true;
}
function householdLatePickup(m,t,orders){
 const pending=new Map(orders.filter(o=>!o.rescue&&o.key==='food').map(o=>[o.who,o]));
 if(!pending.size)return false;
 const buyers=m.filter(p=>p.alive&&p.age>=30&&p.hunger>0&&p.food+1e-8<foodNeed(p)&&p.money>0&&
  p.mealDay!==day&&!p.transit10&&pending.has(p.id)).sort((a,b)=>b.hunger-a.hunger||a.food-b.food||a.id-b.id);
 for(const p of buyers){
  const shop=onsiteFoodOffer28(p,t);
  if(!shop||!retailCheckout(p,'food',1,p.money,shop))continue;
  p.mealDay=day;
  const pendingOrder=pending.get(p.id);
  worldTrace('家计',{subject:p.name,action:'迟到运单期间现场购粮',
   reason:'原来已付款的运单仍在途；这一份是本人已到铺面、实付的今日口粮。',
   delta:{food:1,money:-shop.cost},links:{person:p.id,house:p.home,order:trafficParcelId(pendingOrder),firm:shop.f.id}});
  return true;
 }
 return false;
}
function retailCheckout(p,key,count,limit,offer){
 const v=lifeBook(),{f,cost,path}=offer;
 if(!path?.length)return false;
 const days=retailParcelDays(path);
 const n=Math.min(count,Math.floor(f.stock),Math.floor(Math.min(limit,p.money)/cost));if(n<1)return false;
 practice11(p,"market");flow11("sales",cost*n);const amount=moveCash(p,f,cost*n);f.sales+=amount;f.stock-=n;trades++;
 recordCash(p,-amount,`${f.name} · ${goods[key]}含运费`);
 if(!days){p[key]+=n;p.last=`在本地购入 ${n} 份${goods[key]}`;return true;}
 const dest=p.home||null;
 const order={id:++v.serial,who:p.id,home:dest,key,n,from:f.name,depart:day,eta:day+days,path,amount,pickupSite:path.at(-1)};
 const cart=retailParcelCartPlan(order,f);if(cart)order.cartPlan=cart;
 v.orders.push(order);
 p.last=`向 ${f.name} 订购 ${n} 份${goods[key]}，第 ${day+days} 天交付`;
 return true;
}
// Forward paid goods for the same living customer, never credit the new occupant.
function retailForwardToBuyer19(o,buyer,terminal,homes){
 if(o.rescue||!buyer?.alive||buyer.home==null||buyer.home===o.home||!cells[terminal]||cells[terminal].water)return false;
 const dest=homes.get(buyer.home);
 if(!dest)return false;
 const target=tileKey(dest.x,dest.y);
 if(target===terminal||!cells[target]||cells[target].water)return false;
 if(routesDirty)networkChanged();
 const next=travelPath(terminal,target,1);
 if(next.length<2||next[0]!==terminal||next.at(-1)!==target||
    !next.slice(1).every((k,i)=>shipCanStep(next[i],k,'walk',terminal,target)))return false;
 // A newly booked leg starts at the original collection point, not the merchant or the buyer.
 o.forwardVia19=[...(o.forwardVia19||[]).slice(-3),terminal];
 o.home=dest.id;o.pickupSite=target;
 if(o.cartUsed)o.cartWalked=retailParcelJourney(o).path.slice();
 o.path=next;o.voyage={leg:0,credit:0,tick:day,earliest:day+1};o.eta=day+1;
 delete o.custodyWaiting;delete o.waitSince19;delete o.forwardRetry19;
 delete o.blocked;delete o.blockReason;delete o.blockedRoad;
 const v=lifeBook();v.forwardedOrders19=(v.forwardedOrders19||0)+1;
 worldTrace('运输',{subject:buyer.name,action:'已付款货物随住址改投',
  reason:'只改投本人现住址；同一运单从实际原取货点出发，不重复收费或记入库存。',
  links:{order:trafficParcelId(o),person:buyer.id,house:dest.id}});
 return true;
}
function receiveRetail(){
 const v=lifeBook();
 parcelCartAdvance(v.orders);
 let homes=null,forwardAttempts=0;
 v.orders=v.orders.filter(o=>{
  if(o.civilMetal158)return civilMetalAdvance158(o);
  if(o.farmImport158)return farmInputsImportAdvance158(o);
  const waiting=!!o.custodyWaiting;
  if(o.cartRide)return true;
  const unloadedAtDoor=o.cartUsed&&o.path.length===1;
  if(!waiting&&!unloadedAtDoor&&!shipProgress(o,'walk'))return true;
  let buyer=registry.get(o.who);const terminal=o.pickupSite??o.path?.at(-1);
  if(!o.rescue&&!buyer?.alive){
   const heir=parcelHeir141(buyer);
   if(heir){o.originalBuyer141??=o.who;o.who=heir.id;o.pickupSite??=terminal;buyer=heir;}
   else if(!buyer||buyer.estateSettled141){
    stranded12(o.key,o.n,terminal,o.who,'已故收件人遗产待认领');return false;
   }
  }
  const destinationBuilding=o.home!=null&&buildings.some(b=>b.id===o.home&&b.type==='house');
  const atPickup=buyer?.alive&&terminal!=null&&tileKey(buyer.x,buyer.y)===terminal&&!cells[terminal]?.water;
  const legacyNoAddress=o.home==null&&o.pickupSite==null&&o.originalBuyer141==null;
  const rescueHouse=o.rescue&&destinationBuilding&&v.houses[o.home];
  const p=buyer?.alive&&(legacyNoAddress||atPickup||destinationBuilding&&buyer.home===o.home)?buyer:null;
  if(!p&&!rescueHouse){
   // Legacy waiting rows don't have waitSince19; their paid departure is conservative evidence after long waits.
   o.waitSince19??=waiting?(o.depart??day):day;
   if(!o.rescue&&buyer?.alive&&buyer.home!=null&&buyer.home!==o.home&&
      day-o.waitSince19>=2&&day>=(o.forwardRetry19??0)&&forwardAttempts<6){
    forwardAttempts++;
    homes??=new Map(buildings.filter(b=>b.type==='house').map(b=>[b.id,b]));
    if(retailForwardToBuyer19(o,buyer,terminal,homes))return true;
    o.forwardRetry19=day+6;
   }
   o.custodyWaiting=true;o.blocked=true;
   o.blockReason=!buyer?.alive&&!o.rescue?'货已到取货点，原收件人不在世；未划给无权住户。':
    o.forwardRetry19>day?'货仍在原取货点；新住址暂无可达投递线，将重试。':'货已到原投递点，收件人已迁出或不在；留待本人领取。';
   o.eta=day+1;
   if(!waiting)worldTrace('运输',{subject:o.from,action:'原投递点待取',reason:o.blockReason,links:{order:trafficParcelId(o),person:o.who}});
   return true;
  }
  if(rescueHouse){
   const priority=people.filter(q=>q.home===o.home&&q.hunger>0).sort((a,b)=>b.hunger-a.hunger);
   let left=o.n;for(const q of priority){const portion=Math.min(left,foodNeed(q));q.food+=portion;left-=portion;}
   v.houses[o.home].store+=left;lifeEvent('到货',o.home+' 号院收到 '+o.n+' 份应急粮。',o.home,p?.id??null);
   if(o.reliefFrom!=null){
    flow11('externalRelief',o.n);v.externalRelief=(v.externalRelief||0)+o.n;
    civilizationEvent('跨部落粮运',o.from+' 的 '+o.n+' 份粮已抵达 '+o.home+' 号院。');
   }
  }
  else{
   p[o.key]+=o.n;
   if(o.farmRequest182)flow11('farmRequestsReceived182',1);
  }
  if(o.forwardVia19){v.forwardedReceipts19=(v.forwardedReceipts19||0)+1;
   if(o.key==='food')v.forwardedGrain19=(v.forwardedGrain19||0)+o.n;}
  (v.trafficReceipts??=[]).unshift({id:o.id,orderKey:trafficParcelId(o),day,from:o.from,to:rescueHouse?o.home+' 号院':p.name,key:o.key,amount:o.n,terminal:o.path.at(-1),path:retailParcelJourney(o).path.slice(),...(o.cartUsed?{cartUsed:o.cartUsed}:{})});
  if(o.seasonGrain180&&rescueHouse){
   const entry=Object.values(economy.stateServices23?.open||{}).find(c=>c.order===o.id&&c.home===o.home&&c.kind==='food');
   if(entry)entry.receipt180=v.trafficReceipts[0];
   flow11('seasonGrainReceived180:'+o.seasonGrain180,o.n);
  }
  if(v.trafficReceipts.length>24)v.trafficReceipts.pop();
  worldTrace('运输',{subject:p?.name||o.home+' 号院',action:'居民签收',reason:o.from+' → '+(rescueHouse?o.home+' 号院':p.name),delta:{[o.key]:o.n},links:{order:trafficParcelId(o),...(o.home!=null?{house:o.home}:{}),...(p?{person:p.id}:{})}});
  v.delivered+=o.n;if(p)p.lastParcel=`第 ${day} 天收到 ${o.from} 的 ${o.n} 份${goods[o.key]}，耗时 ${day-o.depart} 天`;
  return false;
 });
}
// 外地家庭根据空房、食物、工资和战争风险选择目的地。每旬最多一名。
function welcomeMigrant(){
 const v=lifeBook();
 if(!people.length||plague||v.closed||day%10||people.length>=Math.min(MAX_POP,housing()))return;
 const groups=householdGroups(),sites=buildings.filter(b=>b.type==='house'&&(groups.get(b.id)?.length||0)<homeSize(b));
 const candidates=activeTribes().map(t=>{
  const m=livingMembers(t),s=ensureStock(t),avg=totalOf(m,p=>p.food)/m.length;
  const site=sites.filter(b=>dist(t,b)<16).sort((a,b)=>dist(t,a)-dist(t,b))[0];
  return {t,site,score:avg+Math.min(4,s.food/m.length)+totalOf(m,p=>+(finance(p).paid>0))/m.length*3-(t.warFatigue||0)-3.3};
 }).filter(o=>o.site&&o.score>0).sort((a,b)=>b.score-a.score);
 if(!candidates.length||random()>Math.min(.82,candidates[0].score*.19))return;
 const {t,site}=candidates[0],west=site.x<W/2;
 const entry={x:west?1:W-2,y:site.y};
 const path=retailRoute(entry,site);if(!path.length)return;
 const p=newPerson(entry.x,entry.y,Math.floor(random()*3)),travel=Math.ceil(path.length/8);
 if(p.money<travel){registry.delete(p.id);return;}
 p.age=32+Math.floor(random()*55);p.money-=travel;p.tribeId=t.id;p.home=site.id;p.arrived=day;p.health=100;p.science=0;p.defenseContributions=0;p.diplomacyContributions=0;p.rethink=true;p.activity="迁入";t.incoming=(t.incoming||0)+1;economy.newcomers=(economy.newcomers||0)+1;finance(p);
 p.ancestry=ancestries[Math.floor(random()*ancestries.length)].id;p.lineage=[p.ancestry];
 p.originStory=`第 ${day} 天从${west?'西岭':'东湾'}入境，赴${t.name}投宿，路费 ${travel} 币`;
 memory(p,p.originStory);people.push(p);v.arrivals++;
 lifeEvent('迁入',p.name+' · '+p.originStory,site.id,p.id);civilizationEvent('流民',p.name+' · '+p.originStory);
}
function warMandate(a,b){
 const r=relationOf(a.id,b.id),m=livingMembers(a);
 if(!r.contactDay||day-r.contactDay>45||r.truce>0||day<40||day-(r.lastWarDay??-120)<100)return false;
 if((r.dispute||0)<5&&(r.grudges||0)<15)return false;
 const eligible=m.filter(p=>p.age>=30&&p.health>45);
 const willing=eligible.filter(p=>p.food>=2&&!p.hunger&&p.ambition+(1-p.kind)*.5+(p.scar||0)+r.tension*.005>1);
 return eligible.length>=6&&willing.length>=Math.ceil(eligible.length*.4)&&
  totalOf(m,p=>Math.max(0,p.food-2))+ensureStock(a).food>=eligible.length*1.5;
}
const grainPolicies={mutual:'随缺随济',reserve:'封仓过冬',private:'各户自留'};
function resolveAssembly(t,action){
 const c=commons(t),s=ensureStock(t),m=livingMembers(t);
 let result='';
 if(grainPolicies[action]){c.policy=action;result='采用'+grainPolicies[action];}
 else if(action==='open'&&c.grain>0){c.until=day+10;result='冬储提前开放十天';}
 else if(action==='grant'&&s.food>=6){s.food-=6;c.grain+=6;fiscalGrain161(t,'拨粮至公共互助仓',-6);result='从公库拨粮 6 份给互助仓';}
 else if(action==='canal'&&!c.canal&&s.wood>=6&&s.money>=6){
  const workers=m.filter(p=>p.age>=30).sort((a,b)=>a.money-b.money).slice(0,3);
  if(!workers.length)return false;
  s.wood-=6;
  for(const p of workers){const pay=moveCash(s,p,6/workers.length);recordCash(p,pay,'修渠工钱');}
  c.canal=true;result='用 6 木与 6 币修渠，今后旱损压力减少 65%';
 }else if(action==='relief'&&c.petition){
  const needy=m.filter(p=>c.petition.ids.includes(p.id));
  if(!needy.length||s.food<needy.length)return false;
  for(const p of needy){s.food--;p.food++;fiscalRelief161(t,p,'请愿赈粮',0,1);p.hardship=0;p.trust=Math.min(1,p.trust+.12);}
  result=`请愿获准，向 ${needy.length} 人各发一份粮`;c.petition=null;
 }else return false;
 lifeEvent('议事',t.name+' · '+result);civilizationEvent('民生',t.name+' · '+result);return true;
}
function petitionDay(){
 for(const t of activeTribes()){
  const c=commons(t),m=livingMembers(t),s=ensureStock(t);
  if(c.petition){
   const signers=m.filter(p=>c.petition.ids.includes(p.id));
   if(day<c.petition.due)continue;
   if(s.food>=signers.length&&signers.length&&t.stability>=45&&resolveAssembly(t,'relief'))continue;
   for(const p of signers){p.strikeUntil=day+3;p.trust=Math.max(0,p.trust-.1);memory(p,'联署未获回应，停工三天');}
   t.stability=Math.max(0,t.stability-signers.length*1.2);
   lifeEvent('罢工',`${t.name} · 请愿到期未获补偿，${signers.length} 人停工三天。`);c.petition=null;
  }
  if(day<c.meeting)continue;
  const poor=m.filter(p=>p.age>=30&&p.hardship>=4);
  const leader=poor.sort((a,b)=>b.outgoing-a.outgoing)[0];if(!leader)continue;
  const signers=poor.filter(p=>p===leader||p.home===leader.home||dist(p,leader)<10||leader.contacts[p.id]);
  if(signers.length<3)continue;
  c.petition={due:day+5,ids:signers.map(p=>p.id)};c.meeting=day+24;
  lifeEvent('联署',`${t.name} · ${leader.name} 等 ${signers.length} 人因反复缺餐要求配粮，五天内答复。`,leader.home,leader.id);
 }
}

function settleFamilies(){
 if(day%15)return;
 const groups=householdGroups(),empty=buildings.filter(b=>b.type==='house'&&!groups.has(b.id));
 for(const [id,m] of groups){
  const home=buildings.find(b=>b.id===id);
  if(!home||m.length<homeSize(home))continue;
  const p=m.find(q=>q.partner&&q.age<=90&&registry.get(q.partner)?.home===id&&q.money>=2&&q.food>=3);
  if(!p)continue;
  const q=registry.get(p.partner);
  const moving=m.filter(a=>a===p||a===q||(a.age<30&&(a.parents.includes(p.id)||a.parents.includes(q.id))));
  const site=empty.filter(b=>homeSize(b)>moving.length&&dist(b,home)<18).sort((a,b)=>dist(a,home)-dist(b,home))[0];
  if(!site||!retailRoute(home,site).length)continue;
  const t=tribeOf(p);if(!t)continue;
  moveCash(p,ensureStock(t),2);recordCash(p,-2,'分户登记');
  for(const a of moving){a.home=site.id;memory(a,`原居 ${id} 号院，分户至 ${site.id} 号院`);}
  lifeEvent('分户',`${p.name} 与 ${q.name} 从满员的 ${id} 号院搬到 ${site.id} 号院，付登记费 2 币。`,site.id,p.id);
  empty.splice(empty.indexOf(site),1);
 }
}
function buildCellar182(h,providers){
 if(h.cellar||totalOf(providers,p=>p.wood)<4)return false;
 let left=4;
 for(const p of providers){const n=Math.min(left,p.wood);p.wood-=n;left-=n;}
 h.cellar=true;
 return true;
}
function estateAction(id,action){
 const h=lifeBook().houses[id],m=householdGroups().get(id);if(!m||!h)return false;
 let msg;
 if(action==='meal')return buyMeal(id);
 if(action==='rescue')return emergencyShip(id);
 if(action==='eat'&&h.seed>=1){const n=Math.min(4,Math.floor(h.seed));farmTakeSeed(h,null,n);h.store+=n;msg=`挪用 ${n} 份种粮救急，明春需补种`;}
 else if(action==='cellar'&&buildCellar182(h,m)){
  msg='花 4 木修建地窖，每旬储粮损耗降至 0.8%';
 }else if(action==='plant'&&h.store>=1&&h.seed<12){
  const n=Math.min(4,Math.floor(h.store),12-h.seed);farmAddSeed(h,'mixed',n);h.store-=n;msg=`将 ${n} 份口粮改留作种`;
 }else return false;
 lifeEvent('家计',id+' 号院 · '+msg,id,h.owner);return true;
}


// 议事厅只展示已结算的世界。推进仍走原有 step，读档与主界面使用同一个时钟。
let lifeTab='village',lifeDistrict=null,lifeHome=null,lifeMessage='',lifeBusy=false;
function residentLife(p){
 return `<div class="goalbox"><strong>${p.home?'院落 '+p.home:'未落户'}</strong>
 <p>${escapeHTML(p.originStory||p.lastParcel||p.lastShortage||'在河谷生活')}</p>
 <button onclick="openLife('house',${Number(p.home)||0})">家仓与田契 ↗</button>${societyPerson(p)}</div>`;
}
function updateLifeBadge(){
 const button=$('lifeOpen');if(!button)return;
 const n=tribes.filter(t=>t.commons?.petition).length,urgent=people.filter(p=>p.hunger>=2).length;
 button.textContent=urgent?'缺餐 '+urgent+' · 救急':n?'联署 '+n+' · 议事':'民生议事';
 button.classList.toggle('urgent',n>0||urgent>0);
}
function openLife(tab='village',id=null){
 if(restoring||aiBusy)return;
 if(fastAge!==null)stopAgeRun();
 if(!observerMode){running=false;hybridTargetDay=null;}stopReplay();render();
 lifeTab=tab;lifeMessage='';lifeHome=id||registry.get(selected)?.home;
 lifeDistrict=tribeOf(registry.get(selected))?.id;
 const panel=$('lifePanel');
 panel.oncancel=e=>{if(lifeBusy)e.preventDefault();};
 panel.onclose=()=>{saveWorld(false,true);render();};
 panel.showModal();paintLife();
}
function chooseLife(tab,id){
 if(tab==='power'){civicSelected=null;civicPage='groups';}
 lifeMessage='';lifeTab=tab;
 if((tab==='house'||tab==='land')&&id)lifeHome=+id;
 if(tab==='village'&&id)lifeDistrict=+id;
 paintLife();
}
function visitLife(id){
 $('lifePanel').close();goTab('residents');inspectCitizen(id);
}
function voteGrain(t,policy){
 const voters=livingMembers(t).filter(p=>p.age>=30);
 const yes=voters.filter(p=>{
  const h=lifeBook().houses[p.home],risk=p.food<4||p.hardship>0||!!p.loan;
  if(policy==='private')return !risk&&(p.kind<.55||p.ambition>.7||h?.owner===p.id);
  if(policy==='reserve')return (!risk&&p.kind>.25)||p.children.length>0||calendarDay()>calendarEnd169(75);
  return p.kind>.45||risk||p.children.length>0;
 }).length;
 return {yes,n:voters.length};
}
function lifeAct(action){
 if(observerMode||lifeBusy||aiRound)return;
 const t=tribes.find(a=>a.id===lifeDistrict),v=lifeBook();let ok=false;
 if(['winter','extreme'].includes(action)&&(!v.winter||v.winter.done&&v.winter.year<v.year)&&calendarDay()<=calendarEnd169(90)){v.winter={year:v.year,extreme:action==='extreme'};lifeEvent('寒潮','已开启本年'+(v.winter.extreme?'极寒':'寒潮')+'考验，入冬前请储备粮食。');ok=true;}
 else if(action==='border'){v.closed=!v.closed;lifeEvent('迁移',v.closed?'暂停接收境外移民。':'重开境外入境通道。');ok=true;}
 else if(lifeTab==='house')ok=estateAction(lifeHome,action);
 else if(t){
  if(action==="purchase")ok=orderPublicGrain(t);
  else if(grainPolicies[action]){
   const {yes,n}=voteGrain(t,action);
   if(yes*2<=n){lifeMessage=`未过半 · ${yes} / ${n} 票。缺粮、负债、育儿和持地情况影响表决。`;paintLife();return;}
  }
  if(action!=="purchase")ok=resolveAssembly(t,action);
 }
 lifeMessage=ok?v.events[0].msg:'当前资源或权限不足。';
 saveWorld(false,true);render();paintLife();
}
async function lifeAdvance(n){
 if(lifeBusy||aiRound||aiBusy)return;
 const resume=observerMode&&running;running=false;
 lifeBusy=true;$('lifePanel').querySelectorAll('button,select').forEach(b=>b.disabled=true);lifeMessage='';const start=day,wasVictory=victory;
 const button=$('lifeNext');
 try{
  while(day-start<n&&people.length){
   step();
   if(!observerMode&&(victory!==wasVictory||lifeTab==='power'&&economy.associations?.talks.some(a=>a.start===day||a.phase==='strike'&&a.due===day+3)||lifeTab!=='power'&&people.some(p=>p.hunger===2)||activeTribes().some(t=>t.commons?.petition?.due===day+5)))break;
   if(button)button.textContent=`推演中 · ${day-start} / ${n}`;
   if((day-start)%2===0)await new Promise(r=>setTimeout(r,1));
  }
 }finally{
  lifeBusy=false;running=resume&&people.length>0;
  lifeMessage=`已推进 ${day-start} 天。`+(day-start<n?'有新情况，请查看议事与纪事。':'');
  render();saveWorld(false,true);paintLife();
 }
}
function lifeCard(title,value,hint){
 return `<article><small>${title}</small><strong>${value}</strong><small>${hint}</small></article>`;
}
function lifeBtn(label,action,disabled=false){
 if(observerMode)return '';
 return `<button onclick="lifeAct('${action}')" ${disabled||!!aiRound?'disabled':''}>${label}</button>`;
}
function lifeTrend(v){
 const data=v.history.slice(-24),max=Math.max(1,...data.map(a=>a.low));
 if(data.length<2)return '<p>每五天清点一次居民口粮，第十天开始绘制趋势。</p>';
 return `<div class="lf-bars">${data.map(a=>`<i style="height:${Math.max(3,a.low/max*100)}%" title="第 ${a.day} 天 · 低储粮 ${a.low} / ${a.pop} 人"></i>`).join('')}</div>
 <div class="lf-line"><small>第 ${data[0].day} 天</small><small>峰值 ${max} 人</small><small>第 ${data.at(-1).day} 天</small></div>`;
}
function lifeCouncil(t){
 if(!t)return '<p>聚落尚未成立。可以先看各户收支，等居民选出领袖。</p>';
 const c=commons(t),s=ensureStock(t),m=livingMembers(t),p=c.petition,offer=publicGrainOffer(t);
 return `<div class="lf-line"><h3>聚落议事</h3><select aria-label="选择聚落" onchange="chooseLife('village',this.value)">${activeTribes().map(a=>`<option value="${a.id}" ${a===t?'selected':''}>${escapeHTML(a.name)} · ${livingMembers(a).length} 人${a.commons?.petition?' · 请愿':''}</option>`).join('')}</select></div>
 ${p?`<div class="lf-notice">${p.ids.length} 人因反复缺餐联署。第 ${p.due} 天到期。稳定度不足 45 或粮食不足将引发停工。${lifeBtn('每人发 1 粮','relief',s.food<p.ids.length)}</div>`:''}
 <p>公库　粮 ${s.food.toFixed(1)}　木 ${s.wood.toFixed(1)}　钱 ${s.money.toFixed(1)} 币<br>互助仓 <b>${c.grain.toFixed(1)} 份</b>　已救济 ${c.aid.toFixed(1)} 份　缺餐 ${m.filter(p=>p.hunger).length} 人</p>
 <h4>秋收如何分配 <small>成年居民过半通过</small></h4>
 ${Object.entries(grainPolicies).map(([k,name],i)=>{
 const r=voteGrain(t,k);
 return `<div class="lf-policy"><div><b>${name}</b> · ${r.yes}/${r.n} 票<small>${['征两成，全年按户救济','征三成，入冬后放粮','征半成，暂停日常救济'][i]}</small></div>${lifeBtn(k===c.policy?'施行中':'提请表决',k,k===c.policy)}</div>`;
 }).join('')}
 <h4>调拨与工程</h4>
 ${offer?lifeBtn('公库购粮 '+offer.amount+' 份 · '+(offer.price*offer.amount).toFixed(2)+' 币','purchase'):'<small>无可用报价，或公库已有在途订单。</small>'}
 <div class="lf-buttons">${lifeBtn('拨 6 份公粮','grant',s.food<6)}${lifeBtn(c.until>=day&&c.until?'已提前开仓':'提前开仓 10 天','open',c.policy!=='reserve'||!c.grain||c.until>=day||calendarDay()>calendarEnd169(90))}
 ${lifeBtn(c.canal?'灌渠已建':'修渠 · 6 木 6 币','canal',c.canal||s.wood<6||s.money<6)}</div>
 <p>拨粮转入互助仓，按当前制度发放。修渠给当地低收入者发工钱，后续田间旱损压力降低 65%。</p>`;
}
function tenancyDisplay(h){
 const view=tenancyDetails(h),c=view?.current;
 if(!c)return view?.last?'无生效合同；上次结算见田地和观察记录。':'尚未记录生效租约。';
 const renter=registry.get(c.tenant)?.name||'佃农',owner=registry.get(c.owner)?.name||'田主';
 const payment=c.form==='fixed'?'每季 '+c.fixed+' 份定租':'按当季产出 '+Math.round(c.rate*100)+'% 分粮';
 return owner+' 与 '+renter+'：'+payment+'；第 '+c.from+'—'+(c.until-1)+' 年有效。'+(c.review?'上季欠租待协商。':'');
}
function lifeHouses(groups,v){
 const ids=[...groups.keys()].sort((a,b)=>(v.houses[b]?.missed||0)-(v.houses[a]?.missed||0));
 if(!ids.length)return '<p>暂时没有已入住的院落。</p>';
 if(!groups.has(lifeHome))lifeHome=ids[0];
 const m=groups.get(lifeHome),h=v.houses[lifeHome];
 if(!h)return '<p>这户刚搬入，下一天登记田契。</p>'+`<button onclick="chooseLife('house',${ids[0]})">查看其他住户</button>`;
 const order=observerMode?null:emergencyPlan(h.id),meal=observerMode?null:mealOffer(h.id);
 const pantry=h.store+totalOf(m,p=>p.food),need=totalOf(m,foodNeed),t=localCouncil(m);
 return `<div class="lf-split"><section><h3>各院口粮 <small>按本年缺餐排序</small></h3><div class="lf-list">${ids.map(id=>{
 const g=groups.get(id),a=v.houses[id];
 return `<button class="${id===h.id?'chosen':''}" onclick="chooseLife('house',${id})">${id} 号院 · ${g.length} 人<span>${a?.missed||0} 缺餐人日</span></button>`;
 }).join('')}</div></section><section>
 <h3>${h.id} 号院 · ${escapeHTML(t?.name||'自治户')}</h3>${crossKinHomePanel24(m)}
 <p>田契归 ${escapeHTML(registry.get(h.owner)?.name||'待登记')}　共仓 ${h.store.toFixed(1)} 份　留种 ${h.seed} 份<br>
 连同随身口粮可维持 <b>${(pantry/need).toFixed(1)} 天</b>　今年获济 ${h.received.toFixed(1)} 份<br>
 在田 ${h.crop} 份　出工 ${h.work} / ${h.crop*2} 班　今年收获 ${h.lastHarvest} 份</p>
 ${h.land?.implement||h.land?.pasture?`<p>耕具剩余 ${h.land?.implement?.uses||0} 次；累计额外班次 ${h.land?.implementWork||0}。<br>圈养 ${(h.land?.pasture?.stock||0).toFixed(2)} 单位；今日鲜食库存 ${(h.animalFood||0).toFixed(1)} 份，优先作本院口粮，不能留种。`+'</p>':''}
 <div class="lf-buttons">${lifeBtn('动用种粮','eat',h.seed<1)}${lifeBtn('留作春种','plant',h.store<1||h.seed>=12)}${lifeBtn(h.cellar?'地窖已建':'地窖 · 4 木','cellar',h.cellar||totalOf(m,p=>p.wood)<4)}</div>
 ${meal?`<div class="lf-notice">${escapeHTML(meal.buyer.name)} 需要口粮。${lifeBtn('现场购粮 '+meal.n+' 份 · '+meal.cost.toFixed(2)+' 币','meal')}</div>`:''}
 <p>${order?lifeBtn('公费调粮 '+order.n+' 份 · '+order.cost.toFixed(2)+' 币 · '+order.days+' 天','rescue'):'暂无可调拨余粮，或已在运送中。'}</p>
 <p><b>田租：</b>${escapeHTML(tenancyDisplay(h))}</p>
 <p>${h.foodDecision?`第 ${h.foodDecision.day} 天 · ${escapeHTML(h.foodDecision.msg)}`:'尚无家庭口粮决定。'}${h.seedReport?`<br>第 ${h.seedReport.year} 年春播：去年动用 ${h.seedReport.drawn} 份种粮，已播 ${h.seedReport.sown} / ${h.seedReport.target} 份。`:''}</p>
 <p>公费调粮向本聚落其他院落采购，卖家留足三天口粮。观察版由各户自行应急，不由玩家发放。另居田主按田契收租。</p><button onclick="chooseLife('land',${h.id})">查看田地、租约和收成分账 ↗</button>
 ${m.map(p=>`<button class="lf-person" onclick="visitLife(${p.id})"><b>${escapeHTML(p.name)} ↗</b>　${Math.floor(p.age/2)} 岁 · ${escapeHTML(p.activity)} · ${p.food.toFixed(1)} 粮 · ${p.money.toFixed(1)} 币<small>${escapeHTML(p.hunger?p.lastShortage:p.lastParcel||p.originStory||p.last)}</small></button>`).join('')}
 ${lifeEvents(v.events.filter(e=>e.home===h.id).slice(0,5))}</section></div>`;
}
function lifeEvents(list){
 return list.map(e=>`<div class="lf-event"><small>第 ${e.day} 天 · ${escapeHTML(e.kind)}</small>${escapeHTML(e.msg)} ${e.home?`<button onclick="chooseLife('house',${e.home})">院落 ↗</button>`:''}</div>`).join('')||'<p>暂无记录。</p>';
}


function winterDay(){
 const v=lifeBook(),d=calendarDay();
 if(d===calendarGate169(91)&&(!v.winter||v.winter.year!==v.year)){
  const weather=roots11().moist;
  if(weather<.30)v.winter={year:v.year,extreme:weather<.065};
 }
 if(!v.winter||v.winter.done)return;
 const w=v.winter;
 if(d===calendarGate169(91)&&w.started169!==day){
  w.started169=day;w.start=people.length;w.before=v.starved;w.hungry=v.missed;w.aid=v.relief;
  for(const c of cells)c.food*=w.extreme?.31:.57;
  lifeEvent('寒潮',w.extreme?'极寒封冻野地，野外存粮剩 31%，本季居民每日额外消耗 0.2 份。':'寒潮到来，野外存粮剩 57%，本季居民每日额外消耗 0.1 份。');
 }

}
function endWinter(){
 const v=lifeBook(),w=v.winter;if(!w||w.done||calendarDay()!==civilYearDays169())return;
 w.done=true;w.deaths=v.starved-w.before;w.hungryDays=v.missed-w.hungry;w.help=v.relief-w.aid;
 w.seeds=totalOf(Object.values(v.houses),h=>h.seed);
 w.win=!w.deaths&&w.seeds>=Math.ceil(w.start/2)&&people.length>0;
 lifeEvent('寒潮',winterResult(w));civilizationEvent('民生',winterResult(w));
}
function winterResult(w){
 return `${w.win?'安度寒冬':'寒冬考验未通过'} · 缺餐 ${w.hungryDays} 人日，饿亡 ${w.deaths} 人，救济 ${w.help.toFixed(0)} 份，留种 ${w.seeds} / ${Math.ceil(w.start/2)} 份。`;
}
function winterBox(v){
 const w=v.winter?.year===v.year?v.winter:null;
 const choices=lifeBtn('启用本年寒潮','winter')+lifeBtn('极寒考验','extreme');
 return `<h3>河谷的第${v.year===1?'一':v.year}个冬天</h3>
 <p>${w?.done?winterResult(w):w?(w.extreme?'极寒 · 野外粮减少 69%，每天多耗 0.2 粮。':'寒潮 · 野外粮减少 43%，每天多耗 0.1 粮。')+'零饿亡且保留入冬人口一半数量的种粮即可通过。':'选做挑战 · 寒潮使野外粮减少 43%，极寒减少 69%。本年选择后不可撤销。'}</p>
 ${!w&&calendarDay()<=calendarEnd169(90)?`<div class="lf-buttons">${choices}</div>`:!w?'<small>下一年春季可开启。</small>':''}`;
}
function paintLife(){
 const v=lifeBook(),d=calendarDay(),groups=householdGroups(),active=activeTribes();
 const t=active.find(q=>q.id===lifeDistrict)||active.find(q=>q.commons?.petition)||active[0];
 lifeDistrict=t?.id;
 const roots=Object.values(v.houses),stores=totalOf(roots,h=>h.store),grain=totalOf(active,a=>a.commons?.grain||0);
 const panel=$('lifePanel'),tabs={world12:'世界运行',origin11:'文明脉络',district10:'城市规划',city:'城市统筹',observer:'观察台',village:'民生与议事',house:'家户与田契',land:'田地与租约',power:'社团与权力',cargo:'运单与迁徙',history:'河谷年鉴',branches:'历史分支'};
 const seasons=['春播','夏耘','秋收','冬藏'],season=calendarSeason169(),seasonDays=calendarEnd169(30);
 const low=people.filter(p=>p.food<2).length;
 let body='';
 if(lifeTab==='world12')body=desk12(t,active);else if(lifeTab==='origin11')body=chronicle11(t,active);else if(lifeTab==='district10')body=v10AtlasView(t,active);
 else if(lifeTab==='city')body=v9Desk(t,active);
 else if(lifeTab==='observer')body=journalView();
 else if(lifeTab==='power')body=civicView(t,active);
 else if(lifeTab==='land')body=landView(groups,v);
 else if(lifeTab==='branches')body=lifeBranchPanel();
 else if(lifeTab==='village'){
  body=`<div class="lf-split"><section>${winterBox(v)}
  <h4>低储粮人数 <small>随身口粮不足 2 份</small></h4>${lifeTrend(v)}
  <h4>田间消息</h4><p>${[(civilYearDays169()===360?'按实际地块播种：春麦 1–48、粟 31–78、稻 49–90 日；先看水土和真实库存。':'春季前 '+calendarEnd169(20)+' 天播种。每份种粮需两班田间劳动，居民会在上班和务农之间权衡。'),(civilYearDays169()===360?'春麦最早第145天收，粟第190天收，稻第220天收；杂作同田等最晚品种成熟，一田一年只结一次。':'第 '+calendarGate169(61)+' 天统一收获。缺工与干旱会降低收成，修渠能减少后续损失。'),'先留种，再交租、缴公粮。查看各户存粮，决定是否修地窖。','冬储仓开始接济。动用种粮可以救急，也会削弱下一年春播。'][season]}</p>
  ${lifeEvents(v.events.slice(0,3))}</section><section>${lifeCouncil(t)}</section></div>`;
 }else if(lifeTab==='house')body=lifeHouses(groups,v);
 else if(lifeTab==='cargo'){
  body=`<div class="lf-split"><section><h3>居民在途订单 · ${v.orders.length} 笔</h3><p>从企业订货按路线计费，付款即发货。道路和铁路缩短运期，断路后等待或改道。累计交付 ${v.delivered} 件。</p>
  ${v.orders.map(o=>`<div class="lf-event"><small>第 ${o.depart} 天发出 · ${o.blocked?'道路中断':'预计第 '+o.eta+' 天到'}</small>${escapeHTML(o.from)} → ${escapeHTML(registry.get(o.who)?.name)}　${goods[o.key]} × ${o.n} · ${o.amount.toFixed(2)} 币 · ${retailParcelJourney(o).mode} · ${retailParcelJourney(o).path.length-1} 格</div>`).join('')||'当前没有在途订单。'}</section>
  <section><h3>迁徙与户籍</h3><p>本世界不凭空生成地图外人口。家庭比较相识聚落的生计与住房，携粮沿实际道路出发，抵达后计入迁居。</p>
  ${lifeBtn(v.closed?'重新开放入境':'暂停外来移民','border')}
  <h4>迁居记录</h4>${lifeEvents(v.events.filter(e=>['迁入','分户','迁移','迁徙'].includes(e.kind)))}</section></div>`;
 }else{
  body=`<div class="lf-split"><section><h3>历年收支</h3>${v.annual.map(a=>`<div class="lf-event"><b>第 ${a.year} 年 · ${a.pop} 人</b><p>秋收 ${a.harvest} 份　缺餐 ${a.missed} 人日<br>赈济 ${a.relief.toFixed(1)} 份　饿亡 ${a.starved} 人</p></div>`).join('')||'<p>第 '+civilYearDays169()+' 天生成第一份年度报告。</p>'}
  <h4>本年账本</h4><p>播种 ${v.seed} 份　收获 ${v.harvest} 份<br>互助仓发粮 ${v.relief.toFixed(1)} 份　家庭分餐 ${v.shares.toFixed(1)} 份<br>连续缺餐离世 ${v.starved} 人</p></section>
  <section><h3>近期纪事</h3>${lifeEvents(v.events)}</section></div>`;
 }
 panel.innerHTML=`<div class="lf-top"><div><small>青溪河谷　/　第 ${v.year} 年 · ${seasons[season]} ${(d-1)%seasonDays+1} 日</small><h2>${lifeTab==='world12'?'世界运行':lifeTab==='origin11'?'文明脉络':lifeTab==='district10'?'城市规划局':lifeTab==='city'?'城市总览':'民生议事厅'}</h2></div>
 <div class="lf-buttons"><button onclick="lifeAdvance(1)" ${aiRound?'disabled':''}>＋1 天</button><button id="lifeNext" onclick="lifeAdvance(${d===civilYearDays169()?1:seasonDays-(d-1)%seasonDays})" ${aiRound?'disabled':''}>${d===civilYearDays169()?'到春播':'推进 '+(seasonDays-(d-1)%seasonDays)+' 天'}</button><button aria-label="关闭议事厅" onclick="$('lifePanel').close()">✕</button></div></div>
 ${['world12','origin11','city','district10'].includes(lifeTab)?'':`<div class="lf-stats">${lifeCard('低储粮',low+' 人','全境 '+people.length+' 人')}${lifeCard('各户共仓',stores.toFixed(0),'留种 '+totalOf(roots,h=>h.seed)+' 份')}${lifeCard('互助仓',grain.toFixed(0),'本年救济 '+v.relief.toFixed(0)+' 份')}${lifeCard('本年缺餐',v.missed,'饿亡 '+v.starved+' 人')}</div>`}
 <nav>${Object.entries(tabs).map(([key,name])=>`<button class="${key===lifeTab?'chosen':''}" onclick="chooseLife('${key}')">${name}</button>`).join('')}</nav>
 ${lifeMessage||aiRound?`<div class="lf-notice" role="status">${escapeHTML(aiRound?'请先关闭面板并完成当前居民回合。':lifeMessage)}</div>`:''}
 <div class="lf-body">${lifeTab==='village'?lifeAlerts():''}${body}</div>`;
}


// 公库以到岸价采购。短途本地提货，跨聚落必须有连续道路。
function publicGrainOffer(t,automatic=false){
 const s=ensureStock(t);
 // Manual click still waits for an existing shipment. Planning deducts only
 // quantities actually dispatched to this public depot; inventory stays at zero until receipt.
 const loads=transport.loads.filter(j=>j.tribe===t.id&&j.resource==='food');
 if(!automatic&&loads.length)return null;
 const incoming=totalOf(loads.filter(j=>!j.fleetEmpty&&!j.lot12&&j.serviceSite==null&&j.factoryFirm==null),
  j=>Number.isFinite(j.amount)?Math.max(0,j.amount):0);
 const m=automatic?livingMembers(t):null;
 const daily=automatic?totalOf(m,p=>baselineFoodNeed(p)):0;
 const emergency=automatic&&s.food<daily*.5;
 const usual=automatic?Math.ceil(daily*(emergency?1:2)-s.food):6;
 // Reserve orders preserve ordinary public budgets; acute shortages keep at
 // least the old one-coin emergency floor and never bypass solvency.
 const reserve=automatic&&usual<1?publicGrainTarget153(t,m):null;
 const need=Math.max(0,Math.floor((reserve?reserve.need:usual)-incoming+1e-9)),floor=reserve?reserve.floor:
  automatic&&!emergency?Math.max(1,fiscalCushion161(t,m)):1;
 if(need<1||s.money<=floor)return null;
 let best=null;
 for(const f of economy.firms){
  if(f.sector!=='food'||f.stock<5||!allowedTrade14(t.id,f.tribe))continue;
  const origin=tribes.find(a=>a.id===f.tribe);if(!origin)continue;
  const pickup=origin===t&&f.x===t.x&&f.y===t.y; // handoff only if both accounts share a physical depot
  const path=pickup?[]:streetFreight(f,t);
  if(!pickup&&path.length<2)continue;
  const price=quote(origin,'food')+path.length*.015;
  const amount=Math.min(need,6,Math.floor(f.stock-4),Math.floor((s.money-floor)/price));
  if(amount>0&&(!best||price<best.price))best={f,price,amount,pickup};
 }
 return best;
}
function orderPublicGrain(t,automatic=false){
 const o=publicGrainOffer(t,automatic);if(!o)return false;
 const {f,price,amount,pickup}=o,s=ensureStock(t);
 const beforeI=LedgerI.openGrain(t,f,amount,price*amount,pickup);
 if(!beforeI)return false;
 if(pickup){s.food+=amount;fiscalGrain161(t,'本地粮商同址交割',amount);}
 else if(!firmDelivery(f,t,amount,{publicGrain168:f.id}))return false;
  f.stock-=amount;const grainCost164=moveCash(s,f,price*amount);f.sales+=grainCost164;fiscalNote161(t,'公仓订粮',-grainCost164);trades++;
 LedgerI.commitGrain(beforeI,t,f,amount,grainCost164,pickup);
 worldTrace('公共粮仓',{subject:t.name,action:pickup?'粮商粮食实际同址入库':'公共粮仓低库存下单',
  reason:pickup?'粮商与公共收货点同址，不需跨格运输':'现有国库付款、粮商扣实物库存；货运送达之前不计公仓粮',
  delta:pickup?{cash:-grainCost164,food:amount}:{cash:-grainCost164,dispatched:amount},links:{town:t.id,firm:f.id}});
 if(f.tribe!==t.id){
  const r=relationOf(f.tribe,t.id);r.contactDay=day;r.dispute=Math.max(0,(r.dispute||0)-amount*.3);
 }
 if(!automatic)lifeEvent('采购',`${t.name} 向 ${f.name} 购粮 ${amount} 份，共付 ${(price*amount).toFixed(2)} 币，${pickup?'已入公库':'请在交通页跟踪到货'}。`);
 return true;
}

// 同一世界的共用起点与另一条时间线保存在独立的 IndexedDB 键。交换前先提交当前世界。
function branchStats(){
 const v=lifeBook();
 return {day,pop:people.length,hunger:v.missed+totalOf(v.annual.filter(a=>a.year!==v.year),a=>a.missed),
  deaths,groups:economy.associations?.groups.length||0,pacts:economy.associations?.settled||0,walkouts:economy.associations?.stoppages||0,swings:economy.associations?.changed||0,leaders:economy.associations?.leadersChanged||0,premium:Math.round(economy.associations?.premium||0),wars:warsStarted,rents:v.rents||0,transfers:v.landTransfers||0,stores:Math.floor(totalOf(Object.values(v.houses),h=>h.store)),births,
  aid:Math.floor(v.relief+totalOf(v.annual.filter(a=>a.year!==v.year),a=>a.relief))};
}
function lifeBranchPanel(){
 const v=lifeBook(),a=v.comparison,b=branchStats();
 const rows={day:'世界天数',pop:'人口',births:'出生',deaths:'死亡',hunger:'缺餐人日',stores:'家仓余粮',aid:'互助救济',wars:'宣战',rents:'累计地租',transfers:'田契过户',groups:'当前社团',pacts:'集体合同',walkouts:'工会停工',swings:'游说改变表决',leaders:'背书改变当选者',premium:'结算合同额外班薪'};
 return `<div class="lf-split"><section><h3>从同一天出发</h3>
 <p>先记录分歧点，推进第一套政策。选择「另走一条路」会封存当前世界，回到记录当天。换一套政策，推进到相同日期再比较。</p>
 <div class="lf-buttons"><button onclick="branchAction('mark')" ${aiRound?'disabled':''}>${v.fork?'重设分歧点':'记录分歧点'}</button>
 ${v.fork?`<button onclick="branchAction('fork')" ${a||aiRound?'disabled':''}>另走一条路</button>`:''}
 ${a?`<button onclick="branchAction('swap')" ${aiRound?'disabled':''}>交换两条时间线</button>`:''}</div>
 <p>${v.fork?'分歧点 · 第 '+v.fork.day+' 天。每个世界保留一组对照。':'建议在秋收前记录，分别试验冬储与全年救济。'}</p>
 <p>分支只保存在当前浏览器的本地数据库。交换会先保存当前进度。分歧后居民行动可能改变后续随机事件，两条历史只供比较。</p></section>
 <section><h3>两条历史</h3><p>${!a?'暂无另一条路线。':a.day===b.day?'两条路线日期一致。':'日期不同，先推进较早的一条。'}</p>
 <table><thead><tr><th>指标</th><th>当前</th><th>另一条</th></tr></thead><tbody>${Object.entries(rows).map(([k,label])=>`<tr><td>${label}</td><td>${b[k]}</td><td>${a?(a[k]??0):'—'}</td></tr>`).join('')}</tbody></table></section></div>`;
}
async function branchData(key,value){
 const db=await largeStore();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('saves',value?'readwrite':'readonly'),os=tx.objectStore('saves');
  const op=value?os.put(value,key):os.get(key);
  tx.oncomplete=()=>resolve(op.result);
  tx.onabort=()=>reject(tx.error||Error('本地存储不可用'));
 });
}
async function branchAction(action){
 if(lifeBusy||aiRound||restoring)return;
 const v=lifeBook();
 if(action==='mark'&&v.fork&&!confirm('重设分歧点将替换本世界的旧分支。继续吗？'))return;
 lifeBusy=true;
 $('lifePanel').querySelectorAll('button,select').forEach(el=>el.disabled=true);
 const snapshot=JSON.stringify(worldSnapshot()),stats=branchStats();
 try{
  await saveQueue;
  if(action==='mark'){
   const key='history:'+(v.fork?.root||archiveId);
   await branchData(key,{raw:snapshot,stats});
   v.fork={key,day,root:v.fork?.root||archiveId};delete v.comparison;
   lifeMessage='已保存共同起点。现在尝试第一套政策。';
  }else{
   const other=await branchData(v.fork.key);
   if(!other?.raw)throw Error('没有找到本地分支');
   const state=JSON.parse(other.raw);
   if(state.cells.length!==W*H||state.day!==other.stats.day)throw Error('分支数据不完整');
   const key=v.fork.key;
   await branchData(key,{raw:snapshot,stats});
   try{
    state.economy.valley.fork=v.fork;state.economy.valley.comparison=stats;
    if(action==='fork')state.archiveId=newArchiveId();
    restoreWorld(state);
   }catch(error){
    await branchData(key,other);restoreWorld(JSON.parse(snapshot));throw error;
   }
   lifeMessage=action==='fork'?'已回到分歧点，第一条路线已保留。':'已交换时间线。';
  }
  saveWorld(false,true);await saveQueue;
 }catch(e){lifeMessage='分支操作失败 · '+e.message;}
 finally{lifeBusy=false;paintLife();}
}

function emergencyPlan(id,groups=householdGroups()){
 const m=groups.get(id);if(!m)return null;
 const p=m.slice().sort((a,b)=>b.hunger-a.hunger||a.food-b.food)[0],t=localCouncil(m);
 const v=lifeBook(),home=buildings.find(a=>a.id===id);
 if(!p||!home||!t||v.orders.some(o=>o.rescue&&o.home===id))return null;
 const treasury=ensureStock(t),price=quote(t,'food');
 if(treasury.money<price)return rescueMarketOffer157(t,p,home);
 const choices=[];
 for(const [other,neighbors] of groups){
  if(other===id)continue;
  const source=localCouncil(neighbors);
  if(!source)continue;
  const foreign=source.id!==t.id,r=foreign?relationOf(t.id,source.id):null;
  if(foreign&&(r.state==='战争'||r.state==='敌对'||neighbors.some(q=>q.hunger>0)))continue;
  const h=v.houses[other],site=buildings.find(a=>a.id===other);
  if(!site||!h||foreign&&dist(site,home)>24)continue;
  const reserve=(foreign?5:3)*totalOf(neighbors,foodNeed);
  const surplus=Math.floor(h.store-reserve);
  if(surplus<1)continue;
  choices.push({site,h,surplus,reserve,foreign,source,seller:neighbors.find(a=>a.id===h.owner)||neighbors[0]});
 }
 const sorted=choices.sort((a,b)=>Number(a.foreign)-Number(b.foreign)||dist(a.site,home)-dist(b.site,home));
 let local=null,best=null;
 for(const entry of sorted){
  if(!entry.foreign&&local)continue;
  const unit=entry.foreign?Math.max(price,quote(entry.source,'food')):price;
  const n=Math.min(6,entry.surplus,Math.floor(treasury.money/unit));if(!n)continue;
  const path=retailRoute(entry.site,home);if(!path.length)continue;
  const days=Math.max(1,Math.ceil((path.length-1)/10));
  const offer={...entry,p,t,n,path,cost:n*unit,days};
  if(!entry.foreign){local=offer;if(days<=3)return local;continue;}
  if(days<=3&&(!best||days<best.days))best=offer;
  if(best?.days===1)break;
 }
 const market=rescueMarketOffer157(t,p,home);
 return best&&(!market||best.days<=market.days)?best:market||local;
}
function emergencyShip(id,knownOffer=null){
 const o=knownOffer||emergencyPlan(id);if(!o)return false;
 if(o.firm!=null)return rescueMarketShip157(id,o);
 const {t,seller,p,h,path,n,cost,days,source,foreign,reserve}=o,v=lifeBook();
 if(!seller?.alive||!p?.alive||!(n>0)||!Number.isFinite(cost)||ensureStock(t).money<cost-1e-8||
    h.store-n<(reserve||0)-1e-8||!path?.length||v.orders.some(q=>q.rescue&&q.home===id))return false;
 if(foreign){
  const r=relationOf(t.id,source.id);
  if(r.state==='战争'||r.state==='敌对'||seller.home!==h.id||
    people.some(q=>q.home===h.id&&q.hunger>0)||
    !path.slice(1).every((k,i)=>shipCanStep(path[i],k,'walk',path[0],path.at(-1))))return false;
 }
 h.store-=n;
 const amount=moveCash(ensureStock(t),seller,cost);
 recordCash(seller,amount,'向公库出售余粮');trades++;
 v.orders.push({id:++v.serial,rescue:true,who:p.id,home:id,key:'food',n,from:(foreign?source.name+' · ':'')+h.id+' 号院',depart:day,eta:day+days,path,amount,
  ...(foreign?{reliefFrom:source.id,reliefTo:t.id}:{})});
 if(foreign)civilizationEvent('跨部落粮运',source.name+' 发出 '+n+' 份余粮给 '+t.name+'，到站后才可用。');
 lifeEvent('调粮',`${t.name} 出资 ${cost.toFixed(2)} 币，从 ${h.id} 号院购买 ${n} 份余粮送往 ${id} 号院，预计第 ${day+days} 天到。`,id,p.id);
 return true;
}
function lifeAlerts(){
 const urgent=people.filter(p=>p.hunger>=2).sort((a,b)=>b.hunger-a.hunger);
 if(!urgent.length)return '';
 return `<div class="lf-notice"><b>${urgent.length} 人连续缺餐</b>　一般第 4 天有饿亡风险。
 ${urgent.slice(0,4).map(p=>`<button onclick="${p.home?'chooseLife(\'house\','+Number(p.home)+')':'visitLife('+p.id+')'}">${escapeHTML(p.name)} · ${p.hunger} 天 ↗</button>`).join('')}</div>`;
}


// 同院可即时交割；邻里临时收购须与受助人处在可通行的短距离内。
function mealOffer(id,m=people.filter(p=>p.home===id&&p.alive)){
 const buyer=m.filter(p=>p.mealDay!==day&&(p.hunger>0||p.food<foodNeed(p))).sort((a,b)=>b.hunger-a.hunger||a.food-b.food)[0];
 if(!buyer)return null;
 const t=tribeOf(buyer)||localCouncil(m);if(!t)return null;
 const price=Math.round(quote(t,'food')*1.25*100)/100;
 if(ensureStock(t).money<price)return null;
 const donor=livingMembers(t).filter(p=>p.id!==buyer.id&&p.age>=30&&p.food>=1+2*foodNeed(p)&&
   (p.home===id||(dist(p,buyer)<=5&&[1,2,3,4,5,6,7].includes(retailRoute(p,buyer).length))))
   .sort((a,b)=>b.food-a.food)[0];
 if(!donor)return null;
 const n=Math.min(2,Math.floor(donor.food-2*foodNeed(donor)),Math.floor(t.stock.money/price));
 return {donor,buyer,t,n,cost:n*price};
}
function buyMeal(id,m){
 const offer=mealOffer(id,m);if(!offer)return false;
 const {donor,buyer,t,n,cost}=offer;
 donor.food-=n;buyer.food+=n;buyer.mealDay=day;
 const paid164=moveCash(t.stock,donor,cost);recordCash(donor,paid164,'应急售粮');fiscalNote161(t,'应急代购',-paid164);
 lifeBook().relief+=n;lifeBook().houses[id].received+=n;trades++;
 memory(buyer,'聚落代购口粮，下一次进餐时可用。');
 lifeEvent('应急',`${t.name} 向 ${donor.name} 支付 ${cost.toFixed(2)} 币，${buyer.name} 当场领到 ${n} 份粮。`,id,buyer.id);
 return true;
}

function rescueMarketOffer157(t,p,home,opt=null){
 if(!p?.alive||(!opt?.forecast&&p.hunger<1)||!home||p.home!==home.id)return null;
 const cash=Math.max(0,ensureStock(t).money-(opt?.reserve||0)),options=[];
 for(const f of economy.firms){
  if(f.sector!=='food'||f.stock<5||!allowedTrade14(t.id,f.tribe))continue;
  const local=tribes.find(o=>o.id===f.tribe);if(!local)continue;
  const r=relationOf(t.id,local.id);if(t.id!==local.id&&r.state==='敌对')continue;
  const price=quote(local,'food');if(!(price>0)||cash<price)continue;
  const path=retailRoute(f,home);
  if(!path.length||!path.slice(1).every((k,i)=>shipCanStep(path[i],k,'walk',path[0],path.at(-1))))continue;
  const days=Math.max(1,Math.ceil((path.length-1)/10)),n=Math.min(3,Math.floor(f.stock-4),Math.floor(cash/price));
  if(days<=3&&n>=1)options.push({firm:f.id,t,p,home:home.id,path,n,cost:n*price,days});
 }
 return options.sort((a,b)=>a.days-b.days||a.cost/a.n-b.cost/b.n||a.firm-b.firm)[0]||null;
}
function rescueMarketShip157(id,o,forecast=false){
 const {t,p,path,n,cost,days}=o,v=lifeBook(),f=business(o.firm),home=buildings.find(b=>b.id===id);
 if(!t||!p?.alive||p.home!==id||(!forecast&&p.hunger<1)||!home||!f||f.sector!=='food'||f.stock-n<4||
   !Number.isFinite(cost)||!(cost>0)||ensureStock(t).money+1e-8<cost||!Number.isInteger(n)||n<1||n>3||
   !allowedTrade14(t.id,f.tribe)||t.id!==f.tribe&&relationOf(t.id,f.tribe).state==='敌对'||
   !path?.length||path[0]!==tileKey(f.x,f.y)||path.at(-1)!==tileKey(home.x,home.y)||
   v.orders.some(j=>j.rescue&&j.home===id)||!path.slice(1).every((k,i)=>shipCanStep(path[i],k,'walk',path[0],path.at(-1))))return false;
 const paid=moveCash(ensureStock(t),f,cost);f.stock-=n;f.sales+=paid;trades++;
 v.orders.push({id:++v.serial,rescue:true,who:p.id,home:id,key:'food',n,from:f.name,depart:day,eta:day+days,path,amount:paid});
 flow11('marketRescueOrdered157',n);
 worldTrace('粮运',{subject:t.name,action:'卖家存粮转救急到户',reason:'用已有公款购买真实库存；约定家仓收货之前不算已解饥',
  delta:{grain:n,paid},links:{person:p.id,house:id,firm:f.id}});
 return true;
}
