'use strict';

function thermalDispatch163(t,a){
 const plant=buildings.find(b=>b.id===a.sites.turbine.id);
 if(!plant||!internetOwn148(t,plant))return false;
 return buildings.some(b=>{
  if(!distributionSite163(b)||v9SiteTown(b)!==t.id)return false;
  const s=v10UtilitySite(b),worker=registry.get(s.staff);
  return s.day===day&&worker?.alive&&(typeof infraGridOnSite212==="function"?infraGridOnSite212(worker,b,s):commuteOnSite(worker,b))&&Number.isFinite(v10ConnectedUtility(b,plant,22));
 });
}
function gridProduction16(t,base){
 const a=state16(t);
 if(a.gridDay===day)return base+a.generated;
 a.gridDay=day;
 let added=0;
 const supply=(key,n)=>{
  added+=n;siteWork16(t,a,key);metric16(t,key+'Kwh',n);
 };
 if(siteActive16(a,'wind'))supply('wind',4+3*Math.sin(day*.48+t.id));
 if(siteActive16(a,'solar'))supply('solar',4+2*Math.sin((day-10)*Math.PI/60));
 if(siteActive16(a,'turbine')&&amount16(t,'carbon')>=1&&thermalDispatch163(t,a)){
  goodsMove16(t,{carbon:1},-1);supply('turbine',12);a.air+=.9;
 }
 if(siteActive16(a,'reactor')&&a.water>=2&&amount16(t,'rare')>=.1){
  a.water-=2;goodsMove16(t,{rare:.1},-1);supply('reactor',36);
 }
 a.generated=added;
 return base+added;
}
function balanceGrid16(){
 const towns=activeTribes().filter(t=>t.grid&&t.modern16?.gridDay===day);
 for(const t of towns){
  const a=t.modern16,g=t.grid;
  const release=Math.min(Math.max(0,g.demand-g.kwh),a.battery,8);
  a.battery-=release;g.kwh+=release;
 }
 for(const buyer of towns){
  const a=buyer.modern16,g=buyer.grid;
  if(!siteActive16(a,'converter')||g.kwh>=g.demand)continue;
  for(const seller of towns){
   if(g.kwh>=g.demand)break;
   if(!siteActive16(seller.modern16,'converter')||!farmInputsTradeAllowed158(buyer.id,seller.id))continue;
   const start=a.sites.converter,end=seller.modern16.sites.converter;
   const distance=dist(start,end);
   if(distance>50)continue;
   const efficiency=1-distance*.004;
   const n=Math.min(8,seller.grid.kwh-seller.grid.demand,(g.demand-g.kwh)/efficiency,cashFree15(buyer)/.09);
   if(n<=0)continue;
   const route=tradePath16(start,end);
   if(!farmInputsRecordedPath158(route,buyer.id,seller.id))continue;
   const fee=moveCash(ensureStock(buyer),ensureStock(seller),n*.09);
   fiscalNote161(buyer,'购入电力',-fee);fiscalNote161(seller,'售电',fee);
   seller.grid.kwh-=n;g.kwh+=n*efficiency;
   a.powerRoute=route;metric16(buyer,'importsKwh',n*efficiency);metric16(seller,'exportsKwh',n);
  }
 }
 for(const t of towns)t.grid.ratio=t.grid.demand?Math.min(1,t.grid.kwh/t.grid.demand):0;
}
function residual16(t,energy,spareStations){
 const a=state16(t);
 const available=Math.min(Math.max(0,energy),totalOf(spareStations,o=>Math.max(0,o.budget)));
 const power=Math.min(6,available);
 a.power=power;
 const charge=siteActive16(a,'battery')?Math.min(24-a.battery,(available-power)*.9):0;
 a.battery+=charge;
 let used=power+charge/.9;
 for(const o of spareStations){
  const n=Math.min(o.budget,used);o.s.used+=n;used-=n;
 }
 a.allocated=day;
 metric16(t,'industrialSupply',power);
}
function networkStart16(t,a){
 networkMaintenance16(t,a);
 const q=economy.internet148?.towns?.[t.id],net=a.network;
 const hub=q?.node&&internetPart148(t,q.node.site);
 net.online=!!(hub&&internetOnline148(t,q.node)&&(internetSitePower148(t,hub)||a.power>=.1));
 if(net.online&&!internetSitePower148(t,hub))a.power-=.1;
 net.hub=hub?.id;net.traffic=0;net.capacity=net.online?6+Number(siteActive16(a,'radio'))*18+Number(siteActive16(a,'center'))*30:0;
 net.links??={};
 if(!net.online)return;
 const operator=economy.firms.filter(f=>f.tribe===t.id&&f.sector==='tools').sort((x,y)=>y.salesAvg-x.salesAvg)[0];
 net.operator=operator?.id;
 if(net.operator&&siteActive16(a,'radio')&&day%10===0)siteWork16(t,a,'radio');
}
function transfer16(t,a,n){
 if(!a.network.online||a.network.traffic+n>a.network.capacity)return false;
 a.network.traffic+=n;a.network.latency=1+Math.round(20*(a.network.traffic/a.network.capacity)**2);metric16(t,'traffic',n);return true;
}
function links16(t,a,towns){
 if(!a.network.online||!siteActive16(a,'radio'))return;
 const hub=internetPart148(t,a.network.hub);
 if(!hub)return;
 for(const u of towns){
  const b=u.modern16;
  if(t.id>=u.id||!b?.network.online||!siteActive16(b,'radio')||!farmInputsTradeAllowed158(t.id,u.id))continue;
  const end=internetPart148(u,b.network.hub);
  if(!end)continue;
  let link=a.network.links[u.id];
  const satellite=a.orbitUntil>=day&&b.orbitUntil>=day&&a.orbits.some(o=>o.kind==='通信')&&b.orbits.some(o=>o.kind==='通信');
  if(link&&(!internetCableValid148(hub,end,link.path)||!farmInputsRecordedPath158(link.path,t.id,u.id))){
   delete a.network.links[u.id];link=null;
  }
  if(!link&&!satellite&&day%5===0){
   const path=internetGraph148(hub,end,90);
   if(!farmInputsRecordedPath158(path,t.id,u.id))continue;
   const wire=Math.ceil(path.length/18);
   if(amount16(t,'wire')<wire||amount16(u,'wire')<wire)continue;
   goodsMove16(t,{wire},-1);goodsMove16(u,{wire},-1);
   link=a.network.links[u.id]={path,day,last:-1,units:0};
   note16(t,'骨干网接通',t.name+' ↔ '+u.name);
  }
  if(!link&&!satellite)continue;
  if(b.network.traffic>=b.network.capacity||!transfer16(t,a,1))continue;
  transfer16(u,b,1);
  if(link){link.last=day;link.units++;}
  for(const town of [u,t]){
   const d=town.modern16;
   d.network.exchangeUntil=day+3;metric16(town,'transfers');
   if(d.compute>0&&d.model>=20){
    d.compute--;d.forecastUntil=day+7;metric16(town,'predictions');metric16(town,'compute');
   }
  }
 }
}
function remoteChoice16(p,t,a,choices){
 const net=a.network;
 if(!net.online||!p.home||p.session16>=day-3||net.traffic>=net.capacity)return;
 const home=lineageDwelling(p.home);
 if(!home||!commuteOnSite(p,home)||!internetSitePower148(t,home))return;
 const q=economy.internet148.towns[t.id];
 const port=Object.values(q.ports).find(x=>x.site===home.id);
 const radio=a.sites.radio;
 if(!((port&&internetCableValid148(internetPart148(t,net.hub),home,port.path))||
   siteActive16(a,'radio')&&dist(radio,home)<=14))return;
 const employer=business(p.finance?.job);
 const work=employer?.tribe===t.id&&employer.sector==='tools'&&employer.money>=5&&a.compute>0&&
  educationOf(p)>=1.5&&employer.remote16!==day;
 const need=!p.terminal16;
 if(need&&(amount16(t,'terminal')<1||discretionaryCash148(p)<3))return;
 if(!work&&!need&&discretionaryCash148(p)<1)return;
 choices.push({name:need?'购买家庭终端':work?'远程设计':'家庭网络服务',score:need?9:work?10:6,
  reason:'家庭通电、终端与网络容量可用',perform:()=>{
   if(need&&amount16(t,'terminal')<1)return false;
   if(!need&&!work&&!subscription16(t,p))return false;
   if(!need&&work&&(employer.remote16===day||a.compute<=0||employer.money<5))return false;
   if(!transfer16(t,a,1))return false;
   if(need){
    goodsMove16(t,{terminal:1},-1);p.terminal16={day,uses:80};
    const paid=moveCash(p,ensureStock(t),3);recordCash(p,-paid,'购入终端');fiscalNote161(t,'终端销售',paid);
    p.last='购入家庭终端';
   }else{
    if(work){
     a.compute--;metric16(t,'compute');employer.remote16=day;employer.design16=day+4;
     const wage=moveCash(employer,p,Math.min(employer.wage,3));
     employer.cost+=wage;finance(p).paid+=wage;finance(p).earned+=wage;recordCash(p,wage,'远程设计班薪');
     p.last='远程提交工艺设计';metric16(t,'remote');
    }else{
     remoteServices16(t,p);
    }
    if(--p.terminal16.uses<=0){delete p.terminal16;goodsMove16(t,{scrap:1},1);}
   }
   metric16(t,'queries');p.session16=day;return true;
  }});
}
function orbit16(t){
 const a=state16(t);
 const roles=['通信','气象','遥感','导航','科研'];
 const kind=roles[(a.totals.launches||0)%roles.length];
 a.orbits.push({kind,start:day,until:day+1440});
 metric16(t,'launches');note16(t,'卫星入轨',kind+'卫星');
}
function fleetTrip16(v,path){
 const t=provinceAdministrationTown25(v.town);
 if(!t)return;
 const a=state16(t);
 const navigation=(a.orbitUntil>=day&&a.orbits.some(o=>o.kind==='导航')?2:0)+Number(!!v.motor16)+Number(onlineFacility16(a,'depot'));
 if(!a.sites.auto)return;
 if(onlineFacility16(a,'fuelStop')&&amount16(t,'fuel')>=.5){
  sitePulse16(t,'fuelStop','燃油补给',v.id);
  goodsMove16(t,{fuel:.5},-1);a.air+=.08;return 9+navigation;
 }
 if(a.power>=.5&&siteActive16(a,'battery')&&onlineFacility16(a,'charge')){
  sitePulse16(t,'charge','充电',v.id);
  a.power-=.5;return 8+navigation;
 }
 return 4;
}
function daily16(){
 const towns=activeTribes();
 commercialDay16(towns);
 for(const t of towns){
  const a=state16(t);
  if(a.open===day)continue;
  recoveryDay162(t);
  a.open=day;a.jobs=[];a.powerRoute=null;a.air=clamp(a.air*.98,0,100);a.soil=clamp(a.soil*.998+a.waste*.005,0,100);
  if(a.allocated!==day-1)a.power=0;
  if(a.allocated!==day-1||!siteActive16(a,'center'))a.compute=0;
  a.compute=Math.min(a.compute||0,12);a.model??=0;
  a.care??=0;a.productivity??=0;a.foodSecurity??=1;
  a.orbits=a.orbits.filter(o=>o.until>=day);
  if(!a.orbits.length)a.orbitUntil=-1;
  if(a.orbitUntil>=day&&a.orbits.some(o=>o.kind==='遥感'))a.surveyBonus=day+14;
  if(a.orbitUntil>=day&&a.orbits.some(o=>o.kind==='科研'))a.orbitStudy=day+14;
  if(siteActive16(a,'ground')&&t.knowledge.includes('satellite')&&spaceBase(t)&&
     a.orbits.length<5&&(a.lastLaunch??-240)<=day-240&&enough16(t,{steel:1,payload:1,fuel:4})&&cashFree15(t)>=6){
   const crew=livingMembers(t).find(p=>p.age>=30&&p.skill>=2&&commuteOnSite(p,spaceBase(t))&&!p.hunger);
   if(crew){
    goodsMove16(t,{steel:1,payload:1,fuel:4},-1);
    const pay=moveCash(ensureStock(t),crew,6);
    recordCash(crew,pay,'卫星发射班薪');finance(crew).earned+=pay;finance(crew).paid+=pay;
    fiscalNote161(t,'卫星发射班薪',-pay);launchRocket(t,'satellite');a.lastLaunch=day;
   }
  }
  if(a.orbitUntil>=day&&a.orbits.some(o=>o.kind==='气象'))a.forecastUntil=day+4;
  if(day%30===0)householdGrant16(t,a,livingMembers(t));
  if(!t.knowledge.includes('materials16')){
   networkStart16(t,a);
   if(t.knowledge.includes('metal')&&t.recovery162?.demand>=18&&amount16(t,'metal')<metalTarget164(t)){
    const site=hosts16(t).find(b=>b.type==='workshop');
    if(site){
     if(!a.surveyed||day%60===0){deposits16(t,a);a.surveyed=day;}
     const push=(kind,key,b,label)=>a.jobs.push({kind,key,site:b.id,x:b.x,y:b.y,label,score:12});
     for(const [key,n] of [['iron',2],['carbon',1]]){
      if(amount16(t,key)>=n)continue;
      const d=a.deposits[key],c=d&&cells[d.key];
      if(d?.left>0&&c&&!c.building&&cellTribe(c)?.id===t.id)push('mine',key,c,'采集'+goods16[key]);
     }
     if(enough16(t,{iron:2,carbon:1}))push('smelt','metal',site,'工坊小炉冶炼');
    }
   }
   continue;
  }
  initEstates16(t,a);
  const hosts=hosts16(t);
  if(!a.surveyed||day%60===0){deposits16(t,a);a.surveyed=day;}
  for(const b of buildings){
   if(b.type!=='well'||!internetOwn148(t,b)||a.water>=8)continue;
   const s=v10UtilitySite(b),n=Math.min(1,Math.max(0,s.tank-12),8-a.water);
   s.tank-=n;a.water+=n;
  }
  if(siteActive16(a,'recovery')&&a.power>=.25&&a.waste>=1){
   a.waste--;a.power-=.25;a.air=Math.max(0,a.air-.6);goodsMove16(t,{scrap:1},1);siteWork16(t,a,'recovery');
  }
  reinvest16(t,a);
  networkStart16(t,a);
  a.jobs=tasks16(t,a,hosts);
  operateServices16(t,a);
 }
 for(const t of towns)links16(t,state16(t),towns);
 intercityDay16(towns);exchangeEquipment16(towns);
}
function close16(){
 const groups=householdGroups();
 const beds=new Map(),residents=new Map();
 for(const p of people){
  if(!residents.has(p.tribeId))residents.set(p.tribeId,[]);
  residents.get(p.tribeId).push(p);
 }
 analyzeIncome16(residents);
 for(const b of buildings){
  if(b.type!=='house')continue;
  const id=v9SiteTown(b);
  beds.set(id,(beds.get(id)||0)+Math.max(0,homeSize(b)-(groups.get(b.id)?.length||0)));
 }
 for(const t of tribes){
  const m=residents.get(t.id);
  if(!m?.length)continue;
  const a=state16(t);
  a.freeBeds=beds.get(t.id)||0;economyClose16(t,m,groups);
  a.previous=a.stats;a.stats={};
 }
}
