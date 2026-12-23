'use strict';
const LIFE_BASE148=Object.freeze({food:1.5,wood:2,tools:5});
function lifeCashPositive148(n){return Number.isFinite(n)?Math.max(0,n):0;}
function lifeMiddle148(values){if(!values.length)return 0;const a=values.sort((a,b)=>a-b),k=a.length>>1;return a.length%2?a[k]:(a[k-1]+a[k])/2;}
let lifeDayCache148=null;
function lifeFamilyKey148(p){
 const h=p.home;
 if(h==null)return 'p:'+p.id;
 if(p.lineageFamily!=null)return h+':lineage:'+p.lineageFamily;
 const q=registry.get(p.partner);
 if(q?.alive&&q.home===h&&q.partner===p.id)return h+':pair:'+Math.min(p.id,q.id);
 return h+':single:'+p.id;
}
function lifeBudgetRefs148(){
 if(lifeDayCache148?.day===day&&lifeDayCache148.people===people&&lifeDayCache148.economy===economy)return lifeDayCache148;
 const houses=householdGroups(),families=new Map(),leases=new Map();
 for(const p of people)if(p.alive){const k=lifeFamilyKey148(p);if(!families.has(k))families.set(k,[]);families.get(k).push(p);}
 for(const l of Object.values(economy.urbanLand?.leases||{})){
  if(!l?.house||!l.people?.some(id=>{const p=registry.get(id);return p?.alive&&p.home===l.house;}))continue;
  if(!leases.has(l.house))leases.set(l.house,[]);
  leases.get(l.house).push(l);
 }
 return lifeDayCache148={day,people,economy,houses,families,leases};
}
function lifeBudgetFor148(p,days=3,refs=lifeBudgetRefs148()){
 const h=p.home,key=lifeFamilyKey148(p),peopleHere=(refs.families.get(key)||[p]).filter(x=>x.alive&&lifeFamilyKey148(x)===key);
 if(!peopleHere.includes(p))peopleHere.push(p);
 const local=tribeOf(p),s=h==null?null:economy.valley?.houses?.[h];
 const sumNeed=rows=>rows.reduce((sum,x)=>sum+baselineFoodNeed(x),0);
 const hereNeed=sumNeed(peopleHere);
 const totalNeed=h==null?hereNeed:sumNeed((refs.houses.get(h)||peopleHere).filter(x=>x.alive&&x.home===h));
 const food=peopleHere.reduce((sum,x)=>sum+lifeCashPositive148(x.food),0)+lifeCashPositive148(s?.store)*Math.min(1,hereNeed/Math.max(hereNeed,totalNeed));
 const cash=peopleHere.reduce((sum,x)=>sum+lifeCashPositive148(x.money),0);
 const requiredFood=hereNeed*days;
 const value=Math.max(0,requiredFood-food)*quote(local,'food');
 const familyIds=new Set(peopleHere.map(x=>x.id));
 const rents=(refs.leases.get(h)||[]).reduce((sum,l)=>{
  const eligible=l.people.filter(id=>{const x=registry.get(id);return x?.alive&&x.home===h;});
  const share=eligible.filter(id=>familyIds.has(id)).length/Math.max(1,eligible.length);
  return sum+lifeCashPositive148(l.fee)*share*(l.due<=day+days?1:days/10);
 },0);
 return {n:peopleHere.length,cash,food,requiredFood,foodCost:value,rent:rents,after:cash-value-rents,short:peopleHere.some(x=>x.hunger>0||x.food<baselineFoodNeed(x)),housing:h!=null,price:quote(local,'food')};
}
function discretionaryCash148(p){
 if(!p?.alive||p.hunger||p.age<30||p.food<baselineFoodNeed(p))return 0;
 const b=lifeBudgetFor148(p);
 if(b.short||!b.housing)return 0;
 return Math.max(0,Math.min(lifeCashPositive148(p.money)-Math.max(2.5,baselineFoodNeed(p)*b.price),b.after));
}
function lifeEconomyBook148(){return economy.life148??={since:day,day:-1,production:{day:-1,towns:{}},history:[],current:[]};}
function life148RecordFirmOutput(f,t,output,woodUsed){
 if(!(output>0)||!t||!LIFE_BASE148[f.sector])return;
 const b=lifeEconomyBook148();
 if(b.production.day!==day)b.production={day,towns:{}};
 const q=b.production.towns[t.id]??={units:{},gross:0,intermediate:0};
 q.units[f.sector]=(q.units[f.sector]||0)+output;
 q.gross+=output*LIFE_BASE148[f.sector];
 q.intermediate+=lifeCashPositive148(woodUsed)*LIFE_BASE148.wood;
}
function lifeEconomyClose148(){
 const b=lifeEconomyBook148();if(b.day===day)return;
 b.day=day;lifeDayCache148=null;
 const map=new Map(),seen=new Set(),refs=lifeBudgetRefs148();
 const state=id=>{if(!map.has(id))map.set(id,{id,houses:0,residents:0,unhoused:0,short:0,debtHouseholds:0,withSurplus:0,belowReserve:0,adult:0,paidAdult:0,pocket:[],headroom:[]});return map.get(id);};
 for(const p of people){
  if(!p.alive)continue;
  const id=p.tribeId??0,q=state(id);
  q.residents++;if(!p.home)q.unhoused++;if(p.hunger>0)q.short++;
  if(p.age>=30){q.adult++;if(p.finance?.paid>0)q.paidAdult++;q.pocket.push(lifeCashPositive148(p.money));}
  const key=lifeFamilyKey148(p);
  if(seen.has(key))continue;seen.add(key);
  const v=lifeBudgetFor148(p,3,refs);
  q.houses++;q.headroom.push(v.after);if(v.after<0||v.short)q.belowReserve++;
  if(v.after>0&&!v.short&&v.housing)q.withSurplus++;
  if((refs.families.get(key)||[p]).some(x=>x.loan?.left>0))q.debtHouseholds++;
 }
 const rows=[];
 for(const q of map.values()){
  const t=tribes.find(t=>t.id===q.id),r=t?.report,p=b.production.day===day?b.production.towns[q.id]:null;
  const paid=q.paidAdult;
  const {pocket,headroom,...counts}=q;
  rows.push({...counts,medianCash:lifeMiddle148(pocket),medianAfterNeeds:lifeMiddle148(headroom),paidAdult:paid,foodPrice:quote(t,'food'),
   treasury:lifeCashPositive148(t?.stock?.money),personalTax:lifeCashPositive148(r?.tax),corporateTax:lifeCashPositive148(r?.corporate),reportedCashAid:lifeCashPositive148(r?.aid),reportedPublicWage:lifeCashPositive148(r?.wages),
   trackedGross:p?.gross||0,trackedIntermediate:p?.intermediate||0,trackedRealValueAdded:(p?.gross||0)-(p?.intermediate||0),units:p?.units||{}});
 }
 b.current=rows;b.history.push({day,rows:rows.map(({id,residents,withSurplus,belowReserve,personalTax,corporateTax,reportedCashAid,reportedPublicWage,trackedRealValueAdded})=>({id,residents,withSurplus,belowReserve,personalTax,corporateTax,reportedCashAid,reportedPublicWage,trackedRealValueAdded}))});
 if(b.history.length>30)b.history.shift();
}
function lifeEconomySummary148(){
 const b=economy.life148;
 return {since:b?.since??null,days:b?.history?.length||0,towns:b?.current||[],rolling:(b?.history||[]).reduce((acc,x)=>{
  for(const q of x.rows){
   const z=acc[q.id]??={days:0,realValueAdded:0,personalTax:0,corporateTax:0,reportedCashAid:0,reportedPublicWage:0};
   z.days++; z.realValueAdded+=q.trackedRealValueAdded;
   for(const k of ['personalTax','corporateTax','reportedCashAid','reportedPublicWage'])z[k]+=q[k];
  }
  return acc;
 },{})};
}


