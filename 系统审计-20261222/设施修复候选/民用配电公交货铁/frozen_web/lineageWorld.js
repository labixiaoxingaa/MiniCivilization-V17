'use strict';
// JSON-only state: lives inside economy and is included in normal save/restore.
function lineageBook(){
 return economy.lineage??={serial:0,journeySerial:0,people:{},families:{},titles:{},trips:{},history:[],moved:0,returned:0,mentored:0,assetTransfers:0,external:0};
}
function lineageEvent(kind,subject,action,reason,delta={},links={}){
 const b=lineageBook(),entry={day,kind,subject,action,reason,delta,links};
 b.history.push(entry);
 if(b.history.length>240)b.history.shift();
 if(typeof worldTrace==='function')worldTrace(kind,{subject,action,reason,delta,links});
 else if(typeof lifeEvent==='function')lifeEvent(kind,subject+' · '+action+' · '+reason,links.home??null,links.person??null);
 return entry;
}
function lineagePerson(p,seen=new Set()){
 if(!p||seen.has(p.id))return null;
 const b=lineageBook();
 if(b.people[p.id])return b.people[p.id];
 seen.add(p.id);
 const parentIds=Array.isArray(p.parents)?p.parents.slice():[];
 const ancestors=parentIds.map(id=>lineagePerson(registry.get(id),seen)).filter(Boolean);
 seen.delete(p.id);
 return b.people[p.id]={id:p.id,name:p.name,parents:parentIds,generation:ancestors.length?1+Math.max(...ancestors.map(a=>a.generation)):1,
  family:p.lineageFamily??null,arrived:p.arrived??null,born:p.born??null,firstObserved:day,skillLearned:0,mentors:{}};
}
function lineageNewFamily(p,home,prior=null){
 const b=lineageBook(),id=++b.serial;
 b.families[id]={id,formed:day,founder:p.id,name:p.name+'家',prior,home,town:p.tribeId,lastMove:-100};
 return b.families[id];
}
function lineageAssign(p,f){
 const n=lineagePerson(p);p.lineageFamily=f.id;
 if(n)n.family=f.id;
}
function lineageInTransit(p){
 return !!p?.lineageTrip&&!!economy.lineage?.trips?.[p.lineageTrip];
}
function lineageReconcile(){
 const b=lineageBook(),byHome=new Map(),byFamily=new Map();
 const residents=people.filter(p=>p.alive);
 for(const p of residents){
  lineagePerson(p);
  if(lineageInTransit(p))continue;
  if(p.home){if(!byHome.has(p.home))byHome.set(p.home,[]);byHome.get(p.home).push(p);}
  if(p.home&&b.families[p.lineageFamily]){
   if(!byFamily.has(p.lineageFamily))byFamily.set(p.lineageFamily,new Map());
   const homes=byFamily.get(p.lineageFamily);
   if(!homes.has(p.home))homes.set(p.home,[]);
   homes.get(p.home).push(p);
  }
 }
 // Preserve the larger branch's identity after an ordinary split; both retain shared ancestor IDs.
 for(const [id,homes] of byFamily){
  const f=b.families[id];
  const ordered=[...homes].sort((a,c)=>c[1].length-a[1].length||Number(c[0]===f.home)-Number(a[0]===f.home)||a[0]-c[0]);
  f.home=ordered[0][0];f.town=ordered[0][1][0].tribeId;
  for(const [home,part] of ordered.slice(1)){
   const branch=lineageNewFamily(part.find(p=>p.age>=30)||part[0],home,f.id);
   branch.lastMove=day;
   for(const p of part)lineageAssign(p,branch);
   lineageEvent('家史',branch.name,'分家','在另一处住宅独立成户',{people:part.length},{family:branch.id,previousFamily:f.id,home});
  }
 }
 for(const [home,m] of byHome){
  let local=b.families[m.find(p=>b.families[p.lineageFamily])?.lineageFamily];
  for(const p of m){
   if(b.families[p.lineageFamily])continue;
   const parent=(p.parents||[]).map(id=>registry.get(id)).find(q=>q?.home===home&&b.families[q.lineageFamily]);
   const inherited=b.families[parent?.lineageFamily];
   local=local||inherited||lineageNewFamily(p,home);
   lineageAssign(p,inherited||local);
  }
 }
 // People without a dwelling are still identifiable; avoid fabricating a household dwelling.
 for(const p of residents)if(!lineageInTransit(p)&&!b.families[p.lineageFamily])lineageAssign(p,lineageNewFamily(p,null));
 for(const p of residents){
  const n=b.people[p.id];
  if(!n.parents.length||n.announced)continue;
  n.announced=true;
  if(day>1&&(p.age||0)===0)lineageEvent('家史',p.name,'出生','与父母谱系相连',{generation:n.generation},{person:p.id,family:n.family,parent1:n.parents[0]??null,parent2:n.parents[1]??null});
 }
 for(const h of Object.values(lifeBook().houses)){
  if(!h.owner)continue;
  const previous=b.titles[h.id];
  b.titles[h.id]=h.owner;
  if(previous&&previous!==h.owner){
   const next=registry.get(h.owner),old=registry.get(previous);
   lineageEvent('传承',next?.name||'新权利人','田契权利人变更',old?.name?'原权利人：'+old.name+'；依田契变更记录':'依田契变更记录',
    {title:1},{person:h.owner,previous,home:h.id,family:next?.lineageFamily??null});
  }
 }
}
function lineageEstateOpening(p){
 if(!p)return null;
 return {money:p.money||0,deposit:p.finance?.deposit||0,food:p.food||0,wood:p.wood||0,tools:p.tools||0,firm:p.finance?.owner??null};
}
function lineageRecordEstate(p,heir,opening){
 if(!p)return;
 const current=lineagePerson(p);
 if(current)current.died=day;
 if(!heir||!opening)return;
 const n=lineagePerson(heir),after=lineageEstateOpening(heir),delta={};
 for(const k of ['money','deposit','food','wood','tools']){
  const diff=+(after[k]-opening[k]).toFixed(6);
  if(diff)delta[k]=diff;
 }
 if(after.firm&&after.firm!==opening.firm)delta.firm=after.firm;
 if(!Object.keys(delta).length)return;
 lineageBook().assetTransfers++;
 lineageEvent('传承',heir.name,'收到遗产','依据 '+p.name+' 离世后实际结算的净额',delta,
  {person:heir.id,previous:p.id,family:n?.family??null,previousFamily:current?.family??null});
}
function lineageMentorDay(){
 if(day%8!==0)return;
 const b=lineageBook(),household=householdGroups(),used=new Set();
 const mentors=people.filter(p=>p.alive&&!lineageInTransit(p)&&p.age>=30&&p.energy>=.48&&p.hunger===0&&p.skill>=.6);
 for(const child of people){
  if(!child.alive||lineageInTransit(child)||child.age<10||child.age>=30||child.hunger>0||child.energy<.35)continue;
  const kin=household.get(child.home)||[];
  const teacher=mentors.filter(p=>!used.has(p.id)&&p.tribeId===child.tribeId&&p.skill>(child.skill||0)+.4&&dist(child,p)<=3&&
    (kin.includes(p)||child.contacts?.[p.id]>=2)).sort((a,c)=>(kin.includes(c)-kin.includes(a))||c.skill-a.skill||a.id-c.id)[0];
  if(!teacher)continue;
  const topic=Object.keys(teacher.lore11||{}).find(id=>teacher.lore11[id]>=1&&!(child.lore11?.[id]>=1)&&tribeOf(child)?.knowledge.includes(id));
  if(topic){const lore=child.lore11??={};lore[topic]=Math.min(1,(lore[topic]||0)+.2);flow11('lessons',1);}
  const gain=Math.min(.18,Math.max(.025,(teacher.skill-(child.skill||0))*.05));
  teacher.energy=Math.max(0,teacher.energy-.08);child.energy=Math.max(0,child.energy-.04);
  child.skill=(child.skill||0)+gain;used.add(teacher.id);
  const nr=lineagePerson(child),key=teacher.id;
  nr.skillLearned+=gain;
  nr.mentors[key]=(nr.mentors[key]||0)+1;
  b.mentored++;
  lineageEvent('传承',child.name,'学到手艺','与 '+teacher.name+' 同处，师徒在有余力时练习',
   {skill:+gain.toFixed(4),teacherEnergy:-.08},{person:child.id,mentor:key,family:nr.family,home:child.home});
  if(typeof culturalMentorContact==='function')culturalMentorContact(teacher,child);
 }
}
function lineageDay(){
 lineageReconcile();
 lineageMentorDay();
}
function lineageDwelling(id){
 const b=buildingById182(id);return b?.type==='house'?b:null;
}
function lineageHouseTown(h){
 return activeTribes().filter(t=>dist(t,h)<=17).sort((a,c)=>dist(a,h)-dist(c,h)||a.id-c.id)[0];
}
// Reserve one bed at the registered caregiver’s home. If an old save or
// relocation oversubscribes a home, earlier due dates have priority.
function expectingPair17(p,q){
 return !!p.expecting169&&p.expecting169.with===q?.id&&q?.alive&&q.partner===p.id&&civilYearDays169()===360;
}
function reservedBirth17(p,claimant){
 const q=registry.get(p.partner);
 if(!expectingPair17(p,q))return false;
 if(!claimant)return true;
 return p.expecting169.due<claimant.expecting169.due||
  (p.expecting169.due===claimant.expecting169.due&&p.id<claimant.id);
}
function lineageVacancy(h,excludeTrip=0,excludeUrban=0,excludeCross=null,excludeExternal=false,claimant=null){
 if(!h)return 0;
 const held=Object.values(lineageBook().trips).filter(j=>j.id!==excludeTrip&&j.destination===h.id)
  .reduce((n,j)=>n+j.members.filter(id=>registry.get(id)?.alive).length,0);
 return Math.max(0,homeSize(h)-held-urbanBeds(h,excludeUrban)-crossHouseholdBeds24(h,excludeCross)-(excludeExternal?0:externalHeldBeds27(h))-residentsAtHome182(h.id).reduce((n,p)=>n+1+Number(!!p.expecting169&&reservedBirth17(p,claimant)),0));
}
function lineagePath(p,h){
 if(!h||!cells[tileKey(p.x,p.y)]||!cells[tileKey(h.x,h.y)])return [];
 if(routesDirty)networkChanged();
 const path=retailRoute(p,h);
 if(!path.length)return [];
 const first=path[0],last=path.at(-1);
 return !cells[first]?.water&&!cells[last]?.water&&path.slice(1).every((k,i)=>shipCanStep(path[i],k,'foot',first,last))?path:[];
}
function lineageSettleTargets(m,t,count=m.length,excludeTrip=0){
 return buildings.filter(h=>h.type==='house'&&lineageHouseTown(h)?.id===t.id&&lineageVacancy(h,excludeTrip)>=count)
  .sort((a,b)=>dist(a,t)-dist(b,t)||a.id-b.id);
}
function lineageStartJourney(memberList,from,to,home,reason){
 const m=[...memberList].sort((a,b)=>a.id-b.id),b=lineageBook();
 if(!from||!to||from.id===to.id||!home||lineageVacancy(home)<m.length||!m.length||!m.some(p=>p.age>=30)||
  !m.every(p=>p.alive&&p.tribeId===from.id&&p.home===m[0].home&&!lineageInTransit(p)))return false;
 const origin=m[0].home,legs={},speed=6;
 const travelers=new Set(m.map(p=>p.id));
 // Do not let a parcel assigned to the old home credit a buyer mid-journey.
 if(lifeBook().orders.some(o=>travelers.has(o.who)||o.rescue&&o.home===origin))return false;
 const maxTravel=Math.max(2,Math.min(20,Math.ceil((W+H)/speed)));
 let totalNeed=0;
 for(const p of m){
  const path=lineagePath(p,home),eta=Math.ceil((path.length-1)/speed);
  if(!path.length||eta>maxTravel)return false;
  const needed=(eta+2)*foodNeed(p);
  totalNeed+=needed;legs[p.id]={path,at:0,needed};
 }
 const provisions=totalOf(m,p=>Math.max(0,p.food||0));
 if(provisions+1e-8<totalNeed)return false;
 const family=b.families[m[0].lineageFamily]||lineageNewFamily(m[0],origin);
 const id=++b.journeySerial;
 const j=b.trips[id]={id,family:family.id,from:from.id,to:to.id,fromName:from.name,toName:to.name,origin,destination:home.id,
  depart:day,updated:day,speed,members:m.map(p=>p.id),legs,blockedSince:null,returning:false};
 family.lastMove=day;
 const excess=Math.max(0,provisions-totalNeed);
 const each=excess/m.length;
 // Conserved redistribution of personal food only. Grain stored in a vacated house is not teleported.
 for(const p of m){
  lineageAssign(p,family);p.lineageTrip=id;
  p.food=j.legs[p.id].needed+each;
  p.home=null;p.plan=null;p.rethink=true;
  if(p.finance?.job)employmentEnd25(p,business(p.finance.job),'举家迁居');
  p.last='离开 '+from.name+'，前往 '+to.name;
 }
 lineageEvent('迁徙',family.name,'携粮出发',reason,{people:m.length,provisions:+provisions.toFixed(3)},
  {family:family.id,journey:id,from:from.id,to:to.id,home:home.id});
 return true;
}
function lineageTravelTurn(p){
 if(!lineageInTransit(p)||!p.alive||p.health<=0||p.lineageMetabolismDay===day)return false;
 p.lineageMetabolismDay=day;p.lastActDay=day;p.activity='迁徙';
 // Each new day starts at the real position. A blocked day must not replay yesterday's walk.
 p.turnRoute=[[p.x,p.y]];p.scene=null;p.lastPlanKind='日常规则';p.aiSource='本地规则';
 const j=lineageBook().trips[p.lineageTrip],needed=foodNeed(p);
 p.trafficJourney={day,journey:j.id,name:j.toName,from:j.from,to:j.to,status:j.blockedSince===null?'walking':'blocked'};
 // On the road this cohort consumes carried ration, not free local output.
 meal28(p,needed,true);
 p.energy=clamp((p.energy??.6)+(j.blockedSince===null?-.035:.11),0,1);
 p.social=clamp((p.social??.5)-.02,0,1);
 p.last=j.blockedSince===null?'携粮迁往 '+j.toName:'路阻途中，消耗随身口粮';
 p.reason=j.returning?'途中受阻，返回原乡':'实际行路，不能同时工作';
 civilPersonalDay(p);
 p.mood=clamp(.43*Math.min(1,p.food/6)+.26*p.energy+.26*p.social+.05*((p.health??100)/100),0,1);
 p.ageDays=p.ageDays||0;civilAgeResident169(p);
 return true;
}
function lineageChangeDestination(j,m,target,home,returning){
 if(!home||lineageVacancy(home,j.id)<m.length)return false;
 const paths=m.map(p=>lineagePath(p,home));
 if(paths.some(path=>!path.length))return false;
 j.destination=home.id;j.to=target.id;j.toName=target.name;j.returning=returning;j.blockedSince=null;
 for(let i=0;i<m.length;i++)j.legs[m[i].id]={path:paths[i],at:0};
 lineageEvent('迁徙',lineageBook().families[j.family]?.name||'迁徙家庭',returning?'改道返回原乡':'更换落脚点',
  returning?'去路不安全或随身粮将尽，返程仍需沿路走':'原落脚点不可入住，采用仍有空位且可达的住宅',
  {},{family:j.family,journey:j.id,to:j.to,home:j.destination});
 return true;
}
function lineageAdvanceJourney(j){
 if(j.updated>=day)return;
 j.updated=day;
 const b=lineageBook(),m=j.members.map(id=>registry.get(id)).filter(p=>p?.alive);
 const family=b.families[j.family],subject=family?.name||'迁徙家庭';
 if(!m.length){
  delete b.trips[j.id];
  lineageEvent('迁徙',subject,'行程终止','已无在世成员；没有凭空补充人口',{}, {journey:j.id,family:j.family});
  return;
 }
 let home=lineageDwelling(j.destination);
 let target=activeTribes().find(t=>t.id===j.to);
 const source=activeTribes().find(t=>t.id===j.from);
 const safe=target&&(j.returning||relationOf(j.from,j.to).state!=='战争');
 if(!safe||lineageVacancy(home,j.id)<m.length){
  const alternate=safe&&lineageSettleTargets(m,target,m.length,j.id).find(h=>h.id!==j.destination&&m.every(p=>lineagePath(p,h).length));
  if(alternate){lineageChangeDestination(j,m,target,alternate,j.returning);home=alternate;}
  else if(source){
   const fallback=[lineageDwelling(j.origin),...lineageSettleTargets(m,source,m.length,j.id)].find(h=>h&&lineageVacancy(h,j.id)>=m.length&&m.every(p=>lineagePath(p,h).length));
   if(fallback&&lineageChangeDestination(j,m,source,fallback,true)){home=fallback;target=source;}
   else{if(j.blockedSince===null)j.blockedSince=day;return;}
  }else{if(j.blockedSince===null)j.blockedSince=day;return;}
 }
 if(routesDirty)networkChanged();
 let blocked=0,completed=0;
 for(const p of m){
  let leg=j.legs[p.id];const beforeBlocked=blocked;
  const key=tileKey(p.x,p.y),end=tileKey(home.x,home.y);
  if(!leg?.path?.length||leg.path[leg.at]!==key||leg.path.at(-1)!==end){
   const path=lineagePath(p,home);if(!path.length){
    blocked++;
    p.trafficJourney={day,journey:j.id,name:j.toName,from:j.from,to:j.to,status:'blocked'};
    p.last='无可达路线，留在原处';p.turnRoute=[[p.x,p.y]];trackActivity(p,false,p.x,p.y);
    continue;
   }
   leg=j.legs[p.id]={path,at:0};
  }
  const journeyRoute=[[p.x,p.y]],px=p.x,py=p.y;
  let left=j.speed;
  while(leg.at<leg.path.length-1&&left>0){
   const here=leg.path[leg.at],next=leg.path[leg.at+1];
   if(!shipCanStep(here,next,'foot',leg.path[0],end)){
    const alternative=lineagePath(p,home);
    if(alternative.length<=1){blocked++;break;}
    leg=j.legs[p.id]={path:alternative,at:0};
   }
   const nextKey=leg.path[++leg.at],cell=cells[nextKey];
   p.x=cell.x;p.y=cell.y;
   p.visited?.add(nextKey);journeyRoute.push([p.x,p.y]);left--;
  }
  p.turnRoute=journeyRoute;
  const reached=tileKey(p.x,p.y)===end;
  const status=reached?'waiting':blocked>beforeBlocked?'blocked':'walking';
  p.trafficJourney={day,journey:j.id,name:j.toName,from:j.from,to:j.to,status};
  p.last=reached?'抵达落脚点，等同行家人':status==='blocked'?'路阻，留在最后可达位置':'沿实际路线前往 '+j.toName;
  if(px!==p.x||py!==p.y){revealAround(p);queueMotion(p,px,py);}
  trackActivity(p,false,px,py);
  if(reached)completed++;
 }
 if(blocked>0){
  if(j.blockedSince===null){
   j.blockedSince=day;lineageEvent('迁徙',subject,'道路受阻','未找到可达替代路线，留在最后可走位置',
    {blocked},{family:j.family,journey:j.id,to:j.to,home:j.destination});
  }
  const reserveDays=Math.min(...m.map(p=>p.food/foodNeed(p)));
  if(!j.returning&&source&&day-j.blockedSince>=2&&reserveDays<2.5){
   const fallback=[lineageDwelling(j.origin),...lineageSettleTargets(m,source,m.length,j.id)]
    .find(h=>h&&lineageVacancy(h,j.id)>=m.length&&m.every(p=>lineagePath(p,h).length>0));
   if(fallback)lineageChangeDestination(j,m,source,fallback,true);
  }
 }else j.blockedSince=null;
 if(completed!==m.length)return;
 if(lineageVacancy(home,j.id)<m.length)return;
 for(const p of m){
  p.home=home.id;setResidentTown17(p,j.to);p.lineageTrip=null;p.rethink=true;p.last=j.returning?'返回原乡':'抵达 '+j.toName;
  p.trafficJourney={day,journey:j.id,name:j.toName,from:j.from,to:j.to,status:'arrived'};
 }
 if(family){family.home=home.id;family.town=j.to;family.lastMove=day;}
 delete b.trips[j.id];
 if(j.returning)b.returned+=m.length;
 else b.moved+=m.length;
 lineageEvent('迁徙',subject,j.returning?'回到原乡':'到达并登记居住','实际走完可通行路线；未生成新人口',
  {people:m.length,days:day-j.depart},{family:j.family,journey:j.id,from:j.from,to:j.to,home:home.id});
}
function lineageMigrantDay(){
 const b=lineageBook();
 for(const j of Object.values(b.trips))lineageAdvanceJourney(j);
 if(day%12||day<24||!people.length||plague||Object.keys(b.trips).length>=4)return;
 lineageReconcile();
 const towns=activeTribes();
 if(towns.length<2)return;
 const byFamily=new Map(),stats=new Map();
 for(const t of towns){
  const m=livingMembers(t).filter(p=>!lineageInTransit(p));
  if(m.length)stats.set(t.id,1.2*totalOf(m,p=>Math.min(8,p.food))/m.length+Math.min(2,ensureStock(t).food/m.length)-
   totalOf(m,p=>Math.min(12,p.hardship||0))/m.length-(t.warFatigue||0)*.15-(t.pressure11?.jobless||0)*2-(t.pressure11?.sick||0)*3);
 }
 for(const p of people){
  if(!p.alive||!p.home||lineageInTransit(p))continue;
  if(!byFamily.has(p.lineageFamily))byFamily.set(p.lineageFamily,[]);
  byFamily.get(p.lineageFamily).push(p);
 }
 const candidates=[...byFamily].map(([id,m])=>({f:b.families[id],m,need:totalOf(m,p=>(p.hardship||0)+4*(p.grievance11||0))/m.length}))
  .filter(x=>x.f&&day-x.f.lastMove>=60&&x.need>=3&&x.m.every(p=>p.health>35&&p.hunger<3)&&
   x.m.some(p=>p.age>=30)&&x.m.every(p=>!p.finance?.owner&&!campaignAssignment(p)&&tribeOf(p)?.leader!==p.id))
  .sort((a,c)=>c.need-a.need||a.f.id-c.f.id);
 for(const cand of candidates.slice(0,6)){
  const {m}=cand,source=tribeOf(m[0]);
  if(!source||m.some(p=>p.home!==m[0].home||p.tribeId!==source.id))continue;
  const choices=towns.filter(t=>{
   const r=relationOf(source.id,t.id);
   return t!==source&&r.state!=='战争'&&r.score>=35&&
    ((r.contactDay&&day-r.contactDay<90)||m.some(p=>Object.keys(p.contacts||{}).some(id=>registry.get(+id)?.tribeId===t.id)))&&
    (stats.get(t.id)??0)>(stats.get(source.id)??0)+1.3;
  }).sort((a,c)=>stats.get(c.id)-stats.get(a.id)||a.id-c.id);
  for(const target of choices.slice(0,2)){
   for(const h of lineageSettleTargets(m,target).slice(0,2)){
    if(lineageStartJourney(m,source,target,h,'长期生计压力，已知目的地供给较好且有空屋'))return;
   }
  }
 }
}
function lineageRegisterExternal(){
 const prior=lifeBook().arrivals||0;
 // Only used by an explicit legacy sandbox option; baselines have a closed exterior.
 welcomeMigrant();
 const n=(lifeBook().arrivals||0)-prior;
 if(n>0){
  const b=lineageBook();b.external+=n;
  for(const p of people.filter(q=>q.arrived===day))if(lineagePerson(p))b.people[p.id].external=true;
 }
}
function lineageSummary(){
 const b=lineageBook(),living=people.filter(p=>p.alive);
 const families=new Set(living.map(p=>p.lineageFamily).filter(Boolean));
 const generation=living.reduce((a,p)=>Math.max(a,b.people[p.id]?.generation||1),living.length?1:0);
 return {families:families.size,generation,travelers:living.filter(lineageInTransit).length,
  journeys:Object.keys(b.trips).length,moved:b.moved,returned:b.returned,external:b.external,
  mentored:b.mentored,assetTransfers:b.assetTransfers};
}

