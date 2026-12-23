'use strict';
// A quote request is not a sale. No goods, credit or money change hands.
// Derive specializations from output and actual downstream use. A new use
// needs no role number, color table, hiring switch or save migration.
function observeDemand182(t,key,use,seller=null){
 if(!t||!goods[key]||!use)return;
 const rows=t.tradeDemand182??=[];
 let row=rows.find(r=>r.key===key&&r.use===use);
 if(!row){row={key,use,dates:[]};rows.push(row);}
 if(row.dates.at(-1)!==day)row.dates.push(day);
 row.dates=row.dates.filter(d=>day-d<=60).slice(-12);
 if(seller)seller.lastMarket182={day,use};
}
function tradeMarkets182(t,key){
 return (t?.tradeDemand182||[]).filter(r=>r.key===key&&r.dates.length>=2&&day-r.dates.at(-2)<=60);
}
function tradeName182(log){return log.use+'供货 · '+(practiceNames11[log.key]||goods[log.key])+'工';}
function occupationName182(p){
 const log=p.trade182;
 return log&&log.until==null&&log.firm===p.finance?.job?tradeName182(log):roles[p.role];
}
function requestInput182(t,key,home,firm,buyer,units){
 observeDemand182(t,key,firm!=null?sectors[business(firm)?.sector]:'农具');
 const rows=t.inputRequests182??=[];
 const old=rows.find(r=>r.key===key&&r.home===home&&r.firm===firm);
 if(old){old.day=day;old.buyer=buyer;old.units=units;return;}
 rows.push({day,key,home,firm,buyer,units});
 flow11(firm!=null?'millRequests182':'farmRequests182',1);
}
function closeInput182(t,key,home,firm){
 const rows=t?.inputRequests182;if(!rows)return false;
 const i=rows.findIndex(r=>r.key===key&&r.home===home&&r.firm===firm);
 if(i<0)return false;
 rows.splice(i,1);return true;
}
function reviewInputs182(t){
 if(!t.inputRequests182?.length)return;
 t.inputRequests182=t.inputRequests182.filter(r=>{
  if(day-r.day>5)return false;
  if(r.firm!=null){
   const f=business(r.firm);
   return f?.tribe===t.id&&f.inputs<2+workshopReserve28(f,t)&&f.money>=f.wage+2*quote(t,'wood')&&
    !transport.loads.some(j=>j.factoryFirm===f.id)&&!economy.industry15?.timber?.[f.id];
  }
  const p=registry.get(r.buyer),h=lifeBook().houses[r.home];
  return p?.alive&&p.tribeId===t.id&&p.home===r.home&&h&&farmMissing182(p,t,h)===r.key&&
   discretionaryCash148(p)>=quote(t,r.key);
 });
}
function unmetInputs182(t,key){
 return t.inputRequests182?.reduce((n,r)=>n+(r.key===key&&day-r.day<=5?r.units:0),0)||0;
}
function assignInputDemand182(t,firms){
 for(const f of firms)f.inputGap182=0;
 if(!t.inputRequests182?.length)return;
 for(const key of ['wood','tools']){
  const sellers=firms.filter(f=>f.sector===key);
  const gap=unmetInputs182(t,key)-totalOf(sellers,f=>Math.floor(f.stock));
  if(!(gap>0))continue;
  // One local supplier sees the residual shortage. Do not multiply it per firm.
  const f=sellers.filter(f=>f.money>=f.wage).sort((a,b)=>a.stock-b.stock||b.money-a.money)[0];
  if(f)f.inputGap182=gap;
 }
}
function sectorDemand11(t,m,key){
 const firms=economy.firms.filter(f=>f.tribe===t.id),stock=ensureStock(t);
 if(key==='food')return m.filter(p=>p.food<5).length+Math.max(0,m.length-stock.food)*.3;
 if(key==='wood'){
  const requests=t.inputRequests182||[];
  const mills=firms.filter(f=>f.sector==='tools'&&f.inputs<2&&!requests.some(r=>r.firm===f.id));
  return unmetInputs182(t,key)+mills.length*3+(stock.wood<5?2:0)+m.filter(p=>p.wood<1&&!requests.some(r=>r.key==='wood'&&r.home===p.home)).length*.25;
 }
 return unmetInputs182(t,key)+m.filter(p=>p.age>=30&&p.tools<1&&p.money>=quote(t,'tools')&&!t.inputRequests182?.some(r=>r.key===key&&r.home===p.home)).length+transportIndustryDemand141(t);
}
function venture11(t,m,sector){
 const type={food:'farm',wood:'wood',tools:'workshop'}[sector];
 const sites=buildings.filter(b=>b.type===type&&cellTribe(cellAt(b.x,b.y))?.id===t.id&&!economy.firms.some(f=>f.x===b.x&&f.y===b.y));
 if(!sites.length||sectorDemand11(t,m,sector)<1)return null;
 const other=economy.firms.filter(f=>f.tribe===t.id&&f.sector===sector);
 if(other.length){
  const demand=sectorDemand11(t,m,sector),inventory=totalOf(other,f=>f.stock);
  const uncovered=demand>Math.max(6*other.length,inventory*1.5)&&other.some(f=>f.salesAvg>0||f.stock<1);
  const remote=sites.filter(b=>other.every(f=>dist(b,f)>7));
  if(demand<other.length*6||other.some(f=>f.age<10))return null;
  if(!other.every(f=>f.cashTrend11>0&&f.stock<3)){
   if(!uncovered||!remote.length)return null;
   sites.splice(0,sites.length,...remote);
  }
 }
 const corridor=sector==='tools'?freightCorridor142(t):null,served=corridor?new Set(freightWorkshop142(t,corridor.terminal).map(([b])=>b.id)):new Set();
 return sites.sort((a,b)=>Number(served.has(b.id))-Number(served.has(a.id))||siteCost14(a,t,m,sector)-siteCost14(b,t,m,sector))[0];
}
function balance11(f,t){
 const margin=f.sales-f.cost;
 f.cashTrend11=(f.cashTrend11||0)*.85+margin*.15;
 f.loss11=Math.max(0,(f.loss11||0)-margin);
 f.crisis11=f.money<f.wage&&f.sales===0?(f.crisis11||0)+1:0;
 const troubled=f.crisis11>=3||f.loss11>f.wage*6;
 if(troubled&&!f.distress11)trace11(t,'经营',f.name+' 可用 '+f.money.toFixed(1)+' 币，累计未弥补亏损 '+f.loss11.toFixed(1),'减少招聘，优先保留已有订单');
 f.distress11=troubled;
 if(!f.plant12?.furniture&&!f.plant12?.raw&&!f.plant12?.boards&&f.crisis11>=8&&f.loss11>0&&!f.stock&&!f.inputs&&!(economy.urbanEconomy9?.goods?.[f.id]?.stock>0))return true;
 return false;
}
function class11(p){
 if(p.age<30)return '未成年';
 if(p.finance?.owner)return '业主';
 if(p.finance?.job)return '雇工';
 if(p.finance?.search>=4)return '待业';
 if(p.role===8)return '商贩';
 if(p.role>=3&&p.role<=7)return '专业者';
 return '自营户';
}
function economyCycle11(){
 const blocks=economy.district10?.blocks||{},sites=new Map(buildings.map(b=>[b.id,b]));
 for(const b of Object.values(blocks))b.social11={poor:0,assets:0,workers:0,owners:0,count:0};
 for(const p of people){
  const group=class11(p),t=tribeOf(p);
  if(p.class11&&p.class11!==group){
   flow11('changes',1);
   if(group==='业主'||p.class11==='业主'||group==='待业'){
    trace11(t,'生计',p.name+' 从'+p.class11+'转为'+group,'当前持币 '+p.money.toFixed(1)+'，口粮 '+p.food.toFixed(1));
   }
  }
  p.class11=group;
  const q=sites.get(p.home)||p,a=blocks[v10DistrictKey(q.x,q.y)]?.social11;
  if(!a)continue;
  a.count++;a.assets+=netAssets(p);a.poor+=Number(p.food<2||netAssets(p)<4);
  a.workers+=Number(group==='雇工');a.owners+=Number(group==='业主');
 }
 for(const b of Object.values(blocks)){
  const a=b.social11;
  a.label=b.jobs>=4&&b.jobs>b.pop?'就业中心':b.uses.industry>=2?'作坊街':b.uses.commerce>=2?'集市街':a.count<3?'散居地':a.poor/a.count>.4?'困难街区':a.assets/a.count>40&&b.landValue>48?'富裕街区':a.workers/a.count>.45?'工人社区':'混合社区';
 }
}
function districtCost11(b,use){
 if(!b?.social11)return 0;
 const a=b.social11;
 if(use==='commerce')return -Math.min(4,(a.count+b.jobs)*.24)+b.uses.commerce*1.3;
 if(use==='industry')return Math.min(4,a.count*.25)-Math.min(2,b.uses.industry*.6);
 if(use==='housing')return Math.min(3,b.uses.industry*.9)-Math.min(3,b.jobs*.27)+Math.min(2,a.poor*.22);
 return 0;
}
function politics11(t,m){
 const voters=m.filter(p=>p.age>=30);if(!voters.length)return;
 const old=t.pressure11||{},a=t.pressure11={};
 const adults=voters.length,n=m.length;
 a.hungry=m.filter(p=>p.food<2||p.hunger).length/n;
 a.sick=m.filter(p=>p.ill11>0).length/n;
 const requests=Object.values(economy.urbanLand?.requests||{}).filter(r=>r.town===t.id&&day-r.day<=20);
 a.crowd=Math.min(1,(m.filter(p=>!p.home).length+requests.length*2)/n);
 a.jobless=voters.filter(p=>p.finance?.search>3).length/adults;
 const stock=ensureStock(t),rep=t.report||{};
 a.revenue=(old.revenue||0)*.94+(rep.tax||0)+(rep.corporate||0);
 a.provision=(old.provision||0)*.94+(rep.grain||0)+(t.services||0);
 for(const p of voters){
  const harm=(p.hunger?1:p.food<2?.38:0)+(p.finance?.search>3?.31:0)+(!p.home?.22:0)+(p.ill11?.2:0)+(p.strikeUntil>=day?.42:0);
  const easing=(p.bill?.grain||0)*.18+(p.bill?.aid||0)*.12+(p.finance?.paid>0?.09:0);
  p.grievance11=clamp((p.grievance11||0)*.9+harm*.14-easing,0,1);
 }
 const dis=voters.filter(p=>p.grievance11>.36);
 a.discontent=dis.length/adults;
 a.coalitions=(economy.associations?.groups||[]).filter(g=>g.town===t.id).map(g=>{
  const list=societyMembers(g).filter(p=>p.age>=30);
  return {name:g.name,leader:g.leader,size:list.length,angry:list.filter(p=>p.grievance11>.36).length};
 }).sort((x,y)=>y.angry-x.angry||y.size-x.size);
 const group=a.coalitions[0];
 a.mandate=clamp(1-a.discontent*.6-a.hungry*.25-a.jobless*.15,0,1);
 a.organized=group?.angry>=2&&group.angry>=group.size*.4;
 a.strain=clamp((old.strain||0)+(a.organized?a.discontent*2:0)-.3,0,30);
 t.stability=clamp(t.stability+.22*(a.mandate-.8)-a.strain*.018,0,100);
 if(a.organized&&group&&a.strain>=2&&t.motion==null&&t.budget!==2&&!(t.nextPetition11>day)){
  t.motion=2;t.nextPetition11=day+15;
  trace11(t,'联署',group.name+' 中有 '+group.angry+' 名不满成员','要求表决 '+budgets[2].name+'，需成年居民多数同意');
 }
 if(a.strain>=6&&a.discontent>.5&&t.stability<42&&a.organized){
  const nominee=registry.get(group.leader);
  if(nominee?.alive&&nominee.tribeId===t.id&&nominee.id!==t.leader&&nominee.age>=30){
   const yes=voters.filter(p=>p.grievance11>.36&&(societyGroups(p).some(g=>g.leader===nominee.id)||(p.relations[nominee.id]||0)>.55||p.trust<.35)).length;
   if(yes>adults*.5){
    t.leader=nominee.id;t.lastElection=day;delete t.election;t.leaderSkill=clamp(nominee.trust*.5+nominee.outgoing*.3,.2,1);
    a.strain=0;trace11(t,'改选',group.name+' 获 '+yes+'/'+adults+' 票罢免原首领',nominee.name+' 接任，未解决的诉求继续保留');
   }
  }
 }
 a.stateReady=!!(a.revenue>1&&a.provision>.3&&a.mandate>.55&&t.leader&&t.officers?.some(o=>o.funded));
 if(t.nation){
  a.breakdown=clamp((old.breakdown||0)+((a.mandate<.42||n<6)&&a.provision<.5?1:-2),0,90);
  if(a.breakdown>=30){
   const former=t.nation;stock.money+=former.fund?.money||0;delete t.nation;
   t.name=former.name.replace(/国$/,'')+'部落';a.breakdown=0;
   trace11(t,'解体',former.name+' 持续无法维持公共服务与统治','国库余款归还部落，建筑留存');
  }
 }
}
function departure11(t,m){
 if(!t||m.length<10)return;
 const homes=new Map(buildings.filter(b=>b.type==='house').map(b=>[b.id,b]));
 const distant=m.filter(p=>p.age>=30&&p.id!==t.leader&&homes.has(p.home)&&dist(homes.get(p.home),t)>10&&!campaignAssignment(p)&&!p.transit10&&!lineageInTransit(p));
 for(const p of distant){
  const local=distant.filter(q=>dist(homes.get(q.home),homes.get(p.home))<=7);
  const anger=local.filter(q=>q.grievance11>.32).length;
  const enough=local.length>=4&&local.reduce((s,q)=>s+q.food,0)>local.length*3;
  p.autonomy11=enough&&anger>=local.length*.45?(p.autonomy11||0)+1:Math.max(0,(p.autonomy11||0)-2);
  if(p.autonomy11<(t.nation?30:15))continue;
  const group=politySecessionRoster24(t,local.filter(q=>!campaignAssignment(q)),m.filter(q=>!campaignAssignment(q)));
  if(group.length<POLITY_FOUND_MIN24||m.length-group.length<4)continue;
  const hub=homes.get(p.home),nt=newTribe(tribeName(),hub.x,hub.y,t);
  nt.founder=nt.leader=group.filter(q=>q.age>=30).sort((a,b)=>leadership(b)-leadership(a))[0].id;nt.lastElection=day;
  for(const q of group){setResidentTown17(q,nt.id);q.autonomy11=0;q.rethink=true;}
  nt.formation24={day,founder:nt.leader,members:group.map(q=>q.id),adults:group.filter(q=>q.age>=30).length};
  nt.polityContinuity24={kind:'tribe',since:day};
  split11(t,nt,group);updateTerritory();
  trace11(nt,'分立',local.length+' 名外围成年人中 '+anger+' 人持续不满',group.length+' 人另组聚落','founded');
  if(t.pressure11?.strain>=8&&t.guards>1&&nt.knowledge.includes('metal')&&warMandate(t,nt))declareWar(t,nt,'旧政权试图武力收回分离地区',false);
  return;
 }
}
