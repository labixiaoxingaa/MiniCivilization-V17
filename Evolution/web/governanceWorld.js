'use strict';

// Endogenous project pipeline; this ledger is separate from older council laws.
function civicProjects(){return economy.civicProjects??={next:1,open:{},after:{},ledger:[],counts:{},unclaimed:{money:0,wood:0,food:0}};}
function govPublicStock(t){return ensureStock(t);}
function govLabel(kind){return ({canal:'共修引水渠',maintenance:'维护引水渠',dryStore:'建公共晾粮仓',dryMaintenance:'维护晾粮仓',roadWiden:'拓宽道路瓶颈',urbanHome:'营建可达住房',urbanWorkshop:'为现有企业营建工坊',reserve:'拨粮到互助仓',roadLink:'接通设施支路',signal10:'路口信号与交通组织',rule10:'道路通行规则',corridor10:'联络路与桥梁',repair10:'道路养护工程',transit10:'开办公共客运',utility10:'市政服务设施'})[kind]||'公共工程';}
const GOV_AUDIT_LABELS143=Object.freeze({construction:'新建与扩建',upkeep:'维护与抢修',grain:'公粮拨入互助仓',regulation:'交通治理执行',other:'其他执行'});
function govAuditCategory143(kind){
 if(['maintenance','dryMaintenance','repair10'].includes(kind))return 'upkeep';
 if(kind==='reserve')return 'grain';
 if(kind==='rule10')return 'regulation';
 if(['canal','dryStore','roadWiden','urbanHome','urbanWorkshop','roadLink','signal10','corridor10','transit10','utility10'].includes(kind))return 'construction';
 return 'other';
}
function govAuditRecord143(book,e){
 if(e.state!=='执行')return;
 const category=govAuditCategory143(e.kind),row={
  count:1,wood:e.delta?.woodUsed,grain:e.delta?.receivedFood,shifts:e.delta?.laborDone,wages:e.delta?.wagesPaid
 };
 for(const group of [book.totals,book.towns[e.town]??={}]) {
  const a=group[category]??={count:0,wood:0,grain:0,shifts:0,wages:0};
  for(const k of Object.keys(row))if(Number.isFinite(row[k])&&row[k]>=0)a[k]+=row[k];
 }
}
function govAuditFromRetained143(g){
 const a={since:day,olderUnknown:0,totals:{},towns:{}};
 let retained=0;
 for(const e of g.ledger||[])if(e.state==='执行'){govAuditRecord143(a,e);retained++;}
 a.olderUnknown=Math.max(0,(g.counts?.['执行']||0)-retained);
 return a;
}
function govAuditSummary143(t=null){
 const g=economy.civicProjects||{open:{},ledger:[]};
 const a=g.audit143||govAuditFromRetained143(g);
 const counts=t?(a.towns[t.id]||{}):a.totals;
 const rows=(g.ledger||[]).filter(e=>e.state==='执行'&&(!t||e.town===t.id)).slice(0,12);
 const active=Object.values(g.open||{}).filter(e=>!t||g.open[t.id]===e).reduce((m,e)=>(m[e.phase]=(m[e.phase]||0)+1,m),{});
 return {since:a.since,olderUnknown:a.olderUnknown,rows,counts,active};
}
function govHistory(t,issue,state,reason,delta={}){
 const g=civicProjects();
 if(state==='执行'&&!g.audit143)g.audit143=govAuditFromRetained143(g);
 const site=issue.land||issue.utility;
 const e={id:issue.id,day,town:t.id,kind:issue.kind,state,reason,delta,
  ...(state==='执行'?{scope:site&&Number.isInteger(site.x)&&Number.isInteger(site.y)?site.x+','+site.y:issue.edge||issue.ecoReach142||null}:{})};
 g.counts??={};g.counts[state]=(g.counts[state]||0)+1;
 if(g.audit143)govAuditRecord143(g.audit143,e);
 g.ledger.unshift(e);if(g.ledger.length>480)g.ledger.pop();
 worldTrace('治理',{subject:t.name,action:govLabel(issue.kind)+' · '+state,reason,delta,links:{town:t.id,proposal:issue.id}});
}
function govOffer(t){
 const adults=livingMembers(t).filter(p=>p.age>=30&&p.alive);
 if(adults.length<3)return null;
 // Existing relief routines stay; a new reserve vote concerns the common store, not automatic private rescue.
 const issues=commons(t);let repair=v10RepairOffer(t);
 // An affordable clearance can release real cargo; it never takes a private stock or overrides a vote.
 if(repair?.clearance!=null){
  if(ensureStock(t).wood>=repair.wood&&ensureStock(t).money>=repair.money)return repair;
  repair=null;
 }
 const hungry=adults.filter(p=>p.hunger>0||(p.hardship||0)>=4).length;
 if(issues.policy!=='private'&&hungry>=Math.ceil(adults.length*.30)&&issues.grain<3){
  const food=Math.min(8,Math.max(4,hungry));
  return {kind:'reserve',why:hungry+' 位成年人反复缺粮，建议从公库向互助仓补 '+food+' 粮',wood:0,money:0,labor:0,food};
 }
 const freightLink=tradeRoadOffer158(t)||v9FreightMissingLinkOffer(t)||freightAccessOffer160(t);
 const eco=ecologyGovernanceOffer(t),dry=techDryOffer(t);
 const road=roadWorksOffer(t),land=urbanLandOffer(t),link=v9RoadLinkOffer(t),signal=v10SignalOffer(t),corridor=v10CorridorOffer(t),direction=v10AutoDirectionOffer(t),transit=v10TransitOffer(t),utility=v10UtilityOffer(t);
 const stock=ensureStock(t),funded17=o=>o&&stock.wood>=(o.wood||0)&&stock.money>=(o.money||0);
 // Governance is reviewed every six days; rotate by review number, not day modulo six.
 const needs=[transit,utility,freightLink,land?.kind==='urbanHome'?land:null];
 if(civilFreightTech(t)&&road)needs.push(road);
 const offset=Math.floor(day/6)%needs.length;
 const funded=needs.slice(offset).concat(needs.slice(0,offset)).find(funded17);
 if(transit&&stock.wood>=transit.wood*.5)return {...transit,food:0};
 if(funded)return {...funded,food:funded.food||0};
 if(freightLink)return freightLink;
 const priority14=t.evo14?.law==='交通建设'?transit||road||corridor||link:t.evo14?.law==='农田水利'?eco||dry:null;
 if(priority14)return {...priority14,food:0};
 const issue=eco?.kind==='maintenance'?eco:dry?.kind==='dryMaintenance'?dry:v10CityPriority(t,[signal,corridor,direction,repair,transit,utility,road,land,link,eco,dry])||v9PriorityOffer(t,[road,land,link,eco,dry])||repair||signal||corridor||road||direction||land||link||utility||transit||eco||dry;
 return issue?{...issue,food:0}:null;
}
function govPropose(t,offer,sponsor){
 const g=civicProjects();
 if(!polityCanGovern24(t)||!offer||!sponsor?.alive||sponsor.tribeId!==t.id||g.open[t.id]||day<(g.after[t.id]||0))return false;
 const norm=(v)=>Number.isFinite(v)?Math.max(0,Math.round(v*100)/100):0;
 if(!['reserve','canal','maintenance','dryStore','dryMaintenance','roadWiden','urbanHome','urbanWorkshop','roadLink','signal10','rule10','corridor10','repair10','transit10','utility10'].includes(offer.kind))return false;
 const issue={id:g.next++,kind:offer.kind,why:String(offer.why||offer.kind),sponsor:sponsor.id,phase:'debate',day,ballot:day+3,deadline:day+60,
  wood:norm(offer.wood),money:norm(offer.money),labor:Math.max(0,Math.ceil(norm(offer.labor))),food:norm(offer.food),used:0,workers:{}};
 if(issue.kind==='roadWiden'){
  issue.edge=offer.edge;issue.level=offer.level||1;
  if(!roadWorksTargets(t,issue).length||trafficCapacityRoadLevel(issue.edge)!==issue.level-1||issue.level>3||issue.wood!==ROAD_WORKS.wood||issue.money!==ROAD_WORKS.money||issue.labor!==ROAD_WORKS.labor||issue.food!==0)return false;
  const b=roadWorksBook();b.proposals=(b.proposals||0)+1;
 }
 if(['canal','maintenance'].includes(issue.kind)&&offer.ecoReach142!=null){
  issue.ecoReach142=offer.ecoReach142;issue.ecoIntake142=offer.ecoIntake142;
  if(!ecologyProjectValid142(t,issue))return false;
 }
 if(issue.kind==='roadLink'){issue.tiles=offer.tiles;issue.site=offer.site;if(offer.freightAnchor160!=null)issue.freightAnchor160=offer.freightAnchor160;if(!v9RoadLinkValid(t,issue))return false;}
 if(V10_ROAD_KINDS.includes(issue.kind)){for(const k of ['tile','a','b','rule','path','tiles','clearance'])if(offer[k]!=null)issue[k]=offer[k];if(!v10RoadProjectValid(t,issue))return false;}
 if(issue.kind==='transit10'){issue.line=offer.line;if(!v10TransitProjectValid(t,issue))return false;}
 if(issue.kind==='utility10'){issue.utility=offer.utility;if(!v10UtilityProjectValid(t,issue))return false;}
 if(URBAN_DV[issue.kind]&&!urbanGovAccept(t,issue,offer))return false;
 if(offer.freightPledge161&&!freightSpurCommit161(t,issue,offer,sponsor))return false;
 g.open[t.id]=issue;g.after[t.id]=day+16;
 govHistory(t,issue,'提案',sponsor.name+'：'+issue.why,{wood:issue.wood,money:issue.money,food:issue.food,labor:issue.labor});
 return true;
}
function govClose(t,issue,state,reason,delta={}){
 const g=civicProjects();const s=govPublicStock(t);
 const spur=freightSpurRefund161(t,issue,state);
 if(spur)delta={...delta,...spur};
 if(issue.escrow){
  const cash=issue.escrow.money,wood=issue.escrow.wood,food=issue.escrow.food;
  s.money+=cash;s.wood+=wood;s.food+=food;
  fiscalGrain161(t,'公共工程托管退粮',food);
  if(cash||wood||food)delta={...delta,refundedMoney:cash,refundedWood:wood,refundedFood:food};
 }
 delete g.open[t.id];g.after[t.id]=Math.max(day+8,g.after[t.id]||0);
 govHistory(t,issue,state,reason,delta);
}
function govVote(t,issue){
 const voters=livingMembers(t).filter(p=>p.age>=30&&p.alive);
 let yes=0,all=0,votersFor=0;
 for(const p of voters){
  const a=voteWeight(t,p);all+=a;
  const needy=p.hunger>0||(p.hardship||0)>=3||p.food<2;
  const cultivator=(lifeBook().houses[p.home]?.crop||0)>0||p.role===0;
  const pressure=issue.kind==='reserve'?(needy?.57:0)+p.kind*.46+p.trust*.11:
    (['transit10','utility10',...V10_ROAD_KINDS].includes(issue.kind))?v10ProjectSupport(p,t,issue):
    issue.kind==='roadLink'?p.kind*.32+p.trust*.28+(p.finance?.job?.2:0)+.15:
    issue.kind==='roadWiden'?roadSupport141(t,issue,p):
    URBAN_DV[issue.kind]?Math.min(.26,(issue.land.requests||0)*.13)+(p.home?.02:.18)+p.kind*.28+p.trust*.25+(issue.land.firm!=null&&p.finance?.job===issue.land.firm ? .12 : 0):
    (cultivator?.43:0)+p.kind*.20+p.trust*.20+(['maintenance','dryMaintenance'].includes(issue.kind)?.21:.06)+
    (issue.kind.startsWith('dry')&&commons(t).grain>5?.12:0)+(drought>0?.1:0);
  if(pressure>=.47){yes+=a;votersFor++;if(['utility10','transit10'].includes(issue.kind)||issue.kind==='roadWiden'&&civilFreightTech(t))(issue.support17??=[]).push(p.id);}
 }
 issue.votes={yes,all,people:voters.length,votersFor};
 if(!(all>0&&yes>all/2))return govClose(t,issue,'否决','现行议事票权未过半',{yes,all,votersFor});
 issue.phase='funding';
 govHistory(t,issue,'通过','加权表决 '+yes.toFixed(1)+' / '+all.toFixed(1)+'，等待国库和工人',{yes,all,votersFor});
}
function researchPayrollReserve146(t){
 const p=t.academyOffice?.publicPosts145;
 if(!p||p.day<day-1||p.day>day||!p.authorized)return 0;
 // Ordinary public spending leaves enough for two staffed research workdays
 // and a small reserve for already-authorized vacancies, without minting cash.
 return Math.max(0,p.payroll||0)*2+Math.max(0,p.authorized-(p.filled||0))*.5;
}
function researchBudgetAvailable146(t,issue,stock){
 // Emergency water, food and blocked corridors are not held behind science payroll.
 const critical=['reserve','canal','maintenance','repair10'].includes(issue.kind)||issue.kind==='utility10'&&['clinic','water','sanitation'].includes(issue.utility?.type);
 return Math.max(0,(stock.money||0)-(critical?0:researchPayrollReserve146(t)));
}
// Matching pledges settle only if the entire project can enter escrow today.
function civicMatch17(t,j,s){
 if(!j.support17?.length||j.food)return;
 let cash=Math.max(0,j.money+researchPayrollReserve146(t)-s.money),wood=Math.max(0,j.wood-s.wood);
 if(!cash&&!wood)return;
 const ids=new Set(j.support17),pledges=[];
 for(const p of livingMembers(t).filter(p=>ids.has(p.id)&&p.alive&&!p.hunger&&p.food>=3&&!p.loan&&!p.transit10&&!lineageInTransit(p)).sort((a,b)=>b.money-a.money)){
  const m=Math.min(cash,2,Math.max(0,p.money-8)*.2),w=Math.min(wood,1,Math.max(0,p.wood-3));
  if(m||w)pledges.push({p,m,w});
  cash-=m;wood-=w;if(!cash&&!wood)break;
 }
 if(cash||wood)return;
 let money=0,timber=0;
 for(const {p,m,w} of pledges){
  if(m){money+=moveCash(p,s,m);recordCash(p,-m,'议决工程合资');}
  p.wood-=w;s.wood+=w;timber+=w;
 }
 fiscalNote161(t,'工程合资',money);
 govHistory(t,j,'合资','赞成居民以余钱余材补齐建设缺口，未耗用部分归公库',{money,wood:timber});
}
function govFunds(t,issue){
 if(issue.ecoReach142!=null&&!ecologyProjectValid142(t,issue)){govClose(t,issue,'受阻结束','水渠取水口已失去施工条件，未拨款。');return false;}
 if(V10_ROAD_KINDS.includes(issue.kind)&&!v10RoadProjectValid(t,issue)||issue.kind==='transit10'&&!v10TransitProjectValid(t,issue)||issue.kind==='utility10'&&!v10UtilityProjectValid(t,issue)){govClose(t,issue,'受阻结束','施工条件变化，未拨款。');return false;}
 if(issue.kind==='roadLink'&&!v9RoadLinkValid(t,issue)){govClose(t,issue,'受阻结束','道路候选地已改变。');return false;}
 if(issue.firmSpur161&&!freightSpurStillValid161(t,issue)){
  govClose(t,issue,'受阻结束','自愿出资的工坊或合法支路条件已变。');return false;
 }
 if(URBAN_DV[issue.kind]&&!urbanGovValid(t,issue)){
  govClose(t,issue,'受阻结束','地块权属、候选企业或占用状态已改变，不拨出建材和班薪。');return false;
 }
 if(issue.kind==='roadWiden'&&(!roadWorksTargets(t,issue).length||trafficCapacityRoadLevel(issue.edge)!==(issue.level||1)-1)){
  govClose(t,issue,'受阻结束','原有路段不可通、权属改变或已扩容；不出资，不凭空恢复通路。');return false;
 }
 const s=govPublicStock(t);
 civicMatch17(t,issue,s);
 const cashForIssue=issue.firmSpur161?(issue.firmSpur161.money||0):researchBudgetAvailable146(t,issue,s);
 if(s.wood+1e-8<issue.wood||cashForIssue+1e-8<issue.money||s.food+1e-8<issue.food){
  if(!issue.waited){issue.waited=true;govHistory(t,issue,'受阻',issue.firmSpur161?'企业余款或公库实物材料尚不足，既不从公库补企业班薪，也不开工。':cashForIssue<s.money&&cashForIssue+1e-8<issue.money&&s.money+1e-8>=issue.money?'公库优先保留科研工班经费，普通项目待拨款。':'获票但公库未凑齐；不支出、不凭空开工',{availableMoney:cashForIssue,availableWood:s.wood,availableFood:s.food});}
  return false;
 }
 s.wood-=issue.wood;s.food-=issue.food;
 fiscalGrain161(t,issue.kind==='reserve'?'议决拨粮至公共互助仓':'公共工程托管拨粮',-issue.food);
 if(issue.firmSpur161){
  issue.escrow={money:0,wood:issue.wood,food:issue.food};
  moveCash(issue.firmSpur161,issue.escrow,issue.money);
 }else{
  s.money-=issue.money;
  issue.escrow={money:issue.money,wood:issue.wood,food:issue.food};
 }
 if(issue.kind==='reserve'){
  const n=issue.escrow.food;commons(t).grain+=n;issue.escrow.food=0;
  govClose(t,issue,'执行','互助仓实收 '+n+' 份公粮；由原有资格规则发放',{receivedFood:n});return true;
 }
 issue.phase='work';issue.started=day;
 govHistory(t,issue,'开工',issue.firmSpur161?'表决通过；企业专款转入班薪、木料实由公库托管，验收前道路不变。':'材料和工资已从公库保留；完工验收之前不改变设施能力',{money:issue.money,wood:issue.wood,labor:issue.labor});
 return true;
}
function govWork(p,t,issue){
 if(!polityCanGovern24(t)||!p.alive||issue.phase!=='work'||p.lastCivicShift===day||issue.used>=issue.labor||issue.assignee156!=null&&issue.assignee156!==p.id)return false;
 if(issue.clearance!=null&&(p.tribeId!==t.id||p.age<30||p.transit10||lineageInTransit(p)))return false;
 if(issue.firmSpur161&&(p.tribeId!==t.id||p.age<30||p.transit10||lineageInTransit(p)||!freightSpurStillValid161(t,issue)))return false;
 if(issue.kind==='roadWiden'){
  if(routesDirty)networkChanged();
  const targets=roadWorksTargets(t,issue);
  if(!targets.length)return false;
  const start=tileKey(p.x,p.y);
  if(!targets.some(c=>start===tileKey(c.x,c.y))){
   const reachable=targets.map(c=>({c,path:travelPath(start,tileKey(c.x,c.y),0)})).filter(x=>x.path.length).sort((a,b)=>a.path.length-b.path.length);
   if(reachable.length){moveToward(p,reachable[0].c.x,reachable[0].c.y);p.last='步行前往路段工地';}return false;
  }
 }else if(V10_ROAD_KINDS.includes(issue.kind)){
  if(!v10RoadProjectWork(p,t,issue))return false;
 }else if(issue.kind==='transit10'){
  if(!v10TransitProjectWork(p,t,issue))return false;
 }else if(issue.kind==='utility10'){
  if(!v10UtilityProjectWork(p,t,issue))return false;
 }else if(issue.kind==='roadLink'){
  if(!v9RoadLinkWork(p,t,issue))return false;
 }else if(URBAN_DV[issue.kind]){
  if(!urbanGovOnsite(p,t,issue))return false;
 }else if(issue.ecoReach142!=null){
  if(!ecologyProjectWork142(p,t,issue))return false;
 }else if(dist(p,t)>2.25){moveToward(p,t.x,t.y);p.last='前往公共工地';return false;}
 const n=issue.labor?issue.money/issue.labor:0;
 if(issue.escrow.money+1e-8<n)return false;
 const wage=moveCash(issue.escrow,p,n);recordCash(p,wage,govLabel(issue.kind)+' 班薪');
 finance(p).paid+=wage;finance(p).earned+=wage;
 p.lastCivicShift=day;issue.used++;issue.workers[p.id]=(issue.workers[p.id]||0)+1;
 p.last=govLabel(issue.kind)+' · '+issue.used+'/'+issue.labor+' 班';
 if(issue.clearance!=null)v10ClearanceDispatch(t,issue,p,'已在受阻路段到岗');
 return true;
}
function governanceWorkChoice(p,choices){
 freightSpurChoice161(p,choices);
 if(p.age<30||p.hunger||p.food<2||p.energy<.28||campaignAssignment(p))return;
 const t=tribeOf(p),j=t&&civicProjects().open[t.id];
 if(!polityCanGovern24(t)||j?.phase!=='work'||j.used>=j.labor||j.assignee156!=null&&j.assignee156!==p.id||
   p.lastCivicShift===day||p.civicReassignAfter156>day||p.urbanMove||p.transit10||lineageInTransit(p)||
   careerCommitment143(p)==='academy'&&j.assignee156!==p.id||publicDutyOf156(p,j))return;
 const pay=j.labor?j.money/j.labor:0,adults=livingMembers(t).filter(x=>x.age>=30).length;
 if(pay<.35||adults<2)return;
 const office=t.officers?.some(o=>o.id===p.id&&o.title==='工务');
 choices.push({name:'公共工程',score:10.0+Math.min(1.5,pay*.75)+(office?1.5:0)-Math.min(2,dist(p,t)*.06),
  reason:govLabel(j.kind)+' 已通过表决和预算，报酬 '+pay.toFixed(2),perform:()=>govAssignWork156(p,t,j)});
}
function governanceTurn(){
 const g=civicProjects(),active=activeTribes().slice().sort((a,b)=>a.id-b.id);
 for(const [id,j] of Object.entries(g.open))if(!active.some(t=>String(t.id)===id)){
  const retired=tribes.find(t=>String(t.id)===id);
  if(retired){govClose(retired,j,'终止','聚落已无在籍人口，交回未支出保留款。');}
  else{const former={id:+id,name:'已解散聚落 #'+id};const repay=freightSpurRefund161(former,j,'终止');const u=g.unclaimed??={money:0,wood:0,food:0};for(const k of Object.keys(u))u[k]+=j.escrow?.[k]||0;delete g.open[id];govHistory(former,j,'终止','保留资产按原资金来源退还或记待认领，未转给其他聚落。',repay||{});}
 }
 for(const t of active){
  let j=g.open[t.id];
  if(j){
   if(day>j.deadline){
    govClose(t,j,'过期',j.phase==='work'?'未凑齐工日；退回未耗用材料和未付工资':'未获足额资金；未改变制度或工程',{laborDone:j.used});continue;
   }
   if(!polityCanGovern24(t))continue; // Prior obligations and escrow stay put; expiry still refunds above.
   if(j.phase==='debate'&&day>=j.ballot)govVote(t,j);
   j=g.open[t.id];if(!j)continue;
   if(j.phase==='funding'){govFunds(t,j);j=g.open[t.id];if(!j)continue;}
   if(j.phase==='work'&&j.firmSpur161&&!freightSpurStillValid161(t,j)){
    govClose(t,j,'受阻结束','工坊或支路合法条件变化；只保留实际已付工日，退回剩余钱和木材。',{laborDone:j.used});
    continue;
   }
   if(j.phase==='work')govAssignmentMaintain156(t,j);
   if(j.phase==='work'&&j.used>=j.labor){
    const executed=V10_ROAD_KINDS.includes(j.kind)?v10RoadProjectFinish(t,j):j.kind==='transit10'?v10TransitProjectFinish(t,j):j.kind==='utility10'?v10UtilityProjectFinish(t,j):j.kind==='roadLink'?v9RoadLinkFinish(t,j):URBAN_DV[j.kind]?urbanGovFinish(t,j):j.kind==='roadWiden'?roadWorksFinish(t,j):j.kind.startsWith('dry')?techFinishStore(t,j):ecologyIrrigationGrant(t,j);
    if(!executed){govClose(t,j,'受阻结束','完工时项目条件已变；已付劳动不退，退回未用材料',{laborDone:j.used});continue;}
    j.escrow.wood=0;
    govClose(t,j,'执行','验收完成后才生效',{laborDone:j.used,workerCount:Object.keys(j.workers).length,woodUsed:j.wood,wagesPaid:Math.max(0,j.money-j.escrow.money)});
   }
   continue;
  }
  if(!polityCanGovern24(t)||day%6!==t.id%6||day<(g.after[t.id]||0))continue;
  const offer=govOffer(t);if(!offer)continue;
  const sponsor=livingMembers(t).filter(p=>p.age>=30&&p.alive).sort((a,b)=>(b.loyalty||0)+(b.outgoing||0)-(a.loyalty||0)-(a.outgoing||0)||a.id-b.id)[0];
  if(sponsor)govPropose(t,offer,sponsor);
 }
}
function governanceMetrics(){
 const g=economy.civicProjects||{open:{},ledger:[]};
 const c=g.counts||{};
 return {open:Object.values(g.open).length,proposed:c['提案']||0,done:c['执行']||0,blocked:(c['受阻']||0)+(c['受阻结束']||0),expired:c['过期']||0,rejected:c['否决']||0};
}


