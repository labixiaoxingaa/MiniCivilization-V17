// Optional, conservative handover of an unperformed long-distance contract. No firing for mere inactivity.
// The old contract remains in force during travel and until another employer has actually paid a voluntary shift.
'use strict';
const laborNativeReady214=shiftAvailable17,laborNativeCommute214=commuteState,laborNativeChoice214=socialChoice,laborRoutine214=routine14;
let laborHandoff214=null;
function laborBook214(){return economy.laborMobility214??={offers:{},events:[],trialWages:0,handoffs:0,renewals:0,failed:0};}
function laborLog214(action,p,old,f,why,amount=0){
 const b=laborBook214(),r={day,action,person:p.id,old:old?.id??null,firm:f?.id??null,why,paid:amount};b.events.unshift(r);b.events.length=Math.min(b.events.length,80);
 worldTrace('劳动合同',{subject:p.name,action,reason:why,delta:{wage:amount},links:{person:p.id,firm:f?.id??null,previous:old?.id??null}});}
function laborOld214(p){const a=p?.finance,old=a&&business(a.job);return old&&a.contract25?.firm===old.id&&p.tribeId!==old.tribe?old:null;}
function laborProtected214(p,old){
 const a=p?.finance,c=a?.contract25;
 return !p?.alive||!old||!c||c.state==='待岗'||!Number.isInteger(c.since)||p.age<30||p.health<65||p.hunger||p.food<2||p.ill11||p.energy<.35||
  !!p.expecting169||p.lastBirth!=null&&p.lastBirth>=0&&day-p.lastBirth<12||p.transit10||p.urbanMove||lineageInTransit(p)||campaignAssignment(p)||publicDutyOf156(p)||
  a.owner||p.strikeUntil>=day||p.walkout?.end>=day||(p.children||[]).some(id=>{const q=registry.get(id);return q?.alive&&q.age<30&&q.home===p.home&&(q.hunger||q.ill11);});
}
function laborAge214(p,c){
 const s=p.finance?.lastShift17,r=c.fulfilled214,renew=c.renewed214;
 return day-Math.max(c.since,r?.day??c.since,s?.firm===c.firm?s.day:c.since,renew??c.since);
}
function laborReadyOld214(p,old=laborOld214(p)){return !!old&&!laborProtected214(p,old)&&laborAge214(p,p.finance.contract25)>=40;}
function laborRoute214(p,f){
 if(!crossBorderEmployer142(p,f))return [];
 if(commuteOnSite(p,f))return [tileKey(p.x,p.y)];
 if(p.tribeId!==f.tribe)return crossBorderWalkPath142(p,f)||[];
 if(dist(p,f)>18)return [];const r=travelPath(tileKey(p.x,p.y),tileKey(f.x,f.y),1);return r.length<=25?r:[];
}
function laborFunded214(f){
 if(!f||!Number.isFinite(f.wage)||f.wage<=0||f.money<f.wage||!Number.isFinite(f.posts))return 0;
 return Math.max(0,Math.min(f.posts,Math.floor(f.money/f.wage))-companyJobs(f).length);
}
function laborDeliverable214(f){return !!f&&(!f.maintenance||(f.stock||0)>0)&&(!Number.isFinite(f.posts)||f.shifts<f.posts);}
function laborCapacity214(p,f,old){
 if(!old||!f||f===old||!laborFunded214(f)||!laborDeliverable214(f)||refusesShift(p,f))return false;
 if(p.tribeId!==f.tribe&&companyJobs(f).filter(q=>q.tribeId!==f.tribe).length>=2)return false;
 return true;
}
function laborOptions214(p,old){
 if(!laborReadyOld214(p,old)||p.finance.lastShift17?.day===day||p.mobilityPaid214===day)return [];
 const approved=[];for(const f of economy.firms){if(!laborCapacity214(p,f,old)||!crossBorderEmployer142(p,f)||dist(p,f)>18)continue;
  const path=laborRoute214(p,f);if(!path.length)continue;
  const steps=path.length-1,net=f.wage-.04*steps;if(net<.65+.25*(p.ambition||0))continue;
  approved.push({f,steps,net});}
 return approved.sort((a,b)=>b.net-a.net||a.steps-b.steps||a.f.id-b.f.id);
}
function laborOffer214(p,old,n){
 if(!n||!laborOptions214(p,old).some(q=>q.f.id===n.id))return false;
 const b=laborBook214(),saved=b.offers[p.id];if(saved&&saved.until>=day&&saved.old===old.id&&saved.firm===n.id)return true;
 b.offers[p.id]={old:old.id,firm:n.id,since:p.finance.contract25.since,accepted:day,until:day+12};laborLog214('本人选择试班',p,old,n,'保留原有劳动合同；须在另一真实有薪岗位实际完成一班后才能转约。');return true;
}
function laborReturnProof214(p,old){
 if(!old||laborProtected214(p,old)||p.mobilityPaid214===day||p.finance.lastShift17?.day===day||!crossBorderEmployer142(p,old)||!laborDeliverable214(old)||old.money<old.wage||refusesShift(p,old))return null;
 const c=p.finance.contract25,s=p.finance.lastShift17,recentContract=day-c.since<=12&&day>=c.since&&!(s?.firm===old.id&&s.day>=c.since)&&!c.fulfilled214;
 if(!recentContract&&laborAge214(p,c)<40)return null;
 // Generic hauling is actual maintenance stock handling. Do not let a mismatched occupation operate specialist production.
 const matching=p.role===['food','wood','tools'].indexOf(old.sector);
 if(!matching&&(!old.maintenance||!(old.stock>0)))return null;
 const route=laborRoute214(p,old);if(route.length)return {recentContract,matching,steps:route.length-1,mode:'walk'};
 const transit=typeof v10TransitEstimate142==='function'?v10TransitEstimate142(p,old):null;
 if(transit?.l&&transit.l.active!==false&&!transit.l.dormant143&&transit.cost<transit.walkCost&&(transit.l.completed||0)>0)
  return {recentContract,matching,steps:Math.ceil(transit.cost),mode:'registeredTransit'};
 return null;
}
function laborReturnVisit214(p,old){
 const proof=laborReturnProof214(p,old);if(!proof)return false;
 if(commuteOnSite(p,old))return laborRenew214(p,old);
 const x=p.x,y=p.y;shift(p,old);if(x!==p.x||y!==p.y||p.transit10){const b=laborBook214();b.returnWalks=(b.returnWalks||0)+1;p.returnWalk214={day,firm:old.id};}
 return false;
}
function laborRenew214(p,old){
 const proof=laborReturnProof214(p,old);if(!proof||!commuteOnSite(p,old))return false;
 // Ordinary old-employer shift, not a free paper extension. If it cannot pay, it cannot renew by assertion.
 const before=p.finance.paid||0;shift(p,old);
 if(p.finance.lastShift17?.firm!==old.id||p.finance.lastShift17.day!==day||!(p.finance.paid>before))return false;
 p.finance.contract25.renewed214=day;p.mobilityPaid214=day;delete laborBook214().offers[p.id];if(proof.recentContract)laborBook214().onboarded=(laborBook214().onboarded||0)+1;else laborBook214().renewals++;
 laborLog214(proof.recentContract?'本人签约后首次实薪':'原岗有薪续履',p,old,old,'本人到原有岗位并取得原雇主当日真实工资，长期未履行计时重新开始。',p.finance.paid-before);return true;
}
function laborTry214(p){
 const b=economy.laborMobility214,j=b?.offers?.[p.id],old=laborOld214(p),f=j&&business(j.firm);if(!j)return false;
 if(!old||j.old!==old.id||j.since!==p.finance.contract25.since||j.until<day||!f){delete b.offers[p.id];return false;}
 if(!laborReadyOld214(p,old)||!laborCapacity214(p,f,old)||p.finance.lastShift17?.day===day||p.mobilityPaid214===day)return false;
 const path=laborRoute214(p,f);if(!path.length)return false;
 if(!commuteOnSite(p,f)){if(p.tribeId===f.tribe)moveToward(p,f.x,f.y,3,'walk');else crossBorderWalk142(p,f);p.last='按本人接受的试班路线步行，尚未转约';return false;}
 const previous=laborHandoff214;laborHandoff214={p,old,f,j,initialPaid:p.finance.paid||0,initialShifts:f.shifts||0,initialMoney:f.money,done:false};
 try{shift(p,f);if(!laborHandoff214.done){b.failed++;return false;}return true;}finally{laborHandoff214=previous;}
}
shiftAvailable17=function(p,f){if(p.mobilityPaid214===day)return false;const x=laborHandoff214;
 if(x?.p===p&&x.f===f&&!x.done)return p.finance?.job===x.old.id&&laborReadyOld214(p,x.old)&&laborCapacity214(p,f,x.old)&&p.finance.lastShift17?.day!==day&&commuteOnSite(p,f);
 return laborNativeReady214(p,f);};