/* Household sericulture in spare space, through physical work and voluntary cash exchange. */
const silkRules157=Object.freeze({price:6,taxRate:.05,cycle:72,growth:12,wood:.75,wear:.20});
function silkBook157(){return economy.silk157??={cases:{},totals:{},sales:[],last:-1};}
function silkCounts157(t){return (silkBook157().totals[t.id]??={leaves:0,cocoons:0,woven:0,sold:0,revenue:0,tax:0,foreign:0});}
function silkTitle157(j){return ({plant:'开辟桑圃',grow:'桑树生长',leaves:'采桑叶',rear:'在家育蚕',rearWait:'蚕茧养成中',cocoons:'收蚕茧',weave:'工坊织造',market:'运送丝绸到市场',listed:'市场现货待买主'})[j?.phase]||'丝绸订单';}
function silkLocal157(t,b,type){return !!b&&b.type===type&&cellAt(b.x,b.y)?.building===b.id&&cellTribe(cellAt(b.x,b.y))?.id===t.id;}
function silkTile157(t,c){
 if(!c||c.water||c.building||!['plain','forest','hill','wetland'].includes(c.terrain))return false;
 const k=tileKey(c.x,c.y);
 return cellTribe(c)?.id===t.id&&!roads.has(k)&&!railways.has(k);
}
function silkReadiness157(p,t,h){
 if(!p?.alive||p.tribeId!==t?.id||p.home!==h?.id||p.age<30||p.hunger||p.food<3.2||p.energy<.32||
    p.transit10||p.urbanMove||lineageInTransit(p)||campaignAssignment(p))return false;
 return t.knowledge.includes('farming')&&t.knowledge.includes('craft')&&t.knowledge.includes('trade');
}
function silkMove157(p,site){
 if(commuteOnSite(p,site))return true;
 if(!retailRoute(p,site).length)return false;
 moveToward(p,site.x,site.y,3,'walk');return commuteOnSite(p,site);
}
function silkOpen157(p,t,h,plot,workshop,market){
 const b=silkBook157();if(b.cases[p.id]||(!silkReadiness157(p,t,h))||(p.silkNext157||0)>day||publicDutyOf156(p)||
   !silkTile157(t,plot)||!silkLocal157(t,workshop,'workshop')||!silkLocal157(t,market,'market')||
   Object.values(b.cases).filter(j=>j.town===t.id).length>=2||Object.values(b.cases).some(j=>j.home===h.id||j.plot===tileKey(plot.x,plot.y)))return false;
 if(h.crop<2||h.work<h.crop||p.wood<1||p.tools<1||!retailRoute(p,plot).length||!retailRoute(buildings.find(x=>x.id===h.id),workshop).length||!retailRoute(workshop,market).length)return false;
 const budget=lifeBudgetFor148(p);if(budget.short||budget.food<budget.requiredFood*1.35)return false;
 b.cases[p.id]={owner:p.id,town:t.id,home:h.id,plot:tileKey(plot.x,plot.y),workshop:workshop.id,market:market.id,phase:'plant',day,until:day+silkRules157.cycle};
 return true;
}
function silkClose157(){
 const b=economy.silk157;if(!b||b.last===day)return;b.last=day;
 for(const j of Object.values(b.cases)){
  const p=registry.get(j.owner),t=tribes.find(o=>o.id===j.town);
  if(day>j.until||!p?.alive||p.home!==j.home||p.tribeId!==t?.id){
   if(j.phase==='listed'||j.phase==='market')stranded12('丝绸',1,cells[j.plot]?cells[j.plot].x+','+cells[j.plot].y:String(j.market),j.town,'无人续办或过期，未入账');
   if(p)p.silkNext157=day+15;
   delete b.cases[j.owner];continue;
  }
  if(day>=j.ready&&j.phase==='grow'){j.phase='leaves';j.lastChange=day;}
  if(day>=j.ready&&j.phase==='rearWait'){j.phase='cocoons';j.lastChange=day;}
  if(['plant','leaves','rear','cocoons','weave','market'].includes(j.phase)&&day-(j.lastChange??j.day)>=12){
   if(j.phase==='market')stranded12('丝绸',1,p.x+','+p.y,j.town,'运绸工序逾期，未记成交');
   p.silkNext157=day+15;delete b.cases[j.owner];
   worldTrace('产业',{subject:t.name,action:'桑蚕工序逾期',reason:'原工序长期没有完成；未补发实物或收入',links:{town:t.id,person:p.id}});
  }
 }
}
function silkAdvance157(p,t,j){
 if(economy.silk157?.cases?.[p.id]!==j||j.town!==t.id||j.worked===day)return false;
 const h=lifeBook().houses[j.home];
 if(!silkReadiness157(p,t,h))return false;
 const plot=cells[j.plot],home=buildings.find(b=>b.id===j.home),w=buildings.find(b=>b.id===j.workshop),market=buildings.find(b=>b.id===j.market);
 const count=silkCounts157(t);
 if(j.phase==='plant'){
  if(!silkTile157(t,plot)||!silkMove157(p,plot)||p.wood<silkRules157.wood)return false;
  p.wood-=silkRules157.wood;j.phase='grow';j.ready=day+silkRules157.growth;
 }else if(j.phase==='leaves'){
  if(!silkTile157(t,plot)||!silkMove157(p,plot))return false;
  j.leaves=2;count.leaves+=2;j.phase='rear';
 }else if(j.phase==='rear'){
  if(!home||!silkMove157(p,home)||j.leaves!==2)return false;
  j.leaves=0;j.ready=day+6;j.phase='rearWait';
 }else if(j.phase==='cocoons'){
  if(!home||!silkMove157(p,home))return false;
  j.cocoons=1;j.phase='weave';count.cocoons++;
 }else if(j.phase==='weave'){
  if(!silkLocal157(t,w,'workshop')||!silkMove157(p,w)||p.tools<.2||j.cocoons!==1)return false;
  j.cocoons=0;p.tools-=silkRules157.wear;j.phase='market';count.woven++;
 }else if(j.phase==='market'){
  if(!silkLocal157(t,market,'market')||!silkMove157(p,market))return false;
  j.phase='listed';j.listed=day;
 }else return false;
 j.worked=day;j.lastChange=day;p.energy=Math.max(0,p.energy-.075);p.last='丝绸作业：'+silkTitle157(j);
 return true;
}
function silkSale157(p,j){
 const b=economy.silk157,t=tribes.find(o=>o.id===j.town),buyerTown=tribeOf(p),seller=registry.get(j.owner),market=buildings.find(o=>o.id===j.market);
 if(!buyerTown||!t||b?.cases?.[j.owner]!==j||j.phase!=='listed'||j.worked===day||!seller?.alive||seller.id===p.id||
   !silkLocal157(t,market,'market')||!commuteOnSite(p,market)||!allowedTrade14(buyerTown.id,t.id)||p.silkHeld157>day||
   discretionaryCash148(p)<silkRules157.price)return false;
 const price=silkRules157.price, levy=Math.round(price*silkRules157.taxRate*100)/100;
 const revenue=moveCash(p,seller,price-levy),tax=moveCash(p,ensureStock(t),levy);
 recordCash(p,-revenue-tax,'购买实际到市丝绸');recordCash(seller,revenue,'丝绸成交净收');
 const count=silkCounts157(t);count.revenue+=revenue;count.tax+=tax;count.sold++;
 if(t.id!==buyerTown.id)count.foreign++;
 p.silkHeld157=day+90;seller.silkNext157=day+18;p.last='在市场收到丝绸';
 b.sales.unshift({day,market:j.market,from:t.id,to:buyerTown.id,buyer:p.id,owner:j.owner,price:revenue+tax,tax});
 b.sales.length=Math.min(35,b.sales.length);
 delete b.cases[j.owner];
 civilizationEvent('产业',t.name+' 在市场交付了一匹丝绸，'+(t.id!==buyerTown.id?'跨境':'本地')+'买家实付 '+(revenue+tax).toFixed(2)+' 币。');
 return true;
}
function silkChoices157(p,choices){
 const t=tribeOf(p);if(!t||p.age<30||p.hunger||p.food<3.2||p.energy<.30||p.transit10||p.urbanMove||lineageInTransit(p)||campaignAssignment(p))return;
 const b=economy.silk157,j=b?.cases?.[p.id];
 if(j&&['plant','leaves','rear','cocoons','weave','market'].includes(j.phase)&&j.worked!==day){
  choices.push({name:'继续桑蚕订单',score:11.7,reason:silkTitle157(j)+'；本人到场完成阶段后才记产出',perform:()=>silkAdvance157(p,t,j)});
  return;
 }
 if(publicDutyOf156(p))return;
 if(!(p.silkHeld157>day)&&Object.values(b?.cases||{}).some(x=>x.phase==='listed')&&discretionaryCash148(p)>=silkRules157.price){
  const offer=Object.values(b?.cases||{}).filter(x=>x.phase==='listed'&&x.owner!==p.id&&allowedTrade14(t.id,x.town))
   .map(x=>({x,market:buildings.find(site=>site.id===x.market)})).filter(o=>o.market&&dist(p,o.market)<=13&&retailRoute(p,o.market).length)
   .sort((a,b)=>dist(p,a.market)-dist(p,b.market))[0];
  if(offer)choices.push({name:'到市购买丝绸',score:8.7,reason:'仅用家庭的闲钱；未到市场不收货、不付钱',perform:()=>{
   if(offer.x.phase==='listed'&&silkMove157(p,offer.market))silkSale157(p,offer.x);
  }});
 }
 if(j||!p.home||p.wood<1||p.tools<1||p.silkNext157>day||p.role!==0&&p.role!==2||
   (p.id+day)%5||calendarDay()>calendarEnd169(72))return;
 const h=lifeBook().houses[p.home],home=buildings.find(x=>x.id===p.home);
 if(!home||!h||h.crop<2||h.work<h.crop||!silkReadiness157(p,t,h))return;
 const workshops=buildings.filter(o=>dist(o,home)<=13&&silkLocal157(t,o,'workshop'));
 const markets=buildings.filter(o=>dist(o,home)<=15&&silkLocal157(t,o,'market'));
 if(!workshops.length||!markets.length)return;
 const taken=new Set(Object.values(b?.cases||{}).map(o=>o.plot));
 let plot=null;
 loop:for(let y=Math.max(0,home.y-4);y<=Math.min(H-1,home.y+4);y++)for(let x=Math.max(0,home.x-4);x<=Math.min(W-1,home.x+4);x++){
  const c=cellAt(x,y);
  if(dist(home,c)>=1&&dist(home,c)<=4&&silkTile157(t,c)&&!taken.has(tileKey(x,y))&&retailRoute(p,c).length){plot=c;break loop;}
 }
 if(!plot)return;
 choices.push({name:'筹办家庭桑圃',score:9.1,reason:'粮田已出够工，家有余粮；只用近处空地，不改粮田面积',perform:()=>{
  if(silkOpen157(p,t,h,plot,workshops[0],markets[0]))silkAdvance157(p,t,silkBook157().cases[p.id]);
 }});
}
function silkDesk157(t=null){
 const b=economy.silk157,active=Object.values(b?.cases||{}).filter(j=>!t||j.town===t.id),totals=t?[b?.totals[t.id]]:Object.values(b?.totals||{});
 const sum=k=>totals.reduce((n,o)=>n+(o?.[k]||0),0);
 return {leaves:sum('leaves'),cocoons:sum('cocoons'),woven:sum('woven'),sold:sum('sold'),foreign:sum('foreign'),revenue:sum('revenue'),tax:sum('tax'),
  active:active.slice(0,12).map(j=>({town:j.town,owner:j.owner,plot:j.plot,phase:silkTitle157(j),market:j.market,day:j.day})),
  sales:(b?.sales||[]).filter(j=>!t||j.from===t.id||j.to===t.id).slice(0,12)};
}