// Household resilience tracks real transfers and causes from the upgrade day.
// Old saves deliberately start a new observation window instead of rewriting history.
function lineagePopulationBook(){
 return economy.lineagePopulation??={since:day,births:0,childMeals:0,grain:0,deathCauses:{},childDeathCauses:{},birthDecisions:{}};
}
function lineagePopulationDecision(reason){const b=lineagePopulationBook().birthDecisions;b[reason]=(b[reason]||0)+1;}
function lineagePopulationDeath(p,cause){
 const b=lineagePopulationBook(),counts=b.deathCauses;
 counts[cause]=(counts[cause]||0)+1;
 if(p.age<30)b.childDeathCauses[cause]=(b.childDeathCauses[cause]||0)+1;
}
function familyAge17(p){
 // 成年(30)即可养育下一代；360 日年历仍沿用同一成年线，避免 30–35 岁整段被排除。
 return p?.alive&&p.age>=30&&p.age<=100;
}
function birthStatus17(p,q){
 const pending=expectingPair17(p,q);
 if(!pending){
  if(!familyAge17(p)||!familyAge17(q))return 'ageMismatch';
  if([p,q].some(a=>day-(a.lastBirth??-999)<birthInterval16(a)*calendarScale169()))return 'interval';
 }
 if(!p.home||(!pending&&p.home!==q.home))return 'separate';
 if(coupleChildCount(p,q)>=8)return 'limit';
 const home=lineageDwelling(p.home);
 if(!lineageVacancy(home,0,0,null,false,pending?p:null))return 'beds';
 if(pending)return day>=p.expecting169.due?'due':'waiting';
 return readyFamily28(p,q)?'ready':'needs';
}
function familyReadinessTrace142(){
 const count={needReasons:{nutrition:0,health:0,travel:0,duty:0,pantryAccess:0,dependentMeals:0,reserve:0},single:0,ageMismatch:0,separate:0,interval:0,limit:0,beds:0,needs:0,ready:0,waiting:0,due:0,overdue:0};
 for(const p of people){
  const q=registry.get(p.partner);
  if(!q?.alive||q.partner!==p.id){if(p.age>=civilParentAgeMin169()&&p.age<=100)count.single++;continue;}
  if(p.id>q.id)continue;
  const pending=expectingPair17(p,q);
  // Count every reciprocal couple, including those both below or above the age window.
  const status=!pending&&(p.age<civilParentAgeMin169()||q.age<civilParentAgeMin169())?'ageMismatch':birthStatus17(p,q);count[status]++;
  if(status==='needs')count.needReasons[familyNeedsReason28(p,q)]++;
  if(pending&&day>=p.expecting169.due)count.overdue++;
 }
 return count;
}
function lineagePopulationSummary(){
 const b=economy.lineagePopulation;
 const children=people.filter(p=>p.alive&&p.age<30);
 return {...(b?{...b,deathCauses:{...b.deathCauses},childDeathCauses:{...b.childDeathCauses},birthDecisions:{...b.birthDecisions}}:{since:null,births:0,childMeals:0,grain:0,deathCauses:{},childDeathCauses:{},birthDecisions:{}}),
  priorityMeals:b?.priorityMeals||0,priorityGrain:b?.priorityGrain||0,children:children.length,hungryChildren:children.filter(p=>p.hunger>0).length,
  unsupportedChildren:children.filter(p=>!(p.parents||[]).some(id=>registry.get(id)?.alive)).length};
}
function lineageMatureHousehold19(p){const t=tribeOf(p);return !!t&&industrialWorkshopReady11(t);}
function lineageChildMeal(p,demand){
 if(p.age>=30||p.food>=demand||!p.home||lineageInTransit(p))return false;
 const need=demand-p.food;
 if(need<=1e-8){p.food=demand;return false;} // Round equivalent ration totals without recording aid.
 const dwelling=lineageDwelling(p.home),stock=economy.valley?.houses?.[p.home];
 // Food can be taken from a real home pantry only while physically at that home.
 const atHome=dwelling&&p.x>=dwelling.x&&p.x<dwelling.x+dwelling.w&&p.y>=dwelling.y&&p.y<=dwelling.y+dwelling.h;
 const homeGrain=atHome?Math.max(0,stock?.store||0):0;
 const donors=[...new Set(p.parents||[])].map(id=>registry.get(id))
  .filter(q=>q?.alive&&q.age>=30&&q.health>0&&q.home===p.home&&((q.x===p.x&&q.y===p.y)||(atHome&&commuteOnSite(q,dwelling)))&&!q.hunger&&!lineageInTransit(q))
  .map(q=>({q,available:Math.max(0,q.food-2*foodNeed(q))})).sort((a,b)=>b.available-a.available||a.q.id-b.q.id);
 if(homeGrain+donors.reduce((s,d)=>s+d.available,0)<=1e-8)return false;
 let remaining=need;
 if(homeGrain>0){const amount=Math.min(homeGrain,remaining);stock.store-=amount;remaining-=amount;}
 for(const {q,available} of donors){if(remaining<=0)break;const amount=Math.min(available,remaining);q.food-=amount;remaining-=amount;}
 const received=need-remaining;p.food+=received;const b=lineagePopulationBook();b.childMeals++;b.grain+=received;return received>0;
}
function lineageFamilyProspect(a,b){
 if(!lineageMatureHousehold19(a))return familyProspect11(a,b);
 const n=[...new Set([...(a.children||[]),...(b.children||[])])].filter(id=>{const q=registry.get(id);return q?.alive&&q.age<30;}).length;
 const reserve=economy.valley?.houses?.[a.home]?.store||0;
 if(a.hunger||b.hunger||lineageInTransit(a)||lineageInTransit(b)){lineagePopulationDecision('food_or_displacement');return 0;}
 const margin=a.food+b.food+Math.min(6,reserve*.2)-6-1.6*n;
 return clamp((.45+margin*.09)*(a.health+b.health)/180,.08,1.15);
}
