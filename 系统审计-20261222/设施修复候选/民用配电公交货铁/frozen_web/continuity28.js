'use strict';
// Keep the consecutive-miss counter for old observers. A fraction of a missed
// meal adds only that fraction to the physiological deficit.
function debt28(p){return p.nutrition28??Math.min(6,p.hunger||0);}
function starved28(p){return debt28(p)>=(p.age<12||p.age>130?7:9)+(hasTech(p,'medicine')?1:0);}
function meal28(p,demand,travelling=false){
 const prior=debt28(p),taken=Math.min(Math.max(0,p.food),demand);
 p.lastMeal28={day,required:demand,eaten:taken};
 p.food=Math.max(0,p.food-taken);flow11('eaten',taken);
 const missing=Math.max(0,demand-taken);
 if(missing<1e-8){p.nutrition28=Math.max(0,prior-.55);p.hunger=0;return;}
 const fraction=missing/Math.max(.01,baselineFoodNeed(p));
 p.nutrition28=prior+fraction;p.hunger=(p.hunger||0)+1;
 const v=lifeBook();v.missed++;if(!travelling&&v.houses[p.home])v.houses[p.home].missed++;
 p.trust=clamp(p.trust-.01*fraction,0,1);
}
function familyNeedsReason28(a,b){
 if(a.hunger||b.hunger||debt28(a)>1||debt28(b)>1)return 'nutrition';
 if(a.health<45||b.health<45)return 'health';
 if(lineageInTransit(a)||lineageInTransit(b)||a.transit10||b.transit10)return 'travel';
 if(campaignAssignment(a)||campaignAssignment(b))return 'duty';
 const dependents=new Set([...a.children,...b.children]);
 let short=0;
 for(const id of dependents){
  const child=registry.get(id);
  if(child?.alive&&child.age<30&&child.home===a.home)short+=Math.max(0,2*foodNeed(child)-child.food);
 }
 // A shared pantry remains a household asset while the parents are at work.
 const home=a.home===b.home&&lineageDwelling(a.home);
 const reachable=home&&[a,b].every(p=>commuteOnSite(p,home)||transportLocalReachable(p,home,10));
 const carried=a.food+b.food, stored=lifeBook().houses[a.home]?.store||0;
 const available=carried+(reachable?stored:0), floor=Math.max(5,(baselineFoodNeed(a)+baselineFoodNeed(b))*3);
 if(!(available>=floor+short)){
  if(!reachable&&stored>0&&carried+stored>=floor+short)return 'pantryAccess';
  if(short>0&&available>=floor)return 'dependentMeals';
  return 'reserve';
 }
 if(carried<3&&!reachable)return 'pantryAccess';
 return null;
}

