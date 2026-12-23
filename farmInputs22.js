'use strict';
// Fictional manufacturer ledger. Packaging and wages are operating costs,
// not a chemical formula; the product and its dose are game-only units.
function farmInputsBook22(){
 return economy.farmInputs22??={sites:{},carry:{},fields:{},made:0,sold:0,applied:0,wasted:0,packaging:0,wages:0,cash:0,events:[]};
}
function farmInputsCertified22(t){
 return ['chemistry','biology'].some(id=>{
  const k=technology.find(x=>x.id===id);
  return !!(k&&t?.knowledge.includes(k.id)&&certified(t,k));
 });
}
function farmInputsTrace22(action,p,reason,delta,links){
 const b=farmInputsBook22();
 b.events.unshift({day,action,person:p?.id??null,reason,delta,links});
 b.events.length=Math.min(80,b.events.length);
 worldTrace('农资',{subject:p?.name||'工坊农资',action,reason,delta,links});
}
function farmInputsPlot22(p){
 if(!p?.alive||p.health<=0||p.age<30||!p.home||lineageInTransit(p))return null;
 const h=economy.valley?.houses?.[p.home], home=buildings.find(b=>b.type==='house'&&b.id===p.home);
 if(!h||!home||!(h.crop>0)||calendarDay()>calendarEnd169(57))return null;
 const year=lifeBook().year;
 if(economy.farmInputs22?.fields[h.id]===year)return null;
 const site=farmHydrologySite(h,home),tile=site&&cellAt(site.x,site.y);
 if(!tile||tile.water||!['plain','hill','wetland'].includes(tile.terrain))return null;
 const q=ecoPlot(h,site,false);
 if(!q||q.moisture<.22||q.moisture>.92||q.capacity-q.soil<.08)return null;
 return {h,site,q,year};
}
function farmInputsDemand22(t){
 const found=new Set(Object.values(economy.farmInputs22?.carry||{}).map(c=>c.home));
 return livingMembers(t).filter(p=>p.money>=6&&p.food>=3&&!economy.farmInputs22?.carry[p.id]&&farmInputsPlot22(p))
  .sort((a,b)=>a.id-b.id).filter(p=>!found.has(p.home)&&(found.add(p.home),true));
}
function farmInputsSiteTown22(site,t){
 return site?.type==='workshop'&&cellTribe(cellAt(site.x,site.y))?.id===t?.id;
}
function farmInputsMake22(p,site){
 const t=tribeOf(p);
 if(!farmInputsCertified22(t)||!farmInputsSiteTown22(site,t)||!commuteOnSite(p,site)||p.age<30||p.hunger||p.food<3||p.energy<.4)return false;
 const b=farmInputsBook22(),prior=b.sites[site.id],stock=ensureStock(t);
 if((prior?.n||0)>=2||prior?.workDay===day||prior&&prior.town!==t.id||stock.wood<1||stock.money<1||
   !(farmInputsDemand22(t).some(q=>q.home!==p.home)||farmInputsExportDemand158(t,site)))return false;
 const shop=b.sites[site.id]??={site:site.id,town:t.id,n:0,workDay:-1};
 // One notional packaging unit debited from the real workshop supply stock;
 // one paid shift converts the operating allotment into a boxed game item.
 stock.wood--;stock.money--;p.money++;p.energy=Math.max(0,p.energy-.15);recordCash(p,1,'农资工班薪酬');
 shop.n++;shop.workDay=day;b.made++;b.packaging++;b.wages++;p.last='完成一班虚构农资包装';
 farmInputsTrace22('工坊出货',p,'已认证化学证据、实际到岗和国内外真实需求',{packaging:-1,treasury:-1,units:1},{site:site.id,town:t.id});
 return true;
}
function farmInputsBuy22(p,site){
 const t=tribeOf(p),b=economy.farmInputs22,shop=b?.sites[site.id],plot=farmInputsPlot22(p);
 if(!plot||!t||shop?.town!==t.id||!farmInputsSiteTown22(site,t)||!commuteOnSite(p,site)||!shop.n||b.carry[p.id]||p.money<6||p.food<3||
   farmInputsBooked158(p.home))return false;
 p.money-=4;ensureStock(t).money+=4;recordCash(p,-4,'购买工坊农资');
 shop.n--;b.sold++;b.cash+=4;b.carry[p.id]={home:p.home,x:plot.site.x,y:plot.site.y,bought:day,expires:day+18,town:t.id};
 p.last='取到一箱农资，准备运往自家耕地';
 farmInputsTrace22('实际售出',p,'买家到工坊取货，扣币并接手库存',{cash:4,units:1},{site:site.id,house:p.home,town:t.id});
 return true;
}
function farmInputsApply22(p){
 const b=economy.farmInputs22,c=b?.carry[p.id],plot=farmInputsPlot22(p);
 if(!c||c.expires<day||!plot||p.home!==c.home||p.x!==c.x||p.y!==c.y||plot.site.x!==c.x||plot.site.y!==c.y)return false;
 const before=plot.q.soil;
 plot.q.soil=Math.min(plot.q.capacity,before+.08);b.fields[p.home]=plot.year;b.applied++;delete b.carry[p.id];
 p.last='到田使用一箱适地农资';
 farmInputsTrace22('到田消耗',p,'原地块、在耕、湿度适宜且地力有缺口，全年只计一次',{stock:-1,soil:plot.q.soil-before},{house:p.home,town:c.town});
 return true;
}
function farmInputsChoices22(p,choices){
 const t=tribeOf(p);if(!t||p.age<30||p.hunger||p.food<3||p.energy<.35)return;
 const b=economy.farmInputs22,cert=farmInputsCertified22(t);if(!b&&!cert)return;
 const c=b?.carry[p.id],plot=farmInputsPlot22(p);
 if(c&&plot&&c.home===p.home&&plot.site.x===c.x&&plot.site.y===c.y){
  choices.push({name:'运送农资到田',score:10,reason:'自购存货须到合法原田才可使用',perform:()=>{
   if(p.x!==c.x||p.y!==c.y){moveToward(p,c.x,c.y,3,'walk');p.last='步行携农资前往耕地';return;}
   farmInputsApply22(p);
  }});return;
 }
 const sites=buildings.filter(s=>farmInputsSiteTown22(s,t)&&dist(p,s)<=14).sort((a,b)=>dist(p,a)-dist(p,b)||a.id-b.id);
 const vendor=plot&&!c&&p.money>=6&&sites.find(s=>b?.sites[s.id]?.town===t.id&&b.sites[s.id].n>0);
 if(vendor)choices.push({name:'购买工坊农资',score:8.8,reason:'田地有真实地力缺口，且家中有钱',perform:()=>{
  if(!commuteOnSite(p,vendor)){moveToward(p,vendor.x,vendor.y,3,'walk');p.last='去工坊查看农资';return;}
  farmInputsBuy22(p,vendor);
 }});
 if(plot&&!c&&!vendor&&((p.id+day)%4===0)){
  const offer=farmInputsOffer158(p,t);
  if(offer)choices.push({name:'订购境外农资',score:9.2,reason:'本地缺货，按现有家庭预算从可达境外工坊订货',perform:()=>farmInputsOrder158(p,offer.site)});
 }
 const maker=cert&&sites.find(s=>!b?.sites[s.id]||b.sites[s.id].town===t.id&&b.sites[s.id].n<2&&b.sites[s.id].workDay!==day);
 if(maker&&t.stock?.wood>=1&&t.stock?.money>=1&&(farmInputsDemand22(t).some(q=>q.home!==p.home)||farmInputsExportDemand158(t,maker)))
  choices.push({name:'工坊农资班',score:8.5,reason:'已认证且有农户需求，需按时到工坊',perform:()=>{
   if(!commuteOnSite(p,maker)){moveToward(p,maker.x,maker.y,3,'walk');p.last='走向农资工坊';return;}
   farmInputsMake22(p,maker);
  }});
}
function farmInputsClose22(){
 const b=economy.farmInputs22;if(!b)return;
 for(const [id,c] of Object.entries(b.carry))if(c.expires<day||!registry.get(+id)?.alive){
   delete b.carry[id];b.wasted++;
   farmInputsTrace22('农资退出可用库存',registry.get(+id),'运输超期或携带者离世',{units:-1},{house:c.home,town:c.town});
 }
 for(const [id,s] of Object.entries(b.sites))if(!buildings.some(q=>q.id===+id&&farmInputsSiteTown22(q,{id:s.town}))){
   delete b.sites[id];b.wasted+=s.n;
   if(s.n)farmInputsTrace22('工坊库存封存',null,'原工坊不再营业或所有权变化',{units:-s.n},{site:s.site,town:s.town});
 }
}
function farmInputsSummary22(){
 const b=economy.farmInputs22;
 return {made:b?.made||0,sold:b?.sold||0,applied:b?.applied||0,wasted:b?.wasted||0,
  warehouse:Object.values(b?.sites||{}).reduce((n,s)=>n+s.n,0),transit:Object.keys(b?.carry||{}).length,
  packaging:b?.packaging||0,wages:b?.wages||0,cash:b?.cash||0,import158:farmInputsTradeSummary158()};
}


