'use strict';



const values16={iron:.55,copper:.8,carbon:.45,oil:.65,sand:.35,lithium:1.1,rare:1.3,

 steel:1.25,wire:1.2,part:2,fuel:.7,plastic:.6,silicon:1.55,cell:2.4,chip:3.4,

 terminal:4.2,server:8,panel:3,motor:3.5};

function shipments16(){

 return economy.exports16??={serial:0,active:[],ledger:[]};

}

function shipEvent16(order,action){

 const l=shipments16().ledger;

 l.unshift({day,id:order.id,from:order.from,to:order.to,goods:order.goods,n:order.n,price:order.price,action});

 if(l.length>100)l.pop();

}

// Real industrial procurement: limited by a posted need, real surplus, an admissible
// route and the buyer's free cash. Never credit the buyer before delivery16 signs.
function closingNeeds1716(t,a){
 const wants=new Map(),posted=new Set(a.missing||[]),book=a.estates;
 const gap=(parts,purpose)=>{
  const missing=Object.entries(parts).filter(([k,n])=>amount16(t,k)<n);
  if(missing.length!==1)return;
  const [k,n]=missing[0];
  if(posted.has(k)&&!wants.has(k))wants.set(k,{n:Math.ceil(n-amount16(t,k)),purpose});
 };
 // Jobs on a staffed/operable installed line take priority over new buildings.
 for(const [key,input,out,energy,water,,cap] of recipes16){
  if(!['wafer','electronics','computer'].includes(key)||!siteActive16(a,key)||
     Object.keys(out).every(k=>amount16(t,k)>=cap)||a.water<water||
     a.power<energy||energy&&!plantPowered16(a,key))continue;
  gap(input,'produce:'+key+':'+Object.keys(out)[0]);
 }
 if(book&&Object.keys(book.pending||{}).length<2)for(const key of ['wafer','electronics','computer']){
  const [,tech,parts]=lines16[key];
  if(a.sites[key]||book.pending?.[key]||book.retry?.[key]>day||
     !book.reasons?.[key]||!t.knowledge.includes(tech))continue;
  if(buildings.some(b=>b.facility16?.key===key&&b.facility16.town===t.id&&!b.facility16.displaced))continue;
  gap(parts,'build:'+key);
 }
 return wants;
}
function tradingSites1716(t){
 const seen=new Set();
 return civilMetalSource158(t).filter(s=>{const k=tileKey(s.x,s.y);if(seen.has(k))return false;seen.add(k);return true;});
}
function offers16(t,towns){
 const a=t.modern16;
 if((day+t.id)%6||!t.knowledge.includes('trade'))return;
 const book=shipments16();
 if(book.active.some(x=>x.to===t.id))return;
 const budget=cashFree15(t);if(!(budget>0))return;
 const wants=closingNeeds1716(t,a),keys=new Set([...wants.keys(),...(a.missing||[])]);
 if(t.knowledge.includes('chip16')&&amount16(t,'chip')<1)keys.add('chip');
 if(t.knowledge.includes('fiber16')&&amount16(t,'wire')<3)keys.add('wire');
 if(t.knowledge.includes('cloud16')&&amount16(t,'server')<2)keys.add('server');
 const dests=tradingSites1716(t),sourceCache=new Map(),routeCache=new Map();
 if(!dests.length)return;
 for(const goods of keys){
  if(!values16[goods])continue;
  const targets={chip:1,wire:3,server:2};
  const target=targets[goods],targetGap=target?Math.ceil(target-amount16(t,goods)):0;
  const want=wants.get(goods)||(!(a.missing||[]).includes(goods)&&targetGap>0?{n:targetGap,purpose:'replenish:'+goods}:null),offers=[];
  for(const s of towns){
   if(s===t||!s.modern16||amount16(s,goods)<3||!farmInputsTradeAllowed158(s.id,t.id))continue;
   if(!sourceCache.has(s.id))sourceCache.set(s.id,tradingSites1716(s));
   const sites=sourceCache.get(s.id),count=sites.length*dests.length;
   // Preserve the original endpoint pair; rotate the other pairs across purchasing
   // days without materialising the Cartesian product or rerouting every product.
   const offset=Math.max(0,Math.floor((day+t.id)/6)-1)*7;
   for(let i=0;i<Math.min(count,8);i++){
    const j=i===0?0:1+(offset+i-1)%(count-1);
    const site=sites[Math.floor(j/dests.length)],dest=dests[j%dests.length];
    const id=s.id+'|'+j;
    if(!routeCache.has(id)){
     const route16=shippingRoute16(s,t,site,dest);
     const path=route16?.path||tradePath16(site,dest);
     routeCache.set(id,route16||(path.length<=140&&farmInputsRecordedPath158(path,s.id,t.id))?{route16,path}:null);
    }
    const route=routeCache.get(id);if(!route)continue;
    const {route16,path}=route,stock=amount16(s,goods);
    const available=Math.floor(stock-2-(goods==='fuel'?(route16?.fuel||0):0));
    let added=false;
    for(let n=Math.min(2,want?.n??2,available);n>=1;n--){
     const price=Math.ceil(100*n*(values16[goods]*(.85+1/stock)+(route16?route16.fuel*.7+route16.days*.05:.018*(path.length-1))))/100;
     if(price>budget)continue;
     offers.push({path,route16,n,price,from:s.id,to:t.id,goods,source:site.id,dest:dest.id,purpose1716:want?.purpose||'market'});added=true;break;
    }
    if(added)break;
   }
  }
  const offer=offers.sort((x,y)=>x.price/x.n-y.price/y.n||y.n-x.n)[0];if(!offer)continue;
  const seller=provinceAdministrationTown25(offer.from);
  if(!seller||cashFree15(t)<offer.price)continue;
  const o={...offer,id:book.serial+1,money:0,depart:day,eta:day+(offer.route16?.days||Math.ceil((offer.path.length-1)/7))};
  const paid=moveCash(ensureStock(t),o,o.price);
  if(Math.abs(paid-o.price)>1e-8){moveCash(o,ensureStock(t),o.money);continue;}
  book.serial=o.id;
  goodsMove16(seller,{[goods]:o.n},-1);
  if(o.route16){goodsMove16(seller,{fuel:o.route16.fuel},-1);metric16(seller,o.route16.key+'Freight',o.n);sitePulse16(seller,o.route16.key,'货物发出','#'+o.id);}
  fiscalNote161(t,'现代材料预付',-o.money);
  book.active.push(o);shipEvent16(o,'发货');
  return;
 }
}
function delivery16(o){

 const t=provinceAdministrationTown25(o.to),s=provinceAdministrationTown25(o.from);

 const leg=o.voyage?.leg||0;

 if(!t||!s||day-o.depart>50||!routeValid16(o,t,s)||

   !civilMetalSource158(t).some(v=>v.id===o.dest&&(o.route16||tileKey(v.x,v.y)===o.path.at(-1)))||

   !leg&&!civilMetalSource158(s).some(v=>v.id===o.source&&(o.route16||tileKey(v.x,v.y)===o.path[0]))){

  if(t){

   const refund=moveCash(o,ensureStock(t),o.money);fiscalNote161(t,'现代材料退回',refund);

  }else (shipments16().unclaimed??=[]).push({town:o.to,money:o.money,id:o.id});

  if(!leg&&s)stock16(s,o.goods)[o.goods]=amount16(s,o.goods)+o.n;

  else stranded12(goods16[o.goods],o.n,o.path[leg],o.from,'现代材料贸易取消');

  shipEvent16(o,'中断');return false;

 }

 o.fromLeg15=leg;

 if(!routeAdvance16(o))return true;

 const paid=moveCash(o,ensureStock(s),o.money);

 fiscalNote161(s,'现代材料出口',paid);

 stock16(t,o.goods)[o.goods]=amount16(t,o.goods)+o.n;

 metric16(t,'imports',paid);metric16(s,'exports',paid);

 shipEvent16(o,'签收');return false;

}

