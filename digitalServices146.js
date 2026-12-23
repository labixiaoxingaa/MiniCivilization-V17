'use strict';
// Local civilian document and technical assistance, never an external service.
const DIGITAL_TICKET146=1.2,DIGITAL_WAGE146=.8;
const digitalMemo146=new WeakMap();
function digitalGate146(t){
 return !!(t&&['power','logic14','network14'].every(k=>t.knowledge.includes(k)));
}
function digitalSites146(t){
 if(!digitalGate146(t))return [];
 return economy.firms.flatMap(f=>{
  if(f.tribe!==t.id||f.money<DIGITAL_WAGE146||v10PowerForFirm(f)<.5)return [];
  const b=buildings.find(x=>x.id===cellAt(f.x,f.y)?.building);
  return b&&['workshop','market','school','academy'].includes(b.type)&&cellTribe(cellAt(b.x,b.y))?.id===t.id?[{f,b}]:[];
 });
}
function digitalPrimary146(p){
 const j=p?.digitalOperator146;if(!p?.alive||!j||j.until<day||day-j.last>12)return false;
 const f=business(j.firm),t=tribeOf(p);
 return !!(f&&digitalGate146(t)&&f.tribe===t.id&&f.digitalStaff146?.person===p.id);
}
function digitalPerson146(p){
 return !!(p?.alive&&p.age>=30&&p.health>=45&&!p.hunger&&p.food>=2.5&&p.energy>=.3&&
   !p.transit10&&!p.urbanMove&&!lineageInTransit(p)&&!campaignAssignment(p)&&!(p.strikeUntil>=day));
}
function digitalWorker146(p,f){
 if(!digitalPerson146(p)||p.tribeId!==f.tribe||educationOf(p)<1.5||p.finance?.paid>0||p.digitalShiftDay146===day)return false;
 const role=careerCommitment143(p);
 return !role||role==='firm'&&p.finance?.job===f.id||role==='digital'&&p.digitalOperator146?.firm===f.id;
}
function digitalBuyer146(p,f){
 if(!digitalPerson146(p)||p.tribeId!==f.tribe||(typeof discretionaryCash148==='function'?discretionaryCash148(p):p.money-2.5)<DIGITAL_TICKET146||p.digitalReceipt146>=day-16)return false;
 return !!((p.finance?.search||0)>=3||p.goal==='精进手艺'||p.finance?.job&&p.finance?.job!==f.id&&p.curiosity>=.55);
}
function digitalPlan146(t){
 const old=digitalMemo146.get(t);
 if(old?.day===day)return old.plan;
 const m=livingMembers(t).filter(digitalPerson146);
 let plan=null;
 for(const {f,b} of digitalSites146(t).sort((a,c)=>a.f.id-c.f.id)){
  if(f.digitalDone146===day)continue;
  const nearby=m.filter(p=>dist(p,b)<=8);
  const accessible=p=>commuteOnSite(p,b)||transportLocalReachable(p,b,10);
  const worker=nearby.filter(p=>digitalWorker146(p,f)).sort((a,c)=>Number(c.id===f.digitalStaff146?.person)-Number(a.id===f.digitalStaff146?.person)||
     Number(c.finance?.job===f.id)-Number(a.finance?.job===f.id)||dist(a,b)-dist(c,b)||a.id-c.id).find(accessible);
  const buyer=worker&&nearby.filter(p=>p.id!==worker.id&&digitalBuyer146(p,f)).sort((a,c)=>dist(a,b)-dist(c,b)||a.id-c.id).find(accessible);
  if(buyer){plan={town:t.id,firm:f.id,site:b.id,worker:worker.id,buyer:buyer.id,day};break;}
 }
 digitalMemo146.set(t,{day,plan});
 return plan;
}
function digitalBook146(){
 return economy.digital146??={delivered:0,tickets:0,wages:0,recent:[],towns:{}};
}
function digitalTurn146(p,t,j){
 if(!j||j.day!==day||!digitalGate146(t)||![j.worker,j.buyer].includes(p.id))return false;
 const pair=digitalSites146(t).find(x=>x.f.id===j.firm&&x.b.id===j.site),worker=registry.get(j.worker),buyer=registry.get(j.buyer);
 if(!pair||worker?.id===buyer?.id)return false;
 const {f,b}=pair;
 if(f.digitalDone146===day||!digitalWorker146(worker,f)||!digitalBuyer146(buyer,f))return false;
 if(!commuteOnSite(p,b)){
  if(transportLocalReachable(p,b,10))moveToward(p,b.x,b.y,3,'walk');
  p.last='前往有供电的数字服务柜台';return false;
 }
 if(p.id===j.worker){j.workerReady=true;p.last='在岗等候数字服务顾客';}
 else{j.buyerReady=true;p.last='到柜台办理技术协助';}
 if(!j.workerReady||!j.buyerReady||!commuteOnSite(worker,b)||!commuteOnSite(buyer,b))return false;
 const ticket=moveCash(buyer,f,DIGITAL_TICKET146),wage=moveCash(f,worker,DIGITAL_WAGE146);
 f.sales=(f.sales||0)+ticket;f.cost=(f.cost||0)+wage;
 const a=finance(worker);a.paid+=wage;a.earned+=wage;
 recordCash(buyer,-ticket,'数字技能协助');recordCash(worker,wage,'数字服务班薪');
 worker.energy=Math.max(0,worker.energy-.12);
 worker.digitalShiftDay146=buyer.digitalReceipt146=f.digitalDone146=day;
 buyer.skill=(buyer.skill||0)+.08;practice11(buyer,'digital',1);
 worker.last='交付数字技能协助并领薪';buyer.last='收到柜台技术协助';
 if(!worker.finance?.job){
  const old=worker.digitalOperator146;
  worker.digitalOperator146={firm:f.id,last:day,until:old?.firm===f.id&&old.until>=day?old.until:day+30};
  f.digitalStaff146={person:worker.id,until:worker.digitalOperator146.until};
 }
 const book=digitalBook146(),item={day,town:t.id,site:b.id,firm:f.id,worker:worker.id,buyer:buyer.id,ticket,wage};
 const tb=book.towns[t.id]??={delivered:0,tickets:0,wages:0};
 for(const row of [book,tb]){row.delivered++;row.tickets+=ticket;row.wages+=wage;}
 book.recent.unshift(item);book.recent.length=Math.min(32,book.recent.length);
 worldTrace('服务',{subject:f.name,action:'数字技能协助已交付',reason:'同一有供电的实体工作点，顾客到场、操作员到岗，实际支付票款与一班工资。',
  delta:{ticket,wage,skill:.08},links:{town:t.id,site:b.id,firm:f.id}});
 return true;
}
function digitalChoices146(p,choices){
 const t=tribeOf(p);if(!digitalGate146(t)||!digitalPerson146(p))return;
 const j=digitalPlan146(t);if(!j||![j.worker,j.buyer].includes(p.id))return;
 const b=buildings.find(b=>b.id===j.site);if(!b)return;
 choices.push({name:p.id===j.worker?'数字服务值班':'办理数字技能协助',
  score:(p.id===j.worker?10.9:7.1)+Number(commuteOnSite(p,b))*1.1,
  reason:'有供电的真实企业柜台；到场、交付和支付才计账',perform:()=>digitalTurn146(p,t,j)});
}
function digitalSummary146(t=null){
 const b=economy.digital146,a=t?b?.towns?.[t.id]:b;
 const towns=t?[t]:activeTribes(),sites=towns.flatMap(digitalSites146);
 return {powered:sites.length,filled:sites.filter(({f})=>digitalPrimary146(registry.get(f.digitalStaff146?.person))).length,
  delivered:a?.delivered||0,tickets:a?.tickets||0,wages:a?.wages||0,
  recent:(b?.recent||[]).filter(r=>!t||r.town===t.id).slice(0,6)};
}
function digitalPanel146(t){
 const a=digitalSummary146(t);
 return '<h3>数字服务柜台 · 实际交付账</h3><p>合格供电场地 '+a.powered+' · 有在任操作员 '+a.filled+
  ' · 累计实际交付 '+a.delivered+' · 客付 '+a.tickets.toFixed(1)+' · 已付班薪 '+a.wages.toFixed(1)+'</p>'+
  (a.recent.map(r=>'<p>第 '+r.day+' 天 · 场地 #'+r.site+' · 交付 1 次 · 票款 '+r.ticket.toFixed(1)+' · 班薪 '+r.wage.toFixed(1)+'</p>').join('')||'<p>尚无已交付服务。需要发电、逻辑电路、网络技术及实供电，有需求才安排。</p>');
}