function readyFamily28(a,b){
 if([a,b].some(p=>p.hunger||debt28(p)>1||p.health<45||lineageInTransit(p)||p.transit10||campaignAssignment(p)))return false;
 const dependents=new Set([...a.children,...b.children]);
 let short=0;
 for(const id of dependents){
  const child=registry.get(id);
  if(child?.alive&&child.age<30&&child.home===a.home)short+=Math.max(0,2*foodNeed(child)-child.food);
 }
 // A shared pantry remains a household asset while the parents are at work.
 const home=a.home===b.home&&lineageDwelling(a.home);
 const reachable=home&&[a,b].every(p=>commuteOnSite(p,home)||transportLocalReachable(p,home,10));
 const reserve=reachable?(lifeBook().houses[a.home]?.store||0):0;
 const daily=baselineFoodNeed(a)+baselineFoodNeed(b);
 return a.food+b.food+reserve>=Math.max(5,daily*3)+short&&(a.food+b.food>=3||reachable);
}
function pantryChoice28(p,urgent=false){
 const need=foodNeed(p);
 if(p.food+1e-8>=2*need||p.transit10||lineageInTransit(p))return;
 const h=lifeBook().houses[p.home],home=h?.store>0&&lineageDwelling(p.home);
 if(!home||h.store+1e-8<(urgent?need-p.food:need))return;
 const range=urgent?3:10;
 if(!commuteOnSite(p,home)&&(dist(p,home)>(urgent?3:9)||!transportLocalReachable(p,home,range)))return;
 return {name:'回家领粮',fixedScore:true,score:19+Math.min(5,debt28(p)),reason:'家仓有余，取回随身口粮',perform:()=>{
   if(!commuteOnSite(p,home))moveToward(p,home.x,home.y,3,'walk');
   if(!commuteOnSite(p,home)){p.last='回家领取口粮';return;}
   const n=Math.min(h.store,Math.max(0,3*foodNeed(p)-p.food));
   h.store-=n;p.food+=n;lifeBook().shares+=n;p.last='从家仓领粮 '+n.toFixed(1)+' 份';
  }};
}
function householdChoices28(p,choices,partner){
 if(p.transit10||lineageInTransit(p))return;
 const pickup=pantryChoice28(p);
 if(pickup)choices.push(pickup);
 const forage=choices.find(c=>c.name==='觅食');
 // 消除断崖：原门槛 foodNeed*1.6(≈1.28) 让 food∈[1.28,2] 区间的觅食分只有1.5，
 // 输给工作3.4分 → 居民一直工作、长期隐性缺粮。抬到"两天口粮"线，
 // 手头不足两天口粮时先把觅食提到高优先级；家仓有粮时"回家领粮"19分会盖过它。
 if(forage&&p.food<2*foodNeed(p)){
  forage.score=Math.max(forage.score,16+Math.min(5,debt28(p)));forage.fixedScore=true;
 }
 if(p.age<30||campaignAssignment(p)||p.energy<.22)return;
 const visit=choices.find(c=>c.name==='结识伴侣');
 if(visit&&partner&&!p.partner&&p.food>=4&&!p.hunger&&partner.food>=2){
  const rapport=p.relations[partner.id]??.5;
  visit.score+=Math.max(0,rapport-.45)*4+(p.age<=90&&partner.age<=90?2.9:.5);
 }
 const care=choices.find(c=>c.name==='照顾家人');
 if(care&&care.score>0&&p.children.some(id=>{
  const q=registry.get(id);return q?.alive&&q.age<30&&q.food<foodNeed(q);
 }))care.score+=5;
}
function migrationLimit28(){
 const base=2+Math.floor(people.length/80);
 const capacity=totalOf(activeTribes(),t=>{
  const a=t.modern16;
  return (a?.metro17?.capacity||0)*(a?.population||0)*(1+era16(t)*.25);
 });
 return Math.min(civilYearDays169(),base+Math.floor(capacity/10));
}
function academyReserve28(t,m=livingMembers(t)){
 return Math.max(.5,totalOf(m,p=>Math.max(0,(p.age<30||debt28(p)>0?2:1)*foodNeed(p)-p.food))-(t.commons?.grain||0));
}
// Send existing public grain through the same route and receipt system as
// household purchases. Grain stays on the manifest until the house signs.
function publicGrain28(t,need,group,actor,book){
 const site=buildings.find(b=>b.id===need.id),s=ensureStock(t),v=lifeBook();
 if(!site||!group?.length||s.food<.5||v.orders.some(o=>o.home===site.id&&o.key==='food'))return false;
 const path=retailRoute(t,site);
 if(!path.length||path.length>65||!path.slice(1).every((k,i)=>shipCanStep(path[i],k,'walk',path[0],path.at(-1))))return false;
 const n=Math.min(s.food,6,Math.max(1,need.deficit+totalOf(group,foodNeed)));
 const target=group.slice().sort((a,b)=>debt28(b)-debt28(a)||a.food-b.food)[0];
 const order={id:++v.serial,rescue:true,who:target.id,home:site.id,key:'food',n,from:t.name+' 公仓',depart:day,eta:day+Math.max(1,Math.ceil((path.length-1)/10)),path,amount:0};
 s.food-=n;v.orders.push(order);
 fiscalGrain161(t,'公仓应急粮发往住户（在途）',-n);
 const c={id:book.next++,town:t.id,kind:'food',actor,opened:day,home:site.id,need,units:n,money:0,order:order.id};
 book.open[t.id+':food']=c;book.retry[t.id+':food']=day+1;
 stateServicesEvent23(t,c,'已发运','公仓实拨 '+n.toFixed(2)+' 份，运往 '+site.id+' 号院。',{grain:n});
 return true;
}