/* One boxed, game-only fertilizer input per checked farm and paid shipment. */
const FARM_IMPORT158 = Object.freeze({price:6, seller:5.7, duty:.3, range:24, legs:32, timeout:22});
function farmInputsTradeBook158() {
 const b=farmInputsBook22();
 return b.import158??={orders:0,received:0,failed:0,paid:0,sellerRevenue:0,duty:0,refunded:0,unclaimed:0,towns:{},recent:[]};
}
function farmInputsTradeTown158(b,id) {
 return b.towns[id]??={received:0,exported:0,paid:0,duty:0,revenue:0};
}
function farmInputsTradeLog158(b,o,status,why='') {
 b.recent.unshift({id:o.id,day,from:o.fromTown,to:o.toTown,site:o.vendor,home:o.home,status,why,cost:o.price});
 b.recent.length=Math.min(24,b.recent.length);
}
function farmInputsTradeAllowed158(a,b) {
 return Number.isInteger(a)&&Number.isInteger(b)&&a!==b&&allowedTrade14(a,b)&&relationOf(a,b).state!=='敌对';
}
function farmInputsTradePath158(source,home,fromTown,toTown) {
 if(!source||!home||dist(source,home)>FARM_IMPORT158.range||!farmInputsTradeAllowed158(fromTown,toTown))return null;
 const path=retailRoute(source,home);
 return path.length>=2&&path.length<=FARM_IMPORT158.legs&&farmInputsRecordedPath158(path,fromTown,toTown)?path:null;
}
function farmInputsRecordedPath158(path,fromTown,toTown) {
 if(!Array.isArray(path)||path.length<2||!farmInputsTradeAllowed158(fromTown,toTown))return false;
 return path.every((k,i)=>{
  const c=cells[k];if(!c||c.water)return false;
  const t=cellTribe(c);
  if(t&&t.id!==fromTown&&t.id!==toTown&&(!farmInputsTradeAllowed158(fromTown,t.id)||!farmInputsTradeAllowed158(toTown,t.id)))return false;
  return !i||shipCanStep(path[i-1],k,'walk',path[0],path.at(-1));
 });
}
function farmInputsBooked158(h) {
 const b=economy.farmInputs22;
 return Object.values(b?.carry||{}).some(c=>c.home===h)||lifeBook().orders.some(o=>o.farmImport158&&o.home===h);
}
function farmInputsCanOrder158(p,t) {
 return !!(t&&p?.alive&&!p.hunger&&p.food>=3&&!lineageInTransit(p)&&!farmInputsBooked158(p.home)&&
  farmInputsPlot22(p)&&discretionaryCash148(p)>=FARM_IMPORT158.price);
}
function farmInputsOffer158(p,t) {
 if(!farmInputsCanOrder158(p,t)||!economy.farmInputs22?.sites)return null;
 const home=buildings.find(x=>x.id===p.home&&x.type==='house');
 if(!home)return null;
 const offers=Object.values(economy.farmInputs22.sites).filter(s=>s.n>0&&s.town!==t.id&&farmInputsTradeAllowed158(s.town,t.id))
  .map(s=>({shop:s,site:buildings.find(b=>b.id===s.site&&farmInputsSiteTown22(b,{id:s.town}))}))
  .filter(x=>x.site&&dist(x.site,home)<=FARM_IMPORT158.range)
  .sort((a,b)=>dist(a.site,home)-dist(b.site,home)||a.site.id-b.site.id);
 for(const x of offers.slice(0,6)) {
  const path=farmInputsTradePath158(x.site,home,x.shop.town,t.id);
  if(path)return {site:x.site,path};
   if(typeof tradeRoadSignal158==='function'&&!retailRoute(x.site,home).length)tradeRoadSignal158(x.shop.town,t.id,x.site,home,'进口农资');
 }
 return null;
}
function farmInputsExportDemand158(t,site) {
 if(!site||!farmInputsSiteTown22(site,t))return false;
 return activeTribes().filter(q=>q.id!==t.id&&farmInputsTradeAllowed158(t.id,q.id)&&dist(q,site)<=FARM_IMPORT158.range+10).some(q=>
   farmInputsDemand22(q).filter(p=>farmInputsCanOrder158(p,q)).slice(0,5).some(p=>
    farmInputsTradePath158(site,buildings.find(b=>b.id===p.home&&b.type==='house'),t.id,q.id)));
}
function farmInputsOrder158(p,site) {
 const t=tribeOf(p),b=economy.farmInputs22,shop=b?.sites?.[site?.id];
 const home=buildings.find(x=>x.id===p.home&&x.type==='house');
 if(!shop||shop.n<1||!farmInputsSiteTown22(site,{id:shop.town})||!farmInputsCanOrder158(p,t))return false;
 const path=farmInputsTradePath158(site,home,shop.town,t.id);
 if(!path||p.money<FARM_IMPORT158.price)return false;
 const v=lifeBook(),o={id:++v.serial,who:p.id,home:p.home,key:'farmInput158',n:1,farmImport158:true,vendor:site.id,
  fromTown:shop.town,toTown:t.id,path,from:tribes.find(x=>x.id===shop.town)?.name||'外地农资工坊',
  depart:day,eta:day+Math.ceil((path.length-1)/7),until:day+FARM_IMPORT158.timeout,price:FARM_IMPORT158.price,money:0};
 const paid=moveCash(p,o,o.price);if(paid!==o.price){moveCash(o,p,paid);return false;}
 recordCash(p,-paid,'预留进口农资货款（未结算）');shop.n--;v.orders.push(o);
 const stats=farmInputsTradeBook158();stats.orders++;farmInputsTradeLog158(stats,o,'在途');
 farmInputsTrace22('境外农资订货',p,'实际锁定商家库存和家户货款，签收前不计收入或使用',{escrow:paid,units:1},{site:site.id,house:o.home,town:t.id});
 return true;
}
function farmInputsImportCancel158(o,why) {
 if(o.closed)return false;
 o.closed=true;
 const b=farmInputsBook22(),stats=farmInputsTradeBook158(),buyer=registry.get(o.who);
 const p=buyer?.alive?buyer:parcelHeir141(buyer);
 const held=Math.max(0,o.money||0);
 if(held&&p?.alive){const back=moveCash(o,p,held);stats.refunded+=back;recordCash(p,back,'取消进口农资退回货款');}
 else if(held){stats.unclaimed+=held;o.money=0;}
 const leg=o.voyage?.leg||0,shop=b.sites[o.vendor],site=buildings.find(x=>x.id===o.vendor);
 if(leg===0&&shop?.town===o.fromTown&&farmInputsSiteTown22(site,{id:o.fromTown}))shop.n++;
 else stranded12('进口农资',1,o.path?.[leg]??o.path?.[0],o.fromTown,why);
 stats.failed++;farmInputsTradeLog158(stats,o,'终止',why);
 farmInputsTrace22('跨境农资订单终止',p,why,{refund:held,units:1},{site:o.vendor,house:o.home,town:o.toTown});
 return false;
}
function farmInputsImportAdvance158(o) {
 if(o.closed)return false;
 const p=registry.get(o.who),home=buildings.find(x=>x.id===o.home&&x.type==='house');
 const seller=tribes.find(t=>t.id===o.fromTown),buyer=tribes.find(t=>t.id===o.toTown);
 if(day>o.until||!p?.alive||!home||p.home!==o.home||p.tribeId!==o.toTown||
   !seller||!buyer||!livingMembers(seller).length||!farmInputsRecordedPath158(o.path,o.fromTown,o.toTown))
  return farmInputsImportCancel158(o,'商路、收货地址或期限失效；未计成交');
 if(!shipProgress(o,'walk'))return true;
 const b=farmInputsBook22(),stats=farmInputsTradeBook158(),plot=farmInputsPlot22(p);
 if(!plot||b.carry[p.id]||o.money!==o.price||o.path.at(-1)!==tileKey(home.x,home.y))
  return farmInputsImportCancel158(o,'到期地块已不具备施用资格或原地点无人签收');
 const vendor=moveCash(o,ensureStock(seller),FARM_IMPORT158.seller);
 const duty=moveCash(o,ensureStock(buyer),o.money);
 b.carry[p.id]={home:p.home,x:plot.site.x,y:plot.site.y,bought:day,expires:day+18,town:buyer.id,importedFrom158:seller.id};
 b.sold++;b.cash+=vendor+duty;o.closed=true;
 stats.received++;stats.paid+=vendor+duty;stats.sellerRevenue+=vendor;stats.duty+=duty;
 const x=farmInputsTradeTown158(stats,seller.id),y=farmInputsTradeTown158(stats,buyer.id);
 x.exported++;x.revenue+=vendor;y.received++;y.paid+=vendor+duty;y.duty+=duty;
 farmInputsTradeLog158(stats,o,'已入户');
 farmInputsTrace22('进口农资签收',p,'原家户签收后才支付外销收入与进口税；仍须实际运到田地',{units:1,sellerRevenue:vendor,duty},{site:o.vendor,house:o.home,town:buyer.id});
 return false;
}
function farmInputsTradeSummary158() {
 const b=economy.farmInputs22?.import158,v=economy.valley?.orders||[];
 const active=v.filter(o=>o.farmImport158&&!o.closed);
 return {orders:b?.orders||0,received:b?.received||0,failed:b?.failed||0,inTransit:active.length,
  escrow:active.reduce((s,o)=>s+o.money,0),sellerRevenue:b?.sellerRevenue||0,duty:b?.duty||0,refunded:b?.refunded||0,
  unclaimed:b?.unclaimed||0,towns:b?.towns||{},recent:b?.recent||[]};
}

