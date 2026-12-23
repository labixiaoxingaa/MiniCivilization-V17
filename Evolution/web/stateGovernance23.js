'use strict';
// Voluntary local association: no map claims, citizenship or tax collector is reassigned.
function stateGovernanceBook23(){return economy.stateGov23??={sales:{},cases:{},records:{},history:[],paid:0,refund:0,received:0,unclaimed:0};}
function stateGovernanceTrade23(a,b){
 const d=stateGovernanceBook23().sales,key=pairKey(a.id,b.id),days=d[key]??=[];
 if(days.at(-1)!==day)days.push(day);
 while(days.length&&days[0]<day-44)days.shift();
}
function stateOffice23(t){
 return buildings.filter(b=>['council','market'].includes(b.type)&&cellTribe(cellAt(b.x,b.y))?.id===t?.id)
  .sort((a,b)=>(a.type!=='council')-(b.type!=='council')||dist(a,t)-dist(b,t)||a.id-b.id)[0];
}
function stateOfficer23(p,t){return !!(polityCanExpand24(t)&&p?.alive&&p.age>=30&&p.tribeId===t?.id&&(t.leader===p.id||t.officers?.some(o=>o.id===p.id&&o.funded)));}
function stateTown23(id){return tribes.find(t=>t.id===id&&livingMembers(t).length>0);}
function stateNeed23(t){
 return livingMembers(t).filter(p=>p.home&&p.food<4&&!lineageInTransit(p)).sort((a,b)=>b.hunger-a.hunger||a.food-b.food||a.id-b.id);
}
function statePact23(a,b){
 const r=relationOf(a.id,b.id),key=pairKey(a.id,b.id);
 return r.state!=='战争'&&(r.tension||0)<45&&(economy.stateGov23?.sales[key]||[]).filter(d=>day-d<=44).length>=3&&
   (economy.cityPlanning9?.treaties||v9Planning().treaties).some(p=>pairKey(p.a,p.b)===key&&p.end>=day);
}
function stateVote23(t,other,j){
 const voters=livingMembers(t).filter(p=>p.age>=30),partners=livingMembers(other);
 let yes=0,all=0,n=0;
 for(const p of voters){
  const weight=voteWeight(t,p);all+=weight;
  const ties=partners.some(q=>(p.contacts?.[q.id]||0)>0);
  // No force: residents weigh local needs, personal trust and existing contacts.
  const support=p.kind*.35+p.trust*.30+(ties?.18:0)+(t.id===j.guest&&p.food<4?.22:0)+
    (t.id===j.host&&(t.nation?.fund?.money||0)>=12?.15:0);
  if(support>=.48){yes+=weight;n++;}
 }
 return {yes,all,n,people:voters.length,passed:all>0&&2*yes>all};
}
function stateLog23(j,state,reason,p=null,delta={}){
 const b=stateGovernanceBook23();b.history.unshift({day,key:j.key,host:j.host,guest:j.guest,state,reason,officer:p?.id??j.sponsor??null,delta});
 b.history.length=Math.min(100,b.history.length);
 if(p||j.sponsor){
  const id=p?.id??j.sponsor,r=b.records[id]??={proposals:0,approved:0,fulfilled:0,unfulfilled:0};
  if(state==='提出议程')r.proposals++;if(state==='取得两镇授权')r.approved++;
  if(state==='实际拨付民生')r.fulfilled++;if(state==='未兑现')r.unfulfilled++;
 }
 worldTrace('政府政绩',{subject:p?.name||stateTown23(j.host)?.name||'政府',
  action:state,reason,delta,links:{town:j.host,guest:j.guest,person:p?.id??j.sponsor??null}});
}
function stateFail23(j,reason){
 const b=stateGovernanceBook23(),h=stateTown23(j.host),p=registry.get(j.courier);
 if(j.escrow){
  if(h){const account=h.nation?.fund||ensureStock(h);account.money=(account.money||0)+j.escrow;b.refund+=j.escrow;}
  else b.unclaimed+=j.escrow;
  j.escrow=0;
 }
 const served=j.served!=null,promised=['funding','delivery'].includes(j.phase);
 j.phase='closed';j.closed=day;j.end=day-1;
 stateLog23(j,served?'合作结束':promised?'未兑现':'议程未获授权',reason,p);return false;
}
function stateGovernanceClose23(){
 const b=economy.stateGov23;if(!b)return;
 for(const j of Object.values(b.cases)){
  if(j.phase==='closed')continue;
  const h=stateTown23(j.host),g=stateTown23(j.guest);
  if(!h?.nation||!g||relationOf(j.host,j.guest).state==='战争'||(relationOf(j.host,j.guest).tension||0)>=60||
    j.courier&&j.phase==='delivery'&&(!registry.get(j.courier)?.alive||registry.get(j.courier)?.tribeId!==j.host)){stateFail23(j,'立国条件、和平或受托人员已失效');continue;}
  if(j.phase!=='delivery'&&(!polityCanExpand24(h)||!polityCanExpand24(g))){stateFail23(j,'人口不足以维持正式政体合作；原户籍、财产、历史和既付救济不变。');continue;}
  if(j.phase==='active'&&day>j.end){j.phase='closed';j.closed=day;stateLog23(j,'任期届满','自治关系到期；不得自动延续');continue;}
  if(j.phase!=='active'&&day>j.deadline)stateFail23(j,'限时内未通过双方议事或未实际送达');
  if(j.phase==='active'&&day%10===0&&day-j.served>=12){
   const review=stateVote23(g,h,j);
   if(!review.passed){j.phase='closed';j.closed=day;j.end=day-1;stateLog23(j,'自治镇退出','成员镇复核未获多数，未改变疆界或身份');}
  }
 }
 if(day%6)return;
 const towns=activeTribes().filter(t=>polityCanExpand24(t));
 for(const h of towns){
  if(!h.nation||!stateOffice23(h)||!stateTown23(h.id)||(h.nation.fund?.money||0)<8)continue;
  if(Object.values(b.cases).filter(j=>j.host===h.id&&j.phase!=='closed').length>=2)continue;
  for(const g of towns){
   if(g===h||!stateOffice23(g)||!stateNeed23(g).length||!statePact23(h,g))continue;
   if(Object.values(b.cases).some(j=>j.guest===g.id&&j.phase!=='closed'))continue;
   const key=pairKey(h.id,g.id);
   if(b.cases[key]&&(b.cases[key].phase!=='closed'||day-b.cases[key].closed<25))continue;
   b.cases[key]={key,host:h.id,guest:g.id,phase:'draft',opened:day,deadline:day+36,escrow:0,amount:4};
   break;
  }
 }
}
function stateAction23(p,j){
 const h=stateTown23(j.host),g=stateTown23(j.guest);if(!h?.nation||!g||day>j.deadline)return false;
 if(j.phase!=='delivery'&&(!polityCanExpand24(h)||!polityCanExpand24(g)))return false;
 const hostPhase=j.phase==='draft'||j.phase==='funding';
 const office=stateOffice23(hostPhase?h:g);if(!office||!commuteOnSite(p,office))return false;
 if(j.phase==='draft'&&stateOfficer23(p,h)&&statePact23(h,g)){
  j.sponsor=p.id;stateLog23(j,'提出议程','三天实际贸易及有效商路协议，提出短期民生合作',p);
  j.hostVote=stateVote23(h,g,j);
  if(!j.hostVote.passed)return stateFail23(j,'发起镇加权表决未过半');
  j.phase='guestVote';return true;
 }
 if(j.phase==='guestVote'&&stateOfficer23(p,g)&&statePact23(h,g)){
  j.guestVote=stateVote23(g,h,j);j.localSponsor=p.id;
  if(!j.guestVote.passed)return stateFail23(j,'接受镇加权表决未过半');
  j.phase='funding';stateLog23(j,'取得两镇授权','双方分别授权；镇民仍属原镇，款项抵达后才生效');
  return true;
 }
 if(j.phase==='funding'&&!publicDutyOf156(p,j)&&stateOfficer23(p,h)&&statePact23(h,g)&&!Object.values(stateGovernanceBook23().cases).some(c=>c.courier===p.id&&c.phase==='delivery')){
  const fund=h.nation.fund;
  if(!fund||fund.money<j.amount+4)return false;
  fund.money-=j.amount;j.escrow=j.amount;j.courier=p.id;j.phase='delivery';stateGovernanceBook23().paid+=j.amount;
  stateLog23(j,'拨入途中专款','国库专款锁定；受托人须实际到场解付，收款镇尚无收入',p,{treasury:-j.amount});
  return true;
 }
 if(j.phase==='delivery'&&p.id===j.courier&&p.alive&&p.tribeId===j.host){
  if(!statePact23(h,g))return false;
  // Recipient's prior vote and continued eligibility apply; recipients are local households.
  const households=new Set(),targets=stateNeed23(g).filter(q=>!households.has(q.home)&&(households.add(q.home),true)).slice(0,2);
  if(!targets.length)return stateFail23(j,'目标居民已不需要该项救助，退回专款');
  const grant=j.escrow/targets.length;
  for(const q of targets){q.money+=grant;recordCash(q,grant,'自治合作民生补助');}
  const b=stateGovernanceBook23(),eligible=polityCanExpand24(h)&&polityCanExpand24(g);
  b.received+=j.escrow;j.escrow=0;j.served=day;j.phase=eligible?'active':'closed';j.end=eligible?day+60:day-1;
  if(!eligible)j.closed=day;
  stateLog23(j,'实际拨付民生',eligible?'受托人走到自治镇议事地点，实付当地困难家庭；双方原有户籍及领地不变':
   '人口已不足以维持正式自治；原已托管的专款如实送达困难家户，不启动新自治。',p,{amount:grant*targets.length,households:targets.length});
  return true;
 }
 return false;
}
function stateGovernanceChoices23(p,choices){
 if(!economy.stateGov23||p.hunger||p.food<2||p.energy<.3)return;
 const t=tribeOf(p);
 const jobs=Object.values(economy.stateGov23.cases).filter(j=>j.deadline>=day&&
  (j.phase==='delivery'?j.courier===p.id:
    ['draft','funding'].includes(j.phase)?j.host===t?.id&&stateOfficer23(p,t):
    j.phase==='guestVote'&&j.guest===t?.id&&stateOfficer23(p,t)));
 const j=jobs.sort((a,b)=>(b.courier===p.id)-(a.courier===p.id)||a.deadline-b.deadline)[0];
 if(!j)return;
 const hostPhase=['draft','funding'].includes(j.phase),place=stateOffice23(stateTown23(hostPhase?j.host:j.guest));
 if(place)choices.push({name:'办理自治合作',score:j.phase==='delivery'?10.3:8.3,reason:'用真实议程、两地授权及交付代替空拿薪水',perform:()=>{
  if(!commuteOnSite(p,place)){moveToward(p,place.x,place.y,3,'walk');p.last='步行去办理自治合作';return;}
  stateAction23(p,j);
 }});
}
function stateGovernanceSummary23(){
 const b=economy.stateGov23,cases=Object.values(b?.cases||{});
 return {active:cases.filter(j=>j.phase==='active'&&j.end>=day).length,
  pending:cases.filter(j=>!['active','closed'].includes(j.phase)).length,
  paid:b?.paid||0,received:b?.received||0,refund:b?.refund||0,unclaimed:b?.unclaimed||0,
  escrow:cases.reduce((n,j)=>n+j.escrow,0),cases:cases.map(j=>({...j,hostVote:j.hostVote&&{...j.hostVote},guestVote:j.guestVote&&{...j.guestVote}})),
  records:Object.fromEntries(Object.entries(b?.records||{}).map(([id,r])=>[id,{...r}]))};
}
