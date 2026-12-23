'use strict';

// Service subsidiaries use the owner's cash account, with separate operating statements.
const sectors16={
 telecom:['通信运营','radio'],cloud:['云计算','center'],software:['软件授权','office'],
 shopping:['电子商务','depot'],media:['数字内容','office'],education:['网络教育','lab'],
 information:['信息服务','exchange']
};
function providers16(t,a){
 const book=a.providers??={};
 const firms=economy.firms.filter(f=>f.tribe===t.id&&f.sector==='tools'&&f.money>0);
 for(const [key,[name,site]] of Object.entries(sectors16)){
  const prev=book[key];
  if(prev){
   const parent=business(prev.firm);
   if(parent?.tribe===t.id){prev.online=a.network.online&&siteActive16(a,site);continue;}
   prev.online=false;
  }
  if(!siteActive16(a,site)||!a.network.online)continue;
  const f=firms.filter(f=>f.money>7).sort((x,y)=>y.money-x.money)[0];if(!f)continue;
  const fee=moveCash(f,ensureStock(t),1.5);f.cost+=fee;fiscalNote161(t,'数字业务特许经营',fee);
  book[key]={firm:f.id,started:day,online:true,fees:0,cost:fee,uses:0,employed:0};
  note16(t,'开设业务',f.name+' · '+name);
 }
 if(book.telecom?.online)a.network.operator=book.telecom.firm;
}
function serviceTrade16(t,key,payer,price){
 const a=state16(t),unit=a.providers?.[key],firm=unit?.online&&business(unit.firm);
 const receiver=firm?.tribe===t.id?firm:ensureStock(t);
 if(payer===receiver||payer.money<price)return 0;
 const paid=moveCash(payer,receiver,price);
 if(payer.sector)payer.cost+=paid;
 else recordCash(payer,-paid,sectors16[key][0]);
 if(receiver===firm){firm.sales+=paid;unit.fees+=paid;unit.uses++;}
 else fiscalNote161(t,sectors16[key][0],paid);
 metric16(t,'digitalSales',paid);
 return paid;
}
function subscription16(t,p){
 if(p.subscription16?.town===t.id&&p.subscription16.until>=day)return true;
 if(discretionaryCash148(p)<.65)return false;
 const paid=serviceTrade16(t,'telecom',p,.65);
 if(!paid)return false;
 p.subscription16={town:t.id,until:day+29};
 metric16(t,'subscriptions');return true;
}
function remoteServices16(t,p){
 const a=t.modern16;
 const trained=p.retrain16||p.goal==='精进手艺';
 if(p.food<5&&p.money>3&&retailBuy(p,t,'food',3,p.money-2)){
  serviceTrade16(t,'shopping',p,.12);metric16(t,'onlineOrders');return;
 }
 if(trained){
  if(!serviceTrade16(t,'education',p,.25))return;
  p.skill+=.11;p.onlineLessons16=(p.onlineLessons16||0)+1;
  metric16(t,'training');p.last='在线研修 · 生产技术';return;
 }
 if(p.finance?.search>0){
  const firms=economy.firms.filter(f=>f.tribe===t.id&&f.posts>companyJobs(f).length).sort((x,y)=>y.wage-x.wage);
  if(firms.length&&serviceTrade16(t,'information',p,.12)){
   p.application16={firm:firms[0].id,until:day+7};p.last='线上求职 · '+firms[0].name;
   metric16(t,'applications');return;
  }
 }
 if(serviceTrade16(t,'media',p,.18)){
  p.social=Math.min(1,p.social+.16);p.last='数字文化与社交';
  if(a.network.exchangeUntil>=day)p.curiosity=Math.min(1,p.curiosity+.004);
 }
}
function licenseDay16(t,a){
 if(!a.network.online||!a.software||!onlineFacility16(a,'office')||(day+t.id)%7)return;
 for(const f of economy.firms){
  if(f.tribe!==t.id||f.money<7||f.license16?.until>=day||a.network.traffic>=a.network.capacity)continue;
  if(!serviceTrade16(t,'software',f,.8))continue;
  transfer16(t,a,1);f.license16={version:a.software,until:day+29};
  metric16(t,'licenses');
 }
}
function workerOffer16(p,t,a,choices){
 if(!a.network.online||!a.providers||p.skill<1||p.finance?.paid||p.work16===day)return;
 const job=Object.keys(a.providers).find(k=>{
  const u=a.providers[k],firm=business(u.firm),s=a.sites[sectors16[k][1]];
  return u.online&&u.last!==day&&firm?.money>5&&s&&dist(p,s)<10&&(day+p.id)%3===0&&u.uses>u.employed;
 });
 if(!job)return;
 const u=a.providers[job],s=a.sites[sectors16[job][1]];
 choices.push({name:sectors16[job][0]+'值班',score:10.5,reason:'经营企业支付现场服务工资',perform:()=>{
  const firm=business(u.firm);if(!firm||firm.money<2||u.last===day)return false;
  if(tileKey(p.x,p.y)!==tileKey(s.x,s.y)){moveToward(p,s.x,s.y,3,'walk');p.last='前往数字服务岗位';return false;}
  const pay=moveCash(firm,p,1.6);
  u.cost+=pay;u.employed++;u.last=day;firm.cost+=pay;
  recordCash(p,pay,sectors16[job][0]+'班薪');finance(p).paid+=pay;finance(p).earned+=pay;
  p.work16=day;p.last=sectors16[job][0]+' · 完成值班';p.skill+=.025;
  s.operator=p.id;s.lastShift=day;s.activity=p.last;s.pay=(s.pay||0)+pay;
  a.network.capacity+=4;return true;
 }});
}
function providerTable16(a){
 return '<h3>数字企业 · 按业务独立核算</h3>'+table15(['业务','经营方','服务次数','收入','成本','差额','付薪班次'],
  Object.entries(a.providers||{}).map(([k,x])=>[sectors16[k][0],business(x.firm)?.name||'停业',x.uses,x.fees,x.cost,x.fees-x.cost,x.employed]))+
  cards15([['订阅期数',a.totals.subscriptions||0],['软件授权',a.totals.licenses||0],['线上求职',a.totals.applications||0],['网络延迟指数',a.network.latency||0]]);
}
function exchangeEquipment16(towns){
 if(day%30)return;
 const fleet=transport.civilFreight?.vehicles;if(!fleet)return;
 for(const v of Object.values(fleet)){
  if(v.state!=='idle'||v.booking||v.service16||v.built>day-120||day-(v.sold16||0)<120)continue;
  const seller=provinceAdministrationTown25(v.town);
  if(!seller||!civilFreightTech(seller)||freightCorridor142(seller)||!onlineFacility16(state16(seller),'garage'))continue;
  if(Object.values(fleet).filter(x=>x.town===seller.id).length<2)continue;
  for(const t of towns){
   if(!civilFreightTech(t)||!farmInputsTradeAllowed158(seller.id,t.id)||!onlineFacility16(state16(t),'garage'))continue;
   const demand=freightCorridor142(t);
   if(!demand||industry15().orders[t.id])continue;
   const road=civilFreightRoad(v.at,demand.terminal);
   if(road.length<2)continue;
   const price=Math.max(2,8-(v.mileage16||0)*.002);
   if(cashFree15(t)<price)continue;
   moveCash(ensureStock(t),ensureStock(seller),price);
   fiscalNote161(t,'二手货车购置',-price);fiscalNote161(seller,'旧车转让',price);
   v.town=t.id;v.home=demand.terminal;v.state='parked';v.sold16=day;
   note16(t,'二手车交接',v.id+' · 从'+seller.name+' 调回');break;
  }
 }
}
function clinicalCompute16(p,t){
 const a=t?.modern16;
 if(!a?.network.online||a.compute<1||a.model<20||!transfer16(t,a,1))return 0;
 a.compute--;metric16(t,'compute');metric16(t,'careJobs');return Math.min(3,Math.max(0,100-p.health));
}
function networkMaintenance16(t,a){
 const q=economy.internet148?.towns?.[t.id];
 if(!q?.node)return;
 const core=internetPart148(t,q.node.core),hub=internetPart148(t,q.node.site);
 if(!core||!hub||!internetCableValid148(core,hub,q.node.path)){
  q.node=null;q.ports={};q.portWork=null;
  note16(t,'节点离线','骨干线路失效，等待重新布线');return;
 }
 if(day%10)return;
 for(const [id,c] of Object.entries(q.ports)){
  const target=internetPart148(t,c.site);
  if(!target||!internetCableValid148(hub,target,c.path))delete q.ports[id];
 }
}
