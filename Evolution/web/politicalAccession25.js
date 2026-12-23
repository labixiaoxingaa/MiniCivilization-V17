'use strict';
// Post-ceasefire constitutional settlement only. Civil registries and local accounts remain municipal.
const accessionMinimumDays25=12;
function politicalAccessionBook25(){
 return economy.politicalAccession25??={watch:{},wards:{},history:[]};
}
function politicalSovereign25(town){
 const id=typeof town==='object'?town?.id:town;
 if(!Number.isInteger(id))return null;
 const wards=economy.politicalAccession25?.wards,seen=new Set();
 let result=id;
 while(wards?.[result]){
  if(seen.has(result))return id;
  seen.add(result);
  const next=wards[result].sovereign;
  if(!Number.isInteger(next)||!tribes.some(t=>t.id===next))break;
  result=next;
 }
 return result;
}
// This yields sovereign political jurisdiction; territory/cellTribe remain municipal for services.
function politicalTerritory25(cell){
 const key=Number.isInteger(cell)?cell:cellAt(cell?.x,cell?.y)?tileKey(cell.x,cell.y):null;
 return key===null?null:politicalSovereign25(territory[key]);
}
function politicalPolities25(){
 const groups=new Map();
 for(const t of activeTribes()){
  const id=politicalSovereign25(t);
  if(!groups.has(id))groups.set(id,{id,wards:[],residents:0});
  const group=groups.get(id);group.residents+=livingMembers(t).length;group.wards.push(t.id);
 }
 return [...groups.values()].sort((a,b)=>a.id-b.id);
}
function politicalAccessionSummary25(){
 const b=economy.politicalAccession25;
 return {sovereigns:politicalPolities25(),accessions:Object.values(b?.wards||{}),recent:(b?.history||[]).slice(0,12),pending:accessionPending153().map(c=>({host:c.host,local:c.local,campaign:c.campaign,until:c.until,status:c.status,reason:c.reason,reserve:c.reserve??null})),intake:(b?.intakeLog153||[]).slice(0,20),refusals:{...(b?.refusal153||{})}};
}
function accessionOffice25(b){
 const c=b&&cellAt(b.x,b.y);
 return b?.type==='council'&&c?.building===b.id&&!c.water;
}
function accessionOfficial25(t,p){
 return !!(p?.alive&&p.tribeId===t.id&&p.age>=30&&p.health>=55&&!p.hunger&&!p.transit10&&!lineageInTransit(p)&&
  (t.leader===p.id||t.officers?.some(o=>o.id===p.id&&o.funded)));
}
function accessionCouncil25(t,councils){
 return councils.filter(b=>dist(t,b)<=10&&territory[tileKey(b.x,b.y)]===t.id)
  .sort((a,b)=>dist(a,t)-dist(b,t)||a.id-b.id)[0]||null;
}
function accessionLatest25(c){
 const found=new Map();
 for(const row of c.captures||[]){
  if(!Number.isInteger(row.day)||row.day<c.started||row.day>day||!Number.isInteger(row.key)||!cells[row.key]||
     ![c.attacker,c.defender].includes(row.owner))continue;
  const prior=found.get(row.key);
  if(!prior||prior.day<=row.day)found.set(row.key,row);
 }
 return found;
}
function accessionOccupies25(site,latest,opponent,since){
 if(!accessionOffice25(site))return false;
 const anchor=tileKey(site.x,site.y),claim=latest.get(anchor);
 if(claim?.owner!==opponent||claim.day<since||claims[anchor]!==opponent)return false;
 let verified=0;
 for(let y=site.y;y<site.y+site.h;y++)for(let x=site.x;x<site.x+site.w;x++){
  const k=tileKey(x,y),row=latest.get(k);
  if(row?.owner===opponent&&row.day>=since&&claims[k]===opponent&&cellAt(x,y)?.building===site.id)verified++;
 }
 return verified>=Math.max(2,Math.ceil(site.w*site.h*.5));
}
function accessionRecapture25(c,site,owner,after){
 const anchor=tileKey(site.x,site.y);
 return (c.captures||[]).some(row=>row.owner===owner&&row.key===anchor&&row.day>after&&row.day<=day);
}
function accessionAlternative25(t,councils,site){
 const officials=livingMembers(t).filter(p=>accessionOfficial25(t,p));
 return councils.some(b=>b.id!==site.id&&territory[tileKey(b.x,b.y)]===t.id&&officials.some(p=>commuteOnSite(p,b)));
}
// One evidence row per day, irrespective of fast-forward and repeated rendering.
function politicalAccessionObserve25(){
 const live=warCampaigns.filter(c=>c.phase!=='ended'&&relationOf(c.attacker,c.defender).state==='战争');
 const prior=economy.politicalAccession25;
 if(!live.length&&!prior)return;
 const book=politicalAccessionBook25(),activeIds=new Set(live.map(c=>c.id));
 for(const [id,row] of Object.entries(book.watch))if(!activeIds.has(Number(id))&&day-row.last>45)delete book.watch[id];
 if(!live.length)return;
 const councils=buildings.filter(accessionOffice25),byId=new Map(councils.map(b=>[b.id,b]));
 for(const c of live){
  const record=book.watch[c.id]??={campaign:c.id,first:day,last:-1,sides:{}};
  if(record.last>=day)continue;
  const latest=accessionLatest25(c);
  for(const [id,opponent] of [[c.attacker,c.defender],[c.defender,c.attacker]]){
   const town=tribes.find(t=>t.id===id);if(!town||politicalSovereign25(id)!==id)continue;
   const state=record.sides[id]??={office:null,original:null,days:0,since:null,last:-1};
   if(state.office===null){
    // A seat must actually have been seen under its original local administration.
    const office=accessionCouncil25(town,councils),k=office?tileKey(office.x,office.y):null;
    if(office&&claims[k]!==opponent&&latest.get(k)?.owner!==opponent){state.office=office.id;state.original=day;}
   }
   const site=byId.get(state.office);
   const lost=site&&accessionOccupies25(site,latest,opponent,state.original)&&!accessionAlternative25(town,councils,site);
   if(lost){const continueRun=state.last===day-1&&state.days>0&&!accessionRecapture25(c,site,id,state.last);state.days=continueRun?state.days+1:1;state.since=continueRun?state.since:day;}
   else{state.days=0;state.since=null;}
   state.last=day;
  }
  record.last=day;
 }
}
function sustainedCollapse150(winner,loser,residents,observation,margin){
 if(residents.length<10)return residents.length>0;
 if(residents.length>18||!(observation?.days>=12)||margin<6)return false;
 const local=livingMembers(loser).filter(p=>accessionOfficial25(loser,p));
 if(local.length>1)return false;
 const dominant=armyPower(winner),resistance=armyPower(loser);
 return dominant>=Math.max(10,resistance*1.8);
}
function politicalAccessionCommit153(winner,loser,c,rel,result){
 const {residents,observation,site,office,deputy,households,latest}=result,b=politicalAccessionBook25();
 // Municipal boundaries return to their pre-settlement baseline. The sovereignty layer,
 // rather than private titles or administrative district IDs, now assigns authority.
 let restored=0;
 for(const row of latest.values()){
  if(claims[row.key]===row.owner){claims[row.key]=row.owner===winner.id?loser.id:winner.id;restored++;}
 }
 const event={day,campaign:c.id,sovereign:winner.id,ward:loser.id,sovereignName:winner.name,wardName:loser.name,
  formerCouncil:site.id,residents:residents.length,lossDays:observation.days,lossSince:observation.since,
  officials:[office.id,deputy.id],administrativeHouseholds:households.size};
 b.wards[loser.id]=event;b.history.unshift(event);if(b.history.length>120)b.history.length=120;
 delete rel.tributary;delete rel.tributaryUntil;rel.alliance=false;
 rel.politicalSettlement={day,campaign:c.id,winner:winner.id,outcome:'accession',ward:loser.id,retained:[],restored,
  administration:households.size,resilience:0,lossDays:observation.days};
 updateTerritory();
 worldTrace('政治结算',{subject:loser.name,action:'停战后并入共同政体',
  reason:'持续失去既有议事中心、无替代治理中心；原政体不足十人或同期出现小型政体治理崩溃；接收方两处均有到场行政人员与粮钱，原地方簿册、私产、籍贯和民生项目保留。',
  delta:{residents:residents.length,lossDays:observation.days},links:{town:loser.id,sovereign:winner.id,campaign:c.id,site:site.id}});
 return loser.name+' 并入 '+winner.name+' 政体，作为地方行政区保留原有家籍和账本';
}