// Record actual shipments before choosing a vehicle. The ledger contains
// demand only, never a second copy of the cargo.
function recordCorridor28(t,path,units){
 if(path.length<5||!t.knowledge.includes('craft'))return;
 const ledger=t.freight28??={};
 const key=path[0]+'>'+path.at(-1),r=ledger[key]??={days:[]};
 r.path=path.slice();r.days=r.days.filter(x=>day-x.day<120);
 if(r.days.at(-1)?.day===day)r.days.at(-1).units+=units;
 else r.days.push({day,units});
 for(const k of Object.keys(ledger))if(day-ledger[k].days.at(-1).day>=120)delete ledger[k];
}
function corridors28(t){
 return Object.values(t.freight28||{}).map(r=>({path:r.path,days:r.days.filter(x=>day-x.day<120)}))
  .filter(r=>r.days.length>=2&&r.path.every((k,i)=>roads.has(k)&&(!i||streetEdges[r.path[i-1]]?.includes(k))))
  .sort((a,b)=>b.days.length-a.days.length);
}
function corridorUpgrade28(t){
 // Prefer finishing a usable four-edge freight section before scattering upgrades.
 if(civilFreightTech(t)){
  let best=null;
  for(const r of corridors28(t)){
   const volume=totalOf(r.days,x=>x.units);
   if(volume<6||civilFreightTrunk(r.path))continue;
   for(let i=0;i+4<r.path.length;i++){
    const part=r.path.slice(i,i+5),missing=[];
    let eligible=true;
    for(let k=1;k<part.length;k++){
     const a=part[k-1],b=part[k],key=roadWorksKey(a,b),e=roadWorksEdge(key);
     if(!v10Allowed(a,b,'road')||!v10Allowed(b,a,'road')){eligible=false;break;}
     if(trafficCapacityRoadLevel(key)>0)continue;
     if(!e||roadWorksTown(e)?.id!==t.id){eligible=false;break;}
     missing.push(key);
    }
    if(!eligible||!missing.length)continue;
    const score=volume/missing.length;
    if(!best||score>best.score)best={score,key:missing[0],left:missing.length};
   }
  }
  if(best)return {...ROAD_WORKS,edge:best.key,level:1,why:'实际货运走廊还需加固 '+best.left+' 段才能形成连续干线，申请本段施工。'};
 }
 for(const r of corridors28(t)){
  if(r.days.length<2||totalOf(r.days,x=>x.units)<4)continue;
  for(let i=1;i<r.path.length;i++){
   const key=roadWorksKey(r.path[i-1],r.path[i]),edge=roadWorksEdge(key);
   if(!edge||roadWorksTown(edge)?.id!==t.id||trafficCapacityRoadLevel(key)>0)continue;
   return {...ROAD_WORKS,edge:key,level:1,why:'近一百二十天有 '+r.days.length+' 天实际运货，申请加固沿途道路。'};
  }
 }
 return null;
}
function commuters28(t){
 const book=economy.transit10;
 const rows=Object.values(book?.demand||{}).filter(r=>r.town===t.id&&roads.has(r.a)&&roads.has(r.b));
 // Nearby origins may share a stop, but the workplace must still be served.
 const groups=[];
 for(const r of rows.sort((a,b)=>b.records.length-a.records.length)){
  let row=groups.find(x=>dist(cells[x.b],cells[r.b])<=3&&dist(cells[x.a],cells[r.a])<=3&&
   transportLocalReachable(cells[x.a],cells[r.a],4)&&transportLocalReachable(cells[x.b],cells[r.b],4));
  if(!row){row={a:r.a,b:r.b,records:[]};groups.push(row);}
  row.records.push(...r.records.filter(x=>day-x.day<21));
 }
 return groups.map(x=>({...x,people:new Set(x.records.map(r=>r.person)).size,days:new Set(x.records.map(r=>r.day)).size}))
  .filter(x=>x.people>=2&&x.days>=2).sort((a,b)=>b.records.length-a.records.length);
}
function railRequests28(t){
 return railDemands210(t).map(r=>r.path);
}
function truckYard28(f,site){
 if(!f||f.sector!=='tools'||!cells[site]||dist(f,cells[site])>16)return null;
 for(const x of freightTerminalChoices(transportTile(f))){
  if(!civilFreightPlant(f,x.key))continue;
  if(x.key===site||civilFreightRoad(x.key,site).length>=2)return x.key;
 }
 return null;
}
function truckStock28(f,t){
 return f.inputs+Math.max(0,(t.stock?.wood||0)-2)>=CIVIL_TRUCK_WOOD;
}
function vehicleMetal28(t){
 const rail=t.knowledge.includes('rail')?(t.route12?.cert210?t.route12.tiles.slice(t.route12.used):railRequests28(t).flat()).filter(k=>!railways.has(k)):[];
 if(rail.length)return Math.min(3,Math.max(1,.5*new Set(rail).size));
 return civilFreightTech(t)&&(corridors28(t).length||commuters28(t).length)?1.5:0;
}
function materialNeed28(t,law){
 return law==='vehicle28'?vehicleMetal28(t):principles[law][5];
}
function parkedFleet28(){
 const list=[];
 function add(id,mode,at,from,to){
  if(!roads.has(at)||!cells[at])return;
  list.push({id,mode,at,from,to,parked28:true,v10Transit:true,path:[at],actualPath:[at],rate:0,passengers:[],capacity:0,status:'停放'});
 }
 for(const v of Object.values(transport.civilFreight?.vehicles||{})){
  if(['idle','parked','booked'].includes(v.state))add('yard'+v.id,'truck',v.at,'货车 '+v.id,v.state==='booked'?'候装':'停放');
 }
 for(const p of people)if(p.car28&&!(p.carTripDay===day&&p.carPath?.length>1))add('car'+p.id,'car',p.car28.at,p.name,'停车');
 return list;
}