commuteState=function(p,f,status,why,wage=0){
 const x=laborHandoff214,a=p?.finance;let handed=false,old;
 if(x?.p===p&&x.f===f&&!x.done&&status==='working'&&wage>0&&wage+1e-7>=f.wage&&f.shifts>x.initialShifts&&x.initialMoney-f.money+1e-7>=f.wage&&a.paid-x.initialPaid+1e-7>=wage&&
  a.job===x.old.id&&a.contract25?.since===x.j.since&&x.j.accepted>=x.j.since&&day>x.j.since&&commuteOnSite(p,f)&&p.mobilityPaid214!==day){
  old=x.old;const prev=a.contract25,book=laborBook214();
  // Only now: actual production/stock handling has run, the new employer has paid, and the person opted in to THIS counterparty.
  employmentEnd25(p,old,'本人选择其他岗位，已取得新雇主真实工薪后交接');a.job=f.id;a.contract25={firm:f.id,since:day,state:'在职',reason:'本人同意试班并实领新雇主工资'};
  a.priorMobility214={old:old.id,since:prev.since,ended:day,paidElsewhere:f.id,wage};p.mobilityPaid214=day;
  book.handoffs++;book.trialWages+=wage;delete book.offers[p.id];x.done=true;handed=true;
 }
 const value=laborNativeCommute214(p,f,status,why,wage);
 if(status==='working'&&wage>0&&p.finance?.job===f.id&&p.finance.contract25?.firm===f.id&&p.finance.lastShift17?.day===day)
  p.finance.contract25.fulfilled214={day,firm:f.id,wage};
 if(handed){commuteDemandHired(p,f);laborLog214('新岗实薪后自愿转约',p,old,f,'原约持续未履行、无保护性停工；新班在真实企业到岗并已付款，原岗释放但无人自动补招。',wage);}
 return value;
};
socialChoice=function(p,list){laborNativeChoice214(p,list);const old=laborOld214(p);
 if(!old||p.finance.lastShift17?.day===day||p.mobilityPaid214===day)return;
 const proof=laborReturnProof214(p,old);
 if(proof&&!proof.matching)list.push({name:'按原合同通勤并办理清库班',score:6.2+(p.ambition||0)+Math.min(1,old.wage/2)+(p.money<7?1.25:0)-(p.food<3?3.8:0)-Math.min(1,proof.steps/25),reason:'当事人已有合法工作合同；只搬运雇主实际库存，有路有工资。赴岗本身不结薪，不改变专长。',perform:()=>laborReturnVisit214(p,old)});
 if(!laborReadyOld214(p,old))return;
 const saved=economy.laborMobility214?.offers?.[p.id];if(saved&&saved.old===old.id&&saved.until>=day){
  list.push({name:'履行本人选择的新岗位试班',score:3.6,reason:'先走到真实新工地，未完成实薪时保留原合同。',perform:()=>laborTry214(p)});return;}
 if((day+p.id)%3!==0)return;const a=laborOptions214(p,old),n=a[0],oldPath=laborRoute214(p,old),oldScore=oldPath.length&&old.money>=old.wage&&laborDeliverable214(old)?old.wage-.04*(oldPath.length-1):0;
 if(oldScore>0&&commuteOnSite(p,old)&&proof?.matching)list.push({name:'留任原岗并实际履约',score:2+Math.min(2,oldScore),reason:'本人在原岗，雇主能付工资；可继续原合同。',perform:()=>laborRenew214(p,old)});
 // Real economic preference: no unilateral timeout or blanket compulsory foreign hiring. The application competes against the ordinary daily menu.
 if(n&&n.net>=Math.max(.8,oldScore+.15))list.push({name:'自主选择替代工班',score:1.8+Math.min(2.6,n.net*.65)+(p.money<6?.45:0),reason:'长期未从原岗领薪；已核替代岗位的工资、空缺和可达性，申请不会解除现有合同。',perform:()=>{if(laborOffer214(p,old,n.f))laborTry214(p);}});
};
routine14=function(p,...args){const j=economy.laborMobility214?.offers?.[p.id];if(j&&j.until>=day&&p.finance?.job===j.old||p.returnWalk214&&p.returnWalk214.firm===p.finance?.job&&day-p.returnWalk214.day<=3)return false;return laborRoutine214(p,...args);};
const laborPrepare214=prepareEconomy;prepareEconomy=function(...args){const ret=laborPrepare214(...args),b=economy.laborMobility214;if(b&&day%12===0)for(const [id,j] of Object.entries(b.offers)){const p=registry.get(+id);if(j.until<day||!p?.alive||p.finance?.job!==j.old)delete b.offers[id];}return ret;};
function laborSummary214(){const b=economy.laborMobility214;return {handoffs:b?.handoffs||0,trialWages:b?.trialWages||0,oldPaidRenewals:b?.renewals||0,newContractFirstPaid:b?.onboarded||0,returnWalkingTurns:b?.returnWalks||0,unsuccessfulOnsite:b?.failed||0,open:Object.values(b?.offers||{}).filter(j=>j.until>=day).length,events:(b?.events||[]).slice(0,12)};}