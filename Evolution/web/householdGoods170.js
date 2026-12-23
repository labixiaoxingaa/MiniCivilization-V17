
'use strict';
const HOUSE_GOODS170=Object.freeze({
 clothing:Object.freeze({name:'衣物',input:'丝织物',kind:'silk',amount:1,price:9,days:150,gate:'craft'}),
 cleaning:Object.freeze({name:'清洁刷具',input:'木料',kind:'wood',amount:1,price:4.7,days:45,gate:'craft'}),
 writing:Object.freeze({name:'木制书写用具',input:'木料',kind:'wood',amount:1,price:4.9,days:75,gate:'education'})
});
const HOUSE_GOODS_KEYS170=Object.keys(HOUSE_GOODS170);
let houseGoodsIndex170=null;
function householdGoodsBook170(){return economy.householdGoods170??={workshops:{},carry:{},homes:{},events:[],totals:{}};}
function householdGoodsTally170(b,k){return b.totals[k]??={raw:0,rawPaid:0,made:0,wages:0,arrived:0,sold:0,revenue:0,tax:0,used:0,missing:0};}
function houseGoodsSite170(t,b,type){
 return !!t&&!!b&&b.type===type&&cellAt(b.x,b.y)?.building===b.id&&cellTribe(cellAt(b.x,b.y))?.id===t.id;
}
function householdGoodsCanAct170(p){
 return !!p?.alive&&!p.hunger&&p.food>=2&&p.energy>=.24&&p.health>=45&&
   !p.transit10&&!p.urbanMove&&!lineageInTransit(p)&&!campaignAssignment(p)&&!publicDutyOf156(p);
}
function householdGoodsAt170(p,site){
 if(commuteOnSite(p,site))return true;
 if(!retailRoute(p,site).length)return false;
 moveToward(p,site.x,site.y,3,'walk');
 return commuteOnSite(p,site);
}
function householdGoodsTrace170(b,t,k,kind,links,delta={}){
 b.events.unshift({day,town:t.id,key:k,kind,...links,...delta});b.events.length=Math.min(72,b.events.length);
}
function houseGoodsOrder170(b,f,t,site,market){
 let row=b.workshops[f.id];
 if(row&&(row.site!==site.id||row.market!==market.id||row.town!==t.id)&&!Object.keys(row.jobs).length&&!Object.values(row.goods).some(n=>n>0)){
  delete b.workshops[f.id];row=null;
 }
 return row||(b.workshops[f.id]={firm:f.id,town:t.id,site:site.id,market:market.id,
  jobs:{},goods:{},status:{},cash:0});
}
function houseGoodsCanHire170(f,p){
 return !!f&&p.age>=36&&(f.owner===p.id||finance(p).job===f.id)&&p.tribeId===f.tribe&&householdGoodsCanAct170(p);
}
function houseGoodsReserve170(f){return Math.max(3,(f.wage||1)*2);}
function houseGoodsWage170(f){return Math.max(.8,Math.min(1.5,Number(f.wage)||1));}
function houseGoodsGate170(t,k){return !!HOUSE_GOODS170[k]&&t?.knowledge.includes('trade')&&t.knowledge.includes(HOUSE_GOODS170[k].gate);}
function houseGoodsSupplier170(t,f,k,at){
 const g=HOUSE_GOODS170[k];
 if(g.kind==='silk'){
  const rows=Object.values(economy.silk157?.cases||{}).filter(j=>j.town===t.id&&j.phase==='listed'&&j.worked!==day&&j.owner!==f.owner&&registry.get(j.owner)?.alive)
   .map(j=>({j,site:buildings.find(b=>b.id===j.market)})).filter(x=>houseGoodsSite170(t,x.site,'market')&&dist(at,x.site)<=18)
   .sort((a,b)=>dist(at,a.site)-dist(at,b.site)||a.j.owner-b.j.owner);
  return rows.length?{site:rows[0].site,id:rows[0].j.owner,kind:'silk',price:silkRules157.price,lot:rows[0].j}:null;
 }
 return economy.firms.filter(s=>s!==f&&s.sector==='wood'&&s.tribe===t.id&&s.stock>=6&&dist(at,s)<=18&&cellTribe(cellAt(s.x,s.y))?.id===t.id)
  .sort((a,b)=>dist(at,a)-dist(at,b)||a.id-b.id).map(s=>({site:s,id:s.id,kind:'wood',price:Math.max(.8,Math.round(100*quote(t,'wood'))/100)}))[0]||null;
}
function houseGoodsPicked170(p,t,f,s,k,order){
 const b=householdGoodsBook170(),g=HOUSE_GOODS170[k],count=householdGoodsTally170(b,k);
 if(!g||!houseGoodsCanHire170(f,p)||p.houseGoodsWork170===day||s.jobs[k]||!houseGoodsGate170(t,k))return false;
 const market=buildings.find(x=>x.id===s.market),work=buildings.find(x=>x.id===s.site);
 if(!houseGoodsSite170(t,market,'market')||!houseGoodsSite170(t,work,'workshop')){s.status[k]='缺有效工坊或市场';return false;}
 if(!order){s.status[k]='本地无可采购的'+g.input;return false;}
 const {site,id,price,kind,lot}=order;
 if(!commuteOnSite(p,site)||(!commuteOnSite(p,work)&&!retailRoute(p,work).length)){s.status[k]='原料或返工坊路径未连通';return false;}
 if(f.money+1e-8<houseGoodsReserve170(f)+price+houseGoodsWage170(f)){s.status[k]='工坊扣除工资储备后缺采购资金';return false;}
 if(kind==='silk'){
  const buyer=registry.get(id);
  if(economy.silk157?.cases?.[id]!==lot||lot.phase!=='listed'||lot.market!==site.id||lot.worked===day||
    !houseGoodsSite170(t,site,'market')||buyer?.id===p.id||!buyer?.alive)return false;
  const levy=Math.round(price*silkRules157.taxRate*100)/100;
  const pay=moveCash(f,buyer,price-levy),tax=moveCash(f,ensureStock(t),levy);
  fiscalNote161(t,'丝织物工坊采购税',tax);recordCash(buyer,pay,'工坊采购实付丝织物货款');
  const counts=silkCounts157(t);counts.sold++;counts.revenue+=pay;counts.tax+=tax;
  buyer.silkNext157=day+18;delete economy.silk157.cases[id];
 }else{
  const vendor=business(id);
  if(vendor!==site||vendor.tribe!==t.id||vendor.sector!=='wood'||vendor.stock<6||!commuteOnSite(p,vendor))return false;
  const paid=moveCash(f,vendor,price);vendor.stock-=g.amount;vendor.sales=(vendor.sales||0)+paid;
 }
 f.cost=(f.cost||0)+price;trades++;
 s.jobs[k]={worker:p.id,phase:'rawRoad',raw:g.amount,paid:price,supplier:id,supplierType:kind,started:day,until:day+30};
 count.raw+=g.amount;count.rawPaid+=price;p.houseGoodsWork170=day;
 s.status[k]='已实付原料，工人持货返回工坊';p.last=s.status[k];
 householdGoodsTrace170(b,t,k,'原料实购',{firm:f.id,worker:p.id,supplier:id,supplierType:kind},{quantity:g.amount,cash:price});
 return true;
}
function houseGoodsProcess170(p,t,f,s,k){
 const b=householdGoodsBook170(),g=HOUSE_GOODS170[k],j=s.jobs[k],count=householdGoodsTally170(b,k);
 if(!g||!j||j.worker!==p.id||p.houseGoodsWork170===day||!houseGoodsCanHire170(f,p)||j.until<day)return false;
 const work=buildings.find(q=>q.id===s.site),market=buildings.find(q=>q.id===s.market);
 if(!houseGoodsSite170(t,work,'workshop')||!houseGoodsSite170(t,market,'market')){s.status[k]='工坊或市场失效，保留实际在途记录';return false;}
 if(j.phase==='rawRoad'){
  if(!householdGoodsAt170(p,work)){s.status[k]='原料返程中或道路不通';return false;}
  j.phase='ready';s.status[k]='原料已到工坊，待实做';p.last=s.status[k];
  householdGoodsTrace170(b,t,k,'原料实到工坊',{firm:f.id,worker:p.id},{quantity:j.raw});
 }else if(j.phase==='ready'){
  if(!householdGoodsAt170(p,work))return false;
  const wage=houseGoodsWage170(f);
  if(f.money+1e-8<houseGoodsReserve170(f)+wage){s.status[k]='原料已到但缺班薪';return false;}
  const paid=moveCash(f,p,wage);f.cost=(f.cost||0)+paid;recordCash(p,paid,'生活用品实际工班');
  const account=finance(p);account.earned=(account.earned||0)+paid;account.paid=(account.paid||0)+paid;
  p.energy=Math.max(0,p.energy-.08);j.raw=0;j.finished=1;j.phase='finishedRoad';count.made++;count.wages+=paid;
  s.status[k]='工坊制成，正在备运市场';p.last=s.status[k];
  householdGoodsTrace170(b,t,k,'实耗原料并领工薪',{firm:f.id,worker:p.id},{quantity:1,cash:paid});
 }else if(j.phase==='finishedRoad'){
  if(!householdGoodsAt170(p,market)){s.status[k]='成品在途或市场道路不通';return false;}
  s.goods[k]=(s.goods[k]||0)+j.finished;count.arrived+=j.finished;delete s.jobs[k];s.status[k]='实物入市，待居民购买';p.last=s.status[k];
  if(houseGoodsRetailCurrent170(houseGoodsRetailFrame170,b))houseGoodsRetailPut170(houseGoodsRetailFrame170,t,b,s,f,market);
  householdGoodsTrace170(b,t,k,'成品实到市场',{firm:f.id,worker:p.id,market:s.market},{quantity:1});
 }else return false;
 p.houseGoodsWork170=day;return true;
}
function houseGoodsFamily170(p){
 return lifeBudgetRefs148().families.get(lifeFamilyKey148(p))||[p];
}
function houseGoodsWant170(p,k,b= economy.householdGoods170){
 const g=HOUSE_GOODS170[k],f=lifeFamilyKey148(p),h=b?.homes?.[f]?.[k];
 if(!g||!p.home||p.age<36||p.loan?.late||h?.until>=day||
    Object.values(b?.carry||{}).some(x=>x.family===f&&x.key===k))return false;
 if(k==='writing'&&!houseGoodsFamily170(p).some(q=>q.alive&&q.age>=12&&q.age<=36)&&p.curiosity<.62)return false;
 return discretionaryCash148(p)>=g.price;
}
function houseGoodsPurchase170(p,t,f,s,k,market){
 const g=HOUSE_GOODS170[k],b=economy.householdGoods170,c=b&&householdGoodsTally170(b,k);
 if(!c||!g||p.houseGoodsWork170===day||!householdGoodsCanAct170(p)||!houseGoodsWant170(p,k,b)||
    !f||t.id!==f.tribe||f.owner===p.id||finance(p).job===f.id||b.carry[p.id]||market?.id!==s.market||
    business(s.firm)!==f||!houseGoodsShelfLive170(t,b,s,f,market)||!commuteOnSite(p,market)||!(s.goods[k]>0))return false;
 const home=buildings.find(q=>q.id===p.home&&q.type==='house');
 if(!home||!retailRoute(p,home).length&&!commuteOnSite(p,home))return false;
 const tax=Math.round(g.price*3)/100,pay=moveCash(p,f,g.price-tax),duty=moveCash(p,ensureStock(t),tax);
 recordCash(p,-pay-duty,'现场购买'+g.name);f.sales=(f.sales||0)+pay;fiscalNote161(t,'生活用品市场税',duty);
 s.goods[k]--;s.cash+=pay;trades++;c.sold++;c.revenue+=pay;c.tax+=duty;
 b.carry[p.id]={person:p.id,town:t.id,family:lifeFamilyKey148(p),home:p.home,key:k,bought:day,until:day+30};
 p.houseGoodsWork170=day;p.last='现场购买'+g.name+'，带回居所才使用';
 householdGoodsTrace170(b,t,k,'家庭市场实购',{firm:f.id,buyer:p.id,market:market.id},{quantity:1,cash:pay,tax:duty});return true;
}
function houseGoodsHome170(p,t,j){
 const g=HOUSE_GOODS170[j.key],b=economy.householdGoods170;
 if(!g||!t||t.id!==j.town||p.houseGoodsWork170===day||p.home!==j.home||lifeFamilyKey148(p)!==j.family||!householdGoodsCanAct170(p)||
    b?.carry[p.id]!==j||j.until<day)return false;
 const h=buildings.find(x=>x.id===j.home&&x.type==='house');
 if(!h||!householdGoodsAt170(p,h))return false;
 const row=b.homes[j.family]??={};row[j.key]={name:g.name,home:j.home,town:t.id,since:day,until:day+g.days,buyer:p.id};
 delete b.carry[p.id];householdGoodsTally170(b,j.key).used++;p.houseGoodsWork170=day;
 p.last='在家首次使用'+g.name;
 householdGoodsTrace170(b,t,j.key,'到家实际使用',{buyer:p.id,home:j.home},{quantity:1});return true;
}
function householdGoodsBenefits170(p){
 const h=economy.householdGoods170?.homes?.[lifeFamilyKey148(p)]||{};
 return {warm:h.clothing?.until>=day,clean:h.cleaning?.until>=day,writing:h.writing?.until>=day};
}
function householdGoodsUse170(p){
 if(!p?.alive||p.hunger||p.health<45||!p.home||p.houseGoodsUseDay170===day||!economy.householdGoods170)return;
 const goods=householdGoodsBenefits170(p);
 if(!goods.warm&&!goods.clean&&!goods.writing)return;
 const h=buildings.find(q=>q.id===p.home&&q.type==='house');
 if(!h||!commuteOnSite(p,h))return;
 p.houseGoodsUseDay170=day;
 // Small, differentiated household effects; no automatic attendance or qualifications.
 if(goods.warm&&calendarSeason169()===3)p.energy=Math.min(1,p.energy+.025);
 if(goods.clean)p.mood=Math.min(1,p.mood+.012);
 if(goods.writing&&p.age>=12&&p.age<=36&&day%4===p.id%4)p.skill=Math.min(Math.max(2,p.skill),p.skill+.025);
}
function houseGoodsTown170(t){
 if(houseGoodsIndex170?.world!==economy||houseGoodsIndex170.day!==day)houseGoodsIndex170={world:economy,day,towns:new Map()};
 const m=houseGoodsIndex170.towns;if(!t||!t.knowledge.includes('trade'))return null;if(m.has(t.id))return m.get(t.id);
 const firms=economy.firms.filter(f=>f.tribe===t.id&&f.sector==='tools'&&f.money>3);
 if(!firms.length&&!economy.householdGoods170){m.set(t.id,null);return null;}
 const work=buildings.filter(s=>houseGoodsSite170(t,s,'workshop')),markets=buildings.filter(s=>houseGoodsSite170(t,s,'market'));
 const sources=firms.flatMap(f=>{const site=work.find(w=>cellAt(f.x,f.y)?.building===w.id);if(!site)return [];
  const market=markets.filter(m=>dist(site,m)<=18).sort((a,b)=>dist(site,a)-dist(site,b)||a.id-b.id)[0];return market?[{f,site,market}]:[];
 });
 const row={sources,markets,demand:HOUSE_GOODS_KEYS170.filter(k=>houseGoodsGate170(t,k)&&people.some(q=>q.tribeId===t.id&&q.age>=36&&q.money>=HOUSE_GOODS170[k].price+3&&houseGoodsWant170(q,k)))};
 m.set(t.id,row);return row;
}