// A family may buy one optional vehicle after funding real essentials.
function carHousehold148(p){
 const q=registry.get(p.partner);
 return [p,...(p.home&&q?.alive&&q.partner===p.id&&q.home===p.home?[q]:[])];
}
function carHouseholdKey148(p){
 return p.home==null?null:p.home+':'+Math.min(...carHousehold148(p).map(q=>q.id));
}
function carEssentials148(p,t){
 const adults=carHousehold148(p),home=p.home,ids=new Set(adults.map(q=>q.id));
 const children=[...new Set(adults.flatMap(q=>q.children||[]))].map(id=>registry.get(id))
  .filter(q=>q?.alive&&q.age<30&&q.home===home&&q.parents?.some(id=>ids.has(id)));
 const family=[...adults,...children];
 const needed=family.reduce((n,q)=>n+Math.max(0,3*foodNeed(q)-Math.max(0,q.food||0)),0);
 const occupants=residentsAtHome182(home).length||family.length;
 const pantry=Math.max(0,economy.valley?.houses?.[home]?.store||0)*Math.min(1,family.length/occupants);
 const dwelling=buildings.find(b=>b.id===home);
 const rent=dwelling?.urban?Math.max(0,dwelling.urban.fee||0):0;
 const loan=Math.min(2,Math.max(0,p.loan?.left||0));
 return 1+Math.max(0,needed-pantry)*Math.max(0,quote(t,'food')||0)+rent+loan;
}
function canBudgetCar148(p,t,price){
 if(!p?.alive||!p.home||!t||p.age<30||p.car28||p.hunger||p.food<3||carHousehold148(p).some(q=>q.car28))return false;
 const available=p.money+Math.min(Math.max(0,p.finance?.deposit||0),Math.max(0,economy.bank?.money||0));
 const reserve=carEssentials148(p,t);
 if(typeof discretionaryCash148==='function'){
  const optional=discretionaryCash148(p);
  if(Number.isFinite(optional)&&optional+1e-8<price)return false;
 }
 return available+1e-8>=price+reserve;
}
function carNeed148(p,t,f,mode='passenger'){
 if(!f||f.tribe!==t?.id||p.finance?.job!==f.id)return false;
 const home=buildings.find(b=>b.id===p.home),records=Object.values(economy.transit10?.demand||{});
 if(!home||dist(home,f)<5)return false;
 const a=streetStop(home),b=streetStop(f);
 if(a==null||b==null||v10MotorPath(a,b,mode).length<4)return false;
 const days=new Set();
 for(const row of records){
  const from=row.b===b?row.a:row.a===b?row.b:null;
  if(row.town!==t.id||from==null||from!==a&&(!cells[from]||!transportLocalReachable(cells[a],cells[from],3)))continue;
  for(const o of row.records||[])if(o.person===p.id&&day-o.day<21&&o.day<=day)days.add(o.day);
 }
 return days.size>=2;
}
function privateCarBook148(){
 return world14().cars??={newPurchases:0,usedPurchases:0,purchaseMoney:0,movementDays:0,journeysStarted:0,workArrivals:0,homeArrivals:0,edges:0,runningMoney:0};
}
function recordPrivateCarPurchase148(p,kind,money){
 const b=privateCarBook148();
 if(kind==='new')b.newPurchases++;else b.usedPurchases++;
 b.purchaseMoney+=money;
}
function recordPrivateCarMotion148(plan,steps,money,done){
 if(steps<=0)return;
 const b=privateCarBook148();
 if(!plan.started148){plan.started148=true;b.journeysStarted++;}
 b.movementDays++;b.edges+=steps;b.runningMoney+=money;
 if(done){if(plan.home28)b.homeArrivals++;else b.workArrivals++;}
}
function privateCarSummary148(){
 const cars=economy.evo14?.cars||{};
 const owners=people.filter(p=>p.alive&&p.car28);
 const houses=new Set(people.filter(p=>p.alive&&p.age>=30&&p.home).map(carHouseholdKey148));
 const owningHouses=new Set(owners.map(carHouseholdKey148).filter(Boolean));
 return {cars:owners.length,eligibleHouseholds:houses.size,owningHouseholds:owningHouses.size,
  newPurchases:cars.newPurchases||0,usedPurchases:cars.usedPurchases||0,purchaseMoney:cars.purchaseMoney||0,
  journeysStarted:cars.journeysStarted||0,workArrivals:cars.workArrivals||0,homeArrivals:cars.homeArrivals||0,
  movementDays:cars.movementDays||0,edges:cars.edges||0,runningMoney:cars.runningMoney||0};
}

