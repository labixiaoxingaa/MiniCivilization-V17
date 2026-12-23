()=>{
 const checks=[],ok=(v,k)=>{if(!v)throw Error(k);checks.push(k);return v;},eq=(a,b)=>Math.abs(a-b)<1e-6;
 const towns=activeTribes();let oldT,local,site,oldSite;
 for(const t of towns){for(const q of towns){if(t===q)continue;const bs=buildings.filter(b=>cellTribe(cellAt(b.x,b.y))?.id===t.id),cs=buildings.filter(b=>cellTribe(cellAt(b.x,b.y))?.id===q.id);
 for(const a of bs)for(const b of cs)if(!local&&dist(a,b)>=3&&dist(a,b)<=16&&urbanRoadWalk(a,b)<=20){local=t;oldT=q;site=a;oldSite=b;}
 if(local)break;}if(local)break;}
 ok(local&&oldT,'real reachable workplaces in separate municipalities');
 const m=livingMembers(local),p=m.find(z=>z.age>=30&&!z.finance?.owner&&!publicDutyOf156(z)&&!z.expecting169&&!z.urbanMove&&!lineageInTransit(z)&&!campaignAssignment(z));
 ok(p,'an existing adult resident can choose');const voter=p.id;Object.assign(p,{health:95,hunger:0,food:15,energy:.95,money:8,ill11:null,lastBirth:-100});
 for(const id of p.children||[]){const child=registry.get(id);if(child?.alive){child.food=Math.max(6,child.food);child.hunger=0;child.ill11=null;}}
 const rr=relationOf(local.id,oldT.id);Object.assign(rr,{state:'同盟',tension:0,score:90});
 const firm=(id,t,pt,wage)=>({id,name:'受控企业'+id,tribe:t.id,x:pt.x,y:pt.y,owner:0,sector:'tools',money:50,stock:24,wage,cost:0,shifts:0,maintenance:true,posts:3,output:0,inputs:5});
 const old=firm(89911,oldT,oldSite,1),alt=firm(89912,local,site,2);economy.firms.push(old,alt);day+=70;
 const f=finance(p);f.job=old.id;f.contract25={firm:old.id,since:day-55,state:'在职'};f.lastShift17={day:day-60,firm:alt.id};p.x=old.x;p.y=old.y;f.paid=f.paid||0;
 ok(laborReadyOld214(p,old)&&f.job===old.id,'a wage at another employer BEFORE signing does not release long-standing contract');
 p.ill11={};ok(!laborReadyOld214(p,old)&&!laborOffer214(p,old,alt)&&f.job===old.id,'short illness protected');p.ill11=null;
 const savedSince=f.contract25.since;f.contract25.since=day-6;ok(!laborReadyOld214(p,old),'short lapse protected');f.contract25.since=savedSince;
 f.contract25.state='待岗';ok(!laborReadyOld214(p,old),'official employer-funded leave/waiting status protected');f.contract25.state='在职';
 const recordedRole=p.role;p.role=7;const oldFlag=old.maintenance;old.maintenance=false;
 ok(!laborReturnProof214(p,old),'role mismatch cannot operate specialist production');old.maintenance=oldFlag;
 const menu=[];socialChoice(p,menu);ok(menu.some(z=>z.name==='按原合同通勤并办理清库班'),'paid stock-handling action exists for a contracted worker with a different general occupation');
 const have=p.money,oldMoney=old.money;
 ok(laborRenew214(p,old)&&f.job===old.id&&eq(oldMoney-old.money,1)&&eq(p.money-have,1),'old job can actively renew only by normal paid work');ok(!shiftAvailable17(p,old)&&!laborReadyOld214(p,old),'paid renewal stops expiry and prevents a duplicate shift');
 day+=41;old.shifts=0;alt.shifts=0;const ci=f.contract25.since;const base=alt.money;alt.money=0;ok(!laborOffer214(p,old,alt)&&f.job===old.id,'no funded alternative means no transfer');alt.money=base;
 ok(laborOffer214(p,old,alt),'resident accepts specific funded reachable trial while keeping old job');const sh0=alt.shifts,pc=p.money,ec=alt.money;
 ok(!laborTry214(p)&&f.job===old.id&&eq(pc,p.money)&&eq(alt.money,ec),'travel alone grants no pay, reassignment or release');
 const trial=laborBook214().offers[p.id];ok(trial.old===old.id&&trial.firm===alt.id,'recorded consent identifies original and new employer');
 // A real physical route, not teleportation, carries the worker to the trial.
 for(let i=0;i<38&&!commuteOnSite(p,alt);i++)laborTry214(p);ok(commuteOnSite(p,alt),'worker physically walks the actual path to new site');
 alt.stock=0;ok(!laborTry214(p)&&f.job===old.id&&eq(p.money,pc),'no goods/no executable duty, no release');alt.stock=24;
 const startStock=alt.stock,n0=people.filter(q=>q.alive).length;
 ok(laborTry214(p)&&f.job===alt.id&&f.contract25.firm===alt.id&&f.lastContract25.firm===old.id&&f.lastContract25.since===ci,'only a real completed, paid alternative shift transfers the old contract');
 ok(eq(ec-alt.money,2)&&eq(p.money-pc,2)&&eq(startStock-alt.stock,2)&&alt.shifts===sh0+1&&f.lastShift17.day===day&&f.lastShift17.firm===alt.id,'actual employer debited; sole worker credited; actual inventory and duty reconciled');
 const prior=f.priorMobility214;ok(prior.old===old.id&&prior.paidElsewhere===alt.id&&prior.ended>prior.since&&eq(prior.wage,2),'dated later counterparty wage is an audit receipt');
 ok(!companyJobs(old).some(q=>q.id===voter)&&companyJobs(alt).filter(q=>q.id===voter).length===1,'previous quota released without duplication or fake replacement');
 ok(!shiftAvailable17(p,alt)&&!laborTry214(p)&&eq(alt.money,ec-2)&&people.filter(q=>q.alive).length===n0&&p.tribeId===local.id,'no second payroll, population change, or change of citizenship');
 return {checks,day,worker:voter,old:old.id,alternative:alt.id,oldRenewalWage:1,laterAlternativeWage:2,since:ci,genuineLaterDay:day,oldSeatsFilledAfter:companyJobs(old).length,summary:laborSummary214()};
}