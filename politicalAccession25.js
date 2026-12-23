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
