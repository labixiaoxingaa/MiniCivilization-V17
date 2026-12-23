'use strict';

// Aggregate state belongs to the world. Contracts only reference persistent IDs.
function industry15(){
 return economy.industry15??={serial:0,orders:{},activeFarms:[],events:[],regions:{},history:[],deaths:{},loans:0};
}
function region15(t){
 return industry15().regions[t.id]??={log:[],trucks:0,imports:0,exports:0,freight:0,fees:0,
  research:0,privatePay:0,parts:0,grants:0,installs:0,repairs:0,runs:0,extra:0,prices:[]};
}
function event15(t,action,reason,order=null,delta={}){
 const book=industry15();
 book.events.unshift({day,town:t.id,name:t.name,action,reason,id:order?.id,delta});
 book.events.length=Math.min(book.events.length,180);
 worldTrace('产业',{subject:t.name,action,reason,delta,links:{town:t.id,firm:order?.firm,contract:order?.id}});
}
function cashFree15(t){
 return Math.max(0,ensureStock(t).money-fiscalCushion161(t,livingMembers(t)));
}
function cashReturn15(o,t,f){
 const owner=registry.get(o.owner);
 return f||(owner?.alive?owner:ensureStock(t));
}
function contractClose15(t,o,reason){
 const book=industry15(),f=business(o.firm),s=ensureStock(t);
 const refund=moveCash(o,s,o.money);
 fiscalNote161(t,'购车退款',refund);
 const receiver=cashReturn15(o,t,f);
 if(o.cargo){
  const c=o.cargo,q=provinceAdministrationTown25(c.seller);
  if(!c.voyage?.leg&&q)ensureStock(q).metal=(q.stock.metal||0)+1;
  else stranded12('民用金属',1,c.path[c.voyage?.leg||0],c.seller,reason);
  moveCash(c,receiver,c.money);
 }
 if(o.metal)s.metal=(s.metal||0)+1;
 if(f)f.inputs+=o.wood;
 else s.wood+=o.wood;
 moveCash(o.wages,receiver,o.wages.money);
 if(f)f.cost+=o.spent;
 event15(t,'撤销货车合同',reason,o,{refund,spent:o.spent});
 delete book.orders[t.id];
}
function metalOffers15(t,f){
 const offers=[];
 let surplus=false;
 for(const q of activeTribes()){
  if(q.id===t.id||!farmInputsTradeAllowed158(q.id,t.id))continue;
  const stock=(q.stock?.metal||0)-civilMetalSellerReserve158(q);
  if(stock<1)continue;
  surplus=true;
  const sources=civilMetalSource158(q).sort((a,b)=>dist(a,f)-dist(b,f));
  for(const source of sources.slice(0,3)){
   const path=retailRoute(source,f);
   if(!farmInputsRecordedPath158(path,q.id,t.id))continue;
   const prices=region15(q).prices;
   const price=Math.round(100*(3+2/stock+Math.min(1,prices.filter(x=>day-x.day<=30).length*.15)+.04*(path.length-1)))/100;
   offers.push({seller:q.id,source:source.id,path,price});
   break;
  }
 }
 const r=region15(t);
 r.reason=offers.length?'等待报价确认':surplus?'有余料，缺合法运输路线':'没有可出售金属的贸易伙伴';
 return offers.sort((a,b)=>a.price-b.price||a.seller-b.seller);
}
function contractTry15(t){
 const fleet=civilFreightBook(),r=region15(t);
 if(fleet.work[t.id]||industry15().orders[t.id]||day<(r.retry||0))return;
 r.retry=day+4;
 const route=freightCorridor142(t);
 if(!route){r.reason='等待持续货流与干线接入';return;}
 if(Object.values(fleet.vehicles).filter(v=>v.town===t.id).length>=Math.max(2,Math.ceil(livingMembers(t).length/25))){
  r.reason='现有车队已达本地采购规模';return;
 }
 const firms=economy.firms.filter(f=>f.tribe===t.id&&f.sector==='tools'&&
  cellTribe(cellAt(f.x,f.y))?.id===t.id&&truckYard28(f,route.terminal)!=null).sort((a,b)=>b.money-a.money);
 if(!firms.length){r.reason='沿线缺运营中的工具工坊';return;}
 const stock=ensureStock(t);
 for(const f of firms){
  if(f.inputs<CIVIL_TRUCK_WOOD){r.reason='工坊尚未备足三份木材';continue;}
  const local=stock.metal>=1;
  const offer=local?{price:CIVIL_TRUCK_METAL_PRICE}:metalOffers15(t,f)[0];
  if(!offer)continue;
  const wages=2*CIVIL_TRUCK_PAY,cost=wages+offer.price;
  const price=Math.ceil((cost+3)*1.2*100)/100;
  if(cashFree15(t)<price){r.reason='保留应急与科研资金后购车款不足';continue;}
  const loan=f.money<cost?Math.max(1,Math.ceil((cost-f.money)*100)/100):0;
  const book=industry15();
  const o={id:++book.serial,town:t.id,owner:f.owner,firm:f.id,site:route.terminal,yard:truckYard28(f,route.terminal),
   day,last:-1,price,money:0,spent:0,metal:0,wood:CIVIL_TRUCK_WOOD,wages:{money:0},shifts:0,workers:[],loan};
  moveCash(stock,o,price);
  if(loan&&(loan>price*.6||bankSheet().equity<loan*.15||!lend(f,loan,36,'货车合同 #'+o.id))){
   moveCash(o,stock,price);r.reason='工坊周转不足，贷款条件未满足';continue;
  }
  if(loan){book.loans+=loan;f.loan.contract15=o.id;f.loan.due=day+61;}
  fiscalNote161(t,'货车合同预付',-price);
  moveCash(f,o.wages,wages);
  f.inputs-=o.wood;
  if(local){
   stock.metal--;o.metal=1;
   o.spent=moveCash(f,stock,offer.price);
   fiscalNote161(t,'本地工业金属',o.spent);
  }else{
   const seller=provinceAdministrationTown25(offer.seller);
   ensureStock(seller).metal--;
   o.cargo={...offer,money:0,depart:day,eta:day+Math.ceil((offer.path.length-1)/7)};
   moveCash(f,o.cargo,offer.price);
  }
  book.orders[t.id]=o;r.reason='';
  event15(t,'签订货车合同',f.name+' · '+(local?'本地备料':'向'+provinceAdministrationTown25(offer.seller).name+'订购金属'),o,{price,loan,metal:offer.price});
  return;
 }
}
function cargoPosition15(cargo,phase){
 const leg=cargo.voyage?.leg||0,start=cargo.fromLeg15??leg;
 const position=start+(leg-start)*phase;
 const i=Math.floor(position),a=cells[cargo.path[i]],z=cells[cargo.path[i+1]]||a;
 if(!a)return null;
 return {x:a.x+(z.x-a.x)*(position-i),y:a.y+(z.y-a.y)*(position-i)};
}
function contractAdvance15(o){
 const t=provinceAdministrationTown25(o.town),f=business(o.firm);
 if(!t){
  const b=industry15();
  (b.suspended??={})[o.id]=o;
  delete b.orders[o.town];return;
 }
 if(!f||f.tribe!==t.id||!livingMembers(t).length||!civilFreightPlant(f,o.yard)||
  cellTribe(cellAt(f.x,f.y))?.id!==t.id||day-o.day>60){
  contractClose15(t,o,'工坊、辖区或交付期限失效');return;
 }
 const c=o.cargo;
 if(!c)return;
 const q=provinceAdministrationTown25(c.seller);
 if(!q||!livingMembers(q).length||!farmInputsRecordedPath158(c.path,q.id,t.id)||
  c.path.at(-1)!==tileKey(f.x,f.y)||(!c.voyage?.leg&&!civilMetalSource158(q).some(b=>b.id===c.source&&tileKey(b.x,b.y)===c.path[0]))){
  contractClose15(t,o,'商路、贸易关系或发货地失效');return;
 }
 c.fromLeg15=c.voyage?.leg||0;
 if(!shipProgress(c,'walk'))return;
 const payment=moveCash(c,ensureStock(q),c.money);
 fiscalNote161(q,'工业金属出口',payment);
 o.spent+=payment;o.metal=1;delete o.cargo;
 const seller=region15(q);
 seller.exports++;seller.prices.push({day,price:payment});
 seller.prices=seller.prices.slice(-24);region15(t).imports++;
 event15(t,'工坊签收金属',q.name+' → '+f.name,o,{payment,metal:1});
}
function assemble15(p,t,o){
 const f=business(o.firm),yard=cells[o.yard];
 if(!f||!yard||o.last===day||!o.metal||!civilFreightPlant(f,o.yard)||o.wages.money<CIVIL_TRUCK_PAY)return false;
 if(tileKey(p.x,p.y)!==o.yard){
  moveToward(p,yard.x,yard.y,3,'walk');p.last='前往合同车场 #'+o.id;return false;
 }
 const pay=moveCash(o.wages,p,CIVIL_TRUCK_PAY);
 recordCash(p,pay,'工业订单班薪');finance(p).paid+=pay;finance(p).earned+=pay;
 o.last=day;o.shifts++;o.spent+=pay;o.workers.push(p.id);
 p.last='合同 #'+o.id+' · 装配 '+o.shifts+'/2 班';
 if(o.shifts<2)return true;
 const fleet=civilFreightBook(),id='ct'+(++fleet.next);
 fleet.vehicles[id]={id,town:t.id,make:f.id,built:day,home:o.site,at:o.yard,
  state:o.site===o.yard?'idle':'parked',contract15:o.id,trips15:0,units15:0,fees15:0};
 const revenue=moveCash(o,f,o.money);
 f.sales+=revenue;f.cost+=o.spent;region15(t).trucks++;
 delete industry15().orders[t.id];
 movement12('货车装配',f.name,'车场','木料',o.wood);
 event15(t,'验收交车',f.name+' → '+t.name+' 公共车队 · '+id,o,{revenue,spent:o.spent,wood:o.wood,metal:1});
 if(f.loan?.contract15===o.id){
  const interest=moveCash(f,economy.bank,Math.min(f.loan.arrears,revenue));
  f.loan.arrears-=interest;economy.bank.fees+=interest;f.cost+=interest;
  const amount=moveCash(f,economy.bank,Math.min(f.loan.left,revenue-interest));
  f.loan.left-=amount;economy.bank.paid+=amount;
  if(f.loan.left<1e-6&&!f.loan.arrears)delete f.loan;
 }
 return true;
}
function freightReceipt15(job){
 const v=transport.civilFreight?.vehicles?.[job.fleetTruck];
 if(!v?.contract15)return;
 const t=provinceAdministrationTown25(v.town);
 if(!t)return;
 const f=business(v.make),r=region15(t);
 v.trips15++;v.units15+=job.amount;r.freight+=job.amount;
 // Public owner pays the operator only for completed consignments.
 if(f&&f.tribe===t.id&&f.sector==='tools'){
  const fee=moveCash(ensureStock(t),f,Math.min(cashFree15(t),job.amount*.04));
  fiscalNote161(t,'实运服务费',-fee);
  f.serviceDue15=(f.serviceDue15||0)+fee;
  v.fees15+=fee;r.fees+=fee;
 }
 if(v.trips15===1)event15(t,'首批实运签收',v.id+' · '+job.resource,{id:v.contract15,firm:v.make},{units:job.amount});
}