function commercialDay16(towns){

 const b=shipments16();

 b.active=b.active.filter(delivery16);

 for(const t of towns)if(t.modern16&&t.knowledge.includes('materials16'))offers16(t,towns);

}

// A paid farm retrofit is a real consignment, not an instant machinery flag.

function farmMachineOrder1604(t,a){

 const book=a.farmSales1604??={next:0,pending:{}};

 for(const o of Object.values(book.pending))farmMachineAdvance1604(t,a,book,o);

 if(day%6!==t.id%6||amount16(t,'part')<1||!a.sites.machine?.uses)return;

 const shop=buildings.find(b=>b.id===a.sites.machine.id&&internetOwn148(t,b));

 if(!shop)return;

 const price=values16.part;

 const firms=economy.firms.filter(f=>f.tribe===t.id&&['food','wood'].includes(f.sector)&&

  !f.loan&&!f.rig164?.uses&&!book.pending[f.id]&&f.salesAvg>0&&f.money>=Math.max(12,6*f.wage)+price)

 .sort((x,y)=>y.salesAvg-x.salesAvg||x.id-y.id).slice(0,16);

 for(const f of firms){

  const path=farmMachineRoute1604(t,shop,f);

  if(!path){book.status='有精密件，工坊到农场缺合法商路';continue;}

  const o={id:++book.next,money:0,price,firm:f.id,owner:f.owner,site:shop.id,path,depart:day,

   eta:day+Math.max(1,Math.ceil((path.length-1)/7)),until:day+24};

  if(moveCash(f,o,price)!==price){moveCash(o,f,o.money);continue;}

  goodsMove16(t,{part:1},-1);book.pending[f.id]=o;book.status='农林机械在途';

  metric16(t,'rigOrders1604');

  note16(t,'农林机械已备货',f.name+'：零件和价款已锁定，安装签收才入账');

  break;

 }

}