// Government procurement of existing civilian metal stock via a physical trade parcel.
const CIVIL_METAL_IMPORT158=Object.freeze({lot:.75,price:.75,publicCashFloor:.18,minSellerMetal:3,range:40,legs:56,timeout:20});
function civilMetalActive158(t){
 return economy.valley?.orders?.find(o=>o.civilMetal158&&!o.closed&&o.toTown===t.id);
}
function civilMetalSource158(t){
 const c=cellAt(t.x,t.y);
 const sites=buildings.filter(x=>['market','workshop'].includes(x.type)&&cellTribe(cellAt(x.x,x.y))?.id===t.id);
 if(c&&!c.water&&cellTribe(c)?.id===t.id)sites.push({id:'public:'+t.id,type:'publicStore',x:c.x,y:c.y});
 return sites;
}
function civilMetalSellerReserve158(t){
 const need=civilPowerDemand22(t);
 return Math.max(CIVIL_METAL_IMPORT158.minSellerMetal,vehicleMetal28(t)+(need&&need!=='vehicle28'?materialNeed28(t,need):0));
}
function civilMetalTally158(t){
 return t.civilMetalTrade158??={ordered:0,received:0,failed:0,exported:0,spent:0,earned:0,refunded:0};
}
function civilMetalTry158(t){
 const rules=CIVIL_METAL_IMPORT158,law=civilPowerDemand22(t),s=ensureStock(t),b=t.civilPower22;
 if(!law||law==='vehicle28'||(s.metal||0)>=materialNeed28(t,law)||civilMetalActive158(t)||b?.job?.load>0||
    day-(t.civilMetalTrade158?.lastFailed??-99)<3)return false;
 const sites=civilPowerDeliverySites141(t,law).filter(x=>x.type==='academy');
 if(!sites.length)return false;
 // Prefer a surveyed, still usable mine with a route to the actual delivery site.
 const local=Object.entries(b?.surveys||{}).some(([key,r])=>r.ore&&civilPowerSource22(t,cells[+key])&&sites.some(x=>civilPowerRoute22(cells[+key],x)));
 if(local){civilMetalTally158(t).status='优先使用已勘明且可达的本地矿点';return false;}
 const lot=Math.min(rules.lot,materialNeed28(t,law));
 const price=Math.round(lot*10000)/10000;
 if((s.money||0)<price+rules.publicCashFloor){
  civilMetalTally158(t).status='缺料且无可用矿点；国库扣除最低留存后不足以订购';return false;
 }
 const offers=activeTribes().filter(q=>q.id!==t.id&&dist(t,q)<=rules.range+12&&
  researchLot162(q,law)&&farmInputsTradeAllowed158(q.id,t.id))
  .flatMap(q=>civilMetalSource158(q).flatMap(from=>sites.map(to=>({q,from,to,d:dist(from,to)}))))
  .filter(x=>x.d<=rules.range).sort((a,b)=>a.d-b.d||a.q.id-b.q.id);
 for(const {q,from,to} of offers.slice(0,18)){
  const path=retailRoute(from,to);
  if(path.length>rules.legs||!farmInputsRecordedPath158(path,q.id,t.id)){
   if((!path.length||path.length>rules.legs)&&typeof tradeRoadSignal158==='function')tradeRoadSignal158(q,t,from,to,'实验金属');
   continue;
  }
  const seller=ensureStock(q),v=lifeBook(),o={id:++v.serial,key:'民用金属',n:lot,civilMetal158:true,
   toTown:t.id,fromTown:q.id,from:q.name,source:from.id,destination:to.id,need:law,path,depart:day,
   eta:day+Math.ceil((path.length-1)/7),until:day+rules.timeout,price,money:0};
  const held=moveCash(s,o,o.price);
  if(held!==o.price){moveCash(o,s,held);return false;}
  seller.metal-=o.n;v.orders.push(o);fiscalNote161(t,'实验金属托管',-held);
  const a=civilMetalTally158(t);a.ordered++;a.lastOrder=o.id;a.status='民用进口金属在途，货款托管';
  worldTrace('政府',{subject:t.name,action:'公费进口民用金属下单',reason:'本地无可用勘明矿点，向有余量的合法邻国采购；实物到书院才入库，签收才付款。',
   delta:{metal:o.n,escrow:held},links:{town:t.id,order:o.id,site:to.id}});
  return true;
 }
 civilMetalTally158(t).status='缺料且无可用矿点；未找到有余料且商路可达的出口国';
 return false;
}
function civilMetalCancel158(o,buyer,seller,why){
 o.closed=true;
 const held=o.money||0,cargoAt=o.path?.[o.voyage?.leg||0],s=buyer&&civilMetalTally158(buyer);
 if(s){s.failed++;s.lastFailed=day;s.status=why;}
 if(buyer&&held){moveCash(o,ensureStock(buyer),held);fiscalNote161(buyer,'实验金属退款',held);s.refunded+=held;}
 if(seller&&!(o.voyage?.leg>0)&&civilMetalSource158(seller).some(x=>x.id===o.source&&tileKey(x.x,x.y)===cargoAt))
  ensureStock(seller).metal+=o.n;
 else stranded12(o.key,o.n,cargoAt,o.fromTown,why);
 worldTrace('政府',{subject:buyer?.name||'原采购国',action:'民用金属进口终止',reason:why,
  delta:{refund:buyer?held:0,metal:o.n},links:{town:o.toTown,order:o.id,site:cargoAt}});
 return false;
}
function civilMetalAdvance158(o){
 if(o.closed)return false;
 const buyer=tribes.find(t=>t.id===o.toTown),seller=tribes.find(t=>t.id===o.fromTown);
 const site=buyer&&civilPowerDeliverySites141(buyer,o.need).find(x=>x.id===o.destination&&x.type==='academy');
 const sourceIntact=(o.voyage?.leg||0)>0||seller&&civilMetalSource158(seller).some(x=>x.id===o.source&&tileKey(x.x,x.y)===o.path?.[0]);
 if(day>o.until||!buyer||!seller||!sourceIntact||!livingMembers(buyer).length||!livingMembers(seller).length||
    !site||tileKey(site.x,site.y)!==o.path?.at(-1)||o.money!==o.price||!farmInputsRecordedPath158(o.path,seller.id,buyer.id))
  return civilMetalCancel158(o,buyer,seller,'商路、收料点或期限失效，未结算；途中货物原地保管');
 if(!shipProgress(o,'walk'))return true;
 const dest=ensureStock(buyer),pay=moveCash(o,ensureStock(seller),o.price),a=civilMetalTally158(buyer),b=civilMetalTally158(seller);
 dest.metal=(dest.metal||0)+o.n;o.closed=true;fiscalNote161(seller,'实验金属出口',pay);
 a.received++;a.spent+=pay;a.status='境外实物金属已入库，等待现场复测';b.exported++;b.earned+=pay;
 worldTrace('科研',{subject:buyer.name,action:'书院签收境外民用金属',reason:'已验收实物、结算出口货款；不自动解锁科学原理。',
  delta:{metal:o.n,money:pay},links:{town:buyer.id,order:o.id,site:site.id}});
 return false;
}

