'use strict';

// One embodied practice: sorting/air-drying seed. The method lives in actual
// people and uses an actual limited rack; protected seed is a subset of h.seed.
const CULTURAL_SEED_SKILL=3;
const CULTURAL_RACK_BUILD=1.25;
function culturalLegacyBook(){
 return economy.culturalLegacy??={version:1,people:{},houses:{},traditions:{},history:[],
  dayStart:-1,dayEnd:-1,learned:0,mentored:0,exchanges:0,trials:0,installed:0,revivals:0,losses:0,
  dried:0,spoiled:0,avoidedLoss:0,tuition:0};
}
function culturalActor(p,create=true){
 if(!p)return null;
 const b=create?culturalLegacyBook():economy.culturalLegacy;
 if(!b)return null;
 return b.people[p.id]||(create?(b.people[p.id]={id:p.id,progress:0,learned:null,source:null,
  lastLesson:-1000,lastTaught:-1000,lastPractice:-1000,reviews:0}):null);
}
function culturalQualified(p){const a=culturalActor(p,false);return !!a&&a.progress>=CULTURAL_SEED_SKILL;}
function culturalHouse(h,site){
 const b=culturalLegacyBook(),old=b.houses[h.id];
 if(old&&old.x===site.x&&old.y===site.y)return old;
 return (b.houses[h.id]={id:h.id,x:site.x,y:site.y,town:null,rack:0,dry:0,lastDry:-1000,lastInstall:-1000,
  lastTrial:-1000,lossYear:0,year:0,recordedSpoil:0,recordedSaved:0});
}
function culturalLegacyTrace(t,action,reason,delta={},links={}){
 const b=culturalLegacyBook(),event={day,town:t?.id??null,subject:t?.name||'家庭种粮',action,reason,delta,links};
 b.history.push(event);if(b.history.length>140)b.history.shift();
 if(typeof worldTrace==='function')worldTrace('地方传承',{subject:event.subject,action,reason,delta,
  links:{...(t?.id!=null?{town:t.id}:{}),...links}});
}
function culturalAvailable(p,minEnergy=.48){
 return !!p?.alive&&!(typeof lineageInTransit==='function'&&lineageInTransit(p))&&
  !(p.hunger>0)&&p.energy>=minEnergy&&(p.food||0)>=1.5;
}
function culturalNearby(p,q,range){
 if(!p||!q||dist(p,q)>range)return false;
 if(typeof transportLocalReachable==='function')return transportLocalReachable(p,q,range);
 return true; // The isolated fixture is also supplied with a foot-graph predicate.
}
function culturalTown(p){return tribes.find(t=>t.id===p?.tribeId);}
function culturalWeather(site){
 const loc=ecoSiteReach(site);
 return ecologyWeather(ecoBook().seed,day,loc.river*3+loc.reach).rain;
}
function culturalLearn(p,t,amount,route,teacher=null){
 const who=culturalActor(p),previous=who.progress;
 who.progress=Math.min(5,who.progress+amount);
 if(previous<CULTURAL_SEED_SKILL&&who.progress>=CULTURAL_SEED_SKILL){
  who.learned=day;who.source=teacher?.id??null;who.lastPractice=day;
  culturalLegacyBook().learned++;
  culturalLegacyTrace(t,'掌握晾种手艺',route,{practice:who.progress},
   {person:p.id,...(teacher?{mentor:teacher.id}:{}),...(p.home?{home:p.home}:{})});
 }
 return who;
}
function culturalMentorContact(teacher,child){
 if(!culturalQualified(teacher)||culturalQualified(child)||
    !culturalAvailable(teacher,.35)||!culturalAvailable(child,.29)||
    !culturalNearby(teacher,child,3))return false;
 const a=culturalActor(teacher),b=culturalActor(child);
 if(b.lastLesson===day||a.lastTaught===day)return false;
 b.lastLesson=day;a.lastTaught=day;a.lastPractice=day;
 culturalLearn(child,culturalTown(child),1.05,'师徒已在同地真实练习，由长辈示范分拣、翻晒和留种。',teacher);
 culturalLegacyBook().mentored++;
 if(teacher.tribeId!=null&&child.tribeId!=null&&teacher.tribeId!==child.tribeId)flow11('crossCulture',1);
 culturalLegacyTrace(culturalTown(child),teacher.tribeId!==child.tribeId?'异地师徒当面示范':'当面示范',teacher.name+'带'+child.name+'练习晾种；时间和体力已从本次师徒行动扣除。',{practice:1.05},
  {person:child.id,mentor:teacher.id,...(child.home?{home:child.home}:{})});
 return true;
}
function culturalLegacyBeginDay(){
 const b=culturalLegacyBook();if(b.dayStart===day)return;
 b.dayStart=day;
 const d=calendarDay(),year=civilYear169(),sites=new Map(buildings.filter(h=>h.type==='house').map(x=>[x.id,x]));
 const groups=householdGroups(),v=lifeBook();
 for(const [id,row] of Object.entries(b.houses)){
  if(!sites.has(Number(id))&&!sites.has(id)&&row.rack){row.rack=0;row.dry=0;row.town=null;}
 }
 for(const [id,site] of sites){
  const h=v.houses[id];
  if(!h)continue;
  const row=culturalHouse(h,site),t=localCouncil(groups.get(id)||[]);
  row.town=t?.id??null;
  if(row.year!==year){row.year=year;row.lossYear=0;}
  row.rack=Math.max(0,row.rack-.0034);
  row.dry=Math.min(Math.max(0,h.seed),row.dry,row.rack*6);
  // No spoilage invented in planting months. In damp post-harvest storage,
  // spoil actual dried and exposed seed differently, never adding to either pool.
  if(d<calendarGate169(70)||d%10!==0||!(h.seed>0))continue;
  const rain=culturalWeather(site);if(rain<.48)continue;
  const exposedRate=.064+.122*rain,keptRate=exposedRate*(1-row.rack*.87);
  const dried=row.dry,bare=h.seed-dried;
  const saved=dried*(exposedRate-keptRate),loss=bare*exposedRate+dried*keptRate;
  if(typeof farmTakeSeed==='function')farmTakeSeed(h,null,loss);else h.seed=Math.max(0,h.seed-loss);row.dry=Math.max(0,dried*(1-keptRate));
  row.lossYear+=loss;row.recordedSpoil+=loss;row.recordedSaved+=saved;
  b.spoiled+=loss;b.avoidedLoss+=saved;
  if(loss>=.08||saved>=.08)culturalLegacyTrace(t,'潮湿季种粮盘点','按籽粒是否已经实际晾好和架体状态分别扣减；这里只结算损耗，不生成新种粮。',
   {dried,exposed:bare,spoiled:loss,avoidedLoss:saved,remaining:h.seed,rain},{home:id});
 }
 // The memory of a technique is not guaranteed by the label of its village.
 if(day%30===0)for(const a of Object.values(b.people)){
  const p=registry.get(a.id);if(!p?.alive)continue;
  if(day-Math.max(a.lastPractice,a.lastTaught,a.lastLesson)>240&&a.progress>0){
   const before=a.progress;a.progress=Math.max(0,before-.38);a.reviews++;
   if(before>=CULTURAL_SEED_SKILL&&a.progress<CULTURAL_SEED_SKILL)culturalLegacyTrace(culturalTown(p),'手艺中断',
    p.name+'多年没有再做、再教或练习，已不能独立处理湿种。',{practice:a.progress},{person:p.id});
  }
 }
}
function culturalTrial(p,h,row,t){
 // A poor year is evidence, not an automatic unlock. Repeated experiments
 // require real farm experience, an actual loss, wood and spare time on site.
 if(row.lossYear<.30||day-row.lastTrial<8||p.wood<.5||!culturalAvailable(p,.54))return false;
 if((h.land?.workers?.[p.id]||0)<2&&!(p.role===0&&p.skill>=1.1))return false;
 row.lastTrial=day;p.wood-=.5;p.energy=Math.max(0,p.energy-.12);
 const a=culturalActor(p);a.lastPractice=day;a.reviews++;
 culturalLearn(p,t,1.05,'实际受潮后连续多次付出材料和工时，终于形成可复用的晾种办法。');
 culturalLegacyBook().trials++;
 culturalLegacyTrace(t,'尝试改进留种',p.name+'试验翻晒处理，消耗半份木料和当日体力；单次尝试不能自动解锁手艺。',
  {wood:-.5,energy:-.12,practice:a.progress},{person:p.id,home:h.id});
 return true;
}
function culturalDry(p,h,row,t,site){
 if(!culturalAvailable(p,.48)||h.seed<.5)return false;
 const b=culturalLegacyBook(),a=culturalActor(p),rain=culturalWeather(site);
 if(row.rack<.49&&p.wood>=CULTURAL_RACK_BUILD&&day-row.lastInstall>=30){
  p.wood-=CULTURAL_RACK_BUILD;p.energy=Math.max(0,p.energy-.10);
  row.rack=1;row.lastInstall=day;a.lastPractice=day;b.installed++;
  culturalLegacyTrace(t,'家户搭棚置架',p.name+'真实消耗木料和体力；最多只能安放六份种粮，尚未放上去的未受保护。',
   {wood:-CULTURAL_RACK_BUILD,energy:-.10,capacity:6},{person:p.id,home:h.id});
  return true;
 }
 if(row.rack<.20||rain>.68||day===row.lastDry)return false;
 const additional=Math.min(1.6,Math.max(0,h.seed-row.dry),Math.max(0,6*row.rack-row.dry));
 if(additional<.08)return false;
 row.dry+=additional;row.lastDry=day;a.lastPractice=day;
 p.energy=Math.max(0,p.energy-.055);b.dried+=additional;
 return true;
}
function culturalTradingLesson(teacher,pupil,market){
 const source=culturalTown(teacher),dest=culturalTown(pupil);
 if(!source||!dest||source===dest||!culturalQualified(teacher)||culturalQualified(pupil)||
    teacher.age<30||pupil.age<30||!culturalAvailable(teacher,.54)||!culturalAvailable(pupil,.50)||
    !market||market.type!=='market'||!buildings.includes(market)||dist(market,teacher)>4||dist(market,pupil)>4||
    !culturalNearby(teacher,pupil,3))return false;
 const rel=relationOf(source.id,dest.id);
 if(!rel||['战争','敌对'].includes(rel.state)||
    (!(rel.contactDay>0)||day-rel.contactDay>45))return false;
 const a=culturalActor(teacher),b=culturalActor(pupil),price=.72;
 if(day-a.lastTaught<3||day-b.lastLesson<5||pupil.money<price)return false;
 const paid=moveCash(pupil,teacher,price);
 if(paid<price)return false; // prior balance and one synchronous transfer decide this exact fee.
 teacher.energy=Math.max(0,teacher.energy-.11);pupil.energy=Math.max(0,pupil.energy-.065);
 a.lastTaught=day;a.lastPractice=day;b.lastLesson=day;
 culturalLearn(pupil,dest,1.05,'在开放集市向其他聚落的人当面付费学习，经过多次练习。',teacher);
 const q=culturalLegacyBook();q.exchanges++;q.tuition+=paid;
 culturalLegacyTrace(dest,'集市传授手艺',pupil.name+'与'+source.name+'的'+teacher.name+'在同一可达路段当面学习、支付费用。',
  {tuition:paid,tutorEnergy:-.11,pupilEnergy:-.065,practice:1.05},
  {person:pupil.id,mentor:teacher.id,sourceTown:source.id,market:market.id});
 return true;
}
function culturalTraditions(active){
 const b=culturalLegacyBook(),houses=Object.values(b.houses),peopleAt=new Map();
 for(const p of people)if(p.alive&&!(typeof lineageInTransit==='function'&&lineageInTransit(p))&&culturalQualified(p)){
  const t=culturalTown(p);if(!t)continue;
  (peopleAt.get(t.id)||peopleAt.set(t.id,[]).get(t.id)).push(p);
 }
 const townIds=new Set([...active.map(t=>t.id),...Object.keys(b.traditions).map(Number)]);
 for(const id of townIds){
  const t=tribes.find(x=>x.id===id)||{id,name:'已散聚落 #'+id},m=peopleAt.get(id)||[];
  let r=b.traditions[id];
  if(!r&&!m.length)continue;
  if(!r)r=b.traditions[id]={town:id,name:t.name,stage:'萌芽',first:day,sustained:null,lastSeen:day,holders:0,practicing:0};
  r.holders=m.length;r.practicing=houses.filter(h=>h.town===id&&day-h.lastDry<=120&&h.rack>.24).length;
  if(!m.length&&r.stage!=='中断'){
   r.stage='中断';r.interrupted=day;b.losses++;
   culturalLegacyTrace(t,'地方规程失传','当前没有在地掌握手艺的人。旧架不会消失，但下次收粮不会由旧标签自动变成干种。');
  }else if(m.length){
   if(r.stage==='中断'){
    r.stage='萌芽';r.first=day;b.revivals++;
    culturalLegacyTrace(t,'重新带回规程','生活技能随实际重新落户、教学或试验回到聚落，不由旧聚落名号直接恢复。',{holders:m.length});
   }
   r.lastSeen=day;
   if(r.stage!=='成俗'&&m.length>=2&&r.practicing>=2&&day-r.first>=18){
    r.stage='成俗';r.sustained=day;
    culturalLegacyTrace(t,'地方规程成俗','不止个人识得：至少两处家户已实际处理种粮，能继续教给邻居和下一代。',
     {holders:m.length,households:r.practicing});
   }
  }
 }
}
function culturalLegacyFinishDay(){
 const b=culturalLegacyBook();if(b.dayEnd===day)return;
 b.dayEnd=day;
 const d=calendarDay(),used=new Set(),v=lifeBook();
 const sites=new Map(buildings.filter(h=>h.type==='house').map(x=>[x.id,x])),groups=householdGroups();
 // Spring sowing and emergency eating both take physical seed out of the house.
 // Clamp after their decisions, not just before them, so no save can claim a
 // protected quantity larger than the underlying stock.
 for(const row of Object.values(b.houses)){
  row.dry=Math.max(0,Math.min(row.dry,v.houses[row.id]?.seed||0,row.rack*6));
 }
 if(d>calendarEnd169(63))for(const [id,site] of sites){
  const h=v.houses[id],group=groups.get(id)||[];
  if(!h||!group.length)continue;
  const row=culturalHouse(h,site),t=localCouncil(group);
  row.town=t?.id??null;
  const candidates=group.filter(p=>p.age>=30&&culturalAvailable(p,.48)&&culturalNearby(p,site,3))
   .sort((p,q)=>Number(culturalQualified(q))-Number(culturalQualified(p))||(q.skill||0)-(p.skill||0)||p.id-q.id);
  for(const p of candidates){
   if(used.has(p.id))continue;
   const act=culturalQualified(p)?culturalDry(p,h,row,t,site):culturalTrial(p,h,row,t);
   if(act){used.add(p.id);break;}
  }
 }
 if(day%3===0){
  const members=people.filter(p=>p.age>=30&&culturalAvailable(p,.50)&&!used.has(p.id));
  const teachers=members.filter(culturalQualified);
  const markets=buildings.filter(x=>x.type==='market');
  for(const m of markets){
   const available=teachers.filter(p=>!used.has(p.id)&&dist(p,m)<=4).sort((a,c)=>a.id-c.id);
   const pupils=members.filter(p=>!used.has(p.id)&&!culturalQualified(p)&&dist(p,m)<=4&&p.money>=.72).sort((a,c)=>a.id-c.id);
   for(const pupil of pupils){
    const teacher=available.find(p=>!used.has(p.id)&&culturalTradingLesson(p,pupil,m));
    if(teacher){used.add(teacher.id);used.add(pupil.id);}
   }
  }
 }
 culturalTraditions(activeTribes());
}
function culturalLegacyMetrics(){
 const b=economy.culturalLegacy;if(!b)return {};
 const h=Object.values(b.houses),t=Object.values(b.traditions);
 return {learned:b.learned,mentored:b.mentored,exchanges:b.exchanges,trials:b.trials,installed:b.installed,
  losses:b.losses,revivals:b.revivals,dried:b.dried,spoiled:b.spoiled,avoidedLoss:b.avoidedLoss,tuition:b.tuition,
  protected:h.reduce((s,q)=>s+Math.min(q.dry,economy.valley?.houses?.[q.id]?.seed||0),0),traditions:t.filter(r=>r.stage==='成俗').length,rows:t.slice(-16),events:b.history.slice(-12)};
}