let houseGoodsRetailFrame170=null;
function houseGoodsShelfLive170(t,b,s,f,market){
 return !!t&&!!s&&b?.workshops?.[s.firm]===s&&s.town===t.id&&f?.id===s.firm&&f.tribe===t.id&&f.sector==='tools'&&
  registry.get(f.owner)?.alive&&market?.id===s.market&&houseGoodsSite170(t,market,'market');
}
function houseGoodsRetailPut170(index,t,b,s,f,market){
 if(!HOUSE_GOODS_KEYS170.some(k=>s?.goods?.[k]>0)||!houseGoodsShelfLive170(t,b,s,f,market))return;
 let rows=index.towns.get(t.id);if(!rows){rows=new Map();index.towns.set(t.id,rows);}
 let shop=rows.get(market.id);if(!shop){shop={market,rows:new Map()};rows.set(market.id,shop);}
 shop.rows.set(f.id,{s,f});
}
function houseGoodsRetailCurrent170(a,b){
 return !!a&&a.book===b&&a.world===economy&&a.day===day&&a.firms===economy.firms&&a.n===economy.firms.length&&
  a.buildings===buildings&&a.built===cityRevision&&a.nb===buildings.length;
}
function houseGoodsRetailIndex170(b){
 const old=houseGoodsRetailFrame170;
 if(houseGoodsRetailCurrent170(old,b))return old;
 const a={book:b,world:economy,day,firms:economy.firms,n:economy.firms.length,buildings,built:cityRevision,nb:buildings.length,towns:new Map()};
 // Only one real shelf index; historical workshop rows never spend a shopper's route budget.
 const fs=new Map(economy.firms.map(f=>[f.id,f])),towns=new Map(tribes.map(t=>[t.id,t])),sites=new Map(buildings.map(s=>[s.id,s]));
 for(const s of Object.values(b.workshops)){
  const f=fs.get(s.firm);if(!f)continue;
  houseGoodsRetailPut170(a,towns.get(s.town),b,s,f,sites.get(s.market));
 }
 houseGoodsRetailFrame170=a;return a;
}
function houseGoodsRetailOffer170(p,t,b){
 const shops=houseGoodsRetailIndex170(b).towns.get(t.id);if(!shops?.size)return null;
 const home=buildings.find(x=>x.id===p.home&&x.type==='house');if(!home)return null;
 const wants=HOUSE_GOODS_KEYS170.filter(k=>houseGoodsWant170(p,k,b))
  .sort((a,b)=>((p.id+day+HOUSE_GOODS_KEYS170.indexOf(a))%3)-((p.id+day+HOUSE_GOODS_KEYS170.indexOf(b))%3));
 if(!wants.length)return null;
 const near=[...shops.values()].map(x=>({x,distance:dist(p,x.market)})).filter(g=>g.distance<=18);
 near.sort((a,b)=>a.distance-b.distance||a.x.market.id-b.x.market.id);
 const offers=[];
 for(const {x,distance} of near){
  const market=x.market,items=new Map();
  for(const {s,f} of x.rows.values()){
   if(f.owner===p.id||p.finance?.job===f.id||!houseGoodsShelfLive170(t,b,s,f,market))continue;
   for(const k of wants)if(s.goods[k]>0&&(!items.has(k)||items.get(k).f.id>f.id))items.set(k,{s,f,k,market,distance});
  }
  if(!items.size)continue;
  const present=commuteOnSite(p,market);
  if((!present&&!retailRoute(p,market).length)||(!commuteOnSite(present?p:market,home)&&!retailRoute(present?p:market,home).length))continue;
  for(const k of wants)if(items.has(k)&&offers.length<14)offers.push(items.get(k));
  if(offers.length>=14)break;
 }
 return offers[0]||null;
}

