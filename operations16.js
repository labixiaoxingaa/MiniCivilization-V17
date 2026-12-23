'use strict';

const duties16={
 garage:'车辆保养',cold:'冷链保鲜',industrialPark:'园区供料',exchange:'交换机值班',
 treatment:'处理工业废水',office:'发布软件服务',lab:'实验复测',repairWorks:'设备翻修',
 depot:'仓储调度',coach:'城际调度',railhub:'铁路装卸',harbor:'码头值班',airport:'民航保障',
 electricRail:'牵引供电',speedRail:'高速列车检修',cable:'海缆巡检',fuelStop:'油料调运',charge:'电池充电'
};
function onlineFacility16(a,key){
 return siteActive16(a,key)&&a.sites[key].until>=day;
}
function addServices16(t,a,tasks){
 for(const [key,label] of Object.entries(duties16)){
  const s=a.sites[key];
  if(!siteActive16(a,key)||!plantPowered16(a,key)||s.until>=day||a.power<.2)continue;
  if(key==='treatment'&&!(a.waterPollution>0))continue;
  if(key==='lab'&&!a.compute)continue;
  if(key==='fuelStop'&&amount16(t,'fuel')<1)continue;
  if(key==='office'&&!a.network.online)continue;
  tasks.push({kind:'service',site:s.id,key,x:s.x,y:s.y,label,score:8.8+(day-s.built)%7*.32});
 }
}
function serviceShift16(t,a,j,p){
 const key=j.key,s=a.sites[key];
 if(!siteActive16(a,key)||a.power<.2||s.until>=day)return false;
 if(key==='lab'){
  if(a.compute<1)return false;
  a.compute--;metric16(t,'compute');p.science=(p.science||0)+.25;
  a.prototype=(a.prototype||0)+1;
 }
 if(key==='treatment'){
  const clean=Math.min(a.waterPollution||0,5);
  a.waterPollution-=clean;a.water=Math.min(8,a.water+clean*.5);metric16(t,'cleanWater',clean);
 }
 if(key==='repairWorks'){
  const worn=Object.entries(a.sites).filter(([k,x])=>x.uses<15&&k!==key).sort((x,y)=>x[1].uses-y[1].uses)[0];
  if(worn&&amount16(t,'part')>=1){
   goodsMove16(t,{part:1},-1);worn[1].uses+=30;worn[1].repairs++;worn[1].repaired16=day;
  }
 }
 if(key==='office'){
  a.software=(a.software||0)+1;
  metric16(t,'software');
 }
 a.power-=.2;s.until=day+10;siteWork16(t,a,key);
 return true;
}
function batchOutput16(t,a,key,out,p){
 const s=a.sites[key];
 const result={...out};
 if(out.chip){
  const quality=clamp(.58+Math.min(.14,p.skill*.02)+Math.min(.12,(s.shifts||0)*.01)+
    .07*Number(onlineFacility16(a,'lab'))+.08*(t.grid?.deliveryRatio||0)-.002*a.air,.25,1);
  s.yield=quality;
  s.carry=(s.carry||0)+quality*out.chip;
  result.chip=Math.floor(s.carry);s.carry-=result.chip;
  goodsMove16(t,{scrap:out.chip-result.chip},1);
 }
 s.lastBatch=result;
 const waste=key==='recovery'?0:totalOf(Object.values(result),v=>v)*.1;
 a.waterPollution=Math.min(100,(a.waterPollution||0)+waste);
 metric16(t,'processEmissions',waste*2);
 return result;
}
function cloudMarket16(t,a){
 const hub=a.sites.center;
 if(!siteActive16(a,'center')||!a.network.online||!a.compute)return;
 const queue=a.queue??=[];
 for(const f of economy.firms){
  if(f.tribe!==t.id||f.money<5||f.salesAvg<=0||f.design16>=day||queue.some(j=>j.firm===f.id))continue;
  if((day+f.id)%5===0)queue.push({firm:f.id,day,kind:f.sector==='food'?'农情预测':f.sector==='tools'?'工程设计':'物流调度'});
 }
 while(queue.length&&day-queue[0].day>12)queue.shift();
 hub.capacity=12+Number(onlineFacility16(a,'exchange'))*12;
 hub.stored=Math.min(hub.capacity,(hub.stored||0)*.94);
 for(let n=0;n<2&&queue.length&&a.compute>0&&hub.stored<hub.capacity;n++){
  const j=queue[0],f=business(j.firm);
  if(!f||f.tribe!==t.id||f.money<4){queue.shift();continue;}
  if(!transfer16(t,a,2))break;
  queue.shift();a.compute--;hub.stored++;metric16(t,'compute');
  const fee=serviceTrade16(t,'cloud',f,.45);
  f.design16=day+4;f.cloudJob16=j.kind;
  metric16(t,'cloudFees',fee);
  if(j.kind==='农情预测')a.forecastUntil=day+5;
  if(j.kind==='物流调度')a.dispatchUntil=day+4;
 }
}
function operateServices16(t,a){
 a.waterPollution=Math.max(0,(a.waterPollution||0)*.993);
 a.soil=clamp(a.soil+a.waterPollution*.002,0,100);
 a.network.capacity+=a.network.online&&onlineFacility16(a,'exchange')?48:0;
 a.network.latency=1+Math.ceil(10*a.network.traffic/Math.max(1,a.network.capacity));
 if(onlineFacility16(a,'cold')&&a.power>=.25){
  const hold=Math.min(10,Math.max(0,commons(t).grain||0));
  a.coldStock=0;
  if(hold>0){a.power-=.25;a.coldStock=hold;metric16(t,'coldUnits',hold);}
 }else a.coldStock=0;
 if(onlineFacility16(a,'industrialPark')&&day%4===0){
  const f=economy.firms.find(x=>x.tribe===t.id&&x.sector==='tools'&&x.inputs<3&&x.money>5);
  if(f&&amount16(t,'wood')>6){
   const fee=moveCash(f,ensureStock(t),1);
   goodsMove16(t,{wood:1},-1);f.inputs++;f.cost+=fee;
   fiscalNote161(t,'园区供料',fee);
  }
 }
 providers16(t,a);licenseDay16(t,a);cloudMarket16(t,a);
 const stations=Object.values(transport.civilFreight?.vehicles||{}).filter(v=>v.town===t.id);
 for(const v of stations){
  if(v.booking||v.state!=='idle')continue;
  if(v.mileage16>=2400){
   goodsMove16(t,{scrap:4},1);metric16(t,'retired');
   delete transport.civilFreight.vehicles[v.id];
   note16(t,'车辆退役',v.id+' · 累计 '+v.mileage16+' 格');
  }else if(!v.motor16&&siteActive16(a,'auto')&&amount16(t,'motor')>=1){
   goodsMove16(t,{motor:1},-1);v.motor16=day;siteWork16(t,a,'auto');
  }
 }
 if(day%30===0){
  const local=economy.firms.filter(f=>f.tribe===t.id&&f.sector==='tools');
  const seller=local.find(f=>f.capital16?.uses>0&&f.money<3);
  const buyer=local.find(f=>f!==seller&&!f.capital16?.uses&&f.money>10);
  if(seller&&buyer){
   const price=moveCash(buyer,seller,Math.max(.5,seller.capital16.uses*.12));
   buyer.cost+=price;seller.sales+=price;buyer.capital16=seller.capital16;delete seller.capital16;
   note16(t,'二手设备转让',seller.name+' → '+buyer.name+' · '+moneyText(price));
  }
 }
}
function trainBudget16(l){
 const t=provinceAdministrationTown25(l.town),a=t?.modern16;
 if(!a)return l.rate;
 if(l.mode!=='train')return l.rate+Number(onlineFacility16(a,'coach'));
 if(a.power<.25||!onlineFacility16(a,'electricRail'))return l.rate;
 const express=onlineFacility16(a,'speedRail')&&a.power>=.6;
 a.power-=express?.6:.25;
 metric16(t,express?'express':'electricTrips');
 return l.rate*(express?2.4:1.5);
}
function waterPath16(from,to){
 const shore=s=>{
  const result=[];
  const b=buildings.find(x=>x.id===s.id);if(!b)return result;
  for(let x=b.x-1;x<=b.x+b.w;x++)for(let y=b.y-1;y<=b.y+b.h;y++)
   if(cellAt(x,y)?.water)result.push(tileKey(x,y));
  return result;
 };
 const queue=shore(from),targets=new Set(shore(to)),seen=new Map(queue.map(k=>[k,-1]));
 for(let i=0;i<queue.length;i++){
  const k=queue[i];
  if(targets.has(k)){
   const path=[];for(let n=k;n!==-1;n=seen.get(n))path.push(n);
   return path.reverse();
  }
  const c=cells[k];
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=c.x+dx,y=c.y+dy,next=tileKey(x,y);
   if(cellAt(x,y)?.water&&!seen.has(next)){seen.set(next,k);queue.push(next);}
  }
 }
 return [];
}
function intercityDay16(towns){
 for(const t of towns){
  const a=t.modern16;
  if(!a.network.online||!onlineFacility16(a,'cable'))continue;
  const routes=a.network.marine??={};
  for(const u of towns){
   const b=u.modern16;
   if(u.id<=t.id||!b.network.online||!onlineFacility16(b,'cable')||!farmInputsTradeAllowed158(t.id,u.id))continue;
   let route=routes[u.id];
   if(route&&(route.from!==a.sites.cable.id||route.to!==b.sites.cable.id)){delete routes[u.id];route=null;}
   if(!route&&day%10===0){
    const path=waterPath16(a.sites.cable,b.sites.cable);
    if(path.length<2)continue;
    const cost=Math.ceil(path.length/20);
    if(amount16(t,'wire')<cost||amount16(u,'wire')<cost)continue;
    goodsMove16(t,{wire:cost},-1);goodsMove16(u,{wire:cost},-1);
    route=routes[u.id]={path,from:a.sites.cable.id,to:b.sites.cable.id,units:0};
   }
   if(!route||b.network.traffic>=b.network.capacity||!transfer16(t,a,1))continue;
   transfer16(u,b,1);route.last=day;route.units++;
   for(const q of [t,u]){q.modern16.network.exchangeUntil=day+3;metric16(q,'transfers');}
  }
 }
}
function shippingRoute16(s,t,origin,dest){
 const a=s.modern16,b=t.modern16;
 if(!a||!b)return null;
 for(const key of ['airport','harbor']){
  if(!onlineFacility16(a,key)||!onlineFacility16(b,key))continue;
  const from=a.sites[key],to=b.sites[key];
  const air=key==='airport',fuel=air?2:.5;
  if(amount16(s,'fuel')<fuel||air&&dist(from,to)<35)continue;
  const first=retailRoute(origin,from),end=retailRoute(to,dest);
  if(!first.length||!end.length)continue;
  const path=air?[tileKey(from.x,from.y),tileKey(to.x,to.y)]:waterPath16(from,to);
  if(path.length<2)continue;
  const days=Math.ceil((first.length+end.length)/7)+Math.ceil((air?dist(from,to):path.length)/(air?48:12));
  return {key,from:from.id,to:to.id,path,days,fuel};
 }
 return null;
}
function routeValid16(o,t,s){
 const route=o.route16;
 if(!route)return farmInputsRecordedPath158(o.path,o.from,o.to);
 return farmInputsTradeAllowed158(s.id,t.id)&&s.modern16?.sites[route.key]?.id===route.from&&
  t.modern16?.sites[route.key]?.id===route.to;
}
function routeAdvance16(o){
 if(!o.route16)return shipProgress(o,'walk');
 const r=o.route16;
 o.voyage??={leg:0};
 o.voyage.leg=Math.min(o.path.length-1,Math.floor((day-o.depart)*(o.path.length-1)/r.days));
 return day>=o.eta;
}
