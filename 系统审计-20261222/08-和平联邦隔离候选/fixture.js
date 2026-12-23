()=>{
 const checks=[],ok=(v,k)=>{if(!v)throw Error(k);checks.push(k);return v;},eq=(a,b)=>Math.abs(a-b)<1e-7;
 const ts=activeTribes().sort((x,y)=>livingMembers(y).length-livingMembers(x).length);let [a,b]=ts;
 // Controlled prerequisites: two present-day representative municipal governments, each with 28+ registered people,
 // real homes, a lawfully placed working council and a liquid treasury. No treaty, wages or service receipt is injected.
 for(const t of [a,b]){
  if(livingMembers(t).length<28){for(const other of ts.slice(2))for(const p of livingMembers(other).slice()){if(livingMembers(t).length>=28)break;setResidentTown17(p,t.id);}}
  if(!charterOffice212(t)){let q;const houses=buildings.filter(h=>h.type==='house'&&cellTribe(cellAt(h.x,h.y))?.id===t.id);
   for(const h of houses){for(let dy=-5;dy<=5&&!q;dy++)for(let dx=-5;dx<=5&&!q;dx++){
    const x=h.x+dx,y=h.y+dy;if(x<0||y<0||x+4>=W||y+4>=H||cellTribe(cellAt(x,y))?.id!==t.id||!tileFree('council',x,y))continue;q=makeBuilding('council',x,y,true);}if(q)break;}}
  const o=charterOffice212(t), m=livingMembers(t);ok(o&&m.length>=28,'mature host and legal office '+t.id);
  t.nation={day:day-20,name:t.name+'国',capital:t.name+'城',x:o.x,y:o.y,fund:{money:0}};ensureStock(t).money=300;
  for(const p of m){p.kind=1;p.trust=1;}const d=m.find(p=>p.age>=30&&!p.urbanMove&&!lineageInTransit(p)&&!publicDutyOf156(p));ok(d,'available officer '+t.id);
  t.leader=d.id;Object.assign(d,{health:95,hunger:0,food:8,energy:1,x:o.x,y:o.y});
 }
 const ids=[a.id,b.id],rel=relationOf(a.id,b.id);Object.assign(rel,{score:83,state:'同盟',tension:6});
 const ben=charterOffice212(b),away=livingMembers(a).filter(p=>p.age>=30&&p.id!==a.leader&&p.home&&cellTribe(cellAt(lineageDwelling(p.home).x,lineageDwelling(p.home).y))?.id===a.id).slice(0,2);
 ok(away.length===2,'two actual home-origin employees located');const officerA=registry.get(a.leader),officerB=registry.get(b.leader);
 const f={id:99872,name:'受控真实清库企业',tribe:b.id,x:ben.x,y:ben.y,owner:b.leader,sector:'tools',money:150,stock:80,cost:0,shifts:0,maintenance:true,wage:1,output:0,inputs:20,posts:80,workers:away.map(p=>p.id)};economy.firms.push(f);
 for(const p of away){Object.assign(finance(p),{job:f.id,contract25:{state:'在岗'}});Object.assign(p,{x:ben.x,y:ben.y,food:8,hunger:0,energy:1});}
 const populationBefore=people.filter(p=>p.alive).map(p=>[p.id,p.tribeId,p.home]),cash=(t)=>ensureStock(t).money;
 // Isolated fiscal and diplomacy negative gates; no spoofed date of commerce or commuting.
 delete (economy.stateGov23?.sales||{})[pairKey(a.id,b.id)];economy.charterUnion212=undefined;
 ok(!charterPlan212(a,b),'no actual trade or paid commute cannot propose');
 const work=(p)=>{const c=f.money,start=p.money,old=f.stock;shift(p,f);ok(eq(c-f.money,1)&&eq(old-f.stock,2)&&p.money>=start+1-.000001,'actual employer wage and goods leave firm for '+p.id+' D'+day);};
 for(let n=0;n<3;n++){day++;for(const p of away)work(p);}
 ok(charterLink212(a,b).valid&&charterLink212(a,b).days>=3,'actual two workers and three dated workdays constitute an auditable link');
 const aCash=cash(a);ensureStock(a).money=0;ok(!charterPlan212(a,b),'insolvent local cannot propose');ensureStock(a).money=aCash;
 const score=rel.score;rel.score=35;ok(!charterPlan212(a,b),'diplomatic distrust cannot propose');rel.score=score;
 let j=ok(charterPlan212(a,b),'bilateral plan from funded competent towns');
 const oA=charterOffice212(a);officerA.x=ben.x;officerA.y=ben.y;ok(!charterSign212(officerA,j),'officer cannot sign another towns office');officerA.x=oA.x;officerA.y=oA.y;
 const beforeA=cash(a),beforeB=cash(b);
 ok(charterSign212(officerA,j),'first local household majority authorized by real officer');for(const p of livingMembers(b)){p.trust=0;p.kind=0;}
 ok(!charterSign212(officerB,j)&&j.phase==='closed'&&!charterGroup212(a.id)&&eq(beforeA,cash(a))&&eq(beforeB,cash(b)),'second majority rejected; no union, nor fee');
 for(const p of livingMembers(b)){p.kind=1;p.trust=1;}day+=36;for(let n=0;n<3;n++){day++;for(const p of away)work(p);}
 day+=((12-day%12)%12);charterCloseDay212();j=charterBook212().jobs[ids.slice().sort((u,v)=>u-v).join(':')];ok(j?.phase==='votes','actual daily planner reopens after cooling off');
 for(const who of [officerA,officerB]){const choices=[];stateGovernanceChoices23(who,choices);const c=choices.find(c=>c.name==='和平联邦宪章审议');ok(c,'normal resident turn offers ratification');c.perform();}
 ok(j.phase==='trial'&&politicalSovereign25(a)!==politicalSovereign25(b),'even unanimous proposals do not create sovereignty before service');const savedCash=cash(b);ensureStock(b).money=0;day++;work(away[0]);ok(!charterGroup212(a.id)&&charterBook212().paid===0,'withheld service if either treasury below protected floor');ensureStock(b).money=savedCash;
 const otherHome=buildings.find(h=>h.type==='house'&&cellTribe(cellAt(h.x,h.y))?.id===b.id);ok(otherHome,'work town has a real residential address');const originalHome=away[0].home;away[0].home=otherHome.id;day++;work(away[0]);ok(!charterGroup212(a.id)&&charterBook212().paid===0,'different passport while home and workplace share town cannot activate public commuter benefit');away[0].home=originalHome;
 day++;const x=cash(a),y=cash(b),person=away[0],c=person.money,firmMoney=f.money;
 work(person);let u=charterGroup212(a.id);
 ok(u&&u===charterGroup212(b.id)&&politicalSovereign25(a)===politicalSovereign25(b)&&charterBase212(a)!==charterBase212(b),'charter activates after service only; same federal but distinct municipal sovereignty');
 ok(eq(x-cash(a),.25)&&eq(y-cash(b),.25)&&eq(person.money-c,1.5)&&eq(firmMoney-f.money,1),'each member pays .25; worker receives .50 in addition to actual employer wage; cash conserved');
 const receipt=charterBook212().receipts[0];ok(receipt.person===person.id&&receipt.firm===f.id&&eq(receipt.received,.5)&&eq(u.paid,.5),'auditable grant with identities, allocation and amount');
 ok(!charterSubsidy212(charterBook212().trips[person.id].at(-1))&&eq(u.paid,.5),'same signed shift cannot pay again');
 ok(!declareWar(a,b,'宪章内部禁止冲突',false)&&rel.state!=='战争','member government cannot declare internal conflict');
 const sa=cash(a),sb=cash(b);administrative14(a,livingMembers(a));administrative14(b,livingMembers(b));ok(eq(sa,cash(a))&&eq(sb,cash(b)),'no legacy imperial 7% remittance between consenting peers');
 const sovereign=politicalPolities25().find(v=>v.id===u.seat);ok(sovereign.residents===livingMembers(a).length+livingMembers(b).length,'federal roll is sum of unique member registers');
 const metro=charterMetro212().find(v=>v.centers.includes(a.id)&&v.centers.includes(b.id));ok(metro&&metro.servedResidents>0&&metro.servedResidents<sovereign.residents,'metro counts only actually connected worker households, not both whole town rolls');
 const domestic=livingMembers(b).find(p=>p.age>=30&&p.home&&cellTribe(cellAt(lineageDwelling(p.home).x,lineageDwelling(p.home).y))?.id===b.id&&p.id!==b.leader);
 if(!domestic)throw Error('missing domestic negative control');Object.assign(domestic,{x:ben.x,y:ben.y});Object.assign(finance(domestic),{job:f.id,contract25:{state:'在岗'}});work(domestic);
 const again=charterMetro212().find(v=>v.centers.includes(a.id));ok(again.servedResidents===metro.servedResidents&&again.workers===metro.workers,'new domestic-only payroll must not inflate a cross-center catchment');
 ok(JSON.stringify(populationBefore)===JSON.stringify(people.filter(p=>p.alive).map(p=>[p.id,p.tribeId,p.home])),'no birth, reassignment, house transfer or disappearance');
 // Durable world serialization is checked by Python wrapper before withdrawal.
 return {checks,ids,day,union:u.id,seat:u.seat,sovereign:sovereign.residents,metro,paid:u.paid,receipt,people:populationBefore.length};
}