'use strict';
// Isolated horizontal expansion, first industry only: a private precision-manufacturing branch.
// Legacy a.sites.machine stays the first physical plant. No clone, no global cap increase.
(()=>{
 if(window.districtBranch217)return;
 const mark='machineBranch217',PAY=1.4,SALE=values16.part,K=.5,PRICE=.09;
 const mix={steel:1,rare:1},buildMix={steel:2,wire:1},first={steel:3,wire:1,rare:1};
 const cost=v=>Object.entries(v).reduce((r,[g,n])=>r+values16[g]*n,0),sum=(a,f)=>a.reduce((v,x)=>v+f(x),0),round=(n)=>Math.round(n*1e8)/1e8;
 const origShift=shift16,origTasks=tasks16,origFund=shiftFunding162,origGrid=residual16,origFarmSale=farmMachineAdvance1604,origReinvest=reinvest16,origPS=plantState16;
 function reg(a){return a.industryDistrict217??={schema:1,hist:{days:[],sales:[]},sites:{},retired:{}};}
 function live(t,id){const f=business(id);return f?.tribe===t.id&&registry.get(f.owner)?.alive?f:null;}
 function building(id){return buildings.find(b=>b.id===id);}
 function firmSite(t,f){const b=buildings.find(v=>v.x===f.x&&v.y===f.y&&v.type===({tools:'workshop',food:'farm',wood:'wood'})[f.sector]);return b&&internetOwn148(t,b)?b:null;}
 function primary(t,a){const h=building(a.sites.machine?.id);return h&&h.facility16?.key==='machine'&&internetOwn148(t,h)?h:null;}
 function potential(t,a){return economy.firms.filter(f=>f.tribe===t.id&&['food','wood'].includes(f.sector)&&!f.loan&&!f.rig164?.uses&&f.salesAvg>0&&f.money>=Math.max(12,6*f.wage)+SALE&&!a.farmSales1604?.pending?.[f.id]&&firmSite(t,f)).sort((x,y)=>y.salesAvg-x.salesAvg||x.id-y.id);}
 function owner(t){return economy.firms.filter(f=>f.tribe===t.id&&f.sector==='tools'&&!f.loan&&f.salesAvg>0&&registry.get(f.owner)?.alive&&firmSite(t,f)).sort((x,y)=>y.money-x.money)[0];}
 function operatingFloor(f){return Math.max(12,2*f.wage*Math.max(1,f.posts||0,(companyJobs(f)||[]).length));}
 function budget(){return round(cost(first)+5*PAY+K*PRICE);}
 function recent(a){const h=reg(a).hist;h.days=h.days.filter(d=>d>=day-6);h.sales=h.sales.filter(r=>r.day>=day-29);return h;}
 function pools(t,a){const m=a.branchGrid217;if(!m||m.day<day-1||m.day>day||a.allocated!==m.day)return [];
  const spent=Math.max(0,m.start-a.power);return m.rows.map(r=>({s:building(r.id),left:Math.min(Math.max(0,a.power),Math.max(0,r.n-spent))})).filter(r=>{
   if(!r.s||r.left+1e-8<K||!distributionSite163(r.s)||!internetOwn148(t,r.s))return false;
   const s=v10UtilitySite(r.s),p=registry.get(s.staff);return s.day===m.day&&p?.alive&&commuteOnSite(p,r.s);
  });
 }
 residual16=function(t,energy,rows){const v=origGrid.apply(this,arguments),a=state16(t);let n=a.power;
  const tracked=[];for(const r of rows){const k=Math.min(n,Math.max(0,r.budget||0));if(k>0&&r.station)tracked.push({id:r.station.id,n:k});n-=k;}
  a.branchGrid217={day,start:a.power,rows:tracked};return v;
 };
 function customerList(t,a,skip=new Set()){const list=potential(t,a).filter(f=>!skip.has(f.id));return list.slice(Math.min(list.length,Math.floor(amount16(t,'part'))+3));}
 function canStart(t,a){
  if(!t.knowledge.includes('machinery')||!primary(t,a)||!a.sites.machine.uses||Object.keys(reg(a).sites).length)return false;
  const h=recent(a),buyers=customerList(t,a),f=owner(t),src=primary(t,a);
  const achievableMargin=(3*SALE-cost(mix)-PAY-K*PRICE)*Math.min(60,h.sales.length*2);
  if(achievableMargin<cost(buildMix)+4*PAY||h.days.length<3||new Set(h.sales.map(s=>s.firm)).size<3||buyers.length<3||!f||f.money<operatingFloor(f)+budget()||!pools(t,a).length)return false;
  // Retain sufficient feedstock for one whole incumbent batch as well.
  if(!plantPowered16(a,'machine')||a.power<2*K||!enough16(t,{steel:4,rare:2,wire:1}))return false;
  return {f,src,buyers};
 }
 function plots(t,a,src,buyers){
  const out=[],supply=pools(t,a),def=buildingTypes.plant16_machine;
  const blocked=new Set(Object.values(a.deposits).filter(q=>q.left>0).map(q=>q.key));
  for(let y=Math.max(0,src.y-16);y<=Math.min(H-def.h,src.y+16);y++)for(let x=Math.max(0,src.x-16);x<=Math.min(W-def.w,src.x+16);x++){
   const q={id:'branch217:'+t.id+':'+tileKey(x,y),type:'plant16_machine',x,y},d=dist(src,q);
   if(d<4||!urbanSiteLegal(t,q)||urbanLandFootprint(q.type,q).some(c=>blocked.has(tileKey(c.x,c.y))||railways.has(tileKey(c.x,c.y))))continue;
   if(!supply.some(r=>dist(r.s,q)<=22))continue;
   const score=d*.4+sum(buyers.slice(0,3),f=>dist(f,q))/3;out.push({q,score});
  }
  return out.sort((x,y)=>x.score-y.score||x.q.y-y.q.y||x.q.x-y.q.x);
 }
 function paths(t,a,src,h,buyers){
  const row=pools(t,a).find(r=>Number.isFinite(v10ConnectedUtility(r.s,h,22)));
  if(!row)return null;
  const inbound=farmMachineRoute1604(t,src,h);if(!inbound)return null;
  const valid=buyers.filter(f=>farmMachineRoute1604(t,h,f)).slice(0,3);
  return valid.length===3?{incoming:inbound,buyers:valid,station:row.s.id}:null;
 }
 function charge(f,b,n){if(b.money+1e-8>=n)return true;const diff=n-b.money;if(!f||f.money<operatingFloor(f)+diff)return false;return Math.abs(moveCash(f,b,diff)-diff)<1e-8;}
 function hold(b,f){const o={firm:f.id,owner:f.owner,money:0,day,until:day+45,state:'waiting'};
  if(moveCash(f,o,SALE)!==SALE){moveCash(o,f,o.money);return false;}b.orders.push(o);return true;}
 function carry(path){return {path,depart:day,eta:day+Math.max(1,Math.ceil((path.length-1)/7))};}
 function load(t,a,b,src,parts,path){goodsMove16(t,parts,-1);b.inbound={...carry(path),from:src.id,parts:{...parts},bill:cost(parts)};}
 function start(t,a){
  const q=canStart(t,a);if(!q)return null;
  for(const {q:p} of plots(t,a,q.src,q.buyers)){
   if(!paths(t,a,q.src,p,q.buyers))continue;
   // Make the independent footprint, then prove routes again before charging anything.
   const foot=urbanLandFootprint(p.type,p).map(c=>({c,building:c.building,wood:c.wood,food:c.food,woodCap:c.woodCap,foodCap:c.foodCap})),serial=economy.buildingSerial;
   const site=makeBuilding(p.type,p.x,p.y);if(!site)continue;networkChanged();
   const x=paths(t,a,q.src,site,q.buyers);
   const b={schema:1,key:'machine',id:site.id,town:t.id,firm:q.f.id,owner:q.f.owner,state:'building',money:0,inventory:{steel:0,wire:0,rare:0,part:0},orders:[],uses:0,done:0,need:4,crew:{},purchases:0,constructionCost:0,productionPaid:0,electricPaid:0,kwh:0,manufactured:0,sold:0,sales:0,cogs:0,partCost:0,maintenance:0,newDay:day};
   if(!x||!charge(q.f,b,budget())||!x.buyers.every(f=>hold(b,f))){
    for(const o of b.orders){const f=live(t,o.firm);if(f)moveCash(o,f,o.money);}moveCash(b,q.f,b.money);
    buildings.splice(buildings.indexOf(site),1);for(const {c,...s} of foot)Object.assign(c,s);economy.buildingSerial=serial;routesDirty=true;networkChanged();continue;
   }
   site.branch217={town:t.id,id:site.id,primary:q.src.id};site.stage=5;reg(a).sites[site.id]=b;b.station=x.station;load(t,a,b,q.src,first,x.incoming);
   return b;
  }return null;
 }
 function refund(t,o){const f=live(t,o.firm),p=registry.get(o.owner),to=f?.owner===o.owner?f:p?.alive?p:null;if(to)moveCash(o,to,o.money);else {const a=state16(t);(a.branchClaims217??=[]).push({owner:o.owner,money:o.money});o.money=0;}}
 function at(o){return cells[o.path[o.voyage?.leg||0]];}
 function advance(t,a,b){
  const site=building(b.id),f=live(t,b.firm),src=primary(t,a);
  const usable=!!(site&&internetOwn148(t,site)&&f&&f.owner===b.owner&&firmSite(t,f));
  if(!usable){
   for(const o of b.orders){if(o.state==='shipping')stranded12(goods16.part,1,o.path[o.voyage?.leg||0],t.id,'分厂货物中断');refund(t,o);}
   b.orders=[];if(b.inbound){const pos=b.inbound.path[b.inbound.voyage?.leg||0];for(const [g,n] of Object.entries(b.inbound.parts))stranded12(goods16[g],n,pos,t.id,'分厂供应中断');delete b.inbound;}
   const receiver=f?.owner===b.owner?f:registry.get(b.owner);if(receiver&&Number.isFinite(receiver.money))moveCash(b,receiver,b.money);else { (a.branchClaims217??=[]).push({owner:b.owner,money:b.money});b.money=0;}
   b.state='closed';reg(a).retired[b.id]=b;delete reg(a).sites[b.id];return;
  }
  if(b.inbound){const j=b.inbound,c=at(j);
   if(day>j.depart&&c&&farmMachinePath1604(t,j.path.slice(j.voyage?.leg||0),c,site)&&shipProgress(j,'walk')){
    if(b.money+1e-8<j.bill)throw Error('underfunded incoming branch materials');
    const v=moveCash(b,ensureStock(t),j.bill);b.purchases+=v;fiscalNote161(t,'分厂实收原料款',v);
    for(const [g,n] of Object.entries(j.parts))b.inventory[g]+=n;delete b.inbound;
   }
  }
  for(const o of [...b.orders]){
   const cust=live(t,o.firm),valid=cust&&cust.owner===o.owner&&!cust.rig164?.uses;
   if(!valid||day>o.until){
    if(o.state==='shipping'){
     if(!o.voyage?.leg){b.inventory.part++;b.partCost+=o.unitCost;}
     else stranded12(goods16.part,1,o.path[o.voyage.leg],t.id,'农机分厂运单失效');
    }
    refund(t,o);b.orders.splice(b.orders.indexOf(o),1);continue;
   }
   if(o.state==='waiting'&&b.inventory.part>=1){
    const path=farmMachineRoute1604(t,site,cust);if(!path)continue;
    o.unitCost=b.partCost/b.inventory.part;b.partCost-=o.unitCost;b.inventory.part--;o.state='shipping';Object.assign(o,carry(path));
   }else if(o.state==='shipping'&&day>o.depart){
    const c=at(o);if(!c||!farmMachinePath1604(t,o.path.slice(o.voyage?.leg||0),c,cust)||!shipProgress(o,'walk'))continue;
    const price=moveCash(o,f,o.money);f.sales+=price;f.cost+=o.unitCost;cust.cost+=price;cust.rig164={uses:24,day,branch217:site.id};b.sales+=price;b.cogs+=o.unitCost;b.sold++;
    b.orders.splice(b.orders.indexOf(o),1);metric16(t,'rigSales',1);metric16(t,'branchDelivered217',1);
   }
  }
  if(b.state!=='active'||!src)return;
  if(day%6===t.id%6){const others=new Set(b.orders.map(o=>o.firm));for(const v of customerList(t,a,others).slice(0,Math.max(0,3-b.orders.length)))hold(b,v);}
  const waiting=b.orders.filter(o=>o.state==='waiting').length;
  const req=b.uses<=0?{steel:1}:mix;
  if(waiting>b.inventory.part&&!b.inbound&&!Object.entries(req).every(([k,n])=>b.inventory[k]>=n)&&enough16(t,{steel:(req.steel||0)+1,rare:(req.rare||0)+1})){
   const p=farmMachineRoute1604(t,src,site);if(p&&charge(f,b,cost(req)+PAY+K*PRICE))load(t,a,b,src,req,p);
  }
 }
 function possible(t,a,b,kind){
  const h=building(b.id),f=live(t,b.firm);if(!h||!f||f.owner!==b.owner||!internetOwn148(t,h)||b.last===day||!chargeable(f,b,PAY))return false;
  if(kind==='branchBuild')return b.state==='building'&&b.inventory.steel>=2&&b.inventory.wire>=1;
  if(kind==='branchRepair')return b.state==='active'&&b.uses===0&&b.inventory.steel>=1;
  return b.state==='active'&&b.uses>0&&b.orders.filter(o=>o.state==='waiting').length-b.inventory.part>=3&&b.inventory.steel>=1&&b.inventory.rare>=1&&chargeable(f,b,PAY+K*PRICE)&&pools(t,a).some(r=>Number.isFinite(v10ConnectedUtility(r.s,h,22)));
 }
 function chargeable(f,b,n){return b.money+1e-8>=n||f.money>=operatingFloor(f)+n-b.money;}
 function addJobs(t,a,jobs){for(const b of Object.values(reg(a).sites)){const h=building(b.id);if(!h)continue;const kind=b.state==='building'?'branchBuild':b.uses<=0?'branchRepair':'branchMake';if(possible(t,a,b,kind))jobs.push({kind,key:mark,site:b.id,x:h.x,y:h.y,score:14,label:kind==='branchMake'?'私营分厂 · 实单精密件':kind==='branchBuild'?'私营分厂 · 带薪施工':'私营分厂 · 检修'});}}
 tasks16=function(t,a,hosts){const jobs=origTasks.apply(this,arguments);addJobs(t,a,jobs);return jobs;};
 shiftFunding162=function(t,j){if(j?.key!==mark)return origFund.apply(this,arguments);const a=state16(t),b=reg(a).sites[j.site];return b&&possible(t,a,b,j.kind)?{pay:PAY,grain:0,firm:b}:null;};
 shift16=function(p,t,j){
  if(j?.key!==mark){const oldUses=state16(t).sites.machine?.uses||0,oldCash=p.money,wasElectric=plantPowered16(state16(t),'machine')&&state16(t).power>=K,r=origShift.apply(this,arguments);
   if(r&&wasElectric&&j?.kind==='produce'&&recipes16[j.key]?.[0]==='machine'&&p.money-oldCash>=PAY-1e-8&&oldUses>(state16(t).sites.machine?.uses||0)){
    const h=recent(state16(t));if(!h.days.includes(day))h.days.push(day);
   }return r;
  }
  const a=state16(t),b=reg(a).sites[j.site],f=b&&live(t,b.firm);
  if(!b||!f||!p.alive||p.age<30||p.tribeId!==t.id||p.work16===day||p.finance?.lastShift17?.day===day||p.transitDutyDay143===day||p.utilityDuty182?.day===day||!a.jobs.includes(j)||!possible(t,a,b,j.kind))return false;
  if(tileKey(p.x,p.y)!==tileKey(j.x,j.y)){moveToward(p,j.x,j.y,3,'walk');return false;}
  const power=j.kind==='branchMake'?K:0;if(!charge(f,b,PAY+power*PRICE))return false;
  const pay=moveCash(b,p,PAY);recordCash(p,pay,j.label);finance(p).paid+=pay;finance(p).earned+=pay;
  b.last=day;b.crew[p.id]=(b.crew[p.id]||0)+1;p.work16=day;p.skill+=.04;p.energy=Math.max(0,p.energy-.09);a.jobs.splice(a.jobs.indexOf(j),1);p.last=j.label;
  if(j.kind==='branchBuild'){
   b.done++;b.constructionCost+=pay;if(b.done===b.need){for(const [k,n] of Object.entries(buildMix))b.inventory[k]-=n;b.constructionCost+=cost(buildMix);b.open=day;b.uses=60;b.state='active';}
  }else if(j.kind==='branchRepair'){b.inventory.steel--;b.uses=60;b.maintenance++;b.repairBasis=pay+cost({steel:1});}
  else{
   a.power-=K;b.kwh+=K;const tariff=moveCash(b,ensureStock(t),K*PRICE);fiscalNote161(t,'私营分厂实耗电费',tariff);b.electricPaid+=tariff;
   for(const [g,n] of Object.entries(mix))b.inventory[g]-=n;
   const dep=(b.maintenance?b.repairBasis:b.constructionCost)/60;
   b.partCost+=cost(mix)+pay+tariff+dep;b.inventory.part+=3;b.uses--;b.productionPaid+=pay;b.manufactured+=3;
   a.air+=.4;a.waste+=.12;a.waterPollution=Math.min(100,(a.waterPollution||0)+.3);b.processEmissions=(b.processEmissions||0)+.6;metric16(t,'processEmissions',.6);metric16(t,'part',3);metric16(t,'branchPartMade217',3);metric16(t,'industrialValue',3*values16.part);
  }return true;
 };
 farmMachineAdvance1604=function(t,a,book,o){const r=origFarmSale.apply(this,arguments);
  if(r&&business(o.firm)?.rig164?.order1604===o.id){recent(a).sales.push({day,firm:o.firm,id:o.id});}return r;};
 reinvest16=function(t,a){const r=origReinvest.apply(this,arguments);const b=reg(a);
  for(const q of Object.values(b.sites))advance(t,a,q);
  if(day%6===t.id%6&&!Object.keys(b.sites).length)start(t,a);
  return r;
 };
 plantState16=function(b){if(b?.branch217){const t=provinceAdministrationTown25(b.branch217.town);return t?.modern16?.industryDistrict217?.sites?.[b.id]||null;}return origPS.apply(this,arguments);};
 window.districtBranch217={start,advance,addJobs,canStart,pools,inspect(t,a){const info=canStart(t,a),h=recent(a),ps=info?plots(t,a,info.src,info.buyers):[];return {eligible:!!info,days:h.days,sales:h.sales.length,eligibleBuyers:customerList(t,a).length,owner:owner(t)?.id,funds:owner(t)?.money,available:a.power,pools:pools(t,a).map(r=>[r.s.id,r.left]),oldPower:plantPowered16(a,'machine'),material:[amount16(t,'steel'),amount16(t,'rare'),amount16(t,'wire')],rawPlots:ps.length,possiblePaths:info?ps.filter(x=>paths(t,a,info.src,x.q,info.buyers)).length:0};},version:1};
})();