function carWorkshop28(p,t,f){
 if(!canBudgetCar148(p,t,6)||p.energy<.32||p.strikeUntil>=day||campaignAssignment(p)||!carNeed148(p,t,f))return null;
 const home=buildings.find(b=>b.id===p.home);
 const s=ensureStock(t);if(s.metal<.5)return null;
 const stop=streetStop(f),house=streetStop(home);if(stop==null||house==null||v10MotorPath(house,stop,'passenger').length<4)return null;
 const shops=economy.firms.filter(q=>q.tribe===t.id&&q.sector==='tools'&&q.inputs+p.wood>=2&&dist(q,p)<=16)
  .sort((a,b)=>Number(b.id===p.assembly28?.shop)-Number(a.id===p.assembly28?.shop)||dist(a,p)-dist(b,p));
 for(const shop of shops){
  const yard=freightTerminalChoices(transportTile(shop)).find(x=>civilFreightPlant(shop,x.key)&&curb12(x.key)>(streetDay12().park[x.key]?.length||0)&&v10MotorPath(x.key,house,'passenger').length);
  if(yard&&retailRoute(p,cells[yard.key]).length)return {shop,k:yard.key};
 }
 return null;
}
function assembleCar28(p,t,f){
 const offer=carWorkshop28(p,t,f);if(!offer)return;
 const {shop,k}=offer,c=cells[k];
 if(tileKey(p.x,p.y)!==k){moveToward(p,c.x,c.y,3,'walk');p.last='前往工坊装配通勤车';return;}
 if(p.assembly28?.shop!==shop.id||day-p.assembly28.day>20){
  p.assembly28={shop:shop.id,day};p.last='在工坊加工通勤车零件 · 1/2 班';return;
 }
 if(p.assembly28.day===day||!canBudgetCar148(p,t,6))return;
 liquidity(p,6);if(p.money<6)return;
 const wood=Math.max(0,2-p.wood),s=ensureStock(t);
 shop.inputs-=wood;p.wood-=2-wood;s.metal-=.5;
 moveCash(p,shop,4);moveCash(p,s,2);recordCash(p,-6,'购置通勤车');
 p.car28={at:k,built:day,shop:shop.id};delete p.assembly28;recordPrivateCarPurchase148(p,'new',6);
 park12(p,k);p.last='完成装配，私家车交付于工坊车场';
 worldTrace('交通',{subject:p.name,action:'购置通勤车',reason:'实际通勤、两班加工和现场交车',delta:{wood:2,metal:.5,money:6},links:{person:p.id,firm:shop.id,town:t.id}});
}
function personalVehicleChoices28(p,choices){
 if(!p.alive||p.transit10||lineageInTransit(p)||p.age<30||p.hunger||p.food<2||campaignAssignment(p))return;
 const t=tribeOf(p);if(!civilFreightTech(t))return;
 const f=business(p.finance?.job);
 if(!p.car28){
  if(!usedOffer14(p,t,f)&&carWorkshop28(p,t,f))choices.push({name:'置办通勤车',score:p.assembly28?10.6:7.8+p.ambition,reason:'有长途通勤记录，工坊可交车，支付六币',perform:()=>assembleCar28(p,t,f)});
  return;
 }
 const home=buildings.find(b=>b.id===p.home),at=cells[p.car28.at];
 if((p.car28.wear||0)>=180||!home||!at||p.money<.18||dist(at,home)<5||p.carPlan&&!p.carPlan.home28||p.carTripDay===day)return;
 const spot=p.carPlan?.end??parking12(p,home);
 if(spot==null||!v10MotorPath(p.car28.at,spot,'passenger').length)return;
 choices.push({name:'驾车返家',score:p.carPlan?10:5.2+3*(1-p.energy),reason:'取回停放的车，沿路返家休息',perform:()=>{
  if(v10TryCarCommute(p,home,spot,true)){
   if(p.carPlan||p.car28.at===spot)park12(p,spot);
   if(p.car28.at===spot){p.energy=clamp(p.energy+.35,0,1);p.last='驾车回家休息';}
  }
 }});
}
function mobilityPanel28(){
 const lines=Object.values(economy.transit10?.lines||{}).filter(l=>l.active!==false);
 const trucks=Object.values(transport.civilFreight?.vehicles||{});
 const count=mode=>lines.filter(l=>l.mode===mode).length,c=privateCarSummary148();
 return '<section class="wd12block"><h3>车辆与线路</h3><p>家庭私家车 '+c.cars+' 辆 · 有车 '+c.owningHouseholds+' / '+c.eligibleHouseholds+' 个有住址家庭 · 货车 '+trucks.length+' 辆 · 客车 '+count('bus')+' 辆 · 客运列车 '+count('train')+' 列 · 在途货列 '+transport.loads.filter(j=>j.mode==='train').length+' 列</p>'+
 activeTribes().map(t=>{
  const r=corridors28(t),jobs=commuters28(t),metal=t.stock?.metal||0;
  const shop=economy.firms.some(f=>f.tribe===t.id&&f.sector==='tools');
  const machine=civilFreightTech(t);
  const freight=!machine?'等待机械动力':!shop?'缺工具工坊':!r.length?'等待重复货运':!r.some(x=>civilFreightTrunk(x.path))?'需连续四段加固道路':metal<1?'待备金属':transport.civilFreight?.work?.[t.id]?'正在装配':'按运量、车场和工坊预算排产';
  const rail=!t.knowledge.includes('rail')?'待掌握铁路运输':t.route12?.cert210?'已现场铺设 '+t.route12.used+'/'+t.route12.need+' 格（未验收不称通车）':escapeHTML(t.railStatus210?.stage||'待近期实际签收、合法实名两端或现役干线');
  return '<p><b>'+escapeHTML(t.name)+'</b> · 货车 '+freight+' · 铁路 '+rail+'<br>重复货运走廊 '+r.length+' · 通勤走廊 '+jobs.length+' · 库存金属 '+metal.toFixed(1)+'</p>';
 }).join('')+'<p>本功能启用后实际成交：新车 '+c.newPurchases+'，二手 '+c.usedPurchases+'。已付费行驶 '+c.movementDays+' 车日，驶抵工作地 '+c.workArrivals+' 次，驶抵住处 '+c.homeArrivals+' 次。</p>'+
 '<small>保留三日口粮、租金与基本周转后才考虑有重复远途通勤的支付者；同住伴侣已有一车不再购买。新车支付 6 币、消耗 2 木材与 0.5 金属、真实两班现场装配。已有老车照常使用。</small></section>';
}