function farmMachinePermit1604(t,k){

 const c=cells[k];if(!c||c.water)return false;

 const q=cellTribe(c);

 return !q||q.id===t.id||farmInputsTradeAllowed158(t.id,q.id);

}

function farmMachinePath1604(t,path,shop,f){

 if(!Array.isArray(path)||!path.length||path.length>51||

  path[0]!==tileKey(shop.x,shop.y)||path.at(-1)!==tileKey(f.x,f.y))return false;

 return path.every((k,i)=>farmMachinePermit1604(t,k)&&(!i||shipCanStep(path[i-1],k,'walk',path[0],path.at(-1))));

}

function farmMachineRoute1604(t,shop,f){

 const fast=retailRoute(shop,f);

 if(farmMachinePath1604(t,fast,shop,f))return fast;

 if(routesDirty)networkChanged();

 const from=tileKey(shop.x,shop.y),to=tileKey(f.x,f.y);

 if(dist(shop,f)>40||!farmMachinePermit1604(t,from)||!farmMachinePermit1604(t,to))return null;

 const previous=new Map([[from,-1]]),depth=new Map([[from,0]]),queue=[from];

 for(let i=0;i<queue.length&&i<2800;i++){

  const k=queue[i];

  if(k===to){

   const alternate=[];for(let c=to;c>=0;c=previous.get(c))alternate.push(c);

   return alternate.reverse();

  }

  if(depth.get(k)>=50)continue;

  for(const {key} of walkingEdges[k]||[]){

   if(previous.has(key)||!farmMachinePermit1604(t,key)||!shipCanStep(k,key,'walk',from,to))continue;

   previous.set(key,k);depth.set(key,depth.get(k)+1);queue.push(key);

  }

 }

 return null;

}

