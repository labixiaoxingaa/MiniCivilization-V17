'use strict';
// Paid cross-border work is evidence, not migration or a guaranteed new contract.
function talentBook145(){return economy.talent145??={paid:{},reviews:{},pending:{},histories:{},recent:[],towns:{},settled:0,returned:0,cancelled:0};}
function talentMobilityPaid145(p,f,status,wage){
 if(status!=='working'||!(wage>0)||p.tribeId==null||p.tribeId===f.tribe||p.finance?.job!==f.id||
   !commuteOnSite(p,f)||p.age<30||p.skill<2&&!professionProfile158(p,f).fit)return;
 const b=talentBook145(),old=b.paid[p.id],a=old?.job===f.id&&old.from===p.tribeId?old:{job:f.id,from:p.tribeId,to:f.tribe,days:[]};
 a.days=a.days.filter(d=>day-d.day<=30);
 if(a.days.at(-1)?.day!==day)a.days.push({day,wage});
 b.paid[p.id]=a;
}
function talentHousehold145(p){
 const home=p.home;if(!home)return [];
 const linked=new Set([p.id,p.partner,...(p.children||[])]);
 if(p.partner){const q=registry.get(p.partner);for(const id of q?.children||[])linked.add(id);}
 const m=[...linked].map(id=>registry.get(id)).filter(q=>q?.alive&&(q.id===p.id||q.id===p.partner||q.age<30));
 const set=new Set(m.map(q=>q.id));
 if(!m.length||m.some(q=>q.home!==home||q.tribeId!==p.tribeId||!q.alive||q.urbanMove||lineageInTransit(q)||q.hunger||q.health<=35||
   q.finance?.owner||campaignAssignment(q)||tribeOf(q)?.leader===q.id||
   q.age<30&&((q.parents||[]).some(id=>registry.get(id)?.alive&&!set.has(id))||!(q.parents||[]).some(id=>set.has(id)&&registry.get(id)?.age>=30))))return [];
 return m.sort((a,b)=>a.id-b.id);
}
function talentLocalWage145(p,t){
 const home=lineageDwelling(p.home)||p;const firms=economy.firms.filter(f=>f.tribe===t.id&&f.posts>0&&!f.maintenance&&f.money>=f.wage&&
   (p.finance?.job===f.id||companyJobs(f).length<f.posts)&&dist(home,f)<24&&lineagePath(home,f).length);
 return Math.max(0,...firms.map(f=>f.wage+professionOffer158(p,f)));
}
function talentOffer145(p,proof){
 const from=tribeOf(p),to=tribes.find(t=>t.id===proof.to),f=business(proof.job);
 if(!from||from.id!==proof.from||!to||from===to||!f||p.finance?.job!==f.id||f.tribe!==to.id||
   f.maintenance||f.posts<1||f.money<2*f.wage||!crossBorderEmployer142(p,f)||relationOf(from.id,to.id).state==='战争')return null;
 const paid=proof.days.filter(x=>day-x.day<=25);
 if(paid.length<6||paid.at(-1).day-paid[0].day<10||day-paid.at(-1).day>5)return null;
 const workers=companyJobs(f);
 if(!workers.some(q=>q.id===p.id)||workers.length>f.posts)return null;
 const avg=paid.reduce((n,x)=>n+x.wage,0)/paid.length;
 const wage=Math.min(f.wage+(professionIncumbent158(f)===p?professionOffer158(p,f):0),avg),local=talentLocalWage145(p,from),gain=wage-local-foodNeed(p)*(quote(to,'food')-quote(from,'food'));
 if(gain<Math.max(.75,local*.18)||wage<1.35)return null;
 const m=talentHousehold145(p);if(!m.length)return null;
 // An independently employed adult or a dissenting adult keeps the household home.
 if(m.some(q=>q!==p&&q.age>=30&&((q.finance?.job&&business(q.finance.job)?.tribe!==to.id)||
  (q.kind||0)*.40+(q.trust||0)*.28+Math.min(gain,2)*.23<.60)))return null;
 const oldHome=lineageDwelling(p.home);
 if(lifeBook().houses[p.home]?.crop>0)return null;
 const h=lineageSettleTargets(m,to).filter(h=>!h.urban&&dist(f,h)<=12)
  .sort((a,b)=>dist(a,f)-dist(b,f)||a.id-b.id).slice(0,8)
  .find(h=>m.every(q=>lineagePath(q,h).length&&crossBorderWalkPath142(q,h)?.length));
 if(!oldHome||!h)return null;
 return {from,to,f,m,h,wage,local,gain};
}
function talentFlow145(b,id){return b.towns[id]??={id:+id,incoming:0,outgoing:0,returned:0,byRole:{}};}
function talentComplete145(){
 const b=economy.talent145;if(!b)return;
 for(const [sid,j] of Object.entries(b.pending)){
  if(economy.lineage?.trips[sid])continue;
  delete b.pending[sid];
  const done=j.members.map(id=>registry.get(id)).filter(p=>p?.alive&&p.tribeId===j.to&&p.trafficJourney?.journey===j.journey&&p.trafficJourney.status==='arrived');
  if(!done.some(p=>p.id===j.person)){b.cancelled++;continue;}
  const returning=b.histories[j.person]?.origin===j.to;
  b.histories[j.person]={origin:b.histories[j.person]?.origin??j.from,last:day};
  const row={day,from:j.from,to:j.to,person:j.person,role:j.role,reason:j.reason,returning,people:done.length,firm:j.firm,netAdvantage:j.netAdvantage};
  const f=talentFlow145(b,j.from),t=talentFlow145(b,j.to);f.outgoing++;t.incoming++;
  f.byRole[j.role]??={incoming:0,outgoing:0,returned:0};t.byRole[j.role]??={incoming:0,outgoing:0,returned:0};
  f.byRole[j.role].outgoing++;t.byRole[j.role].incoming++;
  if(returning){b.returned++;t.returned++;t.byRole[j.role].returned++;}else b.settled++;
  b.recent.unshift(row);b.recent.length=Math.min(80,b.recent.length);
  worldTrace('人才迁居',{subject:registry.get(j.person).name,action:returning?'实际回流':'实际迁居',
   reason:row.reason,delta:{people:row.people},links:{person:j.person,from:j.from,to:j.to,firm:j.firm}});
 }
}
function talentMobilityDay145(){
 const b=economy.talent145;if(!b)return;
 talentComplete145();
 if(day%6)return;
 for(const [id,proof] of Object.entries(b.paid)){
  const p=registry.get(+id);
  if(!p?.alive||day-(proof.days.at(-1)?.day??0)>40){delete b.paid[id];delete b.reviews[id];continue;}
  if(Object.values(b.pending).some(x=>x.members.includes(p.id))||day-(b.histories[p.id]?.last??-100)<60)continue;
  const x=talentOffer145(p,proof);
  if(!x){delete b.reviews[id];continue;}
  const sig=x.from.id+':'+x.to.id+':'+x.f.id+':'+x.m.map(q=>q.id).join('.');
  const old=b.reviews[id];if(old?.day===day)continue;
  b.reviews[id]={day,sig,count:old?.sig===sig&&day-old.day===6?old.count+1:1};
  if(b.reviews[id].count<2)continue;
  const reason='外地在岗班薪已实际收取，稳定净优势已两次复核；家庭同意、有真实空床并携粮步行';
  if(!lineageStartJourney(x.m,x.from,x.to,x.h,reason))continue;
  const journey=economy.lineage.journeySerial;
  b.pending[journey]={journey,from:x.from.id,to:x.to.id,person:p.id,role:professions[p.role]?.name||String(p.role),members:x.m.map(q=>q.id),firm:x.f.id,netAdvantage:+x.gain.toFixed(2),reason};
  delete b.reviews[id];
 }
}
function talentMobilitySummary145(){
 const b=economy.talent145;
 return {inFlight:Object.keys(b?.pending||{}).length,settled:(b?.settled||0)+(b?.returned||0),returned:b?.returned||0,cancelled:b?.cancelled||0,
  recent:(b?.recent||[]).map(r=>({...r})),towns:Object.values(b?.towns||{}).map(t=>({...t,byRole:Object.fromEntries(Object.entries(t.byRole).map(([k,v])=>[k,{...v}]))}))};
}
