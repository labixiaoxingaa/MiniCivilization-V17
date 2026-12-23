'use strict';
const EXTERNAL_SIZE27=3;
function externalMigrationBook27(){
 return {enabled:true,next:120,year:0,used:0,issued:0,people:0,households:0,turnedBack:0,roadRations:0,cargoIn:0,cashIn:0,job:null,recent:[]};
}
function externalRoutes17(b){
 return b?[...(b.job?[b.job]:[]),...(b.routes17||[])]:[];
}
function externalHeldBeds27(home){
 return home&&externalRoutes17(economy.externalMigration27).some(j=>j.home===home.id)?EXTERNAL_SIZE27:0;
}
function externalTownReady27(t,m=livingMembers(t)){
 if(m.length<6||plague||!t||!m.some(p=>p.age>=30&&p.health>=50))return false;
 const hungry=m.filter(p=>p.hunger||p.food<foodNeed(p)).length;
 const food=totalOf(m,p=>Math.min(p.food,6))/m.length;
 return hungry/m.length<=.15&&food>=2.35&&(t.warFatigue||0)<=4.25;
}
// A resident owner can let excess rooms. Leave one unreserved bed for the host.
function externalHost17(t,b){
 const owner=b&&!b.urban?homeRoomOwner26(b):null;
 return !b?.urban&&owner?.alive&&owner.home===b.id&&owner.tribeId===t.id&&!owner.hunger&&
  !owner.urbanMove&&!lineageInTransit(owner)&&owner.age>=30&&
  (owner.ambition>.35||owner.kind>.55)&&t.knowledge.includes('trade')&&
  lineageVacancy(b,0,0,null,true)>=EXTERNAL_SIZE27+1?owner:null;
}
function externalHousingAllowed27(t,b){
 if(!b||b.type!=='house'||cellTribe(cellAt(b.x,b.y))?.id!==t.id)return false;
 const h=economy.valley?.houses?.[b.id];
 if(b.urban)return b.urban.town===t.id&&Number.isFinite(b.urban.fee)&&b.urban.fee<=2;
 if(externalHost17(t,b))return true;
 return !registry.get(b.deed14?.owner)?.alive&&!residentsAtHome182(b.id).length&&!registry.get(h?.owner)?.alive&&!h?.crop&&!h?.seed&&!h?.store&&!economy.lineage?.titles?.[b.id];
}
function externalEntryRoute27(b){
 const ends=b.x<W/2?[0,W-1]:[W-1,0],end=tileKey(b.x,b.y);
 for(const x of ends){
  for(const dy of [0,-5,5,-10,10,-17,17]){
   const y=clamp(b.y+dy,1,H-2),c=cellAt(x,y);
   if(!c||c.water||c.building||groundHeight(c.x,c.y)>.45)continue;
   const path=travelPath(tileKey(x,y),end,1);
   if(path.length>=2&&path.length<=Math.min(W+H,115))return path;
  }
 }
 return [];
}
function externalOffer27(){
 const towns=activeTribes().map(t=>({t,m:livingMembers(t)})).filter(({t,m})=>externalTownReady27(t,m));
 const candidates=[];
 for(const {t,m} of towns){
  for(const b of buildings){
   if(externalHeldBeds27(b)||!externalHousingAllowed27(t,b)||lineageVacancy(b)<EXTERNAL_SIZE27)continue;
   const workers=m.filter(p=>p.age>=30&&dist(p,b)<=12);
   const anchors=buildings.filter(g=>['farm','market','workshop'].includes(g.type)&&dist(g,b)<=11);
   if(!workers.length||!anchors.length)continue;
   const demand=1-m.filter(p=>p.age>=30&&p.age<=90).length/m.length;
   const draw=t.modern16;
   const realIncome=draw?.income/Math.max(.01,quote(t,'food'))||0;
   const rating=4*(draw?.metro17?.capacity||0)+Math.min(2,realIncome)+(draw?.care||0)+2*demand+Math.min(2,workers.length/4)+Math.min(2,anchors.length/2)-dist(b,t)*.06;
   candidates.push({t,b,rating,anchors});
  }
 }
 for(const offer of candidates.sort((a,b)=>b.rating-a.rating||a.b.id-b.b.id).slice(0,10)){
  const {b,anchors}=offer;
  if(!anchors.some(g=>urbanRoadWalk(b,g)<=20))continue;
  const path=externalEntryRoute27(b);
  if(path.length)return {...offer,path};
 }
 return null;
}
function externalTrace27(b,j,action,reason,delta={}){
 const e={day,id:j.id,town:j.to,home:j.home,action,steps:j.at,reason,...delta};
 b.recent.unshift(e);if(b.recent.length>16)b.recent.length=16;
 worldTrace('外来迁入',{subject:'外来家庭 '+j.id,action,reason,delta,links:{town:j.to,home:j.home,journey:j.id}});
}
function externalStart27(b,offer){
 if(!offer||externalHeldBeds27(offer.b)||b.used>=migrationLimit28()||people.length+(externalRoutes17(b).length+1)*EXTERNAL_SIZE27>MAX_POP)return false;
 const n=++b.issued,len=offer.path.length-1,travel=Math.ceil(len/5);
 const j={id:n,to:offer.t.id,home:offer.b.id,path:offer.path,at:0,start:day,last:day,due:day+travel+5,
  supplies:2.6*(travel+5),cash:offer.b.urban||externalHost17(offer.t,offer.b)?5:0,ages:[34+(day+n*3)%15,36+(day+n*7)%14,3+(day+n*9)%13]};
 if(!b.job)b.job=j;else (b.routes17??=[]).push(j);
 b.used++;
 externalTrace27(b,j,'边界登记候迁','看过接纳聚落的就业、口粮和真实空房；家庭自带途中口粮，暂未计为谷内人口。',{beds:EXTERNAL_SIZE27});
 return true;
}
function externalArrive27(b,j,t,site){
 if(j.at!==j.path.length-1||j.path[j.at]!==tileKey(site.x,site.y)||people.length+EXTERNAL_SIZE27>MAX_POP)return false;
 if(lineageVacancy(site,0,0,null,true)<EXTERNAL_SIZE27)return false;
 const v=lifeBook(),fee=site.urban?.fee??(externalHost17(t,site) ? .6 : 0);if(j.cash<fee+2.5&&fee>0)return false;
 const clan=ancestries[j.id%ancestries.length].id;
 const cohort=j.ages.map((age,i)=>{
  const p=newPerson(site.x+(i%Math.min(2,site.w)),site.y,i%2);
  Object.assign(p,{age,home:site.id,tribeId:t.id,arrived:day,ageDays:0,ancestry:clan,lineage:[clan],
   food:i===2?j.supplies*.25:j.supplies*.375,wood:0,tools:0,money:i===0?j.cash:0,health:96,activity:'外来落户',
   science:0,defenseContributions:0,diplomacyContributions:0,actionHistory:[],last:'随家庭步行抵达',originStory:'地图外迁入家庭 '+j.id});
  finance(p);return p;
 });
 const [a,c,k]=cohort;a.partner=c.id;c.partner=a.id;a.partners=[c.id];c.partners=[a.id];
 a.relations[c.id]=c.relations[a.id]=.9;linkParents(k,[a,c]);
 if(fee>0){
  const paid=rent14(t,site,a,fee);recordCash(a,-paid,'住房使用费');
  const book=urbanLandBook(),id=++book.serial;
  book.leases[id]={id,town:t.id,house:site.id,people:cohort.map(p=>p.id),payer:a.id,fee,origin:null,due:day+10,unpaid:0};
  book.rent+=paid;
 }
 people.push(...cohort);
 const l=lineageBook();for(const p of cohort)lineagePerson(p).external=true;
 l.external+=cohort.length;
 v.arrivals+=cohort.length;t.incoming=(t.incoming||0)+cohort.length;
 economy.newcomers=(economy.newcomers||0)+cohort.length;
 b.people+=cohort.length;b.households++;b.cargoIn+=j.supplies;b.cashIn+=j.cash;
 flow11('externalArrivalFood27',j.supplies);flow11('externalArrivalCash27',j.cash);
 externalTrace27(b,j,'一家人实际落户','走完当日仍可通行的路径，交接真实床位；年龄与亲子关系保留。',{people:cohort.length,travelDays:day-j.start,importedFood:j.supplies});
 return true;
}
function externalAdvance27(b,j=b.job){
 if(!j||j.last>=day)return;
 const t=tribes.find(t=>t.id===j.to),site=lineageDwelling(j.home);
 j.last=day;
 const ration=Math.min(j.supplies,calendarDay()>=calendarGate169(91)?2.45:2.15);
 j.supplies-=ration;b.roadRations+=ration;
 const cancel=reason=>{j.finished17=true;b.turnedBack++;externalTrace27(b,j,'取消迁入申请',reason);};
 if(day>j.due||j.supplies<2.15||!t||!externalHousingAllowed27(t,site)||lifeBook().closed){
  cancel('期限、口粮或接纳住房条件已不满足；家庭未纳入谷内人口。');return;
 }
 if(plague)return;
 if(routesDirty)networkChanged();
 const from=j.path[0],end=j.path.at(-1);
 for(let k=0;k<5&&j.at<j.path.length-1;k++){
  const a=j.path[j.at],c=j.path[j.at+1];
  if(!shipCanStep(a,c,'walk',from,end)){
   const fresh=travelPath(a,end,1);
   if(fresh.length>1&&fresh.length<=5*(j.due-day+1))j.path=j.path.slice(0,j.at).concat(fresh);
   return;
  }
  j.at++;
 }
 if(j.at===j.path.length-1&&externalTownReady27(t)&&externalArrive27(b,j,t,site))j.finished17=true;
}
function externalMigrationDay27(){
 const b=economy.externalMigration27;
 if(!b?.enabled)return;
 const routes=externalRoutes17(b);
 for(const j of routes)externalAdvance27(b,j);
 const remaining=routes.filter(j=>!j.finished17);
 b.job=remaining.shift()||null;b.routes17=remaining;
 if(day<b.next||day<120||!people.length||plague||lifeBook().closed)return;
 b.next=day+18;
 const yr=civilYear169();if(b.year!==yr){b.year=yr;b.used=0;}
 const quota=migrationLimit28();
 if(b.used>=quota||externalRoutes17(b).length>=Math.min(32,1+Math.floor(quota/5)))return;
 const offer=externalOffer27();
 if(offer&&externalStart27(b,offer))b.next=day+Math.max(1,Math.floor(civilYearDays169()/(quota*1.5)));
 else b.next=day+Math.max(3,18-Math.floor(quota/2));
}
function externalMigrationSummary27(){
 const b=economy.externalMigration27;
 if(!b?.enabled)return {enabled:false};
 const j=b.job,p=j&&cells[j.path[j.at]];
 return {enabled:true,inTransit:externalRoutes17(b).length,people:b.people,households:b.households,turnedBack:b.turnedBack,roadRations:b.roadRations,cargoIn:b.cargoIn,
  traveling:j?{town:j.to,home:j.home,x:p?.x,y:p?.y,steps:j.at,total:j.path.length-1,rations:+j.supplies.toFixed(2)}:null,last:b.recent.slice(0,4)};
}
