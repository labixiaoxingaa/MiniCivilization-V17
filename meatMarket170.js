
'use strict';
/* Game-only livestock transfer. Meat is ration stock, not grain or existing farm fresh food. */
const MEAT170=Object.freeze({draw:.25,breeding:.5,yield:1.2,unit:.4,price:.92,days:5,harvestGap:8,range:12});
let meatSites170=null;
function meatBook170(){return economy.meat170??={next:1,lots:{},produced:0,sold:0,eaten:0,spoiled:0,herd:0,gross:0,tax:0,rows:{},recent:[]};}
function meatTownRow170(a,id){return a.rows[id]??={produced:0,gross:0,sold:0,tax:0,eaten:0,spoiled:0};}
function meatLog170(a,t,site,p,event,delta){
 a.recent.unshift({day,town:t?.id??null,site:site?.id??null,person:p?.id??null,event,delta});
 a.recent.length=Math.min(a.recent.length,18);
 worldTrace('肉类交易',{subject:t?.name||p?.name||'居民',action:event,reason:'肉量和款项只在实际取得、搬运和成交时记录',delta,
  links:{town:t?.id??null,site:site?.id??null,person:p?.id??null}});
}
function meatWorker170(p,t){
 return p?.alive&&p.tribeId===t?.id&&p.age>=30&&!p.hunger&&p.food>=2.5&&p.energy>=.30&&p.meatAct170!==day&&
  !p.transit10&&!lineageInTransit(p)&&!campaignAssignment(p);
}
function meatMarketSite170(t,b){
 return b?.type==='market'&&cellAt(b.x,b.y)?.building===b.id&&cellTribe(cellAt(b.x,b.y))?.id===t?.id;
}
function meatNear170(x,b,len=MEAT170.range){
 return !!x&&!!b&&(commuteOnSite(x,b)||dist(x,b)<=len&&transportLocalReachable(x,b,2*len));
}
function meatApproach170(p,site){
 if(commuteOnSite(p,site))return true;
 if(!meatNear170(p,site))return false;
 moveToward(p,site.x,site.y,3,'walk');return commuteOnSite(p,site);
}
function meatMarketRows170(t){
 if(!t?.knowledge.includes('trade'))return [];
 if(meatSites170?.world!==economy||meatSites170?.day!==day)meatSites170={world:economy,day,towns:new Map()};
 const byTown=meatSites170.towns;if(byTown.has(t.id))return byTown.get(t.id);
 const m=buildings.filter(b=>meatMarketSite170(t,b));byTown.set(t.id,m);return m;
}
function meatOwnPasture170(p,t,h,home){
 const pen=h?.land?.enclosure170,a=h?.land?.pasture;
 return !!h&&h.id===home?.id&&h.owner===p?.id&&p.home===home.id&&
  cellAt(home.x,home.y)?.building===home.id&&cellTribe(cellAt(home.x,home.y))?.id===t.id&&
  typeof farmPenValid170==='function'&&farmPenValid170(h,home)&&!!pen&&Number.isFinite(pen.x)&&Number.isFinite(pen.y)&&
  !a?.carrier&&a?.stock>=MEAT170.breeding+MEAT170.draw&&a.condition>=.88&&a.fed>=day-1&&
  (a.feeds||0)>=8&&(a.meatHarvest170==null||day-a.meatHarvest170>=MEAT170.harvestGap);
}
function meatBuyingPower170(p,t){
 const need=Math.max(2.5,quote(t,'food')*2);return Math.min(Math.max(0,p.money-need),discretionaryCash148(p));
}
function meatBuyer170(p,t){
 return p?.alive&&p.age>=30&&p.tribeId===t?.id&&!p.hunger&&p.health>=40&&p.energy>=.22&&p.meatAct170!==day&&
  !p.transit10&&!lineageInTransit(p)&&!campaignAssignment(p)&&!p.meatMeal170&&meatBuyingPower170(p,t)>=MEAT170.price;
}
function meatAcquire170(p,t,h,home,b){
 if(!meatWorker170(p,t)||!t.knowledge.includes('trade')||p.meatCargo170||!meatOwnPasture170(p,t,h,home)||!meatMarketSite170(t,b))return false;
 const pen=h.land.enclosure170,a=h.land.pasture,r=MEAT170,book=meatBook170();
 if(!meatNear170(pen,b)||Object.values(book.lots).some(j=>j.owner===p.id&&j.best>=day&&j.stock>0))return false;
 if(!meatApproach170(p,pen))return false;
 a.stock-=r.draw;a.meatHarvest170=day;
 p.energy=Math.max(0,p.energy-.14);p.meatAct170=day;
 const id=book.next++;const j=book.lots[id]={id,town:t.id,owner:p.id,from:h.id,market:b.id,produced:day,best:day+r.days,stock:r.yield,phase:'carry'};
 p.meatCargo170=id;book.herd+=r.draw;book.produced+=r.yield;meatTownRow170(book,t.id).produced+=r.yield;
 flow11('meatHerdTaken170',r.draw);flow11('meatProduced170',r.yield);
 meatLog170(book,t,home,p,'围栏牧场产出肉类',{stock:r.yield,herd:r.draw,remainingHerd:a.stock,lot:id});
 p.last='从已照料且有余量的圈养牲畜取得肉类，等待运输';return true;
}
function meatReceive170(p,t,j,b){
 if(!meatWorker170(p,t)||p.meatCargo170!==j.id||j.owner!==p.id||j.phase!=='carry'||j.town!==t.id||
    j.market!==b.id||j.best<day||!meatMarketSite170(t,b))return false;
 if(!meatApproach170(p,b))return false;
 j.phase='listed';j.received=day;p.meatAct170=day;delete p.meatCargo170;
 meatLog170(meatBook170(),t,b,p,'肉类实际运抵市场',{stock:j.stock,lot:j.id});
 p.last='到达市场，肉类已列为可售现货';return true;
}
function meatBuy170(p,t,j,b){
 const supplier=registry.get(j?.owner),r=MEAT170;
 if(!meatBuyer170(p,t)||!supplier?.alive||supplier.id===p.id||supplier.tribeId!==t.id||
   !commuteOnSite(supplier,b)||j.phase!=='listed'||j.stock+1e-9<r.unit||j.best<day||j.town!==t.id||
   !meatMarketSite170(t,b)||j.market!==b.id)return false;
 if(!meatApproach170(p,b))return false;
 const gross=moveCash(p,supplier,r.price),tax=moveCash(supplier,ensureStock(t),r.price*.05);
 j.stock=Math.max(0,j.stock-r.unit);p.meatMeal170={n:r.unit,lot:j.id,town:t.id,picked:day,best:Math.min(j.best,day+2),site:b.id};
 p.meatAct170=day;recordCash(p,-gross,'实付肉类');recordCash(supplier,gross,'肉类实收销售');recordCash(supplier,-tax,'实付肉类交易税');
 fiscalNote161(t,'肉类市场交易税',tax);trades++;
 const a=meatBook170(),q=meatTownRow170(a,t.id);a.sold+=r.unit;a.gross+=gross;a.tax+=tax;q.sold+=r.unit;q.gross+=gross;q.tax+=tax;
 meatLog170(a,t,b,p,'市场现场成交并实领',{stock:r.unit,gross,tax,vendor:supplier.id,lot:j.id});
 p.last='已在市场付款领取肉类，并未计入粮食账户';return true;
}
function meatSpoil170(a,town,n){
 if(n<=0)return;
 a.spoiled+=n;meatTownRow170(a,town).spoiled+=n;flow11('meatSpoiled170',n);
}
function meatDay170(){
 const a=economy.meat170;
 if(a){
  const sites=new Map(buildings.filter(b=>b.type==='market').map(b=>[b.id,b]));
  const towns=new Map(tribes.map(t=>[t.id,t]));
  for(const [id,j] of Object.entries(a.lots)){
   const p=registry.get(j.owner);
   if(j.stock>=1e-8&&j.best>=day&&p?.alive&&p.tribeId===j.town&&meatMarketSite170(towns.get(j.town),sites.get(j.market)))continue;
   meatSpoil170(a,j.town,j.stock);if(p?.meatCargo170===j.id)delete p.meatCargo170;
   delete a.lots[id];
  }
 }
}
function meatMeal170(p){
 const m=p.meatMeal170;
 if(!m)return 0;
 const a=meatBook170();
 if(m.best<day){meatSpoil170(a,m.town,m.n);delete p.meatMeal170;return 0;}
 const base=baselineFoodNeed(p),prior=p.farmRation?.day===day?p.farmRation.amount:0;
 const n=Math.min(m.n,Math.max(0,base*.60-prior));
 if(n>0){
  m.n-=n;p.farmRation={day,amount:prior+n};a.eaten+=n;meatTownRow170(a,m.town).eaten+=n;flow11('meatEaten170',n);
 }
 if(m.n<1e-8)delete p.meatMeal170;
 return n;
}
function meatResidentDeath170(p){
 const m=p.meatMeal170;if(m){meatSpoil170(meatBook170(),m.town,m.n);delete p.meatMeal170;}
}
function meatChoices170(p,choices){
 if(p?.age<30||!p.alive||p.tribeId==null)return;
 const t=tribeOf(p),markets=meatMarketRows170(t);
 if(!markets.length)return;
 const a=economy.meat170,cargo=a?.lots?.[p.meatCargo170];
 const add=(name,score,target,reason,perform)=>{if(meatNear170(p,target))choices.push({name,score:score-dist(p,target)*.12,reason,perform});};
 if(cargo&&meatWorker170(p,t)){
  const market=markets.find(b=>b.id===cargo.market);
  if(market&&cargo.best>=day)add('搬运肉类到市场',13,market,'实际抵达后才成为可售库存',()=>meatReceive170(p,t,cargo,market));
  return;
 }
 if(meatWorker170(p,t)){
  const home=p.home!=null?buildings.find(b=>b.id===p.home):null,h=home?economy.valley?.houses?.[home.id]:null;
  if(home&&meatOwnPasture170(p,t,h,home)){
   const pen=h.land.enclosure170,market=markets.filter(b=>meatNear170(pen,b)).sort((a,b)=>dist(a,pen)-dist(b,pen)||a.id-b.id)[0];
   if(market)add('备货肉类',9.1,pen,'只用已在围栏且足量的牲畜库存，按实际重量扣减并保留种群',()=>meatAcquire170(p,t,h,home,market));
  }
 }
 if(!a)return;
 for(const j of Object.values(a.lots)){
  if(j.town!==t.id||j.phase!=='listed'||j.best<day||j.stock+1e-9<MEAT170.unit)continue;
  const b=markets.find(x=>x.id===j.market);if(!b)continue;
  if(j.owner===p.id&&meatWorker170(p,t)){
   add('肉类市场值摊',12,b,'供货者实际到场，熟客才支付并提货',()=>{if(meatApproach170(p,b)){p.meatAct170=day;p.last='在市场出售已有肉类库存';}});
  }else if(meatBuyer170(p,t)&&registry.get(j.owner)?.alive){
   add('市场自费买肉',7.9,b,'家庭基本支出预留后仍有余钱，实付并到场拿货',()=>meatBuy170(p,t,j,b));
  }
 }
}
function meatMarketPanel170(t){
 const a=economy.meat170,r=t?a?.rows[t.id]:a,stock=Object.values(a?.lots||{}).filter(j=>j.phase==='listed'&&(!t||t.id===j.town)).reduce((n,j)=>n+j.stock,0);
 const f=n=>(n||0).toFixed(2);
 return '<h3>圈养肉类市场</h3><p>实际产出 '+f(r?.produced)+' 份 · 市场可售 '+f(stock)+' 份 · 成交 '+f(r?.sold)+' 份 · 实际用于膳食 '+f(r?.eaten)+' 份 · 变质 '+f(r?.spoiled)+' 份</p>'+
 '<p>供货者实收 '+f((r?.gross||0)-(r?.tax||0))+' 币 · 公库实收税 '+f(r?.tax)+' 币</p><small>肉来自实际围栏畜群余量；运输、库存变质和每笔现金独立于粮食记录。</small>';
}
