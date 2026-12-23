'use strict';
function academyProjectResident170(p,t){
 return !!p?.alive&&p.tribeId===t.id&&p.age>=30&&!p.hunger&&!p.transit10&&!p.urbanMove&&
  !lineageInTransit(p)&&!campaignAssignment(p)&&!publicDutyOf156(p)&&!p.academyVisit150&&!p.textbookTrip158;
}
function academyProjectTeaching170(p,t){
 const school=schoolPlan166(t).people.get(p.id);
 return !!school?.c.session&&['teacher','cover'].includes(school.role);
}
function academyProjectAt170(p,b){
 const c=cellAt(p.x,p.y);
 return c?.building===b.id&&commuteOnSite(p,b);
}
function academyProjectGrain170(t){
 const s=ensureStock(t),publicReserve=publicProvision153(t);
 return Math.max(0,Math.min(s.food-academyReserve28(t),publicReserve.available));
}
function academyProjectNeeds170(p){return Math.max(1.35,foodNeed(p)+.65);}
const academyProjectTopics164=['irrigation','greenhouse','silos','rotation','education','sanitation','accounting','university','chemistry'];
// Chemistry enters only by the established, paid civilian-project route.
function academyChemistryRecruitable164(p,t,site){
 if(!site||site.type!=='academy')return false;
 const pick=academyLocalProject164(p,t,{site:site.id,hired:day});
 return pick?.topic==='chemistry';
}
function academyChemistryCommitted164(p){
 return p.academyChemistryActionDay164===day||p.academyMeal155===day;
}
function academyProjectsStatus164(t){
 const a=t?.projects164;
 return {roster:academyRoster30(t?.academyOffice).filter(r=>r.until>=day).map(r=>({person:r.person,site:r.site,reason:academyProjectBarrier164(t,r)})),started:a?.started||0,completed:a?.completed||0,shifts:a?.shifts||0,projects:Object.values(a?.rows||{}).map(r=>({...r,staff:{...r.staff}}))};
}
function academyLocalProject164(p,t,r){
 const eligible=availableTechnology(t).filter(k=>academyProjectTopics164.includes(k.id)&&certified(t,k));
 if(!eligible.length)return null;
 const viable=b=>{
  if(b.type!=='academy'||!academyOwnSite150(t,b)||dist(p,b)>19)return false;
  if(b.id!==r.site&&academyRoster30(t.academyOffice).filter(x=>x.until>=day&&x.site===b.id).length>=3)return false;
  if(academyProjectAt170(p,b))return true;
  const actual=retailRoute(p,b),travel=Math.ceil(Math.max(0,actual.length-1)/3);
  const meal=travel<=1&&academyProjectGrain170(t)>=.6;
  return actual.length>0&&travel<=6&&(p.food>=2.5+.6*travel||meal&&p.food>=academyProjectNeeds170(p));
 };
 const original=buildings.find(b=>b.id===r.site),site=original&&viable(original)?original:
  day-(r.last??r.hired??-999)>=8?buildings.filter(viable).sort((a,b)=>dist(p,a)-dist(p,b)||a.id-b.id)[0]:null;
 if(!site)return null;
 const a=t.projects164,row=a?.rows?.[site.id];
 if(row&&row.until>=day&&eligible.some(k=>k.id===row.topic))return {site,row,topic:row.topic};
 const k=eligible.find(k=>(t.research[k.id]||0)>0)||eligible[0];
 return {site,row:null,topic:k.id};
}
function academyPerformProject164(p,t,expected){
 const q=t?.academyOffice,r=academyRoster30(q).find(x=>x.person===p.id&&x.until>=day);
 if(!r||!academyProjectResident170(p,t)||academyProjectTeaching170(p,t)||r.last===day||p.energy<.38)return false;
 let roster=q.roster30;
 const pick=academyLocalProject164(p,t,r);if(!pick||pick.topic!==expected)return false;
 const k=availableTechnology(t).find(k=>k.id===expected&&academyProjectTopics164.includes(k.id)&&certified(t,k));
 if(!k)return false;
 const chemistry=k.id==='chemistry';
 if(chemistry&&academyChemistryCommitted164(p))return false;
 const s=ensureStock(t),wage=r.wage145||.5;
 if(s.money<academyTreasuryFloor145(t)+wage)return false;
 if(!academyProjectAt170(p,pick.site)){
  const x=p.x,y=p.y;
  moveToward(p,pick.site.x,pick.site.y,3,'walk');
  if(chemistry&&(p.x!==x||p.y!==y))p.academyChemistryActionDay164=day;
  p.last='沿原路赴书院履行固定研究项目';
  return false;
 }
 // When close enough to walk safely, the existing academy distributes real
 // surplus from the town's public provisioning account on site, never en route.
 if(p.food<3){
  // Leave enough for the regular meal immediately after this turn; this is not attendance.
  const prepTarget=chemistry?3+foodNeed(p)+.05:3.65;
  const relief=Math.min(1.2,prepTarget-p.food,academyProjectGrain170(t));
  if(p.academyMeal155===day||p.food<academyProjectNeeds170(p)||relief<.3)return false;
  s.food-=relief;p.food+=relief;p.academyMeal155=day;q.relief155=(q.relief155||0)+relief;
  if(chemistry)p.academyChemistryActionDay164=day;
  if(typeof fiscalGrain161==='function')fiscalGrain161(t,'书院项目备班口粮',-relief);
  p.last='在书院领取班前口粮，未记研究出勤';return false;
 }
 const normalRation=s.food>=academyReserve28(t)+.6&&p.food<=8.4;
 if(normalRation&&academyProjectGrain170(t)<.6 || !normalRation&&p.food<4.5)return false;
 const a=t.projects164??={rows:{},started:0,completed:0,shifts:0};
 let j=pick.row;
 if(!j){j=a.rows[pick.site.id]={topic:k.id,label:k.name,site:pick.site.id,opened:day,until:day+30,shifts:0,points:0,cash:0,staff:{}};a.started++;}
 const before=s.food,prior=t.research[k.id]||0;
 researchAction(p,{research:k.id},pick.site);
 const delta=(t.research[k.id]??(t.knowledge.includes(k.id)?k.cost:0))-prior;
 if(!(delta>0))return false;
 if(chemistry)p.academyChemistryActionDay164=day;
 const paid=moveCash(s,p,wage);recordCash(p,paid,'书院民用项目到岗津贴');if(typeof fiscalNote161==='function')fiscalNote161(t,'书院项目津贴',-paid);
 if(!roster)q.roster30=[r];
 r.site=pick.site.id;if(q.person===p.id)q.site=pick.site.id; r.last=day;q.lastShift=day;q.worked=(q.worked||0)+1;q.food=(q.food||0)+Math.max(0,before-s.food);q.paid=(q.paid||0)+paid;
 q.lastWork150={day,name:k.name,kind:'在岗项目',delta};q.idle='已完成书院项目工班';
 p.energy=Math.max(0,p.energy-.075);j.points+=delta;j.shifts++;j.cash+=paid;j.last=day;a.shifts++;
 j.staff[p.id]=(j.staff[p.id]||0)+1;
 if(t.knowledge.includes(k.id)){j.completed=day;a.completed++;}
 return true;
}
function academyProjectChoices164(p,t,choices){
 if(!academyProjectResident170(p,t)||p.food<academyProjectNeeds170(p)||p.energy<.38)return;
 const r=academyRoster30(t.academyOffice).find(r=>r.person===p.id&&r.until>=day&&r.last!==day);
 if(!r||academyProjectTeaching170(p,t)||ensureStock(t).money<academyTreasuryFloor145(t)+(r.wage145||.5))return;
 const j=academyLocalProject164(p,t,r);if(!j||j.topic==='chemistry'&&academyChemistryCommitted164(p))return;
 const meal=p.food<3;
 if(meal&&(p.academyMeal155===day||academyProjectGrain170(t)<.6))return;
 if(!meal&&academyProjectAt170(p,j.site)&&p.food<4.5&&academyProjectGrain170(t)<.6)return;
 choices.push({name:'书院固定民用项目',fixedScore:true,score:meal?16.75:15.25,reason:'核对本地前置；研究员到实际书院后才计工班与实付津贴',perform:()=>academyPerformProject164(p,t,j.topic)});
}

function academyProjectBarrier164(t,r){
 const p=registry.get(r.person),s=t.stock||{};
 if(!p?.alive||p.tribeId!==t.id)return '人员已不符合';
 if(!academyProjectResident170(p,t))return p.hunger?'饥饿，先保障基本生活':'正在履行其他固定事务';
 if(p.food<academyProjectNeeds170(p))return '口粮不足以安全赴院';
 if(p.food<3&&academyProjectGrain170(t)<.6)return '公仓保护线内无班前口粮';
 if(p.energy<.38)return '需要补休';
 if((s.money||0)<academyTreasuryFloor145(t)+(r.wage145||.5))return '公库保护线内无可用班薪';
 if(!availableTechnology(t).some(k=>academyProjectTopics164.includes(k.id)&&certified(t,k)))return '无通过本地验证的民用项目';
 const j=academyLocalProject164(p,t,r);
 if(!j)return '无可达书院或途中口粮不足';
 if(j.topic==='chemistry'&&r.last!==day&&academyChemistryCommitted164(p))return '今日已赴院或领过口粮，下一日再安排化学工班';
 return academyProjectAt170(p,j.site)?p.food<3?'到岗待领实际班前粮':'已到岗待出工':'赴书院途中';
}