const accessionGrace153=24;
function accessionLog153(c,status,why){
 if(c.status===status&&c.reason===why)return;
 c.status=status;c.reason=why;c.updated=day;
 const b=politicalAccessionBook25(),l=b.intakeLog153??=[];
 l.unshift({day,campaign:c.campaign,host:c.host,local:c.local,status,why});
 if(l.length>30)l.length=30;
}
function accessionReject153(w,l,c,reason){
 const b=politicalAccessionBook25(),t=b.refusal153??={};
 t[reason]=(t[reason]||0)+1;
 accessionLog153({host:w?.id,local:l?.id,campaign:c?.id},'未进入接管',reason);
 return '';
}
function accessionPending153(t=null){
 return Object.values(economy.politicalAccession25?.pending153||{}).filter(c=>!t||c.host===t.id||c.local===t.id);
}
function accessionClaims153(w,l){
 const wards=economy.politicalAccession25?.wards||{};
 return !wards[w.id]&&!wards[l.id]&&!Object.values(wards).some(x=>x.sovereign===l.id);
}
function accessionOpen153(w,l,c,margin,rel){
 const deny=why=>accessionReject153(w,l,c,why);
 if(!w||!l||!c||c.phase==='ended'||!(margin>0)||!rel||rel.state!=='中立'||rel.since!==day||!(rel.truce>0))return deny('没有本场明确胜负');
 if(c.pair!==pairKey(w.id,l.id)||((c.attackerWins||0)-(c.defenderWins||0)>0?c.attacker:c.defender)!==w.id)return deny('胜方与战役记录不符');
 if(!accessionClaims153(w,l)||accessionPending153().some(a=>[a.host,a.local].some(x=>x===w.id||x===l.id)))return deny('已有上级、辖区或在办接管案');
 const residents=livingMembers(l),other=livingMembers(w);
 if(!residents.length||residents.length>18||other.length<10)return deny('人口不符合接管条件');
 const o=economy.politicalAccession25?.watch[c.id]?.sides[l.id];
 if(!o||o.days<accessionMinimumDays25||o.last<day-1||o.last>day)return deny('未连续控制原议事中心12天');
 if(!sustainedCollapse150(w,l,residents,o,margin))return deny('地方仍有治理能力或优势不足');
 const councils=buildings.filter(accessionOffice25),site=councils.find(b=>b.id===o.office),latest=accessionLatest25(c);
 if(!site||!accessionOccupies25(site,latest,w.id,o.original)||accessionRecapture25(c,site,l.id,o.last)||accessionAlternative25(l,councils,site))return deny('原议事中心失控或地方已有替代议事中心');
 const b=politicalAccessionBook25(), cases=b.pending153??={};
 const a=cases[l.id]={host:w.id,local:l.id,campaign:c.id,pair:c.pair,since:day,until:day+Math.min(accessionGrace153,rel.truce-1),
  seat:site.id, observation:{days:o.days,since:o.since,original:o.original},margin,
  captures:[...latest.values()].filter(r=>claims[r.key]===r.owner).map(r=>({key:r.key,day:r.day,owner:r.owner}))};
 delete rel.tributary;delete rel.tributaryUntil;
 rel.politicalSettlement={day,campaign:c.id,winner:w.id,outcome:'accession_pending',retained:[],restored:0};
 accessionLog153(a,'待接管','原议事中心已核实；等待胜方派官及核对粮款，原地仍自治。');
 return l.name+' 暂保留自治；已有实控证据，' + a.until + ' 日前等候接管核验';
}
function accessionClose153(a,w,l,rel,reason,canRestore){
 if(canRestore&&accessionTruce153(a,rel)&&w&&l){
  let restored=0;
  for(const r of a.captures||[])if(claims[r.key]===r.owner){claims[r.key]=r.owner===w.id?l.id:w.id;restored++;}
  rel.politicalSettlement={day,campaign:a.campaign,winner:w.id,outcome:'autonomy',retained:[],restored};
  if(restored)updateTerritory();
 }
 accessionLog153(a,'接管未成',reason);
 delete politicalAccessionBook25().pending153[a.local];
 civilizationEvent('政治结算',(l?.name||'地方')+' 接管未成：'+reason);
}
function accessionOfficerReady153(t,p){
 return accessionOfficial25(t,p)&&!campaignAssignment(p)&&p.food>=2.5&&p.energy>=.24;
}
function accessionAssign153(a,w,home,site,officials){
 function assign(key,target,excluded){
  const old=officials.find(p=>p.id===a[key]&&p.id!==excluded);
  if(old)return old.id;
  return officials.filter(p=>p.id!==excluded)
   .sort((p,q)=>Number(commuteOnSite(q,target))-Number(commuteOnSite(p,target))+(key==='deputy'?Number(p.id===w.leader)-Number(q.id===w.leader):0)||dist(p,target)-dist(q,target)||p.id-q.id)
   .find(p=>commuteOnSite(p,target)||retailRoute(p,target).length)?.id??null;
 }
 a.deputy=assign('deputy',site,a.office);
 a.office=assign('office',home,a.deputy);
 a.homeSeat=home.id;
}
function accessionTruce153(a,rel){
 return rel?.state!=='战争'&&rel?.truce>0&&rel.politicalSettlement?.outcome==='accession_pending'&&
  rel.politicalSettlement.campaign===a.campaign;
}
function accessionTick153(){
 for(const a of accessionPending153()){
  const w=tribes.find(t=>t.id===a.host),l=tribes.find(t=>t.id===a.local),rel=relationOf(a.host,a.local);
  const live=w&&l&&accessionTruce153(a,rel);
  if(!live){accessionClose153(a,w,l,rel,'停战不再有效',false);continue;}
  if(day>a.until){accessionClose153(a,w,l,rel,'超过接管期限，恢复原地自治',true);continue;}
  const residents=livingMembers(l),other=livingMembers(w);
  if(!accessionClaims153(w,l)||!residents.length||residents.length>18||other.length<10){accessionClose153(a,w,l,rel,'人口或政治归属已变化',true);continue;}
  const councils=buildings.filter(accessionOffice25),site=councils.find(b=>b.id===a.seat),latest=new Map(a.captures.map(x=>[x.key,x]));
  if(!site||!accessionOccupies25(site,latest,w.id,a.observation.original)||accessionAlternative25(l,councils,site)){
   accessionClose153(a,w,l,rel,'原议事中心不再满足接管条件',true);continue;
  }
  const home=accessionCouncil25(w,councils);
  if(!home){accessionLog153(a,'待接管','胜方暂无可用议事厅');continue;}
  const officials=other.filter(p=>accessionOfficerReady153(w,p)&&!publicDutyOf156(p,a));
  if(a.assignDay!==day){accessionAssign153(a,w,home,site,officials);a.assignDay=day;}
  const office=officials.find(p=>p.id===a.office),deputy=officials.find(p=>p.id===a.deputy);
  const reserve=publicProvision153(w,other),cash=(w.stock?.money||0)+(w.nation?.fund?.money||0),food=reserve.available;
  a.reserve={stored:reserve.total,keep:reserve.keep,available:food,needed:2*residents.length,cash};
  const homes=new Set(buildings.filter(b=>b.type==='house').map(b=>b.id));
  const households=new Set(other.filter(p=>p.age>=30&&p.health>=55&&!p.hunger&&homes.has(p.home)).map(p=>p.home));
  if(!office||!deputy||office===deputy){accessionLog153(a,'待派官','等待两名合格官员和可达路线');continue;}
  if(!commuteOnSite(office,home)||!commuteOnSite(deputy,site)){accessionLog153(a,'官员在途','中央和地方要分别有实际到岗的人员');continue;}
  if(cash<6||food<2*residents.length||households.size<3){
   accessionLog153(a,'待核对粮款','人员已就位；仍需中央现有6币、保命库存以外每名地方居民2份公粮及3户接管能力');continue;
  }
  const text=politicalAccessionCommit153(w,l,{id:a.campaign},rel,{residents,observation:a.observation,site,office,deputy,households,latest});
  accessionLog153(a,'接管完成','两处人员已到场，已复核真实库存；沿用原议事厅和住户名册。');
  delete politicalAccessionBook25().pending153[a.local];
  civilizationEvent('政治结算',text);
 }
}
function accessionChoices153(p,choices){
 if(!p?.alive||p.age<30||p.hunger||p.food<3.1||p.energy<.30||!economy.politicalAccession25?.pending153)return;
 const a=accessionPending153().find(c=>c.host===p.tribeId&&(p.id===c.office||p.id===c.deputy)&&day<=c.until);
 if(!a)return;
 const w=tribeOf(p),site=buildings.find(b=>b.id===(p.id===a.office?a.homeSeat:a.seat));
 if(!w||!site||!accessionOfficerReady153(w,p)||!accessionOffice25(site))return;
 if(!commuteOnSite(p,site)&&!retailRoute(p,site).length)return;
 choices.push({name:'到署办理接管',score:15,reason:'停战后在对应议事厅到场核实名册，不自动更改住处或地契',perform:()=>{
  if(!commuteOnSite(p,site))moveToward(p,site.x,site.y,3,'walk');
  p.last=commuteOnSite(p,site)?'已到议事厅，等待接管核验':'正步行前往议事厅办理接管';
 }});
}