function cropCapacity28(h,m){
 const hands=m.filter(p=>p.age>=30&&p.health>=40&&!lineageInTransit(p)).length;
 const improved=h.land?.implement?.uses>0||m.some(p=>p.tools>=1);
 const area=h.land?.cropLand?18:12;
 return Math.min(area,Math.max(m.length*2,Math.min(m.length*4,hands*(improved?7:5))));
}
function demographicPanel28(){
 const c=familyReadinessTrace142(), n=c.needReasons;
 return `<p>适龄 ${people.filter(familyAge17).length} 人 · 未结伴 ${c.single} 人 · 可开始待产 ${c.ready} 对 · 已留床待产 ${c.waiting} 对 · 到期未出生 ${c.overdue} 对</p>
 <p>每对只计首个限制。新受孕年龄为显示年龄 ${civilParentAgeMin169()/2} 到 50 周岁（不超过 50 岁整）；已待产者不重新检查年龄。年龄不符 ${c.ageMismatch}，育儿间隔 ${c.interval}，未合住 ${c.separate}，满床 ${c.beds}，口粮、健康或外出限制 ${c.needs}，子女达上限 ${c.limit}。其中需求受阻：当餐或营养债 ${n.nutrition}，健康 ${n.health}，在途 ${n.travel}，执勤 ${n.duty}，家仓够但不可达 ${n.pantryAccess}，现有子女口粮 ${n.dependentMeals}，可用储粮不足 ${n.reserve}。</p>`+
 '<p>营养缺口超过两日口粮 '+people.filter(p=>debt28(p)>=2).length+' 人 · 其中儿童 '+people.filter(p=>p.age<30&&debt28(p)>=2).length+' 人</p>';
}

function workshopReserve28(f,t){
 if(!civilFreightTech(t)||f.sector!=='tools')return 0;
 const book=transport.civilFreight;
 if(book?.work?.[t.id]?.firm===f.id&&day-book.work[t.id].day<24)return 3;
 if(people.some(p=>p.alive&&!p.car28&&p.assembly28?.shop===f.id&&day-p.assembly28.day<10))return 2;
 if(!book||f.money<8||Object.values(book.vehicles).filter(v=>v.town===t.id).length>=2)return 0;
 for(const [key,rows] of Object.entries(book.demand)){
  const [town,site]=key.split(':').map(Number);
  if(town!==t.id||Object.values(book.vehicles).some(v=>v.home===site&&v.town===t.id))continue;
  const recent=rows.filter(x=>day-x.day<30);
  if(recent.length>=2&&totalOf(recent,x=>x.units)>=6&&truckYard28(f,site)!=null)return 3;
 }
 return 0;
}