const dutyActions156={
 main:new Set(['执行公派勘探','配送公共交通备料','配送书院实验材料']),
 side:new Set(['执行第二组公派勘探']),
 project:new Set(['公共工程']),
 courier:new Set(['办理自治合作']),
 aid:new Set(['办理小聚落自治接入']),
 accession:new Set(['到署办理接管']),
 visit:new Set(['书院借学行程']), textbook:new Set(['民用课本行程']),
 private:new Set(['搬运家具']), silk:new Set(['继续桑蚕订单'])
};
function publicDutyOf156(p,ignore=null){
 if(!p?.alive)return null;
 const t=tribeOf(p),id=p.id,b=t?.civilPower22;
 // An older save can contain overlapping assignments. Physical cargo and entrusted cash go first.
 if(b?.job?.person===id&&b.job.load>0&&b.job!==ignore)return {key:'main',title:'把已采材料交付到原目的地',row:b.job};
 for(const j of Object.values(economy.stateGov23?.cases||{}))
  if(j!==ignore&&j.phase==='delivery'&&j.courier===id&&j.host===t?.id&&j.deadline>=day)return {key:'courier',title:'解付已托管的民生专款',row:j};
 const aid=economy.accession25?.cases?.[t?.id];
 if(aid&&aid!==ignore&&aid.carrier===id&&aid.home===p.home&&aid.deadline>=day&&['registered','returning'].includes(aid.phase))
  return {key:'aid',title:'把互助口粮领回原家仓',row:aid};
 if(p.carry12?.home===p.home&&p.carry12&&p.carry12!==ignore)return {key:'private',title:'把已领取的家具送回住所',row:p.carry12};
 const silk=economy.silk157?.cases?.[id];
 if(silk&&silk!==ignore&&silk.town===t?.id&&['plant','leaves','rear','cocoons','weave','market'].includes(silk.phase)&&day<=silk.until)
  return {key:'silk',title:silkTitle157(silk),row:silk};
 const g=economy.civicProjects?.open?.[t?.id];
 if(g&&g!==ignore&&g.assignee156===id&&g.phase==='work'&&g.deadline>=day&&g.used<g.labor)return {key:'project',title:govLabel(g.kind),row:g};
 if(b?.job?.person===id&&b.job!==ignore)return {key:'main',title:b.job.type==='survey'?'公派勘探':'公派采运备料',row:b.job};
 if(b?.sideSurvey155?.person===id&&b.sideSurvey155!==ignore)return {key:'side',title:'第二组公派勘探',row:b.sideSurvey155};
 for(const a of Object.values(economy.politicalAccession25?.pending153||{}))
  if(a!==ignore&&a.host===t?.id&&day<=a.until&&(a.office===id||a.deputy===id))return {key:'accession',title:'到署核验接管',row:a};
 if(p.textbookTrip158&&p.textbookTrip158!==ignore&&p.textbookTrip158.home===t?.id&&day<=p.textbookTrip158.until)
  return {key:'textbook',title:'实际取回已委托的民用课本',row:p.textbookTrip158};
 if(p.academyVisit150&&p.academyVisit150!==ignore&&p.academyVisit150.home===t?.id&&day<=p.academyVisit150.until+26)
  return {key:'visit',title:'完成此次书院访学与返乡登记',row:p.academyVisit150};
 return null;
}
function dutyChoices156(p,full){
 const duty=publicDutyOf156(p);if(!duty)return full;
 const mine=dutyActions156[duty.key];
 const allowed=full.filter(c=>mine?.has(c.name)||
  c.name==='觅食'&&(p.hunger>0||p.food<2.9)||['休息','研究员补休'].includes(c.name)&&p.energy<.40||
  c.name==='疗养'&&p.health<60||
  c.name==='到书院领研究口粮'&&p.food<2.5||
  c.name==='照顾家人'&&p.food>=6&&Array.isArray(p.children)&&p.children.some(id=>{
   const q=registry.get(id);return q?.alive&&q.age<30&&q.food<1&&dist(p,q)<=6;
  }));
 if(!allowed.length||!allowed.some(c=>c.score>0))allowed.push({name:'等待原任务',score:8,fixedScore:true,
  reason:'尚未交付，保留原承办；等候材料、通路或身体条件，不计出勤。',perform:()=>{p.last='等待：'+duty.title+'，没有另接任务';}});
 return allowed;
}
function govAssignWork156(p,t,j){
 if(!j||economy.civicProjects?.open?.[t.id]!==j||j.phase!=='work'||j.used>=j.labor||day>j.deadline||
    !p?.alive||p.tribeId!==t.id||p.age<30||p.hunger||p.food<2||p.energy<.28||p.urbanMove||p.transit10||lineageInTransit(p)||campaignAssignment(p)||
    careerCommitment143(p)==='academy'&&j.assignee156!==p.id||publicDutyOf156(p,j))return false;
 if(j.assignee156!=null&&j.assignee156!==p.id)return false;
 if(j.assignee156==null){
  j.assignee156=p.id;j.assigned156=day;j.progress156=day;
  govHistory(t,j,'指派',p.name+' 接手这张工单，未验收前不能另接单',{person:p.id});
 }
 const x=p.x,y=p.y,n=j.used;
 const result=govWork(p,t,j);
 if(p.x!==x||p.y!==y||j.used!==n)j.progress156=day;
 return result;
}
function govAssignmentMaintain156(t,j){
 if(j.phase!=='work'||j.assignee156==null)return;
 const p=registry.get(j.assignee156);
 const why=!p?.alive||p.tribeId!==t.id?'负责人离开或无法履职':
   day-(j.progress156??j.assigned156??day)>=8?'连续8天无到场、移动或有效工日':'';
 if(!why)return;
 const person=j.assignee156;
 delete j.assignee156;delete j.assigned156;delete j.progress156;
 j.lastRelease156={day,person,why};
 if(p)p.civicReassignAfter156=day+3;
 govHistory(t,j,'待交接',why+'；保留已完成工日和已付款，不把工单记成验收。',{person,completedShifts:j.used});
}
function dutyStatus156(t=null){
 return people.filter(p=>p.alive&&(!t||p.tribeId===t.id)).map(p=>{const d=publicDutyOf156(p);return d?{person:p.id,name:p.name,task:d.title,activity:p.last,kind:d.key}:null;}).filter(Boolean);
}
