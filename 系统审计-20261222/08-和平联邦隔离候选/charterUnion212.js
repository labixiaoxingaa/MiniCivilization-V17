// Optional peaceful federation. The original save, historic province contracts and local tax rolls remain untouched.
// Opt-in by including this review module. No change to MAX_POP. Compatible with worlds lacking the optional fields.
'use strict';
const charterMunicipalSovereign212=politicalSovereign25;
const charterOldExpand212=polityCanExpand24, charterOldWar212=declareWar, charterOldMandate212=warMandate,
 charterOldShift212=commuteState,charterOldDay212=stateGovernanceClose23,charterOldChoices212=stateGovernanceChoices23,
 charterOldCaption212=survivingCaption24,charterOldSummary212=politicalAccessionSummary25,charterOldPanel212=stateAccountPanel23;
function charterBook212(){return economy.charterUnion212??={serial:0,unions:{},jobs:{},trips:{},receipts:[],cool:{},events:[],paid:0,received:0};}
function charterGroup212(id){return Object.values(economy.charterUnion212?.unions||{}).find(u=>u.closed==null&&u.members.includes(id));}
function charterTown212(id){return tribes.find(t=>t.id===id);}
function charterBase212(t){return charterMunicipalSovereign212(t);}
politicalSovereign25=function(t){const id=charterBase212(t);return charterGroup212(id)?.seat??id;};
polityCanExpand24=function(t,m){if(t&&charterGroup212(t.id))return (m||livingMembers(t)).length>=POLITY_FOUND_MIN24&&charterBase212(t)===t.id;return charterOldExpand212(t,m);};
function charterPeace212(t){return !!(t&&charterGroup212(charterBase212(t)));}
declareWar=function(a,b,...args){if(charterPeace212(a))return false;return charterOldWar212(a,b,...args);};
warMandate=function(a,b,...args){return charterPeace212(a)?false:charterOldMandate212(a,b,...args);};
survivingCaption24=function(t,...args){const u=charterGroup212(t?.id);return u?t.name+' · 和平联邦自治成员':charterOldCaption212(t,...args);};
function charterLog212(action,why,ids,extra={}){
 const b=charterBook212();b.events.unshift({day,action,why,ids:[...ids],...extra});if(b.events.length>80)b.events.length=80;
 worldTrace('自治联邦',{subject:ids.map(id=>charterTown212(id)?.name||id).join('、'),action,reason:why,delta:extra,links:{town:ids[0]}});
}
function charterOffice212(t){const o=stateOffice23(t);if(!o)return null;const c=cellAt(o.x,o.y);return c?.building===o.id&&!c.water?o:null;}
function charterBudget212(t){const m=livingMembers(t);return ensureStock(t).money-fiscalCushion161(t,m);}
function charterOfficials212(t){return livingMembers(t).filter(p=>accessionOfficial25(t,p));}
function charterMature212(t){
 if(!t?.nation||charterBase212(t)!==t.id||livingMembers(t).length<28||!charterOffice212(t)||!charterOfficials212(t).length)return false;
 // A third party's pre-existing non-consenting territorial wards must not be carried into a charter.
 return !tribes.some(q=>q.id!==t.id&&charterBase212(q)===t.id&&livingMembers(q).length);
}
function charterBilateral212(a,b){
 if(!a||!b||a===b)return false;const r=relationOf(a.id,b.id);
 return r.state!=='战争'&&(r.tension||0)<40&&(r.score??0)>=55;
}
function charterMembers212(ids){return [...new Set(ids)].sort((a,b)=>a-b);}
function charterVotes212(t,peers){
 const adult=livingMembers(t).filter(p=>p.age>=30),homes=new Map(),peerIds=new Set(peers.map(z=>z.id));
 for(const p of adult){const k=p.home?'h'+p.home:'p'+p.id;const row=homes.get(k)||{yes:0,n:0};row.n++;
  const tied=Object.entries(p.contacts||{}).some(([id,n])=>n>=2&&registry.get(+id)?.alive&&peerIds.has(registry.get(+id)?.tribeId));
  const trust=peers.reduce((n,q)=>n+(relationOf(t.id,q.id).score??0),0)/Math.max(1,peers.length)/100;
  if(.42*p.trust+.28*p.kind+.18*trust+.12*Number(tied)>=.53)row.yes++;homes.set(k,row);}
 const yes=[...homes.values()].filter(z=>2*z.yes>z.n).length;
 return {day,yes,households:homes.size,adults:adult.length,passed:homes.size>=3&&2*yes>homes.size};
}
function charterObserve212(p,f,status,wage){
 if(status!=='working'||!(wage>0)||!p?.alive||!p.home||!f||p.finance?.lastShift17?.day!==day||p.finance.lastShift17.firm!==f.id||p.finance?.job!==f.id||!commuteOnSite(p,f))return;
 const house=lineageDwelling(p.home),hf=house&&cellTribe(cellAt(house.x,house.y)),wf=cellTribe(cellAt(f.x,f.y));
 if(!hf||!wf||!Number.isInteger(f.tribe)||!Number.isInteger(p.tribeId))return;
 // Keep at most seven dated verified shifts per worker; entirely observational. Snapshot copied, not an employment promise.
 const b=charterBook212(),set=b.trips[p.id]??=[];const row={day,person:p.id,home:house.id,from:p.tribeId,to:f.tribe,homeTown:hf.id,workTown:wf.id,firm:f.id,wage};
 if(!set.some(x=>x.day===day&&x.firm===f.id)){set.push(row);if(set.length>7)set.shift();if(row.from!==row.to)charterSubsidy212(row);}
}
commuteState=function(p,f,status,reason,wage=0){const r=charterOldShift212(p,f,status,reason,wage);charterObserve212(p,f,status,wage);return r;};
function charterLink212(a,b){
 const ids=new Set([a.id,b.id]);const trade=new Set((economy.stateGov23?.sales?.[pairKey(a.id,b.id)]||[]).filter(d=>d<=day&&day-d<=44));
 const workers=new Set(),days=new Set();
 for(const arr of Object.values(economy.charterUnion212?.trips||{}))for(const z of arr){if(day-z.day>30||z.day>day||z.from===z.to||z.homeTown!==z.from||z.workTown!==z.to||!ids.has(z.from)||!ids.has(z.to))continue;workers.add(z.person);days.add(z.day);}
 return {trade:trade.size,workers:workers.size,days:days.size,valid:trade.size>=3||workers.size>=2&&days.size>=3};
}
function charterCompatible212(ids){
 const ts=ids.map(charterTown212);if(ts.some(t=>!charterMature212(t)))return false;
 return ts.every((t,i)=>ts.slice(i+1).every(q=>charterBilateral212(t,q)));
}
function charterPlan212(a,b){
 if(a===b||!a||!b)return false;const ua=charterGroup212(a.id),ub=charterGroup212(b.id);if(ua&&ub)return false;
 const ids=charterMembers212([...(ua?.members||[a.id]),...(ub?.members||[b.id])]),k=ids.join(':');
 const book=charterBook212();if(Object.values(book.jobs).some(j=>j.closed==null&&j.ids.some(x=>ids.includes(x)))||(book.cool[k]??-1)>=day)return false;
 if(!charterCompatible212(ids)||!charterLink212(a,b).valid||ids.some(id=>charterBudget212(charterTown212(id))<1))return false;
 const u=ua||ub, officeRoute=lineagePath(charterOffice212(a),charterOffice212(b));if(!officeRoute.length)return false;
 // Signatures cover all existing members if this is an enlargement, not just the two neighbors.
 const j=book.jobs[k]={key:k,ids,edge:[a.id,b.id],prior:u?.id??null,original:u?[...u.members]:[],phase:'votes',opened:day,deadline:day+42,sigs:{}};
 charterLog212('提出和平宪章','有真实跨镇经济往来、账上余款和可达议事机构，等待各地分别授权。',ids);return j;
}
function charterCloseJob212(j,why){if(j.closed!=null)return false;j.closed=day;j.phase='closed';charterBook212().cool[j.key]=day+35;charterLog212('宪章未生效',why,j.ids);return false;}
function charterCurrent212(j){
 const linked=j.ids.map(id=>charterGroup212(id)),u=j.prior?charterBook212().unions[j.prior]:null;
 return u?u.closed==null&&j.original.length===u.members.length&&j.original.every(id=>u.members.includes(id))&&linked.every(v=>!v||v.id===u.id):linked.every(v=>!v);
}
function charterSign212(p,j){
 if(j?.phase!=='votes'||j.deadline<day||!j.ids.includes(p?.tribeId)||j.sigs[p.tribeId]||!charterCurrent212(j))return false;
 const t=charterTown212(p.tribeId),o=charterOffice212(t);
 if(!o||!charterMature212(t)||!accessionOfficial25(t,p)||publicDutyOf156(p)||!commuteOnSite(p,o))return false;
 const v=charterVotes212(t,j.ids.filter(id=>id!==t.id).map(charterTown212));
 if(!v.passed)return charterCloseJob212(j,t.name+'的独立住户表决未过半。');
 j.sigs[t.id]={...v,person:p.id,office:o.id};
 if(j.ids.every(id=>j.sigs[id])){j.phase='trial';j.deadline=day+36;charterLog212('各地批准，试办服务','签字不改变主权；要先共同承担并兑现实际跨地服务。',j.ids);}
 return true;
}
stateGovernanceChoices23=function(p,list){charterOldChoices212(p,list);
 if(!economy.charterUnion212?.jobs||!p?.alive||p.hunger||p.energy<.3)return;
 const j=Object.values(economy.charterUnion212?.jobs||{}).find(j=>j.phase==='votes'&&!j.sigs[p.tribeId]&&j.ids.includes(p.tribeId)&&day<=j.deadline);
 if(!j)return;const t=charterTown212(p.tribeId),o=charterOffice212(t);
 if(!o||!accessionOfficial25(t,p)||publicDutyOf156(p))return;
 list.push({name:'和平联邦宪章审议',score:8.3,reason:'地方代表要前往本地真实议事处执行业已排定的独立住户投票。',perform:()=>{if(!commuteOnSite(p,o)){moveToward(p,o.x,o.y,3,'walk');return;}charterSign212(p,j);}});
};
function charterSubsidy212(z){
 if(z.day!==day||z.from===z.to||z.homeTown!==z.from||z.workTown!==z.to||!(z.wage>0)||!economy.charterUnion212?.trips?.[z.person]?.includes(z))return false;const p=registry.get(z.person),f=economy.firms.find(f=>f.id===z.firm),a=charterTown212(z.from),b=charterTown212(z.to);
 if(!p?.alive||p.tribeId!==z.from||p.home!==z.home||p.finance?.job!==z.firm||p.finance?.lastShift17?.day!==day||p.finance.lastShift17.firm!==z.firm||!f||f.tribe!==b?.id||!commuteOnSite(p,f)||!a||!b||!charterBilateral212(a,b))return false;
 const book=charterBook212(), existing=charterGroup212(a.id),going=!!existing&&existing===charterGroup212(b.id);
 // Existing member-member traffic cannot ratify an enlargement: at least one endpoint must be the newly admitted member.
 const j=Object.values(book.jobs).find(j=>j.phase==='trial'&&day<=j.deadline&&j.edge.includes(a.id)&&j.edge.includes(b.id)&&charterCurrent212(j)&&!going);
 if(!j&&!going||j&&(!charterCompatible212(j.ids)||!j.ids.every(id=>{const t=charterTown212(id),s=j.sigs[id],o=charterOffice212(t);return s&&charterBudget212(t)>=.25&&o?.id===s.office&&accessionOfficial25(t,registry.get(s.person))&&charterVotes212(t,j.ids.filter(x=>x!==id).map(charterTown212)).passed; })))return false;
 if((p.lastCharterGrant212??-100)+12>day||Math.min(charterBudget212(a),charterBudget212(b))<.25)return false;
 const phaseAmount=.25;
 // No central pot and no double counting: two identical amounts clear only after both floors are checked.
 const x=moveCash(ensureStock(a),p,phaseAmount),y=moveCash(ensureStock(b),p,phaseAmount);fiscalNote161(a,'联邦实名通勤服务',-x);fiscalNote161(b,'联邦实名通勤服务',-y);
 recordCash(p,x+y,'联邦跨地通勤补助');p.lastCharterGrant212=day;book.paid+=x+y;book.received+=x+y;
 let u=going?existing:null;
 if(j){u=j.prior?book.unions[j.prior]:null;
  if(!u){const id='f'+(++book.serial);u=book.unions[id]={id,seat:j.ids[0],members:[],formed:day,lastService:day,paid:0,by:{},sigs:{}};}
  u.members=[...j.ids];u.sigs={...j.sigs};j.phase='enacted';j.closed=day;u.lastReview=day;
  charterLog212('联邦宪章生效','各地方登记、税库、财产继续独立；已共同交付通勤服务，有限共同主权与内部和平生效。',u.members);}
 u.servedBy??=Object.fromEntries(u.members.map(id=>[id,u.lastService??u.formed]));u.servedBy[a.id]=u.servedBy[b.id]=day;u.lastService=day;u.paid+=x+y;u.by[a.id]=(u.by[a.id]||0)+x;u.by[b.id]=(u.by[b.id]||0)+y;
 book.receipts.unshift({day,union:u.id,person:p.id,firm:f.id,from:a.id,to:b.id,left:x,right:y,received:x+y});if(book.receipts.length>100)book.receipts.length=100;
 return true;
}
function charterExit212(u,id,why){
 if(!u||u.closed!=null||!u.members.includes(id))return false;const old=[...u.members];u.members=u.members.filter(i=>i!==id);
 for(const j of Object.values(charterBook212().jobs))if(j.prior===u.id&&j.closed==null)charterCloseJob212(j,'成员变化，须重新逐地授权。');
 if(u.members.length<2){u.closed=day;u.members=[];}else if(u.seat===id)u.seat=u.members[0];
 charterBook212().cool[old.join(':')]=day+35;charterLog212('退出或解体',why,old,{leaving:id});return true;
}
function charterCloseDay212(){
 const book=charterBook212();if(book.lastDay===day)return;book.lastDay=day;
 if(day%12===0)for(const [id,rows] of Object.entries(book.trips))if(!registry.get(+id)?.alive||rows.every(z=>day-z.day>44))delete book.trips[id];
 for(const j of Object.values(book.jobs))if(j.closed==null&&(day>j.deadline||!charterCurrent212(j)||!charterCompatible212(j.ids)))charterCloseJob212(j,'期限、独立治理或和平条件失效；没有自动并入。');
 for(const u of Object.values(book.unions)){if(u.closed!=null)continue;
  const ids=[...u.members];for(const id of ids){if(u.closed!=null)break;
   const t=charterTown212(id);if(day-(u.servedBy?.[id]??u.lastService??u.formed)>60){charterExit212(u,id,'本地连续60天未获共同服务；其他成员不能代替本地履约。');continue;}if(!charterMature212(t)||u.members.some(x=>x!==id&&!charterBilateral212(t,charterTown212(x)))){charterExit212(u,id,'地方治理或和平基础消失。');continue;}
   if(day-(u.lastReview??u.formed)>=24&&!charterVotes212(t,u.members.filter(x=>x!==id).map(charterTown212)).passed){charterExit212(u,id,'地方住户独立复议未获多数；撤回授权，无资财待清退。');}}
  if(u.closed!=null)continue;if(day-u.lastService>60){while(u.closed==null)charterExit212(u,u.members.at(-1),'连续60天未兑现联合服务，宪章失效。');continue;}
  if(day-(u.lastReview??u.formed)>=24)u.lastReview=day;}
 if(day%12)return;
 const ts=activeTribes().filter(charterMature212);
 for(let i=0;i<ts.length;i++)for(let k=i+1;k<ts.length;k++)if(charterPlan212(ts[i],ts[k]))return;
}
stateGovernanceClose23=function(...args){const r=charterOldDay212(...args);charterCloseDay212();return r;};
function charterMetro212(){
 // Conservative functional commuting catchment; NOT global population, 'capital core', or a morphological continuous built-up area.
 const b=economy.charterUnion212,byPair=new Map(),rows=[];
 for(const ar of Object.values(b?.trips||{}))for(const z of ar){if(day-z.day>30||z.day>day||!registry.get(z.person)?.alive)continue;
  const who=registry.get(z.person),h=lineageDwelling(z.home),f=economy.firms.find(v=>v.id===z.firm);if(!h||who.home!==h.id||!f||cellTribe(cellAt(h.x,h.y))?.id!==z.homeTown||cellTribe(cellAt(f.x,f.y))?.id!==z.workTown)continue;
  rows.push(z);if(z.homeTown===z.workTown)continue;const k=pairKey(z.homeTown,z.workTown),t=byPair.get(k)||{a:z.homeTown,b:z.workTown,workers:new Set(),days:new Set()};t.workers.add(z.person);t.days.add(z.day);byPair.set(k,t);}
 const adj=new Map(),verifiedLinks=new Set();for(const v of byPair.values())if(v.workers.size>=2&&v.days.size>=3){verifiedLinks.add(pairKey(v.a,v.b));for(const [a,q] of [[v.a,v.b],[v.b,v.a]]){if(!adj.has(a))adj.set(a,[]);adj.get(a).push(q);}}
 const seen=new Set(),out=[];for(const start of adj.keys()){if(seen.has(start))continue;const ids=new Set([start]);for(const v of ids)for(const x of adj.get(v)||[])ids.add(x);for(const v of ids)seen.add(v);
  const hs=new Set(),workers=new Set();for(const z of rows)if(z.homeTown!==z.workTown&&verifiedLinks.has(pairKey(z.homeTown,z.workTown))&&ids.has(z.homeTown)&&ids.has(z.workTown)){hs.add(z.home);workers.add(z.person);}
  const residents=new Set();for(const h of hs){const home=lineageDwelling(h),m=residentsAtHome182(h);if(home&&m.length<=homeSize(home))for(const p of m)if(p.alive)residents.add(p.id);}
  out.push({centers:[...ids].sort((a,b)=>a-b),verifiedHomeHouseholds:hs.size,workers:workers.size,servedResidents:residents.size});}
 return out.sort((a,b)=>b.servedResidents-a.servedResidents);
}
function charterReport212(detail=false){const b=economy.charterUnion212;return {unions:Object.values(b?.unions||{}).filter(u=>u.closed==null).map(u=>({id:u.id,seat:u.seat,members:[...u.members],residents:u.members.reduce((a,id)=>a+livingMembers(charterTown212(id)).length,0),paid:u.paid,contributions:{...u.by},lastService:u.lastService})),paid:b?.paid||0,received:b?.received||0,pending:Object.values(b?.jobs||{}).filter(j=>j.closed==null).map(j=>({phase:j.phase,members:j.ids})),...(detail?{commuteCatchments:charterMetro212(),recent:(b?.receipts||[]).slice(0,12),events:(b?.events||[]).slice(0,12)}:{})};}
politicalAccessionSummary25=function(...args){return {...charterOldSummary212(...args),peacefulFederations:charterReport212(false)};};
stateAccountPanel23=function(t,...args){const base=charterOldPanel212(t,...args),u=charterGroup212(t?.id);
 return base+(u?'<p>和平联邦 '+u.id+'：'+u.members.length+' 个自治成员，宪章共同服务实付 '+moneyText(u.paid)+' 币；地方户籍和税库独立。最近一次履约 D'+u.lastService+'。</p>':'');};