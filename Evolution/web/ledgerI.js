'use strict';
// Domain adapters read the real accounts. Flow history is not a second spendable balance.
const LedgerI=(()=>{
 const W=WorldI;
 const town=t=>'town:'+t.id,firm=f=>'firm:'+f.id;
 let resources=null;
 function catalog(){
  if(resources)return resources;
  const raw=new Set(['iron','carbon','sand','copper','oil','rare','lithium','wood','metal']);
  const equipment=new Set(['terminal','server','motor','panel','payload']);
  const entries={};
  function add(id,name,category,unit,stored,shipped,sources,uses){
   entries[id]=Object.freeze({id,name,category,unit,stored,shipped,sources,uses});
  }
  add('money','货币','资金','币',true,false,['余额转移'],['结算','托管','薪资']);
  add('food','粮食','农产品','份',true,true,['田收','采集'],['消费','工粮','留种']);
  add('power','电力','能源','电量',false,false,['电网配给'],['生产','计算']);
  add('water','冷却水','公用事业','水量',false,false,['供水'],['冷却']);
  for(const [id,name] of Object.entries(goods16)){
   const sources=recipes16.filter(r=>r[2][id]).map(r=>r[0]);
   if(raw.has(id))sources.unshift(id==='metal'?'冶炼':id==='wood'?'采木':'矿床');
   if(id==='scrap')sources.push('折旧','次品');
   add(id,name,raw.has(id)?'原材料':equipment.has(id)?'设备':id==='fuel'?'能源':'中间品','单位',true,
    !!values16[id]||['wood','metal'].includes(id),sources,
    [...new Set([...recipes16.filter(r=>r[1][id]).map(r=>r[0]),
     ...Object.keys(lines16).filter(k=>lines16[k][2]?.[id]).map(k=>'建设 '+k)])]);
  }
  return resources=Object.freeze(entries);
 }
 const transitions={proposed:['accepted'],accepted:['funded'],funded:['dispatched','delivered'],
  dispatched:['delivered','refunded','unclaimed'],delivered:['settled']};
 function transition(o,next,fields,flows=[]){
  if(!transitions[o.status]?.includes(next))throw Error('禁止重复履约或跳步 '+o.ref);
  o.last=W.post(o.kind+'.'+next,{ref:o.ref,town:o.town,peer:o.peer,goods:o.goods,n:o.n,
   price:o.price,previous:o.last,from:o.status,...fields},flows);
  o.status=next;
  return o.last;
 }
 function create(kind,buyer,peer,goods,n,price,fields){
  const o={kind,town:buyer.id,peer,goods,n,price,status:'proposed',ref:(kind==='grain'?'G':'M')+(W.state().serial+1)};
  transition(o,'accepted',fields);
  return o;
 }
 function openGrain(t,f,amount,price,pickup){
  const stock=ensureStock(t);
  if(!(amount>0&&price>0&&Number.isFinite(price)&&stock.money>=price&&f.stock>=amount))return null;
  return {buyer:stock.money,seller:f.money,food:stock.food,available:f.stock,
   before:pickup?null:new Map(transport.loads.map(j=>[j.id,j.amount]))};
 }
 function commitGrain(pre,t,f,n,paid,pickup){
  const s=ensureStock(t),o=create('grain',t,firm(f),'food',n,paid,{at:[f.x,f.y],dest:[t.x,t.y],pickup});
  W.check('公库付款',pre.buyer-s.money,paid,o.ref);
  W.check('粮商收款',f.money-pre.seller,paid,o.ref);
  W.check('粮商出库',pre.available-f.stock,n,o.ref);
  W.check('同址或在途',s.food-pre.food,pickup?n:0,o.ref);
  transition(o,'funded',{terms:'发货付款'},[['money',town(t),firm(f),paid]]);
  W.sum('grainCash',paid);W.sum('grainBought',n);
  if(pickup){
   transition(o,'delivered',{at:[t.x,t.y]},[['food',firm(f),town(t),n]]);
   transition(o,'settled',{reason:'同址交割'});W.sum('grainReceived',n);
   return;
  }
  const flows=[],lots={};
  for(const j of transport.loads){
   if(j.publicGrain168!==f.id||j.tribe!==t.id||j.resource!=='food')continue;
   const added=j.amount-(pre.before.get(j.id)||0);
   if(added<=0)continue;
   (j.ordersI??=[]).push(o.ref);lots[j.id]=added;
   flows.push(['food',firm(f),'load:'+j.id,added]);
  }
  W.check('公粮实发',Object.values(lots).reduce((a,b)=>a+b,0),n,o.ref);
  transition(o,'dispatched',{at:[f.x,f.y],dest:[t.x,t.y]},flows);
  o.lots=lots;W.state().pending[o.ref]=o;
 }
 function grainDue(j){
  if(!j.ordersI)return true; // Original or pre-migration shipments.
  const entries=j.ordersI.map(k=>W.state().pending[k]);
  if(!entries.length||entries.some(o=>!o?.lots[j.id]))return false;
  if(new Set(j.ordersI).size!==entries.length||entries.some(o=>o.town!==j.tribe||
   o.peer!=='firm:'+j.publicGrain168||o.status!=='dispatched')||j.resource!=='food'||
   !W.check('收货载量',j.amount,entries.reduce((n,o)=>n+o.lots[j.id],0),j.id))return false;
  return true;
 }
 function grainReceived(j,t,before){
  if(!j.ordersI)return;
  W.check('公粮签收入库',t.stock.food-before,j.amount,j.id);
  for(const ref of j.ordersI){
   const o=W.state().pending[ref],n=o.lots[j.id],flows=[['food','load:'+j.id,town(t),n]];
   delete o.lots[j.id];W.sum('grainReceived',n);
   const fields={at:[t.x,t.y],load:j.id,received:n};
   if(Object.keys(o.lots).length){
    o.last=W.post('grain.partial',{ref,town:t.id,previous:o.last,...fields},flows);
   }else{
    transition(o,'delivered',fields,flows);
    transition(o,'settled',{reason:'全单签收'});delete W.state().pending[ref];
   }
  }
 }
 function dispatchMaterial(o,t,s){
  const price=o.price,n=o.n,key=o.goods,fuel=o.route16?.fuel||0;
  const buyer=ensureStock(t),cash=buyer.money,stock=amount16(s,key),energy=amount16(s,'fuel');
  if(!(Number.isFinite(price)&&price>0&&Number.isInteger(n)&&n>0&&catalog()[key]?.shipped&&
   cash>=price&&cashFree15(t)>=price&&stock>=n+(key==='fuel'?fuel:0)&&energy>=fuel&&
   !o.ticketI&&o.money===0&&s.id!==t.id&&o.to===t.id&&o.from===s.id&&fuel>=0&&Number.isFinite(fuel)))return false;
  const paid=moveCash(buyer,o,price);
  if(paid!==price){moveCash(o,buyer,o.money);return false;}
  const ticket=o.ticketI=create('material',t,town(s),key,n,price,{source:o.source,dest:o.dest,order:o.id,reason:o.purpose1716});
  const escrow='escrow:'+ticket.ref,load='cargo:'+ticket.ref;
  W.check('采购扣款',cash-buyer.money,paid,ticket.ref);W.check('订单托管',o.money,paid,ticket.ref);
  transition(ticket,'funded',{terms:'签收放款'},[['money',town(t),escrow,paid]]);
  goodsMove16(s,{[key]:n},-1);
  const flows=[[key,town(s),load,n]];
  if(fuel){goodsMove16(s,{fuel},-1);flows.push(['fuel',town(s),'use:transport',fuel]);}
  W.check('材料出库',stock-amount16(s,key),n+(key==='fuel'?fuel:0),ticket.ref);
  if(key!=='fuel')W.check('承运燃料',energy-amount16(s,'fuel'),fuel,ticket.ref);
  transition(ticket,'dispatched',{mode:o.route16?.key||'walk',at:o.path[0],eta:o.eta},flows);
  W.state().consignments[ticket.ref]=o.id;
  W.sum('escrowIn',paid);W.sum('sent.'+key,n);
  return true;
 }
 function activeMaterial(o){
  // An old object, a copy or a terminal order cannot cause a second settlement.
  if(!shipments16().active.includes(o)||!o.money||o.money!==o.price)return false;
  if(!o.ticketI){
   // G/H snapshots have no event IDs. Carry the outstanding balances forward only once.
   const ref='M'+(W.state().serial+1);
   const last=W.post('material.opening',{ref,goods:o.goods,n:o.n,price:o.price,town:o.to,order:o.id});
   o.ticketI={ref,kind:'material',status:'dispatched',town:o.to,peer:'town:'+o.from,goods:o.goods,n:o.n,price:o.price,last};
   W.state().consignments[ref]=o.id;
   W.sum('escrowIn',o.price);W.sum('sent.'+o.goods,o.n);
  }
  const r=o.ticketI;
  return W.state().consignments[r.ref]===o.id&&r.status==='dispatched'&&r.town===o.to&&r.peer==='town:'+o.from&&r.goods===o.goods&&r.n===o.n&&r.price===o.price;
 }
 function settleMaterial(o,t,s){
  const r=o.ticketI,key=o.goods,stock=amount16(t,key),seller=ensureStock(s),money=seller.money;
  stock16(t,key)[key]=stock+o.n;
  W.check('材料签收',amount16(t,key)-stock,o.n,r.ref);
  transition(r,'delivered',{at:o.path.at(-1)},[[key,'cargo:'+r.ref,town(t),o.n]]);
  const paid=moveCash(o,seller,o.money);
  W.check('签收放款',seller.money-money,o.price,r.ref);W.check('清空托管',o.money,0,r.ref);
  transition(r,'settled',{at:o.dest},[['money','escrow:'+r.ref,town(s),paid]]);
  delete W.state().consignments[r.ref];
  W.sum('materialPaid',paid);W.sum('received.'+key,o.n);
  return paid;
 }
 function cancelMaterial(o,t,s,leg,reason){
  const r=o.ticketI,key=o.goods,amount=o.money,at=o.path[leg],back=!leg&&s;
  if(t){
   const buyer=ensureStock(t),before=buyer.money;
   const refund=moveCash(o,buyer,amount);fiscalNote161(t,'现代材料退回',refund);
   W.check('采购退款',buyer.money-before,amount,r.ref);
  }else{
   (shipments16().unclaimed??=[]).push({town:o.to,money:amount,id:o.id});o.money=0;
  }
  if(back){
   const before=amount16(s,key);
   stock16(s,key)[key]=before+o.n;W.check('撤单回库',amount16(s,key)-before,o.n,r.ref);
  }else stranded12(goods16[key],o.n,at,o.from,'现代材料贸易取消');
  transition(r,t?'refunded':'unclaimed',{reason,at},[
   ['money','escrow:'+r.ref,t?town(t):'unclaimed:'+o.to,amount],
   [key,'cargo:'+r.ref,back?town(s):'stranded:'+at,o.n]
  ]);
  delete W.state().consignments[r.ref];
  W.sum(t?'refunded':'unclaimed',amount);W.sum('cancelled.'+key,o.n);
 }
 function reconcile(){
  const {pending,sums}=W.state(),active=economy.exports16?.active||[];
  const loads=new Map(transport.loads.filter(j=>j.ordersI).map(j=>[j.id,j]));
  let food=0;
  for(const o of Object.values(pending))for(const [id,n] of Object.entries(o.lots)){
   if(!loads.get(id)?.ordersI.includes(o.ref))W.issue('公粮运单丢失',id);
   food+=n;
  }
  for(const job of loads.values())if(!grainDue(job))W.issue('在途运单异常',job.id);
  W.check('公粮在途',food,(sums.grainBought||0)-(sums.grainReceived||0),day);
  const outstanding={};let escrow=0;
  const refs=new Set();
  for(const o of active)if(o.ticketI){
   if(refs.has(o.ticketI.ref)||!activeMaterial(o))W.issue('材料运单异常',o.id);
   refs.add(o.ticketI.ref);escrow+=o.money;outstanding[o.goods]=(outstanding[o.goods]||0)+o.n;
  }
  for(const ref in W.state().consignments)if(!refs.has(ref))W.issue('托管运单丢失',ref);
  W.check('托管余额',escrow,(sums.escrowIn||0)-(sums.materialPaid||0)-(sums.refunded||0)-(sums.unclaimed||0),day);
  for(const key in sums)if(key.startsWith('sent.')){
   const k=key.slice(5);
   W.check('材料在途 '+k,outstanding[k]||0,sums[key]-(sums['received.'+k]||0)-(sums['cancelled.'+k]||0),day);
  }
 }
 return {catalog,openGrain,commitGrain,grainDue,grainReceived,dispatchMaterial,activeMaterial,
  settleMaterial,cancelMaterial,reconcile};
})();