function householdGoodsChoices170(p,choices){
 if(!p?.alive||p.age<36||p.tribeId==null||!householdGoodsCanAct170(p))return;
 const t=tribeOf(p),town=houseGoodsTown170(t);if(!town)return;
 const b=economy.householdGoods170,held=b?.carry[p.id];
 const add=(name,site,score,reason,perform)=>{
  if(!site||dist(p,site)>18||(!commuteOnSite(p,site)&&!retailRoute(p,site).length))return;
  choices.push({name,score:score-Math.min(1,dist(p,site)*.06),reason,perform});
 };
 if(held){const h=buildings.find(x=>x.id===held.home);add('送生活用品回家',h,11.2,'实际到家才使用',()=>houseGoodsHome170(p,t,held));return;}
 for(const {f,site,market} of town.sources.filter(x=>x.f.owner===p.id||x.f.id===p.finance?.job).slice(0,2)){
  const s=b?.workshops[f.id];
  const pair=Object.entries(s?.jobs||{}).find(([,j])=>j.worker===p.id);
  if(pair){const [k,j]=pair;const target=j.phase==='finishedRoad'?market:site;
   add(j.phase==='ready'?'生活用品工坊出工':'运送工坊生活用品',target,10.7,HOUSE_GOODS170[k].name+'在实物链条上继续办理',()=>houseGoodsProcess170(p,t,f,s,k));continue;}
  if(p.id!==f.owner||town.demand.length===0||f.money<houseGoodsReserve170(f)+houseGoodsWage170(f)+1)continue;
  const preferred=town.demand.slice().sort((a,b)=>(s?.goods[a]||0)-(s?.goods[b]||0)||((day+HOUSE_GOODS_KEYS170.indexOf(a))%3)-((day+HOUSE_GOODS_KEYS170.indexOf(b))%3));
  for(const k of preferred){
   if(s?.jobs[k]||Object.keys(s?.jobs||{}).length||s?.goods[k]>=2)continue;
   const g=HOUSE_GOODS170[k],now=houseGoodsOrder170(householdGoodsBook170(),f,t,site,market),order=houseGoodsSupplier170(t,f,k,site);
   if(!order){now.status[k]='缺原料：'+g.input;continue;}
   if(f.money<houseGoodsReserve170(f)+houseGoodsWage170(f)+order.price){now.status[k]='扣除工资储备后采购资金不足';continue;}
   if(!commuteOnSite(p,order.site)&&!retailRoute(p,order.site).length){now.status[k]='采购路线不通';continue;}
   add('实购工坊原料',order.site,9.6,'实付'+g.input+'，原料必须运到工坊',()=>{
    if(householdGoodsAt170(p,order.site))houseGoodsPicked170(p,t,f,now,k,order);
   });
   break;
  }
 }
 if(!b||p.money<7||day%3!==p.id%3)return;
 const sale=houseGoodsRetailOffer170(p,t,b);if(!sale)return;
 const {f,s,k,market,distance}=sale;
 choices.push({name:'到市购买'+HOUSE_GOODS170[k].name,score:7.7-Math.min(1,distance*.06),reason:'留够基本口粮后才购买实际库存',perform:()=>{
  if(p.houseGoodsWork170===day||!householdGoodsCanAct170(p)||!houseGoodsWant170(p,k,b)||business(s.firm)!==f||
     !houseGoodsShelfLive170(t,b,s,f,market)||!(s.goods[k]>0))return false;
  if(!householdGoodsAt170(p,market))return false;
  return houseGoodsPurchase170(p,t,f,s,k,market);
 }});
}
function householdGoodsClose170(){
 const b=economy.householdGoods170;if(!b)return;
 for(const s of Object.values(b.workshops)){
  const firm=business(s.firm),t=tribes.find(t=>t.id===s.town),where=buildings.find(x=>x.id===s.market);
  if(!firm||!houseGoodsSite170(t,where,'market')){
   for(const [k,n] of Object.entries(s.goods))if(n>0){
    householdGoodsTally170(b,k).missing+=n;s.goods[k]=0;
    if(t)householdGoodsTrace170(b,t,k,'市场失效，库存遗留',{firm:s.firm,market:s.market},{quantity:n});
    s.status[k]='原市场已失效，原库存未转移或成交';
   }
  }
  for(const [k,j] of Object.entries(s.jobs)){
   const p=registry.get(j.worker);
   if(j.until>=day&&p?.alive&&p.tribeId===s.town&&business(s.firm))continue;
   householdGoodsTally170(b,k).missing+=j.raw||j.finished||0;
   const t=tribes.find(t=>t.id===s.town);if(t)householdGoodsTrace170(b,t,k,'实际原料或成品遗留，未结零售',{firm:s.firm,worker:j.worker},{quantity:j.raw||j.finished||0});
   delete s.jobs[k];s.status[k]='运单逾期或承办人离开，未计成交';
  }
 }
 for(const [id,j] of Object.entries(b.carry)){
  const p=registry.get(+id);if(j.until>=day&&p?.alive&&p.home===j.home&&p.tribeId===j.town)continue;
  householdGoodsTally170(b,j.key).missing++;delete b.carry[id];
  const t=tribes.find(t=>t.id===j.town);if(t)householdGoodsTrace170(b,t,j.key,'住户未能送达住所',{buyer:j.person,home:j.home},{quantity:1});
 }
 if(day%30===0)for(const [id,goods] of Object.entries(b.homes)){
  for(const [k,j] of Object.entries(goods))if(j.until<day)delete goods[k];
  if(!Object.keys(goods).length)delete b.homes[id];
 }
}
function householdGoodsPanel170(t=null){
 const b=economy.householdGoods170;if(!b)return '<h3>衣物、清洁和书写用品</h3><p>尚无原料或实际交易记录。</p>';
 const all=t?b.events.filter(x=>x.town===t.id):b.events,shops=Object.values(b.workshops).filter(x=>!t||x.town===t.id);
 const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 return '<h3>衣物、清洁和书写用品</h3>'+HOUSE_GOODS_KEYS170.map(k=>{
  const g=HOUSE_GOODS170[k],n=b.totals[k]||{},onHand=shops.reduce((s,o)=>s+(o.goods[k]||0),0);
  return '<p><b>'+g.name+'</b> · 原料 '+g.input+' · 实际市场库存 '+onHand+(t?'':' · 工坊制成 '+(n.made||0)+' · 买走 '+(n.sold||0)+' · 带回家使用 '+(n.used||0))+
   (shops.some(o=>o.status[k])?' · '+esc(shops.find(o=>o.status[k]).status[k]):'')+'</p>';
 }).join('')+all.slice(0,12).map(r=>'<p>第 '+r.day+' 日 · '+HOUSE_GOODS170[r.key].name+' · '+esc(r.kind)+
  (r.firm?' · 企业 #'+r.firm:'')+(r.buyer?' · 买家 #'+r.buyer:'')+(r.cash?' · '+r.cash.toFixed(2)+' 币':'')+'</p>').join('');
}