function publicProvision153(t,m=livingMembers(t)){
 const stock=Math.max(0,t.stock?.food||0),granary=Math.max(0,t.commons?.grain||0);
 const keep=Math.max(.5,m.length*.65,m.reduce((n,p)=>n+Math.max(0,2*foodNeed(p)-(p.food||0)),0));
 const daily=m.reduce((n,p)=>n+foodNeed(p),0),season=calendarDay();
 const target=Math.max(m.length*1.15,daily*(season>=calendarGate169(65)?5:3),keep);
 return {stock,granary,total:stock+granary,keep,available:Math.max(0,stock+granary-keep),target,daily};
}
function publicGrainTarget153(t,m){
 if(!polityCanGovern24(t)||!m.length)return null;
 const reserve=publicProvision153(t,m),stock=t.stock||{};
 const floor=Math.max(6,publicCashReserve141(t,m)+researchPayrollReserve146(t)+2);
 if((stock.money||0)<=floor)return null;
 const pending=accessionPending153(t).find(c=>c.host===t.id);
 const receiving=pending&&tribes.find(o=>o.id===pending.local);
 const target=Math.max(reserve.target,reserve.keep+(receiving?2*livingMembers(receiving).length:0));
 const interval=reserve.total<target*.5?3:7;
 if(day%interval!==t.id%interval)return null;
 return {need:Math.max(0,Math.ceil(target-reserve.total)),floor};
}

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