function farmMachineAdvance1604(t,a,book,o){

 const f=business(o.firm),shop=buildings.find(b=>b.id===o.site&&internetOwn148(t,b));

 const leg=o.voyage?.leg||0,at=cells[o.path[leg]];

 if(!f||f.tribe!==t.id||f.rig164?.uses||day>o.until||!shop||!at){

  const refund=cashReturn15(o,t,f?.tribe===t.id?f:null);

  moveCash(o,refund,o.money);

  if(!leg&&!o.lifted1604&&shop)stock16(t,'part').part=amount16(t,'part')+1;

  else stranded12('农林机械零件',1,o.path[leg],t.id,'农林机械运单失效');

  delete book.pending[o.firm];book.status='农林机械已撤单退款';metric16(t,'rigCancel1604');

  note16(t,'农林机械订单终止','未签收，退回托管价款；在途实物保留');

  return false;

 }

 if(day<=o.depart)return false;

 if(!farmMachinePath1604(t,o.path.slice(leg),at,f)){

  // If a traveling shipment loses a legal road, seek a detour from its

  // actual tile or wait there. Never move through a now-closed border.

  const path=farmMachineRoute1604(t,at,f);

  if(!path?.length){book.status='商路暂闭，托管货款；实物原地等候';return false;}

  if(leg)o.lifted1604=true;

  o.path=path;o.voyage={leg:0,credit:0,tick:day-1,earliest:day};

 }

 const done=shipProgress(o,'walk');

 if(o.voyage?.leg>0)o.lifted1604=true;

 if(!done){book.status='农林机械在途';return false;}

 const price=moveCash(o,ensureStock(t),o.money);

 f.cost+=price;fiscalNote161(t,'企业采购农林机械',price);

 f.rig164={uses:24,day,order1604:o.id};metric16(t,'rigSales',1);

 delete book.pending[f.id];book.status='农林机械已签收';

 note16(t,'农林机械签收',f.name+' · 运单 #'+o.id+' · 实物到达后安装并支付 '+moneyText(price));

 return true;

}



function reinvest16(t,a){

 farmMachineOrder1604(t,a);

 // The same surplus cannot be spent on both distribution and plant renewal.

 if(day%10!==t.id%10||!a.sites.electronics)return;

 const firms=economy.firms.filter(f=>f.tribe===t.id&&f.sector==='tools'&&f.money>=12&&f.salesAvg>0);

 for(const f of firms){

  if(f.capital16?.uses>0||f.loan||amount16(t,'chip')<1||amount16(t,'part')<1)continue;

  const cost=values16.chip+values16.part;

  const amount=moveCash(f,ensureStock(t),cost);f.cost+=amount;

  fiscalNote161(t,'企业设备购置',amount);

  goodsMove16(t,{chip:1,part:1},-1);f.capital16={day,uses:30};

  note16(t,'企业更新设备',f.name+' 采购控制芯片与精密件');

 }

}

function productivityShare16(p,f,t,wage,output){

 const a=t?.modern16;

 if(!a||!a.productivity||output<1||f.money<Math.max(4,wage*2))return 0;

 const bonus=moveCash(f,p,Math.min(f.money*.04,wage*.12*a.productivity));

 if(bonus){recordCash(p,bonus,'生产率分成');metric16(t,'sharing',bonus);}

 return bonus;

}

function transferTable16(t){

 const b=economy.exports16;

 if(!b)return '';

 const rows=b.ledger.filter(o=>o.to===t.id||o.from===t.id).slice(0,12);

 return '<h3>区域交易 · 现代材料</h3>'+table15(['日','发货地','目的地','品种','件数','金额','状态'],

  rows.map(o=>[o.day,provinceAdministrationTown25(o.from)?.name,provinceAdministrationTown25(o.to)?.name,goods16[o.goods],o.n,o.price,o.action]));

}

